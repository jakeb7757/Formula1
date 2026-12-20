import { describe, expect, it } from "vitest";

import {
  computeTelemetryComparison,
  computeTrackDominance,
  projectTrackPoint,
  type TelemetryTrace,
  type TrackMapData,
} from "../telemetry";

const makeTrace = (
  abbr: string,
  t: number[],
  speed: number[],
): TelemetryTrace => ({
  meta: {
    year: 2024,
    round: 12,
    sessionType: "Q",
    driverId: abbr.toLowerCase(),
    abbreviation: abbr,
    fullName: abbr,
    team: "Team",
    lapNumber: 1,
    lapTimeMillis: Math.round((t[t.length - 1] ?? 0) * 1000),
    compound: "SOFT",
  },
  dist: [0, 100, 200, 300],
  t,
  speed,
  throttle: [100, 100, 50, 0],
  brake: [0, 0, 0, 1],
  gear: [6, 7, 5, 3],
  rpm: [11000, 11500, 10000, 9000],
  drs: [0, 1, 0, 0],
});

describe("telemetry helpers", () => {
  it("computes deltaSec and summary metrics", () => {
    const a = makeTrace("HAM", [0.0, 1.0, 2.0, 3.0], [200, 250, 220, 120]);
    const b = makeTrace("VER", [0.0, 1.1, 2.2, 3.3], [198, 240, 215, 118]);

    const cmp = computeTelemetryComparison(a, b);
    expect(cmp.dist).toEqual([0, 100, 200, 300]);
    expect(cmp.deltaSec).toEqual([0, -0.1, -0.2, -0.3]);
    expect(cmp.summaryA.maxSpeed).toBe(250);
    expect(cmp.summaryB.maxSpeed).toBe(240);
    expect(cmp.summaryA.fullThrottlePct).toBe(50);
    expect(cmp.summaryA.brakingPct).toBe(25);
  });

  it("computes mini-sector track dominance", () => {
    const a = makeTrace("HAM", [0.0, 1.0, 2.5, 3.5], [200, 250, 220, 120]);
    const b = makeTrace("VER", [0.0, 1.2, 2.2, 3.6], [198, 240, 215, 118]);

    const trackMap: TrackMapData = {
      x: [0, 50, 100, 150, 200, 250, 300],
      y: [0, 0, 10, 20, 20, 10, 0],
      dist: [0, 50, 100, 150, 200, 250, 300],
      rotationDeg: 0,
      corners: [],
    };

    const segs = computeTrackDominance(trackMap, a, b, 3);
    expect(segs).toHaveLength(3);
    expect(segs[0].faster).toBe("A"); // 0-100m: A=1.0s < B=1.2s
    expect(segs[1].faster).toBe("B"); // 100-200m: A=1.5s > B=1.0s
    expect(segs[2].faster).toBe("A"); // 200-300m: A=1.0s < B=1.4s
    // Consecutive segments must share exact boundary coordinates (no gaps)
    expect(segs[0].points[segs[0].points.length - 1]).toEqual(segs[1].points[0]);
    expect(segs[1].points[segs[1].points.length - 1]).toEqual(segs[2].points[0]);

    const [px, py] = projectTrackPoint(100, 0, 90);
    expect(px).toBeCloseTo(0, 5);
    expect(py).toBeCloseTo(-100, 5);
  });
});
