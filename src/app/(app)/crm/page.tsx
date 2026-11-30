"use client";

import { startTransition, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Contact,
  HeartHandshake,
  Layers,
  Repeat,
  Search,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, HorizontalBars } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { customersSeed, conversationsSeed } from "@/lib/data/crm";
import { formatBdt, formatDate, formatNumber, relativeTime } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { Customer } from "@/lib/types";

export const segmentMeta: Record<Customer["segment"], { label: string; tone: "success" | "primary" | "warning" | "danger" | "neutral"; blurb: string }> = {
  high_value: { label: "High value", tone: "success", blurb: "Lifetime value above ৳25 lakh" },
  repeat: { label: "Repeat", tone: "primary", blurb: "Two or more paid projects" },
  new: { label: "New", tone: "neutral", blurb: "Joined in the last 90 days" },
  at_risk: { label: "At risk", tone: "warning", blurb: "Negative sentiment or an open complaint" },
  dormant: { label: "Dormant", tone: "danger", blurb: "No contact for 9 months" },
};

const retention = (() => {
  const rnd = seeded(211);
  return Array.from({ length: 8 }, (_, index) => ({
    month: `M${index + 1}`,
    cohort: Math.round(88 - index * 4 - rnd() * 3),
    repeat: Math.round(22 + index * 2.4 + rnd() * 3),
    value: Math.round(1_200_000 + index * 180_000 + rnd() * 120_000),
  }));
})();

const CRM_RANGE_TABS = [
  { id: "90" as const, label: "90 days" },
  { id: "365" as const, label: "12 months" },
];
const RETENTION_SERIES = [
  { key: "cohort", label: "Still active", color: "var(--chart-1)" },
  { key: "repeat", label: "Repeat projects", color: "var(--chart-2)" },
];
const TOTAL_VALUE = customersSeed.reduce((sum, customer) => sum + customer.lifetimeValueBdt, 0);
const REPEAT_RATE = (customersSeed.filter((customer) => customer.orders >= 2).length / customersSeed.length) * 100;
const AVG_VALUE = TOTAL_VALUE / customersSeed.length;
const TOP_CRM_CUSTOMERS = [...customersSeed].sort((a, b) => b.lifetimeValueBdt - a.lifetimeValueBdt).slice(0, 8);
const SEGMENTS_DATA = (() => {
  const map = new Map<Customer["segment"], { count: number; value: number }>();
  customersSeed.forEach((customer) => {
    const entry = map.get(customer.segment) ?? { count: 0, value: 0 };
    entry.count += 1;
    entry.value += customer.lifetimeValueBdt;
    map.set(customer.segment, entry);
  });
  return [...map.entries()].map(([segment, data], index) => ({
    name: segmentMeta[segment].label,
    value: data.value,
    count: data.count,
    color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"][index % 5],
  }));
})();
const SEGMENTS_LEGEND = SEGMENTS_DATA.map((segment) => ({
  label: `${segment.name} (${segment.count})`,
  value: formatBdt(segment.value, { compact: true }),
  color: segment.color,
}));
const FMT_PCT = (value: number) => `${value}%`;
const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });

const CRM_COLUMNS: Column<Customer>[] = [
  {
    id: "name",
    header: "Customer",
    cell: (row) => (
      <div className="flex items-center gap-2">
        <Avatar name={row.name} size={28} tone={row.segment === "high_value" ? "success" : "primary"} />
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.location}</p>
        </div>
      </div>
    ),
    accessor: (row) => row.name,
  },
  {
    id: "segment",
    header: "Segment",
    width: "120px",
    cell: (row) => <Badge tone={segmentMeta[row.segment].tone}>{segmentMeta[row.segment].label}</Badge>,
    accessor: (row) => row.segment,
  },
  {
    id: "orders",
    header: "Projects",
    align: "right",
    width: "85px",
    cell: (row) => <span className="tabular text-[11.5px]">{row.orders}</span>,
    accessor: (row) => row.orders,
  },
  {
    id: "value",
    header: "Lifetime value",
    align: "right",
    width: "120px",
    cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.lifetimeValueBdt, { compact: true })}</span>,
    accessor: (row) => row.lifetimeValueBdt,
  },
  {
    id: "sentiment",
    header: "Sentiment",
    align: "right",
    width: "105px",
    cell: (row) => (
      <Badge tone={row.sentiment === "positive" ? "success" : row.sentiment === "negative" ? "danger" : "neutral"}>{row.sentiment}</Badge>
    ),
    accessor: (row) => row.sentiment,
  },
  {
    id: "since",
    header: "Customer since",
    align: "right",
    width: "120px",
    cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.since, { short: true })}</span>,
    accessor: (row) => row.since,
  },
];

