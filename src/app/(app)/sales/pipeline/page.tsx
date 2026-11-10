"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChartColumn, ChevronLeft, ChevronRight, GripVertical, Table2 } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { LeadDetailSheet, LeadScore, LeadStageBadge } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { leadStageLabels, leadStageOrder } from "@/lib/data/crm";
import { formatBdt, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Lead, LeadStage } from "@/lib/types";

const boardStages = leadStageOrder.filter(
  (stage): stage is Exclude<LeadStage, "lost"> => stage !== "lost",
);

export default function PipelinePage() {
  const { leads, moveLead } = useAppStore();
  const { push } = useToast();
  const [view, setView] = useState<"board" | "table">("board");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverStage, setHoverStage] = useState<LeadStage | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<LeadStage, Lead[]>();
    boardStages.forEach((stage) => map.set(stage, []));
    leads.forEach((lead) => {
      if (map.has(lead.stage)) map.get(lead.stage)!.push(lead);
    });
    return map;
  }, [leads]);

  const totalValue = leads
    .filter((lead) => lead.stage !== "lost")
    .reduce((sum, lead) => sum + lead.valueBdt, 0);

  const drop = (stage: LeadStage) => {
    if (!dragId) return;
    const lead = leads.find((item) => item.id === dragId);
    setDragId(null);
    setHoverStage(null);
    if (!lead || lead.stage === stage) return;
    moveLead(dragId, stage);
    push({
      title: `${lead.name} → ${leadStageLabels[stage]}`,
      description: "Stage updated. The move is attributed to you in the audit log.",
      variant: "success",
    });
  };

  const move = (lead: Lead, direction: -1 | 1) => {
    const index = boardStages.indexOf(lead.stage as Exclude<LeadStage, "lost">);
    const next = boardStages[index + direction];
    if (!next) return;
    moveLead(lead.id, next);
    push({ title: `${lead.name} → ${leadStageLabels[next]}`, description: "Stage updated in the demo pipeline.", variant: "success" });
  };

  const columns: Column<Lead>[] = [
    {
      id: "name",
      header: "Lead",
      cell: (row) => (
        <div>
          <p className="text-[12px] font-medium">{row.name}</p>
          <p className="text-[10.5px] text-muted-2">{row.requirement}</p>
        </div>
      ),
      accessor: (row) => row.name,
    },
    {
      id: "stage",
      header: "Stage",
      width: "150px",
      cell: (row) => <LeadStageBadge stage={row.stage} />,
      accessor: (row) => row.stage,
    },
    {
      id: "score",
      header: "Score",
      width: "110px",
      cell: (row) => <LeadScore value={row.score} />,
      accessor: (row) => row.score,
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

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <ChartColumn className="size-3" /> Sales / pipeline
          </>
        }
        title="Pipeline board"
        description="Drag a card between stages, or use the arrows for keyboard-friendly moves. Every change is recorded with a timestamp."
        meta={
          <>
            <Badge tone="primary">{formatBdt(totalValue, { compact: true })} in play</Badge>
            <Badge tone="outline">{boardStages.length} open stages</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Tabs
            value={view}
            onValueChange={setView}
            size="sm"
            tabs={[
              { id: "board", label: "Board", icon: <ChartColumn className="size-3" /> },
              { id: "table", label: "Table", icon: <Table2 className="size-3" /> },
            ]}
          />
        }
      />

      {view === "board" ? (
        <div className="-mx-1 flex gap-3 overflow-x-auto pb-3">
          {boardStages.map((stage) => {
            const items = grouped.get(stage) ?? [];
            const value = items.reduce((sum, lead) => sum + lead.valueBdt, 0);
            return (
              <div
                key={stage}
                onDragOver={(event) => {
                  event.preventDefault();
                  setHoverStage(stage);
                }}
                onDragLeave={() => setHoverStage((current) => (current === stage ? null : current))}
                onDrop={() => drop(stage)}
                className={cn(
                  "flex w-[268px] shrink-0 flex-col rounded-xl border border-border bg-surface/40",
                  hoverStage === stage && "border-primary/50 bg-primary-soft/30",
                )}
              >
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold">{leadStageLabels[stage]}</p>
                    <p className="text-[10px] text-muted-2">{formatBdt(value, { compact: true })}</p>
                  </div>
                  <Badge tone="outline" className="px-1.5 text-[10px]">{items.length}</Badge>
                </div>
                <ul className="flex-1 space-y-2 p-2">
                  {items.map((lead) => (
                    <li key={lead.id}>
                      <div
                        draggable
                        onDragStart={() => setDragId(lead.id)}
                        onDragEnd={() => setDragId(null)}
                        className={cn(
                          "group rounded-lg border border-border bg-card p-2.5 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong",
                          dragId === lead.id && "opacity-50",
                        )}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <button className="min-w-0 text-left" onClick={() => setActiveLead(lead)}>
                            <p className="truncate text-[11.5px] font-medium">{lead.name}</p>
                            <p className="mt-0.5 line-clamp-2 text-[10px] leading-3.5 text-muted-2">{lead.requirement}</p>
                          </button>
                          <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted-2 opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <LeadScore value={lead.score} />
                          <span className="text-[10px] tabular text-muted">{formatBdt(lead.valueBdt, { compact: true })}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-border pt-1.5">
                          <div className="flex gap-0.5">
                            <button
                              onClick={() => move(lead, -1)}
                              disabled={boardStages.indexOf(stage) === 0}
                              className="rounded p-0.5 text-muted-2 hover:bg-surface-2 hover:text-foreground disabled:opacity-30"
                              aria-label={`Move ${lead.name} back a stage`}
                            >
                              <ChevronLeft className="size-3.5" />
                            </button>
                            <button
                              onClick={() => move(lead, 1)}
                              disabled={boardStages.indexOf(stage) === boardStages.length - 1}
                              className="rounded p-0.5 text-muted-2 hover:bg-surface-2 hover:text-foreground disabled:opacity-30"
                              aria-label={`Move ${lead.name} forward a stage`}
                            >
                              <ChevronRight className="size-3.5" />
                            </button>
                          </div>
                          <span className="truncate text-[9.5px] text-muted-2">{lead.source}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                  {items.length === 0 && (
                    <li className="rounded-lg border border-dashed border-border px-2 py-6 text-center text-[10px] text-muted-2">
                      Drop a lead here
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardHeader title="Pipeline table" subtitle="Same records, sortable. Click a row to open it." />
          <DataTable data={leads} columns={columns} pageSize={15} dense onRowClick={setActiveLead} />
        </Card>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader compact title="How moves are governed" subtitle="Nothing jumps a stage silently." />
          <CardBody className="pt-3 text-[11px] leading-4 text-muted">
            A move to <span className="font-medium text-foreground">Proposal</span> requires a priced scope. A move to{" "}
            <span className="font-medium text-foreground">Negotiation</span> needs a discount decision on record. The agent
            cannot move a lead to <span className="font-medium text-foreground">Converted</span> — only a human can.
          </CardBody>
        </Card>
        <Card>
          <CardHeader compact title="Velocity" subtitle="Median days per stage." />
          <CardBody className="pt-3 space-y-1.5">
            {[
              { stage: "New → Contacted", days: "0.4" },
              { stage: "Contacted → Qualified", days: "2.1" },
              { stage: "Qualified → Consultation", days: "3.6" },
              { stage: "Consultation → Proposal", days: "4.8" },
              { stage: "Proposal → Won", days: "11.2" },
            ].map((row) => (
              <div key={row.stage} className="flex items-center justify-between text-[10.5px]">
                <span className="text-muted">{row.stage}</span>
                <span className="tabular">{row.days}d</span>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader compact title="Bottleneck" subtitle="Where deals sit longest." />
          <CardBody className="pt-3">
            <p className="text-[20px] font-semibold">11.2 days</p>
            <p className="mt-0.5 text-[10.5px] text-muted-2">Proposal → Won is the slowest transition.</p>
            <Button
              size="xs"
              variant="secondary"
              className="mt-2"
              iconRight={<ArrowRight className="size-3" />}
              onClick={() => push({ title: "Review queued", description: "The sales analyst will draft a proposal follow-up plan. Nothing is sent automatically.", variant: "info" })}
            >
              Ask the analyst
            </Button>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Pipeline state is demo data held in this browser. Dragging cards and arrow buttons move leads locally; no CRM webhook
        fires and no customer is notified.
      </ProvenanceNote>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
