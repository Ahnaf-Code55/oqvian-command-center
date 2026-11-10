"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Banknote,
  Bot,
  Gauge,
  LineChart,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { AreaTrend, ChartLegend, DonutSplit, FunnelSteps, HeatStrip, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { KpiCard } from "@/components/domain/kpi-card";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import {
  agentActivityByHour,
  buildDailySeries,
  businessInsights,
  channelMix,
  dailySeries,
  departmentLoad,
  funnel,
  kpis,
  monthlySeries,
  revenueBySource,
} from "@/lib/data/metrics";
import { formatBdt, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function AnalyticsPage() {
  const [range, setRange] = useState<"30" | "90" | "180">("30");
  const [metric, setMetric] = useState<"revenue" | "leads" | "conversations">("revenue");

  const series = useMemo(() => buildDailySeries(range === "30" ? 30 : range === "90" ? 90 : 180), [range]);
  const spark = (key: "leads" | "qualified" | "conversations" | "calls" | "spend" | "revenue") =>
    dailySeries.slice(-14).map((point) => point[key]);

  const totalRevenue = monthlySeries.reduce((sum, month) => sum + month.revenue, 0);
  const totalSpend = monthlySeries.reduce((sum, month) => sum + month.spend, 0);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <BarChart3 className="size-3" /> Intelligence / analytics
          </>
        }
        title="Analytics"
        description="Every number here is labelled measured, estimated or demo. Switch the metric and range to see how demand, engagement and revenue move together."
        meta={
          <>
            <Badge tone="primary">Rongdhonu Interiors Ltd.</Badge>
            <Badge tone="outline">BDT · Asia/Dhaka</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Tabs
            value={range}
            onValueChange={setRange}
            size="sm"
            tabs={[
              { id: "30", label: "30 days" },
              { id: "90", label: "90 days" },
              { id: "180", label: "180 days" },
            ]}
          />
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpis.map((item) => (
          <KpiCard
            key={item.key}
            item={item}
            compact
            spark={
              item.format === "bdt"
                ? item.key === "spend"
                  ? spark("spend")
                  : spark("revenue")
                : item.key === "conversations" || item.key === "calls"
                  ? spark("conversations")
                  : spark("leads")
            }
            sparkColor={
              item.key === "spend"
                ? "var(--chart-4)"
                : item.key === "revenue"
                  ? "var(--chart-5)"
                  : "var(--chart-1)"
            }
          />
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardHeader
            title="Demand and revenue over time"
            subtitle="Daily series for the selected window. Hover any point for exact values."
            icon={<TrendingUp className="size-4" />}
            actions={
              <Tabs
                value={metric}
                onValueChange={setMetric}
                size="sm"
                tabs={[
                  { id: "revenue", label: "Revenue" },
                  { id: "leads", label: "Leads" },
                  { id: "conversations", label: "Conversations" },
                ]}
              />
            }
          />
          <CardBody>
            <AreaTrend
              data={series}
              xKey="label"
              height={280}
              fmt={(value, key) => (key === "revenue" || key === "spend" ? formatBdt(value, { compact: true }) : formatNumber(value))}
              series={
                metric === "revenue"
                  ? [
                      { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
                      { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
                    ]
                  : metric === "leads"
                    ? [
                        { key: "leads", label: "Leads", color: "var(--chart-1)" },
                        { key: "qualified", label: "Qualified", color: "var(--chart-3)" },
                      ]
                    : [
                        { key: "conversations", label: "Conversations", color: "var(--chart-2)" },
                        { key: "calls", label: "Calls", color: "var(--chart-5)" },
                      ]
              }
            />
          </CardBody>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Attribution funnel" subtitle="Impressions down to signed contracts." icon={<Target className="size-4" />} />
            <CardBody>
              <FunnelSteps steps={funnel.map((step) => ({ stage: step.stage, value: step.value, note: step.note }))} fmt={(value) => formatNumber(value)} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Channel mix" subtitle="Share of conversations by channel." icon={<MessageSquare className="size-4" />} />
            <CardBody>
              <DonutSplit
                data={channelMix.map((item) => ({ name: item.channel, value: item.count, color: item.color }))}
                height={170}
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
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Monthly revenue vs spend" subtitle="Twelve months of attributed revenue and advertising spend." icon={<Banknote className="size-4" />} />
          <CardBody>
            <MultiBar
              data={monthlySeries}
              xKey="month"
              height={250}
              fmt={(value, key) => (key === "revenue" || key === "spend" ? formatBdt(value, { compact: true }) : formatNumber(value))}
              series={[
                { key: "revenue", label: "Revenue", color: "var(--chart-1)" },
                { key: "spend", label: "Spend", color: "var(--chart-4)" },
              ]}
            />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">12-month revenue</p>
                <p className="font-semibold tabular">{formatBdt(totalRevenue, { compact: true })}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">12-month spend</p>
                <p className="font-semibold tabular">{formatBdt(totalSpend, { compact: true })}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Blended ROAS</p>
                <p className="font-semibold tabular text-success">{(totalRevenue / totalSpend).toFixed(2)}×</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Revenue by source" subtitle="How each channel is credited." icon={<LineChart className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={revenueBySource.map((source, index) => ({
                label: source.name,
                value: source.value,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"][index % 4],
              }))}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <p className="mt-3 border-t border-border pt-3 text-[10.5px] leading-4 text-muted-2">
              Attribution uses a first-touch model across Meta ads, organic social and referral. Values are estimated —
              no payment gateway was queried.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Workforce load" subtitle="Agent tasks and hours by department." icon={<Bot className="size-4" />} />
          <CardBody className="space-y-3">
            {departmentLoad.map((dept) => (
              <div key={dept.dept}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium">{dept.dept}</span>
                  <span className="tabular text-muted">
                    {formatNumber(dept.tasks)} tasks · {dept.hours.toFixed(1)}h · {dept.agents} agents
                  </span>
                </div>
                <Progress value={(dept.tasks / 512) * 100} height={4} />
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Agent activity by hour" subtitle="BST. Darker cells mean more agent tasks." icon={<Gauge className="size-4" />} />
          <CardBody>
            <HeatStrip values={agentActivityByHour.map((hour) => hour.tasks)} labels={agentActivityByHour.map((hour) => hour.hour)} unit="tasks" />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Peak hour</p>
                <p className="font-medium">
                  {agentActivityByHour.reduce((best, hour) => (hour.tasks > best.tasks ? hour : best)).hour}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Tasks in peak</p>
                <p className="font-medium tabular">{Math.max(...agentActivityByHour.map((hour) => hour.tasks))}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Active window</p>
                <p className="font-medium">09:00–21:00</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="What the analytics suggests"
          subtitle="Each insight carries a confidence score, a source and a next action."
          icon={<Sparkles className="size-4" />}
          actions={
            <Link href="/intelligence" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
              Full intelligence <ArrowRight className="size-3" />
            </Link>
          }
        />
        <div className="grid gap-0 md:grid-cols-2">
          {businessInsights.map((insight, index) => (
            <div key={insight.id} className={cn("border-border p-5", index % 2 === 0 && "md:border-r", index < businessInsights.length - 2 && "border-b")}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold leading-5">{insight.title}</p>
                <SourceTag source={insight.source} />
              </div>
              <p className="mt-1.5 text-[11.5px] leading-5 text-muted">{insight.body}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                <Badge tone="primary">{(insight.confidence * 100).toFixed(0)}% confidence</Badge>
                <span className="text-muted-2">{insight.metric}</span>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] text-foreground">
                <ArrowRight className="mt-0.5 size-3 shrink-0 text-primary" /> {insight.action}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Respond within 60s", value: "31.2% qualify", tone: "success" as const },
          { label: "Conversations handled by AI", value: "86.4%", tone: "primary" as const },
          { label: "Human escalations", value: "6 open", tone: "warning" as const },
          { label: "Content awaiting approval", value: "3 items", tone: "neutral" as const },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <p className="text-[11px] text-muted">{item.label}</p>
            <p className={cn("mt-1 text-[16px] font-semibold", item.tone === "success" && "text-success", item.tone === "warning" && "text-warning", item.tone === "primary" && "text-primary")}>{item.value}</p>
          </Card>
        ))}
      </div>

      <ProvenanceNote className="mt-4">
        Measured figures (leads, conversations, calls, spend) come from the seeded demo dataset. Estimated figures
        (attributed revenue, conversions, ROAS) are modelled, not read from any ad account, CRM or payment provider.
        Attribution percentages describe a modelled first-touch model, not billing records.
      </ProvenanceNote>
    </>
  );
}
