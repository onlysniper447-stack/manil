# Manil — Video Pitch Script (~2 min 30 sec)

Target length: 2:30 (fits standard 2-3 minute hackathon pitch format).
Note: Proving takes ~18-60s on AnomaPay v2; pre-record or speed up the proving wait cleanly with a small timer overlay so the video stays crisp.

---

### [0:00 - 0:20] The Problem
**Visual:** Show a plain BEP-20 USDT transfer on BscScan (From, To, Amount all visible), then cut to Manil's clean dark workspace.
**Voiceover:**
"If you pay the same freelancer or contractor every week on BNB Chain, BscScan turns your wallet into a public payroll sheet. Everyone can see who you pay, how much, and how often. Privacy tools help, but managing 184-character Pay Addresses and recurring payouts by hand is painful."

---

### [0:20 - 0:45] What Manil Is
**Visual:** Pan across Manil's TopBar (BSC Mainnet 56 live badge, Pay Address chip), Agent Console, and Vault & Rules tab.
**Voiceover:**
"This is Manil, built for the AnomaPay track of the BNB Chain Privacy Hackathon. It's an AI payment memory layer for shielded transfers on BSC. You tell it who to pay, set spending rules, and schedule repeat payouts in plain English. All your memory stays encrypted in your browser's IndexedDB, and the LLM only ever sees nicknames, never Pay Addresses or keys."

---

### [0:45 - 1:30] Live Flow: Save Payee & Pay from Memory
**Visual:**
1. Open **Vault & Rules**, save "Ada" with her 184-char AnomaPay Pay Address (validated by SDK 2.0.1 `isValidPayAddress`).
2. In **Payment Agent**, type: `Pay Ada 1 USDT`.
3. Show the structured proposal card: local Pay Address resolved in browser, deterministic Policy Engine shows **Policy Passed**.
4. Click **Approve & Build Shielded Tx** (in live funded demo: show proving status -> completed BSC tx hash).
**Voiceover:**
"First I save Ada's Pay Address once into my encrypted local vault. Now I just type 'Pay Ada 1 USDT'. The agent proposes the transfer using only her nickname. Locally, Manil resolves Ada's Pay Address, checks my spending caps, and asks me to approve before building and signing the shielded AnomaPay transaction."

---

### [1:30 - 1:55] BscScan Privacy Comparison
**Visual:** Open **Privacy** tab -> show BscScan link to the settled shielded tx next to a plain BEP-20 transfer.
**Voiceover:**
"On BscScan, a normal USDT transfer exposes sender, recipient, token, and amount. With Manil through AnomaPay's Protocol Adapter on BSC, an on-chain observer sees the shielded transaction settle, not who I paid or how much."

---

### [1:55 - 2:20] Recurring Schedule & Deterministic Policy Block
**Visual:**
1. Type `Pay Ada 1 USDT every week` -> confirm & save schedule -> show it in Overview.
2. Type `Pay Ada 50 USDT` -> show the red **Blocked by Policy** card ("Exceeds per-payment cap of $5.00").
**Voiceover:**
"Repeat payments work the same way: 'Pay Ada 1 USDT every week' saves an encrypted schedule that surfaces for my approval when due. And if I type 'Pay Ada 50 USDT', my local policy engine blocks it immediately because of my $5 per-payment cap. The LLM cannot override it."

---

### [2:20 - 2:35] Ciphertext Proof & Honest Limits
**Visual:** Scroll to **Live IndexedDB Ciphertext Proof** in Privacy tab, showing raw AES-GCM hex blobs + Trust Model list.
**Voiceover:**
"Everything in IndexedDB is stored as AES-GCM ciphertext using the AnomaPay SDK. And we're upfront about what's still visible: deposits and withdrawals are public on BSC, the prover sees witness data while proving, and the indexer holds the discovery key. Manil makes AnomaPay easy for repeat payments without adding any new data leaks."
