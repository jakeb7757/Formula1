"""Distance-based telemetry resampling and circuit track-map export."""

from __future__ import annotations

import gzip
import json
from pathlib import Path
from typing import Any, Sequence

import numpy as np


def resample_lap_telemetry(
    distance: Sequence[float],
    time_sec: Sequence[float],
    speed: Sequence[float],
    throttle: Sequence[float],
    brake: Sequence[float],
    gear: Sequence[float],
    rpm: Sequence[float],
    drs: Sequence[float],
    step_m: float = 10.0,
) -> dict[str, list[Any]]:
    """Resample uneven lap telemetry onto a uniform distance grid (every `step_m` meters)."""
    dist_arr = np.asarray(distance, dtype=float)
    if dist_arr.size < 2:
        raise ValueError("Telemetry requires at least 2 distance samples.")

    order = np.argsort(dist_arr)
    dist_sorted = dist_arr[order]
    # Deduplicate non-increasing distances for clean np.interp
    unique_mask = np.concatenate(([True], np.diff(dist_sorted) > 1e-6))
    d = dist_sorted[unique_mask]
    if d.size < 2:
        raise ValueError("Telemetry requires at least 2 distinct distance points.")

    t_arr = np.asarray(time_sec, dtype=float)[order][unique_mask]
    spd_arr = np.asarray(speed, dtype=float)[order][unique_mask]
    thr_arr = np.asarray(throttle, dtype=float)[order][unique_mask]
    brk_arr = np.asarray(brake, dtype=float)[order][unique_mask]
    gear_arr = np.asarray(gear, dtype=float)[order][unique_mask]
    rpm_arr = np.asarray(rpm, dtype=float)[order][unique_mask]
    drs_arr = np.asarray(drs, dtype=float)[order][unique_mask]

    start_d = max(0.0, float(np.ceil(d[0] / step_m) * step_m))
    end_d = float(d[-1])
    if end_d <= start_d:
        grid = np.array([d[0], d[-1]], dtype=float)
    else:
        grid = np.arange(start_d, end_d + 1e-6, step_m, dtype=float)

    t_interp = np.interp(grid, d, t_arr)
    t_interp = t_interp - t_interp[0]
    spd_interp = np.interp(grid, d, spd_arr)
    thr_interp = np.clip(np.interp(grid, d, thr_arr), 0.0, 100.0)
    rpm_interp = np.interp(grid, d, rpm_arr)

    # Nearest-neighbor for discrete channels
    nearest_idx = np.searchsorted(d, grid, side="left")
    nearest_idx = np.clip(nearest_idx, 0, len(d) - 1)
    prev_idx = np.clip(nearest_idx - 1, 0, len(d) - 1)
    choose_prev = np.abs(grid - d[prev_idx]) < np.abs(d[nearest_idx] - grid)
    final_idx = np.where(choose_prev, prev_idx, nearest_idx)

    brk_discrete = (brk_arr[final_idx] > 0.5).astype(int)
    gear_discrete = np.rint(gear_arr[final_idx]).astype(int)
    drs_discrete = (drs_arr[final_idx] >= 10).astype(int) if np.max(drs_arr) > 1.5 else (drs_arr[final_idx] > 0.5).astype(int)

    return {
        "dist": [round(float(v), 1) for v in grid],
        "t": [round(float(v), 3) for v in t_interp],
        "speed": [round(float(v), 1) for v in spd_interp],
        "throttle": [round(float(v), 1) for v in thr_interp],
        "brake": brk_discrete.tolist(),
        "gear": gear_discrete.tolist(),
        "rpm": [int(round(float(v))) for v in rpm_interp],
        "drs": drs_discrete.tolist(),
    }


def build_track_map(
    x: Sequence[float],
    y: Sequence[float],
    distance: Sequence[float],
    corners: list[dict[str, Any]] | None = None,
    rotation_deg: float = 0.0,
    target_points: int = 240,
) -> dict[str, Any]:
    """Downsample circuit XY coordinates + corner markers into a compact track map."""
    x_arr = np.asarray(x, dtype=float)
    y_arr = np.asarray(y, dtype=float)
    d_arr = np.asarray(distance, dtype=float)

    if len(x_arr) > target_points:
        indices = np.linspace(0, len(x_arr) - 1, target_points, dtype=int)
        x_arr = x_arr[indices]
        y_arr = y_arr[indices]
        d_arr = d_arr[indices]

    return {
        "x": [round(float(v), 1) for v in x_arr],
        "y": [round(float(v), 1) for v in y_arr],
        "dist": [round(float(v), 1) for v in d_arr],
        "rotationDeg": round(float(rotation_deg), 2),
        "corners": corners or [],
    }


def write_gzip_json(path: Path, payload: dict[str, Any]) -> int:
    """Write compact gzip-compressed JSON and return compressed byte size."""
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(raw, compresslevel=6)
    path.write_bytes(compressed)
    return len(compressed)
