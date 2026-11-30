"use client";

import dynamic from "next/dynamic";
import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCheck,
  TriangleExclamationPoint,
  Clock,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader, Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Button } from "@/components/ui/primitives";
import { Tabs, ConfirmDialog } from "@/components/ui/overlay";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { kpis, dailySeries } from "@/lib/data/metrics";
import { formatBdt, formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { KpiCard } from "@/components/domain/kpi-card";
import { AreaTrend, ChartLegend } from "@/components/charts/charts";
import { SourceTag } from "@/components/domain/bits";

const CommandCenterBelowFold = dynamic(
  () => import("./below-fold").then((m) => m.CommandCenterBelowFold),
  {
    ssr: false,
    loading: () => (
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="h-[340px] rounded-xl border border-border bg-card" />
        <div className="h-[340px] rounded-xl border border-border bg-card" />
        <div className="h-[340px] rounded-xl border border-border bg-card" />
      </div>
    ),
  },
);

type Range = "7" | "30" | "90";

const RANGE_TABS: { id: Range; label: string }[] = [
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "90", label: "90 days" },
];

const REVENUE_SERIES = [
  { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
  { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
];

const REVENUE_LEGEND = [
  { label: "Attributed revenue", color: "var(--chart-1)" },
  { label: "Ad spend", color: "var(--chart-4)" },
];

const KPI_MAP = Object.fromEntries(kpis.map((item) => [item.key, item]));
const LAST_14 = dailySeries.slice(-14);
const SPARK_REVENUE = LAST_14.map((point) => point.revenue);
const SPARK_LEADS = LAST_14.map((point) => point.leads);
const SPARK_QUALIFIED = LAST_14.map((point) => point.qualified);
const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });

export default function CommandCenterPage() {
  const approvals = useAppSelector((s) => s.approvals);
  const agents = useAppSelector((s) => s.agents);
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  const { decideApproval, setEmergencyStop } = useAppActions();
  const { push } = useToast();
  const [range, setRange] = useState<Range>("30");
  const [stopOpen, setStopOpen] = useState(false);
  const [showBelowFold, setShowBelowFold] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => startTransition(() => setShowBelowFold(true)));
    return () => cancelAnimationFrame(raf);
  }, []);

  const pendingApprovals = useMemo(
    () => approvals.filter((item) => item.status === "pending"),
    [approvals],
  );
  const { workingCount, attentionCount } = useMemo(() => {
    let working = 0;
    let attention = 0;
    for (const agent of agents) {
      if (agent.status === "working") working++;
      else if (agent.status === "error") attention++;
    }
    return { workingCount: working, attentionCount: attention };
  }, [agents]);

  const series = useMemo(() => {
    const size = range === "7" ? 7 : 30;
    return dailySeries.slice(-size);
  }, [range]);

  const summary = useMemo(() => {
    let revenue = 0;
    let spend = 0;
    let leads = 0;
    let qualified = 0;
    let bestDay = series[0];
    for (const point of series) {
      revenue += point.revenue;
      spend += point.spend;
      leads += point.leads;
      qualified += point.qualified;
      if (point.revenue > bestDay.revenue) bestDay = point;
    }
    const days = Math.max(1, series.length);
    const roas = spend ? revenue / spend : 0;
    const qualRate = leads ? Math.round((qualified / leads) * 100) : 0;
    return {
      roas,
      revenueFacts: [
        { label: "Ad spend", value: formatBdt(spend, { compact: true }) },
        { label: "Return on ad spend", value: `${roas.toFixed(1)}×` },
        { label: "Average per day", value: formatBdt(revenue / days, { compact: true }) },
        { label: "Best day", value: formatBdt(bestDay.revenue, { compact: true }) },
      ],
      leadsFacts: [
        { label: "Per day", value: String(Math.round(leads / days)) },
        { label: "Appointments", value: formatNumber(KPI_MAP.appointments.value, "en") },
      ],
      qualifiedFacts: [
        { label: "Per day", value: String(Math.round(qualified / days)) },
        { label: "Qualification rate", value: `${qualRate}%` },
      ],
    };
  }, [series]);

  const responseFacts = useMemo(
    () => [
      { label: "Conversations", value: formatNumber(KPI_MAP.conversations.value, "en") },
      { label: "Calls handled", value: formatNumber(KPI_MAP.calls.value, "en") },
    ],
    [],
  );

  const handleApprove = useCallback(
    (id: string, title: string) => {
      decideApproval(id, "approved");
      push({
        title: "Approved and recorded",
        description: `${title} — decision written to the audit log.`,
        variant: "success",
      });
    },
    [decideApproval, push],
  );

  const handleStop = useCallback(() => {
    setEmergencyStop(!emergencyStopped);
    push({
      title: emergencyStopped ? "All agents resumed" : "Emergency stop engaged",
      description: emergencyStopped
        ? "Enabled agents returned to their schedules."
        : "Publishing, calling and outbound messaging are halted.",
      variant: emergencyStopped ? "success" : "warning",
    });
  }, [emergencyStopped, setEmergencyStop, push]);

  const closeStop = useCallback(() => setStopOpen(false), []);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <span className="size-1.5 rounded-full bg-warning live-dot" />
            Tuesday 10 November 2026
          </>
        }
        title="Overnight summary"
        description={`${pendingApprovals.length} decisions need you · ${workingCount} agents working`}
        actions={
          <>
            <Tabs value={range} onValueChange={setRange} size="sm" tabs={RANGE_TABS} />
            <Button
              size="sm"
              variant="secondary"
              icon={<CheckCheck className="size-3.5" />}
              onClick={() => {
                downloadCsv("rongdhonu-command-center-kpis", kpis.map((item) => ({
                  metric: item.key,
                  value: item.value,
                  delta_pct: item.delta,
                  source: item.source,
                })));
                push({ title: "Export ready", description: "12 KPI rows downloaded as CSV.", variant: "success" });
              }}
            >
              Export
            </Button>
            <Button
              size="sm"
              variant={emergencyStopped ? "success" : "danger"}
              icon={<TriangleExclamationPoint className="size-3.5" />}
              onClick={() => setStopOpen(true)}
            >
              {emergencyStopped ? "Resume agents" : "Emergency stop"}
            </Button>
          </>
        }
      />

