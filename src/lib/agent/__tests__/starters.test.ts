import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseMessageLocally } from "@/lib/agent/local-parser";
import { looksLikeRuleFieldName, reconcileAgentProposal } from "@/lib/agent/reconcile";
import type { AgentProposal } from "@/lib/types";

const starters = [
  { prompt: "Cap each payment at 5 USDT, and 20 USDT a day", type: "set_limit" },
  { prompt: "Send Kemi 2 USDT", type: "propose_payment" },
  { prompt: "Send Kemi 40 USDT", type: "propose_payment" },
  { prompt: "Pay Tunde 15 USDT every week", type: "create_schedule" },
] as const;

const generateText = vi.hoisted(() => vi.fn());

vi.mock("ai", () => ({
  generateText,
  tool: (definition: unknown) => definition,
}));

vi.mock("@ai-sdk/openai", () => ({
  openai: () => ({ id: "mock-openai" }),
}));

vi.mock("@ai-sdk/anthropic", () => ({
  anthropic: () => ({ id: "mock-anthropic" }),
}));

describe("starter prompts", () => {
  it("local parser maps each starter prompt to the right action", () => {
    for (const starter of starters) {
      const out = parseMessageLocally(starter.prompt, { knownNicknames: ["Kemi", "Tunde"] });
      expect(out.proposal.type).toBe(starter.type);
    }
    const caps = parseMessageLocally(starters[0].prompt, { knownNicknames: [] });
    expect(caps.proposal.perPaymentCapUsd).toBe(5);
    expect(caps.proposal.dailyCapUsd).toBe(20);
  });

  it("turns a field-name contact proposal for the cap prompt into set_limit", () => {
    const bad: AgentProposal = {
      id: "p1",
      type: "add_contact",
      summary: "Add contact dailyCapUsd",
      nickname: "dailyCapUsd",
    };
    const out = reconcileAgentProposal({
      message: starters[0].prompt,
      proposal: bad,
      reply: "Prepared action: Add contact dailyCapUsd.",
      context: { knownNicknames: [] },
    });
    expect(out.proposal.type).toBe("set_limit");
    expect(out.proposal.perPaymentCapUsd).toBe(5);
    expect(out.proposal.dailyCapUsd).toBe(20);
    expect(looksLikeRuleFieldName("dailyCapUsd")).toBe(true);
    expect(looksLikeRuleFieldName("Kemi")).toBe(false);
  });
});

describe("POST /api/agent with mocked LLM", () => {
  beforeEach(() => {
    generateText.mockReset();
    process.env.OPENAI_API_KEY = "test-key";
  });

  async function post(message: string) {
    const { POST } = await import("@/app/api/agent/route");
    const res = await POST(
      new Request("http://localhost/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, context: { knownNicknames: ["Kemi", "Tunde"] } }),
      })
    );
    return res.json();
  }

  it("returns the right action for all four starter prompts", async () => {
    generateText.mockImplementation(async ({ prompt, tools }: { prompt: string; tools: Record<string, { execute: (input: unknown) => Promise<unknown> }> }) => {
      if (prompt.startsWith("Cap each")) {
        await tools.add_contact.execute({ nickname: "dailyCapUsd" });
        return { text: "" };
      }
      if (prompt === "Send Kemi 2 USDT") {
        await tools.propose_payment.execute({ nickname: "Kemi", amount: "2", token: "USDT" });
        return { text: "" };
      }
      if (prompt === "Send Kemi 40 USDT") {
        await tools.propose_payment.execute({ nickname: "Kemi", amount: "40", token: "USDT" });
        return { text: "" };
      }
      await tools.create_schedule.execute({ nickname: "Tunde", amount: "15", token: "USDT", cadence: "weekly" });
      return { text: "" };
    });

    for (const starter of starters) {
      const data = await post(starter.prompt);
      expect(data.proposal.type).toBe(starter.type);
      expect(data.engine).toBe("llm");
    }
    const caps = await post(starters[0].prompt);
    expect(caps.proposal.perPaymentCapUsd).toBe(5);
    expect(caps.proposal.dailyCapUsd).toBe(20);
    expect(caps.proposal.nickname).toBeUndefined();
  });
});
