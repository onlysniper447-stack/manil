import { beforeEach, describe, expect, it, vi } from "vitest";

interface RecordData {
  id: string;
  ciphertext: string;
  updatedAt: number;
}

const memory = vi.hoisted(() => ({
  records: new Map<string, RecordData>(),
  writes: 0,
}));

vi.mock("idb", () => {
  const read = async (_store: string, id: string) => structuredClone(memory.records.get(id));
  const write = async (record: RecordData) => {
    memory.writes++;
    memory.records.set(record.id, structuredClone(record));
    return record.id;
  };
  const db = {
    get: read,
    put: async (_store: string, record: RecordData) => write(record),
    delete: async (_store: string, id: string) => { memory.records.delete(id); },
    transaction: () => ({
      store: {
        get: async (id: string) => structuredClone(memory.records.get(id)),
        put: write,
      },
      abort: () => {},
      done: Promise.resolve(),
    }),
  };
  return { openDB: async () => db };
});

vi.mock("@/lib/anomapay/sdk", async () => {
  const crypto = await import("node:crypto");
  return {
    encryptVaultJson: async (key: Uint8Array, value: unknown) => {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("hex");
    },
    decryptVaultJson: async (key: Uint8Array, encrypted: string) => {
      const data = Buffer.from(encrypted, "hex");
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
      decipher.setAuthTag(data.subarray(12, 28));
      const plain = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
      return JSON.parse(plain.toString("utf8"));
    },
  };
});

import { EncryptedVault, VaultUnreadableError } from "@/lib/memory/vault";
import type { Contact } from "@/lib/types";

const key = new Uint8Array(32).fill(1);
const wrongKey = new Uint8Array(32).fill(2);
const contact: Contact = {
  id: "c1",
  nickname: "Private contact",
  payAddress: "private-pay-address",
  createdAt: 1,
};

describe("Encrypted vault overwrite protection", () => {
  beforeEach(() => {
    memory.records.clear();
    memory.writes = 0;
  });

  it("marks an undecryptable collection unreadable and refuses to overwrite its ciphertext", async () => {
    const owner = new EncryptedVault("test", key);
    await owner.saveContacts([contact]);
    const original = structuredClone(memory.records.get("test:contacts"));
    const writesBefore = memory.writes;
    const errors: string[] = [];

    const locked = new EncryptedVault("test", wrongKey, (error) => errors.push(error.message));
    const snapshot = await locked.loadSnapshot();

    expect(snapshot.contacts).toEqual([]);
    expect(locked.isUnreadable("contacts")).toBe(true);
    expect(locked.getUnreadableCollections()).toEqual(["contacts"]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("contacts");
    expect(errors[0]).not.toContain(original!.ciphertext);
    expect(errors[0]).not.toContain(contact.nickname);
    expect(errors[0]).not.toContain(contact.payAddress);

    await expect(locked.saveContacts(snapshot.contacts)).rejects.toBeInstanceOf(VaultUnreadableError);
    await expect(locked.clearAll()).rejects.toBeInstanceOf(VaultUnreadableError);
    expect(memory.records.get("test:contacts")).toEqual(original);
    expect(memory.writes).toBe(writesBefore);

    const restored = new EncryptedVault("test", key);
    expect((await restored.loadSnapshot()).contacts).toEqual([contact]);
    expect(restored.getUnreadableCollections()).toEqual([]);
  });

  it("blocks a write before any read when stored ciphertext cannot be decrypted", async () => {
    await new EncryptedVault("test", key).saveContacts([contact]);
    const original = structuredClone(memory.records.get("test:contacts"));
    const locked = new EncryptedVault("test", wrongKey);

    await expect(locked.saveContacts([])).rejects.toBeInstanceOf(VaultUnreadableError);
    expect(locked.isUnreadable("contacts")).toBe(true);
    expect(memory.records.get("test:contacts")).toEqual(original);
    expect(memory.writes).toBe(1);
  });

  it("allows reading and writing other collections independently", async () => {
    const owner = new EncryptedVault("test", key);
    await owner.saveContacts([contact]);
    memory.records.set("test:rules", { id: "test:rules", ciphertext: "00", updatedAt: 1 });

    const snapshot = await owner.loadSnapshot();
    expect(snapshot.contacts).toEqual([contact]);
    expect(owner.getUnreadableCollections()).toEqual(["rules"]);

    const updated = { ...contact, note: "Updated" };
    await owner.saveContacts([updated]);
    expect((await owner.loadSnapshot()).contacts).toEqual([updated]);
    expect(memory.records.get("test:rules")?.ciphertext).toBe("00");
  });

  it("saves concurrent writes to the same collection", async () => {
    const vault = new EncryptedVault("test", key);
    await Promise.all([vault.saveContacts([]), vault.saveContacts([contact])]);
    expect((await vault.loadSnapshot()).contacts).toEqual([contact]);
  });

  it("resets only unreadable collections and leaves readable ciphertext alone", async () => {
    const owner = new EncryptedVault("test", key);
    await owner.saveContacts([contact]);
    await owner.saveSchedules([]);
    const contactsBefore = structuredClone(memory.records.get("test:contacts"));

    memory.records.set("test:schedules", { id: "test:schedules", ciphertext: "00", updatedAt: 1 });
    const locked = new EncryptedVault("test", key);
    await locked.loadSnapshot();
    expect(locked.isUnreadable("schedules")).toBe(true);

    const removed = await locked.resetUnreadableCollections();
    expect(removed).toEqual(["schedules"]);
    expect(memory.records.has("test:schedules")).toBe(false);
    expect(memory.records.get("test:contacts")).toEqual(contactsBefore);
    expect(locked.getUnreadableCollections()).toEqual([]);

    await locked.saveSchedules([]);
    const restored = new EncryptedVault("test", key);
    expect((await restored.loadSnapshot()).schedules).toEqual([]);
    expect(restored.getUnreadableCollections()).toEqual([]);
  });
});
