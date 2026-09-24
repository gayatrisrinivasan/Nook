"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import type { Kind, Tag } from "@/lib/types";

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

  if (loading) return <p>Loading…</p>;

  return (
    <div className="flex flex-col gap-8">
      <AddTagForm onAdded={load} />
      {error && <p className="text-sm text-red-600">{error}</p>}

      {(["expense", "income"] as const).map((kind) => (
        <section key={kind}>
          <h2 className="mb-2 font-semibold capitalize">{kind} tags</h2>
          <ul className="flex flex-col gap-2">
            {tags
              .filter((t) => t.kind === kind)
              .map((t) => (
                // key includes name+color so local edit state resets after reload
                <TagRow key={`${t.id}-${t.name}-${t.color}`} tag={t} onChanged={load} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function AddTagForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("expense");
  const [color, setColor] = useState("#888888");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/tags", { method: "POST", json: { name, kind, color } });
      setName("");
      onAdded();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        value={name} onChange={(e) => setName(e.target.value)}
        placeholder="New tag name" maxLength={40} required className="rounded border p-2"
      />
      <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="rounded border p-2">
        <option value="expense">Expense</option>
        <option value="income">Income</option>
      </select>
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      <button disabled={busy} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        Add
      </button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}

function TagRow({ tag, onChanged }: { tag: Tag; onChanged: () => void }) {
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = name.trim() !== tag.name || color !== tag.color;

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
    <li className="flex flex-wrap items-center gap-2">
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      <input
        value={name} onChange={(e) => setName(e.target.value)}
        maxLength={40} className="rounded border p-1"
      />
      <span className="text-sm text-gray-500">{tag.usage} used</span>
      {tag.is_salary && <span className="text-xs text-gray-500">(payday reminders)</span>}
      {dirty && (
        <button onClick={save} disabled={busy} className="text-sm underline">Save</button>
      )}
      {!tag.is_salary && (
        <button onClick={remove} disabled={busy} className="text-sm text-red-600 underline">
          Delete
        </button>
      )}
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </li>
  );
}
