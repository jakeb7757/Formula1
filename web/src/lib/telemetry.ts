export interface TelemetryTraceMeta {
  year: number;
  round: number;
  sessionType: string;
  driverId: string;
  abbreviation: string;
  fullName: string;
  team: string;
  lapNumber: number;
  lapTimeMillis: number | null;
  compound: string | null;
}

export interface TelemetryTrace {
  meta: TelemetryTraceMeta;
  dist: number[];
  t: number[];
  speed: number[];
  throttle: number[];
  brake: number[];
  gear: number[];
  rpm: number[];
  drs: number[];
}

export interface TrackCorner {
  number: number;
  letter: string;
  x: number;
  y: number;
  distance: number;
}

export interface TrackMapData {
  x: number[];
  y: number[];
  dist: number[];
  rotationDeg: number;
  corners: TrackCorner[];
}

export interface DriverTelemetrySummary {
  maxSpeed: number;
  minSpeed: number;
  fullThrottlePct: number;
  brakingPct: number;
}

export interface TelemetryComparison {
  dist: number[];
  deltaSec: number[];
  speedDelta: number[];
  summaryA: DriverTelemetrySummary;
  summaryB: DriverTelemetrySummary;
}

function summarizeTrace(trace: TelemetryTrace): DriverTelemetrySummary {
  const n = trace.dist.length || 1;
  const maxSpeed = trace.speed.length ? Math.max(...trace.speed) : 0;
  const minSpeed = trace.speed.length ? Math.min(...trace.speed) : 0;
  const fullThrCount = trace.throttle.filter((v) => v >= 98).length;
  const brakeCount = trace.brake.filter((v) => v > 0).length;
  return {
    maxSpeed: Math.round(maxSpeed * 10) / 10,
    minSpeed: Math.round(minSpeed * 10) / 10,
    fullThrottlePct: Math.round((fullThrCount / n) * 1000) / 10,
    brakingPct: Math.round((brakeCount / n) * 1000) / 10,
  };
}

/**
 * Align two 10m-resampled traces on their overlapping distance grid and compute
 * live time delta (tA - tB, negative = Driver A ahead) and speed delta.
 */
export function computeTelemetryComparison(
  traceA: TelemetryTrace,
  traceB: TelemetryTrace,
): TelemetryComparison {
  const len = Math.min(traceA.dist.length, traceB.dist.length);
  const dist = traceA.dist.slice(0, len);
  const deltaSec: number[] = [];
  const speedDelta: number[] = [];

  for (let i = 0; i < len; i++) {
    deltaSec.push(Math.round((traceA.t[i] - traceB.t[i]) * 1000) / 1000);
    speedDelta.push(Math.round((traceA.speed[i] - traceB.speed[i]) * 10) / 10);
  }

  return {
    dist,
    deltaSec,
    speedDelta,
    summaryA: summarizeTrace(traceA),
    summaryB: summarizeTrace(traceB),
  };
}

export interface DominanceSegment {
  points: Array<[number, number]>;
  faster: "A" | "B" | "TIE";
}

function interpTimeAt(distArr: number[], timeArr: number[], target: number): number {
  if (distArr.length === 0) return 0;
  if (target <= distArr[0]) return timeArr[0];
  if (target >= distArr[distArr.length - 1]) return timeArr[timeArr.length - 1];
  let lo = 0;
  let hi = distArr.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (distArr[mid] <= target) lo = mid;
    else hi = mid;
  }
  const span = distArr[hi] - distArr[lo] || 1;
  const frac = (target - distArr[lo]) / span;
  return timeArr[lo] + frac * (timeArr[hi] - timeArr[lo]);
}

/**
 * Split the circuit track map into `numSegments` mini-sectors and color each
 * mini-sector by which driver gained time across that distance interval.
 */
export function computeTrackDominance(
  trackMap: TrackMapData,
  traceA: TelemetryTrace,
  traceB: TelemetryTrace,
  numSegments = 24,
): DominanceSegment[] {
  const nPts = trackMap.x.length;
  if (nPts < 4) return [];

  const maxDist = Math.min(
    traceA.dist[traceA.dist.length - 1] ?? 0,
    traceB.dist[traceB.dist.length - 1] ?? 0,
  );
  if (maxDist <= 0) return [];

  const segments: DominanceSegment[] = [];
  const step = maxDist / numSegments;

  for (let s = 0; s < numSegments; s++) {
    const d0 = s * step;
    const d1 = (s + 1) * step;

    const dtA = interpTimeAt(traceA.dist, traceA.t, d1) - interpTimeAt(traceA.dist, traceA.t, d0);
    const dtB = interpTimeAt(traceB.dist, traceB.t, d1) - interpTimeAt(traceB.dist, traceB.t, d0);

    const diff = dtA - dtB;
    const faster: "A" | "B" | "TIE" =
      Math.abs(diff) < 0.002 ? "TIE" : diff < 0 ? "A" : "B";

    const pts: Array<[number, number]> = [];
    for (let i = 0; i < nPts; i++) {
      const di = trackMap.dist[i];
      if (di >= d0 && di <= d1) {
        pts.push([trackMap.x[i], trackMap.y[i]]);
      }
    }
    if (pts.length >= 2) {
      segments.push({ points: pts, faster });
    }
  }

  return segments;
}
