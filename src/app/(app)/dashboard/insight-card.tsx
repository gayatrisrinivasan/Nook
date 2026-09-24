"use client";

import { useInsight } from "@/lib/use-insight";
import { InsightCard as InsightSurface } from "@/components/ui/insight-card";

// The month's AI insight in one glance: headline, key number, best tip.
export function InsightCard({ month }: { month: string }) {
  const { data, generating, error } = useInsight(month);
  const ai = data?.insight;

  if (ai) {
    const tip = ai.tips[0];
    return (
      <InsightSurface title={ai.headline} action="See insights" href={`/insights?month=${month}`}>
        <span style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: "var(--text-inverse)", letterSpacing: "-0.02em" }}>
              {ai.highlight.value}
            </span>
            <span>{ai.highlight.label}</span>
          </span>
          {tip && (
            <span>
              <b style={{ color: "var(--text-inverse)", fontWeight: 600 }}>{tip.title}:</b> {tip.detail}
            </span>
          )}
          {generating && <span style={{ fontSize: 13 }}>Updating with your latest entries…</span>}
        </span>
      </InsightSurface>
    );
  }

  // Not ready yet — same surface, one line of status so the layout doesn't jump.
  const status = !data && !error
    ? "Loading…"
    : error
      ? error
      : !data?.enoughData
        ? "Add at least 3 entries this month to unlock insights."
        : "Thinking…";

  return (
    <InsightSurface tone="surface" title="This month's insight">
      {status}
    </InsightSurface>
  );
}
