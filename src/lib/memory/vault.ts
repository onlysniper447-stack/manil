"use client";

import { openDB, type IDBPDatabase } from "idb";
import { decryptVaultJson, encryptVaultJson } from "@/lib/anomapay/sdk";
import {
  DEFAULT_SPENDING_RULES,
  type Contact,
  type PaymentIntentLog,
  type RecurringSchedule,
  type SpendingRules,
  type VaultSnapshot,
} from "@/lib/types";

const DB_NAME = "manil-encrypted-vault";
const DB_VERSION = 1;
const STORE_NAME = "collections";

export type VaultCollectionKey = "contacts" | "schedules" | "rules" | "intents";

interface StoredCipherRecord {
  id: string; // "<namespace>:<collection>"
  ciphertext: string; // AES-GCM hex produced by SDK encryptJson
  updatedAt: number;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

function recordKey(namespace: string, collection: VaultCollectionKey): string {
  return `${namespace}:${collection}`;
}

export class EncryptedVault {
  constructor(
    private readonly namespace: string,
    private readonly storageKey: Uint8Array<ArrayBuffer>
  ) {}

  private async readCollection<T>(
    collection: VaultCollectionKey,
    fallback: T
  ): Promise<T> {
    const db = await getDb();
    const rec = (await db.get(
      STORE_NAME,
      recordKey(this.namespace, collection)
    )) as StoredCipherRecord | undefined;
    if (!rec?.ciphertext) return fallback;
    try {
      return await decryptVaultJson<T>(this.storageKey, rec.ciphertext);
    } catch {
      return fallback;
    }
  }

  private async writeCollection<T>(
    collection: VaultCollectionKey,
    value: T
  ): Promise<void> {
    const db = await getDb();
    const ciphertext = await encryptVaultJson(this.storageKey, value);
    const record: StoredCipherRecord = {
      id: recordKey(this.namespace, collection),
      ciphertext,
      updatedAt: Date.now(),
    };
    await db.put(STORE_NAME, record);
  }

  async loadSnapshot(): Promise<VaultSnapshot> {
    const [contacts, schedules, rules, intents] = await Promise.all([
      this.readCollection<Contact[]>("contacts", []),
      this.readCollection<RecurringSchedule[]>("schedules", []),
      this.readCollection<SpendingRules>("rules", {
        ...DEFAULT_SPENDING_RULES,
        updatedAt: Date.now(),
      }),
      this.readCollection<PaymentIntentLog[]>("intents", []),
    ]);
    return { contacts, schedules, rules, intents };
  }

  async saveContacts(contacts: Contact[]): Promise<void> {
    await this.writeCollection("contacts", contacts);
  }

  async saveSchedules(schedules: RecurringSchedule[]): Promise<void> {
    await this.writeCollection("schedules", schedules);
  }

  async saveRules(rules: SpendingRules): Promise<void> {
    await this.writeCollection("rules", rules);
  }

  async saveIntents(intents: PaymentIntentLog[]): Promise<void> {
    await this.writeCollection("intents", intents);
  }

  /**
   * Returns raw AES-GCM ciphertext previews directly from IndexedDB so the
   * Privacy Inspector can prove nothing readable is stored at rest.
   */
  async inspectRawCiphertexts(): Promise<
    { collection: VaultCollectionKey; bytes: number; preview: string; updatedAt: number }[]
  > {
    const db = await getDb();
    const keys: VaultCollectionKey[] = ["contacts", "schedules", "rules", "intents"];
    const results = await Promise.all(
      keys.map(async (collection) => {
        const rec = (await db.get(
          STORE_NAME,
          recordKey(this.namespace, collection)
        )) as StoredCipherRecord | undefined;
        if (!rec) {
          return { collection, bytes: 0, preview: "(empty, not written yet)", updatedAt: 0 };
        }
        return {
          collection,
          bytes: Math.floor(rec.ciphertext.length / 2),
          preview: `${rec.ciphertext.slice(0, 64)}…${rec.ciphertext.slice(-16)}`,
          updatedAt: rec.updatedAt,
        };
      })
    );
    return results;
  }

  async clearAll(): Promise<void> {
    const db = await getDb();
    const keys: VaultCollectionKey[] = ["contacts", "schedules", "rules", "intents"];
    await Promise.all(
      keys.map((c) => db.delete(STORE_NAME, recordKey(this.namespace, c)))
    );
  }
}

export interface LocalSeedStore {
  get(key: string): Promise<Uint8Array | undefined>;
  set(key: string, value: Uint8Array): Promise<void>;
}

const SEED_DB_NAME = "manil-local-seed-v1";
const SEED_STORE_NAME = "seeds";
const DEFAULT_SEED_KEY = "local-test-seed";

async function getIdbSeedStore(): Promise<LocalSeedStore> {
  const db = await openDB(SEED_DB_NAME, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(SEED_STORE_NAME)) {
        database.createObjectStore(SEED_STORE_NAME);
      }
    },
  });
  return {
    async get(key: string) {
      const val = await db.get(SEED_STORE_NAME, key);
      if (val instanceof Uint8Array) return val;
      if (ArrayBuffer.isView(val)) return new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
      return undefined;
    },
    async set(key: string, value: Uint8Array) {
      await db.put(SEED_STORE_NAME, value, key);
    },
  };
}

/**
 * Loads or generates a per-profile 32-byte random seed for the local test vault,
 * stored once in IndexedDB. Never uses a hardcoded or shared seed.
 */
export async function getOrCreateLocalTestSeed(
  store?: LocalSeedStore
): Promise<Uint8Array<ArrayBuffer>> {
  const backing = store ?? (await getIdbSeedStore());
  const existing = await backing.get(DEFAULT_SEED_KEY);
  if (existing && existing.byteLength === 32) {
    const copy = new Uint8Array(new ArrayBuffer(32));
    copy.set(existing);
    return copy;
  }
  const fresh = new Uint8Array(new ArrayBuffer(32));
  crypto.getRandomValues(fresh);
  await backing.set(DEFAULT_SEED_KEY, fresh);
  return fresh;
}
