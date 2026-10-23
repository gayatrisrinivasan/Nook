import { describe, expect, it } from "vitest";
import { keywordTag } from "./tag-keywords";

const tags = [
  { id: "food", name: "Food" },
  { id: "transport", name: "Transport" },
  { id: "salary", name: "salary" },
];

describe("keywordTag", () => {
  it("matches common merchants to the user's own tags, ignoring case", () => {
    expect(keywordTag("Swiggy order", tags)).toBe("food");
    expect(keywordTag("UBER to office", tags)).toBe("transport");
    expect(keywordTag("October salary", tags)).toBe("salary");
  });

  it("only matches whole words", () => {
    expect(keywordTag("Autograph book", tags)).toBeNull();
  });

  it("returns null when the user has no matching tag", () => {
    expect(keywordTag("Netflix", tags)).toBeNull();
  });

  it("returns null for unknown text", () => {
    expect(keywordTag("Birthday present for mum", [])).toBeNull();
    expect(keywordTag("Random thing", tags)).toBeNull();
  });
});
