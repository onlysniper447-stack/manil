# X Post Draft — Manil (For Yusuf's Review)

> Draft only. Nothing has been posted. Edit freely before posting.

---

## Option A (short, direct)

Most people leak the most privacy on repeat crypto payments. You pay the same designer or teammate every week on BNB Chain, and anyone looking at BscScan can map your whole payroll in two minutes.

I built Manil for the BNB Chain Privacy Hackathon on the AnomaPay track. It is a simple payment agent that remembers your payees, recurring schedules, and spending caps inside encrypted browser storage, then sends shielded transfers on BSC through AnomaPay.

The model only ever sees nicknames and amounts. Pay Addresses and keys stay in your browser, and local spending rules block anything over your cap before you sign.

Live app: https://manil-pay.netlify.app
Code: https://github.com/onlysniper447-stack/manil
Demo video: [ADD_VIDEO_URL]

Built with @anoma / AnomaPay on @BNBCHAIN.

---

## Option B (slightly more personal)

Built something small and practical for the BNB Chain Privacy Hackathon (AnomaPay track): Manil.

Using private payments regularly is still annoying because you have to copy long Pay Addresses, track who you paid, and remember weekly payouts. Doing it on a normal public wallet is easier, but everyone you pay ends up on BscScan.

Manil keeps your contacts, schedules, and spending limits encrypted locally in IndexedDB, lets you type things like "Pay Tunde 15 USDT every week", enforces your caps locally, and routes the transfer privately through AnomaPay on BSC.

Honest about the limits too: deposits and withdrawals are still public on BSC, and the prover sees witness data while generating proofs. Manil just avoids adding a server database or leaking addresses to an LLM.

Try it: https://manil-pay.netlify.app
Repo: https://github.com/onlysniper447-stack/manil

@BNBCHAIN @anoma
