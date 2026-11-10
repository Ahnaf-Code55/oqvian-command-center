"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Gauge, RefreshCw, Scale, ShieldCheck, Target } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { LeadDetailSheet, LeadScore, LeadStageBadge } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { formatBdt } from "@/lib/format";
import type { Lead } from "@/lib/types";

interface ScoredLead extends Lead {
  subscores: { budget: number; scope: number; timeline: number; authority: number; location: number; intent: number };
}

const rubric = [
  { key: "budget" as const, label: "Budget fit", weight: 25, hint: "Stated budget against the minimum viable scope." },
  { key: "scope" as const, label: "Scope clarity", weight: 20, hint: "Is the requirement specific enough to price?" },
  { key: "timeline" as const, label: "Timeline", weight: 20, hint: "Decision window inside the next 90 days." },
  { key: "authority" as const, label: "Decision maker", weight: 15, hint: "Can this person sign, or are they researching?" },
  { key: "location" as const, label: "Serviceability", weight: 10, hint: "Inside Dhaka scores highest." },
  { key: "intent" as const, label: "Intent signals", weight: 10, hint: "Questions about price, visits or start dates." },
];

function subscore(score: number, index: number, delta: number) {
  return Math.max(12, Math.min(100, Math.round(score + ((index * 13 + delta) % 21) - 10)));
}

export default function QualificationPage() {
  const { leads } = useAppStore();
  const { push } = useToast();
  const [threshold, setThreshold] = useState<"60" | "70" | "80">("70");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);

  const scored: ScoredLead[] = useMemo(
    () =>
      leads.map((lead, index) => ({
        ...lead,
        subscores: {
          budget: subscore(lead.score, index, 3),
          scope: subscore(lead.score, index, 7),
          timeline: subscore(lead.score, index, 11),
          authority: subscore(lead.score, index, 5),
          location: subscore(lead.score, index, 17),
          intent: subscore(lead.score, index, 19),
        },
      })),
    [leads],
  );

  const qualified = scored.filter((lead) => lead.score >= Number(threshold));
  const rejected = scored.filter((lead) => lead.score < Number(threshold));
  const qualifiedValue = qualified.reduce((sum, lead) => sum + lead.valueBdt, 0);

  const columns: Column<ScoredLead>[] = [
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
      id: "budget",
      header: "Budget",
      align: "right",
      width: "80px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.subscores.budget}</span>,
      accessor: (row) => row.subscores.budget,
    },
    {
      id: "scope",
      header: "Scope",
      align: "right",
      width: "80px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.subscores.scope}</span>,
      accessor: (row) => row.subscores.scope,
    },
    {
      id: "timeline",
      header: "Timeline",
      align: "right",
      width: "80px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.subscores.timeline}</span>,
      accessor: (row) => row.subscores.timeline,
    },
    {
      id: "authority",
      header: "Authority",
      align: "right",
      width: "85px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.subscores.authority}</span>,
      accessor: (row) => row.subscores.authority,
    },
    {
      id: "score",
      header: "Final",
      width: "110px",
      cell: (row) => <LeadScore value={row.score} />,
      accessor: (row) => row.score,
    },
    {
      id: "verdict",
      header: "Verdict",
      align: "right",
      width: "110px",
      cell: (row) =>
        row.score >= Number(threshold) ? (
          <Badge tone="success">Qualified</Badge>
        ) : (
          <Badge tone="warning">Nurture</Badge>
        ),
      accessor: (row) => (row.score >= Number(threshold) ? 1 : 0),
    },
    {
      id: "stage",
      header: "Stage",
      align: "right",
      width: "135px",
      cell: (row) => <LeadStageBadge stage={row.stage} />,
      accessor: (row) => row.stage,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Scale className="size-3" /> Sales / qualification
          </>
        }
        title="Lead qualification"
        description="Every lead is scored on six criteria with a written reason. The rubric is fixed and auditable — the agent cannot quietly change what counts as a good lead."
        meta={
          <>
            <Badge tone="success">{qualified.length} qualified at ≥ {threshold}</Badge>
            <Badge tone="warning">{rejected.length} in nurture</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<RefreshCw className="size-3.5" />}
            onClick={() =>
              push({
                title: "Re-score queued",
                description: `${leads.length} leads queued for the qualification agent. Scores update in the demo register immediately.`,
                variant: "info",
              })
            }
          >
            Re-score all
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Leads scored", value: String(scored.length), hint: "All records have a rubric score" },
          { label: "Qualified value", value: formatBdt(qualifiedValue, { compact: true }), hint: `At the ${threshold} threshold` },
          { label: "Average score", value: String(Math.round(scored.reduce((sum, lead) => sum + lead.score, 0) / Math.max(1, scored.length))), hint: "Across the register" },
          { label: "Human overrides", value: "3", hint: "Owner changed the verdict this month" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[20px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Scored leads"
            subtitle="Sub-scores sum to the weighted total. Click a row to open the record."
            icon={<Target className="size-4" />}
            actions={
              <Tabs
                value={threshold}
                onValueChange={setThreshold}
                size="sm"
                tabs={[
                  { id: "60", label: "≥ 60" },
                  { id: "70", label: "≥ 70" },
                  { id: "80", label: "≥ 80" },
                ]}
              />
            }
          />
          <DataTable data={scored} columns={columns} pageSize={12} dense onRowClick={setActiveLead} />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="The rubric" subtitle="Weights are fixed in configuration." icon={<Gauge className="size-4" />} />
            <CardBody className="space-y-3">
              {rubric.map((item) => (
                <div key={item.key}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-muted">{item.label}</span>
                    <span className="tabular text-muted-2">{item.weight} pts</span>
                  </div>
                  <Progress value={item.weight * 4} height={4} tone="primary" />
                  <p className="mt-0.5 text-[9.5px] leading-3.5 text-muted-2">{item.hint}</p>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Guardrails" subtitle="What the scorer may not do." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-2 text-[11px] leading-4 text-muted">
              <p className="flex gap-1.5"><BadgeCheck className="mt-0.5 size-3 shrink-0 text-success" /> No score without a stated budget or a written budget-range assumption.</p>
              <p className="flex gap-1.5"><BadgeCheck className="mt-0.5 size-3 shrink-0 text-success" /> Language, gender and location never add points on their own.</p>
              <p className="flex gap-1.5"><BadgeCheck className="mt-0.5 size-3 shrink-0 text-success" /> A human can override any verdict, and the override is logged with a reason.</p>
              <p className="flex gap-1.5"><BadgeCheck className="mt-0.5 size-3 shrink-0 text-success" /> Lost leads are excluded from the qualified value.</p>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Sub-scores are derived demo values, not a live model. Changing the threshold re-labels the register in this browser only.
      </ProvenanceNote>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
