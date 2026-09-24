import { z } from "zod";
import { currencyOf, type CurrencyCode } from "@/lib/currency";

// Money is stored as integer minor units (paise, cents) — never floats.
// Every supported currency has 2 decimals, so the factor is always 100.
const MINOR = 100;

// "1,234.5" | "1234.50" | "₹1234" | "$1234" → 123450. Exact string math, no floats.
export function toMinorUnits(input: string): number | null {
  const clean = input.replace(/[^\d.]/g, "");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  return Number(m[1]) * MINOR + Number((m[2] ?? "").padEnd(2, "0"));
}

// Zod field: amount string in → minor units out
export const moneyField = ({ allowZero = false } = {}) =>
  z.string().transform((s, ctx) => {
    const minor = toMinorUnits(s);
    if (minor === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount (max 2 decimals)" });
      return z.NEVER;
    }
    if (!allowZero && minor === 0) {
      ctx.addIssue({ code: "custom", message: "Amount must be more than zero" });
      return z.NEVER;
    }
    return minor;
  });

// One formatter per currency+precision, built on first use.
const formatters = new Map<string, Intl.NumberFormat>();
function formatter(code: CurrencyCode, decimals: 0 | 2) {
  const key = `${code}:${decimals}`;
  let f = formatters.get(key);
  if (!f) {
    const { locale } = currencyOf(code);
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      ...(decimals === 0 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2 }),
    });
    formatters.set(key, f);
  }
  return f;
}

// 20000 → "₹200", 20050 → "₹200.50", 12345600 → "₹1,23,456"
export function formatMoney(minor: number, code: CurrencyCode = "INR") {
  return formatter(code, minor % MINOR === 0 ? 0 : 2).format(minor / MINOR);
}

// For prefilling inputs: 500050 → "5000.5"
export function minorToInput(minor: number | null | undefined) {
  return minor ? String(minor / MINOR) : "";
}
