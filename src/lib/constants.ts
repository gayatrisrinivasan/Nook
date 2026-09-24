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

// How often the salary lands. Drives the "Did your salary come in?" reminder.
// Hourly pay isn't a cadence here: it still arrives weekly or monthly, and an
// hourly prompt would be noise.
export const SALARY_FREQUENCIES = [
  { key: "monthly", label: "Monthly", hint: "Same day each month" },
  { key: "semimonthly", label: "Twice a month", hint: "Two days each month" },
  { key: "weekly", label: "Weekly", hint: "Same day each week" },
  { key: "fortnightly", label: "Fortnightly", hint: "Every other week" },
  { key: "custom", label: "Custom", hint: "Every N days" },
] as const;

export type SalaryFrequency = (typeof SALARY_FREQUENCIES)[number]["key"];
export const SALARY_FREQUENCY_KEYS = SALARY_FREQUENCIES.map((f) => f.key) as [
  SalaryFrequency,
  ...SalaryFrequency[],
];

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
