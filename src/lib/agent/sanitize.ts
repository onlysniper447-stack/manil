import type { Contact, SpendingRules } from "@/lib/types";

const LIMIT_KEYWORDS = /\b(cap|caps|limit|limits|daily|per[- ]?payment|max|maximum|spending|rule|rules)\b/i;

export function mentionsLimit(message: string): boolean {
  return LIMIT_KEYWORDS.test(message);
}

/**
 * Scrubs Pay Addresses client-side before sending any text to /api/agent:
 * 1. Any known contact's Pay Address is replaced with [CONTACT].
 * 2. Any other contiguous 120+ char token is replaced with [LOCAL_PAY_ADDRESS].
 */
export function sanitizeMessageForAgent(
  raw: string,
  contacts: Array<Pick<Contact, "payAddress">>
): string {
  let out = raw;
  for (const c of contacts) {
    const addr = c.payAddress?.trim();
    if (addr && addr.length >= 20 && out.includes(addr)) {
      out = out.split(addr).join("[CONTACT]");
    }
  }
  return out.replace(/[A-Za-z0-9_-]{120,}/g, "[LOCAL_PAY_ADDRESS]");
}

export interface AgentRequestPayload {
  message: string;
  context: {
    knownNicknames: string[];
    perPaymentCapUsd?: number;
    dailyCapUsd?: number;
  };
}

/**
 * Builds the minimal payload sent to POST /api/agent.
 * Never includes payment history, past amounts, or past statuses.
 * Only includes spending caps when the user's message mentions a limit/cap.
 */
export function buildAgentRequestPayload(params: {
  rawMessage: string;
  contacts: Array<Pick<Contact, "nickname" | "payAddress">>;
  rules: Pick<SpendingRules, "perPaymentCapUsd" | "dailyCapUsd">;
}): AgentRequestPayload {
  const safeMessage = sanitizeMessageForAgent(params.rawMessage, params.contacts);
  const context: AgentRequestPayload["context"] = {
    knownNicknames: params.contacts.map((c) => c.nickname),
  };

  if (mentionsLimit(params.rawMessage)) {
    context.perPaymentCapUsd = params.rules.perPaymentCapUsd;
    context.dailyCapUsd = params.rules.dailyCapUsd;
  }

  return {
    message: safeMessage,
    context,
  };
}
