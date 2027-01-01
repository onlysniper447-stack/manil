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
