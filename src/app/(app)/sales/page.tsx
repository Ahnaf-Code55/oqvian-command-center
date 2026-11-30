"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  ChartColumn,
  CircleDollarSign,
  Filter,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader, SectionTitle } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { FunnelSteps, HorizontalBars } from "@/components/charts/charts";
import { AddLeadButton } from "@/components/domain/add-lead";
import { LeadDetailSheet, LeadScore, LeadStageBadge } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppSelector } from "@/lib/store";
import { leadStageLabels, leadStageOrder } from "@/lib/data/crm";
import { funnel } from "@/lib/data/metrics";
import { formatBdt, formatDate, formatNumber, relativeTime } from "@/lib/format";
import type { Lead } from "@/lib/types";

const stageProbability: Record<string, number> = {
  new: 0.1,
  contacted: 0.2,
  qualified: 0.35,
  consultation: 0.5,
  proposal: 0.65,
  negotiation: 0.8,
  converted: 1,
  lost: 0,
};

const SALES_RANGE_TABS = [
  { id: "month" as const, label: "This month" },
  { id: "quarter" as const, label: "Quarter" },
];
const DEAL_FUNNEL_STEPS = funnel.slice(4);
const FMT_COMPACT_BDT = (value: number) => formatBdt(value, { compact: true });
const FMT_NUM = (value: number) => formatNumber(value);

const SALES_LEAD_COLUMNS: Column<Lead>[] = [
  {
    id: "name",
    header: "Lead",
    cell: (row) => (
      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium">{row.name}</p>
        <p className="truncate text-[10.5px] text-muted-2">{row.requirement}</p>
      </div>
    ),
    accessor: (row) => row.name,
  },
  {
    id: "score",
    header: "Score",
    width: "110px",
    cell: (row) => <LeadScore value={row.score} />,
    accessor: (row) => row.score,
  },
  {
    id: "stage",
    header: "Stage",
    width: "130px",
    cell: (row) => <LeadStageBadge stage={row.stage} />,
    accessor: (row) => row.stage,
  },
  {
    id: "value",
    header: "Value",
    align: "right",
    width: "100px",
    cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.valueBdt, { compact: true })}</span>,
    accessor: (row) => row.valueBdt,
  },
  {
    id: "followUp",
    header: "Follow-up",
    align: "right",
    width: "110px",
    cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.followUpAt, { short: true })}</span>,
    accessor: (row) => row.followUpAt,
  },
];

