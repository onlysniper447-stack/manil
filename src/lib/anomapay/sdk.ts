"use client";

import type {
  AppResource,
  Parameters,
  Permit2Data,
  SupportedChainConfig,
  TokenRegistry,
  UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { bytesToHex, hexToBytes, parseUnits, type Address, type Hex } from "viem";
import { getOrCreateLocalTestSeed, type LocalSeedStore } from "@/lib/memory/vault";

/**
 * Deterministic message signed by the user's EVM wallet to derive their
 * non-custodial AnomaPay keyring in the browser.
 */
export const KEYRING_VERSION = "manil-keyring:v2";
export const KEYRING_SALT_V1 = "manil:bsc:v1";
export const KEYRING_SALT_V2 = "manil:bsc:v2";
export const OFFICIAL_ORIGIN = "https://manil-pay.netlify.app";

export function getKeyringSignMessage(
  address: Address,
  options?: { origin?: string; chainId?: number }
): string {
  const origin =
    options?.origin ??
    (typeof window !== "undefined" ? window.location.origin : OFFICIAL_ORIGIN);
  const chainId = options?.chainId ?? 56;
  return [
    "Authorize Manil to derive your local AnomaPay shielded keyring.",
    `Version: ${KEYRING_VERSION}`,
    `Origin: ${origin}`,
    `Chain ID: ${chainId}`,
    `Address: ${address}`,
    "Only sign this on manil-pay.netlify.app.",
    "Keys stay in your browser and are never sent to any server.",
  ].join("\n");
}

export const PERMIT2_ADDRESS: Address = "0x000000000022D473030F116dDEE9F6B43aC78BA3";

async function loadSdk() {
  return import("@anomaorg/anoma-app-sdk");
}

/**
 * Derives an AnomaPay UserKeyring deterministically from a wallet signature.
 */
export async function deriveKeyringFromSignature(
  signature: Hex,
  salt = KEYRING_SALT_V2
): Promise<{
  keyring: UserKeyring;
  payAddress: string;
  storageKey: Uint8Array<ArrayBuffer>;
  discoveryPublicKeyHex: string;
  discoveryPrivateKeyHex: string;
}> {
  const sdk = await loadSdk();
  const ikm = new Uint8Array(hexToBytes(signature)) as Uint8Array<ArrayBuffer>;
  const keyring = sdk.createUserKeyringFromIkm(ikm, salt);
  const payAddress = sdk.getPayAddressFromKeyring(keyring);
  const storageKey = new Uint8Array(
    keyring.encryptionKeyPair.privateKey
  ) as Uint8Array<ArrayBuffer>;

  return {
    keyring,
    payAddress,
    storageKey,
    discoveryPublicKeyHex: bytesToHex(keyring.discoveryKeyPair.publicKey).replace(/^0x/, ""),
    discoveryPrivateKeyHex: bytesToHex(keyring.discoveryKeyPair.privateKey).replace(/^0x/, ""),
  };
}

/**
 * Derives a per-profile random local test keyring (no wallet required) using
 * 32 random bytes stored once in IndexedDB.
 * Local test vault — cannot hold funds.
 */
export async function deriveLocalTestKeyring(options?: {
  seedStore?: LocalSeedStore;
}): Promise<{
  keyring: UserKeyring;
  payAddress: string;
  storageKey: Uint8Array<ArrayBuffer>;
  discoveryPublicKeyHex: string;
  discoveryPrivateKeyHex: string;
}> {
  const seed = await getOrCreateLocalTestSeed(options?.seedStore);
  const seedHex = bytesToHex(seed) as Hex;
  return deriveKeyringFromSignature(seedHex, "manil:local-vault:v2");
}

export async function validatePayAddress(candidate: string): Promise<boolean> {
  if (!candidate || candidate.trim().length < 100) return false;
  const sdk = await loadSdk();
  try {
    return sdk.isValidPayAddress(candidate.trim());
  } catch {
    return false;
  }
}

export async function generateSamplePayAddress(seedTag: string): Promise<string> {
  const sdk = await loadSdk();
  const enc = new TextEncoder().encode(`manil-sample-contact:${seedTag}`);
  const ikm = new Uint8Array(enc) as Uint8Array<ArrayBuffer>;
  const kr = sdk.createUserKeyringFromIkm(ikm, "manil:sample:v1");
  return sdk.getPayAddressFromKeyring(kr);
}

/**
 * Builds the EIP-712 Permit2 SignatureTransfer typed data for depositing an
 * ERC-20 token on BSC (chainId 56) into the AnomaPay forwarder.
 */

/**
 * Generates a cryptographically random 256-bit unsigned Permit2 nonce
 * using Web Crypto (crypto.getRandomValues) instead of a timestamp.
 */
export function generatePermit2Nonce(): bigint {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return BigInt(bytesToHex(bytes));
}

export function buildPermit2TypedData(params: {
  tokenAddress: Address;
  amountWei: bigint;
  spenderForwarder: Address;
  nonce: bigint;
  deadline: bigint;
  chainId?: number;
}) {
  return {
    domain: {
      name: "Permit2",
      chainId: params.chainId ?? 56,
      verifyingContract: PERMIT2_ADDRESS,
    },
    types: {
      PermitTransferFrom: [
        { name: "permitted", type: "TokenPermissions" },
        { name: "spender", type: "address" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
      TokenPermissions: [
        { name: "token", type: "address" },
        { name: "amount", type: "uint256" },
      ],
    },
    primaryType: "PermitTransferFrom" as const,
    message: {
      permitted: {
        token: params.tokenAddress,
        amount: params.amountWei,
      },
      spender: params.spenderForwarder,
      nonce: params.nonce,
      deadline: params.deadline,
    },
  };
}

/**
 * Builds a real SDK 2.0.1 Mint (Deposit) Parameters payload for BSC.
 * Runs WASM ARM bindings in the browser. Does NOT submit on-chain.
 */
export async function buildDepositParameters(params: {
  chainConfig: SupportedChainConfig;
  token: TokenRegistry;
  amountHuman: string;
  userAddress: Address;
  permit2Data: Permit2Data;
  keyring: UserKeyring;
}): Promise<{ parameters: Parameters; amountWei: bigint }> {
  const sdk = await loadSdk();
  const amountWei = parseUnits(params.amountHuman, params.token.decimals);
  const tb = await sdk.TransferBuilder.init(params.chainConfig.transferLogicVerifyingKey);
  const mintRes = tb.client.createMintResources({
    userAddress: params.userAddress,
    forwarderAddress: params.chainConfig.forwarderAddress,
    token: params.token.address,
    quantity: amountWei,
    keyring: params.keyring,
  });
  const parameters = tb.buildMintParameters(
    mintRes,
    params.permit2Data,
    params.userAddress,
    params.token.address,
    params.keyring
  );
  return { parameters, amountWei };
}

/**
 * Builds and signs a real SDK 2.0.1 shielded Transfer Parameters payload
 * using ParametersDraftResolver + PayloadBuilder.withAuthorization.
 * Requires unspent AppResource[] from the indexer; throws InsufficientResourcesError if unfunded.
 */
export async function buildShieldedTransferParameters(params: {
  chainConfig: SupportedChainConfig;
  token: TokenRegistry;
  amountHuman: string;
  recipientPayAddress: string;
  senderKeyring: UserKeyring;
  userResources: AppResource[];
}): Promise<{ parameters: Parameters; amountWei: bigint }> {
  const sdk = await loadSdk();
  const amountWei = parseUnits(params.amountHuman, params.token.decimals);
  const tb = await sdk.TransferBuilder.init(params.chainConfig.transferLogicVerifyingKey);
  const senderPublicKeys = sdk.getUserPublicKeysFromKeyring(params.senderKeyring);
  const recipientPublicKeys = sdk.decodePayAddress(params.recipientPayAddress);

  const resolver = new sdk.ParametersDraftResolver(
    tb,
    senderPublicKeys,
    params.senderKeyring.nullifierKeyPair.keys.privateKey,
    params.chainConfig
  );

  resolver.addReceiver({
    type: "AnomaAddress",
    token: params.token,
    quantity: amountWei,
    userPublicKeys: recipientPublicKeys,
  });

  const resolved = resolver.build(params.userResources);
  const parameters = new sdk.PayloadBuilder(resolved)
    .withAuthorization(params.senderKeyring.authorityKeyPair.privateKey)
    .build();

  return { parameters, amountWei };
}

export async function encryptVaultJson(
  storageKey: Uint8Array<ArrayBuffer>,
  value: unknown
): Promise<string> {
  const sdk = await loadSdk();
  return sdk.encryptJson(storageKey, value);
}

export async function decryptVaultJson<T>(
  storageKey: Uint8Array<ArrayBuffer>,
  encryptedHex: string
): Promise<T> {
  const sdk = await loadSdk();
  return sdk.decryptJson<T>(storageKey, encryptedHex, (_k, v) => v);
}
