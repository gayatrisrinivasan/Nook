import type { SalaryFrequency } from "@/lib/constants";

export type SalarySchedule = {
  salary_frequency: SalaryFrequency;
  payday: number | null; // monthly + semimonthly: day of month
  payday_2: number | null; // semimonthly: the second day
  salary_weekday: number | null; // weekly: 0 = Sunday
  salary_interval_days: number | null; // custom: every N days
  salary_anchor: string | null; // fortnightly + custom: a date a payday actually fell on.
  // For fortnightly this alone fixes the cycle, including which weekday it lands on.
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(`${s}T00:00:00Z`);
const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const daysBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);

// A payday of 31 in a 30-day month means the last day of that month.
function dayOfMonth(year: number, month: number, day: number) {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

// Every payday in `month` (and the month before, so a schedule that just rolled
// over still has a recent one to compare against).
function monthlyCandidates(month: string, days: number[]) {
  const [y, m] = month.split("-").map(Number);
  const prev = m === 1 ? [y - 1, 12] : [y, m - 1];
  return [
    ...days.map((d) => dayOfMonth(prev[0], prev[1], d)),
    ...days.map((d) => dayOfMonth(y, m, d)),
  ].sort();
}

/**
 * The most recent date on or before `today` that the salary was due, or null if
 * the schedule isn't configured. Everything downstream — "has it been logged?",
 * "are we still inside the reminder window?" — is measured from this date.
 */
export function lastPaydayOn(s: SalarySchedule, today: string): string | null {
  const onOrBefore = (dates: string[]) => dates.filter((d) => d <= today).pop() ?? null;

  switch (s.salary_frequency) {
    case "monthly":
      if (!s.payday) return null;
      return onOrBefore(monthlyCandidates(today.slice(0, 7), [s.payday]));

    case "semimonthly": {
      if (!s.payday || !s.payday_2) return null;
      const days = [...new Set([s.payday, s.payday_2])].sort((a, b) => a - b);
      return onOrBefore(monthlyCandidates(today.slice(0, 7), days));
    }

    case "weekly": {
      if (s.salary_weekday === null) return null;
      const back = (parse(today).getUTCDay() - s.salary_weekday + 7) % 7;
      return addDays(today, -back);
    }

    case "fortnightly": {
      if (!s.salary_anchor) return null;
      const elapsed = daysBetween(s.salary_anchor, today);
      if (elapsed < 0) return null; // the anchor is in the future; nothing has been due yet
      return addDays(s.salary_anchor, Math.floor(elapsed / 14) * 14);
    }

    case "custom": {
      if (!s.salary_anchor || !s.salary_interval_days) return null;
      const elapsed = daysBetween(s.salary_anchor, today);
      if (elapsed < 0) return null;
      const n = s.salary_interval_days;
      return addDays(s.salary_anchor, Math.floor(elapsed / n) * n);
    }
  }
}

/** Plain-English description of the schedule, for the reminder copy. */
export function describeSchedule(s: SalarySchedule, weekdays: readonly string[]) {
  const ord = (n: number) => {
    const suffix = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
  };
  switch (s.salary_frequency) {
    case "monthly":
      return s.payday ? `the ${ord(s.payday)} of each month` : "each month";
    case "semimonthly":
      return s.payday && s.payday_2
        ? `the ${ord(s.payday)} and ${ord(s.payday_2)} of each month`
        : "twice a month";
    case "weekly":
      return s.salary_weekday === null ? "each week" : `every ${weekdays[s.salary_weekday]}`;
    case "fortnightly":
      // The anchor is a real payday, so its own weekday is the one that repeats.
      return s.salary_anchor
        ? `every other ${weekdays[new Date(`${s.salary_anchor}T00:00:00Z`).getUTCDay()]}`
        : "every other week";
    case "custom":
      return s.salary_interval_days ? `every ${s.salary_interval_days} days` : "on your schedule";
  }
}
