"use client";

import { memo, useMemo } from "react";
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
import { Card, CardBody, CardHeader, SectionTitle, Delta } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { DonutSplit, FunnelSteps, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { kpis, funnel, revenueBySource, departmentLoad } from "@/lib/data/metrics";
import { customersSeed } from "@/lib/data/crm";
import { formatBdt, formatNumber, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";

const KPI_MAP = Object.fromEntries(kpis.map((item) => [item.key, item]));
const SUMMARY_KPIS = [
  KPI_MAP.leads,
  KPI_MAP.qualified,
  KPI_MAP.conversations,
  KPI_MAP.calls,
  KPI_MAP.appointments,
  KPI_MAP.published,
];
const REVENUE_DONUT_DATA = revenueBySource.map((item) => ({ name: item.name, value: item.value }));
const REVENUE_BAR_ROWS = revenueBySource.map((item) => ({
  label: item.name,
  value: item.share,
  hint: formatBdt(item.value, { compact: true }),
}));
const TOP_CUSTOMERS = [...customersSeed]
  .sort((a, b) => b.lifetimeValueBdt - a.lifetimeValueBdt)
  .slice(0, 6);
const HOURS_SERIES = [{ key: "hours", label: "Agent hours", color: "var(--chart-2)" }];
const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });
const FMT_PCT = (value: number) => `${value}%`;
const FMT_HOURS = (value: number) => `${value.toFixed(1)}h`;

const WATCHLIST = [
  { title: "Two proposals worth ৳19.5L are undecided", body: "Rafiqul Islam (office fit-out) and Farzana Hossain (penthouse) are in negotiation. Quotes expire on 18 November.", href: "/sales/pipeline", tone: "warning" as const, Icon: Wallet },
  { title: "Meta Marketing API token expired", body: "Campaign insights are six hours stale and the budget guardian failed twice. Reconnect to restore 6-hourly checks.", href: "/integrations", tone: "danger" as const, Icon: Megaphone },
  { title: "Chattogram consultation capacity", body: "Demand is up 38% but only one design team covers Agrabad. Two leads are waiting beyond the 24-hour SLA.", href: "/sales/appointments", tone: "warning" as const, Icon: CalendarCheck },
  { title: "Delivery satisfaction recovered", body: "Negative sentiment fell from 9 to 3 comments after the service-recovery script was applied on 6 November.", href: "/marketing/community", tone: "success" as const, Icon: CircleCheck },
];

const REPORTS = [
  { title: "Revenue intelligence", body: "Cohorts, attribution and forecast", href: "/analytics/revenue", Icon: Banknote },
  { title: "Marketing reports", body: "Channel efficiency and content return", href: "/analytics/marketing", Icon: Megaphone },
  { title: "Sales reports", body: "Pipeline velocity and win reasons", href: "/analytics/sales", Icon: TrendingUp },
  { title: "Customer segments", body: "Value bands and retention risk", href: "/crm/segments", Icon: Users },
  { title: "Competitors", body: "Share of voice and price signals", href: "/analytics/competitors", Icon: Target },
  { title: "Ask the consultant", body: "Plain-language answers with evidence", href: "/consultant", Icon: ChartNoAxesCombined },
];

