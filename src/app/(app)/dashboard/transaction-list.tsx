"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatINR } from "@/lib/money";
import { formatDay } from "@/lib/dates";
import type { Tag, Transaction } from "@/lib/types";

type Filters = { kind: string; method: string; tag: string };
const PAGE = 20;

// Wireframe: list of cards → [name ~~~] [Bank/Cash badge] [+₹200 / −₹3000]
export function TransactionList({ month }: { month: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Transaction[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [filters, setFilters] = useState<Filters>({ kind: "", method: "", tag: "" });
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
    api<{ tags: Tag[] }>("/api/tags").then((r) => setTags(r.tags)).catch(() => {});
  }, []);

  async function remove(t: Transaction) {
    if (!confirm(`Delete ${t.kind} of ${formatINR(t.amount)}?`)) return;
    try {
      await api(`/api/transactions/${t.id}`, { method: "DELETE" });
      await load(0);
      router.refresh(); // re-render server-side summary cards + charts
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const set = (k: keyof Filters) => (e: ChangeEvent<HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [k]: e.target.value, ...(k === "kind" && { tag: "" }) }));

  const tagOptions = filters.kind ? tags.filter((t) => t.kind === filters.kind) : tags;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold">Transactions</h2>
        <select value={filters.kind} onChange={set("kind")} className="rounded border p-1">
          <option value="">All kinds</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select value={filters.method} onChange={set("method")} className="rounded border p-1">
          <option value="">Bank + Cash</option>
          <option value="bank">Bank</option>
          <option value="cash">Cash</option>
        </select>
        <select value={filters.tag} onChange={set("tag")} className="rounded border p-1">
          <option value="">All tags</option>
          {tagOptions.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({t.kind})</option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && items.length === 0 && <p className="text-sm text-gray-500">No transactions match.</p>}

      <ul className="flex flex-col gap-2">
        {items.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-3 rounded border p-3">
            <span className="h-3 w-3 rounded-full" style={{ background: t.tag?.color ?? "#9ca3af" }} />
            <div className="min-w-0 flex-1">
              <p className="truncate">{t.note || t.tag?.name || "Untagged"}</p>
              <p className="text-xs text-gray-500">
                {formatDay(t.occurred_on)}{t.note && t.tag ? ` · ${t.tag.name}` : ""}
              </p>
            </div>
            <span className="rounded-full border px-2 text-xs capitalize">{t.method}</span>
            <span className={`w-28 text-right font-semibold ${t.kind === "income" ? "text-green-600" : "text-red-600"}`}>
              {t.kind === "income" ? "+" : "−"}{formatINR(t.amount)}
            </span>
            <Link href={`/add?edit=${t.id}`} className="text-sm underline">Edit</Link>
            <button onClick={() => remove(t)} className="text-sm text-red-600 underline">Delete</button>
          </li>
        ))}
      </ul>

      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {!loading && nextOffset !== null && (
        <button onClick={() => load(nextOffset)} className="self-center underline">Load more</button>
      )}
    </section>
  );
}
