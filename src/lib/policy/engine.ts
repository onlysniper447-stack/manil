import type {
  AgentProposal,
  Contact,
  PaymentIntentLog,
  PolicyEvaluation,
  SpendingRules,
} from "@/lib/types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function intentUsd(log: Pick<PaymentIntentLog, "amount" | "amountUsd">): number {
  if (log.amountUsd !== undefined) return log.amountUsd;
  // Legacy records stored only the token amount.
  return Number.parseFloat(log.amount ?? "0") || 0;
}

/**
 * Deterministic local policy engine.
 * Runs entirely in the browser against decrypted local memory.
 * The LLM cannot bypass, modify, or override these checks.
 */
export function evaluatePaymentPolicy(params: {
  proposal: AgentProposal;
  contacts: Contact[];
  rules: SpendingRules;
  intents: PaymentIntentLog[];
  tokenUsdPrice?: number;
  now?: number;
}): PolicyEvaluation {
  const { proposal, contacts, rules, intents, tokenUsdPrice = 1, now = Date.now() } = params;
  const reasons: string[] = [];

  // Calculate today's completed or proving spend
  const cutoff = now - ONE_DAY_MS;
  const dailySpentUsd = intents
    .filter(
      (i) =>
        i.actionType === "propose_payment" &&
        (i.status === "completed" || i.status === "proving") &&
        i.createdAt >= cutoff &&
        (i.amountUsd !== undefined || Boolean(i.amount))
    )
    .reduce((sum, i) => sum + intentUsd(i), 0);

  const remainingDailyUsd = Math.max(0, rules.dailyCapUsd - dailySpentUsd);

  if (proposal.type !== "propose_payment") {
    return {
      allowed: true,
      requiresExtraConfirmation: false,
      reasons: [],
      dailySpentUsd,
      remainingDailyUsd,
    };
  }

  const amountNum = Number.parseFloat(proposal.amount ?? "");
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    reasons.push("Payment amount must be greater than 0.");
  }

  const amountUsd = (Number.isFinite(amountNum) ? amountNum : 0) * tokenUsdPrice;

  // Resolve contact locally by nickname (Pay Addresses are never sent to the LLM)
  const targetNick = (proposal.nickname ?? "").trim().toLowerCase();
  const resolvedContact = contacts.find(
    (c) => c.nickname.trim().toLowerCase() === targetNick
  );

  if (!resolvedContact) {
    reasons.push(
      proposal.nickname
        ? `Unknown recipient "${proposal.nickname}". Save their AnomaPay Pay Address to your encrypted vault first.`
        : "No recipient specified."
    );
  }

  if (rules.allowlistEnabled && resolvedContact) {
    const allowedSet = new Set(
      rules.allowlistedNicknames.map((n) => n.trim().toLowerCase())
    );
    if (!allowedSet.has(resolvedContact.nickname.trim().toLowerCase())) {
      reasons.push(
        `"${resolvedContact.nickname}" is not on your active recipient allowlist.`
      );
    }
  }

  if (amountUsd > rules.perPaymentCapUsd) {
    reasons.push(
      `Exceeds per-payment cap of $${rules.perPaymentCapUsd.toFixed(2)} (requested ~$${amountUsd.toFixed(2)}).`
    );
  }

  if (dailySpentUsd + amountUsd > rules.dailyCapUsd) {
    reasons.push(
      `Exceeds 24h daily cap of $${rules.dailyCapUsd.toFixed(2)} ($${dailySpentUsd.toFixed(2)} already spent; $${remainingDailyUsd.toFixed(2)} remaining).`
    );
  }

  const isNewPayee = Boolean(resolvedContact && !resolvedContact.lastPaidAt);
  const requiresExtraConfirmation = Boolean(
    rules.requireExtraConfirmNewPayee && isNewPayee
  );

  return {
    allowed: reasons.length === 0,
    requiresExtraConfirmation,
    reasons,
    dailySpentUsd,
    remainingDailyUsd,
    resolvedContact,
  };
}

export function computeNextDueAt(
  cadence: "daily" | "weekly" | "biweekly" | "monthly",
  fromMs = Date.now()
): number {
  const days =
    cadence === "daily"
      ? 1
      : cadence === "weekly"
        ? 7
        : cadence === "biweekly"
          ? 14
          : 30;
  return fromMs + days * ONE_DAY_MS;
}
