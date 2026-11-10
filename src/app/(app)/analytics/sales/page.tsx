"use client";

import { useMemo, useState } from "react";
import { Percent, Target, TrendingUp, Users, Wallet } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend, ChartLegend, DonutSplit, FunnelSteps, HorizontalBars, MultiBar } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { leadStageLabels, leadStageOrder, leadsSeed } from "@/lib/data/crm";
import { funnel, monthlySeries } from "@/lib/data/metrics";
import { formatBdt, formatNumber, formatPercent } from "@/lib/format";
import type { Lead } from "@/lib/types";

interface SourceRow {
  id: string;
  source: string;
  leads: number;
  qualified: number;
  won: number;
  pipelineBdt: number;
  wonBdt: number;
  convRate: number;
}

interface AgentRow {
  id: string;
  agent: string;
  leads: number;
  qualified: number;
  won: number;
  valueBdt: number;
  convRate: number;
}

const lossReasons = [
  { name: "Budget mismatch", value: 34, color: "var(--chart-4)" },
  { name: "Timeline too far out", value: 22, color: "var(--chart-5)" },
  { name: "Chose a competitor", value: 18, color: "var(--chart-3)" },
  { name: "No response after follow-up", value: 16, color: "var(--chart-2)" },
  { name: "Scope not offered", value: 10, color: "var(--chart-1)" },
];

const velocity = [
  { stage: "New → Contacted", days: 0.4 },
  { stage: "Contacted → Qualified", days: 1.6 },
  { stage: "Qualified → Consultation", days: 3.2 },
  { stage: "Consultation → Proposal", days: 4.8 },
  { stage: "Proposal → Negotiation", days: 6.4 },
  { stage: "Negotiation → Won", days: 8.1 },
];

