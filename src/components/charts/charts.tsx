"use client";

import dynamic from "next/dynamic";
import { memo, startTransition, useEffect, useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type {
  AreaTrendProps,
  DonutSplitProps,
  LineTrendProps,
  MultiBarProps,
} from "./recharts-impl";

export interface Series {
  key: string;
  label: string;
  color?: string;
}

const DynamicAreaTrend = dynamic(
  () => import("./recharts-impl").then((m) => m.AreaTrendImpl),
  { ssr: false },
);
const DynamicMultiBar = dynamic(
  () => import("./recharts-impl").then((m) => m.MultiBarImpl),
  { ssr: false },
);
const DynamicLineTrend = dynamic(
  () => import("./recharts-impl").then((m) => m.LineTrendImpl),
  { ssr: false },
);
const DynamicDonutSplit = dynamic(
  () => import("./recharts-impl").then((m) => m.DonutSplitImpl),
  { ssr: false },
);

/**
 * Defer heavy Recharts chart initialization by one animation frame so the route's
 * heading, KPIs and layout commit and paint immediately on navigation.
 */
function useDeferredChart() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (!cancelled) startTransition(() => setReady(true));
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  return ready;
}

/* ------------------------------------------------------------- area trend */
export const AreaTrend = memo(function AreaTrend(props: AreaTrendProps) {
  const ready = useDeferredChart();
  const height = props.height ?? 240;
  if (!ready) return <div style={{ height }} className="w-full" />;
  return <DynamicAreaTrend {...props} />;
});

/* --------------------------------------------------------------- bar chart */
export const MultiBar = memo(function MultiBar(props: MultiBarProps) {
  const ready = useDeferredChart();
  const height = props.height ?? 240;
  if (!ready) return <div style={{ height }} className="w-full" />;
  return <DynamicMultiBar {...props} />;
});

/* ------------------------------------------------------------- line trend */
export const LineTrend = memo(function LineTrend(props: LineTrendProps) {
  const ready = useDeferredChart();
  const height = props.height ?? 220;
  if (!ready) return <div style={{ height }} className="w-full" />;
  return <DynamicLineTrend {...props} />;
});

/* ------------------------------------------------------------------ donut */
export const DonutSplit = memo(function DonutSplit(props: DonutSplitProps) {
  const ready = useDeferredChart();
  const height = props.height ?? 210;
  if (!ready) {
    return (
      <div className="relative" style={{ height }}>
        {(props.centerLabel || props.centerValue) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            {props.centerValue && <span className="text-[18px] font-medium tabular text-foreground">{props.centerValue}</span>}
            {props.centerLabel && <span className="mt-0.5 text-[10px] text-muted-2">{props.centerLabel}</span>}
          </div>
        )}
      </div>
    );
  }
  return <DynamicDonutSplit {...props} />;
});

