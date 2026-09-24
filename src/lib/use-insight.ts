"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { Facts } from "@/lib/stats";
import type { Insight } from "@/lib/groq";

export type InsightState = {
  facts: Facts;
  insight: Insight | null;
  generatedAt: string | null;
  stale: boolean;
  enoughData: boolean;
};

// Loads the cached insight; regenerates automatically if missing or outdated.
export function useInsight(month: string, tag: string | null = null) {
  const [data, setData] = useState<InsightState | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async () => {
    setGenerating(true);
    setError(null);
    try {
      const r = await api<{ insight: Insight; generatedAt: string }>("/api/insights", {
        method: "POST",
        json: { month, ...(tag && { tag }) },
      });
      setData((d) => d && { ...d, insight: r.insight, generatedAt: r.generatedAt, stale: false });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }, [month, tag]);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ month, ...(tag && { tag }) });
    api<InsightState>(`/api/insights?${qs}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        if (d.enoughData && d.stale) generate();
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [month, tag, generate]);

  return { data, generating, error, generate };
}
