import { afterEach, describe, expect, it, vi } from "vitest";
import { bytesToHex } from "viem";
import type { Parameters } from "@anomaorg/anoma-app-sdk";
import { AnomaPayV2Client, isDummyOrZeroSignature } from "@/lib/anomapay/client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("submitTransaction signature guard", () => {
  it("detects all-zero and dry-run dummy signatures (zero r/s with v=27)", () => {
    const dummy = new Uint8Array(65);
    dummy[64] = 27;
    const allZero = new Uint8Array(65);

    expect(isDummyOrZeroSignature(bytesToHex(dummy))).toBe(true);
    expect(isDummyOrZeroSignature(bytesToHex(allZero))).toBe(true);
    expect(isDummyOrZeroSignature("0x")).toBe(true);
    expect(isDummyOrZeroSignature("0x" + "11".repeat(64) + "1b")).toBe(false);
  });

  it("throws before any fetch when given a dummy or zero Permit2 signature", async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const client = new AnomaPayV2Client();

    const dummy = new Uint8Array(65);
    dummy[64] = 27;
    const dummyParams = {
      resources: [],
      permit2Data: {
        nonce: "12345",
        deadline: Math.floor(Date.now() / 1000) + 600,
        signature: bytesToHex(dummy),
      },
    } as unknown as Parameters;

    await expect(client.submitTransaction("bsc", dummyParams)).rejects.toThrow(
      /zero or dummy Permit2 signature/
    );

    const zeroParams = {
      resources: [],
      permit2Data: {
        nonce: "12345",
        deadline: Math.floor(Date.now() / 1000) + 600,
        signature: bytesToHex(new Uint8Array(65)),
      },
    } as unknown as Parameters;

    await expect(client.submitTransaction("bsc", zeroParams)).rejects.toThrow(
      /zero or dummy Permit2 signature/
    );

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