export const OverviewBelowFold = memo(function OverviewBelowFold({ totalRevenue }: { totalRevenue: number }) {
  const { locale, t } = useI18n();
  const fmtFunnel = useMemo(
    () => (value: number) => (value >= 100_000 ? `${(value / 1_000_000).toFixed(2)}M` : formatNumber(value, locale)),
    [locale],
  );

  return (
    <>
      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-5">
        <Card className="card-contain xl:col-span-3">
          <CardHeader title="Demand funnel" subtitle="Impressions to signed contracts · 30-day window" actions={<SourceTag source="measured" />} />
          <CardBody>
            <FunnelSteps steps={funnel} fmt={fmtFunnel} />
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-[10px] text-muted-2">Lead → qualified</p>
                <p className="mt-1 text-[15px] font-medium tabular">53.0%</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Qualified → consult</p>
                <p className="mt-1 text-[15px] font-medium tabular">43.0%</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Consult → won</p>
                <p className="mt-1 text-[15px] font-medium tabular">37.7%</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="card-contain xl:col-span-2">
          <CardHeader title="Revenue by source" subtitle="Attribution: first touch, 30 days" />
          <CardBody>
            <DonutSplit
              data={REVENUE_DONUT_DATA}
              centerValue={formatBdt(totalRevenue, { compact: true })}
              centerLabel="revenue"
              fmt={FMT_COMPACT_BDT}
            />
            <HorizontalBars className="mt-3" rows={REVENUE_BAR_ROWS} fmt={FMT_PCT} />
          </CardBody>
        </Card>
      </div>

      <div className="below-fold mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="card-contain lg:col-span-2">
          <CardHeader
            title="Highest-value customers"
            subtitle="Lifetime value across delivered projects"
            actions={<Link href="/crm/contacts"><Button size="xs" variant="ghost">All contacts</Button></Link>}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-border bg-surface-2/40 text-[10px] text-muted-2">
                  <th className="px-4 py-2 font-medium">Customer</th>
                  <th className="px-4 py-2 font-medium">Segment</th>
                  <th className="px-4 py-2 text-right font-medium">Orders</th>
                  <th className="px-4 py-2 text-right font-medium">Lifetime value</th>
                  <th className="px-4 py-2 font-medium">Sentiment</th>
                </tr>
              </thead>
              <tbody>
                {TOP_CUSTOMERS.map((customer) => (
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

        <Card className="card-contain">
          <CardHeader title="Where AI hours were spent" subtitle="This month · 228.1 agent-hours" />
          <CardBody>
            <MultiBar
              data={departmentLoad}
              xKey="dept"
              height={200}
              horizontal
              series={HOURS_SERIES}
              fmt={FMT_HOURS}
            />
          </CardBody>
        </Card>
      </div>

      <div className="below-fold mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="card-contain lg:col-span-2">
          <CardHeader title="Watchlist" subtitle="What could move the month either way" actions={<SourceTag source="estimated" />} />
          <div className="divide-y divide-border">
            {WATCHLIST.map(({ title, body, href, tone, Icon }) => (
              <Link key={title} href={href} className="flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-surface-2/60">
                <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border ${tone === "danger" ? "border-danger/25 bg-danger-soft text-danger" : tone === "warning" ? "border-warning/25 bg-warning-soft text-warning" : "border-success/25 bg-success-soft text-success"}`}>
                  <Icon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium text-foreground">{title}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-4 text-muted">{body}</span>
                </span>
                <ArrowRight className="mt-1 size-3.5 shrink-0 text-muted-2" />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="This month in numbers" subtitle="Key operating metrics" />
          <CardBody className="grid grid-cols-2 gap-4">
            {SUMMARY_KPIS.map((item) => (
              <div key={item.key}>
                <p className="text-[10px] text-muted-2">{t(`kpi.${item.key}`)}</p>
                <p className="mt-0.5 text-[17px] font-medium tabular">{item.format === "percent" ? formatPercent(item.value) : formatNumber(item.value, locale)}</p>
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

      <div className="below-fold mt-4">
        <SectionTitle
          title="Deeper analysis"
          subtitle="Every report opens with the same filters and states its data source"
          action={<Badge tone="outline">6 reports</Badge>}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {REPORTS.map(({ title, body, href, Icon }) => (
            <Link key={href} href={href} className="card-contain group rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-border-strong hover:bg-card-hover">
              <div className="flex items-center justify-between">
                <span className="flex size-7 items-center justify-center rounded-md bg-surface-2 text-muted">
                  <Icon className="size-3.5" />
                </span>
                <ArrowRight className="size-3.5 text-muted-2 transition-colors group-hover:text-primary" />
              </div>
              <p className="mt-2.5 text-[12px] font-medium">{title}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-2">{body}</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
});