export default function SalesAnalyticsPage() {
  const [range, setRange] = useState<"6" | "12">("12");

  const total = leadsSeed.length;
  const qualified = leadsSeed.filter((lead) => lead.score >= 70).length;
  const won = leadsSeed.filter((lead) => lead.stage === "converted").length;
  const pipelineValue = leadsSeed.filter((lead) => lead.stage !== "converted" && lead.stage !== "lost").reduce((sum, lead) => sum + lead.valueBdt, 0);
  const wonValue = leadsSeed.filter((lead) => lead.stage === "converted").reduce((sum, lead) => sum + lead.valueBdt, 0);

  const byStage = useMemo(() => {
    return leadStageOrder.map((stage, index) => {
      const items = leadsSeed.filter((lead) => lead.stage === stage);
      return {
        stage: leadStageLabels[stage],
        count: items.length,
        value: items.reduce((sum, lead) => sum + lead.valueBdt, 0),
        color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-1)"][index % 6],
      };
    });
  }, []);

  const sourceRows = useMemo<SourceRow[]>(() => {
    const map = new Map<string, SourceRow>();
    leadsSeed.forEach((lead) => {
      const row = map.get(lead.source) ?? {
        id: lead.source,
        source: lead.source,
        leads: 0,
        qualified: 0,
        won: 0,
        pipelineBdt: 0,
        wonBdt: 0,
        convRate: 0,
      };
      row.leads += 1;
      if (lead.score >= 70) row.qualified += 1;
      if (lead.stage === "converted") {
        row.won += 1;
        row.wonBdt += lead.valueBdt;
      } else if (lead.stage !== "lost") {
        row.pipelineBdt += lead.valueBdt;
      }
      map.set(lead.source, row);
    });
    return [...map.values()]
      .map((row) => ({ ...row, convRate: row.leads ? (row.won / row.leads) * 100 : 0 }))
      .sort((a, b) => b.leads - a.leads);
  }, []);

  const agentRows = useMemo<AgentRow[]>(() => {
    const map = new Map<string, AgentRow>();
    leadsSeed.forEach((lead) => {
      const row = map.get(lead.agentSlug) ?? {
        id: lead.agentSlug,
        agent: lead.agentSlug,
        leads: 0,
        qualified: 0,
        won: 0,
        valueBdt: 0,
        convRate: 0,
      };
      row.leads += 1;
      if (lead.score >= 70) row.qualified += 1;
      if (lead.stage === "converted") {
        row.won += 1;
        row.valueBdt += lead.valueBdt;
      }
      map.set(lead.agentSlug, row);
    });
    return [...map.values()]
      .map((row) => ({ ...row, convRate: row.leads ? (row.won / row.leads) * 100 : 0 }))
      .sort((a, b) => b.valueBdt - a.valueBdt);
  }, []);

  const sourceColumns: Column<SourceRow>[] = [
    { id: "source", header: "Source", sortable: true, accessor: (row) => row.source, cell: (row) => <span className="text-[12px] font-medium">{row.source}</span> },
    { id: "leads", header: "Leads", align: "right", width: "80px", sortable: true, accessor: (row) => row.leads, cell: (row) => <span className="tabular text-[11.5px]">{row.leads}</span> },
    { id: "qualified", header: "Qualified", align: "right", width: "95px", sortable: true, accessor: (row) => row.qualified, cell: (row) => <span className="tabular text-[11.5px]">{row.qualified}</span> },
    { id: "won", header: "Won", align: "right", width: "70px", sortable: true, accessor: (row) => row.won, cell: (row) => <span className="tabular text-[11.5px]">{row.won}</span> },
    { id: "conv", header: "Win rate", align: "right", width: "95px", sortable: true, accessor: (row) => row.convRate, cell: (row) => <span className="tabular text-[11.5px]">{formatPercent(row.convRate, 0)}</span> },
    { id: "pipeline", header: "Open pipeline", align: "right", width: "125px", sortable: true, accessor: (row) => row.pipelineBdt, cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.pipelineBdt, { compact: true })}</span> },
    { id: "wonValue", header: "Won value", align: "right", width: "120px", sortable: true, accessor: (row) => row.wonBdt, cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.wonBdt, { compact: true })}</span> },
  ];

  const agentColumns: Column<AgentRow>[] = [
    { id: "agent", header: "Agent", sortable: true, accessor: (row) => row.agent, cell: (row) => <span className="font-mono text-[11.5px]">{row.agent}</span> },
    { id: "leads", header: "Leads", align: "right", width: "80px", sortable: true, accessor: (row) => row.leads, cell: (row) => <span className="tabular text-[11.5px]">{row.leads}</span> },
    { id: "qualified", header: "Qualified", align: "right", width: "95px", sortable: true, accessor: (row) => row.qualified, cell: (row) => <span className="tabular text-[11.5px]">{row.qualified}</span> },
    { id: "won", header: "Won", align: "right", width: "70px", sortable: true, accessor: (row) => row.won, cell: (row) => <span className="tabular text-[11.5px]">{row.won}</span> },
    { id: "conv", header: "Win rate", align: "right", width: "95px", sortable: true, accessor: (row) => row.convRate, cell: (row) => <span className="tabular text-[11.5px]">{formatPercent(row.convRate, 0)}</span> },
    { id: "value", header: "Won value", align: "right", width: "130px", sortable: true, accessor: (row) => row.valueBdt, cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.valueBdt, { compact: true })}</span> },
  ];

  const months = range === "6" ? monthlySeries.slice(-6) : monthlySeries;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Percent className="size-3" /> Analytics / sales
          </>
        }
        title="Sales analytics"
        description="Conversion from first touch to signed contract, by source, stage and the agent that owned the lead."
        meta={
          <>
            <Badge tone="primary">{formatPercent((won / total) * 100, 1)} win rate</Badge>
            <Badge tone="outline">{formatBdt(pipelineValue, { compact: true })} open pipeline</Badge>
            <SourceTag source="demo" />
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Leads", value: formatNumber(total), hint: "All sources", icon: <Users className="size-3.5" /> },
          { label: "Qualified", value: formatNumber(qualified), hint: "Score ≥ 70", icon: <Target className="size-3.5" /> },
          { label: "Won", value: formatNumber(won), hint: "Signed contracts", icon: <TrendingUp className="size-3.5" /> },
          { label: "Open pipeline", value: formatBdt(pipelineValue, { compact: true }), hint: "Value in play", icon: <Wallet className="size-3.5" /> },
          { label: "Won value", value: formatBdt(wonValue, { compact: true }), hint: "Closed-won contracts", icon: <Percent className="size-3.5" /> },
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

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Conversion funnel" subtitle="End-to-end from impression to signed contract." icon={<Target className="size-4" />} />
          <CardBody>
            <FunnelSteps steps={funnel.map((step) => ({ stage: step.stage, value: step.value, note: step.note }))} fmt={(value) => formatNumber(value)} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Pipeline by stage" subtitle="Lead count and value at each stage." icon={<Users className="size-4" />} />
          <CardBody className="space-y-3">
            {byStage.map((stage) => (
              <div key={stage.stage}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium">{stage.stage}</span>
                  <span className="tabular text-muted">
                    {stage.count} · {formatBdt(stage.value, { compact: true })}
                  </span>
                </div>
                <Progress value={(stage.count / total) * 100} height={4} />
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Why deals are lost" subtitle="Share of closed-lost leads." icon={<Percent className="size-4" />} />
          <CardBody>
            <DonutSplit
              data={lossReasons}
              height={175}
              centerLabel="lost leads"
              centerValue={String(leadsSeed.filter((lead) => lead.stage === "lost").length)}
            />
            <ChartLegend className="mt-3" items={lossReasons.map((reason) => ({ label: reason.name, value: `${reason.value}%`, color: reason.color }))} />
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Stage velocity" subtitle="Median days spent before advancing to the next stage." icon={<TrendingUp className="size-4" />} />
          <CardBody>
            <HorizontalBars
              rows={velocity.map((item, index) => ({
                label: item.stage,
                value: item.days,
                color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-1)"][index % 6],
              }))}
              fmt={(value) => `${value.toFixed(1)} d`}
            />
            <p className="mt-3 border-t border-border pt-3 text-[11px] text-foreground">
              Total median cycle time: {velocity.reduce((sum, item) => sum + item.days, 0).toFixed(1)} days. The proposal-to-negotiation
              step is the biggest lever — a 3D walkthrough before the proposal closes at 41% versus 18% without.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Source performance" subtitle="Which channel produces wins, not just leads." icon={<Target className="size-4" />} />
          <DataTable data={sourceRows} columns={sourceColumns} pageSize={8} dense />
        </Card>
        <Card>
          <CardHeader title="Agent performance" subtitle="Ownership quality by the agent that held the lead." icon={<Users className="size-4" />} />
          <DataTable data={agentRows} columns={agentColumns} pageSize={8} dense />
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Monthly lead volume" subtitle="Leads and qualified leads per month." icon={<TrendingUp className="size-4" />} />
        <CardBody>
          <MultiBar
            data={months}
            xKey="month"
            height={240}
            fmt={(value) => formatNumber(value)}
            series={[
              { key: "leads", label: "Leads", color: "var(--chart-1)" },
              { key: "conversations", label: "Conversations", color: "var(--chart-2)" },
            ]}
          />
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Funnel, win rate and pipeline are computed from the seeded demo lead set. Stage velocity and loss reasons are
        modelled illustrations. No live CRM, ad account or payment system was queried.
      </ProvenanceNote>
    </>
  );
}
