"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

// Recharts accepts any row shape; keeping this loose lets domain interfaces pass through.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Datum = Record<string, any>;

export interface Series {
  key: string;
  label: string;
  color?: string;
}

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const axis = {
  tick: { fill: "var(--muted-2)", fontSize: 10 },
  axisLine: false as const,
  tickLine: false as const,
};

function ChartTip({
  active,
  payload,
  label,
  fmt,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number | string; color?: string; dataKey?: string }[];
  label?: string | number;
  fmt?: (value: number, key: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-2.5 py-2 shadow-[var(--shadow-pop)]">
      {label !== undefined && (
        <p className="mb-1 text-[10.5px] font-medium text-muted-2">{label}</p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, index) => {
          const value = typeof entry.value === "number" ? entry.value : Number(entry.value ?? 0);
          return (
            <div key={`${entry.dataKey}-${index}`} className="flex items-center gap-2 text-[11px]">
              <span className="size-1.5 rounded-full" style={{ background: entry.color }} />
              <span className="text-muted">{entry.name}</span>
              <span className="ml-auto font-medium tabular text-foreground">
                {fmt ? fmt(value, String(entry.dataKey)) : value.toLocaleString("en-IN")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- area trend */
export function AreaTrend({
  data,
  xKey,
  series,
  height = 240,
  stacked,
  fmt,
}: {
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  stacked?: boolean;
  fmt?: (value: number, key: string) => string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            {series.map((item, index) => (
              <linearGradient key={item.key} id={`${uid}-g${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={item.color ?? PALETTE[index % PALETTE.length]} stopOpacity={0.32} />
                <stop offset="100%" stopColor={item.color ?? PALETTE[index % PALETTE.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey={xKey} {...axis} minTickGap={18} />
          <YAxis {...axis} width={54} tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))} />
          <Tooltip
            cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
            content={<ChartTip fmt={fmt} />}
          />
          {series.map((item, index) => (
            <Area
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stackId={stacked ? "a" : undefined}
              stroke={item.color ?? PALETTE[index % PALETTE.length]}
              strokeWidth={1.8}
              fill={`url(#${uid}-g${index})`}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* --------------------------------------------------------------- bar chart */
export function MultiBar({
  data,
  xKey,
  series,
  height = 240,
  stacked,
  fmt,
  horizontal,
}: {
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  stacked?: boolean;
  fmt?: (value: number, key: string) => string;
  horizontal?: boolean;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          margin={{ top: 8, right: 12, left: horizontal ? 4 : -18, bottom: 0 }}
          barGap={3}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} />
              <YAxis type="category" dataKey={xKey} {...axis} width={92} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} {...axis} minTickGap={16} />
              <YAxis {...axis} width={52} tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))} />
            </>
          )}
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            content={<ChartTip fmt={fmt} />}
          />
          {series.map((item, index) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              stackId={stacked ? "a" : undefined}
              fill={item.color ?? PALETTE[index % PALETTE.length]}
              radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              maxBarSize={horizontal ? 14 : 26}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------- line trend */
export function LineTrend({
  data,
  xKey,
  series,
  height = 220,
  fmt,
}: {
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  fmt?: (value: number, key: string) => string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey={xKey} {...axis} minTickGap={18} />
          <YAxis {...axis} width={52} tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))} />
          <Tooltip content={<ChartTip fmt={fmt} />} />
          {series.map((item, index) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stroke={item.color ?? PALETTE[index % PALETTE.length]}
              strokeWidth={1.8}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ donut */
export function DonutSplit({
  data,
  height = 210,
  centerLabel,
  centerValue,
  fmt,
}: {
  data: { name: string; value: number; color?: string }[];
  height?: number;
  centerLabel?: string;
  centerValue?: string;
  fmt?: (value: number) => string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={item.color ?? PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTip fmt={(_value, _key) => (fmt ? fmt(_value) : `${_value}`)} />} />
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="text-[18px] font-semibold tabular text-foreground">{centerValue}</span>}
          {centerLabel && <span className="mt-0.5 text-[10px] uppercase tracking-[0.1em] text-muted-2">{centerLabel}</span>}
        </div>
      )}
      <span className="sr-only">{`${total} total across ${data.length} categories`}</span>
    </div>
  );
}

/* -------------------------------------------------------------- sparkline */
export function Sparkline({
  data,
  color = "var(--chart-1)",
  height = 36,
}: {
  data: number[];
  color?: string;
  height?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rows = data.map((value, index) => ({ index, value }));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={1.5} fill={`url(#${uid}-sp)`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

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
        <span className="text-[16px] font-semibold tabular text-foreground">{clamped}</span>
        {label && <span className="text-[9px] uppercase tracking-[0.08em] text-muted-2">{label}</span>}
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
