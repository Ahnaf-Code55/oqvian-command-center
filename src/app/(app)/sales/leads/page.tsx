"use client";

import { useMemo, useState } from "react";
import { Download, Filter, Search, Target, Users } from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput, Select } from "@/components/ui/form";
import { AddLeadButton } from "@/components/domain/add-lead";
import { LeadDetailSheet, LeadScore, LeadStageBadge } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore } from "@/lib/store";
import { leadStageLabels, leadStageOrder } from "@/lib/data/crm";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, relativeTime } from "@/lib/format";
import type { Lead } from "@/lib/types";

type StageFilter = "all" | Lead["stage"];

export default function LeadsPage() {
  const { leads } = useAppStore();
  const [stage, setStage] = useState<StageFilter>("all");
  const [source, setSource] = useState<"all" | Lead["source"]>("all");
  const [minScore, setMinScore] = useState("0");
  const [query, setQuery] = useState("");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stage !== "all" && lead.stage !== stage) return false;
      if (source !== "all" && lead.source !== source) return false;
      if (lead.score < Number(minScore)) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.id.toLowerCase().includes(q) ||
        lead.requirement.toLowerCase().includes(q) ||
        lead.location.toLowerCase().includes(q) ||
        lead.phone.includes(q) ||
        lead.tags.join(" ").toLowerCase().includes(q)
      );
    });
  }, [leads, stage, source, minScore, query]);

  const totalValue = filtered.reduce((sum, lead) => sum + lead.valueBdt, 0);

  const columns: Column<Lead>[] = [
    {
      id: "name",
      header: "Lead",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.location}</p>
        </div>
      ),
      accessor: (row) => row.name,
    },
    {
      id: "requirement",
      header: "Requirement",
      cell: (row) => <span className="line-clamp-1 text-[11.5px] text-muted">{row.requirement}</span>,
      accessor: (row) => row.requirement,
    },
    {
      id: "source",
      header: "Source",
      width: "100px",
      cell: (row) => <Badge tone="outline">{row.source}</Badge>,
      accessor: (row) => row.source,
    },
    {
      id: "score",
      header: "Score",
      width: "105px",
      cell: (row) => <LeadScore value={row.score} />,
      accessor: (row) => row.score,
    },
    {
      id: "stage",
      header: "Stage",
      width: "135px",
      cell: (row) => <LeadStageBadge stage={row.stage} />,
      accessor: (row) => row.stage,
    },
    {
      id: "value",
      header: "Value",
      align: "right",
      width: "95px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.valueBdt, { compact: true })}</span>,
      accessor: (row) => row.valueBdt,
    },
    {
      id: "touch",
      header: "Last touch",
      align: "right",
      width: "100px",
      cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.lastTouchAt)}</span>,
      accessor: (row) => row.lastTouchAt,
    },
    {
      id: "followUp",
      header: "Follow-up",
      align: "right",
      width: "105px",
      cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.followUpAt, { short: true })}</span>,
      accessor: (row) => row.followUpAt,
    },
  ];

  const stageTabs = [
    { id: "all" as const, label: "All", count: leads.length },
    ...leadStageOrder.map((item) => ({
      id: item,
      label: leadStageLabels[item],
      count: leads.filter((lead) => lead.stage === item).length,
    })),
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Users className="size-3" /> Sales / leads
          </>
        }
        title="Leads"
        description="Every enquiry with a consent record, a score and an owner. Filters apply instantly; the table sorts on any column."
        meta={
          <>
            <Badge tone="primary">{filtered.length} shown</Badge>
            <Badge tone="outline">{formatBdt(totalValue, { compact: true })} combined value</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() =>
                downloadCsv(
                  "rongdhonu-leads",
                  filtered.map((lead) => ({
                    id: lead.id,
                    name: lead.name,
                    phone: lead.phone,
                    location: lead.location,
                    requirement: lead.requirement,
                    score: lead.score,
                    stage: lead.stage,
                    value_bdt: lead.valueBdt,
                    source: lead.source,
                    consent: lead.consent,
                    follow_up_at: lead.followUpAt,
                  })),
                )
              }
            >
              Export
            </Button>
            <AddLeadButton />
          </>
        }
      />

      <Card>
        <CardHeader title="Lead register" subtitle="Click a row to open the full record." icon={<Target className="size-4" />} />
        <div className="border-b border-border px-4 py-3">
          <Tabs value={stage} onValueChange={setStage} size="sm" tabs={stageTabs} className="flex-wrap" />
        </div>
        <DataTable
          data={filtered}
          columns={columns}
          pageSize={12}
          dense
          onRowClick={setActiveLead}
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search name, requirement, area or tag…" className="w-64" />
              <Select value={source} onChange={(event) => setSource(event.target.value as typeof source)} className="h-8 w-32 text-[12px]">
                <option value="all">All sources</option>
                {["Messenger", "Instagram", "WhatsApp", "Facebook", "Website", "Phone", "Referral"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </Select>
              <Select value={minScore} onChange={(event) => setMinScore(event.target.value)} className="h-8 w-36 text-[12px]">
                <option value="0">Any score</option>
                <option value="60">Score ≥ 60</option>
                <option value="70">Score ≥ 70</option>
                <option value="80">Score ≥ 80</option>
                <option value="90">Score ≥ 90</option>
              </Select>
              <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                <Filter className="size-3" /> {filtered.length} of {leads.length}
              </span>
            </div>
          }
          emptyTitle="No leads match those filters"
          emptyDescription="Clear the search or widen the stage, source or score filter. You can also add a lead by hand."
        />
      </Card>

      <ProvenanceNote className="mt-4">
        The lead register is seeded demo data. Telephone numbers are fictional; do not call them. Filters, sorting and stage
        changes work locally and are stored in this browser.
      </ProvenanceNote>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
