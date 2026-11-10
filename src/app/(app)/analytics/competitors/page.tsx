"use client";

import { useState } from "react";
import { Building, Eye, Radar, Sparkles, TrendingUp, Users } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { HorizontalBars, RadialScore } from "@/components/charts/charts";
import { ProvenanceNote, RiskTag, SourceTag } from "@/components/domain/bits";
import { competitors } from "@/lib/data/metrics";
import { socialAccounts } from "@/lib/data/marketing";
import { formatNumber } from "@/lib/format";

type Competitor = (typeof competitors)[number];

const ourFollowers = socialAccounts.reduce((sum, account) => sum + account.followers, 0);

export default function CompetitorsPage() {
  const [sort, setSort] = useState<"threat" | "followers" | "engagement">("threat");

  const sorted = [...competitors].sort((a, b) => {
    if (sort === "followers") return b.followers - a.followers;
    if (sort === "engagement") return b.avgEngagement - a.avgEngagement;
    const rank = { high: 3, medium: 2, low: 1 };
    return rank[b.threat] - rank[a.threat];
  });

  const highThreat = competitors.filter((item) => item.threat === "high").length;
  const avgEngagement = competitors.reduce((sum, item) => sum + item.avgEngagement, 0) / competitors.length;
  const maxFollowers = Math.max(ourFollowers, ...competitors.map((item) => item.followers));

  const columns: Column<Competitor & { id: string }>[] = [
    {
      id: "name",
      header: "Competitor",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.positioning}</p>
        </div>
      ),
    },
    { id: "followers", header: "Followers", align: "right", width: "100px", sortable: true, accessor: (row) => row.followers, cell: (row) => <span className="tabular text-[11.5px]">{formatNumber(row.followers)}</span> },
    { id: "posts", header: "Posts / wk", align: "right", width: "95px", sortable: true, accessor: (row) => row.postsPerWeek, cell: (row) => <span className="tabular text-[11.5px]">{row.postsPerWeek}</span> },
    { id: "engagement", header: "Engagement", align: "right", width: "105px", sortable: true, accessor: (row) => row.avgEngagement, cell: (row) => <span className="tabular text-[11.5px]">{row.avgEngagement}%</span> },
    { id: "price", header: "Price signal", width: "150px", cell: (row) => <span className="text-[11px] text-muted">{row.priceSignal}</span>, accessor: (row) => row.priceSignal },
    { id: "threat", header: "Threat", align: "right", width: "110px", cell: (row) => <RiskTag risk={row.threat} />, accessor: (row) => row.threat },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Radar className="size-3" /> Analytics / competitors
          </>
        }
        title="Competitor watch"
        description="A lightweight read on the studios competing for the same Dhaka and Chattogram customers. Public-signal estimates, refreshed weekly."
        meta={
          <>
            <Badge tone="primary">{competitors.length} tracked</Badge>
            <Badge tone="warning">{highThreat} high-threat</Badge>
            <SourceTag source="estimated" />
          </>
        }
        actions={
          <Tabs
            value={sort}
            onValueChange={setSort}
            size="sm"
            tabs={[
              { id: "threat", label: "By threat" },
              { id: "followers", label: "By size" },
              { id: "engagement", label: "By engagement" },
            ]}
          />
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Our following", value: formatNumber(ourFollowers), hint: `${socialAccounts.length} accounts combined`, icon: <Users className="size-3.5" /> },
          { label: "High-threat rivals", value: String(highThreat), hint: "Direct overlap on our customers", icon: <Radar className="size-3.5" /> },
          { label: "Average engagement", value: `${avgEngagement.toFixed(1)}%`, hint: "Across tracked competitors", icon: <TrendingUp className="size-3.5" /> },
          { label: "Our rank by size", value: `#${competitors.filter((item) => item.followers > ourFollowers).length + 1}`, hint: "Among this set", icon: <Eye className="size-3.5" /> },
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

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Audience size" subtitle="Followers versus our combined following." icon={<Users className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={[
                { label: "Rongdhonu (us)", value: ourFollowers, color: "var(--chart-1)" },
                ...sorted.map((item, index) => ({
                  label: item.name,
                  value: item.followers,
                  color: ["var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"][index % 5],
                })),
              ]}
              fmt={(value) => formatNumber(value)}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Our share of voice" subtitle="Our following against the tracked set." icon={<Radar className="size-4" />} />
          <CardBody className="flex flex-col items-center justify-center gap-3">
            <RadialScore value={Math.round((ourFollowers / maxFollowers) * 100)} label="share index" size={128} tone="var(--chart-1)" />
            <p className="text-center text-[11.5px] leading-5 text-muted">
              We lead on audience size, but two rivals post more often and Chattogram Home Studio matches us on engagement.
              Volume alone is not the threat — local proof is.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {sorted.map((item) => (
          <Card key={item.name}>
            <div className="flex items-start justify-between gap-3 p-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">
                  <Building className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{item.name}</p>
                  <p className="truncate text-[11px] text-muted-2">{item.positioning}</p>
                </div>
              </div>
              <RiskTag risk={item.threat} />
            </div>
            <CardBody className="space-y-3 pt-0">
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-2/40 p-2.5 text-center">
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Followers</p>
                  <p className="mt-0.5 text-[12.5px] font-semibold tabular">{formatNumber(item.followers)}</p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Posts / wk</p>
                  <p className="mt-0.5 text-[12.5px] font-semibold tabular">{item.postsPerWeek}</p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Engagement</p>
                  <p className="mt-0.5 text-[12.5px] font-semibold tabular">{item.avgEngagement}%</p>
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted-2">
                  <span>Engagement vs tracked average</span>
                  <span className="tabular">{(item.avgEngagement / avgEngagement).toFixed(2)}×</span>
                </div>
                <Progress value={Math.min(100, (item.avgEngagement / 7) * 100)} height={4} />
              </div>
              <p className="text-[11.5px] leading-5 text-muted">{item.note}</p>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                <span className="text-[10.5px] text-muted-2">Price signal</span>
                <span className="text-[11.5px] font-medium">{item.priceSignal}</span>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader title="Recent moves" subtitle="Last observed public action per competitor." icon={<Sparkles className="size-4" />} />
        <DataTable
          data={sorted.map((item) => ({ ...item, id: item.name }))}
          columns={columns}
          pageSize={8}
          dense
        />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Where we win and where we don't" subtitle="Positioning read, not a guarantee." icon={<TrendingUp className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px] text-muted">
            <p>
              <span className="font-medium text-foreground">We win on trust and process.</span> Our two best posts were
              process and material-sourcing content; competitors lean on discounts and volume.
            </p>
            <p>
              <span className="font-medium text-foreground">We are exposed on publishing cadence.</span> Studio Dhaka and
              Interior Bay publish more often. Moving the queue to Thursday–Saturday evenings narrows the gap at no extra cost.
            </p>
            <p>
              <span className="font-medium text-foreground">Chattogram is contested.</span> Chattogram Home Studio matched
              engagement and opened a second showroom. The Agrabad consultation plan is the right counter.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Data basis" subtitle="How this page is built." icon={<Radar className="size-4" />} />
          <CardBody className="space-y-2 text-[11px] text-muted">
            <p>Follower counts and engagement are public-signal estimates, not verified private analytics.</p>
            <p>Price signals are inferred from published ranges and offers.</p>
            <p>No competitor account was scraped or contacted. Figures are seeded demo values.</p>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Competitor names, follower counts, engagement rates and price signals are fictional demo fixtures for this
        workspace. They are estimates, not measured competitor analytics, and no competitor platform was queried.
      </ProvenanceNote>
    </>
  );
}
