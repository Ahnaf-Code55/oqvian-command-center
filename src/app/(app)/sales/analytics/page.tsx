"use client";

import { useMemo } from "react";
import { ChartColumn, CircleDollarSign, Clock, Percent, Target, TrendingUp } from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader } from "@/components/ui/surface";
import { Badge, Progress } from "@/components/ui/primitives";
import { AreaTrend, DonutSplit, HorizontalBars, ChartLegend } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore } from "@/lib/store";
import { formatBdt, formatNumber } from "@/lib/format";
import { seeded } from "@/lib/utils";

const weekly = (() => {
  const rnd = seeded(1207);
  return Array.from({ length: 12 }, (_, index) => {
    const leads = Math.round(16 + rnd() * 14);
    const qualified = Math.round(leads * (0.45 + rnd() * 0.15));
    const won = Math.max(1, Math.round(qualified * (0.12 + rnd() * 0.1)));
    return { week: `W${index + 1}`, leads, qualified, won, revenue: won * (1_900_000 + Math.round(rnd() * 900_000)) };
  });
})();

const lossReasons = [
  { name: "Budget below scope", value: 34, color: "var(--chart-3)" },
  { name: "Timeline pushed", value: 28, color: "var(--chart-4)" },
  { name: "Chose a competitor", value: 21, color: "var(--chart-5)" },
  { name: "Outside service area", value: 11, color: "var(--chart-2)" },
  { name: "No response", value: 6, color: "var(--chart-1)" },
];

export default function SalesAnalyticsPage() {
  const { leads } = useAppStore();

  const won = leads.filter((lead) => lead.stage === "converted");
  const lost = leads.filter((lead) => lead.stage === "lost");
  const winRate = won.length + lost.length ? (won.length / (won.length + lost.length)) * 100 : 0;
  const wonValue = won.reduce((sum, lead) => sum + lead.valueBdt, 0);
  const avgDeal = won.length ? Math.round(wonValue / won.length) : 0;

  const sources = useMemo(() => {
    const map = new Map<string, { leads: number; won: number; value: number }>();
    leads.forEach((lead) => {
      const entry = map.get(lead.source) ?? { leads: 0, won: 0, value: 0 };
      entry.leads += 1;
      if (lead.stage === "converted") {
        entry.won += 1;
        entry.value += lead.valueBdt;
      }
      map.set(lead.source, entry);
    });
    return [...map.entries()]
      .map(([source, data]) => ({ source, ...data, rate: data.leads ? (data.won / data.leads) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);
  }, [leads]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <ChartColumn className="size-3" /> Sales / analytics
          </>
        }
        title="Sales analytics"
        description="What converts, what stalls, and what each channel actually costs. Attribution is modelled, so the revenue figures are labelled estimated rather than measured."
        meta={
          <>
            <Badge tone="primary">{leads.length} leads analysed</Badge>
            <Badge tone="warning">Revenue is modelled</Badge>
            <SourceTag source="estimated" />
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Win rate", value: `${winRate.toFixed(0)}%`, delta: 4.2, icon: <Percent className="size-3.5" />, hint: `${won.length} won of ${won.length + lost.length} decided` },
          { label: "Won revenue", value: formatBdt(wonValue, { compact: true }), delta: 15.6, icon: <CircleDollarSign className="size-3.5" />, hint: "Attributed, modelled" },
          { label: "Average deal", value: formatBdt(avgDeal, { compact: true }), delta: 6.8, icon: <Target className="size-3.5" />, hint: "Signed contract value" },
          { label: "Sales cycle", value: "22.4 days", delta: -8.1, icon: <Clock className="size-3.5" />, hint: "First touch to signature" },
          { label: "Cost per lead", value: formatBdt(1_218), delta: -3.4, icon: <TrendingUp className="size-3.5" />, hint: "Ad spend ÷ leads captured" },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="text-muted-2">{item.icon}</span>
                {item.label}
              </span>
              <Delta value={item.delta} />
            </div>
            <p className="mt-2 text-[20px] font-semibold tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Leads, qualified and won" subtitle="Last twelve weeks, all channels." icon={<TrendingUp className="size-4" />} actions={<SourceTag source="demo" />} />
          <CardBody>
            <AreaTrend
              data={weekly}
              xKey="week"
              height={260}
              series={[
                { key: "leads", label: "Leads", color: "var(--chart-1)" },
                { key: "qualified", label: "Qualified", color: "var(--chart-3)" },
                { key: "won", label: "Won", color: "var(--chart-2)" },
              ]}
              fmt={(value) => formatNumber(value)}
            />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Best week</p>
                <p className="font-medium">W10 · 6 won</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Lead → qualified</p>
                <p className="font-medium">53%</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Qualified → won</p>
                <p className="font-medium">16.2%</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Why deals are lost" subtitle="Recorded reason, last 90 days." icon={<Target className="size-4" />} />
          <CardBody>
            <DonutSplit data={lossReasons} height={200} centerLabel="lost" centerValue="100" fmt={(value) => `${value}%`} />
            <ChartLegend
              className="mt-2"
              items={lossReasons.map((item) => ({ label: item.name, value: `${item.value}%`, color: item.color }))}
            />
            <p className="mt-3 border-t border-border pt-2 text-[10.5px] leading-4 text-muted-2">
              Budget mismatch is the largest single loss reason. The qualification rubric already filters some of it, but 34%
              still reaches a proposal.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Source quality" subtitle="Conversion and revenue by first touch." icon={<ChartColumn className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={sources.map((row) => ({ label: row.source, value: row.value }))}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <div className="mt-3 space-y-1.5 border-t border-border pt-3">
              {sources.map((row) => (
                <div key={row.source} className="flex items-center justify-between text-[10.5px]">
                  <span className="text-muted">{row.source}</span>
                  <span className="tabular">{row.won}/{row.leads} · {row.rate.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Forecast" subtitle="Weighted by stage probability, next 60 days." icon={<CircleDollarSign className="size-4" />} />
          <CardBody className="space-y-3">
            {[
              { label: "Commit", value: 4_800_000, confidence: "High confidence", tone: "success" as const },
              { label: "Best case", value: 9_600_000, confidence: "If proposals close", tone: "primary" as const },
              { label: "Pipeline", value: 18_400_000, confidence: "Everything open", tone: "accent" as const },
            ].map((row) => (
              <div key={row.label} className="rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted">{row.label}</span>
                  <Badge tone={row.tone}>{row.confidence}</Badge>
                </div>
                <p className="mt-1 text-[19px] font-semibold tabular">{formatBdt(row.value, { compact: true })}</p>
              </div>
            ))}
            <div>
              <div className="mb-1 flex items-center justify-between text-[10.5px]">
                <span className="text-muted">Target attainment</span>
                <span className="tabular">72%</span>
              </div>
              <Progress value={72} height={5} tone="primary" />
            </div>
            <p className="text-[10px] leading-4 text-muted-2">
              Forecast is a modelled range, not a promise. It assumes current velocity and no change in ad spend.
            </p>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Revenue, win rate and forecast are computed from seeded demo leads and a modelled attribution rule. They are estimates,
        not measured accounting figures.
      </ProvenanceNote>
    </>
  );
}
