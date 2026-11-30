"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { ChartNoAxesCombined, Target } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, Delta } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Select } from "@/components/ui/form";
import { useToast } from "@/lib/store";
import { AreaTrend, ChartLegend } from "@/components/charts/charts";
import { monthlySeries } from "@/lib/data/metrics";
import { formatBdt } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { SourceTag } from "@/components/domain/bits";

const OverviewBelowFold = dynamic(
  () => import("./below-fold").then((m) => m.OverviewBelowFold),
  {
    ssr: false,
    loading: () => (
      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <div className="h-[340px] rounded-xl border border-border bg-card xl:col-span-3" />
        <div className="h-[340px] rounded-xl border border-border bg-card xl:col-span-2" />
      </div>
    ),
  },
);

const goals = [
  { label: "Monthly revenue", current: 1_842_000, target: 2_000_000, format: "bdt" as const, href: "/analytics/revenue" },
  { label: "Qualified leads", current: 142, target: 160, format: "number" as const, href: "/sales/qualification" },
  { label: "Consultations booked", current: 61, target: 70, format: "number" as const, href: "/sales/appointments" },
  { label: "Content published", current: 34, target: 40, format: "number" as const, href: "/marketing/queue" },
];

const MONTHLY_CHART_SERIES = [
  { key: "revenue", label: "Revenue", color: "var(--chart-1)" },
  { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
];

const MONTHLY_LEGEND = [
  { label: "Attributed revenue", color: "var(--chart-1)" },
  { label: "Ad spend", color: "var(--chart-4)" },
];

const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });

const LATEST_REVENUE = monthlySeries.at(-1)?.revenue ?? 0;
const LATEST_SPEND = monthlySeries.at(-1)?.spend ?? 0;
const LATEST_RUNWAY = LATEST_REVENUE - LATEST_SPEND;
const LATEST_MARGIN = LATEST_REVENUE ? (LATEST_RUNWAY / LATEST_REVENUE) * 100 : 0;

export default function BusinessOverviewPage() {
  const { push } = useToast();
  const [period, setPeriod] = useState("nov");
  const [showBelowFold, setShowBelowFold] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => startTransition(() => setShowBelowFold(true)));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <PageHeader
        eyebrow={<>Business intelligence · Rongdhonu Interiors Ltd.</>}
        title="Business overview"
        description="One page for the numbers that decide the month: revenue, demand, conversion and the cost of getting there. Every figure states whether it is measured, estimated or demo."
        actions={
          <>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} className="h-8 w-[150px] text-[12px]">
              <option value="nov">November 2026</option>
              <option value="oct">October 2026</option>
              <option value="q4">Q4 2026</option>
            </Select>
            <Button
              size="sm"
              icon={<ChartNoAxesCombined className="size-3.5" />}
              onClick={() => {
                downloadCsv("rongdhonu-monthly-overview", monthlySeries.map((row) => ({ ...row })));
                push({ title: "Overview exported", description: `${monthlySeries.length} months of revenue, spend and demand.`, variant: "success" });
              }}
            >
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="card-contain p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Attributed revenue</p>
            <SourceTag source="estimated" />
          </div>
          <p className="mt-2 text-[26px] font-medium tabular tracking-[-0.02em]">{formatBdt(LATEST_REVENUE, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={14.8} /> vs October
          </div>
          <Progress className="mt-3" value={(LATEST_REVENUE / 2_000_000) * 100} height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">92% of the ৳20.00L monthly target</p>
        </Card>
        <Card className="card-contain p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Advertising spend</p>
            <SourceTag source="measured" />
          </div>
          <p className="mt-2 text-[26px] font-medium tabular tracking-[-0.02em]">{formatBdt(LATEST_SPEND, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={11.2} invert /> against budget
          </div>
          <Progress className="mt-3" value={(LATEST_SPEND / 400_000) * 100} tone="warning" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">81.6% of the ৳4.00L monthly cap</p>
        </Card>
        <Card className="card-contain p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Contribution after ads</p>
            <SourceTag source="estimated" />
          </div>
          <p className="mt-2 text-[26px] font-medium tabular tracking-[-0.02em]">{formatBdt(LATEST_RUNWAY, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Badge tone="success">{LATEST_MARGIN.toFixed(1)}% margin</Badge>
            <span>before delivery cost</span>
          </div>
          <Progress className="mt-3" value={LATEST_MARGIN} tone="success" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">Revenue minus media spend only — not net profit</p>
        </Card>
        <Card className="card-contain p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Cost per qualified lead</p>
            <SourceTag source="measured" />
          </div>
          <p className="mt-2 text-[26px] font-medium tabular tracking-[-0.02em]">{formatBdt(Math.round(LATEST_SPEND / 142))}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={-6.3} invert /> cheaper than October
          </div>
          <Progress className="mt-3" value={68} tone="primary" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">Target ceiling: ৳2,800 per qualified lead</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="card-contain xl:col-span-2">
          <CardHeader
            title="Revenue, spend and demand"
            subtitle="12 months · BDT · measured spend, attributed revenue"
            actions={<SourceTag source="estimated" />}
          />
          <CardBody>
            <AreaTrend
              data={monthlySeries}
              xKey="month"
              height={250}
              series={MONTHLY_CHART_SERIES}
              fmt={FMT_COMPACT_BDT}
            />
            <ChartLegend
              className="mt-2 flex flex-row gap-5 border-t border-border/70 pt-2.5"
              items={MONTHLY_LEGEND}
            />
          </CardBody>
        </Card>

        <Card className="card-contain">
          <CardHeader title="Monthly goals" subtitle="November 2026 · 10 November" actions={<Target className="size-4 text-muted-2" />} />
          <CardBody className="space-y-4">
            {goals.map((goal) => {
              const pct = Math.min(100, (goal.current / goal.target) * 100);
              return (
                <div key={goal.label}>
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <Link href={goal.href} className="text-[11.5px] text-foreground hover:text-primary">{goal.label}</Link>
                    <span className="text-[10.5px] tabular text-muted-2">
                      {goal.format === "bdt" ? formatBdt(goal.current, { compact: true }) : goal.current}
                      <span className="text-muted-2"> / {goal.format === "bdt" ? formatBdt(goal.target, { compact: true }) : goal.target}</span>
                    </span>
                  </div>
                  <Progress value={pct} tone={pct > 90 ? "success" : pct > 60 ? "primary" : "warning"} height={5} />
                </div>
              );
            })}
            <div className="rounded-lg border border-border bg-surface-2/60 p-3">
              <p className="text-[10.5px] font-medium text-muted-2">Pace</p>
              <p className="mt-1 text-[11.5px] leading-5 text-foreground">
                At the current run rate the month closes at{" "}
                <span className="font-medium tabular">{formatBdt(1_842_000 * 1.31, { compact: true })}</span>{" "}
                revenue, roughly 112% of target. Two proposals worth ৳19.5L are still undecided.
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {showBelowFold ? (
        <OverviewBelowFold totalRevenue={LATEST_REVENUE} />
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-5">
          <div className="h-[340px] rounded-xl border border-border bg-card xl:col-span-3" />
          <div className="h-[340px] rounded-xl border border-border bg-card xl:col-span-2" />
        </div>
      )}
    </>
  );
}
