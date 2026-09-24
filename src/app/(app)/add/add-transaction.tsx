"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatINR, paiseToInput, rupeesToPaise } from "@/lib/money";
import { formatDay, todayISO } from "@/lib/dates";
import type { Kind, Method, Tag, Transaction } from "@/lib/types";

// Bare-bones UI on purpose — layout matches the wireframe
// (big form on the left, summary card on the right), styling comes later.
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
  const [tagId, setTagId] = useState<string | null>(null);
  const [method, setMethod] = useState<Method>("bank");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");

  const [busy, setBusy] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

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

  // Prefill when editing
  useEffect(() => {
    if (!editId) return;
    api<{ transaction: Transaction }>(`/api/transactions/${editId}`)
      .then(({ transaction: t }) => {
        setKind(t.kind);
        setAmount(paiseToInput(t.amount));
        setTagId(t.tag?.id ?? null);
        setMethod(t.method);
        setDate(t.occurred_on);
        setNote(t.note ?? "");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoadingEdit(false));
  }, [editId]);

  const kindTags = tags.filter((t) => t.kind === kind);
  const selectedTag = tags.find((t) => t.id === tagId) ?? null;
  const amountPaise = rupeesToPaise(amount);

  function switchKind(k: Kind) {
    setKind(k);
    if (selectedTag && selectedTag.kind !== k) setTagId(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amountPaise) return setError("Enter an amount greater than ₹0 (max 2 decimals)");

    setBusy(true);
    setError(null);
    setFlash(null);
    const payload = {
      kind, amount: amountPaise, tag_id: tagId, method, occurred_on: date, note: note.trim() || null,
    };

    try {
      if (editId) {
        await api(`/api/transactions/${editId}`, { method: "PATCH", json: payload });
        router.push("/add");
        return;
      }
      await api("/api/transactions", { method: "POST", json: payload });
      setFlash(`Saved ${kind} of ${formatINR(amountPaise)}`);
      setAmount("");
      setNote("");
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

  if (loadingEdit) return <p>Loading…</p>;

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_300px]">
      {/* ---------- FORM ---------- */}
      <form onSubmit={submit} className="flex flex-col gap-5">
        <h1 className="text-2xl font-bold">{editId ? "Edit transaction" : "Add transaction"}</h1>

        <div className="flex gap-2">
          {(["expense", "income"] as const).map((k) => (
            <button
              key={k} type="button" onClick={() => switchKind(k)}
              className={`rounded border px-4 py-2 capitalize ${kind === k ? "bg-black text-white" : ""}`}
            >
              {k}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          <span>Amount (₹)</span>
          <input
            value={amount} onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal" placeholder="0" autoFocus required
            className="rounded border p-3 text-4xl"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span>
            Tag <Link href="/tags" className="text-sm underline">(manage)</Link>
          </span>
          <div className="flex flex-wrap gap-2">
            {kindTags.map((t) => (
              <button
                key={t.id} type="button" onClick={() => setTagId(tagId === t.id ? null : t.id)}
                className={`flex items-center gap-1 rounded-full border px-3 py-1 ${tagId === t.id ? "border-2 border-black font-semibold" : ""}`}
              >
                <span className="h-3 w-3 rounded-full" style={{ background: t.color }} />
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          {(["bank", "cash"] as const).map((m) => (
            <button
              key={m} type="button" onClick={() => setMethod(m)}
              className={`rounded border px-4 py-2 capitalize ${method === m ? "bg-black text-white" : ""}`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="rounded border p-2" />
          </label>
          <label className="flex flex-1 flex-col gap-1">
            <span>Note (optional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className="rounded border p-2" />
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {flash && <p className="text-sm text-green-600">{flash}</p>}

        <div className="flex gap-3">
          <button disabled={busy} className="rounded bg-black px-6 py-3 text-lg text-white disabled:opacity-50">
            {busy ? "Saving…" : editId ? "Save changes" : `Add ${kind}`}
          </button>
          {editId && <Link href="/add" className="self-center underline">Cancel</Link>}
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
          <p className="text-sm text-gray-600">
            {selectedTag?.name ?? "No tag"} · <span className="capitalize">{method}</span> · {formatDay(date)}
          </p>
          {note.trim() && <p className="text-sm text-gray-600">“{note.trim()}”</p>}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Recent</h2>
          {recent.length === 0 && <p className="text-sm text-gray-500">Nothing yet.</p>}
          <ul className="flex flex-col gap-2">
            {recent.map((t) => (
              <li key={t.id} className="text-sm">
                <div className="flex justify-between">
                  <span>{t.tag?.name ?? "Untagged"} <span className="text-gray-500 capitalize">· {t.method}</span></span>
                  <span className={t.kind === "income" ? "text-green-600" : "text-red-600"}>
                    {t.kind === "income" ? "+" : "−"}{formatINR(t.amount)}
                  </span>
                </div>
                <div className="flex gap-3 text-gray-500">
                  <span>{formatDay(t.occurred_on)}</span>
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
