"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatINR, paiseToInput, rupeesToPaise } from "@/lib/money";
import { formatDay, todayISO } from "@/lib/dates";
import type { Kind, Method, Tag, TagSuggestion, Transaction } from "@/lib/types";

const KIND_LABEL: Record<Kind, string> = { expense: "💸 Expense", income: "💰 Income" };
const METHOD_LABEL: Record<Method, string> = { bank: "🏦 Bank / UPI", cash: "💵 Cash" };

// manual = user tapped a tag (never overridden) · memory/ai = auto-picked from the title
type TagSource = "manual" | "memory" | "keyword" | "ai" | null;
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function AddTransaction({
  editId,
  initialKind = "expense",
  presetSalary = false,
  presetAmount,
}: {
  editId?: string;
  initialKind?: Kind;
  presetSalary?: boolean; // preselect the Salary tag
  presetAmount?: number; // paise
}) {
  const router = useRouter();

  const [tags, setTags] = useState<Tag[]>([]);
  const [recent, setRecent] = useState<Transaction[]>([]);

  const [kind, setKind] = useState<Kind>(initialKind);
  const [amount, setAmount] = useState(paiseToInput(presetAmount));
  const [title, setTitle] = useState(presetSalary ? "Salary" : "");
  const [tagId, setTagId] = useState<string | null>(null);
  const [tagSource, setTagSource] = useState<TagSource>(presetSalary ? "manual" : null);
  const [method, setMethod] = useState<Method>("bank");
  const [date, setDate] = useState(todayISO());

  const [suggesting, setSuggesting] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const suggestCache = useRef(new Map<string, TagSuggestion>());
  const requestId = useRef(0);

  const loadRecent = useCallback(async () => {
    try {
      const { transactions } = await api<{ transactions: Transaction[] }>("/api/transactions?limit=5");
      setRecent(transactions);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  // Tags + recent list
  useEffect(() => {
    api<{ tags: Tag[] }>("/api/tags")
      .then((r) => {
        setTags(r.tags);
        if (presetSalary) setTagId(r.tags.find((t) => t.is_salary)?.id ?? null);
      })
      .catch((e) => setError(e.message));
    queueMicrotask(loadRecent);
  }, [loadRecent, presetSalary]);

  // Prefill when editing (the existing tag counts as a manual choice)
  useEffect(() => {
    if (!editId) return;
    api<{ transaction: Transaction }>(`/api/transactions/${editId}`)
      .then(({ transaction: t }) => {
        setKind(t.kind);
        setAmount(paiseToInput(t.amount));
        setTitle(t.title ?? "");
        setTagId(t.tag?.id ?? null);
        setTagSource(t.tag ? "manual" : null);
        setMethod(t.method);
        setDate(t.occurred_on);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoadingEdit(false));
  }, [editId]);

  // Predict the tag from "What's it for?" (debounced; never overrides a manual pick)
  useEffect(() => {
    // Order matters: cleared here, then re-set to true below in the same run if the
    // (possibly cached) lookup misses. Deferring this would let a stale "true" win.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNoMatch(false);
    if (tagSource === "manual") return;
    const key = `${kind}|${norm(title)}`;
    if (norm(title).length < 2) return;

    const apply = (s: TagSuggestion) => {
      if (s.tag_id) {
        setTagId(s.tag_id);
        setTagSource(s.source);
        return;
      }
      setNoMatch(true);
      if (tagSource !== null) {
        setTagId(null); // previous guess no longer fits the new title
        setTagSource(null);
      }
    };

    const cached = suggestCache.current.get(key);
    if (cached) {
      apply(cached);
      return;
    }

    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      setSuggesting(true);
      try {
        const s = await api<TagSuggestion>("/api/tags/suggest", {
          method: "POST",
          json: { title: title.trim(), kind },
        });
        if (s.tag_id) suggestCache.current.set(key, s); // don't cache misses — retry next time
        if (id === requestId.current) apply(s);
      } catch (e) {
        console.warn("[suggest]", (e as Error).message); // visible in the browser console
        if (id === requestId.current) setNoMatch(true);
      } finally {
        if (id === requestId.current) setSuggesting(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [title, kind, tagSource]);

  const kindTags = tags.filter((t) => t.kind === kind);
  const selectedTag = tags.find((t) => t.id === tagId) ?? null;
  const amountPaise = rupeesToPaise(amount);

  function switchKind(k: Kind) {
    setKind(k);
    if (selectedTag && selectedTag.kind !== k) {
      setTagId(null);
      setTagSource(null);
    }
  }

  function pickTag(id: string) {
    setTagId(tagId === id ? null : id);
    setTagSource("manual");
    setNoMatch(false);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amountPaise) return setError("Enter an amount greater than ₹0 (max 2 decimals)");

    setBusy(true);
    setError(null);
    setFlash(null);
    const payload = { kind, amount: amountPaise, tag_id: tagId, method, occurred_on: date, title: title.trim() || null };

    try {
      if (editId) {
        await api(`/api/transactions/${editId}`, { method: "PATCH", json: payload });
        router.push("/dashboard");
        return;
      }
      await api("/api/transactions", { method: "POST", json: payload });
      // this title → tag pair is now remembered server-side; update the local cache too
      if (title.trim() && tagId) suggestCache.current.set(`${kind}|${norm(title)}`, { tag_id: tagId, source: "memory" });
      setFlash(`✅ Saved ${kind} of ${formatINR(amountPaise)}`);
      setAmount("");
      setTitle("");
      setTagId(null);
      setTagSource(null);
      loadRecent();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(t: Transaction) {
    if (!confirm(`Delete ${t.kind} of ${formatINR(t.amount)}?`)) return;
    try {
      await api(`/api/transactions/${t.id}`, { method: "DELETE" });
      loadRecent();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const tagHint = suggesting
    ? "✨ Guessing…"
    : tagSource === "memory"
      ? "🧠 Remembered from last time"
      : tagSource === "ai" || tagSource === "keyword"
        ? "✨ Auto-picked — tap another to change"
        : noMatch && !tagId
          ? "🤷 Couldn't guess — pick one and Nook will remember"
          : null;

  if (loadingEdit) return <p>Loading…</p>;

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_300px]">
      {/* ---------- FORM ---------- */}
      <form onSubmit={submit} className="flex flex-col gap-5">
        <h1 className="text-2xl font-bold">{editId ? "✏️ Edit transaction" : "➕ Add transaction"}</h1>

        <div className="flex gap-2">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k} type="button" onClick={() => switchKind(k)}
              className={`rounded border px-4 py-2 ${kind === k ? "bg-black text-white" : ""}`}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          <span>💰 Amount (₹)</span>
          <input
            value={amount} onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal" placeholder="0" autoFocus required
            className="rounded border p-3 text-4xl"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span>📝 What&apos;s it for?</span>
          <input
            value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80}
            placeholder={kind === "expense" ? "e.g. Swiggy dinner, Uber to office" : "e.g. Salary, freelance project"}
            className="rounded border p-3 text-lg"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className="flex flex-wrap items-center gap-2">
            🏷️ Tag
            {tagHint && <span className="text-sm text-gray-500">{tagHint}</span>}
            <Link href="/tags" className="ml-auto text-sm underline">Manage tags</Link>
          </span>
          <div className="flex flex-wrap gap-2">
            {kindTags.map((t) => (
              <button
                key={t.id} type="button" onClick={() => pickTag(t.id)}
                className={`flex items-center gap-1 rounded-full border px-3 py-1 ${tagId === t.id ? "border-2 border-black font-semibold" : ""}`}
              >
                <span>{t.emoji}</span>
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          {(["bank", "cash"] as const).map((m) => (
            <button
              key={m} type="button" onClick={() => setMethod(m)}
              className={`rounded border px-4 py-2 ${method === m ? "bg-black text-white" : ""}`}
            >
              {METHOD_LABEL[m]}
            </button>
          ))}
        </div>

        <label className="flex w-fit flex-col gap-1">
          <span>📅 Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="rounded border p-2" />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {flash && <p className="text-sm text-green-600">{flash}</p>}

        <div className="flex gap-3">
          <button disabled={busy} className="rounded bg-black px-6 py-3 text-lg text-white disabled:opacity-50">
            {busy ? "Saving…" : editId ? "Save changes" : `Add ${kind}`}
          </button>
          {editId && <Link href="/dashboard" className="self-center underline">Cancel</Link>}
        </div>
      </form>

      {/* ---------- SUMMARY CARD ---------- */}
      <aside className="flex flex-col gap-6 rounded border p-4">
        <section>
          <h2 className="mb-2 font-semibold">This entry</h2>
          <p className={`text-2xl ${kind === "income" ? "text-green-600" : "text-red-600"}`}>
            {kind === "income" ? "+" : "−"}
            {amountPaise ? formatINR(amountPaise) : "₹0"}
          </p>
          <p className="font-medium">{title.trim() || "—"}</p>
          <p className="text-sm text-gray-600">
            {selectedTag ? `${selectedTag.emoji} ${selectedTag.name}` : "No tag"} · {METHOD_LABEL[method]} · {formatDay(date)}
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Recent</h2>
          {recent.length === 0 && <p className="text-sm text-gray-500">Nothing yet.</p>}
          <ul className="flex flex-col gap-2">
            {recent.map((t) => (
              <li key={t.id} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{t.tag?.emoji ?? "🏷️"} {t.title || t.tag?.name || "Untitled"}</span>
                  <span className={t.kind === "income" ? "text-green-600" : "text-red-600"}>
                    {t.kind === "income" ? "+" : "−"}{formatINR(t.amount)}
                  </span>
                </div>
                <div className="flex gap-3 text-gray-500">
                  <span>{formatDay(t.occurred_on)} · {t.tag?.name ?? "No tag"}</span>
                  <Link href={`/add?edit=${t.id}`} className="underline">Edit</Link>
                  <button onClick={() => remove(t)} className="text-red-600 underline">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
