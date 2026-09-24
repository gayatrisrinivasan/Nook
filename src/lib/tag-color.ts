// Tags carry a free-form hex color (set in the tag picker). The design system's
// components expect a soft tint background + a readable ink foreground, so we
// derive both from that one hex value instead of forcing tags into a fixed
// palette of tones.
export function tintFromHex(hex: string) {
  return {
    bg: `color-mix(in oklab, ${hex} 16%, var(--surface-card))`,
    fg: `color-mix(in oklab, ${hex} 65%, var(--stone-900))`,
  };
}

// Entries can have no tag at all. They still need an avatar, so they borrow a
// neutral stone tint and a generic label emoji.
export const TaglessTint = { emoji: "🏷️", color: "#a29f97", name: "No tag" };
