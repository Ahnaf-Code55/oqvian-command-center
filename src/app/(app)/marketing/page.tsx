"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ChartColumn,
  Check,
  Download,
  Heart,
  Megaphone,
  MessageCircle,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader, SectionTitle } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { Checkbox, Field, Select } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, HorizontalBars } from "@/components/charts/charts";
import { useAppStore, useToast } from "@/lib/store";
import { socialAccounts, communityStats } from "@/lib/data/marketing";
import { departmentLoad } from "@/lib/data/metrics";
import { formatBdt, formatDate, formatNumber, relativeTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { ProvenanceNote, SourceTag, StatusIcon } from "@/components/domain/bits";
import { seeded } from "@/lib/utils";
import type { ContentItem } from "@/lib/types";

const followerSeries = (() => {
  const rnd = seeded(77);
  let base = 61_000;
  return Array.from({ length: 12 }, (_, index) => {
    base += 900 + rnd() * 1_400;
    const engagement = 4.6 + rnd() * 2.4;
    return {
      week: `W${index + 1}`,
      followers: Math.round(base),
      engagement: Number(engagement.toFixed(2)),
      reach: Math.round(88_000 + rnd() * 62_000),
    };
  });
})();

const themes = ["Full-home transformations", "Modular kitchens", "Client stories", "Design education", "Studio culture"];

export default function MarketingPage() {
  const { content, addContent } = useAppStore();
  const { push } = useToast();
  const router = useRouter();
  const [range, setRange] = useState<"30" | "90">("30");
  const [planOpen, setPlanOpen] = useState(false);
  const [selectedThemes, setSelectedThemes] = useState<string[]>([themes[0], themes[2]]);
  const [cadence, setCadence] = useState("4");

  const followers = socialAccounts.reduce((sum, account) => sum + account.followers, 0);
  const published = content.filter((item) => item.status === "published");
  const scheduled = content.filter((item) => item.status === "scheduled" || item.status === "approved");
  const awaiting = content.filter((item) => item.approval === "pending");

  const platformMix = useMemo(() => {
    const publishedItems = published;
    const fb = publishedItems.filter((item) => item.platform !== "instagram").length;
    const ig = publishedItems.filter((item) => item.platform !== "facebook").length;
    const both = publishedItems.filter((item) => item.platform === "both").length;
    return [
      { name: "Facebook", value: fb + both, color: "var(--chart-1)" },
      { name: "Instagram", value: ig + both, color: "var(--chart-2)" },
      { name: "Cross-posted", value: both, color: "var(--chart-3)" },
    ];
  }, [published]);

  const topPosts = useMemo(
    () =>
      [...published]
        .sort((a, b) => (b.metrics?.reach ?? 0) - (a.metrics?.reach ?? 0))
        .slice(0, 5),
    [published],
  );

  const columns: Column<ContentItem>[] = [
    {
      id: "title",
      header: "Post",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.title}</p>
          <p className="text-[10.5px] text-muted-2">
            {row.category} · {row.mediaKind} ·{" "}
            {row.scheduledFor ? formatDate(row.scheduledFor, { short: true }) : "unscheduled"}
          </p>
        </div>
      ),
      accessor: (row) => row.title,
    },
    {
      id: "platform",
      header: "Channel",
      width: "110px",
      cell: (row) => <span className="text-[11.5px] capitalize text-muted">{row.platform}</span>,
      accessor: (row) => row.platform,
    },
    {
      id: "reach",
      header: "Reach",
      align: "right",
      width: "90px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatNumber(row.metrics?.reach ?? 0)}</span>,
      accessor: (row) => row.metrics?.reach ?? 0,
    },
    {
      id: "engagement",
      header: "Engagement",
      align: "right",
      width: "110px",
      cell: (row) => {
        const rate = row.metrics && row.metrics.reach ? (row.metrics.engagement / row.metrics.reach) * 100 : 0;
        return <span className="tabular text-[11.5px] text-muted">{rate.toFixed(1)}%</span>;
      },
      accessor: (row) => (row.metrics?.reach ? (row.metrics.engagement / row.metrics.reach) * 100 : 0),
    },
    {
      id: "status",
      header: "Status",
      width: "100px",
      align: "right",
      cell: (row) => <Badge tone={row.status === "published" ? "success" : "outline"}>{row.status}</Badge>,
      accessor: (row) => row.status,
    },
  ];

  const generatePlan = () => {
    const count = Number(cadence);
    const now = Date.now();
    selectedThemes.slice(0, 3).forEach((theme, index) => {
      for (let slot = 0; slot < Math.ceil(count / selectedThemes.length); slot += 1) {
        const offset = index * 2 + slot + 1;
        const id = `CT-${3200 + Math.floor(Math.random() * 700)}`;
        addContent({
          id,
          title: `${theme} — draft ${slot + 1}`,
          platform: index % 3 === 0 ? "both" : index % 2 === 0 ? "instagram" : "facebook",
          caption:
            theme === "Client stories"
              ? "A 1,150 sqft Gulshan flat that now lives like 1,500. Three moves did most of the work: a mirrored entry, a floating console, and one continuous oak floor."
              : `A practical look at ${theme.toLowerCase()}, from a Dhaka studio that has delivered 41 homes this year. Save this for your next renovation.`,
          captionBn: `${theme} নিয়ে ঢাকার একটি স্টুডিওর ব্যবহারিক পরামর্শ — এই বছর ৪১টি বাড়ির কাজ শেষ করার অভিজ্ঞতা থেকে।`,
          hashtags: ["#RongdhonuInteriors", "#DhakaHomes", "#InteriorDesign"],
          mediaKind: slot % 2 === 0 ? "carousel" : "image",
          status: "draft",
          approval: "pending",
          scheduledFor: new Date(now + offset * 86_400_000).toISOString(),
          agentSlug: "content-planner",
          category: theme.split(" ")[0],
          accent: "from-sky-500/25 to-violet-700/10",
        });
      }
    });
    setPlanOpen(false);
    push({
      title: "Weekly plan drafted",
      description: `${count} drafts created from ${selectedThemes.length} themes. They are awaiting your approval, not scheduled for publishing.`,
      variant: "success",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Megaphone className="size-3" /> Department / marketing
          </>
        }
        title="Marketing"
        description="Five agents run the content engine: plan, write in Bangla and English, design, schedule, and measure. Publishing still waits for a human."
        meta={
          <>
            <Badge tone="success" dot>4 of 5 agents working</Badge>
            <Badge tone="warning">{awaiting.length} posts awaiting approval</Badge>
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
                { id: "30", label: "30 days" },
                { id: "90", label: "90 days" },
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() => {
                downloadCsv(
                  "rongdhonu-content-performance",
                  published.map((item) => ({
                    id: item.id,
                    title: item.title,
                    platform: item.platform,
                    reach: item.metrics?.reach ?? 0,
                    engagement: item.metrics?.engagement ?? 0,
                    published_at: item.publishedAt ?? "",
                  })),
                );
                push({ title: "Export ready", description: `${published.length} published posts exported.`, variant: "success" });
              }}
            >
              Export
            </Button>
            <Button size="sm" variant="primary" icon={<Sparkles className="size-3.5" />} onClick={() => setPlanOpen(true)}>
              Generate weekly plan
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Total followers", value: formatNumber(followers), delta: 4.8, icon: <Users className="size-3.5" />, hint: "Facebook + Instagram + WhatsApp opt-ins" },
          { label: "Reach this month", value: formatNumber(range === "30" ? 1_286_400 : 3_742_000), delta: 12.4, icon: <TrendingUp className="size-3.5" />, hint: "Organic only · paid reach is on Ads" },
          { label: "Engagement rate", value: "6.8%", delta: 0.9, icon: <Heart className="size-3.5" />, hint: "Likes, saves, shares, comments" },
          { label: "Posts published", value: String(published.length), delta: 15.2, icon: <Megaphone className="size-3.5" />, hint: `${scheduled.length} scheduled ahead` },
          { label: "Community replies", value: String(communityStats.repliedByAi), delta: 8.1, icon: <MessageCircle className="size-3.5" />, hint: `Avg first reply ${communityStats.avgReplyMinutes} min` },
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

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Follower and reach growth"
            subtitle="Organic growth only. Each point is a Monday snapshot."
            icon={<TrendingUp className="size-4" />}
            actions={<SourceTag source="measured" />}
          />
          <CardBody>
            <AreaTrend
              data={followerSeries}
              xKey="week"
              height={250}
              series={[
                { key: "followers", label: "Followers", color: "var(--chart-1)" },
                { key: "reach", label: "Weekly reach", color: "var(--chart-3)" },
              ]}
              fmt={(value) => formatNumber(value)}
            />
            <div className="mt-2 grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Best week</p>
                <p className="text-[12px] font-medium">W9 · +2,840 followers</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Avg engagement</p>
                <p className="text-[12px] font-medium">6.8% per post</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Growth driver</p>
                <p className="text-[12px] font-medium">Duplex walkthrough series</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Where the posts land" subtitle="Published items by destination." icon={<Share2 className="size-4" />} />
          <CardBody>
            <DonutSplit
              data={platformMix}
              height={190}
              centerLabel="posts"
              centerValue={String(published.length)}
            />
            <ChartLegend
              className="mt-2"
              items={platformMix.map((item) => ({
                label: item.name,
                value: String(item.value),
                color: item.color,
              }))}
            />
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Best post</p>
                <p className="truncate text-[11.5px] font-medium">{topPosts[0]?.title ?? "—"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Best time</p>
                <p className="text-[11.5px] font-medium">Thu · 9–11 pm</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Top performing posts"
            subtitle="Ranked by reach. Click a row to open it in the content studio."
            icon={<ChartColumn className="size-4" />}
            actions={
              <Link href="/marketing/content-studio" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                Studio <ArrowRight className="size-3" />
              </Link>
            }
          />
          <DataTable data={topPosts} columns={columns} pageSize={5} dense onRowClick={() => router.push("/marketing/content-studio")} />
        </Card>

        <Card>
          <CardHeader title="Publishing pipeline" subtitle="What is ready, what waits, what ships next." icon={<CalendarDays className="size-4" />} />
          <CardBody className="space-y-3">
            {[
              { label: "Awaiting approval", value: awaiting.length, tone: "warning" as const, href: "/approvals" },
              { label: "Approved & scheduled", value: scheduled.length, tone: "primary" as const, href: "/marketing/queue" },
              { label: "Published this month", value: published.length, tone: "success" as const, href: "/marketing/calendar" },
            ].map((row) => (
              <Link key={row.label} href={row.href} className="block rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium">{row.label}</span>
                  <Badge tone={row.tone}>{row.value}</Badge>
                </div>
              </Link>
            ))}
            <SectionTitle title="Agent output overnight" />
            <ul className="space-y-2">
              {[
                { agent: "Content Planner", text: "Built the 17–23 November calendar", status: "success" as const },
                { agent: "AI Copywriter", text: "Drafted 4 Bangla caption variants", status: "success" as const },
                { agent: "Image Generation", text: "3 festive creatives awaiting review", status: "queued" as const },
                { agent: "Campaign Analyst", text: "Flagged 2 under-performing creatives", status: "partial" as const },
              ].map((row) => (
                <li key={row.text} className="flex items-start gap-2 text-[11px]">
                  <StatusIcon status={row.status} className="mt-0.5" />
                  <span>
                    <span className="font-medium">{row.agent}</span>
                    <span className="block text-muted-2">{row.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Audience by city" subtitle="Top six locations, all channels." icon={<Users className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={[
                { label: "Dhaka", value: 38_420 },
                { label: "Chattogram", value: 9_860, color: "var(--chart-3)" },
                { label: "Sylhet", value: 4_120 },
                { label: "Khulna", value: 2_480 },
                { label: "Rajshahi", value: 1_960 },
              ]}
              fmt={(value) => formatNumber(value)}
            />
            <p className="mt-3 text-[10.5px] text-muted-2">Chattogram grew 11.8% this month — the fastest of any city.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Department load" subtitle="Tasks handled this month." icon={<Sparkles className="size-4" />} />
          <CardBody className="space-y-2.5">
            {departmentLoad.slice(0, 5).map((row) => (
              <div key={row.dept}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-muted">{row.dept}</span>
                  <span className="tabular">{row.tasks}</span>
                </div>
                <Progress value={(row.tasks / 512) * 100} height={5} tone={row.dept === "Marketing" ? "primary" : "accent"} />
              </div>
            ))}
            <p className="pt-1 text-[10.5px] text-muted-2">Marketing is the second-largest load after Support.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Content budget signal" subtitle="What organic reach is worth." icon={<TrendingUp className="size-4" />} />
          <CardBody className="space-y-3">
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">Estimated organic value</p>
              <p className="mt-1 text-[18px] font-semibold tabular">{formatBdt(1_284_000)}</p>
              <p className="text-[10.5px] text-muted-2">Equivalent paid reach at ৳980 CPM</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">Cost to produce</p>
              <p className="mt-1 text-[18px] font-semibold tabular">{formatBdt(31_200)}</p>
              <p className="text-[10.5px] text-muted-2">Agent tokens + design time, October</p>
            </div>
            <Badge tone="warning">Estimated, not measured</Badge>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        All figures on this page are seeded demo fixtures for Rongdhonu Interiors Ltd. Follower counts are not synced from Meta;
        publishing actions in the content studio update local state only.
      </ProvenanceNote>

      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Generate a weekly content plan"
        description="The planner proposes themes and slots. Drafts land in review — nothing is scheduled or published."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" disabled={selectedThemes.length === 0} onClick={generatePlan}>
              Create {cadence} drafts
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[11.5px] font-medium">Themes to emphasise</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {themes.map((theme) => (
                <div key={theme} className="rounded-lg border border-border bg-surface px-2.5 py-2">
                  <Checkbox
                    checked={selectedThemes.includes(theme)}
                    onCheckedChange={(checked) =>
                      setSelectedThemes((prev) => (checked ? [...prev, theme] : prev.filter((item) => item !== theme)))
                    }
                    label={theme}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Posts this week">
              <Select value={cadence} onChange={(event) => setCadence(event.target.value)}>
                <option value="3">3 posts</option>
                <option value="4">4 posts</option>
                <option value="5">5 posts</option>
              </Select>
            </Field>
            <Field label="Language mix">
              <Select defaultValue="mixed">
                <option value="mixed">Bangla first, English alt</option>
                <option value="bn">Bangla only</option>
                <option value="en">English only</option>
              </Select>
            </Field>
          </div>
          <div className="rounded-lg border border-primary/20 bg-primary-soft p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-primary">
              <Check className="size-3.5" /> Guardrail
            </p>
            <p className="mt-1 text-[11px] leading-4 text-muted">
              The planner cannot use discount-led hooks, cannot name a client without written permission, and cannot schedule
              anything before you approve it.
            </p>
          </div>
          <p className="text-[10.5px] text-muted-2">
            Last generation: {relativeTime(new Date(Date.now() - 26 * 3600_000).toISOString())} · 9 slots across 5 themes.
          </p>
        </div>
      </Modal>
    </>
  );
}
