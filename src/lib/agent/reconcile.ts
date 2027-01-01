import { parseMessageLocally } from "@/lib/agent/local-parser";
import type { AgentProposal } from "@/lib/types";

interface ParserContext {
  knownNicknames: string[];
  perPaymentCapUsd?: number;
  dailyCapUsd?: number;
}

const RULE_FIELD_NAMES = new Set([
  "dailycapusd",
  "perpaymentcapusd",
  "allowlistenabled",
  "allowlistednicknames",
  "requireextraconfirmnewpayee",
  "updatedat",
]);

/** True when a proposed contact nickname is a settings field name, not a person. */
export function looksLikeRuleFieldName(nickname: string | undefined): boolean {
  if (!nickname) return false;
  const trimmed = nickname.trim();
  if (!trimmed) return false;
  if (RULE_FIELD_NAMES.has(trimmed.toLowerCase())) return true;
  const camelCase = /^[a-z][a-z0-9]*(?:[A-Z][A-Za-z0-9]*)+$/.test(trimmed);
  return camelCase && /(cap|limit|usd|rule)/i.test(trimmed);
}

export function isCapChangeRequest(message: string): boolean {
  const lower = message.trim().toLowerCase();
  if (!/\d/.test(lower)) return false;
  if (!/\b(cap|caps|limit|limits)\b/.test(lower)) return false;
  if (/^(send|pay|transfer)\b/.test(lower)) return false;
  return true;
}

function capReply(proposal: AgentProposal): string {
  const parts: string[] = [];
  if (proposal.perPaymentCapUsd !== undefined) parts.push("$" + proposal.perPaymentCapUsd + " per payment");
  if (proposal.dailyCapUsd !== undefined) parts.push("$" + proposal.dailyCapUsd + " daily");
  return "Prepared a spending rule update: " + (parts.join(" and ") || "review the caps below") + ".";
}

export function reconcileAgentProposal(params: {
  message: string;
  proposal: AgentProposal;
  reply: string;
  context: ParserContext;
}): { proposal: AgentProposal; reply: string } {
  const { message, context } = params;
  let proposal = params.proposal;
  let reply = params.reply;

  if (isCapChangeRequest(message)) {
    const local = parseMessageLocally(message, context);
    if (local.proposal.type === "set_limit") {
      const missing =
        (local.proposal.perPaymentCapUsd !== undefined && proposal.perPaymentCapUsd === undefined) ||
        (local.proposal.dailyCapUsd !== undefined && proposal.dailyCapUsd === undefined);
      if (proposal.type !== "set_limit" || missing) {
        proposal = {
          ...local.proposal,
          perPaymentCapUsd: local.proposal.perPaymentCapUsd ?? proposal.perPaymentCapUsd,
          dailyCapUsd: local.proposal.dailyCapUsd ?? proposal.dailyCapUsd,
        };
        reply = capReply(proposal);
      }
    }
  }

  if (proposal.type === "add_contact" && looksLikeRuleFieldName(proposal.nickname)) {
    proposal = {
      id: proposal.id,
      type: "answer",
      summary: "Ignored field name",
      answerText: "That looks like a settings field, not a contact name.",
    };
    reply = "That looks like a settings field, not a contact name.";
  }

  return { proposal, reply };
}
