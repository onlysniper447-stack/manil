"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount, useSignMessage } from "wagmi";
import type { SupportedChainConfig, UserKeyring } from "@anomaorg/anoma-app-sdk";
import { wagmiConfig } from "@/lib/wagmi";
import {
  anomaClient,
  type BackendHealth,
  type IndexerHealth,
  type RawChainConfiguration,
} from "@/lib/anomapay/client";
import {
  deriveKeyringFromSignature,
  deriveLocalTestKeyring,
  getKeyringSignMessage,
} from "@/lib/anomapay/sdk";
import { EncryptedVault, type VaultCollectionKey } from "@/lib/memory/vault";
import { verifyRemoteBscConfig } from "@/lib/config/chains";
import { KeyringSignModal } from "@/components/KeyringSignModal";
import {
  DEFAULT_SPENDING_RULES,
  type Contact,
  type PaymentIntentLog,
  type RecurringSchedule,
  type SpendingRules,
} from "@/lib/types";

export interface RawCipherPreview {
  collection: VaultCollectionKey;
  bytes: number;
  preview: string;
  updatedAt: number;
}

export interface LiveNetworkState {
  loading: boolean;
  error: string | null;
  configMismatches: string[];
  backendHealth: BackendHealth | null;
  indexerHealth: IndexerHealth | null;
  bscRaw: RawChainConfiguration | null;
  bscConfig: SupportedChainConfig | null;
  pricesUsd: Record<string, number>;
  bscIndexedBlock: number | null;
}

interface ManilContextValue {
  // Network & AnomaPay v2
  network: LiveNetworkState;
  refreshNetwork: () => Promise<void>;
  // Keyring
  keyring: UserKeyring | null;
  keyringMode: "locked" | "wallet" | "local-test";
  payAddress: string | null;
  discoveryPublicKeyHex: string | null;
  discoveryPrivateKeyHex: string | null;
  unlocking: boolean;
  unlockError: string | null;
  unlockWithWallet: () => Promise<void>;
  unlockLocalTestVault: () => Promise<void>;
  lockVault: () => void;
  // Encrypted memory
  contacts: Contact[];
  schedules: RecurringSchedule[];
  rules: SpendingRules;
  intents: PaymentIntentLog[];
  rawCiphertexts: RawCipherPreview[];
  // CRUD
  addContact: (c: Omit<Contact, "id" | "createdAt">) => Promise<Contact>;
  removeContact: (id: string) => Promise<void>;
  addSchedule: (s: Omit<RecurringSchedule, "id" | "createdAt">) => Promise<RecurringSchedule>;
  toggleScheduleStatus: (id: string) => Promise<void>;
  removeSchedule: (id: string) => Promise<void>;
  updateRules: (patch: Partial<SpendingRules>) => Promise<void>;
  logIntent: (entry: Omit<PaymentIntentLog, "id" | "createdAt">) => Promise<PaymentIntentLog>;
  markContactPaid: (nickname: string) => Promise<void>;
  refreshCiphertexts: () => Promise<void>;
  // Triggered from Panels into Chat
  pendingChatPrompt: string | null;
  setPendingChatPrompt: (prompt: string | null) => void;
}

const ManilContext = createContext<ManilContextValue | null>(null);

export function useManil(): ManilContextValue {
  const ctx = useContext(ManilContext);
  if (!ctx) throw new Error("useManil must be used within Providers");
  return ctx;
}

