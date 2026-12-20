import { describe, expect, it } from "vitest";

import {
  formatGapPct,
  formatInt,
  formatMillis,
  formatPct,
  formatPoints,
  toNum,
} from "../format";

describe("format helpers", () => {
  it("converts numeric strings safely", () => {
    expect(toNum("123.45")).toBe(123.45);
    expect(toNum(0)).toBe(0);
    expect(toNum(null)).toBeNull();
    expect(toNum("")).toBeNull();
    expect(toNum("not-a-number")).toBeNull();
  });

  it("formats integers and points cleanly", () => {
    expect(formatInt(1234)).toBe("1,234");
    expect(formatInt(null)).toBe("—");
    expect(formatPoints("25.00")).toBe("25");
    expect(formatPoints("8.50")).toBe("8.5");
    expect(formatPoints("10.25")).toBe("10.25");
  });

  it("formats percentages and signed quali gaps", () => {
    expect(formatPct("28.45")).toBe("28.4%");
    expect(formatGapPct("-0.142")).toBe("-0.142%");
    expect(formatGapPct("0.085")).toBe("+0.085%");
    expect(formatGapPct(null)).toBe("—");
  });

  it("formats milliseconds to lap/pit time", () => {
    expect(formatMillis(78432)).toBe("1:18.432");
    expect(formatMillis(2340)).toBe("2.340");
    expect(formatMillis(null)).toBe("—");
  });
});
