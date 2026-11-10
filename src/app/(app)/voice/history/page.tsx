"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Headphones, PhoneCall } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput, Select } from "@/components/ui/form";
import { CallDetailSheet } from "@/components/domain/call-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { callsSeed } from "@/lib/data/voice";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, formatDuration, formatPhone } from "@/lib/format";
import { useToast } from "@/lib/store";
import type { Call } from "@/lib/types";

const statusTone: Record<Call["status"], "success" | "danger" | "primary" | "accent" | "warning"> = {
  completed: "success",
  missed: "danger",
  in_progress: "primary",
  transferred: "accent",
  failed: "warning",
};

export default function VoiceHistoryPage() {
  const { push } = useToast();
  const [direction, setDirection] = useState<"all" | Call["direction"]>("all");
  const [status, setStatus] = useState<"all" | Call["status"]>("all");
  const [locale, setLocale] = useState<"all" | "bn" | "en">("all");
  const [query, setQuery] = useState("");
  const [activeCall, setActiveCall] = useState<Call | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return callsSeed.filter((call) => {
      if (direction !== "all" && call.direction !== direction) return false;
      if (status !== "all" && call.status !== status) return false;
      if (locale !== "all" && call.locale !== locale) return false;
      if (!q) return true;
      return (
        call.customerName.toLowerCase().includes(q) ||
        call.id.toLowerCase().includes(q) ||
        call.outcome.toLowerCase().includes(q) ||
        call.from.includes(q) ||
        call.to.includes(q)
      );
    });
  }, [direction, status, locale, query]);

  const totals = useMemo(() => {
    const duration = filtered.reduce((sum, call) => sum + call.durationSec, 0);
    const cost = filtered.reduce((sum, call) => sum + call.costBdt, 0);
    const consented = filtered.filter((call) => call.consent).length;
    return { duration, cost, consented };
  }, [filtered]);

  const columns: Column<Call>[] = [
    {
      id: "id",
      header: "Call",
      width: "150px",
      cell: (row) => (
        <div>
          <p className="font-mono text-[11.5px]">{row.id}</p>
          <p className="text-[10px] text-muted-2">{formatDate(row.startedAt, { time: true, short: true })}</p>
        </div>
      ),
      accessor: (row) => row.id,
    },
    {
      id: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.customerName}</p>
          <p className="font-mono text-[10px] text-muted-2">{formatPhone(row.from)}</p>
        </div>
      ),
      accessor: (row) => row.customerName,
    },
    {
      id: "direction",
      header: "Direction",
      width: "100px",
      cell: (row) => <Badge tone={row.direction === "inbound" ? "primary" : "accent"}>{row.direction}</Badge>,
      accessor: (row) => row.direction,
    },
    {
      id: "outcome",
      header: "Outcome",
      cell: (row) => <span className="text-[11.5px] text-muted">{row.outcome}</span>,
      accessor: (row) => row.outcome,
    },
    {
      id: "locale",
      header: "Language",
      width: "90px",
      cell: (row) => <span className="text-[11px] text-muted">{row.locale === "bn" ? "বাংলা" : "English"}</span>,
      accessor: (row) => row.locale,
    },
    {
      id: "duration",
      header: "Duration",
      align: "right",
      width: "85px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.durationSec ? formatDuration(row.durationSec) : "—"}</span>,
      accessor: (row) => row.durationSec,
    },
    {
      id: "cost",
      header: "Cost",
      align: "right",
      width: "80px",
      cell: (row) => <span className="tabular text-[11.5px] text-muted">{formatBdt(row.costBdt, { precise: true })}</span>,
      accessor: (row) => row.costBdt,
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      width: "110px",
      cell: (row) => <Badge tone={statusTone[row.status]}>{row.status.replace("_", " ")}</Badge>,
      accessor: (row) => row.status,
    },
  ];

  const exportCsv = () => {
    downloadCsv(
      "rongdhonu-call-history",
      filtered.map((call) => ({
        id: call.id,
        direction: call.direction,
        customer: call.customerName,
        from: call.from,
        to: call.to,
        status: call.status,
        outcome: call.outcome,
        duration_sec: call.durationSec,
        locale: call.locale,
        consent: call.consent,
        sentiment: call.sentiment,
        cost_bdt: call.costBdt,
        started_at: call.startedAt,
      })),
    );
    push({ title: "Call history exported", description: `${filtered.length} calls written to CSV.`, variant: "success" });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Headphones className="size-3" /> Voice / history
          </>
        }
        title="Call history"
        description="Every inbound and outbound call, with outcome, cost, consent state and transcript. Filter by direction, status or language."
        meta={
          <>
            <Badge tone="outline">{callsSeed.length} calls in the demo window</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Link href="/voice">
              <Button size="sm" variant="ghost" icon={<ArrowLeft className="size-3.5" />}>Back to voice</Button>
            </Link>
            <Button size="sm" variant="secondary" icon={<Download className="size-3.5" />} onClick={exportCsv}>
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Calls shown", value: String(filtered.length), hint: `${totals.consented} with recording consent` },
          { label: "Talk time", value: formatDuration(totals.duration), hint: "Sum of connected calls" },
          { label: "Voice spend", value: formatBdt(totals.cost), hint: "Demo provider rates" },
          { label: "Missing consent", value: String(filtered.length - totals.consented), hint: "Transcripts withheld" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[20px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_260px]">
        <Card>
          <CardHeader title="All calls" subtitle="Click any row to open the transcript." icon={<PhoneCall className="size-4" />} />
          <DataTable
            data={filtered}
            columns={columns}
            pageSize={12}
            dense
            onRowClick={setActiveCall}
            toolbar={
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput value={query} onValueChange={setQuery} placeholder="Search name, ID, outcome or number…" className="w-64" />
                <Select value={direction} onChange={(event) => setDirection(event.target.value as typeof direction)} className="h-8 w-32 text-[12px]">
                  <option value="all">All directions</option>
                  <option value="inbound">Inbound</option>
                  <option value="outbound">Outbound</option>
                </Select>
                <Select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="h-8 w-32 text-[12px]">
                  <option value="all">All statuses</option>
                  <option value="completed">Completed</option>
                  <option value="transferred">Transferred</option>
                  <option value="missed">Missed</option>
                  <option value="failed">Failed</option>
                </Select>
                <Tabs
                  value={locale}
                  onValueChange={setLocale}
                  size="sm"
                  tabs={[
                    { id: "all", label: "Any" },
                    { id: "bn", label: "বাংলা" },
                    { id: "en", label: "EN" },
                  ]}
                />
              </div>
            }
            emptyTitle="No calls match those filters"
            emptyDescription="Clear the search or widen the direction, status or language filters."
          />
        </Card>

        <Card>
          <CardHeader title="How to read this" subtitle="Definitions behind the table." />
          <CardBody className="space-y-3 text-[11px] leading-4 text-muted">
            <div>
              <p className="font-medium text-foreground">Transferred</p>
              <p>The AI handed the live call to a named human. The transcript stops at the handover.</p>
            </div>
            <div>
              <p className="font-medium text-foreground">Missed</p>
              <p>Arrived outside the answering window or the customer hung up before pickup. An SMS is queued.</p>
            </div>
            <div>
              <p className="font-medium text-foreground">Failed</p>
              <p>A provider or media-stream error. These are simulated in demo mode to exercise the fallback path.</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2.5">
              <p className="font-medium text-foreground">Consent</p>
              <p className="mt-0.5">If consent is missing, the call still happens but audio and transcript are suppressed.</p>
            </div>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Call records are seeded demo fixtures. No telephone number was dialled, no audio was recorded, and the cost figures are
        illustrative rather than billed.
      </ProvenanceNote>

      <CallDetailSheet call={activeCall} open={Boolean(activeCall)} onClose={() => setActiveCall(null)} />
    </>
  );
}
