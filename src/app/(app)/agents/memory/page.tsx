"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  BrainCircuit,
  Database,
  Layers,
  Pin,
  PinOff,
  Search,
  ShieldCheck,
  Sparkles,
  Trash,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, Delta } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Field, Input, SearchInput, Select, Switch, Textarea } from "@/components/ui/form";
import { Modal, Sheet } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useToast } from "@/lib/store";
import { relativeTime } from "@/lib/format";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { cn } from "@/lib/utils";

type MemoryType = "fact" | "preference" | "episode" | "policy";

interface MemoryEntry {
  id: string;
  agent: string;
  agentSlug: string;
  type: MemoryType;
  scope: string;
  content: string;
  source: string;
  confidence: number;
  updatedAt: string;
  uses: number;
  pinned: boolean;
}

const memorySeed: MemoryEntry[] = [
  {
    id: "MEM-1204",
    agent: "Sales Consultant Agent",
    agentSlug: "sales-consultant",
    type: "preference",
    scope: "Customer · Farhana Kabir",
    content:
      "Prefers Bangla, wants both design and furniture, budget ceiling ৳28 lakh for a 2,400 sqft Gulshan 2 apartment. Cannot meet before Thursday after 4 pm.",
    source: "Conversation CV-8841",
    confidence: 0.94,
    updatedAt: new Date(Date.now() - 24 * 60_000).toISOString(),
    uses: 6,
    pinned: true,
  },
  {
    id: "MEM-1203",
    agent: "Pricing & Quotation Agent",
    agentSlug: "pricing-quotation",
    type: "policy",
    scope: "Tenant · all agents",
    content:
      "Never quote a final price without a site visit. Ranges only, based on the November 2026 price list (v11). Discounts above 10% need owner approval.",
    source: "KB-02 · Pricing policy",
    confidence: 1,
    updatedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    uses: 148,
    pinned: true,
  },
  {
    id: "MEM-1198",
    agent: "Complaint Resolution Agent",
    agentSlug: "complaint-resolution",
    type: "episode",
    scope: "Project · PRJ-2291",
    content:
      "Kamrul Hasan's Khulshi villa is three weeks late because of a teak veneer shortage. He escalated twice; Nabila Karim owns recovery. Do not promise a new date without the site engineer.",
    source: "Escalation CV-8842",
    confidence: 0.88,
    updatedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    uses: 9,
    pinned: false,
  },
  {
    id: "MEM-1191",
    agent: "Campaign Analyst",
    agentSlug: "campaign-analyst",
    type: "fact",
    scope: "Marketing · Meta Ads",
    content:
      "Chattogram leads cost ৳1,019 on average versus ৳1,306 in Dhaka. The Agrabad studio opening drove a 38% month-over-month lift.",
    source: "Ads report · October 2026",
    confidence: 0.91,
    updatedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
    uses: 21,
    pinned: false,
  },
  {
    id: "MEM-1187",
    agent: "Content Planner",
    agentSlug: "content-planner",
    type: "preference",
    scope: "Brand voice",
    content:
      "Avoid discount-led hooks. Lead with craftsmanship, timelines and client proof. Bangla captions run 20% longer and should not be machine-translated from English.",
    source: "Brand guidelines KB-07",
    confidence: 0.96,
    updatedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    uses: 64,
    pinned: true,
  },
  {
    id: "MEM-1182",
    agent: "Appointment Booking Agent",
    agentSlug: "appointment-booking",
    type: "fact",
    scope: "Operations · calendar",
    content:
      "Gulshan studio can host two consultations in parallel. Friday 11:00 am is the highest-show-rate slot (87%); Saturday afternoon is the lowest (54%).",
    source: "Calendar history · 90 days",
    confidence: 0.82,
    updatedAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    uses: 37,
    pinned: false,
  },
  {
    id: "MEM-1176",
    agent: "Lead Qualification Agent",
    agentSlug: "lead-qualification",
    type: "policy",
    scope: "Sales · scoring",
    content:
      "A lead is high intent at 80+. Commercial fit-outs above 2,000 sqft always route to Tanvir Ahmed, never to the automated cadence.",
    source: "Qualification rubric KB-10",
    confidence: 1,
    updatedAt: new Date(Date.now() - 9 * 86_400_000).toISOString(),
    uses: 212,
    pinned: true,
  },
  {
    id: "MEM-1170",
    agent: "Messenger Support Agent",
    agentSlug: "messenger-support",
    type: "fact",
    scope: "Services · warranty",
    content:
      "Warranty is 24 months on built-in furniture and 12 months on hardware. Water damage from building leakage is excluded but inspected free of charge.",
    source: "Warranty policy KB-04",
    confidence: 0.99,
    updatedAt: new Date(Date.now() - 12 * 86_400_000).toISOString(),
    uses: 96,
    pinned: false,
  },
  {
    id: "MEM-1164",
    agent: "Voice Support Agent",
    agentSlug: "incoming-call",
    type: "preference",
    scope: "Customer · Samira Chowdhury",
    content:
      "Called on 10 November about a 3,100 sqft Banani DOHS flat. Budget ৳30–35 lakh. Booked Friday 11:00 am; asked for the portfolio on WhatsApp.",
    source: "Call CL-7031",
    confidence: 0.9,
    updatedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
    uses: 2,
    pinned: false,
  },
  {
    id: "MEM-1159",
    agent: "Community Engagement Agent",
    agentSlug: "community-engagement",
    type: "episode",
    scope: "Campaign · Banani duplex",
    content:
      "The Banani duplex walkthrough post drew a negative finishing-quality thread. Three comments escalated; reputation agent drafted a response that the owner has not approved yet.",
    source: "Comments CM-5503",
    confidence: 0.76,
    updatedAt: new Date(Date.now() - 6 * 3600_000).toISOString(),
    uses: 4,
    pinned: false,
  },
  {
    id: "MEM-1151",
    agent: "Business Intelligence Agent",
    agentSlug: "business-intelligence",
    type: "fact",
    scope: "Analytics · funnel",
    content:
      "Replies under 60 seconds qualify at 31.2%; replies over five minutes qualify at 14.8%. This is the strongest measured conversion lever in the current quarter.",
    source: "Funnel analysis BI-1",
    confidence: 0.93,
    updatedAt: new Date(Date.now() - 14 * 86_400_000).toISOString(),
    uses: 28,
    pinned: false,
  },
  {
    id: "MEM-1144",
    agent: "Outbound Calling Agent",
    agentSlug: "outbound-calling",
    type: "policy",
    scope: "Voice · compliance",
    content:
      "Outbound calls require recorded consent, a verified Bangladeshi number and owner approval per batch. Provider is not yet verified, so the capability stays blocked.",
    source: "Policy VP-3",
    confidence: 1,
    updatedAt: new Date(Date.now() - 31 * 86_400_000).toISOString(),
    uses: 57,
    pinned: true,
  },
];

