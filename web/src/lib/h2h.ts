import { toNum } from "./format";

export interface RawTeammateH2HRow {
  year: number;
  constructorId: string;
  driverAId: string;
  driverBId: string;
  sharedRaces: number;
  raceWinsA: number;
  raceWinsB: number;
  raceBothFinished: number;
  qualiSessions: number;
  qualiWinsA: number;
  qualiWinsB: number;
  medianQualiGapPct: string | number | null;
  pointsA: string | number;
  pointsB: string | number;
}

export interface OrientedTeammateH2H {
  year: number;
  constructorId: string;
  teammateId: string;
  sharedRaces: number;
  raceWinsSelf: number;
  raceWinsTeammate: number;
  raceBothFinished: number;
  qualiSessions: number;
  qualiWinsSelf: number;
  qualiWinsTeammate: number;
  /** Negative means the viewed driver was faster than their teammate. */
  medianQualiGapPct: number | null;
  pointsSelf: number;
  pointsTeammate: number;
}

/**
 * Normalize a canonical teammate_h2h row (where driverAId < driverBId)
 * from the perspective of `viewedDriverId`.
 */
export function orientTeammateH2H(
  row: RawTeammateH2HRow,
  viewedDriverId: string,
): OrientedTeammateH2H {
  const isA = row.driverAId === viewedDriverId;
  const rawGap = toNum(row.medianQualiGapPct);
  const pointsA = toNum(row.pointsA) ?? 0;
  const pointsB = toNum(row.pointsB) ?? 0;

  if (isA) {
    return {
      year: row.year,
      constructorId: row.constructorId,
      teammateId: row.driverBId,
      sharedRaces: row.sharedRaces,
      raceWinsSelf: row.raceWinsA,
      raceWinsTeammate: row.raceWinsB,
      raceBothFinished: row.raceBothFinished,
      qualiSessions: row.qualiSessions,
      qualiWinsSelf: row.qualiWinsA,
      qualiWinsTeammate: row.qualiWinsB,
      medianQualiGapPct: rawGap,
      pointsSelf: pointsA,
      pointsTeammate: pointsB,
    };
  }

  return {
    year: row.year,
    constructorId: row.constructorId,
    teammateId: row.driverAId,
    sharedRaces: row.sharedRaces,
    raceWinsSelf: row.raceWinsB,
    raceWinsTeammate: row.raceWinsA,
    raceBothFinished: row.raceBothFinished,
    qualiSessions: row.qualiSessions,
    qualiWinsSelf: row.qualiWinsB,
    qualiWinsTeammate: row.qualiWinsA,
    medianQualiGapPct: rawGap === null ? null : rawGap === 0 ? 0 : -rawGap,
    pointsSelf: pointsB,
    pointsTeammate: pointsA,
  };
}
