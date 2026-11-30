"use client";

import { useDeferredValue, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Download,
  FileText,
  Megaphone,
  MessageSquareWarning,
  PhoneCall,
  RotateCcw,
  SquareCheck,
  SquarePen,
  Wallet,
  Workflow as WorkflowIcon,
  X,
} from "lucide-react";
import { Card, CardBody, CardFooter, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Separator } from "@/components/ui/primitives";
import { Field, Textarea, SearchInput, Select } from "@/components/ui/form";
import { ConfirmDialog, Modal, Tabs } from "@/components/ui/overlay";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { formatBdt, relativeTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { ProvenanceNote, RiskTag, SourceTag } from "@/components/domain/bits";
import type { Approval } from "@/lib/types";
import { cn } from "@/lib/utils";

const kindMeta: Record<Approval["kind"], { label: string; icon: typeof FileText }> = {
  content: { label: "Content publish", icon: Megaphone },
  budget: { label: "Ad budget", icon: Wallet },
  outbound_call: { label: "Outbound call", icon: PhoneCall },
  refund: { label: "Refund", icon: RotateCcw },
  workflow: { label: "Automation", icon: WorkflowIcon },
  policy: { label: "Policy change", icon: SquarePen },
};

const kindFilters: { id: Approval["kind"] | "all"; label: string }[] = [
  { id: "all", label: "All types" },
  { id: "content", label: "Content" },
  { id: "budget", label: "Budget" },
  { id: "outbound_call", label: "Calling" },
  { id: "refund", label: "Refunds" },
  { id: "workflow", label: "Automations" },
  { id: "policy", label: "Policy" },
];

export default function ApprovalsPage() {
  const approvals = useAppSelector((s) => s.approvals);
  const { decideApproval } = useAppActions();
  const { push } = useToast();
  const [tab, setTab] = useState<"pending" | "decided" | "all">("pending");
  const [kind, setKind] = useState<(typeof kindFilters)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeId, setActiveId] = useState<string | null>(() => approvals.find((item) => item.status === "pending")?.id ?? null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [action, setAction] = useState<"rejected" | "revision">("rejected");

  const { pending, decided, totalValue, highRisk, lowRisk } = useMemo(() => {
    const pend: Approval[] = [];
    const dec: Approval[] = [];
    const low: Approval[] = [];
    let val = 0;
    let high = 0;
    for (const item of approvals) {
      if (item.status === "pending") {
        pend.push(item);
        val += item.amountBdt ?? 0;
        if (item.risk === "high") high++;
        else if (item.risk === "low") low.push(item);
      } else {
        dec.push(item);
      }
    }
    return { pending: pend, decided: dec, totalValue: val, highRisk: high, lowRisk: low };
  }, [approvals]);

  const list = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return approvals
      .filter((item) => {
        if (tab === "pending" && item.status !== "pending") return false;
        if (tab === "decided" && item.status === "pending") return false;
        if (kind !== "all" && item.kind !== kind) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.requestedBy.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.status === "pending" ? -1 : 1) - (b.status === "pending" ? -1 : 1));
  }, [approvals, tab, kind, deferredQuery]);

  const active = useMemo(() => approvals.find((item) => item.id === activeId) ?? list[0] ?? null, [approvals, activeId, list]);

  const decide = (item: Approval, decision: "approved" | "rejected" | "revision", note?: string) => {
    decideApproval(item.id, decision, note);
    push({
      title:
        decision === "approved"
          ? "Approved"
          : decision === "rejected"
            ? "Rejected"
            : "Revision requested",
      description: `${item.id} · ${item.title}. Written to the audit log with your name and timestamp.`,
      variant: decision === "approved" ? "success" : decision === "rejected" ? "error" : "info",
    });
    const next = approvals.find((candidate) => candidate.status === "pending" && candidate.id !== item.id);
    setActiveId(next?.id ?? null);
    setRejectOpen(false);
    setRejectNote("");
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <SquareCheck className="size-3" /> Human in the loop
          </>
        }
        title="Approvals"
        description="The queue that keeps autonomy honest. Content, budgets, refunds and outbound calls wait here until a named human decides."
        meta={
          <>
            <Badge tone="warning" dot>{pending.length} waiting</Badge>
            <Badge tone={highRisk ? "danger" : "neutral"}>{highRisk} high risk</Badge>
            <SourceTag source="demo" />
            <span className="text-[11px] text-muted-2">Median decision time this month: 38 minutes</span>
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() => {
                downloadCsv(
                  "rongdhonu-approvals",
                  approvals.map((item) => ({
                    id: item.id,
                    kind: item.kind,
                    title: item.title,
                    risk: item.risk,
                    status: item.status,
                    amount_bdt: item.amountBdt ?? "",
                    requested_by: item.requestedBy,
                    created_at: item.createdAt,
                  })),
                );
                push({ title: "Queue exported", description: `${approvals.length} approval rows downloaded as CSV.`, variant: "success" });
              }}
            >
              Export
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Check className="size-3.5" />}
              disabled={lowRisk.length === 0}
              onClick={() => setBulkOpen(true)}
            >
              Approve {lowRisk.length} low-risk
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Awaiting you</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">{pending.length}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Oldest request is {relativeTime(pending[pending.length - 1]?.createdAt ?? new Date().toISOString())}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Money movement requested</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">{formatBdt(totalValue)}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Refund + budget increase · nothing released yet</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">High-risk requests</p>
          <p className={cn("mt-1.5 text-[22px] font-medium tabular", highRisk ? "text-danger" : "")}>{highRisk}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">Require a second factor in production</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted">Decided this month</p>
          <p className="mt-1.5 text-[22px] font-medium tabular">64</p>
          <p className="mt-1 text-[10.5px] text-muted-2">57 approved · 4 rejected · 3 revisions</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <div className="border-b border-border p-3">
            <Tabs
              value={tab}
              onValueChange={setTab}
              size="sm"
              tabs={[
                { id: "pending", label: "Pending", count: pending.length },
                { id: "decided", label: "Decided", count: decided.length },
                { id: "all", label: "All", count: approvals.length },
              ]}
            />
            <div className="mt-2 flex gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search approvals…" className="flex-1" />
              <Select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} aria-label="Filter by type" className="h-8 w-32 text-[12px]">
                {kindFilters.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <ul className="max-h-[620px] divide-y divide-border overflow-y-auto">
            {list.length === 0 && (
              <li className="px-4 py-12 text-center">
                <SquareCheck className="mx-auto size-5 text-success" />
                <p className="mt-2 text-[12.5px] font-medium">Nothing waiting</p>
                <p className="mt-0.5 text-[11px] text-muted">The queue is clear for this filter.</p>
              </li>
            )}
            {list.map((item) => {
              const Icon = kindMeta[item.kind].icon;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setActiveId(item.id)}
                    className={cn(
                      "flex w-full gap-3 px-3.5 py-3 text-left transition-colors",
                      active?.id === item.id ? "bg-primary-soft/60" : "hover:bg-surface-2/60",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border",
                        item.risk === "high"
                          ? "border-danger/25 bg-danger-soft text-danger"
                          : item.risk === "medium"
                            ? "border-warning/25 bg-warning-soft text-warning"
                            : "border-border bg-surface-2 text-muted",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-medium">{item.title}</span>
                        {item.status === "pending" ? (
                          <span className="size-1.5 shrink-0 rounded-full bg-warning" />
                        ) : item.status === "approved" ? (
                          <Check className="size-3 shrink-0 text-success" />
                        ) : item.status === "rejected" ? (
                          <X className="size-3 shrink-0 text-danger" />
                        ) : (
                          <SquarePen className="size-3 shrink-0 text-warning" />
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-muted">
                        {kindMeta[item.kind].label} · {item.requestedBy}
                        {item.amountBdt ? ` · ${formatBdt(item.amountBdt)}` : ""}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-muted-2">
                        {item.id} · {relativeTime(item.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {active ? (
          <Card className="self-start">
            <CardHeader
              title={active.title}
              subtitle={`${kindMeta[active.kind].label} · requested by ${active.requestedBy} · ${relativeTime(active.createdAt)}`}
              icon={<FileText className="size-4" />}
              actions={
                <>
                  <RiskTag risk={active.risk} />
                  <Badge tone={active.status === "pending" ? "warning" : active.status === "approved" ? "success" : active.status === "rejected" ? "danger" : "accent"}>
                    {active.status}
                  </Badge>
                </>
              }
            />
            <CardBody className="space-y-4">
              <p className="text-[12.5px] leading-5 text-foreground">{active.summary}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-[10.5px] text-muted-2">Request reference</p>
                  <p className="mt-1 font-mono text-[11.5px]">{active.id}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-2">Agent slug: {active.agentSlug}</p>
                </div>
                <div className="rounded-lg border border-border bg-surface p-3">
                  <p className="text-[10.5px] text-muted-2">
                    {active.amountBdt ? "Amount requested" : "Decision type"}
                  </p>
                  <p className="mt-1 text-[13px] font-medium tabular">
                    {active.amountBdt ? formatBdt(active.amountBdt) : kindMeta[active.kind].label}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted-2">
                    {active.amountBdt ? "Nothing is released until you approve" : "No money movement attached"}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11.5px] font-medium">Evidence the agent attached</p>
                {active.evidence?.length ? (
                  <ul className="space-y-1.5">
                    {active.evidence.map((item) => (
                      <li key={item} className="flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11.5px] text-muted">
                        <Check className="size-3 shrink-0 text-success" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-md border border-dashed border-border px-3 py-3 text-[11px] text-muted">
                    This request has no attached evidence. Ask the agent for its reasoning before approving.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-warning/20 bg-warning-soft/50 p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-warning">
                  <MessageSquareWarning className="size-3.5" /> What happens if you approve
                </p>
                <p className="mt-1 text-[11px] leading-4 text-muted">
                  {active.kind === "refund"
                    ? "A refund instruction is queued to the payment provider. It is idempotent and cannot be reversed from this screen."
                    : active.kind === "budget"
                      ? "The daily budget on the named campaign changes within 5 minutes. Spend caps still apply."
                      : active.kind === "outbound_call"
                        ? "The voice provider dials the listed number once, within the consent window, and records the outcome."
                        : active.kind === "content"
                          ? "The post is published to the selected channels at the scheduled time. You can pause the queue after publishing."
                          : active.kind === "workflow"
                            ? "The automation is enabled and will trigger on its next matching event."
                            : "The policy takes effect immediately for the named scope and is versioned."}
                </p>
              </div>

              <ProvenanceNote>
                Demo approval — deciding here updates local state and the in-browser audit trail only. No content is published,
                no money moves, no call is placed.
              </ProvenanceNote>
            </CardBody>
            <CardFooter>
              <span className="text-[10.5px] text-muted-2">Decision is logged with name, time and IP</span>
              {active.status === "pending" ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<SquarePen className="size-3.5" />}
                    onClick={() => {
                      setAction("revision");
                      setRejectOpen(true);
                    }}
                  >
                    Request revision
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={<X className="size-3.5" />}
                    onClick={() => {
                      setAction("rejected");
                      setRejectOpen(true);
                    }}
                  >
                    Reject
                  </Button>
                  <Button size="sm" variant="primary" icon={<Check className="size-3.5" />} onClick={() => decide(active, "approved")}>
                    Approve
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[11.5px] text-muted">
                  <CalendarClock className="size-3.5" />
                  Decided {relativeTime(active.createdAt)} · reopen by asking the agent to resubmit
                </div>
              )}
            </CardFooter>
          </Card>
        ) : (
          <Card className="flex min-h-[320px] items-center justify-center p-8 text-center">
            <div>
              <SquareCheck className="mx-auto size-6 text-success" />
              <p className="mt-2 text-[13px] font-medium">Queue clear</p>
              <p className="mt-1 max-w-sm text-[11.5px] text-muted">
                Nothing is waiting for a human decision. Agents continue inside their granted scopes.
              </p>
            </div>
          </Card>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="What always needs a human" subtitle="These rules cannot be overridden by an agent, only by policy version." icon={<SquareCheck className="size-4" />} />
          <CardBody>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[
                "Any refund, credit note or price exception",
                "Daily ad budget above the tenant cap",
                "Outbound calls and recordings",
                "Publishing a post with a client photograph",
                "Changing a customer-facing policy",
                "Granting a high-risk capability to an agent",
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2 rounded-md border border-border bg-surface px-2.5 py-2 text-[11.5px] text-muted">
                  <Check className="mt-0.5 size-3 shrink-0 text-success" />
                  {rule}
                </li>
              ))}
            </ul>
            <Separator className="my-3" />
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted-2">Policy version 14 · owner: Arif Rahman Chowdhury</p>
              <Button size="sm" variant="ghost" onClick={() => push({ title: "Policy editor", description: "Policy editing lives in Settings → Guardrails.", variant: "info" })}>
                View rules
              </Button>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Decision quality" subtitle="How often approvals are later reversed — a signal your thresholds are wrong." icon={<CalendarClock className="size-4" />} />
          <CardBody className="space-y-3">
            {[
              { label: "Approvals reversed within 7 days", value: "1.6%", note: "1 of 57 — a content post paused for a caption error." },
              { label: "Requests sent back for revision", value: "4.7%", note: "3 of 64 — mostly missing evidence." },
              { label: "Median time to decide", value: "38m", note: "Within the 4-hour approval timeout." },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2.5 last:border-0 last:pb-0">
                <div>
                  <p className="text-[11.5px] font-medium">{row.label}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-2">{row.note}</p>
                </div>
                <span className="shrink-0 text-[13px] font-medium tabular">{row.value}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={action === "rejected" ? "Reject this request" : "Request a revision"}
        description={action === "rejected" ? "The agent is told why, and stops. Rejection is reversible only by resubmission." : "The agent revises and resubmits. The reason is attached to the new version."}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button
              variant={action === "rejected" ? "danger" : "primary"}
              size="sm"
              disabled={rejectNote.trim().length < 4}
              onClick={() => active && decide(active, action, rejectNote)}
            >
              {action === "rejected" ? "Reject request" : "Send back"}
            </Button>
          </>
        }
      >
        <Field label="Reason (required)" hint="This is shown to the requesting agent and stored in the audit log.">
          <Textarea
            value={rejectNote}
            onChange={(event) => setRejectNote(event.target.value)}
            placeholder={action === "rejected" ? "e.g. Discount framing contradicts the brand policy." : "e.g. Add the client's written photo permission to the evidence."}
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onConfirm={() => {
          lowRisk.forEach((item) => decideApproval(item.id, "approved"));
          push({
            title: `${lowRisk.length} low-risk requests approved`,
            description: "Each approval is individually recorded in the audit log. High-risk items were left untouched.",
            variant: "success",
          });
        }}
        title="Approve every low-risk request?"
        description={`${lowRisk.length} content and automation requests will be approved in one action. High-risk requests stay in the queue.`}
        confirmLabel="Approve all low-risk"
      />
    </>
  );
}
