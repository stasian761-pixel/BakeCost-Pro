import { describe, expect, it } from "vitest";

import { DEFAULT_ALPHA_SLOTS, parseAlphaSlots } from "@/lib/alpha-slots";

describe("Alpha slots", () => {
  it("keeps 15 of 15 places available when the optional endpoint is unavailable", () => {
    expect(DEFAULT_ALPHA_SLOTS).toEqual({ total: 15, remaining: 15, taken: 0 });
  });

  it("accepts a complete slots response from the server", () => {
    expect(parseAlphaSlots({ total: 15, remaining: 4, taken: 11 })).toEqual({
      total: 15,
      remaining: 4,
      taken: 11,
    });
  });

  it("rejects malformed or impossible counts so the safe default remains visible", () => {
    expect(parseAlphaSlots(null)).toBeNull();
    expect(parseAlphaSlots({ total: 15, remaining: 18, taken: 0 })).toBeNull();
    expect(parseAlphaSlots({ total: 15, remaining: -1, taken: 16 })).toBeNull();
    expect(parseAlphaSlots({ total: "15", remaining: 15, taken: 0 })).toBeNull();
  });
});
