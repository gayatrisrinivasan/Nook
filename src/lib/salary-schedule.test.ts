import { describe, expect, it } from "vitest";
import { WEEKDAYS } from "./constants";
import { describeSchedule, lastPaydayOn, type SalarySchedule } from "./salary-schedule";

const schedule = (s: Partial<SalarySchedule> & Pick<SalarySchedule, "salary_frequency">): SalarySchedule => ({
  payday: null,
  payday_2: null,
  salary_weekday: null,
  salary_interval_days: null,
  salary_anchor: null,
  ...s,
});

describe("lastPaydayOn", () => {
  it("monthly: falls back to last month before this month's payday", () => {
    const s = schedule({ salary_frequency: "monthly", payday: 25 });
    expect(lastPaydayOn(s, "2026-10-24")).toBe("2026-09-25");
    expect(lastPaydayOn(s, "2026-10-25")).toBe("2026-10-25");
  });

  it("monthly: a payday of 31 means the last day of shorter months", () => {
    const s = schedule({ salary_frequency: "monthly", payday: 31 });
    expect(lastPaydayOn(s, "2026-02-15")).toBe("2026-01-31");
    expect(lastPaydayOn(s, "2026-02-28")).toBe("2026-02-28");
  });

  it("semimonthly: picks the most recent of the two days", () => {
    const s = schedule({ salary_frequency: "semimonthly", payday: 15, payday_2: 1 });
    expect(lastPaydayOn(s, "2026-03-10")).toBe("2026-03-01");
    expect(lastPaydayOn(s, "2026-03-20")).toBe("2026-03-15");
  });

  it("weekly: steps back to the payday weekday", () => {
    // 2026-10-24 is a Saturday
    expect(lastPaydayOn(schedule({ salary_frequency: "weekly", salary_weekday: 5 }), "2026-10-24")).toBe("2026-10-23");
    expect(lastPaydayOn(schedule({ salary_frequency: "weekly", salary_weekday: 6 }), "2026-10-24")).toBe("2026-10-24");
  });

  it("fortnightly: counts whole 14-day cycles from the anchor", () => {
    const s = schedule({ salary_frequency: "fortnightly", salary_anchor: "2026-10-02" });
    expect(lastPaydayOn(s, "2026-10-24")).toBe("2026-10-16");
    expect(lastPaydayOn(s, "2026-10-01")).toBeNull();
  });

  it("custom: counts whole N-day cycles from the anchor", () => {
    const s = schedule({ salary_frequency: "custom", salary_anchor: "2026-10-01", salary_interval_days: 10 });
    expect(lastPaydayOn(s, "2026-10-24")).toBe("2026-10-21");
  });

  it("is null when the schedule isn't configured", () => {
    expect(lastPaydayOn(schedule({ salary_frequency: "monthly" }), "2026-10-24")).toBeNull();
    expect(lastPaydayOn(schedule({ salary_frequency: "weekly" }), "2026-10-24")).toBeNull();
    expect(
      lastPaydayOn(schedule({ salary_frequency: "custom", salary_anchor: "2026-10-01" }), "2026-10-24")
    ).toBeNull();
  });
});

describe("describeSchedule", () => {
  it.each([
    [schedule({ salary_frequency: "monthly", payday: 1 }), "the 1st of each month"],
    [schedule({ salary_frequency: "monthly", payday: 11 }), "the 11th of each month"],
    [schedule({ salary_frequency: "semimonthly", payday: 2, payday_2: 23 }), "the 2nd and 23rd of each month"],
    [schedule({ salary_frequency: "weekly", salary_weekday: 5 }), "every Friday"],
    [schedule({ salary_frequency: "fortnightly", salary_anchor: "2026-10-02" }), "every other Friday"],
    [schedule({ salary_frequency: "custom", salary_interval_days: 10 }), "every 10 days"],
    [schedule({ salary_frequency: "monthly" }), "each month"],
  ])("%j → %s", (s, expected) => {
    expect(describeSchedule(s, WEEKDAYS)).toBe(expected);
  });
});
