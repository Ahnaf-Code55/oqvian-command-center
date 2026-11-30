"use client";

import { memo } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, Bot, Gauge, LineChart, Sparkles } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Badge, Progress } from "@/components/ui/primitives";
import { HeatStrip, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import {
  agentActivityByHour,
  businessInsights,
  departmentLoad,
  monthlySeries,
  revenueBySource,
} from "@/lib/data/metrics";
import { formatBdt, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const TOTAL_REVENUE = monthlySeries.reduce((sum, month) => sum + month.revenue, 0);
const TOTAL_SPEND = monthlySeries.reduce((sum, month) => sum + month.spend, 0);
const MONTHLY_SERIES_DEF = [
  { key: "revenue", label: "Revenue", color: "var(--chart-1)" },
  { key: "spend", label: "Spend", color: "var(--chart-4)" },
];
const SOURCE_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const REVENUE_BY_SOURCE_ROWS = revenueBySource.map((source, index) => ({
  label: source.name,
  value: source.value,
  color: SOURCE_COLORS[index % 4],
}));
const HOUR_TASKS = agentActivityByHour.map((hour) => hour.tasks);
const HOUR_LABELS = agentActivityByHour.map((hour) => hour.hour);
const PEAK_HOUR = agentActivityByHour.reduce((best, hour) => (hour.tasks > best.tasks ? hour : best));
const FMT_METRIC = (value: number, key: string) =>
  key === "revenue" || key === "spend" ? formatBdt(value, { compact: true }) : formatNumber(value);
const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });

const SUMMARY_STRIP = [
  { label: "Respond within 60s", value: "31.2% qualify", tone: "success" as const },
  { label: "Conversations handled by AI", value: "86.4%", tone: "primary" as const },
  { label: "Human escalations", value: "6 open", tone: "warning" as const },
  { label: "Content awaiting approval", value: "3 items", tone: "neutral" as const },
];

export const AnalyticsBelowFold = memo(function AnalyticsBelowFold() {
  return (
    <>
      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="card-contain xl:col-span-2">
          <CardHeader title="Monthly revenue vs spend" subtitle="Twelve months of attributed revenue and advertising spend." icon={<Banknote className="size-4" />} />
          <CardBody>
            <MultiBar
              data={monthlySeries}
              xKey="month"
              height={250}
              fmt={FMT_METRIC}
              series={MONTHLY_SERIES_DEF}
            />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] text-muted-2">12-month revenue</p>
                <p className="font-medium tabular">{formatBdt(TOTAL_REVENUE, { compact: true })}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">12-month spend</p>
                <p className="font-medium tabular">{formatBdt(TOTAL_SPEND, { compact: true })}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Blended ROAS</p>
                <p className="font-medium tabular text-success">{(TOTAL_REVENUE / TOTAL_SPEND).toFixed(2)}×</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="card-contain">
          <CardHeader title="Revenue by source" subtitle="How each channel is credited." icon={<LineChart className="size-4" />} />
          <CardBody>
            <HorizontalBars rows={REVENUE_BY_SOURCE_ROWS} fmt={FMT_COMPACT_BDT} />
            <p className="mt-3 border-t border-border pt-3 text-[10.5px] leading-4 text-muted-2">
              Attribution uses a first-touch model across Meta ads, organic social and referral. Values are estimated —
              no payment gateway was queried.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-2">
        <Card className="card-contain">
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

        <Card className="card-contain">
          <CardHeader title="Agent activity by hour" subtitle="BST. Darker cells mean more agent tasks." icon={<Gauge className="size-4" />} />
          <CardBody>
            <HeatStrip values={HOUR_TASKS} labels={HOUR_LABELS} unit="tasks" />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-[11px]">
              <div>
                <p className="text-[10px] text-muted-2">Peak hour</p>
                <p className="font-medium">{PEAK_HOUR.hour}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Tasks in peak</p>
                <p className="font-medium tabular">{PEAK_HOUR.tasks}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Active window</p>
                <p className="font-medium">09:00–21:00</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="below-fold card-contain mt-4">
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
                <p className="text-[13px] font-medium leading-5">{insight.title}</p>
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

      <div className="below-fold mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SUMMARY_STRIP.map((item) => (
          <Card key={item.label} className="card-contain p-3.5">
            <p className="text-[11px] text-muted">{item.label}</p>
            <p className={cn("mt-1 text-[16px] font-medium", item.tone === "success" && "text-success", item.tone === "warning" && "text-warning", item.tone === "primary" && "text-primary")}>{item.value}</p>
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
});
