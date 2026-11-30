"use client";

import { memo, startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Pause, Play, Radio, Search } from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { SearchInput, Select } from "@/components/ui/form";
import { Tabs } from "@/components/ui/overlay";
import { activitySeed } from "@/lib/data/ops";
import { formatDate, formatTime, relativeTime } from "@/lib/format";
import { departments } from "@/lib/data/agents";
import { downloadCsv } from "@/lib/export";
import { useToast } from "@/lib/store";
import { StatusIcon, SourceTag, ProvenanceNote } from "@/components/domain/bits";
import { cn } from "@/lib/utils";
import type { ActivityEvent } from "@/lib/types";

const pool: { agentName: string; agentSlug: string; department: ActivityEvent["department"]; action: string; target: string; href: string }[] = [
  { agentName: "Messenger Support Agent", agentSlug: "messenger-support", department: "support", action: "Answered a Messenger enquiry in Bangla", target: "Nusrat Jahan · warranty question", href: "/inbox" },
  { agentName: "Social Media Publisher", agentSlug: "social-publisher", department: "marketing", action: "Checked the publishing queue", target: "2 posts due at 20:00 BST", href: "/marketing/queue" },
  { agentName: "Lead Qualification Agent", agentSlug: "lead-qualification", department: "sales", action: "Scored a new lead 78", target: "Sharmin Akter · kids room", href: "/sales/qualification" },
  { agentName: "Comment Management Agent", agentSlug: "comment-management", department: "community", action: "Replied to 6 comments", target: "Modular kitchen post", href: "/marketing/community" },
  { agentName: "Call Analysis Agent", agentSlug: "call-analysis", department: "voice", action: "Summarised an inbound call", target: "Rafiqul Islam · 4m 12s", href: "/voice/history" },
  { agentName: "Campaign Analyst", agentSlug: "campaign-analyst", department: "advertising", action: "Read campaign insights", target: "CMP-903 · last 24 hours", href: "/ads/analytics" },
];

const TODAY_SHORT = formatDate(new Date().toISOString(), { short: true });

const ActivityEventRow = memo(function ActivityEventRow({ event }: { event: ActivityEvent }) {
  return (
    <li>
      <Link href={event.href} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2/50">
        <span className="relative mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface">
          <Activity className="size-3.5 text-muted-2" />
          <span className="absolute -bottom-0.5 -right-0.5">
            <StatusIcon status={event.status === "success" ? "success" : event.status === "failed" ? "failed" : event.status === "running" ? "queued" : "partial"} className="size-3 rounded-full bg-card" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="text-[12px] font-medium text-foreground">{event.agentName}</span>
            <Badge tone="outline" className="capitalize">{event.department}</Badge>
            {event.status === "awaiting_approval" && <Badge tone="accent">Awaiting approval</Badge>}
            {event.status === "failed" && <Badge tone="danger">Failed</Badge>}
          </span>
          <span className="mt-0.5 block text-[11.5px] text-muted">{event.action}</span>
          <span className="mt-0.5 block font-mono text-[10px] text-muted-2">{event.target}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[10px] text-muted-2">{relativeTime(event.at)}</span>
          <span className="block text-[9.5px] text-muted-2">{formatTime(event.at)}</span>
        </span>
        <ArrowRight className="mt-1 size-3.5 shrink-0 text-muted-2" />
      </Link>
    </li>
  );
});

