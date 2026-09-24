"use client";

import { createContext, useContext, type ReactNode } from "react";
import { currencyOf, DEFAULT_CURRENCY, type Currency, type CurrencyCode } from "@/lib/currency";

const CurrencyContext = createContext<Currency>(DEFAULT_CURRENCY);

/**
 * Set once in the signed-in layout from the user's profile. Server components read
 * the profile directly instead — a context can't cross the server boundary — so this
 * exists for the client screens that render money deep inside a tree.
 */
export function CurrencyProvider({ code, children }: { code: CurrencyCode; children: ReactNode }) {
  return <CurrencyContext.Provider value={currencyOf(code)}>{children}</CurrencyContext.Provider>;
}

export const useCurrency = () => useContext(CurrencyContext);
