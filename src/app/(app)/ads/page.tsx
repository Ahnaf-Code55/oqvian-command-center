"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChartColumn,
  CircleDollarSign,
  CirclePause,
  Eye,
  MousePointerClick,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, HorizontalBars } from "@/components/charts/charts";
import {
  BudgetPacing,
  CampaignDetailSheet,
  campaignStatusLabel,
  campaignTone,
  cpl,
  ctr,
  roas,
} from "@/components/domain/campaign-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { adAccount } from "@/lib/data/marketing";
import { formatBdt, formatNumber } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { Campaign } from "@/lib/types";

const spendSeries = (() => {
  const rnd = seeded(313);
  let cumulative = 0;
  return Array.from({ length: 30 }, (_, index) => {
    const spend = Math.round(8_400 + rnd() * 5_200);
    cumulative += spend;
    return {
      day: `${index + 1} Nov`,
      spend,
      cumulative,
      revenue: Math.round(spend * (3.2 + rnd() * 1.6)),
    };
  });
})();

export default function AdsPage() {
  const { campaigns, updateCampaign } = useAppStore();
  const { push } = useToast();
  const [range, setRange] = useState<"7" | "30">("30");
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [pauseAllOpen, setPauseAllOpen] = useState(false);

  const active = campaigns.filter((campaign) => campaign.status === "active");
  const inReview = campaigns.filter((campaign) => campaign.status === "in_review");
  const spend = campaigns.reduce((sum, campaign) => sum + campaign.spentBdt, 0);
  const revenue = campaigns.reduce((sum, campaign) => sum + campaign.revenueBdt, 0);
  const leads = campaigns.reduce((sum, campaign) => sum + campaign.leads, 0);
  const clicks = campaigns.reduce((sum, campaign) => sum + campaign.clicks, 0);
  const impressions = campaigns.reduce((sum, campaign) => sum + campaign.impressions, 0);

  const allocation = useMemo(
    () =>
      active.map((campaign, index) => ({
        name: campaign.name.split(" — ")[0],
        value: campaign.spentBdt,
        color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"][index % 5],
      })),
    [active],
  );

  const columns: Column<Campaign>[] = [
    {
      id: "name",
      header: "Campaign",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.objective} · {row.creative}</p>
        </div>
      ),
      accessor: (row) => row.name,
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      cell: (row) => <Badge tone={campaignTone[row.status]}>{campaignStatusLabel[row.status]}</Badge>,
      accessor: (row) => row.status,
    },
    {
      id: "spend",
      header: "Spend",
      align: "right",
      width: "95px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.spentBdt, { compact: true })}</span>,
      accessor: (row) => row.spentBdt,
    },
    {
      id: "leads",
      header: "Leads",
      align: "right",
      width: "70px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.leads}</span>,
      accessor: (row) => row.leads,
    },
    {
      id: "cpl",
      header: "CPL",
      align: "right",
      width: "90px",
      cell: (row) => <span className="tabular text-[11.5px] text-muted">{row.leads ? formatBdt(cpl(row), { precise: true }) : "—"}</span>,
      accessor: (row) => cpl(row),
    },
    {
      id: "roas",
      header: "ROAS",
      align: "right",
      width: "80px",
      cell: (row) => <span className={`tabular text-[11.5px] ${roas(row) >= 3 ? "text-success" : roas(row) > 0 ? "text-warning" : "text-muted-2"}`}>{roas(row) ? `${roas(row).toFixed(2)}×` : "—"}</span>,
      accessor: (row) => roas(row),
    },
    {
      id: "ctr",
      header: "CTR",
      align: "right",
      width: "75px",
      cell: (row) => <span className="tabular text-[11.5px] text-muted">{row.impressions ? `${ctr(row).toFixed(2)}%` : "—"}</span>,
      accessor: (row) => ctr(row),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Target className="size-3" /> Department / advertising
          </>
        }
        title="Advertising"
        description="Meta campaigns for the studio. The analyst watches delivery and recommends; budget changes above the cap wait for you."
        meta={
          <>
            <Badge tone="warning" dot>Demo ad account</Badge>
            <Badge tone="success">{active.length} active</Badge>
            <Badge tone="accent">{inReview.length} awaiting approval</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs
              value={range}
              onValueChange={setRange}
              size="sm"
              tabs={[
                { id: "7", label: "7 days" },
                { id: "30", label: "30 days" },
              ]}
            />
            <Button size="sm" variant="secondary" icon={<CirclePause className="size-3.5" />} onClick={() => setPauseAllOpen(true)}>
              Pause all
            </Button>
            <Link href="/ads/campaigns">
              <Button size="sm" variant="primary" icon={<ChartColumn className="size-3.5" />}>Campaigns</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Spend", value: formatBdt(range === "7" ? adAccount.todaySpendBdt * 6.4 : spend, { compact: true }), delta: 11.2, hint: "Meta ad account", icon: <CircleDollarSign className="size-3.5" /> },
          { label: "Attributed revenue", value: formatBdt(range === "7" ? revenue * 0.28 : revenue, { compact: true }), delta: 14.8, hint: "Modelled attribution", icon: <TrendingUpIcon /> },
          { label: "ROAS", value: `${(revenue / Math.max(1, spend)).toFixed(2)}×`, delta: 0.4, hint: "Revenue ÷ spend", icon: <Target className="size-3.5" /> },
          { label: "Leads", value: String(range === "7" ? Math.round(leads * 0.27) : leads), delta: 8.6, hint: "Form, message and call leads", icon: <Users className="size-3.5" /> },
          { label: "Cost per lead", value: formatBdt(spend / Math.max(1, leads), { precise: true }), delta: -3.1, hint: "Blended across campaigns", icon: <MousePointerClick className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="text-muted-2">{item.icon}</span>
                {item.label}
              </span>
              <Delta value={item.delta} />
            </div>
            <p className="mt-2 text-[21px] font-semibold tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      {inReview.length > 0 && (
        <div className="mt-4 flex flex-col gap-2 rounded-lg border border-accent/25 bg-accent-soft px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" />
            <div>
              <p className="text-[12px] font-medium">{inReview.length} campaign waiting for launch approval</p>
              <p className="text-[11px] text-muted">{inReview[0]?.name} · starts {inReview[0]?.startDate ? new Date(inReview[0].startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "soon"} · {formatBdt(inReview[0]?.dailyBudgetBdt ?? 0)}/day</p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setActiveCampaign(inReview[0])}>Review</Button>
        </div>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Spend and attributed revenue"
            subtitle="Daily view, last 30 days. Revenue is modelled."
            icon={<ChartColumn className="size-4" />}
            actions={<SourceTag source="estimated" />}
          />
          <CardBody>
            <AreaTrend
              data={spendSeries}
              xKey="day"
              height={250}
              series={[
                { key: "spend", label: "Spend", color: "var(--chart-3)" },
                { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
              ]}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <div className="mt-2 grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Today</p>
                <p className="text-[12px] font-medium tabular">{formatBdt(adAccount.todaySpendBdt)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Daily cap</p>
                <p className="text-[12px] font-medium tabular">{formatBdt(adAccount.dailyCapBdt)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Pacing</p>
                <p className="text-[12px] font-medium text-success">on track</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Budget allocation" subtitle="Active campaigns by spend." icon={<CircleDollarSign className="size-4" />} />
          <CardBody>
            <DonutSplit data={allocation} height={190} centerLabel="spent" centerValue={formatBdt(spend, { compact: true })} fmt={(value) => formatBdt(value, { compact: true })} />
            <ChartLegend
              className="mt-2"
              items={allocation.map((item) => ({ label: item.name, value: formatBdt(item.value, { compact: true }), color: item.color }))}
            />
            <div className="mt-3 border-t border-border pt-3">
              <BudgetPacing spent={spend} cap={adAccount.monthlyCapBdt} />
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Campaign performance"
            subtitle="Click a campaign for the full breakdown."
            icon={<Eye className="size-4" />}
            actions={
              <Link href="/ads/campaigns" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                All campaigns <ArrowRight className="size-3" />
              </Link>
            }
          />
          <DataTable data={campaigns} columns={columns} pageSize={8} dense onRowClick={setActiveCampaign} />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Account health" subtitle="Limits and connections." icon={<Target className="size-4" />} />
            <CardBody className="space-y-2 text-[11px]">
              <div className="flex items-center justify-between"><span className="text-muted">Account</span><span className="font-mono text-[10.5px]">{adAccount.id}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Status</span><Badge tone="outline">Demo</Badge></div>
              <div className="flex items-center justify-between"><span className="text-muted">Currency</span><span>{adAccount.currency}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Payment</span><span>{adAccount.paymentMethod}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Timezone</span><span>{adAccount.timezone}</span></div>
              <div className="mt-1 border-t border-border pt-2 text-[10px] leading-4 text-muted-2">
                No Meta Marketing API token is configured. Spend is simulated and no ad is delivered.
              </div>
              <Link href="/ads/budget" className="inline-flex items-center gap-1 pt-1 text-[11px] font-medium text-primary hover:underline">
                Manage caps and approvals <ArrowRight className="size-3" />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Delivery efficiency" subtitle="Blended across active campaigns." icon={<MousePointerClick className="size-4" />} />
            <CardBody className="space-y-2.5">
              {[
                { label: "CTR", value: impressions ? (clicks / impressions) * 100 : 0, display: `${((clicks / Math.max(1, impressions)) * 100).toFixed(2)}%`, target: 2 },
                { label: "Click-to-lead", value: clicks ? (leads / clicks) * 100 : 0, display: `${((leads / Math.max(1, clicks)) * 100).toFixed(1)}%`, target: 0.6 },
                { label: "Frequency", value: 62, display: "2.6", target: 3 },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-muted">{row.label}</span>
                    <span className="tabular">{row.display}</span>
                  </div>
                  <Progress value={Math.min(100, row.value)} height={5} tone={row.value >= row.target ? "success" : "warning"} />
                </div>
              ))}
              <p className="text-[10px] leading-4 text-muted-2">Frequency above 3.0 usually means the creative is tiring.</p>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        The ad account, campaigns and delivery metrics are seeded demo fixtures. No Meta API call is made, no budget is spent
        and nothing is published.
      </ProvenanceNote>

      <ConfirmDialog
        open={pauseAllOpen}
        onClose={() => setPauseAllOpen(false)}
        onConfirm={() => {
          active.forEach((campaign) => updateCampaign(campaign.id, { status: "paused" }));
          push({ title: "All campaigns paused", description: `${active.length} campaigns paused locally. In production this would stop delivery within minutes.`, variant: "warning" });
        }}
        title="Pause every active campaign?"
        description="Delivery stops for all active campaigns. You can resume each one from the campaigns table."
        confirmLabel="Pause all"
        destructive
      />

      <CampaignDetailSheet campaign={activeCampaign} open={Boolean(activeCampaign)} onClose={() => setActiveCampaign(null)} />
    </>
  );
}

function TrendingUpIcon() {
  return <ChartColumn className="size-3.5" />;
}