export default function CrmPage() {
  const router = useRouter();
  const [range, setRange] = useState<"90" | "365">("90");

  const totalValue = TOTAL_VALUE;
  const repeatRate = REPEAT_RATE;
  const avgValue = AVG_VALUE;
  const openCustomer = useCallback(
    (row: Customer) => startTransition(() => router.push(`/crm/profiles/${row.id}`)),
    [router],
  );

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Contact className="size-3" /> Department / crm
          </>
        }
        title="Customer relationships"
        description="One record per person, joined across channels, calls and projects. The CRM is the memory the agents read from before they reply."
        meta={
          <>
            <Badge tone="primary">{customersSeed.length} customers</Badge>
            <Badge tone="success">{customersSeed.filter((customer) => customer.segment === "high_value").length} high value</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs value={range} onValueChange={setRange} size="sm" tabs={CRM_RANGE_TABS} />
            <Link href="/crm/contacts">
              <Button size="sm" variant="primary" icon={<Users className="size-3.5" />}>All contacts</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Customers", value: String(customersSeed.length), delta: 6.4, hint: "Consent-safe records", icon: <Users className="size-3.5" /> },
          { label: "Combined value", value: formatBdt(totalValue, { compact: true }), delta: 12.1, hint: "Signed projects to date", icon: <TrendingUp className="size-3.5" /> },
          { label: "Average value", value: formatBdt(avgValue, { compact: true }), delta: 4.8, hint: "Across all customers", icon: <UserRound className="size-3.5" /> },
          { label: "Repeat rate", value: `${repeatRate.toFixed(0)}%`, delta: 2.6, hint: "Two or more projects", icon: <Repeat className="size-3.5" /> },
          { label: "Open conversations", value: String(conversationsSeed.filter((thread) => thread.status !== "closed").length), delta: 9.3, hint: "Across every channel", icon: <HeartHandshake className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="text-muted-2">{item.icon}</span>
                {item.label}
              </span>
              <Delta value={item.delta} />
            </div>
            <p className="mt-2 text-[21px] font-medium tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Cohort retention and repeat value" subtitle="Share of customers who came back, by joining month." icon={<Repeat className="size-4" />} actions={<SourceTag source="demo" />} />
          <CardBody>
            <AreaTrend
              data={retention}
              xKey="month"
              height={250}
              series={RETENTION_SERIES}
              fmt={FMT_PCT}
            />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] text-muted-2">Best cohort</p>
                <p className="font-medium">M1 · 88% active</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Referral share</p>
                <p className="font-medium">18% of wins</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Avg. repeat gap</p>
                <p className="font-medium">14 months</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="card-contain">
          <CardHeader title="Value by segment" subtitle="Where lifetime value sits." icon={<Layers className="size-4" />} />
          <CardBody>
            <DonutSplit data={SEGMENTS_DATA} height={190} centerLabel="customers" centerValue={String(customersSeed.length)} fmt={FMT_COMPACT_BDT} />
            <ChartLegend className="mt-2" items={SEGMENTS_LEGEND} />
          </CardBody>
        </Card>
      </div>

      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="card-contain">
          <CardHeader
            title="Highest lifetime value"
            subtitle="Click a customer to open the full profile."
            icon={<Sparkles className="size-4" />}
            actions={
              <Link href="/crm/profiles" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                All profiles <ArrowRight className="size-3" />
              </Link>
            }
          />
          <DataTable
            data={TOP_CRM_CUSTOMERS}
            columns={CRM_COLUMNS}
            pageSize={8}
            dense
            onRowClick={openCustomer}
          />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Segments" subtitle="Rules the agents apply automatically." icon={<Layers className="size-4" />} />
            <CardBody className="space-y-2.5">
              {(Object.keys(segmentMeta) as Customer["segment"][]).map((key) => {
                const count = customersSeed.filter((customer) => customer.segment === key).length;
                return (
                  <div key={key}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5">
                        <Badge tone={segmentMeta[key].tone}>{segmentMeta[key].label}</Badge>
                      </span>
                      <span className="tabular text-muted">{count}</span>
                    </div>
                    <Progress value={(count / customersSeed.length) * 100} height={4} tone={segmentMeta[key].tone === "danger" ? "danger" : segmentMeta[key].tone === "warning" ? "warning" : "primary"} />
                    <p className="mt-0.5 text-[9.5px] text-muted-2">{segmentMeta[key].blurb}</p>
                  </div>
                );
              })}
              <Link href="/crm/segments" className="inline-flex items-center gap-1 pt-1 text-[11px] font-medium text-primary hover:underline">
                Edit segment rules <ArrowRight className="size-3" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Service health" subtitle="Open complaints and at-risk accounts." icon={<HeartHandshake className="size-4" />} />
            <CardBody className="space-y-2 text-[11px]">
              {[
                ["Open complaints", "2", "text-danger"],
                ["At-risk accounts", String(customersSeed.filter((customer) => customer.segment === "at_risk").length), "text-warning"],
                ["Dormant accounts", String(customersSeed.filter((customer) => customer.segment === "dormant").length), "text-muted"],
                ["Win-back candidates", "4", "text-primary"],
              ].map(([label, value, tone]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-muted">{label}</span>
                  <span className={`tabular ${tone}`}>{value}</span>
                </div>
              ))}
              <div className="border-t border-border pt-2 text-[10px] text-muted-2">
                Last interaction recorded {relativeTime(conversationsSeed[0]?.lastMessageAt ?? new Date().toISOString())}.
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Customer records, lifetime value and cohorts are seeded demo fixtures. Open a profile to see how conversations, calls and
        projects would join up in production.
      </ProvenanceNote>
    </>
  );
}
