"use client";

import { useState } from "react";
import { BarChart3, Eye, Heart, Megaphone, Radio, Share2, TrendingUp } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, HeatStrip, HorizontalBars } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { contentSeed, socialAccounts } from "@/lib/data/marketing";
import { channelMix, monthlySeries } from "@/lib/data/metrics";
import { formatBdt, formatNumber, formatPercent } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { ContentItem } from "@/lib/types";

const days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const postingHeat = (() => {
  const rnd = seeded(7712);
  return days.flatMap((day, dayIndex) =>
    Array.from({ length: 6 }, (_, slot) => ({
      day,
      slot: `${9 + slot * 2}:00`,
      value: Math.round((dayIndex >= 5 ? 1.6 : dayIndex === 0 ? 1.1 : 0.8) * (slot >= 4 ? 1.4 : 0.7) * (14 + rnd() * 40)),
    })),
  );
})();

const reachSeries = (() => {
  const rnd = seeded(9931);
  return Array.from({ length: 12 }, (_, index) => ({
    week: `W${index + 1}`,
    reach: Math.round(210_000 + index * 16_000 + rnd() * 40_000),
    engagement: Math.round(11_000 + index * 1_100 + rnd() * 4_000),
    followers: Math.round(69_690 + index * 1_820 + rnd() * 900),
  }));
})();