function ManilStateProvider({ children }: { children: React.ReactNode }) {
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();

  const [network, setNetwork] = useState<LiveNetworkState>({
    loading: true,
    error: null,
    configMismatches: [],
    backendHealth: null,
    indexerHealth: null,
    bscRaw: null,
    bscConfig: null,
    pricesUsd: { USDT: 1, USDC: 1 },
    bscIndexedBlock: null,
  });

  const [keyring, setKeyring] = useState<UserKeyring | null>(null);
  const [keyringMode, setKeyringMode] = useState<"locked" | "wallet" | "local-test">("locked");
  const [payAddress, setPayAddress] = useState<string | null>(null);
  const [discoveryPublicKeyHex, setDiscoveryPublicKeyHex] = useState<string | null>(null);
  const [discoveryPrivateKeyHex, setDiscoveryPrivateKeyHex] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [pendingSignMessage, setPendingSignMessage] = useState<string>("");

  const vaultRef = useRef<EncryptedVault | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [schedules, setSchedules] = useState<RecurringSchedule[]>([]);
  const [rules, setRules] = useState<SpendingRules>(DEFAULT_SPENDING_RULES);
  const [intents, setIntents] = useState<PaymentIntentLog[]>([]);
  const [rawCiphertexts, setRawCiphertexts] = useState<RawCipherPreview[]>([]);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);

  const refreshNetwork = useCallback(async () => {
    setNetwork((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [backendHealth, indexerHealth, bscResult] = await Promise.all([
        anomaClient.getBackendHealth(),
        anomaClient.getIndexerHealth(),
        anomaClient.getBscConfiguration(),
      ]);

      const usdt = bscResult.raw.tokens.find((t) => t.symbol === "USDT");
      const usdc = bscResult.raw.tokens.find((t) => t.symbol === "USDC");
      const priceQueries = [usdt, usdc]
        .filter(Boolean)
        .map((t) => `bsc:${t!.address}`);

      const pricesUsd: Record<string, number> = { USDT: 1, USDC: 1 };
      if (priceQueries.length > 0) {
        try {
          const pRes = await anomaClient.getTokenPrices(priceQueries);
          for (const p of pRes.prices) {
            if (usdt && p.address.toLowerCase() === usdt.address.toLowerCase()) {
              pricesUsd.USDT = p.usdPrice;
            }
            if (usdc && p.address.toLowerCase() === usdc.address.toLowerCase()) {
              pricesUsd.USDC = p.usdPrice;
            }
          }
        } catch {
          // Non-fatal: keep $1 stable fallback
        }
      }

      const verification = verifyRemoteBscConfig(bscResult.raw);
      const mismatchMsg = verification.ok
        ? null
        : `Remote BSC config mismatch: ${verification.mismatches.join("; ")}`;

      const bscIdx = indexerHealth.indexed_chains.find((c) => c.chain_id === 56);

      setNetwork({
        loading: false,
        error: mismatchMsg,
        configMismatches: verification.mismatches,
        backendHealth,
        indexerHealth,
        bscRaw: bscResult.raw,
        bscConfig: bscResult.config,
        pricesUsd,
        bscIndexedBlock: bscIdx?.last_block ?? null,
      });
    } catch (err) {
      setNetwork((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to reach AnomaPay v2 backend",
      }));
    }
  }, []);

  useEffect(() => {
    refreshNetwork();
  }, [refreshNetwork]);

  const hydrateVault = useCallback(
    async (namespace: string, storageKey: Uint8Array<ArrayBuffer>) => {
      const vault: EncryptedVault = new EncryptedVault(namespace, storageKey, () => {
        if (vaultRef.current !== vault) return;
        const collections = vault.getUnreadableCollections().join(", ");
        setVaultError(
          `Could not decrypt some vault data (${collections}). The existing encrypted data has been preserved, and changes to the affected collections are blocked. Unlock the vault again with the correct key.`
        );
      });
      vaultRef.current = vault;
      setVaultError(null);
      const snap = await vault.loadSnapshot();
      setContacts(snap.contacts);
      setSchedules(snap.schedules);
      setRules(snap.rules);
      setIntents(snap.intents);
      const raw = await vault.inspectRawCiphertexts();
      setRawCiphertexts(raw);
    },
    []
  );

  const unlockWithWallet = useCallback(async () => {
    if (!address) {
      setUnlockError("Connect a BSC wallet first.");
      return;
    }
    setUnlockError(null);
    setPendingSignMessage(getKeyringSignMessage(address, { chainId: 56 }));
    setSignModalOpen(true);
  }, [address]);

  const confirmWalletSign = useCallback(async () => {
    if (!address || !pendingSignMessage) return;
    setUnlocking(true);
    setUnlockError(null);
    try {
      const sig = await signMessageAsync({ message: pendingSignMessage });
      const derived = await deriveKeyringFromSignature(sig);
      setKeyring(derived.keyring);
      setPayAddress(derived.payAddress);
      setDiscoveryPublicKeyHex(derived.discoveryPublicKeyHex);
      setDiscoveryPrivateKeyHex(derived.discoveryPrivateKeyHex);
      setKeyringMode("wallet");
      setSignModalOpen(false);
      await hydrateVault(`${address.toLowerCase()}:v2`, derived.storageKey);
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : "Wallet signature rejected");
    } finally {
      setUnlocking(false);
    }
  }, [address, pendingSignMessage, signMessageAsync, hydrateVault]);

  const unlockLocalTestVault = useCallback(async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      const derived = await deriveLocalTestKeyring();
      setKeyring(derived.keyring);
      setPayAddress(derived.payAddress);
      setDiscoveryPublicKeyHex(derived.discoveryPublicKeyHex);
      setDiscoveryPrivateKeyHex(derived.discoveryPrivateKeyHex);
      setKeyringMode("local-test");
      await hydrateVault("local-test-vault", derived.storageKey);
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : "Failed to initialize local keyring");
    } finally {
      setUnlocking(false);
    }
  }, [hydrateVault]);

  const lockVault = useCallback(() => {
    vaultRef.current = null;
    setVaultError(null);
    setKeyring(null);
    setPayAddress(null);
    setDiscoveryPublicKeyHex(null);
    setDiscoveryPrivateKeyHex(null);
    setKeyringMode("locked");
    setContacts([]);
    setSchedules([]);
    setRules(DEFAULT_SPENDING_RULES);
    setIntents([]);
    setRawCiphertexts([]);
  }, []);

  // Auto-unlock local test vault on first load if no wallet is connected so UI renders real encrypted IndexedDB state immediately
  useEffect(() => {
    if (keyringMode === "locked" && !unlocking) {
      unlockLocalTestVault();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshCiphertexts = useCallback(async () => {
    if (!vaultRef.current) return;
    setRawCiphertexts(await vaultRef.current.inspectRawCiphertexts());
  }, []);

  const addContact = useCallback(
    async (c: Omit<Contact, "id" | "createdAt">) => {
      const item: Contact = {
        ...c,
        id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      const next = [...contacts.filter((x) => x.nickname.toLowerCase() !== c.nickname.toLowerCase()), item];
      vaultRef.current?.assertWritable("contacts");
      setContacts(next);
      if (vaultRef.current) {
        await vaultRef.current.saveContacts(next);
        await refreshCiphertexts();
      }
      return item;
    },
    [contacts, refreshCiphertexts]
  );

  const removeContact = useCallback(
    async (id: string) => {
      const next = contacts.filter((c) => c.id !== id);
      vaultRef.current?.assertWritable("contacts");
      setContacts(next);
      if (vaultRef.current) {
        await vaultRef.current.saveContacts(next);
        await refreshCiphertexts();
      }
    },
    [contacts, refreshCiphertexts]
  );

  const addSchedule = useCallback(
    async (s: Omit<RecurringSchedule, "id" | "createdAt">) => {
      const item: RecurringSchedule = {
        ...s,
        id: `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      const next = [item, ...schedules];
      vaultRef.current?.assertWritable("schedules");
      setSchedules(next);
      if (vaultRef.current) {
        await vaultRef.current.saveSchedules(next);
        await refreshCiphertexts();
      }
      return item;
    },
    [schedules, refreshCiphertexts]
  );

  const toggleScheduleStatus = useCallback(
    async (id: string) => {
      const next = schedules.map((s) =>
        s.id === id ? { ...s, status: s.status === "active" ? ("paused" as const) : ("active" as const) } : s
      );
      vaultRef.current?.assertWritable("schedules");
      setSchedules(next);
      if (vaultRef.current) {
        await vaultRef.current.saveSchedules(next);
        await refreshCiphertexts();
      }
    },
    [schedules, refreshCiphertexts]
  );

  const removeSchedule = useCallback(
    async (id: string) => {
      const next = schedules.filter((s) => s.id !== id);
      vaultRef.current?.assertWritable("schedules");
      setSchedules(next);
      if (vaultRef.current) {
        await vaultRef.current.saveSchedules(next);
        await refreshCiphertexts();
      }
    },
    [schedules, refreshCiphertexts]
  );

  const updateRules = useCallback(
    async (patch: Partial<SpendingRules>) => {
      const next: SpendingRules = {
        ...rules,
        ...patch,
        updatedAt: Date.now(),
      };
      vaultRef.current?.assertWritable("rules");
      setRules(next);
      if (vaultRef.current) {
        await vaultRef.current.saveRules(next);
        await refreshCiphertexts();
      }
    },
    [rules, refreshCiphertexts]
  );

  const logIntent = useCallback(
    async (entry: Omit<PaymentIntentLog, "id" | "createdAt">) => {
      const item: PaymentIntentLog = {
        ...entry,
        id: `int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      const next = [item, ...intents].slice(0, 100);
      vaultRef.current?.assertWritable("intents");
      setIntents(next);
      if (vaultRef.current) {
        await vaultRef.current.saveIntents(next);
        await refreshCiphertexts();
      }
      return item;
    },
    [intents, refreshCiphertexts]
  );

  const markContactPaid = useCallback(
    async (nickname: string) => {
      const next = contacts.map((c) =>
        c.nickname.toLowerCase() === nickname.toLowerCase()
          ? { ...c, lastPaidAt: Date.now() }
          : c
      );
      vaultRef.current?.assertWritable("contacts");
      setContacts(next);
      if (vaultRef.current) {
        await vaultRef.current.saveContacts(next);
        await refreshCiphertexts();
      }
    },
    [contacts, refreshCiphertexts]
  );

  return (
    <ManilContext.Provider
      value={{
        network,
        refreshNetwork,
        keyring,
        keyringMode,
        payAddress,
        discoveryPublicKeyHex,
        discoveryPrivateKeyHex,
        unlocking,
        unlockError,
        unlockWithWallet,
        unlockLocalTestVault,
        lockVault,
        contacts,
        schedules,
        rules,
        intents,
        rawCiphertexts,
        addContact,
        removeContact,
        addSchedule,
        toggleScheduleStatus,
        removeSchedule,
        updateRules,
        logIntent,
        markContactPaid,
        refreshCiphertexts,
        pendingChatPrompt,
        setPendingChatPrompt,
      }}
    >
      {vaultError && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-3xl rounded-lg border border-[#F87171]/40 bg-[#21151D] px-4 py-3 text-sm text-[#FCA5A5] shadow-lg"
        >
          {vaultError}
        </div>
      )}
      {children}
      <KeyringSignModal
        open={signModalOpen}
        message={pendingSignMessage}
        signing={unlocking}
        error={unlockError}
        onConfirm={confirmWalletSign}
        onClose={() => {
          if (!unlocking) setSignModalOpen(false);
        }}
      />
    </ManilContext.Provider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ManilStateProvider>{children}</ManilStateProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
