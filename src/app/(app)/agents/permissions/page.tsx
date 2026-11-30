"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  KeyRound,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  TriangleExclamationPoint,
  X,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { SearchInput, Select, Switch } from "@/components/ui/form";
import { Modal, Sheet } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { departments } from "@/lib/data/agents";
import { auditLog } from "@/lib/data/metrics";
import { relativeTime } from "@/lib/format";
import { ProvenanceNote, RiskTag, SourceTag } from "@/components/domain/bits";
import type { Agent, Autonomy } from "@/lib/types";
import { cn } from "@/lib/utils";

type CapabilityId = "reply" | "publish" | "spend" | "call" | "refund" | "kb" | "export" | "workflow";

const capabilities: { id: CapabilityId; label: string; short: string; risk: "low" | "medium" | "high"; note: string }[] = [
  { id: "reply", label: "Reply to customers", short: "Reply", risk: "low", note: "Send messages on connected channels within the approved script." },
  { id: "publish", label: "Publish content", short: "Publish", risk: "medium", note: "Push approved posts to Facebook or Instagram." },
  { id: "spend", label: "Move ad budget", short: "Spend", risk: "high", note: "Change daily budgets or launch campaigns." },
  { id: "call", label: "Place outbound calls", short: "Call", risk: "high", note: "Dial a customer number. Requires recorded consent and a verified provider." },
  { id: "refund", label: "Issue a refund", short: "Refund", risk: "high", note: "Release money back to a customer." },
  { id: "kb", label: "Edit knowledge", short: "Knowledge", risk: "medium", note: "Write new facts into the customer-facing knowledge base." },
  { id: "export", label: "Export customer data", short: "Export", risk: "high", note: "Download CRM records outside the workspace." },
  { id: "workflow", label: "Run automations", short: "Automate", risk: "low", note: "Trigger an existing workflow or create a new one." },
];

const autonomyMeta: Record<Autonomy, { label: string; tone: "neutral" | "primary" | "accent" | "success"; body: string }> = {
  readonly: { label: "Read-only", tone: "neutral", body: "Can read context, cannot act." },
  recommend: { label: "Recommend", tone: "primary", body: "Drafts a proposal for a human." },
  approve: { label: "Act with approval", tone: "accent", body: "Acts only after a human approves each run." },
  autonomous: { label: "Autonomous", tone: "success", body: "Acts within policy and spend caps." },
};

function seedAllowed(agent: Agent, capability: CapabilityId): boolean {
  if (!agent.enabled) return false;
  const level = agent.autonomy;
  if (level === "readonly") return capability === "kb" || capability === "workflow" ? false : false;
  if (level === "recommend") return false;
  const risky = capability === "spend" || capability === "refund" || capability === "call";
  if (level === "approve") return !risky || agent.requiresApproval;
  // autonomous: deterministic exceptions to keep the matrix honest
  if (capability === "refund") return false;
  if (capability === "export") return agent.department === "consultancy";
  if (capability === "call") return agent.department === "voice" && agent.slug === "incoming-call";
  if (capability === "spend") return agent.department === "advertising" && agent.requiresApproval;
  if (capability === "publish") return agent.department === "marketing";
  return true;
}

const AUDIT_COLUMNS: Column<{ id: string; agent: string; text: string; at: string }>[] = [
  {
    id: "text",
    header: "Change",
    cell: (row) => (
      <div>
        <p className="text-[12px]">{row.text}</p>
        <p className="text-[10.5px] text-muted-2">{row.agent}</p>
      </div>
    ),
    accessor: (row) => row.text,
  },
  { id: "at", header: "When", width: "110px", align: "right", cell: (row) => <span className="text-[11px] text-muted-2">{relativeTime(row.at)}</span>, accessor: (row) => row.at },
];

