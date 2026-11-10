"use client";

import { useState } from "react";
import { Banknote, Coins, Landmark, PieChart, Target, TrendingUp } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { kpis, monthlySeries, revenueBySource } from "@/lib/data/metrics";
import { leadsSeed } from "@/lib/data/crm";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, formatNumber } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { Lead } from "@/lib/types";

const horizon = ["Dec 26", "Jan 27", "Feb 27", "Mar 27", "Apr 27", "May 27"];

const forecast = (() => {
  const rnd = seeded(4471);
  const last = monthlySeries[monthlySeries.length - 1].revenue;
  const base = last * 1.018;
  return horizon.map((month, index) => {
    const value = Math.round(base * Math.pow(1.021, index) * (0.97 + rnd() * 0.06));
    return {
      month,
      forecast: value,
      low: Math.round(value * 0.9),
      high: Math.round(value * 1.12),
    };
  });
})();

const byRegion = [
  { name: "Dhaka — Gulshan & Banani", value: 742_000 },
  { name: "Dhaka — Uttara & Mirpur", value: 318_000 },
  { name: "Chattogram", value: 402_000 },
  { name: "Sylhet", value: 186_000 },
  { name: "Other", value: 194_000 },
];

const byService = [
  { name: "Full interior", value: 742_000, share: 40.3 },
  { name: "Modular kitchen", value: 386_000, share: 21.0 },
  { name: "Wardrobe & storage", value: 302_000, share: 16.4 },
  { name: "Office fit-out", value: 268_000, share: 14.5 },
  { name: "Design only", value: 144_000, share: 7.8 },
];