const typeMeta: Record<MemoryType, { label: string; tone: "primary" | "accent" | "success" | "warning" }> = {
  fact: { label: "Semantic fact", tone: "primary" },
  preference: { label: "Preference", tone: "accent" },
  episode: { label: "Episodic", tone: "warning" },
  policy: { label: "Policy", tone: "success" },
};

const MEMORY_COLUMNS: Column<MemoryEntry>[] = [
  {
    id: "scope",
    header: "Memory",
    cell: (row) => (
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[12px] font-medium">{row.scope}</span>
          {row.pinned && <Pin className="size-3 text-primary" />}
        </div>
        <p className="mt-0.5 line-clamp-1 max-w-[420px] text-[11px] text-muted">{row.content}</p>
      </div>
    ),
    accessor: (row) => row.scope,
  },
  {
    id: "type",
    header: "Type",
    width: "132px",
    cell: (row) => <Badge tone={typeMeta[row.type].tone}>{typeMeta[row.type].label}</Badge>,
    accessor: (row) => row.type,
  },
  {
    id: "agent",
    header: "Owning agent",
    cell: (row) => <span className="text-[11.5px] text-muted">{row.agent}</span>,
    accessor: (row) => row.agent,
  },
  {
    id: "confidence",
    header: "Confidence",
    width: "110px",
    align: "right",
    cell: (row) => (
      <div className="flex items-center justify-end gap-2">
        <Progress value={row.confidence * 100} height={4} className="w-12" tone={row.confidence > 0.85 ? "success" : "warning"} />
        <span className="text-[11px] tabular text-muted">{Math.round(row.confidence * 100)}%</span>
      </div>
    ),
    accessor: (row) => row.confidence,
  },
  {
    id: "uses",
    header: "Retrieved",
    width: "90px",
    align: "right",
    cell: (row) => <span className="tabular text-[11.5px] text-muted">{row.uses}×</span>,
    accessor: (row) => row.uses,
  },
  {
    id: "updated",
    header: "Updated",
    width: "110px",
    align: "right",
    cell: (row) => <span className="text-[11px] text-muted-2">{relativeTime(row.updatedAt)}</span>,
    accessor: (row) => row.updatedAt,
  },
];

