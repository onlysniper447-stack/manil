import type {
  EncryptedResource,
  FeeResponse,
  Parameters,
  SupportedChainConfig,
  TokenBalancesResponse,
  TokenPriceResponse,
  TokenRegistry,
} from "@anomaorg/anoma-app-sdk";
import type { Address } from "viem";

export const ANOMAPAY_BACKEND_URL =
  process.env.NEXT_PUBLIC_ANOMAPAY_BACKEND_URL ?? "https://pay.v2.prod.heliax.app";

export const ANOMAPAY_INDEXER_URL =
  process.env.NEXT_PUBLIC_ANOMAPAY_INDEXER_URL ?? "https://galileo.v2.prod.heliax.app";

export interface RawBackendToken {
  symbol: string;
  name: string;
  decimals: number;
  address: Address;
  feeEnabled: boolean;
  swapProviders?: string[];
  kind?: string;
}

export interface RawChainConfiguration {
  chain: string;
  chainId: number;
  caip2ChainId: string;
  enabled: boolean;
  testnet: boolean;
  protocolAdapterAddress: Address;
  trivialLogicVerifyingKey: string;
  transferLogicVerifyingKey: string;
  forwarderAddress: Address;
  percentageFee: number;
  feeDiscoveryPk: string;
  feeEncryptionPk: string;
  feeAuthorityPk: string;
  feeNullifierKeyCommitment: string;
  genericCallForwarderAddress: Address;
  genericCallLogicVerifyingKey: string;
  tokens: RawBackendToken[];
  settings?: {
    maxResources?: number;
  };
}

export interface BackendHealth {
  status: string;
  version: string;
  service: string;
  api_version: string;
  transactions_enabled: boolean;
}

export interface IndexerHealth {
  status: string;
  version: string;
  service: string;
  api_version: string;
  indexed_chains: { chain_id: number; last_block: number }[];
  indexing_progress?: {
    chain_id: number;
    block_height: number;
    latest_processed_block: number;
  }[];
}

export interface Permit2AllowanceResponse {
  erc20Allowance: string;
}

export interface EstimateDurationResponse {
  totalResources: number;
  estimatedQueueWaitSeconds: number;
  estimatedProcessingSeconds: number;
  estimatedTotalSeconds: number;
}

export interface TransactionResultResponse {
  requestId?: string;
  status: string;
  txHash?: string;
  transactionHash?: string;
  error?: string;
}

interface GalileoTagsResponse {
  resources: {
    chain: number;
    resources: {
      resource_payload: { blob: string };
      transaction_hash: string;
      transaction_timestamp: number;
    }[];
  }[];
}

function bigIntReplacer(_key: string, value: unknown): unknown {
  return typeof value === "bigint" ? value.toString() : value;
}

function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/^_/, "");
}

function formatEncodedResource(resource: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(resource).map(([k, v]) => [camelToSnake(k), v])
  );
}

/**
 * Confirmed v2 wire serializer (matches Nv() in live anomapay.app bundle).
 * Only inner EncodedResource fields are converted to snake_case; outer keys
 * (nullifierKey, witnessData, permit2Data, etc.) remain camelCase.
 * Verified HTTP 200 against /transactions/bsc/estimate-duration and /estimate-fee.
 */
export function formatV2Parameters(params: Parameters): { resources: Record<string, unknown>[] } {
  return {
    resources: params.resources.map((entry) => {
      if ("consumed" in entry) {
        const { resource, ...rest } = entry.consumed;
        return {
          consumed: {
            ...rest,
            resource: formatEncodedResource(resource as unknown as Record<string, unknown>),
          },
        };
      }
      const { resource, ...rest } = entry.created;
      return {
        created: {
          ...rest,
          resource: formatEncodedResource(resource as unknown as Record<string, unknown>),
        },
      };
    }),
  };
}

export function serializeParameters(params: Parameters): string {
  return JSON.stringify(formatV2Parameters(params), bigIntReplacer);
}

export function mapRawChainToSupportedConfig(
  raw: RawChainConfiguration
): SupportedChainConfig {
  const tokens: TokenRegistry[] = raw.tokens.map((t) => ({
    address: t.address,
    decimals: t.decimals,
    name: t.name,
    symbol: t.symbol,
    network: raw.chain,
    feeEnabled: t.feeEnabled,
  }));

  return {
    chainId: raw.chainId,
    enabled: raw.enabled,
    testnet: raw.testnet,
    protocolAdapterAddress: raw.protocolAdapterAddress,
    transferLogicVerifyingKey: raw.transferLogicVerifyingKey,
    forwarderAddress: raw.forwarderAddress,
    percentageFee: raw.percentageFee,
    baseFee: 0,
    resourceFee: 0,
    genericCallForwarderAddress: raw.genericCallForwarderAddress,
    genericCallLogicVerifyingKey: raw.genericCallLogicVerifyingKey,
    network: raw.chain,
    networkName: raw.chain === "bsc" ? "BNB Smart Chain" : raw.chain,
    tokens,
    feePublicKeys: {
      discoveryPk: raw.feeDiscoveryPk,
      encryptionPk: raw.feeEncryptionPk,
      authorityPk: raw.feeAuthorityPk,
      nullifierKeyCommitment: raw.feeNullifierKeyCommitment,
    } as unknown as SupportedChainConfig["feePublicKeys"],
    explorerUrl: raw.chainId === 56 ? "https://bscscan.com" : undefined,
    explorerName: raw.chainId === 56 ? "BscScan" : undefined,
  };
}


