"use client";

import Link from "next/link";
import { useInsight } from "@/lib/use-insight";

// The month's AI insight in one glance: headline, key number, best tip.
export function InsightCard({ month }: { month: string }) {
  const { data, generating, error } = useInsight(month);
  const ai = data?.insight;

  return (
    <section className="rounded border-2 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">💡 This month&apos;s insight</h2>
        <Link href={`/insights?month=${month}`} className="text-sm underline">See all →</Link>
      </div>

      {!data && !error && <p className="mt-2 text-sm text-gray-500">Loading…</p>}
      {data && !data.enoughData && (
        <p className="mt-2 text-sm text-gray-500">Add at least 3 entries this month to unlock insights.</p>
      )}
      {data?.enoughData && !ai && generating && <p className="mt-2 text-sm text-gray-500">Thinking…</p>}
      {error && !ai && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {ai && (
        <>
          <p className="mt-2 text-lg font-medium">{ai.headline}</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold">{ai.highlight.value}</span>
            <span className="text-sm text-gray-500">{ai.highlight.label}</span>
          </div>
          {ai.tips[0] && (
            <p className="mt-3 text-sm">
              👉 <span className="font-medium">{ai.tips[0].title}:</span> {ai.tips[0].detail}
            </p>
          )}
          {generating && <p className="mt-2 text-xs text-gray-500">Updating with your latest entries…</p>}
        </>
      )}
    </section>
  );
}
