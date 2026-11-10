"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  BrainCircuit,
  CircleCheck,
  Clock,
  Gauge,
  KeyRound,
  Layers,
  Play,
  ShieldCheck,
  SquareCheck,
  Wrench,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/form";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useAppStore, useToast } from "@/lib/store";
import { departmentById, MODEL_LABELS } from "@/lib/data/agents";
import { formatBdt, formatTime, relativeTime } from "@/lib/format";
import { RiskTag, SourceTag, MiniStat } from "@/components/domain/bits";
import { Sparkline } from "@/components/charts/charts";
import type { AgentRun, AgentTask, Autonomy } from "@/lib/types";
import { cn } from "@/lib/utils";

const autonomyCopy: Record<Autonomy, { title: string; description: string }> = {
  readonly: { title: "Read-only", description: "Can read context and draft internally, never acts." },
  recommend: { title: "Recommend", description: "Suggests actions; a human must execute them." },
  approve: { title: "Approve", description: "Acts only after a human approves each action." },
  autonomous: { title: "Autonomous", description: "Acts within guardrails and reports afterwards." },
};

const taskColumns: Column<AgentTask>[] = [
  {
    id: "title", header: "Task", accessor: (row) => row.title, sortable: true,
    cell: (row) => <span className="font-medium">{row.title}</span>,
  },
  { id: "status", header: "Status", accessor: (row) => row.status, sortable: true, cell: (row) => <StatusPill status={row.status} /> },
  { id: "started", header: "Started", accessor: (row) => row.startedAt, sortable: true, cell: (row) => <span className="text-[11px] text-muted-2">{formatTime(row.startedAt)}</span> },
  { id: "duration", header: "Duration", accessor: (row) => row.durationSec, sortable: true, align: "right", cell: (row) => `${row.durationSec}s` },
];

const runColumns: Column<AgentRun>[] = [
  { id: "action", header: "Action", accessor: (row) => row.action, sortable: true },
  { id: "status", header: "Result", accessor: (row) => row.status, sortable: true, cell: (row) => <StatusPill status={row.status === "success" ? "success" : row.status === "failed" ? "failed" : "awaiting_approval"} /> },
  { id: "at", header: "When", accessor: (row) => row.at, sortable: true, cell: (row) => <span className="text-[11px] text-muted-2">{relativeTime(row.at)}</span> },
  { id: "latency", header: "Latency", accessor: (row) => row.latencyMs, sortable: true, align: "right", cell: (row) => `${(row.latencyMs / 1000).toFixed(1)}s` },
  { id: "tokens", header: "Tokens", accessor: (row) => row.tokens, sortable: true, align: "right", cell: (row) => row.tokens.toLocaleString("en-IN") },
  { id: "cost", header: "Cost", accessor: (row) => row.costBdt, sortable: true, align: "right", cell: (row) => formatBdt(row.costBdt, { precise: true }) },
];