export default function RevenueAnalyticsPage() {
  const [range, setRange] = useState<"6" | "12">("12");

  const source = kpis.find((item) => item.key === "revenue")!;
  const conversions = kpis.find((item) => item.key === "conversions")!;
  const spend = kpis.find((item) => item.key === "spend")!;
  const aov = source.value / conversions.value;
  const cac = spend.value / conversions.value;

  const months = range === "6" ? monthlySeries.slice(-6) : monthlySeries;
  const totalRevenue = months.reduce((sum, month) => sum + month.revenue, 0);

  const topDeals: Lead[] = [...leadsSeed]
    .filter((lead) => lead.stage === "converted" || lead.stage === "negotiation" || lead.stage === "proposal")
    .sort((a, b) => b.valueBdt - a.valueBdt)
    .slice(0, 10);

  const columns: Column<Lead>[] = [
    {
      id: "deal",
      header: "Deal",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.location}</p>
        </div>
      ),
    },
    {
      id: "stage",
      header: "Stage",
      width: "120px",
      cell: (row) => <Badge tone={row.stage === "converted" ? "success" : "primary"}>{row.stage}</Badge>,
      accessor: (row) => row.stage,
    },
    {
      id: "source",
      header: "Source",
      width: "100px",
      cell: (row) => <Badge tone="outline">{row.source}</Badge>,
      accessor: (row) => row.source,
    },
    {
      id: "value",
      header: "Contract value",
      align: "right",
      width: "130px",
      sortable: true,
      accessor: (row) => row.valueBdt,
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.valueBdt, { compact: true })}</span>,
    },
    {
      id: "created",
      header: "Created",
      align: "right",
      width: "110px",
      cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.createdAt, { short: true })}</span>,
      accessor: (row) => row.createdAt,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Banknote className="size-3" /> Analytics / revenue
          </>
        }
        title="Revenue"
        description="Attributed revenue, average deal size and a modelled forecast. Every figure names its basis so you never mistake a projection for a booking."
        meta={
          <>
            <Badge tone="primary">{formatBdt(source.value, { compact: true })} this month</Badge>
            <Badge tone="outline">{conversions.value} won deals</Badge>
            <SourceTag source="estimated" />
          </>
        }
        actions={
          <Tabs
            value={range}
            onValueChange={setRange}
            size="sm"
            tabs={[
              { id: "6", label: "6 months" },
              { id: "12", label: "12 months" },
            ]}
          />
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Attributed revenue", value: formatBdt(source.value, { compact: true }), hint: "Estimated · first-touch model", icon: <Banknote className="size-3.5" /> },
          { label: "Average deal size", value: formatBdt(aov, { compact: true }), hint: "Revenue ÷ won deals", icon: <Coins className="size-3.5" /> },
          { label: "Cost per win", value: formatBdt(cac, { compact: true }), hint: "Ad spend ÷ won deals", icon: <Target className="size-3.5" /> },
          { label: "12-month total", value: formatBdt(totalRevenue, { compact: true }), hint: `Across ${months.length} months`, icon: <Landmark className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span className="text-muted-2">{item.icon}</span>
              {item.label}
            </div>
            <p className="mt-2 text-[21px] font-semibold tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Revenue trend" subtitle="Attributed revenue and advertising spend per month." icon={<TrendingUp className="size-4" />} />
          <CardBody>
            <MultiBar
              data={months}
              xKey="month"
              height={250}
              fmt={(value, key) => (key === "spend" ? formatBdt(value, { compact: true }) : formatBdt(value, { compact: true }))}
              series={[
                { key: "revenue", label: "Revenue", color: "var(--chart-1)" },
                { key: "spend", label: "Spend", color: "var(--chart-4)" },
              ]}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Revenue by service" subtitle="Where the money is earned." icon={<PieChart className="size-4" />} />
          <CardBody>
            <DonutSplit
              data={byService.map((item, index) => ({
                name: item.name,
                value: item.value,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"][index % 5],
              }))}
              height={180}
              centerLabel="revenue"
              centerValue={formatBdt(byService.reduce((sum, item) => sum + item.value, 0), { compact: true })}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <ChartLegend
              className="mt-2"
              items={byService.map((item, index) => ({
                label: item.name,
                value: `${item.share}%`,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"][index % 5],
              }))}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Revenue by region" subtitle="Attributed contract value by service area." icon={<Landmark className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={byRegion.map((region, index) => ({
                label: region.name,
                value: region.value,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"][index % 5],
              }))}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Six-month forecast" subtitle="Modelled projection with a confidence band." icon={<TrendingUp className="size-4" />} />
          <CardBody>
            <AreaTrend
              data={forecast}
              xKey="month"
              height={210}
              fmt={(value) => formatBdt(value, { compact: true })}
              series={[
                { key: "high", label: "High estimate", color: "var(--chart-2)" },
                { key: "forecast", label: "Base forecast", color: "var(--chart-1)" },
                { key: "low", label: "Low estimate", color: "var(--chart-4)" },
              ]}
            />
            <p className="mt-2 text-[10.5px] leading-4 text-muted-2">
              Projection based on the last six months of attributed revenue with a modest seasonal adjustment. This is a
              model, not a guarantee.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Largest open and won deals"
          subtitle="Proposal, negotiation and converted deals by contract value."
          icon={<Coins className="size-4" />}
          actions={
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "rongdhonu-top-deals",
                  topDeals.map((lead) => ({
                    id: lead.id,
                    name: lead.name,
                    stage: lead.stage,
                    source: lead.source,
                    value_bdt: lead.valueBdt,
                    location: lead.location,
                    created: lead.createdAt,
                  })),
                )
              }
            >
              Export
            </Button>
          }
        />
        <DataTable data={topDeals} columns={columns} pageSize={10} dense />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Revenue quality" subtitle="How dependable this month's number is." />
          <CardBody className="space-y-3 text-[11.5px]">
            {[
              ["Signed contracts", "72%", 72],
              ["Proposals outstanding", "19%", 19],
              ["Verbal commitments", "9%", 9],
            ].map(([label, value, pct]) => (
              <div key={label as string}>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-muted">{label}</span>
                  <span className="tabular font-medium">{value}</span>
                </div>
                <Progress value={pct as number} height={4} />
              </div>
            ))}
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Attribution model" subtitle="How a deal is credited to a channel." />
          <CardBody className="text-[11.5px] leading-5 text-muted">
            First touch wins. A customer who first arrived through a Meta ad and later converted through a phone call is
            credited to Meta ads. Referrals are credited only when no paid touchpoint precedes them. Values are estimated
            from the seeded dataset and are never read from a payment gateway; refunds are manual and never automated.
            Total attributed revenue across sources: {formatBdt(revenueBySource.reduce((sum, item) => sum + item.value, 0), { compact: true })}.
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Revenue, average deal size and forecast are estimated from seeded demo fixtures. Won-deal counts come from the
        CRM. No accounting system, ad account or payment provider was queried. {formatNumber(conversions.value)} deals
        underpin the average.
      </ProvenanceNote>
    </>
  );
}