/**
 * Validates that any Permit2 ECDSA signature present in Parameters is not
 * empty, all-zero, or a dry-run dummy signature (zero r or s).
 */
export function isDummyOrZeroSignature(sig: unknown): boolean {
  if (typeof sig !== "string") return true;
  const clean = sig.trim().toLowerCase();
  const hex = clean.startsWith("0x") ? clean.slice(2) : clean;
  if (!/^[0-9a-f]{130}$/.test(hex)) return true;
  const r = hex.slice(0, 64);
  const s = hex.slice(64, 128);
  const zero32 = "0".repeat(64);
  return r === zero32 || s === zero32;
}

function collectPermit2Signatures(node: unknown, out: unknown[] = []): unknown[] {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectPermit2Signatures(item, out);
    return out;
  }
  const rec = node as Record<string, unknown>;
  if ("permit2Data" in rec && rec.permit2Data && typeof rec.permit2Data === "object") {
    const p2 = rec.permit2Data as Record<string, unknown>;
    out.push(p2.signature);
  }
  for (const [k, v] of Object.entries(rec)) {
    if (k !== "permit2Data" && v && typeof v === "object") {
      collectPermit2Signatures(v, out);
    }
  }
  return out;
}

export function assertValidSubmissionParameters(params: Parameters): void {
  const sigs = collectPermit2Signatures(params);
  for (const sig of sigs) {
    if (isDummyOrZeroSignature(sig)) {
      throw new Error(
        "Refusing to submit transaction: zero or dummy Permit2 signature detected."
      );
    }
  }
}

export class AnomaPayV2Client {
  constructor(
    public readonly backendUrl = ANOMAPAY_BACKEND_URL,
    public readonly indexerUrl = ANOMAPAY_INDEXER_URL
  ) {}

  private checkGeoStatus(res: Response) {
    if (res.status === 451) {
      throw new Error(
        "Geo-restricted (HTTP 451): pay.v2.prod.heliax.app is unavailable from US/restricted regions. Access from a non-US IP."
      );
    }
  }

