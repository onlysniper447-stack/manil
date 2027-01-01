import type { Address } from "viem";
export type PinnedTokenSymbol = "USDT" | "USDC";

export interface PinnedTokenConfig {
  readonly symbol: PinnedTokenSymbol;
  readonly address: Address;
  readonly decimals: number;
}

export interface PinnedChainConfig {
  readonly chainId: 56;
  readonly chain: "bsc";
  readonly forwarderAddress: Address;
  readonly protocolAdapterAddress: Address;
  readonly tokens: Record<PinnedTokenSymbol, PinnedTokenConfig>;
}

/**
 * Pinned BSC (chainId 56) AnomaPay v2 contract and token addresses.
 * Verified against https://pay.v2.prod.heliax.app/configuration/all (2027-01-01).
 */
export const PINNED_BSC_CONFIG: PinnedChainConfig = {
  chainId: 56,
  chain: "bsc",
  forwarderAddress: "0x4902fdf89caa9f5957892367fe6ef2fa65daa607",
  protocolAdapterAddress: "0x96F77C57a9fD3C3bD9fa249dEd3D81335BFD053b",
  tokens: {
    USDT: {
      symbol: "USDT",
      address: "0x55d398326f99059ff775485246999027b3197955",
      decimals: 18,
    },
    USDC: {
      symbol: "USDC",
      address: "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d",
      decimals: 18,
    },
  },
} as const;

export function bscScanAddressUrl(address: string): string {
  return `https://bscscan.com/address/${address}`;
}

export interface ConfigVerificationResult {
  ok: boolean;
  mismatches: string[];
}

function sameAddress(a: string | undefined, b: string): boolean {
  return typeof a === "string" && a.toLowerCase() === b.toLowerCase();
}

/**
 * Compare a remote AnomaPay BSC configuration payload against PINNED_BSC_CONFIG.
 */
export function verifyRemoteBscConfig(
  raw: {
    chainId: number;
    forwarderAddress: string;
    protocolAdapterAddress?: string;
    tokens: Array<{ symbol: string; address: string; decimals: number }>;
  }
): ConfigVerificationResult {
  const mismatches: string[] = [];

  if (raw.chainId !== PINNED_BSC_CONFIG.chainId) {
    mismatches.push(`chainId mismatch: expected ${PINNED_BSC_CONFIG.chainId}, got ${raw.chainId}`);
  }

  if (!sameAddress(raw.forwarderAddress, PINNED_BSC_CONFIG.forwarderAddress)) {
    mismatches.push(
      `forwarderAddress mismatch: expected ${PINNED_BSC_CONFIG.forwarderAddress}, got ${raw.forwarderAddress}`
    );
  }

  if (
    raw.protocolAdapterAddress &&
    !sameAddress(raw.protocolAdapterAddress, PINNED_BSC_CONFIG.protocolAdapterAddress)
  ) {
    mismatches.push(
      `protocolAdapterAddress mismatch: expected ${PINNED_BSC_CONFIG.protocolAdapterAddress}, got ${raw.protocolAdapterAddress}`
    );
  }

  for (const symbol of ["USDT", "USDC"] as const) {
    const expected = PINNED_BSC_CONFIG.tokens[symbol];
    const remote = raw.tokens.find((t) => t.symbol === symbol);
    if (!remote) {
      mismatches.push(`missing pinned token ${symbol} in remote BSC config`);
      continue;
    }
    if (!sameAddress(remote.address, expected.address)) {
      mismatches.push(
        `${symbol} address mismatch: expected ${expected.address}, got ${remote.address}`
      );
    }
    if (remote.decimals !== expected.decimals) {
      mismatches.push(
        `${symbol} decimals mismatch: expected ${expected.decimals}, got ${remote.decimals}`
      );
    }
  }

  return { ok: mismatches.length === 0, mismatches };
}

/**
 * Hard guard invoked immediately before Permit2 EIP-712 signing.
 * Throws if the spender (forwarder), token address, token decimals, or chainId
 * deviates from PINNED_BSC_CONFIG.
 */
export function assertPinnedDepositTarget(params: {
  chainId: number;
  spender: string;
  tokenSymbol: PinnedTokenSymbol;
  tokenAddress: string;
  tokenDecimals: number;
}): void {
  if (params.chainId !== PINNED_BSC_CONFIG.chainId) {
    throw new Error(
      `Refusing to sign Permit2: unexpected chainId ${params.chainId} (expected ${PINNED_BSC_CONFIG.chainId}).`
    );
  }
  if (!sameAddress(params.spender, PINNED_BSC_CONFIG.forwarderAddress)) {
    throw new Error(
      `Refusing to sign Permit2: spender ${params.spender} does not match pinned BSC forwarder ${PINNED_BSC_CONFIG.forwarderAddress}.`
    );
  }
  const pinnedToken = PINNED_BSC_CONFIG.tokens[params.tokenSymbol];
  if (!sameAddress(params.tokenAddress, pinnedToken.address)) {
    throw new Error(
      `Refusing to sign Permit2: ${params.tokenSymbol} address ${params.tokenAddress} does not match pinned address ${pinnedToken.address}.`
    );
  }
  if (params.tokenDecimals !== pinnedToken.decimals) {
    throw new Error(
      `Refusing to sign Permit2: ${params.tokenSymbol} decimals ${params.tokenDecimals} do not match pinned ${pinnedToken.decimals}.`
    );
  }
}
