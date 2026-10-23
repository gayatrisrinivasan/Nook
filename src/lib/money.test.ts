import { describe, expect, it } from "vitest";
import { formatMoney, minorToInput, moneyField, toMinorUnits } from "./money";

describe("toMinorUnits", () => {
  it.each([
    ["1234", 123400],
    ["1234.5", 123450],
    ["1234.50", 123450],
    ["1,234.5", 123450],
    ["₹1234", 123400],
    ["$0.05", 5],
  ])("parses %s → %i", (input, expected) => {
    expect(toMinorUnits(input)).toBe(expected);
  });

  it.each(["", "abc", "1.234", "1.2.3", "1234567890"])("rejects %j", (input) => {
    expect(toMinorUnits(input)).toBeNull();
  });
});

describe("moneyField", () => {
  it("returns minor units for a valid amount", () => {
    expect(moneyField().parse("200.5")).toBe(20050);
  });

  it("rejects zero unless allowed", () => {
    expect(moneyField().safeParse("0").success).toBe(false);
    expect(moneyField({ allowZero: true }).parse("0")).toBe(0);
  });
});

describe("formatMoney", () => {
  it("drops decimals for whole amounts and uses Indian grouping for INR", () => {
    expect(formatMoney(20000)).toBe("₹200");
    expect(formatMoney(12345600)).toBe("₹1,23,456");
  });

  it("keeps two decimals when there are paise", () => {
    expect(formatMoney(20050)).toBe("₹200.50");
  });

  it("formats other currencies in their own locale", () => {
    expect(formatMoney(123456789, "USD")).toBe("$1,234,567.89");
  });
});

describe("minorToInput", () => {
  it("turns minor units back into an input string", () => {
    expect(minorToInput(500050)).toBe("5000.5");
    expect(minorToInput(0)).toBe("");
    expect(minorToInput(null)).toBe("");
  });
});