export default function ActivityPage() {
  const { push } = useToast();
  const [live, setLive] = useState(true);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<"all" | "success" | "failed" | "pending">("all");
  const [generated, setGenerated] = useState<ActivityEvent[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => startTransition(() => setShowAll(true)));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const event: ActivityEvent = {
        id: `AE-L${Date.now()}`,
        agentSlug: pick.agentSlug,
        agentName: pick.agentName,
        department: pick.department,
        action: pick.action,
        target: pick.target,
        at: new Date().toISOString(),
        status: "success",
        href: pick.href,
      };
      setGenerated((prev) => [event, ...prev].slice(0, 12));
    }, 7000);
    return () => clearInterval(timer);
  }, [live]);

  const events = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const all = generated.length ? [...generated, ...activitySeed] : activitySeed;
    return all.filter((event) => {
      if (department !== "all" && event.department !== department) return false;
      if (status === "success" && event.status !== "success") return false;
      if (status === "failed" && event.status !== "failed") return false;
      if (status === "pending" && event.status === "success") return false;
      if (q) {
        const text = `${event.agentName} ${event.action} ${event.target}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [generated, department, status, deferredQuery]);

  const groups = useMemo(() => {
    const visible = showAll ? events : events.slice(0, 8);
    const map = new Map<string, ActivityEvent[]>();
    visible.forEach((event) => {
      const key = formatDate(event.at, { short: true });
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    });
    return [...map.entries()];
  }, [events, showAll]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Radio className={cn("size-3 text-success", live && "live-dot")} />
            {live ? "Streaming events" : "Stream paused"}
          </>
        }
        title="AI activity feed"
        description="A chronological record of every action your workforce takes — what it did, which record it touched, and whether it succeeded, failed or is waiting for a human."
        actions={
          <>
            <Button
              size="sm"
              variant={live ? "secondary" : "primary"}
              icon={live ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              onClick={() => {
                setLive((value) => !value);
                push({
                  title: live ? "Live stream paused" : "Live stream resumed",
                  description: live ? "New events stop arriving until you resume." : "Events will arrive every 7 seconds.",
                  variant: "info",
                });
              }}
            >
              {live ? "Pause" : "Resume"}
            </Button>
            <Button
              size="sm"
              icon={<ArrowRight className="size-3.5" />}
              onClick={() => {
                downloadCsv("ai-activity-feed", events.map((event) => ({
                  id: event.id,
                  agent: event.agentName,
                  department: event.department,
                  action: event.action,
                  target: event.target,
                  status: event.status,
                  at: event.at,
                })));
                push({ title: "Feed exported", description: `${events.length} events written to CSV.`, variant: "success" });
              }}
            >
              Export
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-border px-4 py-3 lg:flex-row lg:items-center">
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search agent, action or record…" className="lg:w-[320px]" />
          <Tabs
            value={status}
            onValueChange={setStatus}
            size="sm"
            tabs={[
              { id: "all", label: "All events", count: events.length },
              { id: "success", label: "Succeeded" },
              { id: "pending", label: "Needs human" },
              { id: "failed", label: "Failed" },
            ]}
          />
          <div className="lg:ml-auto lg:w-[190px]">
            <Select value={department} onChange={(event) => setDepartment(event.target.value)} className="h-8 text-[12px]">
              <option value="all">All departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="divide-y divide-border">
          {groups.map(([day, items]) => (
            <section key={day}>
              <header className="flex items-center justify-between bg-surface-2/40 px-4 py-1.5">
                <span className="text-[10px] font-medium text-muted-2">
                  {day === TODAY_SHORT ? "Today" : day}
                </span>
                <span className="text-[10px] text-muted-2">{items.length} events</span>
              </header>
              <ul>
                {items.map((event) => (
                  <ActivityEventRow key={event.id} event={event} />
                ))}
              </ul>
            </section>
          ))}
          {events.length === 0 && (
            <div className="px-4 py-16 text-center">
              <Search className="mx-auto size-5 text-muted-2" />
              <p className="mt-2 text-[12.5px] font-medium">No events match those filters</p>
              <p className="mt-0.5 text-[11px] text-muted">Clear the search or choose another department.</p>
            </div>
          )}
        </div>
        <div className="border-t border-border px-4 py-2.5">
          <ProvenanceNote>
            Feed entries are deterministic demo fixtures plus simulated arrivals. A production feed is
            append-only and signed by the workflow engine; this page never fabricates a live API result.
          </ProvenanceNote>
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Events today", value: activitySeed.length + generated.length, hint: "Across 7 departments" },
          { label: "Human interventions", value: 4, hint: "3 approvals · 1 takeover" },
          { label: "Median task duration", value: "6.4s", hint: "Excluding long-form content" },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] text-muted-2">{stat.label}</p>
              <SourceTag source="demo" />
            </div>
            <p className="mt-1.5 text-[20px] font-medium tabular">{stat.value}</p>
            <p className="text-[10.5px] text-muted-2">{stat.hint}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
