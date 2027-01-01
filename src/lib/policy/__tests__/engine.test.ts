import { describe, expect, it } from "vitest";
import { evaluatePaymentPolicy, intentUsd } from "@/lib/policy/engine";
import {
  DEFAULT_SPENDING_RULES,
  type Contact,
  type PaymentIntentLog,
} from "@/lib/types";

const now = 1_800_000_000_000;
const contact: Contact = {
  id: "c1",
  nickname: "Kemi",
  payAddress: "test-pay-address",
  createdAt: now,
  lastPaidAt: now,
};

function log(overrides: Partial<PaymentIntentLog> = {}): PaymentIntentLog {
  return {
    id: "i1",
    prompt: "Send payment",
    actionType: "propose_payment",
    nickname: "Kemi",
    amount: "1",
    token: "USDT",
    status: "completed",
    createdAt: now,
    ...overrides,
  };
}

function evaluate(intents: PaymentIntentLog[], amount = "1") {
  return evaluatePaymentPolicy({
    proposal: {
      id: "p1",
      type: "propose_payment",
      summary: "Send payment",
      nickname: "Kemi",
      amount,
      token: "USDT",
    },
    contacts: [contact],
    rules: { ...DEFAULT_SPENDING_RULES, perPaymentCapUsd: 10, dailyCapUsd: 20 },
    intents,
    now,
  });
}

describe("USD payment policy", () => {
  it("uses amountUsd when present, including zero", () => {
    expect(intentUsd(log({ amount: "0.02", token: "WBNB", amountUsd: 12 }))).toBe(12);
    expect(intentUsd(log({ amount: "5", amountUsd: 0 }))).toBe(0);
  });

  it("falls back to the token amount for legacy records", () => {
    expect(intentUsd(log({ amount: "3.5" }))).toBe(3.5);
    expect(intentUsd(log({ amount: undefined }))).toBe(0);
    expect(intentUsd(log({ amount: "invalid" }))).toBe(0);
  });

  it("sums USD values and legacy amounts for the daily cap", () => {
    const result = evaluate([
      log({ amount: "0.02", token: "WBNB", amountUsd: 12 }),
      log({ amount: "3", token: "USDT", amountUsd: 3, status: "proving" }),
      log({ amount: "4.5", token: "USDC" }),
    ]);
    expect(result.dailySpentUsd).toBe(19.5);
    expect(result.remainingDailyUsd).toBe(0.5);
    expect(result.allowed).toBe(false);
    expect(result.reasons.join(" ")).toContain("Exceeds 24h daily cap");
  });

  it("counts a record with only amountUsd", () => {
    const result = evaluate([log({ amount: undefined, amountUsd: 7 })]);
    expect(result.dailySpentUsd).toBe(7);
    expect(result.allowed).toBe(true);
  });

  it("excludes old, unspent, and non-payment records", () => {
    const result = evaluate([
      log({ amountUsd: 2 }),
      log({ amountUsd: 8, createdAt: now - 24 * 60 * 60 * 1000 - 1 }),
      log({ amountUsd: 8, status: "approved_needs_funds" }),
      log({ amountUsd: 8, status: "blocked" }),
      log({ amountUsd: 8, status: "rejected" }),
      log({ amountUsd: 8, actionType: "create_schedule" }),
      log({ amount: undefined }),
    ], "3");
    expect(result.dailySpentUsd).toBe(2);
    expect(result.remainingDailyUsd).toBe(18);
    expect(result.allowed).toBe(true);
  });
});
