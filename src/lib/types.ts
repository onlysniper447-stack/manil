export type TokenSymbol = "USDT" | "USDC" | "WBNB" | "ETH";

export interface Contact {
  id: string;
  nickname: string;
  payAddress: string;
  note?: string;
  createdAt: number;
  lastPaidAt?: number;
}

export type ScheduleCadence = "daily" | "weekly" | "biweekly" | "monthly";

export interface RecurringSchedule {
  id: string;
  nickname: string;
  amount: string; // human-readable decimal e.g. "1.5"
  token: TokenSymbol;
  cadence: ScheduleCadence;
  nextDueAt: number;
  status: "active" | "paused";
  createdAt: number;
  lastExecutedAt?: number;
}

export interface SpendingRules {
  perPaymentCapUsd: number; // default e.g. 5
  dailyCapUsd: number; // default e.g. 20
  requireExtraConfirmNewPayee: boolean;
  allowlistEnabled: boolean;
  allowlistedNicknames: string[];
  updatedAt: number;
}

export type IntentStatus =
  | "proposed"
  | "blocked"
  | "approved_needs_funds"
  | "proving"
  | "completed"
  | "rejected";

export interface PaymentIntentLog {
  id: string;
  prompt: string;
  actionType: ProposalActionType;
  nickname?: string;
  amount?: string;
  amountUsd?: number;
  token?: TokenSymbol;
  status: IntentStatus;
  policyReason?: string;
  requestId?: string;
  txHash?: string;
  createdAt: number;
}

export type ProposalActionType =
  | "add_contact"
  | "propose_payment"
  | "create_schedule"
  | "set_limit"
  | "recall_history"
  | "answer";

export interface AgentProposal {
  id: string;
  type: ProposalActionType;
  summary: string;
  // add_contact
  nickname?: string;
  payAddress?: string;
  note?: string;
  // propose_payment / create_schedule
  amount?: string;
  token?: TokenSymbol;
  cadence?: ScheduleCadence;
  // set_limit
  perPaymentCapUsd?: number;
  dailyCapUsd?: number;
  // recall_history
  filterNickname?: string;
  // answer
  answerText?: string;
}

export interface PolicyEvaluation {
  allowed: boolean;
  requiresExtraConfirmation: boolean;
  reasons: string[];
  dailySpentUsd: number;
  remainingDailyUsd: number;
  resolvedContact?: Contact;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  engine?: "llm" | "local-parser";
  model?: string;
  proposal?: AgentProposal;
  policy?: PolicyEvaluation;
  proposalState?: "pending" | "executed" | "needs_funds" | "rejected" | "blocked";
  executionNote?: string;
  payloadPreview?: {
    resourceCount: number;
    forwarder: string;
    protocolAdapter: string;
    tokenAddress: string;
    amountWei: string;
  };
}

export interface VaultSnapshot {
  contacts: Contact[];
  schedules: RecurringSchedule[];
  rules: SpendingRules;
  intents: PaymentIntentLog[];
}

export const DEFAULT_SPENDING_RULES: SpendingRules = {
  perPaymentCapUsd: 5,
  dailyCapUsd: 20,
  requireExtraConfirmNewPayee: true,
  allowlistEnabled: false,
  allowlistedNicknames: [],
  updatedAt: 0,
};