const PermissionMatrixRow = memo(function PermissionMatrixRow({
  agent,
  rowBits,
  onSelect,
  onToggle,
}: {
  agent: Agent;
  rowBits: number;
  onSelect: (agent: Agent) => void;
  onToggle: (agent: Agent, capability: (typeof capabilities)[number]) => void;
}) {
  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-surface-2/40">
      <td className="px-4 py-1.5">
        <button onClick={() => onSelect(agent)} className="group flex items-center gap-2 text-left">
          <span className="flex size-6 items-center justify-center rounded-md border border-border bg-surface-2 text-muted">
            <Bot className="size-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium group-hover:text-primary">{agent.name}</span>
            <span className="block truncate text-[10px] text-muted-2">{agent.role}</span>
          </span>
        </button>
      </td>
      <td className="px-3 py-1.5">
        <Badge tone={autonomyMeta[agent.autonomy].tone}>{autonomyMeta[agent.autonomy].label}</Badge>
      </td>
      {capabilities.map((capability, bitIndex) => {
        const allowed = Boolean((rowBits >> bitIndex) & 1);
        return (
          <td key={capability.id} className="px-1 py-1.5 text-center">
            <button
              onClick={() => onToggle(agent, capability)}
              aria-label={`${allowed ? "Revoke" : "Grant"} ${capability.label} for ${agent.name}`}
              aria-pressed={allowed}
              className={cn(
                "mx-auto flex size-6 items-center justify-center rounded-md border transition-colors",
                allowed
                  ? capability.risk === "high"
                    ? "border-warning/30 bg-warning-soft text-warning hover:bg-warning/20"
                    : "border-success/25 bg-success-soft text-success hover:bg-success/15"
                  : "border-border bg-surface-2 text-muted-2 hover:border-border-strong hover:text-foreground",
              )}
            >
              {allowed ? <Check className="size-3" /> : <X className="size-3" />}
            </button>
          </td>
        );
      })}
    </tr>
  );
});

