"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  CircleCheck,
  Clock,
  GitBranch,
  Layers,
  Send,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { agentsSeed, departments, masterOrchestrator, MODEL_LABELS } from "@/lib/data/agents";
import { knowledgeDocsSeed, activitySeed } from "@/lib/data/ops";
import { relativeTime, formatTime } from "@/lib/format";
import { RadialScore } from "@/components/charts/charts";
import { SourceTag, MiniStat, StatusIcon } from "@/components/domain/bits";
import { cn } from "@/lib/utils";

const lanes = [
  { id: "intake", label: "Intake & triage", detail: "Classify, de-duplicate, assign" },
  { id: "execute", label: "Execution", detail: "Department specialists act" },
  { id: "verify", label: "Verification", detail: "Evidence, policy, confidence" },
  { id: "approve", label: "Human gate", detail: "Approve, revise, reject" },
  { id: "learn", label: "Learning", detail: "Memory and rubric updates" },
];

const INDEXED_DOCS = knowledgeDocsSeed.filter((doc) => doc.status === "indexed");

export default function HeadquartersPage() {
  const { push } = useToast();
  const approvals = useAppSelector((s) => s.approvals);
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  const agents = useAppSelector((s) => s.agents);
  const { setEmergencyStop, decideApproval } = useAppActions();
  const [tab, setTab] = useState<"delegations" | "queue" | "context">("delegations");
  const [open, setOpen] = useState(false);
  const [objective, setObjective] = useState("Increase qualified Chattogram leads by 20% before 30 November without raising the daily ad cap.");
  const [priority, setPriority] = useState("normal");
  const [instructions, setInstructions] = useState<{ id: string; text: string; at: string; priority: string }[]>(() => [
    { id: "IN-1", text: "Hold the awareness budget for Chattogram and add a second consultation day in Agrabad.", at: new Date(Date.now() - 5400_000).toISOString(), priority: "high" },
  ]);

  const { working, queued, deptCounts } = useMemo(() => {
    const w: typeof agents = [];
    const q: typeof agents = [];
    const counts: Record<string, { total: number; active: number }> = {};
    for (const agent of agents) {
      if (agent.status === "working") w.push(agent);
      else if (agent.status === "idle" || agent.status === "approval") q.push(agent);
      const bucket = (counts[agent.department] ??= { total: 0, active: 0 });
      bucket.total++;
      if (agent.status === "working") bucket.active++;
    }
    return { working: w, queued: q, deptCounts: counts };
  }, [agents]);
  const pending = useMemo(() => approvals.filter((item) => item.status === "pending"), [approvals]);
  const indexedDocs = INDEXED_DOCS;

  return (
    <>
      <PageHeader
        eyebrow={<>AI workforce · Master Orchestrator</>}
        title="AI Headquarters"
        description="The orchestrator decides who works next, what context they receive and when a human must sign off. Nothing below leaves the workspace: every delegation is logged with an actor, a model and a cost."
        actions={
          <>
            <Button size="sm" icon={<Send className="size-3.5" />} onClick={() => setOpen(true)}>
              Send instruction
            </Button>
            <Button
              size="sm"
              variant={emergencyStopped ? "success" : "danger"}
              onClick={() => {
                setEmergencyStop(!emergencyStopped);
                push({
                  title: emergencyStopped ? "Orchestration resumed" : "Orchestration paused",
                  description: emergencyStopped ? "The orchestrator may delegate again." : "No new tasks will be delegated until you resume.",
                  variant: emergencyStopped ? "success" : "warning",
                });
              }}
            >
              {emergencyStopped ? "Resume" : "Pause orchestration"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={masterOrchestrator.name}
            subtitle={MODEL_LABELS.reasoning}
            icon={<Sparkles className="size-4" />}
            actions={<Badge tone={emergencyStopped ? "danger" : "success"} dot>{emergencyStopped ? "Paused" : "Working"}</Badge>}
          />
          <CardBody className="grid gap-5 sm:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center gap-2">
              <RadialScore value={Math.round(masterOrchestrator.delegationSuccess)} label="success" size={112} />
              <span className="text-[10px] text-muted-2">delegation success</span>
            </div>
            <div className="min-w-0">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <MiniStat label="Delegated today" value={masterOrchestrator.delegatedToday} />
                <MiniStat label="Queued" value={masterOrchestrator.queued} />
                <MiniStat label="Failed" value={masterOrchestrator.failed} tone="danger" />
                <MiniStat label="Awaiting you" value={masterOrchestrator.awaitingApproval} tone="warning" />
              </div>
              <div className="mt-4 rounded-lg border border-border bg-surface-2/60 p-3">
                <p className="text-[10px] font-medium text-muted-2">Current plan</p>
                <p className="mt-1 text-[12px] leading-5 text-foreground">
                  Clear the overnight Messenger backlog, then run the 17–23 November content plan. Hold
                  outbound calling until telephony is verified — 3 leads are queued for consent-based
                  calls and will not be dialled automatically.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone="outline">5 steps</Badge>
                  <Badge tone="outline">2 need approval</Badge>
                  <span className="text-[10px] text-muted-2">Revised {relativeTime(new Date(Date.now() - 1800_000).toISOString())}</span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 text-[10.5px]">
                <div>
                  <p className="text-muted-2">Shared context</p>
                  <p className="mt-0.5 font-medium tabular">{masterOrchestrator.sharedContextItems.toLocaleString("en-IN")} items</p>
                </div>
                <div>
                  <p className="text-muted-2">Indexed knowledge</p>
                  <p className="mt-0.5 font-medium tabular">{indexedDocs.length} documents</p>
                </div>
                <div>
                  <p className="text-muted-2">Active agents</p>
                  <p className="mt-0.5 font-medium tabular">{working.length} of {agents.length}</p>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Department agents" subtitle="Live status by department" icon={<Layers className="size-4" />} />
          <div className="divide-y divide-border">
            {departments.map((department) => {
              const bucket = deptCounts[department.id] ?? { total: 0, active: 0 };
              return (
                <Link key={department.id} href={`/agents/departments#${department.id}`} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-surface-2/60">
                  <span className="flex size-6 items-center justify-center rounded-md bg-surface-2 text-muted">
                    <Bot className="size-3" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11.5px] font-medium">{department.name}</span>
                    <span className="block text-[10px] text-muted-2">{bucket.total} agents · {bucket.active} working</span>
                  </span>
                  <span className={cn("size-1.5 rounded-full", bucket.active > 0 ? "bg-success live-dot" : "bg-muted-2/40")} />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Orchestration pipeline"
            subtitle="Every task passes the same five gates"
            icon={<GitBranch className="size-4" />}
          />
          <CardBody>
            <div className="grid gap-2 sm:grid-cols-5">
              {lanes.map((lane, index) => (
                <div key={lane.id} className="relative rounded-lg border border-border bg-surface p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/12 text-[10px] font-medium text-primary">{index + 1}</span>
                    {index < lanes.length - 1 && <ArrowRight className="hidden size-3 text-muted-2 sm:block" />}
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium">{lane.label}</p>
                  <p className="mt-0.5 text-[9.5px] leading-3.5 text-muted-2">{lane.detail}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {[
                { label: "Intake", done: 147, total: 147 },
                { label: "Execution", done: 132, total: 147 },
                { label: "Verification", done: 118, total: 132 },
                { label: "Human gate", done: 4, total: 5 },
                { label: "Memory written", done: 114, total: 118 },
              ].map((stage) => (
                <div key={stage.label} className="grid grid-cols-[80px_1fr_70px] items-center gap-2 text-[10.5px]">
                  <span className="text-muted">{stage.label}</span>
                  <Progress value={(stage.done / stage.total) * 100} height={5} tone={stage.label === "Human gate" ? "warning" : "primary"} />
                  <span className="text-right tabular text-muted-2">{stage.done}/{stage.total}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-muted-2">Today&apos;s flow · a task cannot skip verification or the human gate when policy says one is required.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Instructions from you" subtitle="Highest authority in the system" icon={<Users className="size-4" />} />
          <div className="divide-y divide-border">
            {instructions.slice(0, 4).map((item) => (
              <div key={item.id} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={item.priority === "high" ? "danger" : item.priority === "low" ? "neutral" : "primary"}>{item.priority}</Badge>
                  <span className="text-[9.5px] text-muted-2">{relativeTime(item.at)}</span>
                </div>
                <p className="mt-1 text-[11px] leading-4 text-foreground">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="p-3">
            <Button size="sm" variant="secondary" className="w-full" icon={<Send className="size-3.5" />} onClick={() => setOpen(true)}>
              New instruction
            </Button>
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={tab}
              onValueChange={setTab}
              size="sm"
              tabs={[
                { id: "delegations", label: "Active delegations", count: working.length },
                { id: "queue", label: "Waiting", count: queued.length },
                { id: "context", label: "Shared context", count: masterOrchestrator.sharedContextItems },
              ]}
            />
            <SourceTag source="demo" />
          </div>

          {tab === "delegations" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-2/40 text-[10px] text-muted-2">
                    <th className="px-4 py-2 font-medium">Agent</th>
                    <th className="px-4 py-2 font-medium">Current objective</th>
                    <th className="px-4 py-2 font-medium">Department</th>
                    <th className="px-4 py-2 font-medium">Model</th>
                    <th className="px-4 py-2 text-right font-medium">Latency</th>
                    <th className="px-4 py-2 font-medium">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {working.slice(0, 8).map((agent) => (
                    <tr key={agent.slug} className="border-b border-border/70 last:border-0 hover:bg-surface-2/40">
                      <td className="px-4 py-2.5">
                        <Link href={`/agents/${agent.slug}`} className="text-[11.5px] font-medium hover:text-primary">{agent.name}</Link>
                      </td>
                      <td className="max-w-[320px] truncate px-4 py-2.5 text-[11px] text-muted">{agent.currentTask ?? "Monitoring inbound signals"}</td>
                      <td className="px-4 py-2.5"><Badge tone="outline" className="capitalize">{agent.department}</Badge></td>
                      <td className="px-4 py-2.5 text-[10.5px] text-muted-2">{agent.model}</td>
                      <td className="px-4 py-2.5 text-right text-[11px] tabular">{agent.metrics.avgLatencySec}s</td>
                      <td className="px-4 py-2.5 text-[10.5px] text-muted-2">{relativeTime(agent.lastActiveAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "queue" && (
            <div className="divide-y divide-border">
              {pending.map((item) => (
                <div key={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="accent">{item.kind.replace("_", " ")}</Badge>
                      <span className="text-[10px] text-muted-2">{item.requestedBy}</span>
                    </div>
                    <p className="mt-1 text-[11.5px] font-medium">{item.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">{item.summary}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="xs" variant="ghost" onClick={() => { decideApproval(item.id, "revision", "Sent back from AI Headquarters."); push({ title: "Revision requested", variant: "warning" }); }}>
                      Revise
                    </Button>
                    <Button size="xs" variant="success" onClick={() => { decideApproval(item.id, "approved"); push({ title: "Approved", description: item.title, variant: "success" }); }}>
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
              {pending.length === 0 && <EmptyState title="Queue is clear" description="Every pending decision has been resolved." />}
            </div>
          )}

          {tab === "context" && (
            <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Customer memory", value: "412 records", detail: "Preferences, objections, consent flags" },
                { label: "Brand memory", value: "38 rules", detail: "Voice, claims, banned phrases" },
                { label: "Pricing context", value: "96 chunks", detail: "November price list, BN + EN" },
                { label: "Policy context", value: "112 chunks", detail: "Warranty, refunds, escalation" },
              ].map((item) => (
                <div key={item.label} className="bg-card p-3.5">
                  <p className="text-[10.5px] font-medium text-foreground">{item.label}</p>
                  <p className="mt-1 text-[15px] font-medium tabular">{item.value}</p>
                  <p className="mt-0.5 text-[10px] text-muted-2">{item.detail}</p>
                </div>
              ))}
              <div className="bg-card p-3.5 sm:col-span-2 lg:col-span-4">
                <div className="flex items-start gap-2">
                  <BrainCircuit className="mt-0.5 size-3.5 text-accent" />
                  <p className="text-[10.5px] leading-4 text-muted">
                    Context is assembled per task, never shared wholesale. Agents only receive the
                    documents their department is scoped to, and every retrieval is recorded so you can
                    answer “why did it say that?” months later.
                  </p>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Send an instruction to the orchestrator"
        description="Instructions are recorded in the audit log and become the highest-priority objective until completed or superseded."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Send className="size-3.5" />}
              onClick={() => {
                if (objective.trim().length < 12) {
                  push({ title: "Instruction is too short", description: "Add at least one concrete outcome.", variant: "error" });
                  return;
                }
                setInstructions((prev) => [
                  { id: `IN-${prev.length + 1}`, text: objective.trim(), at: new Date().toISOString(), priority },
                  ...prev,
                ]);
                setOpen(false);
                push({
                  title: "Instruction accepted",
                  description: "The orchestrator will plan against it and return any approval it needs.",
                  variant: "success",
                });
              }}
            >
              Send instruction
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Objective" required hint="State the outcome and the constraint. Vague instructions produce vague plans.">
            <Textarea value={objective} onChange={(event) => setObjective(event.target.value)} rows={4} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Priority">
              <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </Select>
            </Field>
            <Field label="Notify">
              <Input value="Arif Rahman Chowdhury (owner)" readOnly />
            </Field>
          </div>
          <div className="rounded-lg border border-border bg-surface-2/60 p-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-foreground">
              <Zap className="size-3 text-warning" /> Guardrails that still apply
            </p>
            <ul className="mt-1.5 space-y-1 text-[10.5px] text-muted">
              <li className="flex items-center gap-1.5"><CircleCheck className="size-3 text-success" /> Daily ad cap ৳5,000 and monthly cap ৳80,000</li>
              <li className="flex items-center gap-1.5"><CircleCheck className="size-3 text-success" /> Outbound calls need a consent record and your approval</li>
              <li className="flex items-center gap-1.5"><CircleCheck className="size-3 text-success" /> Refunds and discounts above 5% never auto-approve</li>
            </ul>
          </div>
        </div>
      </Modal>
    </>
  );
}
