"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import { tintFromHex } from "@/lib/tag-color";
import type { Kind, Tag } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { SectionHead } from "@/components/ui/section-head";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { TopBar } from "@/components/ui/top-bar";

// Quick picks — any single emoji works (paste or use your keyboard's emoji picker)
const EMOJI_PICKS = ["🍔", "☕", "🛒", "🚕", "⛽", "🏠", "🧾", "📱", "🛍️", "🎬", "🎮", "✈️", "💊", "🏋️", "📚", "🐶", "💇", "🎁", "💼", "🧑‍💻", "📈", "✨", "📦"];
const KIND_OPTIONS = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
];
const errorText = { margin: 0, fontSize: 14, color: "var(--negative)" } as const;

export function TagsManager() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { tags } = await api<{ tags: Tag[] }>("/api/tags");
      setTags(tags);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 760 }}>
      <TopBar title="Tags" />

      <AddTagForm onAdded={load} />
      {error && <p style={errorText}>{error}</p>}
      {loading && <p style={{ margin: 0, color: "var(--text-secondary)" }}>Loading…</p>}

      {!loading &&
        (["expense", "income"] as const).map((kind) => {
          const rows = tags.filter((t) => t.kind === kind);
          if (rows.length === 0) return null;
          return (
            <section key={kind} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <SectionHead title={kind === "expense" ? "Expense tags" : "Income tags"} />
              <Card padding="none" style={{ padding: "0 18px" }}>
                {rows.map((t, i) => (
                  // key includes editable fields so local state resets after reload
                  <TagRow
                    key={`${t.id}-${t.name}-${t.color}-${t.emoji}`}
                    tag={t}
                    divider={i > 0}
                    onChanged={load}
                  />
                ))}
              </Card>
            </section>
          );
        })}
    </div>
  );
}

function EmojiPicker({ value, onChange, tint }: { value: string; onChange: (v: string) => void; tint?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block", flex: "none" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Pick emoji"
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: 0,
          background: tint ?? "var(--surface-inset)",
          fontSize: 22,
          cursor: "pointer",
        }}
      >
        {value || "🏷️"}
      </button>
      {open && (
        <span
          style={{
            position: "absolute",
            zIndex: 20,
            top: "calc(100% + 6px)",
            left: 0,
            width: 264,
            display: "flex",
            flexWrap: "wrap",
            gap: 4,
            padding: 12,
            borderRadius: "var(--radius-md)",
            background: "var(--surface-card)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          {EMOJI_PICKS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                onChange(e);
                setOpen(false);
              }}
              style={{
                width: 36,
                height: 36,
                border: 0,
                borderRadius: "var(--radius-xs)",
                background: "transparent",
                fontSize: 20,
                cursor: "pointer",
              }}
            >
              {e}
            </button>
          ))}
          <input
            placeholder="or type/paste one"
            maxLength={16}
            onChange={(ev) => ev.target.value && onChange(ev.target.value.trim())}
            style={{
              width: "100%",
              marginTop: 6,
              padding: "8px 10px",
              borderRadius: "var(--radius-xs)",
              border: 0,
              background: "var(--surface-inset)",
              fontFamily: "inherit",
              fontSize: 14,
              color: "var(--text-primary)",
            }}
          />
        </span>
      )}
    </span>
  );
}

function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Tag colour"
      style={{
        width: 44,
        height: 44,
        flex: "none",
        padding: 0,
        border: 0,
        borderRadius: "50%",
        background: "transparent",
        cursor: "pointer",
      }}
    />
  );
}

function AddTagForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("expense");
  const [color, setColor] = useState("#888888");
  const [emoji, setEmoji] = useState("🏷️");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/tags", { method: "POST", json: { name, kind, color, emoji } });
      setName("");
      setEmoji("🏷️");
      onAdded();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 17, fontWeight: 600 }}>New tag</div>
        <SegmentedControl
          fullWidth
          options={KIND_OPTIONS}
          value={kind}
          onChange={(v) => setKind(v as Kind)}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <EmojiPicker value={emoji} onChange={setEmoji} />
          <ColorInput value={color} onChange={setColor} />
          <TextField
            value={name}
            onChange={setName}
            placeholder="Tag name"
            maxLength={40}
            required
            style={{ flex: 1, minWidth: 180 }}
          />
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Adding…" : "Add"}
          </Button>
        </div>
        {error && <p style={errorText}>{error}</p>}
      </Card>
    </form>
  );
}

function TagRow({ tag, divider, onChanged }: { tag: Tag; divider?: boolean; onChanged: () => void }) {
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color);
  const [emoji, setEmoji] = useState(tag.emoji);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = name.trim() !== tag.name || color !== tag.color || emoji !== tag.emoji;
  const tint = tintFromHex(color);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const save = () =>
    run(() =>
      api(`/api/tags/${tag.id}`, {
        method: "PATCH",
        json: {
          ...(name.trim() !== tag.name && { name }),
          ...(color !== tag.color && { color }),
          ...(emoji !== tag.emoji && { emoji }),
        },
      })
    );

  const remove = () => {
    const msg = tag.usage
      ? `${tag.usage} transaction(s) use "${tag.name}". They'll become untagged. Delete?`
      : `Delete "${tag.name}"?`;
    if (confirm(msg)) run(() => api(`/api/tags/${tag.id}`, { method: "DELETE" }));
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
        padding: "14px 0",
        borderTop: divider ? "1px solid var(--border-subtle)" : "none",
      }}
    >
      <EmojiPicker value={emoji} onChange={setEmoji} tint={tint.bg} />
      <ColorInput value={color} onChange={setColor} />
      <TextField value={name} onChange={setName} maxLength={40} style={{ flex: 1, minWidth: 160 }} />
      <Chip variant="tag" color={color}>
        {tag.usage} used
      </Chip>
      {tag.is_salary && (
        <Chip variant="outline" icon="banknote">
          Payday
        </Chip>
      )}
      {tag.is_savings && (
        <Chip variant="outline" icon="piggy-bank">
          Saved card
        </Chip>
      )}
      {dirty && (
        <Button size="sm" onClick={save} disabled={busy}>
          Save
        </Button>
      )}
      {!tag.is_salary && !tag.is_savings && (
        <IconButton icon="trash" label={`Delete ${tag.name}`} variant="ghost" onClick={remove} disabled={busy} />
      )}
      {error && <p style={{ ...errorText, width: "100%" }}>{error}</p>}
    </div>
  );
}
