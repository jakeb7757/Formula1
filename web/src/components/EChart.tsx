"use client";

import type { ECharts, EChartsCoreOption } from "echarts";
import { useEffect, useRef } from "react";

export function EChart({
  option,
  height = 360,
  group,
}: {
  option: EChartsCoreOption;
  height?: number;
  group?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);

  useEffect(() => {
    let disposed = false;
    let observer: ResizeObserver | null = null;

    async function init() {
      const echarts = await import("echarts");
      if (disposed || !containerRef.current) return;

      const instance = echarts.init(containerRef.current, undefined, {
        renderer: "canvas",
      });
      chartRef.current = instance;
      if (group) {
        instance.group = group;
        echarts.connect(group);
      }
      instance.setOption(option, true);

      observer = new ResizeObserver(() => {
        instance.resize();
      });
      observer.observe(containerRef.current);
    }

    init();

    return () => {
      disposed = true;
      observer?.disconnect();
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, [group]);

  useEffect(() => {
    chartRef.current?.setOption(option, true);
  }, [option]);

  return (
    <div
      ref={containerRef}
      style={{ height: `${height}px`, width: "100%" }}
      className="select-none"
    />
  );
}
