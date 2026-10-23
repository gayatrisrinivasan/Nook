import { describe, expect, it } from "vitest";
import { daysLeftIn, isRealDate, monthRange, shiftMonth, todayISO } from "./dates";

describe("todayISO", () => {
  it("uses India time, not UTC", () => {
    // 20:00 UTC is 01:30 the next day in IST
    expect(todayISO(new Date("2026-10-23T20:00:00Z"))).toBe("2026-10-24");
    expect(todayISO(new Date("2026-10-23T18:00:00Z"))).toBe("2026-10-23");
  });
});

describe("shiftMonth", () => {
  it("crosses year boundaries", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-05", 0)).toBe("2026-05");
  });
});

describe("isRealDate", () => {
  it("accepts real dates and rejects impossible ones", () => {
    expect(isRealDate("2028-02-29")).toBe(true);
    expect(isRealDate("2026-02-29")).toBe(false);
    expect(isRealDate("2026-02-30")).toBe(false);
    expect(isRealDate("not-a-date")).toBe(false);
  });
});

describe("monthRange", () => {
  it("returns an end-exclusive range", () => {
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });
});

describe("daysLeftIn", () => {
  it("counts the days left in the current month", () => {
    expect(daysLeftIn("2026-02", "2026-02-10")).toBe(18);
    expect(daysLeftIn("2026-10", "2026-10-31")).toBe(0);
  });

  it("is null for any other month", () => {
    expect(daysLeftIn("2026-09", "2026-10-24")).toBeNull();
  });
});
