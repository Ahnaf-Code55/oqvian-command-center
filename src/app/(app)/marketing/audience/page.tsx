"use client";

import { useMemo, useState } from "react";
import { Download, MapPin, Sparkles, Target, TrendingUp, Users } from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { AreaTrend, ChartLegend, DonutSplit, HeatStrip, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { useToast } from "@/lib/store";
import { audienceAge, audienceCities } from "@/lib/data/marketing";
import { socialAccounts } from "@/lib/data/marketing";
import { formatBdt, formatNumber } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { seeded } from "@/lib/utils";

const growthSeries = (() => {
  const rnd = seeded(431);
  let fb = 41_200;
  let ig = 17_400;
  return Array.from({ length: 12 }, (_, index) => {
    fb += 480 + rnd() * 420;
    ig += 260 + rnd() * 300;
    return {
      month: ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"][index],
      facebook: Math.round(fb),
      instagram: Math.round(ig),
    };
  });
})();

const personas = [
  {
    id: "p1",
    name: "The handover family",
    share: 34,
    age: "32–44",
    income: "৳2.5–4.5 lakh / month",
    need: "Full apartment on a 90-day handover timeline",
    channel: "Messenger, evening",
    value: "৳28L avg. project",
  },
  {
    id: "p2",
    name: "The duplex upgrader",
    share: 22,
    age: "38–52",
    income: "৳5 lakh+ / month",
    need: "Premium finish, architect collaboration, imported hardware",
    channel: "Referral, phone",
    value: "৳46L avg. project",
  },
  {
    id: "p3",
    name: "The kitchen refresher",
    share: 28,
    age: "28–40",
    income: "৳1.2–2.5 lakh / month",
    need: "Modular kitchen or wardrobe, 4–8 week delivery",
    channel: "Instagram, weekend",
    value: "৳6.8L avg. project",
  },
  {
    id: "p4",
    name: "The commercial buyer",
    share: 16,
    age: "35–55",
    income: "Company budget",
    need: "Office or restaurant fit-out, phased invoicing",
    channel: "Website, LinkedIn referral",
    value: "৳34L avg. project",
  },
];

export default function AudiencePage() {
  const { push } = useToast();
  const [platform, setPlatform] = useState<"all" | "facebook" | "instagram">("all");
  const scale = platform === "all" ? 1 : platform === "facebook" ? 0.69 : 0.31;

  const followers = Math.round(socialAccounts.reduce((sum, account) => sum + account.followers, 0) * (platform === "all" ? 1 : scale));
  const cities = useMemo(
    () =>
      audienceCities.map((city) => ({
        ...city,
        followers: Math.round(city.followers * (platform === "all" ? 1 : platform === "facebook" ? 0.72 : 0.5)),
        cpl: Math.round(1_300 - city.growth * 22),
      })),
    [platform],
  );

  const ageData = audienceAge.map((band) => ({
    band: band.band,
    men: platform === "instagram" ? Math.round(band.men * 0.8) : band.men,
    women: platform === "instagram" ? Math.round(band.women * 1.35) : band.women,
  }));

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Users className="size-3" /> Marketing / audience
          </>
        }
        title="Audience"
        description="Who follows, who enquires, and who actually buys. Follower demographics are context; the buyer personas are what the agents optimise for."
        meta={
          <>
            <Badge tone="primary" dot>{formatNumber(followers)} followers</Badge>
            <Badge tone="success">Chattogram +11.8% MoM</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs
              value={platform}
              onValueChange={setPlatform}
              size="sm"
              tabs={[
                { id: "all", label: "All" },
                { id: "facebook", label: "Facebook" },
                { id: "instagram", label: "Instagram" },
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() => {
                downloadCsv(
                  "rongdhonu-audience-cities",
                  cities.map((city) => ({ city: city.city, followers: city.followers, share_pct: city.share, growth_pct: city.growth })),
                );
                push({ title: "Audience exported", description: `${cities.length} city rows downloaded.`, variant: "success" });
              }}
            >
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Followers", value: formatNumber(followers), delta: 4.8, hint: "Facebook, Instagram and WhatsApp opt-ins" },
          { label: "Net new this month", value: formatNumber(Math.round(3_284 * scale)), delta: 18.2, hint: "Unfollows already netted out" },
          { label: "Engaged accounts", value: formatNumber(Math.round(84_200 * scale)), delta: 6.4, hint: "At least one interaction in 30 days" },
          { label: "Audience-to-lead rate", value: "0.41%", delta: 0.06, hint: "268 leads from 64,820 profile opens" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-muted">{item.label}</p>
              <Delta value={item.delta} />
            </div>
            <p className="mt-1.5 text-[22px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Follower growth by platform" subtitle="Twelve months, organic only." icon={<TrendingUp className="size-4" />} />
          <CardBody>
            <AreaTrend
              data={growthSeries}
              xKey="month"
              height={250}
              series={[
                { key: "facebook", label: "Facebook", color: "var(--chart-1)" },
                { key: "instagram", label: "Instagram", color: "var(--chart-2)" },
              ]}
              fmt={(value) => formatNumber(value)}
            />
            <div className="mt-2 flex items-center gap-4 text-[10.5px] text-muted-2">
              <span>Instagram is growing 1.4× faster from a smaller base.</span>
              <span className="ml-auto">Nov is partial (10 days)</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Age and gender split" subtitle="Share of followers, %." icon={<Users className="size-4" />} />
          <CardBody>
            <MultiBar
              data={ageData}
              xKey="band"
              height={220}
              series={[
                { key: "women", label: "Women", color: "var(--chart-2)" },
                { key: "men", label: "Men", color: "var(--chart-1)" },
              ]}
              stacked
              fmt={(value) => `${value}%`}
            />
            <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted-2">
              <span>Peak: 25–34 (41%)</span>
              <span>94% mobile</span>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Where they are" subtitle="Followers, share and cost per lead by city." icon={<MapPin className="size-4" />} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <HorizontalBars
              rows={cities.map((city, index) => ({
                label: city.city,
                value: city.followers,
                hint: `${city.growth > 0 ? "+" : ""}${city.growth}%`,
                color: index === 1 ? "var(--chart-3)" : undefined,
              }))}
              fmt={(value) => formatNumber(value)}
            />
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-left">
                <thead className="bg-surface-2/50">
                  <tr>
                    <th className="px-2.5 py-2 text-[9.5px] uppercase tracking-[0.07em] text-muted-2">City</th>
                    <th className="px-2.5 py-2 text-right text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Share</th>
                    <th className="px-2.5 py-2 text-right text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Est. CPL</th>
                  </tr>
                </thead>
                <tbody>
                  {cities.map((city) => (
                    <tr key={city.city} className="border-t border-border/60">
                      <td className="px-2.5 py-1.5 text-[11px]">{city.city}</td>
                      <td className="px-2.5 py-1.5 text-right text-[11px] tabular text-muted">{city.share}%</td>
                      <td className="px-2.5 py-1.5 text-right text-[11px] tabular">{formatBdt(city.cpl)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
          <div className="border-t border-border px-4 py-2.5 text-[10.5px] text-muted-2">
            Cost per lead is estimated by dividing <span className="text-foreground">৳2,06,400</span> of regional spend across attributed leads.
          </div>
        </Card>

        <Card>
          <CardHeader title="Active hours" subtitle="When followers are online (BST)." icon={<Sparkles className="size-4" />} />
          <CardBody>
            <HeatStrip
              values={[2, 1, 1, 1, 2, 4, 8, 14, 22, 28, 26, 24, 30, 34, 30, 26, 28, 36, 48, 62, 78, 92, 74, 38]}
              labels={Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`)}
              unit="index"
            />
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Peak window</span>
                <span className="font-medium">8–10 pm</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Second peak</span>
                <span className="font-medium">1–2 pm</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">Quietest</span>
                <span className="font-medium">3–5 am</span>
              </div>
            </div>
            <p className="mt-3 rounded-md border border-border bg-surface px-2.5 py-2 text-[10.5px] leading-4 text-muted">
              Publishing outside the peak window is allowed, but the planner will warn that expected reach is 2.4× lower.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader
            title="Buyer personas"
            subtitle="Built from won deals, not follower demographics. These drive targeting and script tone."
            icon={<Target className="size-4" />}
            actions={<Badge tone="outline">{personas.length} active personas</Badge>}
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {personas.map((persona) => (
              <div key={persona.id} className="rounded-lg border border-border bg-surface p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12.5px] font-semibold">{persona.name}</p>
                  <Badge tone="primary">{persona.share}%</Badge>
                </div>
                <dl className="mt-2 space-y-1 text-[10.5px]">
                  <div className="flex justify-between gap-2"><dt className="text-muted-2">Age</dt><dd>{persona.age}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-2">Income</dt><dd className="text-right">{persona.income}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-2">Avg. value</dt><dd>{persona.value}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-2">Channel</dt><dd className="text-right">{persona.channel}</dd></div>
                </dl>
                <p className="mt-2 border-t border-border pt-2 text-[10.5px] leading-4 text-muted">{persona.need}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Audience quality signals" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Follower-to-enquiry", value: "0.41%", note: "Healthier than the 0.3% local benchmark" },
                { label: "Comment sentiment", value: "88 / 100", note: "3 negative comments escalated this week" },
                { label: "Repeat engagement", value: "31%", note: "Follows interact more than once a month" },
                { label: "Fake / inactive", value: "6.2%", note: "Below the 9% platform average" },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-border bg-surface p-2.5">
                  <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">{item.label}</p>
                  <p className="mt-1 text-[15px] font-semibold tabular">{item.value}</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted-2">{item.note}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Interest clusters" subtitle="Derived from saves and comment topics." />
          <CardBody>
            <DonutSplit
              height={190}
              data={[
                { name: "Kitchens", value: 32, color: "var(--chart-1)" },
                { name: "Full home", value: 28, color: "var(--chart-2)" },
                { name: "Wardrobes", value: 18, color: "var(--chart-3)" },
                { name: "Commercial", value: 14, color: "var(--chart-4)" },
                { name: "Other", value: 8, color: "var(--chart-5)" },
              ]}
              centerLabel="interest"
              centerValue="4 clusters"
            />
            <ChartLegend
              className="mt-2"
              items={[
                { label: "Kitchens", value: "32%", color: "var(--chart-1)" },
                { label: "Full home", value: "28%", color: "var(--chart-2)" },
                { label: "Wardrobes", value: "18%", color: "var(--chart-3)" },
                { label: "Commercial", value: "14%", color: "var(--chart-4)" },
              ]}
            />
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Demographics are seeded fixtures modelled on a Dhaka interior studio. They are not exported from Meta Insights. Persona
        shares are estimated from 41 won deals and should be re-based quarterly.
      </ProvenanceNote>
    </>
  );
}
