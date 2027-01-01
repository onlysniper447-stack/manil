import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Hex } from "viem";
import {
  deriveKeyringFromSignature,
  getKeyringSignMessage,
  KEYRING_SALT_V1,
  KEYRING_SALT_V2,
  KEYRING_VERSION,
} from "@/lib/anomapay/sdk";

// Allow @anomaorg/anoma-app-sdk to load its local WASM in Node Vitest if needed
const origFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (urlStr.includes(".wasm") && urlStr.startsWith("file://")) {
    const filePath = new URL(urlStr).pathname;
    const bytes = fs.readFileSync(filePath);
    return new Response(bytes, { headers: { "content-type": "application/wasm" } });
  }
  return origFetch(input, init);
}) as typeof fetch;

// Also make sure wasm exists in node_modules if SDK uses relative path
void path;

describe("Keyring message binding and v2 salt", () => {
  it("binds origin, version manil-keyring:v2, chainId 56, and address", () => {
    const addr = "0x5f08cf760e06e96f104291313210e806a8ddf1f5" as const;
    const msg = getKeyringSignMessage(addr, {
      origin: "https://manil-pay.netlify.app",
      chainId: 56,
    });
    expect(msg).toContain(`Version: ${KEYRING_VERSION}`);
    expect(msg).toContain("Origin: https://manil-pay.netlify.app");
    expect(msg).toContain("Chain ID: 56");
    expect(msg).toContain(`Address: ${addr}`);
    expect(msg).toContain("Only sign this on manil-pay.netlify.app.");
  });

  it("derives different keyrings for v1 and v2 salts from the exact same signature", async () => {
    const sampleSig = ("0x" + "ab".repeat(64) + "1b") as Hex;
    const v1 = await deriveKeyringFromSignature(sampleSig, KEYRING_SALT_V1);
    const v2 = await deriveKeyringFromSignature(sampleSig, KEYRING_SALT_V2);
    const v2Default = await deriveKeyringFromSignature(sampleSig);

    expect(v1.payAddress).not.toBe(v2.payAddress);
    expect(v1.discoveryPublicKeyHex).not.toBe(v2.discoveryPublicKeyHex);
    expect(v1.discoveryPrivateKeyHex).not.toBe(v2.discoveryPrivateKeyHex);
    expect(Buffer.from(v1.storageKey).toString("hex")).not.toBe(
      Buffer.from(v2.storageKey).toString("hex")
    );
    expect(v2Default.payAddress).toBe(v2.payAddress);
  });
});
