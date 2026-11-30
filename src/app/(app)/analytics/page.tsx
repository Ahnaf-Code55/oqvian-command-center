"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useMemo, useState } from "react";
import { BarChart3, MessageSquare, Target, TrendingUp } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { AreaTrend, ChartLegend, DonutSplit, FunnelSteps } from "@/components/charts/charts";
import { KpiCard } from "@/components/domain/kpi-card";
import { SourceTag } from "@/components/domain/bits";
import { buildDailySeries, channelMix, dailySeries, funnel, kpis } from "@/lib/data/metrics";
import { formatBdt, formatNumber } from "@/lib/format";

const AnalyticsBelowFold = dynamic(
  () => import("./below-fold").then((m) => m.AnalyticsBelowFold),
  {
    ssr: false,
    loading: () => (
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="h-[310px] rounded-xl border border-border bg-card xl:col-span-2" />
        <div className="h-[310px] rounded-xl border border-border bg-card" />
      </div>
    ),
  },
);

const RANGE_TABS = [
  { id: "30" as const, label: "30 days" },
  { id: "90" as const, label: "90 days" },
  { id: "180" as const, label: "180 days" },
];

const METRIC_TABS = [
  { id: "revenue" as const, label: "Revenue" },
  { id: "leads" as const, label: "Leads" },
  { id: "conversations" as const, label: "Conversations" },
];

const SERIES_BY_METRIC = {
  revenue: [
    { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
    { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
  ],
  leads: [
    { key: "leads", label: "Leads", color: "var(--chart-1)" },
    { key: "qualified", label: "Qualified", color: "var(--chart-3)" },
  ],
  conversations: [
    { key: "conversations", label: "Conversations", color: "var(--chart-2)" },
    { key: "calls", label: "Calls", color: "var(--chart-5)" },
  ],
};

const LAST_14 = dailySeries.slice(-14);
const SPARKS = {
  spend: LAST_14.map((point) => point.spend),
  revenue: LAST_14.map((point) => point.revenue),
  conversations: LAST_14.map((point) => point.conversations),
  leads: LAST_14.map((point) => point.leads),
};

const CHANNEL_DONUT_DATA = channelMix.map((item) => ({ name: item.channel, value: item.count, color: item.color }));
const CHANNEL_TOTAL = formatNumber(channelMix.reduce((sum, item) => sum + item.count, 0));
const CHANNEL_LEGEND = channelMix.map((item) => ({ label: item.channel, value: `${item.value}%`, color: item.color }));
const FMT_METRIC = (value: number, key: string) =>
  key === "revenue" || key === "spend" ? formatBdt(value, { compact: true }) : formatNumber(value);
const FMT_NUM = (value: number) => formatNumber(value);

export default function AnalyticsPage() {
  const [range, setRange] = useState<"30" | "90" | "180">("30");
  const [metric, setMetric] = useState<"revenue" | "leads" | "conversations">("revenue");
  const [showBelowFold, setShowBelowFold] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => startTransition(() => setShowBelowFold(true)));
    return () => cancelAnimationFrame(raf);
  }, []);

  const series = useMemo(() => buildDailySeries(range === "30" ? 30 : range === "90" ? 90 : 180), [range]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <BarChart3 className="size-3" /> Intelligence / analytics
          </>
        }
        title="Analytics"
        description="Switch the metric and range to see how demand, engagement and revenue move together."
        meta={
          <>
            <Badge tone="primary">Rongdhonu Interiors Ltd.</Badge>
            <Badge tone="outline">BDT · Asia/Dhaka</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={<Tabs value={range} onValueChange={setRange} size="sm" tabs={RANGE_TABS} />}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpis.map((item) => (
          <KpiCard
            key={item.key}
            item={item}
            compact
            spark={
              item.format === "bdt"
                ? item.key === "spend"
                  ? SPARKS.spend
                  : SPARKS.revenue
                : item.key === "conversations" || item.key === "calls"
                  ? SPARKS.conversations
                  : SPARKS.leads
            }
            sparkColor={
              item.key === "spend"
                ? "var(--chart-4)"
                : item.key === "revenue"
                  ? "var(--chart-5)"
                  : "var(--chart-1)"
            }
          />
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card className="card-contain">
          <CardHeader
            title="Demand and revenue over time"
            subtitle="Daily series for the selected window. Hover any point for exact values."
            icon={<TrendingUp className="size-4" />}
            actions={<Tabs value={metric} onValueChange={setMetric} size="sm" tabs={METRIC_TABS} />}
          />
          <CardBody>
            <AreaTrend
              data={series}
              xKey="label"
              height={280}
              fmt={FMT_METRIC}
              series={SERIES_BY_METRIC[metric]}
            />
          </CardBody>
        </Card>

        <div className="grid gap-4">
          <Card className="card-contain">
            <CardHeader title="Attribution funnel" subtitle="Impressions down to signed contracts." icon={<Target className="size-4" />} />
            <CardBody>
              <FunnelSteps steps={funnel} fmt={FMT_NUM} />
            </CardBody>
          </Card>
          <Card className="card-contain">
            <CardHeader title="Channel mix" subtitle="Share of conversations by channel." icon={<MessageSquare className="size-4" />} />
            <CardBody>
              <DonutSplit
                data={CHANNEL_DONUT_DATA}
                height={170}
                centerLabel="threads"
                centerValue={CHANNEL_TOTAL}
              />
              <ChartLegend className="mt-3" items={CHANNEL_LEGEND} />
            </CardBody>
          </Card>
        </div>
      </div>

      {showBelowFold ? (
        <AnalyticsBelowFold />
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <div className="h-[310px] rounded-xl border border-border bg-card xl:col-span-2" />
          <div className="h-[310px] rounded-xl border border-border bg-card" />
        </div>
      )}
    </>
  );
}
