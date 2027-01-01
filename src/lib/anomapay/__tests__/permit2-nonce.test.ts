import { describe, expect, it } from "vitest";
import { generatePermit2Nonce } from "@/lib/anomapay/sdk";

describe("generatePermit2Nonce", () => {
  it("generates distinct 256-bit nonces per call that are not timestamps", () => {
    const seen = new Set<bigint>();
    const maxUint256 = (1n << 256n) - 1n;
    const nowMs = BigInt(Date.now());

    for (let i = 0; i < 32; i++) {
      const n = generatePermit2Nonce();
      expect(n).toBeGreaterThanOrEqual(0n);
      expect(n).toBeLessThanOrEqual(maxUint256);
      // Should not be close to a Unix millisecond timestamp (~1.8e12)
      expect(n > nowMs * 1000n).toBe(true);
      seen.add(n);
    }

    expect(seen.size).toBe(32);
  });
});