export default function MarketingAnalyticsPage() {
  const [metric, setMetric] = useState<"reach" | "engagement" | "followers">("reach");

  const published = contentSeed.filter((item) => item.status === "published");
  const totals = published.reduce(
    (sum, item) => ({
      reach: sum.reach + (item.metrics?.reach ?? 0),
      engagement: sum.engagement + (item.metrics?.engagement ?? 0),
      clicks: sum.clicks + (item.metrics?.clicks ?? 0),
    }),
    { reach: 0, engagement: 0, clicks: 0 },
  );
  const engagementRate = totals.reach ? (totals.engagement / totals.reach) * 100 : 0;

  const columns: Column<ContentItem>[] = [
    {
      id: "title",
      header: "Content",
      sortable: true,
      accessor: (row) => row.title,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.title}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.category} · {row.id}</p>
        </div>
      ),
    },
    {
      id: "platform",
      header: "Platform",
      width: "120px",
      cell: (row) => <Badge tone="outline">{row.platform === "both" ? "FB + IG" : row.platform}</Badge>,
      accessor: (row) => row.platform,
    },
    {
      id: "kind",
      header: "Format",
      width: "100px",
      cell: (row) => <Badge tone="neutral">{row.mediaKind}</Badge>,
      accessor: (row) => row.mediaKind,
    },
    {
      id: "reach",
      header: "Reach",
      align: "right",
      width: "95px",
      sortable: true,
      accessor: (row) => row.metrics?.reach ?? 0,
      cell: (row) => <span className="tabular text-[11.5px]">{formatNumber(row.metrics?.reach ?? 0)}</span>,
    },
    {
      id: "engagement",
      header: "Engagement",
      align: "right",
      width: "115px",
      sortable: true,
      accessor: (row) => row.metrics?.engagement ?? 0,
      cell: (row) => <span className="tabular text-[11.5px]">{formatNumber(row.metrics?.engagement ?? 0)}</span>,
    },
    {
      id: "rate",
      header: "Rate",
      align: "right",
      width: "80px",
      accessor: (row) => (row.metrics && row.metrics.reach ? (row.metrics.engagement / row.metrics.reach) * 100 : 0),
      cell: (row) => (
        <span className="tabular text-[11.5px]">
          {row.metrics && row.metrics.reach ? formatPercent((row.metrics.engagement / row.metrics.reach) * 100, 1) : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      width: "110px",
      cell: (row) => <Badge tone={row.status === "published" ? "success" : row.status === "scheduled" ? "primary" : "neutral"}>{row.status}</Badge>,
      accessor: (row) => row.status,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Megaphone className="size-3" /> Analytics / marketing
          </>
        }
        title="Marketing analytics"
        description="Reach, engagement and follower growth across the connected accounts. Publishing figures are demo — no live post was sent."
        meta={
          <>
            <Badge tone="primary">{formatNumber(totals.reach)} total reach</Badge>
            <Badge tone="outline">{published.length} published posts</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total reach", value: formatNumber(totals.reach), hint: "Across published posts", icon: <Eye className="size-3.5" /> },
          { label: "Engagement", value: formatNumber(totals.engagement), hint: "Likes, comments, shares, saves", icon: <Heart className="size-3.5" /> },
          { label: "Engagement rate", value: formatPercent(engagementRate, 1), hint: "Engagement ÷ reach", icon: <TrendingUp className="size-3.5" /> },
          { label: "Link clicks", value: formatNumber(totals.clicks), hint: "Outbound clicks to site", icon: <Share2 className="size-3.5" /> },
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
          <CardHeader
            title="Growth over twelve weeks"
            subtitle="Weekly reach, engagement and follower count."
            icon={<TrendingUp className="size-4" />}
            actions={
              <Tabs
                value={metric}
                onValueChange={setMetric}
                size="sm"
                tabs={[
                  { id: "reach", label: "Reach" },
                  { id: "engagement", label: "Engagement" },
                  { id: "followers", label: "Followers" },
                ]}
              />
            }
          />
          <CardBody>
            <AreaTrend
              data={reachSeries}
              xKey="week"
              height={250}
              fmt={(value) => formatNumber(value)}
              series={
                metric === "reach"
                  ? [{ key: "reach", label: "Reach", color: "var(--chart-1)" }]
                  : metric === "engagement"
                    ? [{ key: "engagement", label: "Engagement", color: "var(--chart-2)" }]
                    : [{ key: "followers", label: "Followers", color: "var(--chart-3)" }]
              }
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Conversations by channel" subtitle="Where marketing turns into a reply." icon={<Radio className="size-4" />} />
          <CardBody>
            <DonutSplit
              data={channelMix.map((item) => ({ name: item.channel, value: item.count, color: item.color }))}
              height={180}
              centerLabel="threads"
              centerValue={formatNumber(channelMix.reduce((sum, item) => sum + item.count, 0))}
            />
            <ChartLegend
              className="mt-3"
              items={channelMix.map((item) => ({ label: item.channel, value: `${item.value}%`, color: item.color }))}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Connected accounts" subtitle="Audience size per account." icon={<Share2 className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={socialAccounts.map((account, index) => ({
                label: account.handle,
                value: account.followers,
                hint: account.status,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"][index % 3],
              }))}
              fmt={(value) => formatNumber(value)}
            />
            <p className="mt-3 border-t border-border pt-3 text-[10.5px] leading-4 text-muted-2">
              Follower counts are seeded demo values from connected demo accounts. No live Meta API call was made.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Best posting windows" subtitle="Modelled reach by day and time (BST)." icon={<BarChart3 className="size-4" />} />
          <CardBody>
            <div className="space-y-2">
              {days.map((day) => (
                <div key={day} className="flex items-center gap-3">
                  <span className="w-8 shrink-0 text-[10.5px] text-muted-2">{day}</span>
                  <div className="flex-1">
                    <HeatStrip
                      values={postingHeat.filter((cell) => cell.day === day).map((cell) => cell.value)}
                      labels={postingHeat.filter((cell) => cell.day === day).map((cell) => cell.slot)}
                      unit="reach est."
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-border pt-3 text-[11px] text-foreground">
              Recommended: Thursday–Saturday, 20:00–22:00. This window reaches an estimated 2.4× the weekday-morning slot.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Content performance" subtitle="Published and scheduled posts with reach and engagement." icon={<Eye className="size-4" />} />
        <DataTable
          data={contentSeed}
          columns={columns}
          pageSize={10}
          dense
          emptyTitle="No content yet"
          emptyDescription="Publish or schedule a post in the content studio to see performance here."
        />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Monthly demand context" subtitle="Leads and conversations alongside content." />
          <CardBody>
            <AreaTrend
              data={monthlySeries}
              xKey="month"
              height={200}
              fmt={(value) => formatNumber(value)}
              series={[
                { key: "leads", label: "Leads", color: "var(--chart-1)" },
                { key: "conversations", label: "Conversations", color: "var(--chart-2)" },
              ]}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Content mix" subtitle="Format share of published posts." />
          <CardBody className="space-y-3 text-[11.5px]">
            {["video", "image", "carousel", "text"].map((kind) => {
              const count = published.filter((item) => item.mediaKind === kind).length;
              const pct = published.length ? (count / published.length) * 100 : 0;
              return (
                <div key={kind} className="flex items-center justify-between">
                  <span className="capitalize text-muted">{kind}</span>
                  <span className="tabular font-medium">{count} · {pct.toFixed(0)}%</span>
                </div>
              );
            })}
            <div className="border-t border-border pt-2 text-[10.5px] text-muted-2">
              Video and carousel posts carry the highest completion rates in the demo set.
            </div>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Reach, engagement and follower figures are seeded demo values. Estimated ad spend associated with this content is{" "}
        {formatBdt(326_480, { compact: true })} and is not a live Meta Marketing API response.
      </ProvenanceNote>
    </>
  );
}