export default function SalesPage() {
  const leads = useAppSelector((s) => s.leads);
  const [range, setRange] = useState<"month" | "quarter">("month");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);

  const { open, won, pipelineValue, weighted, wonValue, avgDeal, winRate, atRiskCount, hotLeads, followUps } = useMemo(() => {
    const openList: Lead[] = [];
    const wonList: Lead[] = [];
    let lostCount = 0;
    let pipe = 0;
    let w = 0;
    let wonVal = 0;
    let atRisk = 0;
    for (const lead of leads) {
      if (lead.stage === "converted") {
        wonList.push(lead);
        wonVal += lead.valueBdt;
      } else if (lead.stage === "lost") {
        lostCount++;
      } else {
        openList.push(lead);
        pipe += lead.valueBdt;
        w += lead.valueBdt * (stageProbability[lead.stage] ?? 0.2);
        if (lead.score < 60) atRisk++;
      }
    }
    return {
      open: openList,
      won: wonList,
      pipelineValue: pipe,
      weighted: w,
      wonValue: wonVal,
      avgDeal: wonList.length ? wonVal / wonList.length : 0,
      winRate: wonList.length + lostCount ? (wonList.length / (wonList.length + lostCount)) * 100 : 0,
      atRiskCount: atRisk,
      hotLeads: [...openList].sort((a, b) => b.score - a.score).slice(0, 8),
      followUps: [...openList].sort((a, b) => Date.parse(a.followUpAt) - Date.parse(b.followUpAt)).slice(0, 5),
    };
  }, [leads]);

  const { stageRows, stageBarRows, biggestStage } = useMemo(() => {
    const rows = leadStageOrder
      .filter((stage) => stage !== "lost")
      .map((stage) => {
        const items = leads.filter((lead) => lead.stage === stage);
        return {
          stage: leadStageLabels[stage],
          leads: items.length,
          value: items.reduce((sum, lead) => sum + lead.valueBdt, 0),
        };
      });
    const best = rows.reduce((b, row) => (row.value > (b?.value ?? 0) ? row : b), rows[0]);
    return {
      stageRows: rows,
      stageBarRows: rows.map((row) => ({ label: row.stage, value: row.value })),
      biggestStage: best?.stage,
    };
  }, [leads]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <TrendingUp className="size-3" /> Department / sales
          </>
        }
        title="Sales"
        description="Leads are captured by conversation agents, scored against the studio's rubric, then worked by a named human. The AI drafts, schedules and reminds — it does not close."
        meta={
          <>
            <Badge tone="success" dot>{won.length} won</Badge>
            <Badge tone="primary">{open.length} open leads</Badge>
            <Badge tone="outline">{formatBdt(pipelineValue, { compact: true })} pipeline</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs value={range} onValueChange={setRange} size="sm" tabs={SALES_RANGE_TABS} />
            <Link href="/sales/pipeline">
              <Button size="sm" variant="secondary" icon={<ChartColumn className="size-3.5" />}>Pipeline</Button>
            </Link>
            <AddLeadButton />
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Open pipeline", value: formatBdt(range === "month" ? pipelineValue : pipelineValue * 2.7, { compact: true }), delta: 12.4, hint: `${open.length} active leads`, icon: <CircleDollarSign className="size-3.5" /> },
          { label: "Weighted forecast", value: formatBdt(range === "month" ? weighted : weighted * 2.6, { compact: true }), delta: 8.1, hint: "Stage probability applied", icon: <Target className="size-3.5" /> },
          { label: "Won", value: formatBdt(wonValue, { compact: true }), delta: 15.6, hint: `${won.length} contracts signed`, icon: <BadgeCheck className="size-3.5" /> },
          { label: "Win rate", value: `${winRate.toFixed(0)}%`, delta: 4.2, hint: "Won ÷ (won + lost)", icon: <Filter className="size-3.5" /> },
          { label: "Average deal", value: formatBdt(avgDeal, { compact: true }), delta: 6.8, hint: "Signed contract value", icon: <Users className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="text-muted-2">{item.icon}</span>
                {item.label}
              </span>
              <Delta value={item.delta} />
            </div>
            <p className="mt-2 text-[21px] font-medium tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Pipeline by stage" subtitle="Count and value of every open lead." icon={<ChartColumn className="size-4" />} />
          <CardBody>
            <HorizontalBars rows={stageBarRows} fmt={FMT_COMPACT_BDT} />
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-[10px] text-muted-2">Biggest stage</p>
                <p className="text-[12px] font-medium">{biggestStage}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">Leads in play</p>
                <p className="text-[12px] font-medium tabular">{open.length}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-2">At-risk</p>
                <p className="text-[12px] font-medium text-warning">{atRiskCount} below 60</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Deal funnel" subtitle="Last 30 days, all channels." icon={<Filter className="size-4" />} />
          <CardBody>
            <FunnelSteps steps={DEAL_FUNNEL_STEPS} fmt={FMT_NUM} />
            <p className="mt-3 text-[10.5px] leading-4 text-muted-2">
              Conversation-to-lead is 20.9%. Lead-to-qualified is 53%. The drop that matters most is proposal-to-won.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Card className="card-contain">
          <CardHeader
            title="Hottest open leads"
            subtitle="Ranked by score. Click a row to work the lead."
            icon={<Target className="size-4" />}
            actions={
              <Link href="/sales/leads" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                All leads <ArrowRight className="size-3" />
              </Link>
            }
          />
          <DataTable
            data={hotLeads}
            columns={SALES_LEAD_COLUMNS}
            pageSize={8}
            dense
            onRowClick={setActiveLead}
          />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Follow-ups due" subtitle="Worked by the follow-up agent, reviewed by you." icon={<CalendarClock className="size-4" />} />
            <CardBody className="space-y-2">
              {followUps.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => setActiveLead(lead)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-left transition-colors hover:border-border-strong"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-medium">{lead.name}</span>
                    <span className="block truncate text-[10px] text-muted-2">{lead.requirement}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[10px] text-muted-2">{relativeTime(lead.followUpAt)}</span>
                    <LeadStageBadge stage={lead.stage} />
                  </span>
                </button>
              ))}
              <Link href="/sales/follow-up" className="block pt-1 text-[11px] font-medium text-primary hover:underline">
                Open the follow-up queue →
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Agent contribution" subtitle="Where the pipeline came from." icon={<BadgeCheck className="size-4" />} />
            <CardBody className="space-y-2.5">
              {[
                { agent: "Lead Qualification", count: 54, value: 12_800_000 },
                { agent: "Sales Consultant", count: 38, value: 18_200_000 },
                { agent: "Appointment Booking", count: 29, value: 7_400_000 },
                { agent: "Sales Follow-up", count: 21, value: 4_900_000 },
              ].map((row) => (
                <div key={row.agent}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-muted">{row.agent}</span>
                    <span className="tabular">{formatBdt(row.value, { compact: true })}</span>
                  </div>
                  <Progress value={(row.value / 18_200_000) * 100} height={5} tone={row.agent === "Sales Consultant" ? "primary" : "accent"} />
                  <p className="mt-0.5 text-[9.5px] text-muted-2">{row.count} leads influenced</p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "Qualification", body: "Rubric-scored leads with the reasoning attached.", href: "/sales/qualification", icon: <Target className="size-4" /> },
          { title: "Pipeline board", body: "Drag between stages with an audit trail.", href: "/sales/pipeline", icon: <ChartColumn className="size-4" /> },
          { title: "Appointments", body: "Consultations, site visits and no-shows.", href: "/sales/appointments", icon: <CalendarClock className="size-4" /> },
          { title: "Sales analytics", body: "Win rate, velocity and source quality.", href: "/sales/analytics", icon: <TrendingUp className="size-4" /> },
        ].map((item) => (
          <Link key={item.href} href={item.href}>
            <Card hover className="h-full p-4">
              <span className="flex size-7 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">{item.icon}</span>
              <p className="mt-2 text-[12.5px] font-medium">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-muted">{item.body}</p>
            </Card>
          </Link>
        ))}
      </div>

      <ProvenanceNote className="mt-4">
        Lead records, values and stages are seeded demo fixtures, and edits in this browser persist locally. No CRM sync or
        message delivery occurs.
      </ProvenanceNote>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