  async getBackendHealth(): Promise<BackendHealth> {
    const res = await fetch(`${this.backendUrl}/health`);
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Backend health failed (${res.status})`);
    return res.json();
  }

  async getConfigurationAll(): Promise<{ configurations: RawChainConfiguration[] }> {
    const res = await fetch(`${this.backendUrl}/configuration/all`);
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Configuration fetch failed (${res.status})`);
    return res.json();
  }

  async getBscConfiguration(): Promise<{
    raw: RawChainConfiguration;
    config: SupportedChainConfig;
  }> {
    const { configurations } = await this.getConfigurationAll();
    const raw = configurations.find((c) => c.chainId === 56);
    if (!raw) throw new Error("BSC (chainId 56) not present in live AnomaPay configuration.");
    return { raw, config: mapRawChainToSupportedConfig(raw) };
  }

  async getTokenPrices(networkTokens: string[]): Promise<TokenPriceResponse> {
    const qs = new URLSearchParams({ tokens: networkTokens.join(",") });
    const res = await fetch(`${this.backendUrl}/tokens/prices?${qs.toString()}`);
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Token prices failed (${res.status})`);
    return res.json();
  }

  async getWalletBalances(
    network: string,
    walletAddress: Address
  ): Promise<TokenBalancesResponse> {
    const res = await fetch(`${this.backendUrl}/tokens/${network}/${walletAddress}/balances`);
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Wallet balances failed (${res.status})`);
    return res.json();
  }

  async getPermit2Allowance(
    network: string,
    owner: Address,
    tokenAddress: Address
  ): Promise<Permit2AllowanceResponse> {
    const res = await fetch(
      `${this.backendUrl}/tokens/${network}/${owner}/permit2/${tokenAddress}/allowance`
    );
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Permit2 allowance failed (${res.status})`);
    return res.json();
  }

  /** Read-only proving duration estimate against live v2 backend. */
  async estimateDuration(
    network: string,
    params: Parameters
  ): Promise<EstimateDurationResponse> {
    const res = await fetch(`${this.backendUrl}/transactions/${network}/estimate-duration`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serializeParameters(params),
    });
    this.checkGeoStatus(res);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Estimate duration failed (${res.status}): ${text}`);
    }
    return res.json();
  }

  /** Read-only protocol fee estimate against live v2 backend. */
  async estimateFee(
    network: string,
    feeToken: Address,
    params: Parameters
  ): Promise<FeeResponse> {
    const res = await fetch(`${this.backendUrl}/transactions/${network}/estimate-fee`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        { feeToken, transaction: formatV2Parameters(params) },
        bigIntReplacer
      ),
    });
    this.checkGeoStatus(res);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Estimate fee failed (${res.status}): ${text}`);
    }
    return res.json();
  }

  /**
   * Submits a built Parameters payload to the v2 Transaction Service.
   * Only call when the user has explicitly signed & approved a funded tx.
   */
  async submitTransaction(
    network: string,
    params: Parameters
  ): Promise<{ requestId: string }> {
    assertValidSubmissionParameters(params);
    const res = await fetch(`${this.backendUrl}/transactions/${network}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serializeParameters(params),
    });
    this.checkGeoStatus(res);
    const text = await res.text();
    if (!res.ok) {
      throw new Error(`Submit transaction failed (${res.status}): ${text}`);
    }
    return JSON.parse(text);
  }

  async getTransactionResult(requestId: string): Promise<TransactionResultResponse> {
    const res = await fetch(`${this.backendUrl}/transactions/${requestId}`);
    this.checkGeoStatus(res);
    if (!res.ok) throw new Error(`Transaction result failed (${res.status})`);
    return res.json();
  }

  observeTransactionStatus(
    requestId: string,
    onStatus?: (status: string) => void,
    signal?: AbortSignal
  ): Promise<TransactionResultResponse> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let cleanup = () => {};
      const done = (fn: () => void) => {
        if (settled) return;
        settled = true;
        cleanup();
        fn();
      };

      signal?.addEventListener(
        "abort",
        () => done(() => reject(new DOMException("Aborted", "AbortError"))),
        { once: true }
      );

      const handleUpdate = (status: string) => {
        onStatus?.(status);
        if (status === "completed") {
          done(() => {
            this.getTransactionResult(requestId).then(resolve, reject);
          });
        } else if (status === "failed") {
          done(() =>
            this.getTransactionResult(requestId)
              .then((r) => reject(new Error(r.error || "AnomaPay transaction failed.")))
              .catch(() => reject(new Error("AnomaPay transaction failed.")))
          );
        }
      };

      if (typeof EventSource === "undefined") {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const poll = async () => {
          if (settled) return;
          try {
            const res = await this.getTransactionResult(requestId);
            handleUpdate(res.status);
          } catch (err) {
            done(() => reject(err instanceof Error ? err : new Error(String(err))));
            return;
          }
          if (!settled) timer = setTimeout(poll, 2000);
        };
        cleanup = () => {
          if (timer) clearTimeout(timer);
        };
        poll();
        return;
      }

      const source = new EventSource(`${this.backendUrl}/transactions/${requestId}/status`);
      cleanup = () => source.close();
      source.addEventListener("status", (event) => {
        const data = JSON.parse((event as MessageEvent).data) as { status: string };
        handleUpdate(data.status);
      });
      source.addEventListener("error", () => {
        done(() => reject(new Error("SSE status stream disconnected.")));
      });
    });
  }

  // ---- Galileo v2 Indexer (uses x-discovery-key header per live v2 bundle) ----

  async getIndexerHealth(): Promise<IndexerHealth> {
    const res = await fetch(`${this.indexerUrl}/health`);
    if (!res.ok) throw new Error(`Indexer health failed (${res.status})`);
    return res.json();
  }

  async registerDiscoveryKey(publicKeyHex: string, privateKeyHex: string): Promise<unknown> {
    const res = await fetch(`${this.indexerUrl}/add_key`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_key: publicKeyHex, private_key: privateKeyHex }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Indexer add_key failed (${res.status}): ${txt}`);
    }
    return res.json();
  }

  async checkKeySync(discoveryPrivateKeyHex: string): Promise<unknown> {
    const res = await fetch(`${this.indexerUrl}/sync-status`, {
      headers: { "x-discovery-key": discoveryPrivateKeyHex },
    });
    if (!res.ok) return null;
    return res.json();
  }

  async getIndexedResources(discoveryPrivateKeyHex: string): Promise<EncryptedResource[]> {
    const res = await fetch(`${this.indexerUrl}/tags`, {
      headers: { "x-discovery-key": discoveryPrivateKeyHex },
    });
    if (res.status === 401 || res.status === 404) return [];
    if (!res.ok) throw new Error(`Indexer resources failed (${res.status})`);
    const json = (await res.json()) as GalileoTagsResponse;
    if (!Array.isArray(json?.resources)) return [];
    return json.resources.flatMap((chainGroup) =>
      chainGroup.resources.map((item) => ({
        payload: `0x${item.resource_payload.blob.replace(/^0x/i, "").toLowerCase()}`,
        transactionHash: item.transaction_hash,
        transactionTimestamp: item.transaction_timestamp,
        chainId: chainGroup.chain,
      }))
    );
  }

  async getNullifyingTransactions(nullifiers: string[]): Promise<unknown[]> {
    if (nullifiers.length === 0) return [];
    const res = await fetch(`${this.indexerUrl}/nullifying-transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nullifiers }),
    });
    if (!res.ok) throw new Error(`Nullifying transactions failed (${res.status})`);
    return res.json();
  }
}

export const anomaClient = new AnomaPayV2Client();