{/* -------------------------------------------------------------- kpis */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard featured className="sm:col-span-2 xl:row-span-2" item={KPI_MAP.revenue} facts={summary.revenueFacts} href="/analytics/revenue" icon={<Wallet className="size-3.5" />} spark={SPARK_REVENUE} sparkColor="var(--chart-3)" />
        <KpiCard compact item={KPI_MAP.leads} facts={summary.leadsFacts} href="/sales/leads" icon={<Users className="size-3.5" />} spark={SPARK_LEADS} />
        <KpiCard compact item={KPI_MAP.qualified} facts={summary.qualifiedFacts} href="/sales/qualification" icon={<Target className="size-3.5" />} spark={SPARK_QUALIFIED} sparkColor="var(--chart-2)" />
        <KpiCard compact className="sm:col-span-2" item={KPI_MAP.response} facts={responseFacts} href="/inbox" icon={<Clock className="size-3.5" />} />
      </div>

      {/* ------------------------------------------------------ revenue, full width */}
      <div className="mt-4">
        <Card className="card-contain">
          <CardHeader
            title="Revenue against advertising spend"
            subtitle={`Last ${range} days · ROAS ${summary.roas.toFixed(1)}×`}
            actions={
              <div className="flex items-center gap-1.5">
                <SourceTag source="estimated" />
                <Link href="/analytics/revenue">
                  <Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>
                    Revenue
                  </Button>
                </Link>
              </div>
            }
          />
          <CardBody className="pb-3">
            <AreaTrend
              data={series}
              xKey="label"
              height={300}
              series={REVENUE_SERIES}
              fmt={FMT_COMPACT_BDT}
            />
            <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-border/70 pt-2.5">
              <ChartLegend className="flex flex-1 flex-row gap-4" items={REVENUE_LEGEND} />
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ------------------------------------------------- decisions, feed, orchestrator */}
      {showBelowFold ? (
        <CommandCenterBelowFold
          pendingApprovals={pendingApprovals}
          workingCount={workingCount}
          attentionCount={attentionCount}
          onApprove={handleApprove}
        />
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="h-[340px] rounded-xl border border-border bg-card" />
          <div className="h-[340px] rounded-xl border border-border bg-card" />
          <div className="h-[340px] rounded-xl border border-border bg-card" />
        </div>
      )}

      <ConfirmDialog
        open={stopOpen}
        onClose={closeStop}
        onConfirm={handleStop}
        title={emergencyStopped ? "Resume every agent?" : "Engage emergency stop?"}
        description={
          emergencyStopped
            ? "Agents will return to their schedules. Nothing queued will publish until you also approve it."
            : "All publishing, outbound messaging and calling stops immediately. Existing conversations stay readable and humans keep full access."
        }
        confirmLabel={emergencyStopped ? "Resume agents" : "Stop all agents"}
        destructive={!emergencyStopped}
      />
    </>
  );
}
