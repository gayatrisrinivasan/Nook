import type { CSSProperties } from "react";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  House,
  Landmark,
  List,
  LogOut,
  Minus,
  Pencil,
  PencilLine,
  PiggyBank,
  Plus,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";

const ICONS = {
  "arrow-down": ArrowDown,
  "arrow-down-left": ArrowDownLeft,
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  banknote: Banknote,
  bell: Bell,
  calendar: Calendar,
  check: Check,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  download: Download,
  filter: SlidersHorizontal,
  house: House,
  landmark: Landmark,
  list: List,
  "log-out": LogOut,
  minus: Minus,
  pencil: Pencil,
  "pencil-line": PencilLine,
  "piggy-bank": PiggyBank,
  plus: Plus,
  settings: Settings,
  sparkles: Sparkles,
  tag: Tag,
  trash: Trash2,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

/** Lucide glyph, stroke 1.75, currentColor. */
export function Icon({
  name,
  size = 20,
  color,
  style,
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: CSSProperties;
}) {
  const Glyph = ICONS[name];
  return (
    <span
      aria-hidden="true"
      style={{ display: "inline-flex", flex: "none", width: size, height: size, color, lineHeight: 0, ...style }}
    >
      <Glyph size={size} strokeWidth={1.75} />
    </span>
  );
}
