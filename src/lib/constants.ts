// Onboarding interests. The keys get passed to the AI in Step 7
// so insights focus on what the user actually cares about.
export const INTERESTS = [
  { key: "save_more", label: "Saving more every month" },
  { key: "food", label: "Food & eating out" },
  { key: "subscriptions", label: "Subscriptions & bills" },
  { key: "impulse", label: "Impulse spending" },
  { key: "cash", label: "Cash vs bank habits" },
  { key: "trends", label: "Month-to-month trends" },
  { key: "income", label: "Growing my income" },
  { key: "budgeting", label: "Budgeting techniques" },
] as const;

export type InterestKey = (typeof INTERESTS)[number]["key"];
export const INTEREST_KEYS = INTERESTS.map((i) => i.key) as [InterestKey, ...InterestKey[]];
