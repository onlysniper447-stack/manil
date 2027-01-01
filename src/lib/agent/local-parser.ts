import type { AgentProposal, ScheduleCadence, TokenSymbol } from "@/lib/types";

interface ParserContext {
  knownNicknames: string[];
  perPaymentCapUsd?: number;
  dailyCapUsd?: number;
}

const VALID_TOKENS: TokenSymbol[] = ["USDT", "USDC", "WBNB", "ETH"];

function parseToken(raw?: string): TokenSymbol {
  const up = (raw ?? "USDT").toUpperCase();
  return VALID_TOKENS.includes(up as TokenSymbol) ? (up as TokenSymbol) : "USDT";
}

function makeId(): string {
  return "prop_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

/**
 * Deterministic fallback parser used when no LLM API key is configured.
 * Produces the exact same structured AgentProposal contract as the LLM tools.
 */
export function parseMessageLocally(
  message: string,
  ctx: ParserContext
): { reply: string; proposal: AgentProposal } {
  const text = message.trim();
  const lower = text.toLowerCase();

  // 1. Set spending limits
  if (/(limit|cap|max)/.test(lower) && /\d/.test(lower)) {
    const perMatch =
      lower.match(/(?:each|per|single)\s+payment\s+(?:cap|limit)?\s*(?:at|of|to|is|=)?\s*\$?(\d+(?:\.\d+)?)/) ??
      lower.match(/(?:per[- ]?payment|per[- ]?tx)\s*(?:limit|cap)?\s*(?:at|of|to|is|=)?\s*\$?(\d+(?:\.\d+)?)/) ??
      lower.match(/(?:limit|cap)\s*(?:each|per|single)?\s*(?:payment)?\s*(?:at|is|to|of|=)?\s*\$?(\d+(?:\.\d+)?)/);
    const dailyMatch =
      lower.match(/\$?(\d+(?:\.\d+)?)\s*(?:usdt|usdc|usd)?\s*(?:a day|per[- ]?day|daily|\/\s*day)/) ??
      lower.match(/(?:daily|per[- ]?day)\s*(?:limit|cap)?\s*(?:at|of|is|to|=)?\s*\$?(\d+(?:\.\d+)?)/);

    const perPaymentCapUsd = perMatch ? Number.parseFloat(perMatch[1]) : undefined;
    const dailyCapUsd = dailyMatch ? Number.parseFloat(dailyMatch[1]) : undefined;

    if (perPaymentCapUsd !== undefined || dailyCapUsd !== undefined) {
      const parts: string[] = [];
      if (perPaymentCapUsd !== undefined) parts.push("$" + perPaymentCapUsd + " per payment");
      if (dailyCapUsd !== undefined) parts.push("$" + dailyCapUsd + " daily");
      return {
        reply:
          "I've prepared a spending rule update: " +
          parts.join(" and ") +
          ". Confirm below to encrypt and save it to your local policy engine.",
        proposal: {
          id: makeId(),
          type: "set_limit",
          summary: "Update limits: " + parts.join(", "),
          perPaymentCapUsd,
          dailyCapUsd,
        },
      };
    }
  }

  // 2. Recall history
  if (/(who did i pay|who have i paid|last pay|history|paid this|what did i pay|recent payments)/.test(lower)) {
    const matchedNick = ctx.knownNicknames.find((n) => lower.includes(n.toLowerCase()));
    return {
      reply: matchedNick
        ? "Looking up your encrypted local payment history for " + matchedNick + "."
        : "Looking up your encrypted local payment history.",
      proposal: {
        id: makeId(),
        type: "recall_history",
        summary: matchedNick ? "Recall payments to " + matchedNick : "Recall all local payment history",
        filterNickname: matchedNick,
      },
    };
  }

  // 3. Recurring schedule
  const cadenceMatch = lower.match(/\b(every day|daily|every week|weekly|biweekly|every 2 weeks|every month|monthly)\b/);
  if (cadenceMatch && /(pay|send|schedule)/.test(lower)) {
    const rawCadence = cadenceMatch[1];
    const cadence: ScheduleCadence =
      rawCadence.includes("day") || rawCadence === "daily"
        ? "daily"
        : rawCadence.includes("bi") || rawCadence.includes("2")
          ? "biweekly"
          : rawCadence.includes("month")
            ? "monthly"
            : "weekly";

    const payMatch =
      text.match(/(?:pay|send|schedule)\s+([A-Za-z][A-Za-z0-9_-]{1,24})\s+\$?(\d+(?:\.\d+)?)\s*(USDT|USDC|WBNB|ETH)?/i) ??
      text.match(/(?:pay|send|schedule)\s+\$?(\d+(?:\.\d+)?)\s*(USDT|USDC|WBNB|ETH)?\s+to\s+([A-Za-z][A-Za-z0-9_-]{1,24})/i);

    if (payMatch) {
      const isAmountFirst = /^\d/.test(payMatch[1]);
      const nickname = isAmountFirst ? payMatch[3] : payMatch[1];
      const amount = isAmountFirst ? payMatch[1] : payMatch[2];
      const token = parseToken(isAmountFirst ? payMatch[2] : payMatch[3]);
      return {
        reply:
          "Drafted a " +
          cadence +
          " recurring schedule: " +
          amount +
          " " +
          token +
          " to " +
          nickname +
          ". Because your spending key never leaves this browser, Manil will surface it when due for your explicit approval.",
        proposal: {
          id: makeId(),
          type: "create_schedule",
          summary: "Schedule " + amount + " " + token + " to " + nickname + " (" + cadence + ")",
          nickname,
          amount,
          token,
          cadence,
        },
      };
    }
  }

  // 4. One-off payment
  const sendMatch =
    text.match(/(?:pay|send|transfer)\s+([A-Za-z][A-Za-z0-9_-]{1,24})\s+\$?(\d+(?:\.\d+)?)\s*(USDT|USDC|WBNB|ETH)?/i) ??
    text.match(/(?:pay|send|transfer)\s+\$?(\d+(?:\.\d+)?)\s*(USDT|USDC|WBNB|ETH)?\s+(?:to\s+)?([A-Za-z][A-Za-z0-9_-]{1,24})/i);

  if (sendMatch) {
    const isAmountFirst = /^\d/.test(sendMatch[1]);
    const nickname = isAmountFirst ? sendMatch[3] : sendMatch[1];
    const amount = isAmountFirst ? sendMatch[1] : sendMatch[2];
    const token = parseToken(isAmountFirst ? sendMatch[2] : sendMatch[3]);

    return {
      reply:
        "Prepared a shielded BSC payment proposal for " +
        amount +
        " " +
        token +
        " to " +
        nickname +
        ". Your local policy engine has evaluated it below.",
      proposal: {
        id: makeId(),
        type: "propose_payment",
        summary: "Pay " + nickname + " " + amount + " " + token + " (shielded)",
        nickname,
        amount,
        token,
      },
    };
  }

  // 5. Save contact
  const contactMatch = text.match(/(?:save|add|remember)\s+(?:contact\s+)?([A-Za-z][A-Za-z0-9_-]{1,24})/i);
  if (contactMatch) {
    const nickname = contactMatch[1];
    return {
      reply:
        "To save " +
        nickname +
        ", paste their AnomaPay Pay Address in the box below. It stays in this browser and is never sent to a model.",
      proposal: {
        id: makeId(),
        type: "add_contact",
        summary: "Add contact " + nickname + " (local vault)",
        nickname,
      },
    };
  }

  // 6. General answer
  const contactsInfo =
    ctx.knownNicknames.length > 0
      ? "Known payees in your vault: " + ctx.knownNicknames.join(", ") + "."
      : "No payees saved yet. Add one in Vault & Rules, or say 'Save Kemi'.";

  const limitsLine =
    ctx.perPaymentCapUsd !== undefined && ctx.dailyCapUsd !== undefined
      ? "\n\nCurrent limits: $" + ctx.perPaymentCapUsd + "/payment, $" + ctx.dailyCapUsd + "/day. "
      : "\n\n";

  return {
    reply:
      'I can draft a payment, save a schedule, or change a spending cap. Try:\n• "Send Kemi 2 USDT"\n• "Pay Tunde 15 USDT every week"\n• "Cap each payment at 5 USDT, and 20 USDT a day"\n• "Who have I paid?"' +
      limitsLine +
      contactsInfo,
    proposal: {
      id: makeId(),
      type: "answer",
      summary: "Guidance",
      answerText: contactsInfo,
    },
  };
}

