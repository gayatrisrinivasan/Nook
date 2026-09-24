export type Kind = "income" | "expense";
export type Method = "bank" | "cash";

export type Tag = {
  id: string;
  name: string;
  kind: Kind;
  color: string;
  emoji: string;
  is_salary: boolean;
  is_savings: boolean; // the one tag whose totals feed the Saved card
  usage: number; // how many transactions use this tag
};

export type Transaction = {
  id: string;
  kind: Kind;
  amount: number; // paise
  method: Method;
  title: string | null; // "What's it for?"
  occurred_on: string; // "YYYY-MM-DD"
  created_at: string;
  tag: { id: string; name: string; color: string; emoji: string } | null;
};

export type TagSuggestion = { tag_id: string | null; source: "memory" | "keyword" | "ai" | null };

// All amounts in paise
export type TagTotal = {
  tag_id: string | null;
  name: string;
  color: string;
  emoji: string;
  total: number;
  count: number;
  share: number; // % of that kind's total for the month
};

export type Summary = {
  month: string;
  income: number;
  // Spending only. Money moved to the Savings tag is reported as `savings`, not
  // here, so income − expense − savings is what's actually left over.
  expense: number;
  savings: number;
  net: number;
  count: number;
  prev: { month: string; income: number; expense: number; savings: number; net: number };
  change: { income: number | null; expense: number | null; savings: number | null }; // % vs last month, null if no data
  byTag: { income: TagTotal[]; expense: TagTotal[] }; // excludes the Savings tag
  byMethod: Record<Method, { income: number; expense: number }>;
  daily: { day: string; income: number; expense: number; savings: number }[];
  trend: { month: string; income: number; expense: number; savings: number }[]; // 6 months
  balances: { bank: number; cash: number; total: number };
  goal: { target: number; saved: number; pct: number | null };
};
