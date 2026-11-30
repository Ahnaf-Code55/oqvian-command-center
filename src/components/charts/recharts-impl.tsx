"use client";

import { memo, useId } from "react";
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
import type { Series } from "./charts";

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

export interface AreaTrendProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  stacked?: boolean;
  fmt?: (value: number, key: string) => string;
}

export const AreaTrendImpl = memo(function AreaTrendImpl({
  data,
  xKey,
  series,
  height = 240,
  stacked,
  fmt,
}: AreaTrendProps) {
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
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});

export interface MultiBarProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  stacked?: boolean;
  fmt?: (value: number, key: string) => string;
  horizontal?: boolean;
}

export const MultiBarImpl = memo(function MultiBarImpl({
  data,
  xKey,
  series,
  height = 240,
  stacked,
  fmt,
  horizontal,
}: MultiBarProps) {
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
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export interface LineTrendProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: readonly any[];
  xKey: string;
  series: Series[];
  height?: number;
  fmt?: (value: number, key: string) => string;
}

export const LineTrendImpl = memo(function LineTrendImpl({
  data,
  xKey,
  series,
  height = 220,
  fmt,
}: LineTrendProps) {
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
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

export interface DonutSplitProps {
  data: { name: string; value: number; color?: string }[];
  height?: number;
  centerLabel?: string;
  centerValue?: string;
  fmt?: (value: number) => string;
}

export const DonutSplitImpl = memo(function DonutSplitImpl({
  data,
  height = 210,
  centerLabel,
  centerValue,
  fmt,
}: DonutSplitProps) {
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
            isAnimationActive={false}
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={item.color ?? PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTip fmt={(_value) => (fmt ? fmt(_value) : `${_value}`)} />} />
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="text-[18px] font-medium tabular text-foreground">{centerValue}</span>}
          {centerLabel && <span className="mt-0.5 text-[10px] text-muted-2">{centerLabel}</span>}
        </div>
      )}
      <span className="sr-only">{`${total} total across ${data.length} categories`}</span>
    </div>
  );
});
