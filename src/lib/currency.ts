// Amounts are stored as integer minor units at two decimals — the "paise" the
// whole app is built on. Every currency offered here therefore has exactly two
// decimal places. Adding a zero-decimal currency (JPY, KRW) or a three-decimal
// one (KWD, BHD) would need a data migration, not just another row.
export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "Indian rupee", locale: "en-IN" },
  { code: "USD", symbol: "$", label: "US dollar", locale: "en-US" },
  { code: "EUR", symbol: "€", label: "Euro", locale: "en-IE" },
  { code: "GBP", symbol: "£", label: "British pound", locale: "en-GB" },
  { code: "AUD", symbol: "A$", label: "Australian dollar", locale: "en-AU" },
  { code: "CAD", symbol: "C$", label: "Canadian dollar", locale: "en-CA" },
  { code: "SGD", symbol: "S$", label: "Singapore dollar", locale: "en-SG" },
  { code: "AED", symbol: "AED", label: "UAE dirham", locale: "en-AE" },
  { code: "CHF", symbol: "CHF", label: "Swiss franc", locale: "de-CH" },
  { code: "ZAR", symbol: "R", label: "South African rand", locale: "en-ZA" },
] as const;

export type Currency = (typeof CURRENCIES)[number];
export type CurrencyCode = Currency["code"];

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];
export const DEFAULT_CURRENCY = CURRENCIES[0];

/** Falls back to the default rather than throwing: a stale code shouldn't blank the UI. */
export function currencyOf(code: string | null | undefined): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? DEFAULT_CURRENCY;
}
