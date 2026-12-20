import { describe, expect, it } from "vitest";

import { orientTeammateH2H, type RawTeammateH2HRow } from "../h2h";

const sampleRow: RawTeammateH2HRow = {
  year: 2024,
  constructorId: "ferrari",
  driverAId: "charles-leclerc",
  driverBId: "carlos-sainz",
  sharedRaces: 23,
  raceWinsA: 14,
  raceWinsB: 9,
  raceBothFinished: 20,
  qualiSessions: 23,
  qualiWinsA: 15,
  qualiWinsB: 8,
  medianQualiGapPct: "-0.145",
  pointsA: "356.00",
  pointsB: "290.00",
};

describe("orientTeammateH2H", () => {
  it("keeps counts and gap sign when viewed driver is driverA", () => {
    const res = orientTeammateH2H(sampleRow, "charles-leclerc");
    expect(res.teammateId).toBe("carlos-sainz");
    expect(res.raceWinsSelf).toBe(14);
    expect(res.raceWinsTeammate).toBe(9);
    expect(res.qualiWinsSelf).toBe(15);
    expect(res.qualiWinsTeammate).toBe(8);
    expect(res.medianQualiGapPct).toBe(-0.145);
    expect(res.pointsSelf).toBe(356);
    expect(res.pointsTeammate).toBe(290);
  });

  it("swaps counts and flips gap sign when viewed driver is driverB", () => {
    const res = orientTeammateH2H(sampleRow, "carlos-sainz");
    expect(res.teammateId).toBe("charles-leclerc");
    expect(res.raceWinsSelf).toBe(9);
    expect(res.raceWinsTeammate).toBe(14);
    expect(res.qualiWinsSelf).toBe(8);
    expect(res.qualiWinsTeammate).toBe(15);
    expect(res.medianQualiGapPct).toBe(0.145);
    expect(res.pointsSelf).toBe(290);
    expect(res.pointsTeammate).toBe(356);
  });

  it("preserves null medianQualiGapPct", () => {
    const res = orientTeammateH2H(
      { ...sampleRow, medianQualiGapPct: null },
      "carlos-sainz",
    );
    expect(res.medianQualiGapPct).toBeNull();
  });
});
