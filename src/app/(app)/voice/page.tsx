"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Headphones,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { Card, CardBody, CardHeader, Delta, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { AreaTrend } from "@/components/charts/charts";
import { CallDetailSheet, VoiceGuardrails } from "@/components/domain/call-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { callsSeed, voiceStats } from "@/lib/data/voice";
import { formatBdt, formatDuration, formatNumber, relativeTime } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { Call } from "@/lib/types";

const volumeSeries = (() => {
  const rnd = seeded(91);
  return Array.from({ length: 14 }, (_, index) => {
    const inbound = Math.round(8 + rnd() * 9);
    const outbound = Math.round(2 + rnd() * 5);
    return {
      day: `D${index + 1}`,
      inbound,
      outbound,
      appointments: Math.round(rnd() * 5),
    };
  });
})();

const statusTone: Record<Call["status"], "success" | "danger" | "primary" | "accent" | "warning"> = {
  completed: "success",
  missed: "danger",
  in_progress: "primary",
  transferred: "accent",
  failed: "warning",
};

export default function VoicePage() {
  const [range, setRange] = useState<"today" | "week">("today");
  const [activeCall, setActiveCall] = useState<Call | null>(null);

  const columns: Column<Call>[] = useMemo(
    () => [
      {
        id: "caller",
        header: "Caller",
        cell: (row) => (
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full border border-border bg-surface-2 text-muted">
              {row.direction === "inbound" ? <PhoneIncoming className="size-3" /> : <PhoneOutgoing className="size-3" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{row.customerName}</p>
              <p className="text-[10px] text-muted-2">{row.id} · {row.locale === "bn" ? "বাংলা" : "English"}</p>
            </div>
          </div>
        ),
        accessor: (row) => row.customerName,
      },
      {
        id: "outcome",
        header: "Outcome",
        cell: (row) => <span className="text-[11.5px] text-muted">{row.outcome}</span>,
        accessor: (row) => row.outcome,
      },
      {
        id: "duration",
        header: "Duration",
        align: "right",
        width: "90px",
        cell: (row) => <span className="tabular text-[11.5px]">{row.durationSec ? formatDuration(row.durationSec) : "—"}</span>,
        accessor: (row) => row.durationSec,
      },
      {
        id: "status",
        header: "Status",
        align: "right",
        width: "110px",
        cell: (row) => <Badge tone={statusTone[row.status]}>{row.status.replace("_", " ")}</Badge>,
        accessor: (row) => row.status,
      },
      {
        id: "when",
        header: "When",
        align: "right",
        width: "100px",
        cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.startedAt)}</span>,
        accessor: (row) => row.startedAt,
      },
    ],
    [],
  );

  const stats = range === "today" ? voiceStats : { ...voiceStats, callsToday: 124, inboundToday: 88, outboundToday: 36, answeredToday: 113, missedToday: 11, appointmentsToday: 19, costTodayBdt: 512.4 };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Headphones className="size-3" /> Department / voice
          </>
        }
        title="Voice AI"
        description="A Bangla-first receptionist that answers, qualifies and books. Every outbound call needs consent; refunds, discounts and delivery promises are handed to a human."
        meta={
          <>
            <Badge tone="warning" dot>Provider in demo mode</Badge>
            <Badge tone="outline">Bangla + English</Badge>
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
                { id: "today", label: "Today" },
                { id: "week", label: "7 days" },
              ]}
            />
            <Link href="/voice/history">
              <Button size="sm" variant="secondary" iconRight={<ArrowRight className="size-3.5" />}>
                Call history
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Calls handled", value: formatNumber(stats.callsToday), hint: `${stats.inboundToday} in · ${stats.outboundToday} out`, icon: <PhoneCall className="size-3.5" /> },
          { label: "Answered", value: String(stats.answeredToday), hint: `${Math.round((stats.answeredToday / stats.callsToday) * 100)}% answer rate`, icon: <PhoneIncoming className="size-3.5" /> },
          { label: "Missed", value: String(stats.missedToday), hint: "SMS follow-up queued", icon: <PhoneMissed className="size-3.5" /> },
          { label: "Appointments", value: String(stats.appointmentsToday), hint: `${voiceStats.conversionRate}% booked from calls`, icon: <CalendarCheck className="size-3.5" /> },
          { label: "Voice cost", value: formatBdt(stats.costTodayBdt), hint: "At demo provider rates", icon: <Timer className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="text-muted-2">{item.icon}</span>
                {item.label}
              </span>
              {item.label === "Calls handled" && <Delta value={6.2} />}
            </div>
            <p className="mt-2 text-[21px] font-semibold tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card>
          <CardHeader
            title="Call volume"
            subtitle="Last fourteen days. Inbound enquiries vs consented outbound follow-ups."
            icon={<PhoneCall className="size-4" />}
            actions={<SourceTag source="demo" />}
          />
          <CardBody>
            <AreaTrend
              data={volumeSeries}
              xKey="day"
              height={250}
              series={[
                { key: "inbound", label: "Inbound", color: "var(--chart-1)" },
                { key: "outbound", label: "Outbound", color: "var(--chart-3)" },
                { key: "appointments", label: "Appointments", color: "var(--chart-2)" },
              ]}
              fmt={(value) => formatNumber(value)}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Provider readiness" subtitle="What works today, and what needs a live account." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-3">
            <div className="space-y-2">
              {voiceStats.numbers.map((number) => (
                <div key={number.label} className="rounded-lg border border-border bg-surface p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium">{number.label}</span>
                    <Badge tone={number.status === "demo" ? "outline" : "neutral"}>{number.status === "demo" ? "Demo" : "Not configured"}</Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">{number.number}</p>
                  <p className="text-[10px] text-muted-2">{number.purpose}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-border pt-3 text-[11px]">
              {[
                { label: "Bangla speech-to-speech", status: "Needs provider verification" },
                { label: "English speech-to-speech", status: "Needs provider verification" },
                { label: "Bangladesh number porting", status: "Needs provider verification" },
                { label: "Call recording", status: "Consent-gated" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2">
                  <span className="text-muted">{row.label}</span>
                  <span className="text-[10px] text-warning">{row.status}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] leading-4 text-muted-2">
              Until a provider is connected, no PSTN call is placed or received. Everything on this page is simulated.
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card>
          <CardHeader
            title="Recent calls"
            subtitle="Click a call to read the summary and transcript."
            icon={<Headphones className="size-4" />}
            actions={
              <Link href="/voice/history" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                All calls <ArrowRight className="size-3" />
              </Link>
            }
          />
          <DataTable data={callsSeed.slice(0, 8)} columns={columns} pageSize={8} dense onRowClick={setActiveCall} />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Answer quality" subtitle="Sampled by the QA agent this week." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-3">
              {[
                { label: "Disclosure read correctly", value: 100, tone: "success" as const },
                { label: "Budget captured", value: 92, tone: "success" as const },
                { label: "Appointment confirmed", value: 88, tone: "primary" as const },
                { label: "Escalated when required", value: 100, tone: "success" as const },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-muted">{row.label}</span>
                    <span className="tabular">{row.value}%</span>
                  </div>
                  <Progress value={row.value} tone={row.tone} height={5} />
                </div>
              ))}
            </CardBody>
          </Card>
          <VoiceGuardrails />
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Calls, recordings and transcripts are seeded demo fixtures. No telephony provider is connected, no number is dialled,
        and no customer consent record exists outside this browser.
      </ProvenanceNote>

      <CallDetailSheet call={activeCall} open={Boolean(activeCall)} onClose={() => setActiveCall(null)} />
    </>
  );
}