export default function AgentDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : Array.isArray(params.slug) ? params.slug[0] : "";
  const { agents, toggleAgent, setAgentAutonomy, setAgentApproval } = useAppStore();
  const { push } = useToast();
  const agent = agents.find((item) => item.slug === slug);
  const [tab, setTab] = useState<"overview" | "tasks" | "runs" | "config">("overview");
  const [confirmOff, setConfirmOff] = useState(false);
  const [toolOverrides, setToolOverrides] = useState<Record<string, boolean>>({});

  const spark = useMemo(() => {
    if (!agent) return [];
    return agent.runs.slice(0, 12).map((run) => Math.max(0, 100 - run.latencyMs / 40));
  }, [agent]);

  if (!agent) {
    return (
      <Card>
        <EmptyState
          icon={<Bot className="size-4" />}
          title="Agent not found"
          description={`No specialist is registered under “${slug}”. It may have been archived.`}
          action={<Link href="/agents"><Button size="sm" variant="secondary" icon={<ArrowLeft className="size-3.5" />}>Back to all agents</Button></Link>}
        />
      </Card>
    );
  }

  const department = departmentById(agent.department);
  const tasksDone = agent.tasks.filter((task) => task.status === "done").length;
  const failedRuns = agent.runs.filter((run) => run.status === "failed").length;

  return (
    <>
      <div className="mb-3">
        <Link href="/agents" className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-foreground">
          <ArrowLeft className="size-3" /> All agents
        </Link>
      </div>

      <PageHeader
        eyebrow={
          <>
            <span className="capitalize">{agent.department}</span> · {department?.name}
            <SourceTag source="demo" />
          </>
        }
        title={
          <span className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-primary">
              <Bot className="size-5" />
            </span>
            {agent.name}
          </span>
        }
        description={agent.description}
        meta={
          <>
            <StatusPill status={agent.status} />
            <Badge tone="outline">{MODEL_LABELS[agent.model]}</Badge>
            <Badge tone={agent.autonomy === "autonomous" ? "success" : agent.autonomy === "approve" ? "accent" : agent.autonomy === "recommend" ? "warning" : "neutral"}>
              {agent.autonomy}
            </Badge>
            {agent.requiresApproval && <RiskTag risk="medium" />}
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Play className="size-3.5" />}
              onClick={() =>
                push({
                  title: "Dry run queued",
                  description: `${agent.name} will rehearse its next task against the sandbox. No customer-facing action is taken.`,
                  variant: "info",
                })
              }
            >
              Dry run
            </Button>
            <Button
              size="sm"
              variant={agent.enabled ? "danger" : "primary"}
              onClick={() => (agent.enabled ? setConfirmOff(true) : toggleAgent(agent.slug))}
            >
              {agent.enabled ? "Pause agent" : "Enable agent"}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Tasks completed</p>
          <p className="mt-1 text-[21px] font-semibold tabular">{agent.metrics.tasksCompleted.toLocaleString("en-IN")}</p>
          <p className="text-[10px] text-muted-2">{tasksDone} visible in this window</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Success rate</p>
          <p className="mt-1 text-[21px] font-semibold tabular">{agent.metrics.successRate}%</p>
          <Progress className="mt-1.5" value={agent.metrics.successRate} tone={agent.metrics.successRate > 95 ? "success" : "warning"} height={4} />
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Avg. latency</p>
          <p className="mt-1 text-[21px] font-semibold tabular">{agent.metrics.avgLatencySec}s</p>
          <Sparkline data={spark.length ? spark : [10, 14, 9, 16, 12, 11, 15]} height={26} />
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Cost this month</p>
          <p className="mt-1 text-[21px] font-semibold tabular">{formatBdt(agent.metrics.costMonthBdt)}</p>
          <p className="text-[10px] text-muted-2">{agent.metrics.tokensMonth.toLocaleString("en-IN")} tokens</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Human interventions</p>
          <p className="mt-1 text-[21px] font-semibold tabular">{agent.metrics.humanInterventions}</p>
          <p className="text-[10px] text-muted-2">{failedRuns} failed runs recorded</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card>
            <div className="border-b border-border px-4 py-2.5">
              <Tabs
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { id: "overview", label: "Overview" },
                  { id: "tasks", label: "Tasks", count: agent.tasks.length },
                  { id: "runs", label: "Run history", count: agent.runs.length },
                  { id: "config", label: "Configuration" },
                ]}
              />
            </div>

            {tab === "overview" && (
              <CardBody className="space-y-4">
                <div className="rounded-lg border border-border bg-surface-2/60 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-2">Current task</p>
                    <span className="flex items-center gap-1.5 text-[10px] text-muted-2">
                      <Clock className="size-3" /> updated {relativeTime(agent.lastActiveAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-medium text-foreground">{agent.currentTask ?? "No task in flight — monitoring the queue."}</p>
                </div>

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold"><SquareCheck className="size-3.5 text-muted-2" /> Capabilities</h4>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {agent.capabilities.map((item) => (
                      <div key={item} className="flex items-start gap-1.5 text-[11px] text-muted">
                        <CircleCheck className="mt-0.5 size-3 shrink-0 text-success" /> {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold"><Wrench className="size-3.5 text-muted-2" /> Tool allow-list</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {agent.tools.map((tool) => (
                      <span key={tool} className="rounded-md border border-border bg-surface px-2 py-1 font-mono text-[10px] text-muted">{tool}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold"><BrainCircuit className="size-3.5 text-muted-2" /> Knowledge scope</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {agent.knowledgeScope.map((scope) => (
                      <Badge key={scope} tone="outline">{scope}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold"><ShieldCheck className="size-3.5 text-muted-2" /> Guardrails</h4>
                  <ul className="space-y-1.5">
                    {agent.guardrails.map((rule) => (
                      <li key={rule} className="flex items-start gap-1.5 text-[11px] text-muted">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warning" /> {rule}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardBody>
            )}

            {tab === "tasks" && <DataTable data={agent.tasks} columns={taskColumns} pageSize={8} />}

            {tab === "runs" && (
              <DataTable
                data={agent.runs}
                columns={runColumns}
                pageSize={8}
                emptyTitle="No runs recorded"
                emptyDescription="This agent has not executed a task in the current window."
              />
            )}

            {tab === "config" && (
              <CardBody className="space-y-5">
                <div>
                  <h4 className="text-[12px] font-semibold">Autonomy level</h4>
                  <p className="mt-0.5 text-[10.5px] text-muted">Controls whether this agent can act, or only propose. Applies immediately to new tasks.</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {(Object.keys(autonomyCopy) as Autonomy[]).map((level) => {
                      const selected = agent.autonomy === level;
                      return (
                        <button
                          key={level}
                          onClick={() => {
                            setAgentAutonomy(agent.slug, level);
                            push({ title: "Autonomy updated", description: `${agent.name} is now ${level}.`, variant: "success" });
                          }}
                          className={cn(
                            "rounded-lg border p-2.5 text-left transition-colors",
                            selected ? "border-primary/50 bg-primary-soft" : "border-border bg-surface hover:border-border-strong",
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <span className={cn("flex size-3.5 items-center justify-center rounded-full border", selected ? "border-primary" : "border-border-strong")}>
                              {selected && <span className="size-1.5 rounded-full bg-primary" />}
                            </span>
                            <span className="text-[11.5px] font-medium">{autonomyCopy[level].title}</span>
                          </span>
                          <span className="mt-1 block pl-5 text-[10px] leading-4 text-muted-2">{autonomyCopy[level].description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <Switch
                    checked={agent.requiresApproval}
                    onCheckedChange={(checked) => {
                      setAgentApproval(agent.slug, checked);
                      push({ title: checked ? "Approval required" : "Approval removed", description: checked ? "Every action will wait for a human." : "The agent may act within its other guardrails.", variant: checked ? "warning" : "info" });
                    }}
                    label="Require human approval for each action"
                    description="Recommended for anything customer-facing, financial or irreversible."
                  />
                </div>

                <div className="border-t border-border pt-4">
                  <Switch
                    checked={agent.enabled}
                    onCheckedChange={() => (agent.enabled ? setConfirmOff(true) : toggleAgent(agent.slug))}
                    label="Agent enabled"
                    description="Disabling stops new work. Running tasks finish and are logged."
                  />
                </div>

                <div className="border-t border-border pt-4">
                  <h4 className="text-[12px] font-semibold">Tool access</h4>
                  <p className="mt-0.5 text-[10.5px] text-muted">Tools are granted per agent. Removing one takes effect on the next task.</p>
                  <div className="mt-2 space-y-1.5">
                    {agent.tools.map((tool) => (
                      <div key={tool} className="flex items-center justify-between rounded-md border border-border bg-surface px-2.5 py-1.5">
                        <span className="flex items-center gap-1.5 font-mono text-[10.5px] text-foreground"><KeyRound className="size-3 text-muted-2" />{tool}</span>
                        <Switch
                          checked={toolOverrides[tool] ?? true}
                          onCheckedChange={(checked) => {
                            setToolOverrides((prev) => ({ ...prev, [tool]: checked }));
                            push({ title: checked ? `${tool} granted` : `${tool} revoked`, description: checked ? "Available on the next task." : "The agent can no longer call this tool.", variant: checked ? "success" : "warning" });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Assignment" subtitle="Who owns this agent" icon={<Layers className="size-4" />} />
            <CardBody>
              <dl className="text-[11px]">
                <div className="flex items-center justify-between border-b border-border/60 py-2">
                  <dt className="text-muted">Department</dt>
                  <dd><Link href={`/agents/departments#${agent.department}`} className="text-primary hover:underline">{department?.name}</Link></dd>
                </div>
                <div className="flex items-center justify-between border-b border-border/60 py-2">
                  <dt className="text-muted">Business owner</dt>
                  <dd>Arif Rahman Chowdhury</dd>
                </div>
                <div className="flex items-center justify-between border-b border-border/60 py-2">
                  <dt className="text-muted">Model tier</dt>
                  <dd className="text-right text-[10px]">{MODEL_LABELS[agent.model]}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted">Last active</dt>
                  <dd>{relativeTime(agent.lastActiveAt)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Department load" subtitle={department?.tagline} icon={<Gauge className="size-4" />} />
            <CardBody className="space-y-3">
              <MiniStat label="Agents in department" value={department?.agentCount ?? 0} />
              <MiniStat label="Tasks completed" value={agent.metrics.tasksCompleted} />
              <MiniStat label="Average latency" value={`${agent.metrics.avgLatencySec}s`} hint="Across the last 30 days" />
              <Link href={`/agents/departments#${agent.department}`}>
                <Button size="sm" variant="secondary" className="w-full" iconRight={<ArrowLeft className="size-3.5 rotate-180" />}>
                  Open department
                </Button>
              </Link>
            </CardBody>
          </Card>

          <div className="rounded-lg border border-border bg-surface-2/50 p-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-medium"><Zap className="size-3 text-warning" /> Demo agent</p>
            <p className="mt-1 text-[10px] leading-4 text-muted-2">
              Metrics are generated deterministically for demonstration. Running this agent does not
              call a model or touch a customer record.
            </p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOff}
        onClose={() => setConfirmOff(false)}
        onConfirm={() => {
          toggleAgent(agent.slug);
          push({ title: `${agent.name} paused`, description: "In-flight work will finish; nothing new is picked up.", variant: "warning" });
        }}
        title={`Pause ${agent.name}?`}
        description="In-flight tasks are allowed to finish so no customer is left mid-conversation. Queued work returns to the orchestrator."
        confirmLabel="Pause agent"
        destructive
      />
    </>
  );
}
