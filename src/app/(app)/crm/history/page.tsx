"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, History, MessageSquare, Phone, Target, Users } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { SearchInput, Select } from "@/components/ui/form";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { conversationsSeed, leadsSeed } from "@/lib/data/crm";
import { callsSeed } from "@/lib/data/voice";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type EventType = "message" | "call" | "lead";

interface TimelineEvent {
  id: string;
  type: EventType;
  customer: string;
  title: string;
  detail: string;
  at: string;
  meta: string;
  tone: "success" | "primary" | "warning" | "danger" | "neutral";
}

const typeMeta: Record<EventType, { label: string; icon: typeof MessageSquare }> = {
  message: { label: "Messages", icon: MessageSquare },
  call: { label: "Calls", icon: Phone },
  lead: { label: "Lead stage", icon: Target },
};

export default function CrmHistoryPage() {
  const [filter, setFilter] = useState<"all" | EventType>("all");
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const [query, setQuery] = useState("");

  const events = useMemo<TimelineEvent[]>(() => {
    const list: TimelineEvent[] = [];

    conversationsSeed.forEach((thread) => {
      list.push({
        id: `EV-C-${thread.id}`,
        type: "message",
        customer: thread.customerName,
        title: `${thread.topic} · ${thread.channel}`,
        detail: thread.preview,
        at: thread.lastMessageAt,
        meta: `${thread.messages.length} messages · ${thread.status.replace("_", " ")}`,
        tone: thread.sentiment === "positive" ? "success" : thread.sentiment === "negative" ? "danger" : "neutral",
      });
    });

    callsSeed.forEach((call) => {
      list.push({
        id: `EV-K-${call.id}`,
        type: "call",
        customer: call.customerName,
        title: `${call.direction === "inbound" ? "Inbound" : "Outbound"} call · ${call.outcome}`,
        detail: call.summary,
        at: call.startedAt,
        meta: `${call.agentSlug} · ${call.consent ? "consented" : "no recording"}`,
        tone: call.sentiment === "positive" ? "success" : call.sentiment === "negative" ? "danger" : "neutral",
      });
    });

    leadsSeed.forEach((lead) => {
      list.push({
        id: `EV-L-${lead.id}`,
        type: "lead",
        customer: lead.name,
        title: `Lead moved to ${lead.stage}`,
        detail: lead.requirement,
        at: lead.lastTouchAt,
        meta: `${lead.id} · score ${lead.score} · ${formatBdt(lead.valueBdt, { compact: true })}`,
        tone: lead.stage === "converted" ? "success" : lead.stage === "lost" ? "danger" : "primary",
      });
    });

    return list.sort((a, b) => b.at.localeCompare(a.at));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = range === "all" ? 0 : Date.now() - Number(range) * 86_400_000;
    return events.filter((event) => {
      if (filter !== "all" && event.type !== filter) return false;
      if (cutoff && new Date(event.at).getTime() < cutoff) return false;
      if (!q) return true;
      return (
        event.customer.toLowerCase().includes(q) ||
        event.title.toLowerCase().includes(q) ||
        event.detail.toLowerCase().includes(q)
      );
    });
  }, [events, filter, range, query]);

  const counts = useMemo(
    () => ({
      all: events.length,
      message: events.filter((event) => event.type === "message").length,
      call: events.filter((event) => event.type === "call").length,
      lead: events.filter((event) => event.type === "lead").length,
    }),
    [events],
  );

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <History className="size-3" /> CRM / history
          </>
        }
        title="Interaction timeline"
        description="Every message, call and stage change, newest first. This is the raw trail the agents read before deciding what to do next."
        meta={
          <>
            <Badge tone="primary">{filtered.length} events</Badge>
            <Badge tone="outline">{range === "all" ? "All time" : `Last ${range} days`}</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<CalendarClock className="size-3.5" />}
            onClick={() =>
              downloadCsv(
                "rongdhonu-interaction-history",
                filtered.map((event) => ({
                  id: event.id,
                  type: event.type,
                  customer: event.customer,
                  title: event.title,
                  detail: event.detail,
                  at: event.at,
                  meta: event.meta,
                })),
              )
            }
          >
            Export
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Total events", value: counts.all, icon: <History className="size-3.5" /> },
          { label: "Messages", value: counts.message, icon: <MessageSquare className="size-3.5" /> },
          { label: "Calls", value: counts.call, icon: <Phone className="size-3.5" /> },
          { label: "Lead changes", value: counts.lead, icon: <Target className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">
              {item.icon}
            </span>
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">{item.label}</p>
              <p className="text-[18px] font-semibold tabular">{item.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Activity stream"
          subtitle="Filter by kind, window or customer."
          icon={<Users className="size-4" />}
          actions={
            <Tabs
              value={range}
              onValueChange={setRange}
              size="sm"
              tabs={[
                { id: "7", label: "7 days" },
                { id: "30", label: "30 days" },
                { id: "all", label: "All" },
              ]}
            />
          }
        />
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <Tabs
            value={filter}
            onValueChange={setFilter}
            size="sm"
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "message", label: "Messages", count: counts.message },
              { id: "call", label: "Calls", count: counts.call },
              { id: "lead", label: "Lead changes", count: counts.lead },
            ]}
          />
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search customer, topic or detail..." className="w-72" />
          <Select value={range} onChange={(event) => setRange(event.target.value as typeof range)} className="h-8 w-28 text-[12px]">
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="all">All time</option>
          </Select>
        </div>

        <CardBody className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <History className="size-5 text-muted-2" />
              <p className="text-[13px] font-medium">No events in this window</p>
              <p className="max-w-sm text-[12px] text-muted">Widen the date range or clear the search to see more activity.</p>
            </div>
          ) : (
            <ol className="relative">
              {filtered.slice(0, 60).map((event, index) => {
                const Icon = typeMeta[event.type].icon;
                return (
                  <li key={event.id} className="relative flex gap-3 border-b border-border/70 px-5 py-3.5 last:border-0">
                    <div className="relative flex flex-col items-center">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                          event.tone === "success" && "border-success/30 bg-success-soft text-success",
                          event.tone === "danger" && "border-danger/30 bg-danger-soft text-danger",
                          event.tone === "primary" && "border-primary/30 bg-primary-soft text-primary",
                          event.tone === "warning" && "border-warning/30 bg-warning-soft text-warning",
                          event.tone === "neutral" && "border-border bg-surface-2 text-muted",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      {index < Math.min(filtered.length, 60) - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar name={event.customer} size={20} />
                          <span className="text-[12px] font-medium">{event.customer}</span>
                          <Badge tone={event.tone}>{typeMeta[event.type].label}</Badge>
                        </div>
                        <span className="text-[10.5px] text-muted-2">{relativeTime(event.at)}</span>
                      </div>
                      <p className="mt-1 text-[12.5px]">{event.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted">{event.detail}</p>
                      <p className="mt-1 text-[10.5px] text-muted-2">{event.meta}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </CardBody>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Busiest days" subtitle="Event volume keeps the agents grounded." icon={<CalendarClock className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px]">
            {Object.entries(
              events.reduce<Record<string, number>>((acc, event) => {
                const day = formatDate(event.at, { short: true });
                acc[day] = (acc[day] ?? 0) + 1;
                return acc;
              }, {}),
            )
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map(([day, count]) => (
                <div key={day} className="flex items-center justify-between">
                  <span className="text-muted">{day}</span>
                  <span className="tabular font-medium">{count} events</span>
                </div>
              ))}
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Retention of the trail" subtitle="How far back this workspace can recall." icon={<History className="size-4" />} />
          <CardBody className="text-[11.5px] leading-5 text-muted">
            The demo ship keeps the most recent interaction per customer across every channel. In production, the full
            message, call and project trail is retained for 24 months, then archived with the same tenant isolation and
            access controls. Opening a customer profile or a{" "}
            <Link href="/inbox" className="text-primary hover:underline">
              conversation
            </Link>{" "}
            shows how the history joins up.
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        This timeline is assembled from seeded demo fixtures (conversations, calls and leads). No live channel or
        telephony provider was queried, and no message was sent.
      </ProvenanceNote>
    </>
  );
}