/* -------------------------------------------------------------- sparkline */
function buildSparkPaths(values: number[]) {
  if (values.length < 2) return null;
  let min = values[0];
  let max = values[0];
  for (let i = 1; i < values.length; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }
  const span = max - min || 1;
  const W = 100;
  const H = 40;
  const padTop = 3;
  const padBottom = 3;
  const usableH = H - padTop - padBottom;
  const step = W / (values.length - 1);

  const pts = values.map((v, i) => ({
    x: i * step,
    y: padTop + (1 - (v - min) / span) * usableH,
  }));

  let line = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.max(padTop, Math.min(H - padBottom, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.max(padTop, Math.min(H - padBottom, p2.y - (p3.y - p1.y) / 6));
    line += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const area = `${line} L ${W} ${H} L 0 ${H} Z`;
  return { line, area };
}

export const Sparkline = memo(function Sparkline({
  data,
  color = "var(--chart-1)",
  height = 36,
}: {
  data: number[];
  color?: string;
  height?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const paths = useMemo(() => buildSparkPaths(data), [data]);
  if (!paths) return <div style={{ height }} className="w-full" />;
  return (
    <div style={{ height }} className="w-full">
      <svg
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="block h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={paths.area} fill={`url(#${uid}-sp)`} />
        <path
          d={paths.line}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
});

/* ----------------------------------------------------------------- funnel */
export function FunnelSteps({
  steps,
  fmt,
}: {
  steps: { stage: string; value: number; note?: string }[];
  fmt?: (value: number) => string;
}) {
  const max = Math.max(...steps.map((step) => step.value), 1);
  return (
    <ol className="space-y-1.5">
      {steps.map((step, index) => {
        const width = 22 + 78 * Math.sqrt(step.value / max);
        const previous = index === 0 ? null : steps[index - 1].value;
        const rate = previous ? (step.value / previous) * 100 : null;
        return (
          <li key={step.stage} className="group relative">
            <div
              className="flex items-center justify-between gap-2 rounded-md border border-primary/15 bg-primary-soft/60 px-2.5 py-1.5 transition-colors group-hover:border-primary/30"
              style={{ width: `${width}%`, minWidth: "58%" }}
            >
              <span className="truncate text-[11px] font-medium text-foreground">{step.stage}</span>
              <span className="shrink-0 text-[11px] tabular text-foreground">
                {fmt ? fmt(step.value) : step.value.toLocaleString("en-IN")}
              </span>
            </div>
            {rate !== null && (
              <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] tabular text-muted-2">
                {rate.toFixed(rate < 10 ? 1 : 0)}%
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* --------------------------------------------------------- horizontal bars */
export function HorizontalBars({
  rows,
  fmt,
  color = "var(--chart-1)",
  className,
}: {
  rows: { label: string; value: number; hint?: string; color?: string }[];
  fmt?: (value: number) => string;
  color?: string;
  className?: string;
}) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className={cn("space-y-2.5", className)}>
      {rows.map((row) => (
        <li key={row.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="truncate text-[11.5px] text-foreground">{row.label}</span>
            <span className="shrink-0 text-[11px] tabular text-muted">
              {fmt ? fmt(row.value) : row.value.toLocaleString("en-IN")}
              {row.hint && <span className="ml-1.5 text-[10px] text-muted-2">{row.hint}</span>}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(2, (row.value / max) * 100)}%`, background: row.color ?? color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------- heat strip */
export function HeatStrip({
  values,
  labels,
  unit = "tasks",
}: {
  values: number[];
  labels?: string[];
  unit?: string;
}) {
  const max = Math.max(...values, 1);
  return (
    <div>
      <div className="flex gap-[3px]">
        {values.map((value, index) => {
          const ratio = value / max;
          return (
            <div
              key={index}
              className="group relative h-8 flex-1 rounded-[3px] border border-border/60"
              style={{ background: `color-mix(in oklab, var(--primary) ${Math.round(8 + ratio * 70)}%, transparent)` }}
              title={`${labels?.[index] ?? index}: ${value} ${unit}`}
            >
              <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-foreground group-hover:block">
                {labels?.[index] ?? index} · {value} {unit}
              </span>
            </div>
          );
        })}
      </div>
      {labels && (
        <div className="mt-1 flex justify-between text-[9px] text-muted-2">
          <span>{labels[0]}</span>
          <span>{labels[Math.floor(labels.length / 2)]}</span>
          <span>{labels[labels.length - 1]}</span>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- radial gauge */
export function RadialScore({
  value,
  label,
  size = 96,
  tone = "var(--success)",
}: {
  value: number;
  label?: string;
  size?: number;
  tone?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${tone} ${clamped * 3.6}deg, var(--surface-3) 0deg)`,
      }}
      role="img"
      aria-label={`${label ?? "Score"}: ${clamped} out of 100`}
    >
      <div className="absolute inset-[6px] flex flex-col items-center justify-center rounded-full bg-card">
        <span className="text-[16px] font-medium tabular text-foreground">{clamped}</span>
        {label && <span className="text-[9px] text-muted-2">{label}</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ legend list */
export function ChartLegend({
  items,
  className,
}: {
  items: { label: string; value?: string; color?: string }[];
  className?: string;
}) {
  return (
    <ul className={cn("space-y-1.5", className)}>
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2 text-[11.5px]">
          <span className="size-2 shrink-0 rounded-[2px]" style={{ background: item.color ?? "var(--chart-1)" }} />
          <span className="truncate text-muted">{item.label}</span>
          {item.value && <span className="ml-auto tabular text-foreground">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}
