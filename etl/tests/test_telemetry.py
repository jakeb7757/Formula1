"""Unit tests for 10m distance telemetry resampling and track map export."""

import gzip
import json
from pathlib import Path

from f1_etl.analytics.telemetry import (
    build_track_map,
    resample_lap_telemetry,
    write_gzip_json,
)


def test_resample_lap_telemetry_uniform_grid() -> None:
    # Include a duplicate distance sample to verify deduplication
    distance = [0.0, 12.0, 12.0, 25.0, 40.0, 52.0]
    time_sec = [10.0, 10.2, 10.2, 10.5, 10.8, 11.0]
    speed = [200.0, 212.0, 212.0, 225.0, 240.0, 252.0]
    throttle = [80.0, 90.0, 90.0, 100.0, 100.0, 100.0]
    brake = [0.0, 0.0, 0.0, 0.0, 1.0, 1.0]
    gear = [5, 5, 5, 6, 6, 7]
    rpm = [11000, 11200, 11200, 11500, 11800, 12000]
    drs = [0, 0, 12, 12, 0, 0]

    res = resample_lap_telemetry(
        distance=distance,
        time_sec=time_sec,
        speed=speed,
        throttle=throttle,
        brake=brake,
        gear=gear,
        rpm=rpm,
        drs=drs,
        step_m=10.0,
    )

    assert res["dist"] == [0.0, 10.0, 20.0, 30.0, 40.0, 50.0]
    assert res["t"][0] == 0.0
    assert res["t"][-1] > 0.0
    assert all(len(res[k]) == len(res["dist"]) for k in res)
    assert all(v in (0, 1) for v in res["brake"])
    assert all(v in (0, 1) for v in res["drs"])
    assert all(isinstance(v, int) for v in res["gear"])


def test_build_track_map_and_write_gzip_json(tmp_path: Path) -> None:
    x = [float(i) for i in range(500)]
    y = [float(i * 2) for i in range(500)]
    d = [float(i * 10) for i in range(500)]
    corners = [{"number": 1, "letter": "", "x": 10.0, "y": 20.0, "distance": 100.0}]

    track = build_track_map(x, y, d, corners=corners, rotation_deg=45.0, target_points=100)
    assert len(track["x"]) == 100
    assert len(track["y"]) == 100
    assert track["rotationDeg"] == 45.0
    assert track["corners"] == corners

    out_path = tmp_path / "telemetry" / "track_map.json.gz"
    size = write_gzip_json(out_path, track)
    assert size > 0
    loaded = json.loads(gzip.decompress(out_path.read_bytes()).decode("utf-8"))
    assert loaded == track
