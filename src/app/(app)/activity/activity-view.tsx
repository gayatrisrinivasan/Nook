"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatDay, formatMonth, shiftMonth, todayISO } from "@/lib/dates";
import { TaglessTint } from "@/lib/tag-color";
import { useCurrency } from "@/lib/currency-context";
import { capitalize, txTitle } from "@/lib/text";
import type { Tag, Transaction } from "@/lib/types";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { TopBar } from "@/components/ui/top-bar";
import { TransactionRow } from "@/components/ui/transaction-row";

type Filters = { kind: string; method: string; tag: string };
const PAGE = 20;
const NO_FILTERS: Filters = { kind: "", method: "", tag: "" };

const KINDS = [
  { value: "", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
];
const METHODS = [
  { value: "", label: "Bank + Cash" },
  { value: "bank", label: "Bank" },
  { value: "cash", label: "Cash" },
];

// "Today" and "Yesterday" read better than a date for the two days people check most.
function dayLabel(iso: string, today: string) {
  if (iso === today) return "Today";
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return iso === yesterday.toISOString().slice(0, 10) ? "Yesterday" : formatDay(iso);
}

/** The full ledger for one month: filters on top, entries grouped by the day they happened. */
export function ActivityView({ month, isCurrentMonth }: { month: string; isCurrentMonth: boolean }) {
  const currency = useCurrency();
  const [items, setItems] = useState<Transaction[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (offset = 0) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ month, limit: String(PAGE), offset: String(offset), ...filters });
        const r = await api<{ transactions: Transaction[]; nextOffset: number | null }>(`/api/transactions?${qs}`);
        setItems((prev) => (offset ? [...prev, ...r.transactions] : r.transactions));
        setNextOffset(r.nextOffset);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [month, filters]
  );

  useEffect(() => {
    queueMicrotask(() => load(0));
  }, [load]);

  useEffect(() => {
    if (showFilters && tags.length === 0) {
      api<{ tags: Tag[] }>("/api/tags").then((r) => setTags(r.tags)).catch(() => {});
    }
  }, [showFilters, tags.length]);

  const set = (k: keyof Filters, v: string) =>
    setFilters((f) => ({ ...f, [k]: f[k] === v ? "" : v, ...(k === "kind" && { tag: "" }) }));

  const today = todayISO();
  const days = [...new Set(items.map((t) => t.occurred_on))];
  const tagOptions = filters.kind ? tags.filter((t) => t.kind === filters.kind) : tags;
  const filtering = filters.kind || filters.method || filters.tag;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <TopBar
        eyebrow="Activity"
        title={formatMonth(month)}
        actions={
          <>
            <IconButton icon="chevron-left" label="Previous month" href={`/activity?month=${shiftMonth(month, -1)}`} />
            <IconButton
              icon="chevron-right"
              label="Next month"
              disabled={isCurrentMonth}
              href={isCurrentMonth ? undefined : `/activity?month=${shiftMonth(month, 1)}`}
            />
            {/* plain anchor, not a Link: it's a file download, not a page */}
            <Button variant="outline" size="sm" icon="download" href={`/api/export?month=${month}`} download>
              <span className="nook-desktop-only">Export PDF</span>
              <span className="nook-mobile-only">PDF</span>
            </Button>
          </>
        }
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -4px", padding: "2px 4px" }}>
          {KINDS.map((k) => (
            <Chip key={k.value} selected={filters.kind === k.value} onClick={() => set("kind", k.value)}>
              {k.label}
            </Chip>
          ))}
          <Chip
            icon="filter"
            selected={showFilters}
            onClick={() => {
              if (showFilters) setFilters((f) => ({ ...f, method: "", tag: "" }));
              setShowFilters((v) => !v);
            }}
          >
            More
          </Chip>
        </div>

        {showFilters && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {METHODS.map((m) => (
                <Chip key={m.value} selected={filters.method === m.value} onClick={() => set("method", m.value)}>
                  {m.label}
                </Chip>
              ))}
            </div>
            {tagOptions.length > 0 && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {tagOptions.map((t) => (
                  <Chip key={t.id} emoji={t.emoji} selected={filters.tag === t.id} onClick={() => set("tag", t.id)}>
                    {t.name}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {error && <p style={{ margin: 0, fontSize: 14, color: "var(--negative)" }}>{error}</p>}

      {!loading && items.length === 0 && (
        <Card padding="lg" style={{ color: "var(--text-secondary)", fontSize: 15 }}>
          {filtering ? (
            "No entries match these filters."
          ) : (
            <>
              Nothing in {formatMonth(month)} yet.{" "}
              <Link href="/add" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Add one
              </Link>
              .
            </>
          )}
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 760 }}>
        {days.map((day) => {
          const entries = items.filter((t) => t.occurred_on === day);
          const net = entries.reduce((a, t) => a + (t.kind === "income" ? t.amount : -t.amount), 0);
          return (
            <div key={day} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  padding: "0 4px",
                  fontSize: 14,
                  color: "var(--text-secondary)",
                }}
              >
                <span>{dayLabel(day, today)}</span>
                <Amount
                  value={Math.abs(net) / 100}
                  currency={currency.symbol}
                  size="sm"
                  kind={net >= 0 ? "income" : "expense"}
                  muted={net < 0}
                />
              </div>
              <Card padding="none" style={{ padding: "0 16px" }}>
                {entries.map((t, i) => (
                  <Link
                    key={t.id}
                    href={`/add?edit=${t.id}`}
                    style={{ textDecoration: "none", color: "inherit", display: "block" }}
                  >
                    <TransactionRow
                      title={txTitle(t)}
                      subtitle={t.tag?.name && capitalize(t.tag.name)}
                      amount={t.amount}
                      kind={t.kind}
                      currency={currency.symbol}
                      method={t.method}
                      emoji={t.tag?.emoji ?? TaglessTint.emoji}
                      color={t.tag?.color ?? TaglessTint.color}
                      variant="plain"
                      divider={i > 0}
                    />
                  </Link>
                ))}
              </Card>
            </div>
          );
        })}
      </div>

      {loading && <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>Loading…</p>}
      {!loading && nextOffset !== null && (
        <Button variant="outline" onClick={() => load(nextOffset)} style={{ alignSelf: "center" }}>
          Load more
        </Button>
      )}
    </div>
  );
}