export default function AgentPermissionsPage() {
  const agents = useAppSelector((s) => s.agents);
  const autonomy = useAppSelector((s) => s.autonomy);
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  const { setAgentAutonomy, setAgentApproval } = useAppActions();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [dept, setDept] = useState("all");
  const [selected, setSelected] = useState<Agent | null>(null);
  const [simOpen, setSimOpen] = useState(false);
  const [sim, setSim] = useState({ agent: agents[0]?.slug ?? "", capability: "spend" as CapabilityId });
  const [changes, setChanges] = useState<{ id: string; agent: string; text: string; at: string }[]>(() => [
    { id: "PC-1", agent: "Campaign Optimization Agent", text: "Budget increase moved from autonomous to approval-required", at: new Date(Date.now() - 3 * 3600_000).toISOString() },
    { id: "PC-2", agent: "Outbound Calling Agent", text: "Outbound calling disabled pending provider verification", at: new Date(Date.now() - 26 * 3600_000).toISOString() },
    { id: "PC-3", agent: "Comment Management Agent", text: "Comment replies granted without per-message approval", at: new Date(Date.now() - 4 * 86_400_000).toISOString() },
  ]);

  const [matrix, setMatrix] = useState<Record<string, boolean>>(() => {
    const seeded: Record<string, boolean> = {};
    agents.forEach((agent) => {
      capabilities.forEach((capability) => {
        seeded[`${agent.slug}:${capability.id}`] = seedAllowed(agent, capability.id);
      });
    });
    return seeded;
  });

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return agents.filter((agent) => {
      if (dept !== "all" && agent.department !== dept) return false;
      if (!q) return true;
      return agent.name.toLowerCase().includes(q) || agent.role.toLowerCase().includes(q);
    });
  }, [agents, deferredQuery, dept]);

  const toggle = useCallback((agent: Agent, capability: (typeof capabilities)[number]) => {
    const key = `${agent.slug}:${capability.id}`;
    setMatrix((prev) => {
      const next = !prev[key];
      if (next && !agent.enabled) {
        push({ title: "Agent is paused", description: "Enable the agent before granting capabilities.", variant: "warning" });
        return prev;
      }
      if (next && capability.risk === "high" && agent.autonomy !== "autonomous") {
        push({
          title: "High-risk capability needs an autonomy upgrade",
          description: `${agent.name} is set to "${autonomyMeta[agent.autonomy].label}". Set it to Autonomous first.`,
          variant: "warning",
        });
        return prev;
      }
      setChanges((prevChanges) => [
        {
          id: `PC-${Math.random().toString(36).slice(2, 7)}`,
          agent: agent.name,
          text: `${capability.label} ${next ? "granted" : "revoked"}`,
          at: new Date().toISOString(),
        },
        ...prevChanges,
      ]);
      push({
        title: next ? "Capability granted" : "Capability revoked",
        description: `${agent.name} · ${capability.label}. Recorded in the audit log.`,
        variant: next ? "success" : "info",
      });
      return { ...prev, [key]: next };
    });
  }, [push]);

  const autonomyCounts = useMemo(
    () =>
      (["readonly", "recommend", "approve", "autonomous"] as Autonomy[]).map((level) => ({
        level,
        count: agents.filter((agent) => agent.autonomy === level).length,
      })),
    [agents],
  );

  const { granted, highRiskGranted } = useMemo(() => {
    let totalGranted = 0;
    let totalHigh = 0;
    for (const agent of agents) {
      for (const capability of capabilities) {
        if (matrix[`${agent.slug}:${capability.id}`]) {
          totalGranted++;
          if (capability.risk === "high") totalHigh++;
        }
      }
    }
    return { granted: totalGranted, highRiskGranted: totalHigh };
  }, [agents, matrix]);

  const simAgent = useMemo(() => agents.find((agent) => agent.slug === sim.agent), [agents, sim.agent]);
  const simCapability = useMemo(() => capabilities.find((capability) => capability.id === sim.capability)!, [sim.capability]);
  const simVerdict = useMemo(() => {
    if (!simAgent) return { allowed: false, reasons: ["No agent selected"] };
    if (emergencyStopped) return { allowed: false, reasons: ["Emergency stop is engaged", "All actions are halted at the gateway"] };
    const reasons: string[] = [];
    if (!simAgent.enabled) reasons.push("Agent is paused");
    if (!matrix[`${simAgent.slug}:${simCapability.id}`]) reasons.push(`Capability "${simCapability.label}" is not granted`);
    if (simCapability.risk === "high" && simAgent.autonomy !== "autonomous") reasons.push("High-risk capability requires autonomous mode");
    if (simCapability.id === "spend" && autonomy.dailySpendCapBdt < 1000) reasons.push("Daily spend cap is below the minimum");
    if (simCapability.id === "call" && !autonomy.outboundCallingEnabled) reasons.push("Outbound calling is disabled in guardrails");
    return { allowed: reasons.length === 0, reasons };
  }, [simAgent, simCapability, matrix, emergencyStopped, autonomy]);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3" /> Workforce / permissions
          </>
        }
        title="Permissions & autonomy"
        description="A capability is only as safe as the smallest scope you can give it. Grant per agent, gate high-risk actions, and prove who changed what."
        meta={
          <>
            <Badge tone="success" dot>Deny-by-default policy active</Badge>
            <SourceTag source="demo" />
            <span className="text-[11px] text-muted-2">Policy version 14 · 8 capabilities · 34 agents</span>
          </>
        }
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<SlidersHorizontal className="size-3.5" />} onClick={() => setSimOpen(true)}>
              Simulate an action
            </Button>
            <Button size="sm" variant="primary" icon={<KeyRound className="size-3.5" />} onClick={() => setSimOpen(true)}>
              Access review
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Capabilities granted</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">{granted}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">of {agents.length * capabilities.length} possible pairs</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">High-risk grants</p>
          <div className="mt-1.5 flex items-end gap-2">
            <p className={cn("text-[22px] font-medium tabular", highRiskGranted > 6 ? "text-warning" : "")}>{highRiskGranted}</p>
            <Badge tone="warning">review quarterly</Badge>
          </div>
          <p className="mt-1 text-[10.5px] text-muted-2">Spend, refunds, outbound calls, data export</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Agents on autonomous</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">{autonomyCounts[3].count}</p>
          <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-3">
            {autonomyCounts.map((item, index) => (
              <div
                key={item.level}
                style={{ width: `${(item.count / agents.length) * 100}%` }}
                className={["bg-muted-2", "bg-primary", "bg-accent", "bg-success"][index]}
              />
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Blocked by guardrails</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">37</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Attempts refused this month · all logged</p>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Autonomy ladder"
          subtitle="The ladder is per agent and per capability. A global switch never overrides an agent-level denial."
          icon={<SlidersHorizontal className="size-4" />}
          actions={<Badge tone="outline">{agents.length} agents</Badge>}
        />
        <CardBody className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {autonomyCounts.map((item, index) => (
            <div
              key={item.level}
              className={cn(
                "rounded-lg border p-3",
                index === 3 ? "border-success/25 bg-success-soft/40" : index === 2 ? "border-accent/25 bg-accent-soft/30" : "border-border bg-surface",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium">{autonomyMeta[item.level].label}</span>
                <span className="text-[11px] tabular text-muted">{item.count}</span>
              </div>
              <p className="mt-1 text-[10.5px] leading-4 text-muted">{autonomyMeta[item.level].body}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={["bg-muted-2", "bg-primary", "bg-accent", "bg-success"][index]}
                  style={{ width: `${(item.count / agents.length) * 100}%`, height: "100%" }}
                />
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Capability matrix"
          subtitle="Click any cell to grant or revoke. High-risk grants require the agent to be autonomous."
          icon={<Lock className="size-4" />}
          actions={
            <div className="flex items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Find an agent…" className="w-52" />
              <Select value={dept} onChange={(event) => setDept(event.target.value)} aria-label="Department" className="h-8 w-44 text-[12px]">
                <option value="all">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </Select>
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-2/40">
                <th className="px-4 py-2.5 text-left text-[10.5px] font-medium text-muted-2">Agent</th>
                <th className="px-3 py-2.5 text-left text-[10.5px] font-medium text-muted-2">Autonomy</th>
                {capabilities.map((capability) => (
                  <th key={capability.id} className="px-1 py-2.5 text-center text-[10.5px] font-medium text-muted-2" title={capability.note}>
                    <span className={cn(capability.risk === "high" && "text-warning")}>{capability.short}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((agent) => {
                let rowBits = 0;
                for (let bitIndex = 0; bitIndex < capabilities.length; bitIndex++) {
                  if (matrix[`${agent.slug}:${capabilities[bitIndex].id}`]) rowBits |= 1 << bitIndex;
                }
                return (
                  <PermissionMatrixRow
                    key={agent.slug}
                    agent={agent}
                    rowBits={rowBits}
                    onSelect={setSelected}
                    onToggle={toggle}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5">
          <div className="flex items-center gap-3 text-[10.5px] text-muted-2">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-success-soft ring-1 ring-success/30" /> granted</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-warning-soft ring-1 ring-warning/30" /> high-risk grant</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-surface-2 ring-1 ring-border" /> denied</span>
          </div>
          <span className="text-[10.5px] text-muted-2">Showing {filtered.length} agents · changes are local to this demo session</span>
        </div>
      </Card>

      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="card-contain">
          <CardHeader title="Recent permission changes" subtitle="Every grant and revocation is attributed and immutable." icon={<ShieldCheck className="size-4" />} />
          <DataTable data={changes} columns={AUDIT_COLUMNS} pageSize={5} dense />
        </Card>
        <Card>
          <CardHeader title="Guardrail health" subtitle="Three policies carry most of the safety load." icon={<TriangleExclamationPoint className="size-4" />} />
          <CardBody className="space-y-4">
            {[
              { label: "Human approval on money movement", value: 100, note: "Refunds and budget changes always require a human." },
              { label: "Consent before outbound contact", value: 96, note: "2 leads lack recorded consent and are excluded from cadence." },
              { label: "Knowledge grounding", value: 88, note: "12 of 100 sampled replies cited no source chunk." },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-foreground">{item.label}</span>
                  <span className="text-[11px] tabular text-muted">{item.value}%</span>
                </div>
                <Progress value={item.value} tone={item.value === 100 ? "success" : item.value > 90 ? "primary" : "warning"} />
                <p className="mt-1 text-[10.5px] text-muted-2">{item.note}</p>
              </div>
            ))}
            <Link href="/security" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
              Open security & audit <ArrowRight className="size-3" />
            </Link>
          </CardBody>
        </Card>
      </div>

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Agent"}
        description={selected ? `${selected.role} · ${selected.department} · ${MODEL_LABEL(selected.model)}` : undefined}
        footer={
          selected && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setAgentApproval(selected.slug, !selected.requiresApproval);
                push({
                  title: "Approval requirement updated",
                  description: `${selected.name} now ${selected.requiresApproval ? "acts without" : "requires"} per-run approval.`,
                  variant: "success",
                });
              }}
            >
              {selected.requiresApproval ? "Allow without per-run approval" : "Require per-run approval"}
            </Button>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3">
              <div>
                <p className="text-[10.5px] text-muted-2">Current autonomy</p>
                <p className="text-[13px] font-medium">{autonomyMeta[selected.autonomy].label}</p>
              </div>
              <RiskTag risk={selected.department === "advertising" || selected.department === "voice" ? "high" : "medium"} />
            </div>
            <div>
              <p className="mb-2 text-[11.5px] font-medium">Set autonomy</p>
              <div className="grid gap-1.5">
                {(["readonly", "recommend", "approve", "autonomous"] as Autonomy[]).map((level) => (
                  <button
                    key={level}
                    onClick={() => {
                      setAgentAutonomy(selected.slug, level);
                      setSelected({ ...selected, autonomy: level });
                      push({ title: "Autonomy updated", description: `${selected.name} → ${autonomyMeta[level].label}.`, variant: "success" });
                    }}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors",
                      selected.autonomy === level ? "border-primary/40 bg-primary-soft" : "border-border bg-surface hover:border-border-strong",
                    )}
                  >
                    <span>
                      <span className="block text-[12px] font-medium">{autonomyMeta[level].label}</span>
                      <span className="block text-[10.5px] text-muted">{autonomyMeta[level].body}</span>
                    </span>
                    {selected.autonomy === level && <Check className="size-3.5 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
            <Switch
              checked={selected.requiresApproval}
              onCheckedChange={(value) => {
                setAgentApproval(selected.slug, value);
                setSelected({ ...selected, requiresApproval: value });
              }}
              label="Require approval for every run"
              description="Adds the run to your approvals queue before any external action."
            />
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[11px] font-medium">Capabilities in scope</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {capabilities.map((capability) => (
                  <Badge
                    key={capability.id}
                    tone={matrix[`${selected.slug}:${capability.id}`] ? (capability.risk === "high" ? "warning" : "success") : "outline"}
                  >
                    {capability.short}
                  </Badge>
                ))}
              </div>
              <Link href={`/agents/${selected.slug}`} className="mt-3 inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline">
                Open agent profile <ArrowRight className="size-3" />
              </Link>
            </div>
          </div>
        )}
      </Sheet>

      <Modal
        open={simOpen}
        onClose={() => setSimOpen(false)}
        title="Guardrail simulator"
        description="Check whether an action would pass the policy engine before you let an agent run."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setSimOpen(false)}>Close</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                push({
                  title: simVerdict.allowed ? "Action would be allowed" : "Action would be blocked",
                  description: simVerdict.allowed
                    ? "Policy engine returns allow. The call is still written to the audit log."
                    : simVerdict.reasons[0],
                  variant: simVerdict.allowed ? "success" : "warning",
                });
              }}
            >
              Evaluate
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium">Agent</span>
              <Select value={sim.agent} onChange={(event) => setSim({ ...sim, agent: event.target.value })}>
                {agents.map((agent) => (
                  <option key={agent.slug} value={agent.slug}>
                    {agent.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium">Action</span>
              <Select value={sim.capability} onChange={(event) => setSim({ ...sim, capability: event.target.value as CapabilityId })}>
                {capabilities.map((capability) => (
                  <option key={capability.id} value={capability.id}>
                    {capability.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <div
            className={cn(
              "rounded-lg border p-3",
              simVerdict.allowed ? "border-success/30 bg-success-soft" : "border-danger/25 bg-danger-soft",
            )}
          >
            <div className="flex items-center gap-2">
              {simVerdict.allowed ? <Check className="size-4 text-success" /> : <X className="size-4 text-danger" />}
              <p className="text-[12.5px] font-medium">{simVerdict.allowed ? "Allow" : "Deny"}</p>
            </div>
            {simVerdict.allowed ? (
              <p className="mt-1 text-[11.5px] text-muted">
                {simAgent?.name} may perform “{simCapability.label}” under tenant policy. Spend caps and emergency stop are still
                evaluated at execution time.
              </p>
            ) : (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11.5px] text-muted">
                {simVerdict.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-lg border border-border bg-surface p-3">
            <p className="text-[11px] font-medium">Tenant guardrails in force</p>
            <dl className="mt-1.5 space-y-1 text-[11px]">
              <div className="flex justify-between"><dt className="text-muted">Daily spend cap</dt><dd className="tabular">৳{autonomy.dailySpendCapBdt.toLocaleString("en-IN")}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Outbound calling</dt><dd>{autonomy.outboundCallingEnabled ? "enabled" : "disabled"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Recording consent</dt><dd>{autonomy.recordingConsentRequired ? "required" : "not required"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Emergency stop</dt><dd>{emergencyStopped ? "ENGAGED" : "off"}</dd></div>
            </dl>
          </div>
          <ProvenanceNote>
            Simulation only. No policy is changed and no agent is invoked. The last {auditLog.length} real audit entries are on the
            security page.
          </ProvenanceNote>
        </div>
      </Modal>
    </>
  );
}

function MODEL_LABEL(model: Agent["model"]) {
  return model === "fast" ? "Fast model" : model === "reasoning" ? "Reasoning model" : "Balanced model";
}
