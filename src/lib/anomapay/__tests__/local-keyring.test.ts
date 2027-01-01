import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { deriveLocalTestKeyring } from "@/lib/anomapay/sdk";
import type { LocalSeedStore } from "@/lib/memory/vault";

function createMemorySeedStore(): LocalSeedStore {
  const map = new Map<string, Uint8Array>();
  return {
    async get(key) {
      return map.get(key);
    },
    async set(key, value) {
      map.set(key, new Uint8Array(value));
    },
  };
}

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("Per-profile random local test keyring", () => {
  it("derives distinct keys for two fresh profiles and persists within a profile", async () => {
    const profileA = createMemorySeedStore();
    const profileB = createMemorySeedStore();

    const a1 = await deriveLocalTestKeyring({ seedStore: profileA });
    const a2 = await deriveLocalTestKeyring({ seedStore: profileA });
    const b1 = await deriveLocalTestKeyring({ seedStore: profileB });

    expect(a1.payAddress).toBe(a2.payAddress);
    expect(a1.payAddress).not.toBe(b1.payAddress);
    expect(Buffer.from(a1.storageKey).toString("hex")).not.toBe(
      Buffer.from(b1.storageKey).toString("hex")
    );
  });

  it("removes the hardcoded public test seed from the codebase", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectFiles(srcRoot).filter(
      (f) => !f.endsWith("local-keyring.test.ts")
    );
    const forbidden = "4d616e696c";
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `Found forbidden constant seed in ${file}`).not.toContain(forbidden);
    }
  });
});
