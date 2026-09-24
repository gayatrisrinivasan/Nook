"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatMoney, minorToInput, toMinorUnits } from "@/lib/money";
import { useCurrency } from "@/lib/currency-context";
import { formatDay, todayISO } from "@/lib/dates";
import { TaglessTint } from "@/lib/tag-color";
import { capitalize, txTitle } from "@/lib/text";
import type { Kind, Method, Tag, TagSuggestion, Transaction } from "@/lib/types";
import { Amount } from "@/components/ui/amount";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { Toast } from "@/components/ui/toast";
import { TopBar } from "@/components/ui/top-bar";
import { TransactionRow } from "@/components/ui/transaction-row";

const KIND_OPTIONS = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
];
const METHOD_OPTIONS = [
  { value: "bank", label: "Bank", icon: "landmark" as const },
  { value: "cash", label: "Cash", icon: "banknote" as const },
];
const METHOD_LABEL: Record<Method, string> = { bank: "Bank / UPI", cash: "Cash" };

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
  const currency = useCurrency();

  const [tags, setTags] = useState<Tag[]>([]);
  const [recent, setRecent] = useState<Transaction[]>([]);

  const [kind, setKind] = useState<Kind>(initialKind);
  const [amount, setAmount] = useState(minorToInput(presetAmount));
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

  // The "saved" toast clears itself so it doesn't linger over the next entry.
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 3200);
    return () => clearTimeout(timer);
  }, [flash]);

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
        setAmount(minorToInput(t.amount));
        setTitle(t.title ?? "");
        setTagId(t.tag?.id ?? null);
        setTagSource(t.tag ? "manual" : null);
        setMethod(t.method);
        setDate(t.occurred_on);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoadingEdit(false));
  }, [editId]);

  // Predict the tag from the note (debounced; never overrides a manual pick)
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
  const amountMinor = toMinorUnits(amount);

  function switchKind(k: string) {
    setKind(k as Kind);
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
    if (!amountMinor) return setError("Enter an amount greater than zero (max 2 decimals)");

    setBusy(true);
    setError(null);
    setFlash(null);
    const payload = { kind, amount: amountMinor, tag_id: tagId, method, occurred_on: date, title: title.trim() || null };

    try {
      if (editId) {
        await api(`/api/transactions/${editId}`, { method: "PATCH", json: payload });
        router.push("/activity");
        return;
      }
      await api("/api/transactions", { method: "POST", json: payload });
      // this title → tag pair is now remembered server-side; update the local cache too
      if (title.trim() && tagId) suggestCache.current.set(`${kind}|${norm(title)}`, { tag_id: tagId, source: "memory" });
      setFlash(`${kind === "income" ? "Income" : "Expense"} of ${formatMoney(amountMinor, currency.code)} added`);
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

  async function removeCurrent() {
    if (!editId || !confirm("Delete this transaction?")) return;
    setBusy(true);
    try {
      await api(`/api/transactions/${editId}`, { method: "DELETE" });
      router.push("/activity");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const tagHint = suggesting
    ? "Guessing…"
    : tagSource === "memory"
      ? "Remembered from last time"
      : tagSource === "ai" || tagSource === "keyword"
        ? "Auto-picked — tap another to change"
        : noMatch && !tagId
          ? "Couldn't guess — pick one and Nook will remember"
          : null;

  const heading = editId ? "Edit transaction" : kind === "income" ? "Add income" : "Add expense";

  if (loadingEdit) {
    return <p style={{ color: "var(--text-secondary)" }}>Loading…</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <TopBar onBack={() => router.back()} title={heading} />

      <div className="nook-split-form">
        <form onSubmit={submit}>
          <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <SegmentedControl fullWidth options={KIND_OPTIONS} value={kind} onChange={switchKind} />

            <AmountField
              value={amount}
              onChange={setAmount}
              kind={kind}
              currency={currency.symbol}
              label="Amount"
              autoFocus
              style={{ padding: "12px 0" }}
            />

            <TextField
              label="What's it for?"
              placeholder={kind === "expense" ? "e.g. Swiggy dinner, Uber to office" : "e.g. Salary, freelance project"}
              value={title}
              onChange={setTitle}
              icon="pencil-line"
              maxLength={80}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>Tag</span>
                {tagHint && <span style={{ fontSize: 13, color: "var(--text-tertiary)" }}>{tagHint}</span>}
                <Link
                  href="/tags"
                  style={{ marginLeft: "auto", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}
                >
                  Manage tags
                </Link>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {kindTags.map((t) => (
                  <Chip key={t.id} emoji={t.emoji} selected={tagId === t.id} onClick={() => pickTag(t.id)}>
                    {t.name}
                  </Chip>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "end" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>Account</span>
                <SegmentedControl
                  fullWidth
                  options={METHOD_OPTIONS}
                  value={method}
                  onChange={(v) => setMethod(v as Method)}
                />
              </div>
              <TextField label="Date" type="date" value={date} onChange={setDate} icon="calendar" required />
            </div>

            {error && <p style={{ margin: 0, fontSize: 14, color: "var(--negative)" }}>{error}</p>}

            <div style={{ display: "flex", gap: 12 }}>
              <Button type="submit" size="lg" fullWidth disabled={busy || !amountMinor}>
                {busy ? "Saving…" : editId ? "Save changes" : heading}
              </Button>
              {editId && (
                <Button variant="danger" size="lg" icon="trash" onClick={removeCurrent} disabled={busy}>
                  Delete
                </Button>
              )}
            </div>
          </Card>
        </form>

        <div className="nook-desktop-only">
          <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 20, position: "sticky", top: 28 }}>
            <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 17, fontWeight: 600 }}>This entry</div>
              <Amount value={(amountMinor ?? 0) / 100} currency={currency.symbol} size="xl" kind={kind} />
              <div style={{ fontSize: 15 }}>{capitalize(title.trim()) || "—"}</div>
              <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                {selectedTag ? `${selectedTag.emoji} ${selectedTag.name}` : "No tag"} · {METHOD_LABEL[method]} ·{" "}
                {formatDay(date)}
              </div>
            </section>

            <section style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid var(--border-subtle)", paddingTop: 18 }}>
              <div style={{ fontSize: 17, fontWeight: 600 }}>Recent</div>
              {recent.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>Nothing yet.</p>
              ) : (
                recent.map((t, i) => (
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
                      emoji={t.tag?.emoji ?? TaglessTint.emoji}
                      color={t.tag?.color ?? TaglessTint.color}
                      meta={formatDay(t.occurred_on)}
                      variant="plain"
                      divider={i > 0}
                    />
                  </Link>
                ))
              )}
            </section>
          </Card>
        </div>
      </div>

      {flash && (
        <div
          style={{
            position: "fixed",
            insetInline: 0,
            bottom: 32,
            display: "flex",
            justifyContent: "center",
            zIndex: 50,
            pointerEvents: "none",
          }}
        >
          <Toast message={flash} />
        </div>
      )}
    </div>
  );
}
