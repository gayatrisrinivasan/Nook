// All "today"/"this month" logic uses India time, so an entry at 1am IST
// doesn't land on yesterday (servers run in UTC). Safe on client + server.
export const APP_TZ = "Asia/Kolkata";

const ymdFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TZ, year: "numeric", month: "2-digit", day: "2-digit",
});

// "2026-09-24"
export function todayISO(date = new Date()) {
  const p = Object.fromEntries(ymdFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

// "2026-09"
export const currentMonth = () => todayISO().slice(0, 7);

// true for "2026-02-28", false for "2026-02-30"
export function isRealDate(s: string) {
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// shiftMonth("2026-01", -1) → "2025-12"
export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

// monthRange("2026-09") → { start: "2026-09-01", end: "2026-10-01" }  (end exclusive)
export function monthRange(month: string) {
  return { start: `${month}-01`, end: `${shiftMonth(month, 1)}-01` };
}

const dayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
// "2026-09-24" → "24 Sept"
export const formatDay = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));

const monthLong = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });
// formatMonth("2026-09") → "September 2026";  formatMonth("2026-09", "short") → "Sept"
export const formatMonth = (month: string, style: "long" | "short" = "long") =>
  (style === "long" ? monthLong : monthShort).format(new Date(`${month}-01T00:00:00Z`));

// Days left in `month` if it's the current month, else null
export function daysLeftIn(month: string, today: string) {
  if (!today.startsWith(month)) return null;
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate() - Number(today.slice(8));
}
