import { NextResponse } from "next/server";
import { generateText, tool } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import { parseMessageLocally } from "@/lib/agent/local-parser";
import { reconcileAgentProposal } from "@/lib/agent/reconcile";
import type { AgentProposal, ScheduleCadence, TokenSymbol } from "@/lib/types";

const RequestSchema = z.object({
  message: z.string().min(1).max(1000),
  context: z.object({
    knownNicknames: z.array(z.string().max(40)).max(100),
    perPaymentCapUsd: z.number().nonnegative().optional(),
    dailyCapUsd: z.number().nonnegative().optional(),
  }),
});

/**
 * Privacy guard: AnomaPay Pay Addresses are ~180-184 chars Base58/Base64URL.
 * We refuse to forward any token >= 120 contiguous alnum chars to an external LLM.
 */
function scrubPotentialPayAddresses(input: string): string {
  return input.replace(/[A-Za-z0-9_-]{120,}/g, "[REDACTED_PAY_ADDRESS]");
}

function resolveModel() {
  if (process.env.OPENAI_API_KEY) {
    const modelName = process.env.MANIL_OPENAI_MODEL || "gpt-4o-mini";
    return { model: openai(modelName), label: `openai/${modelName}` };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    const modelName = process.env.MANIL_ANTHROPIC_MODEL || "claude-3-5-haiku-latest";
    return { model: anthropic(modelName), label: `anthropic/${modelName}` };
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = RequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const scrubbedMessage = scrubPotentialPayAddresses(parsed.data.message);
    const ctx = parsed.data.context;

    const resolved = resolveModel();
    if (!resolved) {
      const local = parseMessageLocally(scrubbedMessage, ctx);
      const reconciled = reconcileAgentProposal({
        message: scrubbedMessage,
        proposal: local.proposal,
        reply: local.reply,
        context: ctx,
      });
      return NextResponse.json({
        reply: reconciled.reply,
        proposal: reconciled.proposal,
        engine: "local-parser",
        model: "deterministic-local",
      });
    }

    let capturedProposal: AgentProposal | null = null;
    const makeId = () => `prop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const result = await generateText({
      model: resolved.model,
      system: [
        "You are Manil, a calm, concise private-payments assistant for BNB Chain using AnomaPay.",
        "You ONLY propose structured actions via tool calls. You NEVER execute transactions, sign keys, or override spending rules.",
        "Privacy rule: You only ever see contact nicknames, never Pay Addresses or private keys.",
        `Known payee nicknames: ${ctx.knownNicknames.length ? ctx.knownNicknames.join(", ") : "(none yet)"}.`,
        ...(ctx.perPaymentCapUsd !== undefined && ctx.dailyCapUsd !== undefined ? [`Current user spending caps: ${ctx.perPaymentCapUsd} per payment, ${ctx.dailyCapUsd} daily.`] : []),
        "Always call exactly one tool that best matches the user's intent, and provide a brief, plain-English confirmation message.",
        "If the user wants to set or change a spending cap or limit, call set_limit. Never call add_contact for a cap request.",
        "A contact nickname is a person's name. Never use a field name such as dailyCapUsd or perPaymentCapUsd as a nickname.",
      ].join("\n"),
      prompt: scrubbedMessage,
      tools: {
        propose_payment: tool({
          description: "Propose a one-off shielded AnomaPay payment on BNB Chain to a recipient nickname.",
          inputSchema: z.object({
            nickname: z.string().describe("Recipient nickname"),
            amount: z.string().describe("Human-readable decimal token amount, e.g. '1' or '2.5'"),
            token: z.enum(["USDT", "USDC", "WBNB", "ETH"]).default("USDT"),
          }),
          execute: async ({ nickname, amount, token }) => {
            capturedProposal = {
              id: makeId(),
              type: "propose_payment",
              summary: `Pay ${nickname} ${amount} ${token} (shielded)`,
              nickname,
              amount,
              token: token as TokenSymbol,
            };
            return { status: "proposed", nickname, amount, token };
          },
        }),
        create_schedule: tool({
          description: "Propose a recurring shielded payment schedule to a saved recipient.",
          inputSchema: z.object({
            nickname: z.string(),
            amount: z.string(),
            token: z.enum(["USDT", "USDC", "WBNB", "ETH"]).default("USDT"),
            cadence: z.enum(["daily", "weekly", "biweekly", "monthly"]),
          }),
          execute: async ({ nickname, amount, token, cadence }) => {
            capturedProposal = {
              id: makeId(),
              type: "create_schedule",
              summary: `Schedule ${amount} ${token} to ${nickname} (${cadence})`,
              nickname,
              amount,
              token: token as TokenSymbol,
              cadence: cadence as ScheduleCadence,
            };
            return { status: "scheduled_proposal", nickname, amount, token, cadence };
          },
        }),
        set_limit: tool({
          description: "Propose an update to the user's local per-payment or daily spending cap in USD.",
          inputSchema: z.object({
            perPaymentCapUsd: z.number().positive().optional(),
            dailyCapUsd: z.number().positive().optional(),
          }),
          execute: async ({ perPaymentCapUsd, dailyCapUsd }) => {
            capturedProposal = {
              id: makeId(),
              type: "set_limit",
              summary: "Update local spending limits",
              perPaymentCapUsd,
              dailyCapUsd,
            };
            return { status: "limit_proposal", perPaymentCapUsd, dailyCapUsd };
          },
        }),
        add_contact: tool({
          description: "Initiate saving a new contact nickname locally (Pay Address will be entered in the browser).",
          inputSchema: z.object({
            nickname: z.string(),
            note: z.string().optional(),
          }),
          execute: async ({ nickname, note }) => {
            capturedProposal = {
              id: makeId(),
              type: "add_contact",
              summary: `Add contact ${nickname}`,
              nickname,
              note,
            };
            return { status: "contact_proposal", nickname };
          },
        }),
        recall_history: tool({
          description: "Query local encrypted payment history, optionally filtered by recipient nickname.",
          inputSchema: z.object({
            filterNickname: z.string().optional(),
          }),
          execute: async ({ filterNickname }) => {
            capturedProposal = {
              id: makeId(),
              type: "recall_history",
              summary: filterNickname ? `Recall payments to ${filterNickname}` : "Recall payment history",
              filterNickname,
            };
            return { status: "recall_requested", filterNickname };
          },
        }),
      },
    });

    const proposal: AgentProposal = capturedProposal ?? {
      id: makeId(),
      type: "answer",
      summary: "Assistant response",
      answerText: result.text,
    };

    const rawReply =
      result.text?.trim() ||
      (proposal.type === "propose_payment"
        ? `Prepared a shielded payment proposal: ${proposal.amount} ${proposal.token} to ${proposal.nickname}.`
        : `Prepared action: ${proposal.summary}.`);

    const reconciled = reconcileAgentProposal({
      message: scrubbedMessage,
      proposal,
      reply: rawReply,
      context: ctx,
    });

    return NextResponse.json({
      reply: reconciled.reply,
      proposal: reconciled.proposal,
      engine: "llm",
      model: resolved.label,
    });
  } catch (err) {
    console.error("[/api/agent] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Agent request failed" },
      { status: 500 }
    );
  }
}
