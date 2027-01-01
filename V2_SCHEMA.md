# AnomaPay v2 HTTP Wire Schema (Confirmed)

Reversed from the live `https://anomapay.app/assets/index-CfFzbsl0.js` bundle (`Nv`, `Mk`, `R5`, `D5`, `I5`) and verified with **HTTP 200 OK** against `https://pay.v2.prod.heliax.app` on Jan 1, 2027.

---

## 1. Backend (`https://pay.v2.prod.heliax.app`)

All paths dropped the legacy `/api/v1` prefix from SDK 0.18.1:

| Method & Path | Purpose | Status Verified |
|---|---|---|
| `GET /health` | Service version & `transactions_enabled` | 200 OK |
| `GET /configuration/all` | Supported chains, contracts, verifying keys, tokens | 200 OK (451 from US IPs) |
| `GET /tokens/prices?tokens=bsc:<addr>,...` | USD prices (`network:address` format) | 200 OK |
| `GET /tokens/{network}/{address}/balances` | EVM wallet ERC-20 balances | 200 OK |
| `GET /tokens/{network}/{owner}/permit2/{token}/allowance` | Permit2 allowance | 200 OK |
| `POST /transactions/{network}/estimate-duration` | Proving queue + processing estimate | **200 OK** |
| `POST /transactions/{network}/estimate-fee` | Protocol fee estimate | **200 OK** |
| `POST /transactions/{network}` | Submit signed Mint / Transfer / Burn | Schema matches above (not called with live funds) |
| `GET /transactions/{id}` | Final transaction result / txHash | 404 on unknown ID |
| `GET /transactions/{id}/status` | SSE status stream (`event: status`) | 200 OK SSE |

### Exact `Parameters` Wire Serialization (`Nv`)

SDK 2.0.1 produces `Parameters = { resources: ({ consumed: ConsumedResource } | { created: CreatedResource })[] }`.

Before `JSON.stringify(payload, bigIntReplacer)` (where `bigint -> v.toString()`):
- **Convert ONLY the inner `resource` object keys from `camelCase` to `snake_case`**:
  - `isEphemeral` -> `is_ephemeral`
  - `quantity` -> `quantity` (stringified uint256)
  - `logicRef` -> `logic_ref`
  - `labelRef` -> `label_ref`
  - `valueRef` -> `value_ref`
  - `nonce` -> `nonce`
  - `randSeed` -> `rand_seed`
  - `nkCommitment` -> `nk_commitment`
- **Keep outer keys `camelCase`**: `consumed`, `created`, `nullifierKey`, `witnessData`, `permit2Data`, `senderWalletAddress`, `tokenContractAddress`, etc.

### Exact `Permit2Data` Requirements (Why Phase A Dry-Run Hit 422)

1. `deadline`: must be a **JSON number** (Unix seconds, e.g. `1798802400`), NOT a string.
2. `nonce`: decimal uint256 string (or 32-byte base64 random nonce).
3. `signature`: 65-byte ECDSA signature (hex `0x...` or base64) with valid recovery byte `v = 27` (`0x1b`) or `28` (`0x1c`). Passing `v = 0` (`0x00...00`) causes Rocket to reject with HTTP 422.

### Verified Live Responses (Jan 1, 2027)

- `POST /transactions/bsc/estimate-duration` -> `200 OK`:
```json
{"totalResources":2,"estimatedQueueWaitSeconds":0.0,"estimatedProcessingSeconds":18.485088919288643,"estimatedTotalSeconds":18.485088919288643}
```
- `POST /transactions/bsc/estimate-fee` with `{ feeToken, transaction: formatV2Parameters(params) }` -> `200 OK`:
```json
{"percentageFee":"0","baseFee":"0","token":{"name":"Tether USD","symbol":"USDT","decimals":18}}
```

---

## 2. Galileo v2 Indexer (`https://galileo.v2.prod.heliax.app`)

- `GET /health` -> 200 OK
- `POST /add_key` -> `{ "public_key": "<hex>", "private_key": "<hex>" }`
- `GET /sync-status` -> **Pass discovery private key in HTTP header `x-discovery-key`** (NOT as a URL path segment)
- `GET /tags` -> **Pass discovery private key in HTTP header `x-discovery-key`**
  - Response maps `resources.flatMap(c => c.resources.map(r => ({ payload: '0x' + r.resource_payload.blob, transactionHash: r.transaction_hash, transactionTimestamp: r.transaction_timestamp, chainId: c.chain })))` into `EncryptedResource[]` for `deserializeResourcesPayload`.
- `POST /nullifying-transactions` -> `{ "nullifiers": ["0x..."] }` -> 200 OK
