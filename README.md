# Manil

Shielded payment memory on BNB Chain, built for the BNB Chain Privacy Hackathon (AnomaPay track).

Manil remembers who you pay, recurring schedules, and spending caps in encrypted browser storage, then routes payouts as shielded AnomaPay transfers on BSC so recipients and amounts stay off BscScan.

- **Live app:** https://manil-pay.netlify.app
- **Repo:** https://github.com/onlysniper447-stack/manil
- **Workspace:** `/app`

## Stack

- Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- `@anomaorg/anoma-app-sdk@2.0.1` (keyring derivation, Pay Addresses, AES-GCM `encryptJson`/`decryptJson`, WASM Mint/Transfer builders)
- AnomaPay v2 APIs on BNB Smart Chain (chain 56)
- wagmi + viem (BSC wallet connection, Permit2)
- IndexedDB (`idb`) for local encrypted vault storage
- Vercel AI SDK (`ai`) with deterministic local parser fallback when no LLM key is set

## Run locally

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000` for the landing page and `http://localhost:3000/app` for the workspace.

No LLM API key is required to test locally; without `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`, `/api/agent` falls back to the built-in deterministic parser.

## Honest privacy model

### Exactly what leaves the browser

- **`POST /api/agent` (LLM proxy or local parser):**
  - Your scrubbed message text: known contact Pay Addresses are replaced client-side with `[CONTACT]`, and any other 120+ character token is replaced with `[LOCAL_PAY_ADDRESS]`.
  - Saved payee **nicknames only** (`knownNicknames`).
  - Your spending caps (`perPaymentCapUsd`, `dailyCapUsd`) **only when your message mentions a cap or limit**.
  - **Never sent:** payment history (`recentPaymentsSummary` is not sent), past payment amounts or statuses, Pay Addresses, schedules, or keys.
- **AnomaPay v2 backend (`pay.v2.prod.heliax.app`, client-side):** read-only BSC config, token prices, wallet balances, Permit2 allowance, and dry-run duration/fee estimates. When live ZK proving runs, Anoma's proving service temporarily sees unencrypted witness data to generate proofs (it cannot spend funds).
- **Galileo v2 indexer (`galileo.v2.prod.heliax.app`, client-side):** your discovery key (`x-discovery-key` header) when syncing incoming shielded notes.
- **BNB Smart Chain (chain 56):** deposits (Permit2 Mint) and withdrawals (Burn) are public on BscScan. Shielded transfers inside AnomaPay hide sender, recipient, and amount.

### Other boundaries

- **Mainnet only:** AnomaPay runs on BSC mainnet (chain 56) with no testnet. Live transfers require a small amount of real BSC USDT or USDC (18 decimals).
- **Region note:** All AnomaPay API calls run client-side from the user's browser (the Heliax v2 backend returns HTTP 451 to US IPs).
