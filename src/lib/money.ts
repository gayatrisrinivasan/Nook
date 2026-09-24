import { z } from "zod";

// "1,234.5" | "1234.50" | "₹1234" → 123450 paise. Exact string math, no floats.
export function rupeesToPaise(input: string): number | null {
  const clean = input.replace(/[₹,\s]/g, "");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

// Zod field: rupee string in → paise integer out
export const rupeesField = ({ allowZero = false } = {}) =>
  z.string().transform((s, ctx) => {
    const paise = rupeesToPaise(s);
    if (paise === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount (max 2 decimals)" });
      return z.NEVER;
    }
    if (!allowZero && paise === 0) {
      ctx.addIssue({ code: "custom", message: "Amount must be more than ₹0" });
      return z.NEVER;
    }
    return paise;
  });

const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

// 20000 → "₹200", 20050 → "₹200.50", 12345600 → "₹1,23,456"
export function formatINR(paise: number) {
  return (paise % 100 === 0 ? inr0 : inr2).format(paise / 100);
}

// For prefilling inputs: 500050 → "5000.5"
export function paiseToInput(paise: number | null | undefined) {
  return paise ? String(paise / 100) : "";
}
