"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  ChartNoAxesCombined,
  CircleCheck,
  Megaphone,
  Target,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, SectionTitle, Delta } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Select } from "@/components/ui/form";
import { useToast } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { AreaTrend, ChartLegend, DonutSplit, FunnelSteps, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { kpis, monthlySeries, funnel, revenueBySource, departmentLoad, dailySeries } from "@/lib/data/metrics";
import { customersSeed } from "@/lib/data/crm";
import { formatBdt, formatNumber, formatPercent } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { KpiCard } from "@/components/domain/kpi-card";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";

const goals = [
  { label: "Monthly revenue", current: 1_842_000, target: 2_000_000, format: "bdt" as const, href: "/analytics/revenue" },
  { label: "Qualified leads", current: 142, target: 160, format: "number" as const, href: "/sales/qualification" },
  { label: "Consultations booked", current: 61, target: 70, format: "number" as const, href: "/sales/appointments" },
  { label: "Content published", current: 34, target: 40, format: "number" as const, href: "/marketing/queue" },
];

export default function BusinessOverviewPage() {
  const { locale, t } = useI18n();
  const { push } = useToast();
  const [period, setPeriod] = useState("nov");

  const totals = useMemo(() => {
    const revenue = monthlySeries.at(-1)?.revenue ?? 0;
    const spend = monthlySeries.at(-1)?.spend ?? 0;
    const runway = revenue - spend;
    return { revenue, spend, runway, margin: revenue ? (runway / revenue) * 100 : 0 };
  }, []);

  const kpiMap = Object.fromEntries(kpis.map((item) => [item.key, item]));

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
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Attributed revenue</p>
            <SourceTag source="estimated" />
          </div>
          <p className="mt-2 text-[26px] font-semibold tabular tracking-[-0.02em]">{formatBdt(totals.revenue, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={14.8} /> vs October
          </div>
          <Progress className="mt-3" value={(totals.revenue / 2_000_000) * 100} height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">92% of the ৳20.00L monthly target</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Advertising spend</p>
            <SourceTag source="measured" />
          </div>
          <p className="mt-2 text-[26px] font-semibold tabular tracking-[-0.02em]">{formatBdt(totals.spend, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={11.2} invert /> against budget
          </div>
          <Progress className="mt-3" value={(totals.spend / 400_000) * 100} tone="warning" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">81.6% of the ৳4.00L monthly cap</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Contribution after ads</p>
            <SourceTag source="estimated" />
          </div>
          <p className="mt-2 text-[26px] font-semibold tabular tracking-[-0.02em]">{formatBdt(totals.runway, { compact: true })}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Badge tone="success">{totals.margin.toFixed(1)}% margin</Badge>
            <span>before delivery cost</span>
          </div>
          <Progress className="mt-3" value={totals.margin} tone="success" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">Revenue minus media spend only — not net profit</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted">Cost per qualified lead</p>
            <SourceTag source="measured" />
          </div>
          <p className="mt-2 text-[26px] font-semibold tabular tracking-[-0.02em]">{formatBdt(Math.round(totals.spend / 142))}</p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-2">
            <Delta value={-6.3} invert /> cheaper than October
          </div>
          <Progress className="mt-3" value={68} tone="primary" height={4} />
          <p className="mt-1.5 text-[10px] text-muted-2">Target ceiling: ৳2,800 per qualified lead</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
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
              series={[
                { key: "revenue", label: "Revenue", color: "var(--chart-1)" },
                { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
              ]}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <ChartLegend
              className="mt-2 flex flex-row gap-5 border-t border-border/70 pt-2.5"
              items={[
                { label: "Attributed revenue", color: "var(--chart-1)" },
                { label: "Ad spend", color: "var(--chart-4)" },
              ]}
            />
          </CardBody>
        </Card>

        <Card>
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
              <p className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-muted-2">Pace</p>
              <p className="mt-1 text-[11.5px] leading-5 text-foreground">
                At the current run rate the month closes at{" "}
                <span className="font-semibold tabular">{formatBdt(1_842_000 * 1.31, { compact: true })}</span>{" "}
                revenue, roughly 112% of target. Two proposals worth ৳19.5L are still undecided.
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Demand funnel" subtitle="Impressions to signed contracts · 30-day window" actions={<SourceTag source="measured" />} />
          <CardBody>
            <FunnelSteps steps={funnel} fmt={(value) => (value >= 100_000 ? `${(value / 1_000_000).toFixed(2)}M` : formatNumber(value, locale))} />
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-muted-2">Lead → qualified</p>
                <p className="mt-1 text-[15px] font-semibold tabular">53.0%</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-muted-2">Qualified → consult</p>
                <p className="mt-1 text-[15px] font-semibold tabular">43.0%</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.06em] text-muted-2">Consult → won</p>
                <p className="mt-1 text-[15px] font-semibold tabular">37.7%</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Revenue by source" subtitle="Attribution: first touch, 30 days" />
          <CardBody>
            <DonutSplit
              data={revenueBySource.map((item) => ({ name: item.name, value: item.value }))}
              centerValue={formatBdt(totals.revenue, { compact: true })}
              centerLabel="revenue"
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <HorizontalBars
              className="mt-3"
              rows={revenueBySource.map((item) => ({ label: item.name, value: item.share, hint: formatBdt(item.value, { compact: true }) }))}
              fmt={(value) => `${value}%`}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Highest-value customers"
            subtitle="Lifetime value across delivered projects"
            actions={<Link href="/crm/contacts"><Button size="xs" variant="ghost">All contacts</Button></Link>}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-border bg-surface-2/40 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                  <th className="px-4 py-2 font-medium">Customer</th>
                  <th className="px-4 py-2 font-medium">Segment</th>
                  <th className="px-4 py-2 text-right font-medium">Orders</th>
                  <th className="px-4 py-2 text-right font-medium">Lifetime value</th>
                  <th className="px-4 py-2 font-medium">Sentiment</th>
                </tr>
              </thead>
              <tbody>
                {[...customersSeed].sort((a, b) => b.lifetimeValueBdt - a.lifetimeValueBdt).slice(0, 6).map((customer) => (
                  <tr key={customer.id} className="border-b border-border/70 last:border-0 hover:bg-surface-2/50">
                    <td className="px-4 py-2.5">
                      <Link href={`/crm/profiles/${customer.id}`} className="text-[12px] font-medium text-foreground hover:text-primary">
                        {customer.name}
                      </Link>
                      <p className="text-[10px] text-muted-2">{customer.location}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge tone={customer.segment === "high_value" ? "primary" : "neutral"}>{customer.segment.replace("_", " ")}</Badge></td>
                    <td className="px-4 py-2.5 text-right text-[11.5px] tabular">{customer.orders}</td>
                    <td className="px-4 py-2.5 text-right text-[11.5px] font-medium tabular">{formatBdt(customer.lifetimeValueBdt, { compact: true })}</td>
                    <td className="px-4 py-2.5"><Badge tone={customer.sentiment === "positive" ? "success" : customer.sentiment === "negative" ? "danger" : "neutral"}>{customer.sentiment}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Where AI hours were spent" subtitle="This month · 228.1 agent-hours" />
          <CardBody>
            <MultiBar
              data={departmentLoad}
              xKey="dept"
              height={200}
              horizontal
              series={[{ key: "hours", label: "Agent hours", color: "var(--chart-2)" }]}
              fmt={(value) => `${value.toFixed(1)}h`}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Watchlist" subtitle="What could move the month either way" actions={<SourceTag source="estimated" />} />
          <div className="divide-y divide-border">
            {[
              { title: "Two proposals worth ৳19.5L are undecided", body: "Rafiqul Islam (office fit-out) and Farzana Hossain (penthouse) are in negotiation. Quotes expire on 18 November.", href: "/sales/pipeline", tone: "warning" as const, icon: <Wallet className="size-3.5" /> },
              { title: "Meta Marketing API token expired", body: "Campaign insights are six hours stale and the budget guardian failed twice. Reconnect to restore 6-hourly checks.", href: "/integrations", tone: "danger" as const, icon: <Megaphone className="size-3.5" /> },
              { title: "Chattogram consultation capacity", body: "Demand is up 38% but only one design team covers Agrabad. Two leads are waiting beyond the 24-hour SLA.", href: "/sales/appointments", tone: "warning" as const, icon: <CalendarCheck className="size-3.5" /> },
              { title: "Delivery satisfaction recovered", body: "Negative sentiment fell from 9 to 3 comments after the service-recovery script was applied on 6 November.", href: "/marketing/community", tone: "success" as const, icon: <CircleCheck className="size-3.5" /> },
            ].map((item) => (
              <Link key={item.title} href={item.href} className="flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-surface-2/60">
                <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border ${item.tone === "danger" ? "border-danger/25 bg-danger-soft text-danger" : item.tone === "warning" ? "border-warning/25 bg-warning-soft text-warning" : "border-success/25 bg-success-soft text-success"}`}>
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium text-foreground">{item.title}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-4 text-muted">{item.body}</span>
                </span>
                <ArrowRight className="mt-1 size-3.5 shrink-0 text-muted-2" />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="This month in numbers" subtitle="Key operating metrics" />
          <CardBody className="grid grid-cols-2 gap-4">
            {[kpiMap.leads, kpiMap.qualified, kpiMap.conversations, kpiMap.calls, kpiMap.appointments, kpiMap.published].map((item) => (
              <div key={item.key}>
                <p className="text-[10px] uppercase tracking-[0.06em] text-muted-2">{t(`kpi.${item.key}`)}</p>
                <p className="mt-0.5 text-[17px] font-semibold tabular">{item.format === "percent" ? formatPercent(item.value) : formatNumber(item.value, locale)}</p>
                <Delta value={item.delta} />
              </div>
            ))}
          </CardBody>
          <div className="border-t border-border px-4 py-2.5">
            <ProvenanceNote>
              Revenue is attributed, not audited. Contribution excludes delivery cost, salaries and
              platform fees, so it is not net profit.
            </ProvenanceNote>
          </div>
        </Card>
      </div>

      <SectionTitle
        title="Deeper analysis"
        subtitle="Every report opens with the same filters and states its data source"
        action={<Badge tone="outline">6 reports</Badge>}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { title: "Revenue intelligence", body: "Cohorts, attribution and forecast", href: "/analytics/revenue", icon: <Banknote className="size-3.5" /> },
          { title: "Marketing reports", body: "Channel efficiency and content return", href: "/analytics/marketing", icon: <Megaphone className="size-3.5" /> },
          { title: "Sales reports", body: "Pipeline velocity and win reasons", href: "/analytics/sales", icon: <TrendingUp className="size-3.5" /> },
          { title: "Customer segments", body: "Value bands and retention risk", href: "/crm/segments", icon: <Users className="size-3.5" /> },
          { title: "Competitors", body: "Share of voice and price signals", href: "/analytics/competitors", icon: <Target className="size-3.5" /> },
          { title: "Ask the consultant", body: "Plain-language answers with evidence", href: "/consultant", icon: <ChartNoAxesCombined className="size-3.5" /> },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="group rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-border-strong hover:bg-card-hover">
            <div className="flex items-center justify-between">
              <span className="flex size-7 items-center justify-center rounded-md bg-surface-2 text-muted">{item.icon}</span>
              <ArrowRight className="size-3.5 text-muted-2 transition-colors group-hover:text-primary" />
            </div>
            <p className="mt-2.5 text-[12px] font-medium">{item.title}</p>
            <p className="mt-0.5 text-[10.5px] text-muted-2">{item.body}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