const UNIQUE_MEMORY_AGENTS = Array.from(new Set(memorySeed.map((entry) => entry.agent))).sort();

export default function AgentMemoryPage() {
  const { push } = useToast();
  const [entries, setEntries] = useState<MemoryEntry[]>(memorySeed);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [type, setType] = useState<"all" | MemoryType>("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [selected, setSelected] = useState<MemoryEntry | null>(null);
  const [retrieval, setRetrieval] = useState("");
  const [retrievalResults, setRetrievalResults] = useState<{ entry: MemoryEntry; score: number }[]>([]);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [retention, setRetention] = useState({ episodic: 180, facts: 720, recordings: 90, autoForget: true });

  const agents = UNIQUE_MEMORY_AGENTS;

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (type !== "all" && entry.type !== type) return false;
      if (agentFilter !== "all" && entry.agent !== agentFilter) return false;
      if (!q) return true;
      return (
        entry.content.toLowerCase().includes(q) ||
        entry.scope.toLowerCase().includes(q) ||
        entry.agent.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q)
      );
    });
  }, [entries, deferredQuery, type, agentFilter]);

  const runRetrieval = () => {
    const q = retrieval.trim().toLowerCase();
    if (!q) return;
    const words = q.split(/\s+/).filter((word) => word.length > 2);
    const scored = entries
      .map((entry) => {
        const haystack = `${entry.content} ${entry.scope} ${entry.agent}`.toLowerCase();
        const hits = words.filter((word) => haystack.includes(word)).length;
        const base = entry.pinned ? 0.04 : 0;
        return { entry, score: Math.min(0.99, (hits / Math.max(words.length, 1)) * 0.9 + entry.confidence * 0.08 + base) };
      })
      .filter((item) => item.score > 0.12)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    setRetrievalResults(scored);
    push({
      title: scored.length ? `${scored.length} memories retrieved` : "No grounded memory found",
      description: scored.length
        ? "Similarity search over the demo vector index · 142 ms. Nothing was written."
        : "The agent would answer with a knowledge-gap notice rather than guess.",
      variant: scored.length ? "success" : "warning",
    });
  };

  const togglePin = (entry: MemoryEntry) => {
    setEntries((prev) =>
      prev.map((item) => (item.id === entry.id ? { ...item, pinned: !item.pinned } : item)),
    );
    push({
      title: entry.pinned ? "Removed from pinned memory" : "Pinned to always-retrieve",
      description: `${entry.id} · ${entry.scope}`,
      variant: "success",
    });
  };

  const forget = (entry: MemoryEntry) => {
    if (entry.pinned) {
      push({
        title: "Pinned memories cannot be forgotten here",
        description: "Unpin it first. Pinned policy is copied from the knowledge base.",
        variant: "warning",
      });
      return;
    }
    setEntries((prev) => prev.filter((item) => item.id !== entry.id));
    setSelected(null);
    push({
      title: "Memory forgotten",
      description: `${entry.id} removed from the vector index. The deletion is in the audit log.`,
      variant: "success",
    });
  };

  const { pinnedCount, avgConfidence } = useMemo(() => {
    let pinned = 0;
    let sum = 0;
    for (const entry of entries) {
      if (entry.pinned) pinned++;
      sum += entry.confidence;
    }
    return { pinnedCount: pinned, avgConfidence: entries.length ? sum / entries.length : 0 };
  }, [entries]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <span className="size-1.5 rounded-full bg-primary" />
            Workforce / memory
          </>
        }
        title="Agent memory"
        description="What your workforce remembers, why it remembers it, and how to make it forget. Every entry is scoped, traced to a source, and expires."
        meta={
          <>
            <Badge tone="primary" dot>Vector index healthy</Badge>
            <SourceTag source="demo" />
            <span className="text-[11px] text-muted-2">Index rebuilt 12 minutes ago</span>
          </>
        }
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<ShieldCheck className="size-3.5" />} onClick={() => setPolicyOpen(true)}>
              Retention policy
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Sparkles className="size-3.5" />}
              onClick={() => {
                const input = document.getElementById("retrieval-input");
                input?.scrollIntoView({ behavior: "smooth", block: "center" });
                (input as HTMLInputElement | null)?.focus();
              }}
            >
              Test retrieval
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Memories stored</p>
          <p className="mt-1.5 text-[22px] font-medium tabular tracking-[-0.02em]">{entries.length}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Across 34 agents · 12 shown in this fixture</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Pinned / always-retrieve</p>
          <p className="mt-1.5 text-[22px] font-medium tabular tracking-[-0.02em]">{pinnedCount}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Policies are copied from the knowledge base, not learned</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Mean confidence</p>
          <p className="mt-1.5 text-[22px] font-medium tabular tracking-[-0.02em]">{Math.round(avgConfidence * 100)}%</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Below 60% an agent asks instead of asserting</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Retrieval hit rate</p>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <p className="text-[22px] font-medium tabular tracking-[-0.02em]">91.4%</p>
            <Delta value={2.7} />
          </div>
          <p className="mt-1 text-[10.5px] text-muted-2">Top-5 recall against 5,842 queries this month</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.05fr_1fr]">
        <Card>
          <CardHeader
            title="Three tiers, three lifetimes"
            subtitle="Memory is separated so a customer preference never contaminates a policy."
            icon={<Layers className="size-4" />}
          />
          <CardBody className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: <Sparkles className="size-3.5" />,
                title: "Working",
                value: "14 threads",
                body: "Current task context. Discarded at the end of a run unless promoted.",
                life: "Minutes",
                tone: "primary" as const,
              },
              {
                icon: <BrainCircuit className="size-3.5" />,
                title: "Episodic",
                value: "3.1k episodes",
                body: "What happened with a specific lead, call or project, with the outcome attached.",
                life: "180 days",
                tone: "warning" as const,
              },
              {
                icon: <Database className="size-3.5" />,
                title: "Semantic",
                value: "2.7k facts",
                body: "Stable facts and policy, derived from indexed knowledge, versioned on change.",
                life: "No expiry",
                tone: "success" as const,
              },
            ].map((tier) => (
              <div key={tier.title} className="rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="flex size-7 items-center justify-center rounded-md border border-border bg-surface-2 text-muted">
                    {tier.icon}
                  </span>
                  <Badge tone={tier.tone}>{tier.life}</Badge>
                </div>
                <p className="mt-2 text-[12.5px] font-medium">{tier.title}</p>
                <p className="text-[11px] tabular text-muted">{tier.value}</p>
                <p className="mt-1.5 text-[11px] leading-4 text-muted-2">{tier.body}</p>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Retrieval inspector"
            subtitle="Ask what an agent would recall, before it speaks to a customer."
            icon={<Search className="size-4" />}
            actions={<SourceTag source="simulated" />}
          />
          <CardBody className="space-y-3">
            <div className="flex gap-2">
              <Input
                id="retrieval-input"
                value={retrieval}
                onChange={(event) => setRetrieval(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && runRetrieval()}
                placeholder="e.g. pricing rules for a Gulshan duplex"
                aria-label="Retrieval query"
              />
              <Button variant="primary" onClick={runRetrieval} disabled={!retrieval.trim()}>
                Run
              </Button>
            </div>
            {retrievalResults.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center">
                <p className="text-[11.5px] text-muted">
                  Results appear here. This runs a keyword-overlap simulation over the demo entries — not a live vector search.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {retrievalResults.map(({ entry, score }) => (
                  <li key={entry.id} className="rounded-lg border border-border bg-surface p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11.5px] font-medium">{entry.scope}</span>
                      <span className="shrink-0 text-[10.5px] tabular text-primary">{Math.round(score * 100)}% match</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-muted">{entry.content}</p>
                  </li>
                ))}
              </ul>
            )}
            <ProvenanceNote>
              Similarity is a deterministic keyword score for the demo. Production retrieval uses the tenant-scoped vector
              index — no cross-tenant memory is ever merged.
            </ProvenanceNote>
          </CardBody>
        </Card>
      </div>

      <Card className="below-fold card-contain mt-4">
        <CardHeader
          title="Memory ledger"
          subtitle="Every entry carries an owner, a source and an expiry. Click a row to inspect or forget it."
          icon={<Database className="size-4" />}
          actions={<Badge tone="outline">{filtered.length} entries</Badge>}
        />
        <DataTable
          data={filtered}
          columns={MEMORY_COLUMNS}
          pageSize={8}
          onRowClick={setSelected}
          emptyTitle="No matching memories"
          emptyDescription="Adjust the type or agent filter, or search a different phrase."
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search memory content…" className="w-64" />
              <Select
                value={type}
                onChange={(event) => setType(event.target.value as typeof type)}
                aria-label="Filter by memory type"
                className="h-8 w-40 text-[12px]"
              >
                <option value="all">All types</option>
                <option value="fact">Semantic facts</option>
                <option value="preference">Preferences</option>
                <option value="episode">Episodes</option>
                <option value="policy">Policy</option>
              </Select>
              <Select
                value={agentFilter}
                onChange={(event) => setAgentFilter(event.target.value)}
                aria-label="Filter by agent"
                className="h-8 w-56 text-[12px]"
              >
                <option value="all">All agents</option>
                {agents.map((agent) => (
                  <option key={agent} value={agent}>
                    {agent}
                  </option>
                ))}
              </Select>
              <span className="ml-auto text-[11px] text-muted-2">Retention: 180d episodic · 720d facts</span>
            </div>
          }
        />
      </Card>

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.scope ?? "Memory"}
        description={selected ? `${selected.id} · ${typeMeta[selected.type].label} · owned by ${selected.agent}` : undefined}
        footer={
          selected && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-muted-2">Confidence {Math.round(selected.confidence * 100)}% · retrieved {selected.uses}×</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" icon={selected.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />} onClick={() => togglePin(selected)}>
                  {selected.pinned ? "Unpin" : "Pin"}
                </Button>
                <Button size="sm" variant="danger" icon={<Trash className="size-3.5" />} onClick={() => forget(selected)}>
                  Forget
                </Button>
              </div>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className={cn("rounded-lg border p-3", selected.pinned ? "border-primary/25 bg-primary-soft" : "border-border bg-surface")}>
              <p className="text-[12.5px] leading-5 text-foreground">{selected.content}</p>
            </div>
            <dl className="space-y-0">
              {[
                ["Source", selected.source],
                ["Scope", selected.scope],
                ["Owning agent", selected.agent],
                ["Type", typeMeta[selected.type].label],
                ["Last retrieved", relativeTime(selected.updatedAt)],
                ["Retrieval count", `${selected.uses} times this month`],
                ["Pinned", selected.pinned ? "Yes — always in the top-5 context window" : "No"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-6 border-b border-border/60 py-2 last:border-0">
                  <dt className="text-[11.5px] text-muted">{label}</dt>
                  <dd className="text-right text-[11.5px] text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[11px] font-medium text-foreground">Why this exists</p>
              <p className="mt-1 text-[11px] leading-4 text-muted">
                The agent wrote this after a run that cited <span className="text-foreground">{selected.source}</span>. Removing it
                does not delete the original record — it only stops the agent recalling it. The source conversation stays in the
                CRM under its retention clock.
              </p>
            </div>
          </div>
        )}
      </Sheet>

      <Modal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title="Memory retention policy"
        description="Caps apply per tenant. Lowering a value schedules deletion, it does not delete immediately."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPolicyOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setPolicyOpen(false);
                push({
                  title: "Retention policy saved",
                  description: `Episodic ${retention.episodic}d · facts ${retention.facts}d · recordings ${retention.recordings}d.`,
                  variant: "success",
                });
              }}
            >
              Save policy
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Episodic memory" hint="days">
              <Input
                type="number"
                min={7}
                max={730}
                value={retention.episodic}
                onChange={(event) => setRetention({ ...retention, episodic: Number(event.target.value) })}
              />
            </Field>
            <Field label="Semantic facts" hint="days">
              <Input
                type="number"
                min={30}
                max={3650}
                value={retention.facts}
                onChange={(event) => setRetention({ ...retention, facts: Number(event.target.value) })}
              />
            </Field>
            <Field label="Call recordings" hint="days · consent-gated">
              <Input
                type="number"
                min={7}
                max={365}
                value={retention.recordings}
                onChange={(event) => setRetention({ ...retention, recordings: Number(event.target.value) })}
              />
            </Field>
          </div>
          <Switch
            checked={retention.autoForget}
            onCheckedChange={(value) => setRetention({ ...retention, autoForget: value })}
            label="Auto-forget expired episodes"
            description="Runs nightly at 02:00 BST. Pinned and policy memories are exempt."
          />
          <Field label="Deletion reason (written to the audit log)">
            <Textarea placeholder="e.g. Regulatory request from a customer under the data-retention policy." />
          </Field>
          <ProvenanceNote>
            In this demo the policy is stored in your browser only. Production applies it through a scheduled Postgres job with
            row-level tenant isolation.
          </ProvenanceNote>
        </div>
      </Modal>
    </>
  );
}
