"use client";

import { useMemo } from "react";
import { ChartColumn, Eye, MousePointerClick, Smartphone, Target, Users } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge } from "@/components/ui/primitives";
import { AreaTrend, ChartLegend, DonutSplit, HeatStrip, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore } from "@/lib/store";
import { formatBdt, formatNumber } from "@/lib/format";
import { seeded } from "@/lib/utils";
import { cpl, ctr, roas } from "@/components/domain/campaign-detail";

const weekdaySeries = (() => {
  const rnd = seeded(44);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    spend: Math.round(7_800 + rnd() * 4_800),
    leads: Math.round(5 + rnd() * 9),
    revenue: Math.round(24_000 + rnd() * 30_000),
  }));
})();

const placements = [
  { name: "Facebook feed", value: 42, color: "var(--chart-1)" },
  { name: "Instagram feed", value: 26, color: "var(--chart-2)" },
  { name: "Reels", value: 18, color: "var(--chart-3)" },
  { name: "Stories", value: 9, color: "var(--chart-4)" },
  { name: "Marketplace", value: 5, color: "var(--chart-5)" },
];

const devices = [
  { name: "Android", value: 68, color: "var(--chart-1)" },
  { name: "iOS", value: 27, color: "var(--chart-3)" },
  { name: "Desktop", value: 5, color: "var(--chart-4)" },
];

const heat = (() => {
  const rnd = seeded(88);
  return Array.from({ length: 7 * 4 }, () => Math.round(20 + rnd() * 80));
})();

export default function AdsAnalyticsPage() {
  const { campaigns } = useAppStore();

  const withSpend = campaigns.filter((campaign) => campaign.spentBdt > 0);

  const creativeRows = useMemo(
    () =>
      withSpend
        .map((campaign) => ({
          creative: campaign.creative,
          campaign: campaign.name.split(" — ")[0],
          ctr: ctr(campaign),
          cpl: cpl(campaign),
          roas: roas(campaign),
          leads: campaign.leads,
        }))
        .sort((a, b) => b.leads - a.leads),
    [withSpend],
  );

  const ageSplit = [
    { name: "25–34", value: 22, color: "var(--chart-2)" },
    { name: "35–44", value: 38, color: "var(--chart-1)" },
    { name: "45–54", value: 27, color: "var(--chart-3)" },
    { name: "55+", value: 13, color: "var(--chart-4)" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <ChartColumn className="size-3" /> Advertising / analytics
          </>
        }
        title="Ads analytics"
        description="Where the money goes, which creative earns it back, and when people actually respond. Revenue remains a modelled attribution, not audited income."
        meta={
          <>
            <Badge tone="warning">Modelled revenue</Badge>
            <Badge tone="outline">30-day window</Badge>
            <SourceTag source="estimated" />
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Impressions", value: formatNumber(campaigns.reduce((sum, row) => sum + row.impressions, 0)), icon: <Eye className="size-3.5" /> },
          { label: "Clicks", value: formatNumber(campaigns.reduce((sum, row) => sum + row.clicks, 0)), icon: <MousePointerClick className="size-3.5" /> },
          { label: "Leads", value: String(campaigns.reduce((sum, row) => sum + row.leads, 0)), icon: <Users className="size-3.5" /> },
          { label: "Cost per lead", value: formatBdt(campaigns.reduce((sum, row) => sum + row.spentBdt, 0) / Math.max(1, campaigns.reduce((sum, row) => sum + row.leads, 0)), { precise: true }), icon: <Target className="size-3.5" /> },
          { label: "ROAS", value: `${(campaigns.reduce((sum, row) => sum + row.revenueBdt, 0) / Math.max(1, campaigns.reduce((sum, row) => sum + row.spentBdt, 0))).toFixed(2)}×`, icon: <ChartColumn className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span className="text-muted-2">{item.icon}</span> {item.label}
            </span>
            <p className="mt-2 text-[20px] font-semibold tabular">{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Spend efficiency by weekday" subtitle="Higher spend is not always higher return." icon={<ChartColumn className="size-4" />} />
          <CardBody>
            <MultiBar
              data={weekdaySeries}
              xKey="day"
              height={250}
              series={[
                { key: "spend", label: "Spend", color: "var(--chart-3)" },
                { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
              ]}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Placements" subtitle="Share of impressions." icon={<Eye className="size-4" />} />
          <CardBody>
            <DonutSplit data={placements} height={190} centerLabel="impressions" centerValue="4.3M" fmt={(value) => `${value}%`} />
            <ChartLegend className="mt-2" items={placements.map((item) => ({ label: item.name, value: `${item.value}%`, color: item.color }))} />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Audience age" subtitle="Who converts, not just who clicks." icon={<Users className="size-4" />} />
          <CardBody>
            <DonutSplit data={ageSplit} height={170} fmt={(value) => `${value}%`} />
            <ChartLegend className="mt-2" items={ageSplit.map((item) => ({ label: item.name, value: `${item.value}%`, color: item.color }))} />
            <p className="mt-2 text-[10px] text-muted-2">35–44 is the strongest converting bracket for full-home work.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Device" subtitle="Where the click happens." icon={<Smartphone className="size-4" />} />
          <CardBody>
            <HorizontalBars rows={devices.map((device) => ({ label: device.name, value: device.value, color: device.color }))} fmt={(value) => `${value}%`} />
            <p className="mt-3 text-[10.5px] leading-4 text-muted-2">
              68% mobile. The lead form is tested at 360px first; desktop is a secondary layout.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Hour of day" subtitle="Relative response, 06:00–24:00." icon={<ChartColumn className="size-4" />} />
          <CardBody>
            <HeatStrip values={heat} labels={["6a", "12p", "6p", "12a"]} unit="%" />
            <p className="mt-3 text-[10.5px] leading-4 text-muted-2">
              Two peaks: 12:00–14:00 and 20:00–23:00. The scheduler raises bids in both windows, inside the cap.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Creative performance" subtitle="Ranked by leads. CPL and ROAS beside each other to expose cheap-but-bad leads." icon={<Target className="size-4" />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-[0.07em] text-muted-2">
                <th className="px-4 py-2 font-medium">Creative</th>
                <th className="px-4 py-2 font-medium">Campaign</th>
                <th className="px-4 py-2 text-right font-medium">CTR</th>
                <th className="px-4 py-2 text-right font-medium">CPL</th>
                <th className="px-4 py-2 text-right font-medium">Leads</th>
                <th className="px-4 py-2 text-right font-medium">ROAS</th>
              </tr>
            </thead>
            <tbody>
              {creativeRows.map((row) => (
                <tr key={`${row.creative}-${row.campaign}`} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-2.5 text-[11.5px] font-medium">{row.creative}</td>
                  <td className="px-4 py-2.5 text-[11px] text-muted">{row.campaign}</td>
                  <td className="px-4 py-2.5 text-right text-[11px] tabular">{row.ctr.toFixed(2)}%</td>
                  <td className="px-4 py-2.5 text-right text-[11px] tabular">{formatBdt(row.cpl, { precise: true })}</td>
                  <td className="px-4 py-2.5 text-right text-[11px] tabular">{row.leads}</td>
                  <td className={`px-4 py-2.5 text-right text-[11px] tabular ${row.roas >= 3 ? "text-success" : "text-warning"}`}>{row.roas.toFixed(2)}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ProvenanceNote className="mt-4">
        Placement, device, age and hourly splits are seeded demo distributions. Revenue is a modelled attribution of closed-won
        value, not measured ad revenue.
      </ProvenanceNote>
    </>
  );
}
