import { describe, expect, it } from "vitest";
import { buildAgentRequestPayload, sanitizeMessageForAgent } from "@/lib/agent/sanitize";

const KEMI_ADDR = "A".repeat(184);
const UNKNOWN_ADDR = "B".repeat(184);

describe("LLM request data minimization", () => {
  it("omits recentPaymentsSummary, past amounts, past statuses, and caps on ordinary messages", () => {
    const payload = buildAgentRequestPayload({
      rawMessage: "Who have I paid recently?",
      contacts: [{ nickname: "Kemi", payAddress: KEMI_ADDR }],
      rules: { perPaymentCapUsd: 5, dailyCapUsd: 20 },
    });

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("recentPaymentsSummary");
    expect(serialized).not.toContain("approved_needs_funds");
    expect(serialized).not.toContain("blocked");
    expect(serialized).not.toContain("perPaymentCapUsd");
    expect(serialized).not.toContain("dailyCapUsd");
    expect(serialized).not.toContain(KEMI_ADDR);
    expect(payload.context).toEqual({ knownNicknames: ["Kemi"] });
  });

  it("includes spending caps only when the message mentions a limit or cap", () => {
    const payload = buildAgentRequestPayload({
      rawMessage: "Set my daily cap to 25 USDT",
      contacts: [{ nickname: "Kemi", payAddress: KEMI_ADDR }],
      rules: { perPaymentCapUsd: 5, dailyCapUsd: 20 },
    });

    expect(payload.context.perPaymentCapUsd).toBe(5);
    expect(payload.context.dailyCapUsd).toBe(20);
    expect("recentPaymentsSummary" in payload.context).toBe(false);
  });

  it("replaces known contact Pay Addresses with [CONTACT] and unknown long tokens with [LOCAL_PAY_ADDRESS]", () => {
    const msg = `Send to ${KEMI_ADDR} and also check ${UNKNOWN_ADDR}`;
    const scrubbed = sanitizeMessageForAgent(msg, [{ payAddress: KEMI_ADDR }]);

    expect(scrubbed).toBe("Send to [CONTACT] and also check [LOCAL_PAY_ADDRESS]");
    expect(scrubbed).not.toContain(KEMI_ADDR);
    expect(scrubbed).not.toContain(UNKNOWN_ADDR);
  });
});
