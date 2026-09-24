"use client";

import { isSingleEmoji } from "@/lib/emoji";

const KEY = "nook:recent-emoji";
const MAX = 24;

// Browser storage can be unavailable (private windows, blocked site data) and
// throws rather than returning empty, so every access is guarded. Recents are a
// convenience — the picker works fine without them.
export function readRecentEmoji(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e): e is string => typeof e === "string" && isSingleEmoji(e)).slice(0, MAX);
  } catch {
    return [];
  }
}

/** Moves `emoji` to the front, de-duplicated, and returns the new list. */
export function pushRecentEmoji(emoji: string): string[] {
  const next = [emoji, ...readRecentEmoji().filter((e) => e !== emoji)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Nothing to do — the picker just won't remember this one.
  }
  return next;
}
