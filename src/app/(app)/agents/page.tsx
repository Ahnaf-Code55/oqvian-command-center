"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Filter,
  LayoutGrid,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Zap,
} from "lucide-react";
import { Card, PageHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { Field, Input, SearchInput, Select, Textarea } from "@/components/ui/form";
import { Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useAppStore, useToast } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { departments, MODEL_LABELS } from "@/lib/data/agents";
import { formatBdt, relativeTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { cn } from "@/lib/utils";
import type { Agent, Autonomy } from "@/lib/types";
import { SourceTag } from "@/components/domain/bits";

const autonomyTone: Record<Autonomy, "neutral" | "warning" | "accent" | "success"> = {
  readonly: "neutral",
  recommend: "warning",
  approve: "accent",
  autonomous: "success",
};

export default function AgentsPage() {
  const { t } = useI18n();
  const { push } = useToast();
  const { agents, toggleAgent } = useAppStore();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<"all" | "working" | "idle" | "approval" | "paused">("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [createOpen, setCreateOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftDepartment, setDraftDepartment] = useState("marketing");
  const [draftBrief, setDraftBrief] = useState("");

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("department");
    if (value && departments.some((item) => item.id === value)) setDepartment(value);
  }, []);

  const filtered = useMemo(() => {
    return agents.filter((agent) => {
      if (department !== "all" && agent.department !== department) return false;
      if (status !== "all" && agent.status !== status) return false;
      if (query) {
        const text = `${agent.name} ${agent.role} ${agent.description} ${agent.tools.join(" ")}`.toLowerCase();
        if (!text.includes(query.toLowerCase())) return false;
      }
      return true;
    });
  }, [agents, department, status, query]);

  const columns: Column<Agent>[] = [
    {
      id: "name",
      header: "Agent",
      accessor: (row) => row.name,
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary"><Bot className="size-3.5" /></span>
          <div>
            <Link href={`/agents/${row.slug}`} className="font-medium hover:text-primary">{row.name}</Link>
            <p className="text-[10px] text-muted-2">{row.role}</p>
          </div>
        </div>
      ),
    },
    { id: "department", header: "Department", accessor: (row) => row.department, sortable: true, cell: (row) => <Badge tone="outline" className="capitalize">{row.department}</Badge> },
    { id: "status", header: "Status", accessor: (row) => row.status, sortable: true, cell: (row) => <StatusPill status={row.status} /> },
    { id: "autonomy", header: "Autonomy", accessor: (row) => row.autonomy, sortable: true, cell: (row) => <Badge tone={autonomyTone[row.autonomy]}>{row.autonomy}</Badge> },
    { id: "tasks", header: "Tasks", accessor: (row) => row.metrics.tasksCompleted, sortable: true, align: "right" },
    { id: "success", header: "Success", accessor: (row) => row.metrics.successRate, sortable: true, align: "right", cell: (row) => `${row.metrics.successRate}%` },
    { id: "cost", header: "Cost / month", accessor: (row) => row.metrics.costMonthBdt, sortable: true, align: "right", cell: (row) => formatBdt(row.metrics.costMonthBdt) },
    { id: "active", header: "Last active", accessor: (row) => row.lastActiveAt, sortable: true, align: "right", cell: (row) => <span className="text-[11px] text-muted-2">{relativeTime(row.lastActiveAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        eyebrow={<>AI workforce · {agents.length} specialists</>}
        title={t("nav.agents")}
        description="Every agent has a department, a model tier, a tool allow-list and an autonomy level. Pause one without touching the rest; changes are written to the audit log."
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Table2 className="size-3.5" />}
              onClick={() => {
                downloadCsv("ai-agents", agents.map((agent) => ({
                  slug: agent.slug,
                  name: agent.name,
                  department: agent.department,
                  status: agent.status,
                  autonomy: agent.autonomy,
                  model: agent.model,
                  tasks: agent.metrics.tasksCompleted,
                  success_rate: agent.metrics.successRate,
                  cost_bdt: agent.metrics.costMonthBdt,
                })));
                push({ title: "Agent register exported", description: `${agents.length} agents written to CSV.`, variant: "success" });
              }}
            >
              Export
            </Button>
            <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => setCreateOpen(true)}>
              New agent
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-border px-4 py-3 xl:flex-row xl:items-center">
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search by name, role or tool…" className="xl:w-[300px]" />
          <Tabs
            value={status}
            onValueChange={setStatus}
            size="sm"
            tabs={[
              { id: "all", label: "All", count: agents.length },
              { id: "working", label: "Working", count: agents.filter((agent) => agent.status === "working").length },
              { id: "idle", label: "Idle", count: agents.filter((agent) => agent.status === "idle").length },
              { id: "approval", label: "Approval", count: agents.filter((agent) => agent.status === "approval").length },
              { id: "paused", label: "Paused", count: agents.filter((agent) => agent.status === "paused").length },
            ]}
          />
          <div className="flex items-center gap-2 xl:ml-auto">
            <Select value={department} onChange={(event) => setDepartment(event.target.value)} className="h-8 w-[170px] text-[12px]">
              <option value="all">All departments</option>
              {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
            <div className="flex items-center rounded-md border border-border bg-surface p-0.5">
              <button onClick={() => setView("grid")} className={cn("rounded p-1", view === "grid" ? "bg-surface-3 text-foreground" : "text-muted-2")} aria-label="Grid view"><LayoutGrid className="size-3.5" /></button>
              <button onClick={() => setView("table")} className={cn("rounded p-1", view === "table" ? "bg-surface-3 text-foreground" : "text-muted-2")} aria-label="Table view"><Table2 className="size-3.5" /></button>
            </div>
          </div>
        </div>

        {filtered.length === 0 && (
          <EmptyState
            icon={<Search className="size-4" />}
            title="No agents match those filters"
            description="Try another department or clear the search."
            action={<Button size="sm" variant="secondary" onClick={() => { setQuery(""); setDepartment("all"); setStatus("all"); }}>Clear filters</Button>}
          />
        )}

        {view === "grid" && filtered.length > 0 && (
          <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((agent) => (
              <div key={agent.slug} className="group bg-card p-4 transition-colors hover:bg-card-hover">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-primary">
                      <Bot className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <Link href={`/agents/${agent.slug}`} className="block truncate text-[12.5px] font-semibold hover:text-primary">{agent.name}</Link>
                      <p className="truncate text-[10.5px] text-muted-2">{agent.role}</p>
                    </div>
                  </div>
                  <StatusPill status={agent.status} />
                </div>

                <p className="mt-2 line-clamp-2 min-h-8 text-[10.5px] leading-4 text-muted">{agent.description}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone="outline" className="capitalize">{agent.department}</Badge>
                  <Badge tone={autonomyTone[agent.autonomy]}>{agent.autonomy}</Badge>
                  <Badge tone="neutral">{agent.model}</Badge>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/70 pt-2.5 text-[10px]">
                  <div><p className="text-muted-2">Tasks</p><p className="mt-0.5 text-[11.5px] font-medium tabular">{agent.metrics.tasksCompleted}</p></div>
                  <div><p className="text-muted-2">Success</p><p className="mt-0.5 text-[11.5px] font-medium tabular">{agent.metrics.successRate}%</p></div>
                  <div><p className="text-muted-2">Cost</p><p className="mt-0.5 text-[11.5px] font-medium tabular">{formatBdt(agent.metrics.costMonthBdt)}</p></div>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[9.5px] text-muted-2">
                    <Zap className={cn("size-3", agent.enabled ? "text-success" : "text-muted-2")} />
                    {agent.enabled ? `Active ${relativeTime(agent.lastActiveAt)}` : "Disabled"}
                  </span>
                  <Button
                    size="xs"
                    variant={agent.enabled ? "ghost" : "secondary"}
                    onClick={() => {
                      toggleAgent(agent.slug);
                      push({
                        title: `${agent.name} ${agent.enabled ? "paused" : "enabled"}`,
                        description: agent.enabled ? "In-flight tasks finish; no new work is picked up." : "The agent may pick up queued work again.",
                        variant: "info",
                      });
                    }}
                  >
                    {agent.enabled ? "Pause" : "Enable"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {view === "table" && filtered.length > 0 && (
          <DataTable data={filtered} columns={columns} pageSize={12} onRowClick={(row) => window.location.assign(`/agents/${row.slug}`)} />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[10.5px] text-muted-2">
          <span>{filtered.length} of {agents.length} agents shown</span>
          <span className="flex items-center gap-2"><ShieldCheck className="size-3" /> Autonomy changes require owner or manager role in production</span>
        </div>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Request a new specialist"
        description="Custom agents are provisioned by OQVIAN after review. This form records a real request in the demo workspace — it does not spin up a live worker."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                if (draftName.trim().length < 3) {
                  push({ title: "Give the agent a name", description: "At least three characters.", variant: "error" });
                  return;
                }
                setCreateOpen(false);
                push({
                  title: "Agent request recorded",
                  description: `${draftName.trim()} was added to the provisioning queue for review. You will be notified before it can act.`,
                  variant: "success",
                });
                setDraftName("");
                setDraftBrief("");
              }}
            >
              Submit request
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Agent name" required>
            <Input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="e.g. Tender Response Specialist" />
          </Field>
          <Field label="Department" hint="Determines the tools and knowledge the agent can reach.">
            <Select value={draftDepartment} onChange={(event) => setDraftDepartment(event.target.value)}>
              {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
          <Field label="What should it own?" hint="One clear responsibility beats a list of ten.">
            <Textarea value={draftBrief} onChange={(event) => setDraftBrief(event.target.value)} rows={3} placeholder="Read public tender notices and draft a first-pass compliance checklist…" />
          </Field>
          <div className="rounded-lg border border-warning/25 bg-warning-soft p-3 text-[10.5px] leading-4 text-warning">
            New agents start read-only. They cannot publish, message customers, spend budget or place
            calls until an owner changes their autonomy level.
          </div>
        </div>
      </Modal>
    </>
  );
}
