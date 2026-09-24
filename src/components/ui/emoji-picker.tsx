"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EMOJI_GROUPS, isSingleEmoji, searchEmoji } from "@/lib/emoji";
import { pushRecentEmoji, readRecentEmoji } from "@/lib/recent-emoji";
import { Icon } from "./icon";

const sectionLabel: CSSProperties = {
  gridColumn: "1 / -1",
  margin: "6px 2px 2px",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "var(--text-tertiary)",
};

function Swatch({ emoji, selected, onPick }: { emoji: string; selected: boolean; onPick: (e: string) => void }) {
  return (
    <button
      type="button"
      aria-label={emoji}
      aria-pressed={selected}
      onClick={() => onPick(emoji)}
      style={{
        width: 34,
        height: 34,
        border: 0,
        borderRadius: "var(--radius-xs)",
        background: selected ? "var(--surface-inset)" : "transparent",
        fontSize: 20,
        lineHeight: 1,
        cursor: "pointer",
      }}
    >
      {emoji}
    </button>
  );
}

/**
 * The tag's emoji, picked from a panel rather than typed into the name. Keeps a
 * short list of what you've used lately so the second tag is faster than the first.
 */
export function EmojiPicker({
  value,
  onChange,
  tint,
  label = "Pick emoji",
}: {
  value: string;
  onChange: (emoji: string) => void;
  tint?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Read on open rather than on mount: localStorage isn't available during SSR,
  // and this way a tag saved in another tab shows up too.
  const toggle = () => {
    if (!open) setRecent(readRecentEmoji());
    setOpen((o) => !o);
  };

  const pick = (emoji: string) => {
    onChange(emoji);
    setRecent(pushRecentEmoji(emoji));
    setQuery("");
    setCustom("");
    setOpen(false);
  };

  const results = searchEmoji(query);
  const customValid = isSingleEmoji(custom.trim());

  return (
    <span ref={wrap} style={{ position: "relative", display: "inline-block", flex: "none" }}>
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-expanded={open}
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: 0,
          background: tint ?? "var(--surface-inset)",
          fontSize: 22,
          lineHeight: 1,
          cursor: "pointer",
        }}
      >
        {value || "🏷️"}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose an emoji"
          style={{
            position: "absolute",
            zIndex: 30,
            top: "calc(100% + 8px)",
            left: 0,
            width: 296,
            maxWidth: "calc(100vw - 32px)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: 12,
            borderRadius: "var(--radius-md)",
            background: "var(--surface-card)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search — coffee, rent, uber…"
            aria-label="Search emoji"
            style={{
              height: 38,
              padding: "0 12px",
              borderRadius: "var(--radius-xs)",
              border: 0,
              background: "var(--surface-inset)",
              fontFamily: "inherit",
              fontSize: 14,
              color: "var(--text-primary)",
              outline: 0,
            }}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: 2,
              maxHeight: 248,
              overflowY: "auto",
              overscrollBehavior: "contain",
            }}
          >
            {query ? (
              results.length ? (
                results.map((e) => <Swatch key={e} emoji={e} selected={e === value} onPick={pick} />)
              ) : (
                <p style={{ ...sectionLabel, textTransform: "none", fontWeight: 500, color: "var(--text-secondary)" }}>
                  Nothing matches “{query}”. Paste any emoji below instead.
                </p>
              )
            ) : (
              <>
                {recent.length > 0 && (
                  <>
                    <span style={sectionLabel}>Recently used</span>
                    {recent.map((e) => (
                      <Swatch key={`r-${e}`} emoji={e} selected={e === value} onPick={pick} />
                    ))}
                  </>
                )}
                {EMOJI_GROUPS.map((group) => (
                  <div key={group.name} style={{ display: "contents" }}>
                    <span style={sectionLabel}>{group.name}</span>
                    {group.emojis.map(([e]) => (
                      <Swatch key={e} emoji={e} selected={e === value} onPick={pick} />
                    ))}
                  </div>
                ))}
              </>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", borderTop: "1px solid var(--border-subtle)", paddingTop: 10 }}>
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customValid) {
                  e.preventDefault();
                  pick(custom.trim());
                }
              }}
              placeholder="Or paste your own"
              aria-label="Use a custom emoji"
              maxLength={16}
              style={{
                flex: 1,
                minWidth: 0,
                height: 36,
                padding: "0 10px",
                borderRadius: "var(--radius-xs)",
                border: 0,
                background: "var(--surface-inset)",
                fontFamily: "inherit",
                fontSize: 14,
                color: "var(--text-primary)",
                outline: 0,
              }}
            />
            <button
              type="button"
              onClick={() => customValid && pick(custom.trim())}
              disabled={!customValid}
              style={{
                height: 36,
                padding: "0 12px",
                borderRadius: "var(--radius-pill)",
                border: 0,
                background: customValid ? "var(--surface-inverse)" : "var(--surface-inset)",
                color: customValid ? "var(--text-inverse)" : "var(--text-tertiary)",
                fontFamily: "inherit",
                fontSize: 13,
                fontWeight: 600,
                cursor: customValid ? "pointer" : "not-allowed",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Icon name="check" size={15} />
              Use
            </button>
          </div>
        </div>
      )}
    </span>
  );
}
