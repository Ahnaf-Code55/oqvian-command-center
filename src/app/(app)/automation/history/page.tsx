"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CircleCheck, CirclePlay, Download, History, Search } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs, Modal } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput, Select } from "@/components/ui/form";
import { ProvenanceNote, SourceTag, StatusIcon } from "@/components/domain/bits";
import { workflowRunsSeed, workflowsSeed } from "@/lib/data/ops";
import { downloadCsv } from "@/lib/export";
import { formatDate, formatDuration, formatTime, relativeTime } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { WorkflowRun } from "@/lib/types";

type StatusFilter = "all" | WorkflowRun["status"];

const generated: WorkflowRun[] = (() => {
  const rnd = seeded(5501);
  const triggers: Record<string, string[]> = {
    "WF-101": ["Message from Nusrat Jahan", "Message from Imran Chowdhury", "Comment on a post", "Message from Sadia Rahman"],
    "WF-102": ["Lead LD-2612 created", "Lead LD-2614 created", "Lead LD-2616 created", "Lead LD-2618 created"],
    "WF-103": ["Weekly content plan", "Approved content batch"],
    "WF-105": ["Scheduled run", "Scheduled run"],
    "WF-106": ["Negative sentiment detected", "Refund keyword detected"],
    "WF-107": ["Scheduled run", "Spend threshold crossed"],
  };
  return Array.from({ length: 26 }, (_, index) => {
    const workflow = workflowsSeed[index % workflowsSeed.length];
    const roll = rnd();
    const failed = workflow.status === "draft" ? false : roll > 0.9;
    const running = !failed && roll > 0.86;
    const status: WorkflowRun["status"] = failed ? "failed" : running ? "running" : "success";
    const started = new Date(Date.now() - (index * 1_800_000 * (0.6 + rnd())));
    return {
      id: `WR-${9000 - (index + 12)}`,
      workflowId: workflow.id,
      workflowName: workflow.name,
      status,
      startedAt: started.toISOString(),
      durationSec: running ? 0 : Math.max(3, Math.round(workflow.avgDurationSec * (0.7 + rnd() * 0.8))),
      trigger: (triggers[workflow.id] ?? ["Scheduled run"])[Math.floor(rnd() * (triggers[workflow.id]?.length ?? 1))] ?? "Scheduled run",
      failedStep: failed ? `Step 1 · ${workflow.steps[0]?.agent ?? "Agent"}` : undefined,
      error: failed
        ? rnd() > 0.5
          ? "Meta Marketing API returned 401 (access token expired). Reconnect required."
          : "Upstream timeout after 30s. Retry scheduled with backoff."
        : undefined,
    };
  });
})();

export default function AutomationHistoryPage() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [workflowId, setWorkflowId] = useState("all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<WorkflowRun | null>(null);

  const allRuns = useMemo(() => [...workflowRunsSeed, ...generated].sort((a, b) => b.startedAt.localeCompare(a.startedAt)), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRuns.filter((run) => {
      if (status !== "all" && run.status !== status) return false;
      if (workflowId !== "all" && run.workflowId !== workflowId) return false;
      if (!q) return true;
      return (
        run.workflowName.toLowerCase().includes(q) ||
        run.trigger.toLowerCase().includes(q) ||
        run.id.toLowerCase().includes(q) ||
        (run.error ?? "").toLowerCase().includes(q)
      );
    });
  }, [allRuns, status, workflowId, query]);

  const counts = useMemo(
    () => ({
      all: allRuns.length,
      success: allRuns.filter((run) => run.status === "success").length,
      failed: allRuns.filter((run) => run.status === "failed").length,
      running: allRuns.filter((run) => run.status === "running").length,
    }),
    [allRuns],
  );

  const columns: Column<WorkflowRun>[] = [
    {
      id: "id",
      header: "Run",
      width: "110px",
      accessor: (row) => row.id,
      cell: (row) => <span className="font-mono text-[11px]">{row.id}</span>,
    },
    {
      id: "workflow",
      header: "Workflow",
      sortable: true,
      accessor: (row) => row.workflowName,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.workflowName}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.trigger}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      cell: (row) => (
        <span className="flex items-center gap-1.5">
          <StatusIcon status={row.status === "success" ? "success" : row.status === "failed" ? "failed" : "queued"} />
          <Badge tone={row.status === "success" ? "success" : row.status === "failed" ? "danger" : "primary"}>{row.status}</Badge>
        </span>
      ),
      accessor: (row) => row.status,
    },
    {
      id: "duration",
      header: "Duration",
      align: "right",
      width: "100px",
      sortable: true,
      accessor: (row) => row.durationSec,
      cell: (row) => <span className="tabular text-[11.5px]">{row.durationSec ? formatDuration(row.durationSec) : "running"}</span>,
    },
    {
      id: "started",
      header: "Started",
      align: "right",
      width: "150px",
      sortable: true,
      accessor: (row) => row.startedAt,
      cell: (row) => (
        <span className="text-[10.5px] text-muted-2">
          {formatDate(row.startedAt, { short: true })} · {formatTime(row.startedAt)}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <History className="size-3" /> Automation / history
          </>
        }
        title="Run history"
        description="Every workflow execution with its trigger, duration and outcome. Failed runs show the exact step and error."
        meta={
          <>
            <Badge tone="primary">{filtered.length} runs shown</Badge>
            <Badge tone="danger">{counts.failed} failed</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Download className="size-3.5" />}
            onClick={() =>
              downloadCsv(
                "rongdhonu-run-history",
                filtered.map((run) => ({
                  id: run.id,
                  workflow: run.workflowName,
                  status: run.status,
                  duration_sec: run.durationSec,
                  trigger: run.trigger,
                  started_at: run.startedAt,
                  failed_step: run.failedStep ?? "",
                  error: run.error ?? "",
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
          { label: "Total runs", value: counts.all, tone: "primary" as const, icon: <History className="size-3.5" /> },
          { label: "Succeeded", value: counts.success, tone: "success" as const, icon: <CircleCheck className="size-3.5" /> },
          { label: "Failed", value: counts.failed, tone: "danger" as const, icon: <AlertTriangle className="size-3.5" /> },
          { label: "Running", value: counts.running, tone: "neutral" as const, icon: <CirclePlay className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">{item.icon}</span>
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">{item.label}</p>
              <p className="text-[18px] font-semibold tabular">{item.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader title="Executions" subtitle="Newest first. Click a run to inspect it." icon={<History className="size-4" />} />
        <div className="border-b border-border px-4 py-3">
          <Tabs
            value={status}
            onValueChange={setStatus}
            size="sm"
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "success", label: "Success", count: counts.success },
              { id: "failed", label: "Failed", count: counts.failed },
              { id: "running", label: "Running", count: counts.running },
            ]}
          />
        </div>
        <DataTable
          data={filtered}
          columns={columns}
          pageSize={14}
          dense
          onRowClick={setActive}
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search run id, workflow, trigger or error..." className="w-72" />
              <Select value={workflowId} onChange={(event) => setWorkflowId(event.target.value)} className="h-8 w-52 text-[12px]">
                <option value="all">All workflows</option>
                {workflowsSeed.map((workflow) => (
                  <option key={workflow.id} value={workflow.id}>
                    {workflow.name}
                  </option>
                ))}
              </Select>
              <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                <Search className="size-3" /> {filtered.length} of {allRuns.length}
              </span>
            </div>
          }
          emptyTitle="No runs match those filters"
          emptyDescription="Clear the search or widen the status or workflow filter."
        />
      </Card>

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active ? `${active.workflowName}` : ""}
        description={active ? `${active.id} · ${relativeTime(active.startedAt)}` : ""}
        size="md"
      >
        {active && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={active.status === "success" ? "success" : active.status === "failed" ? "danger" : "primary"}>{active.status}</Badge>
              <Badge tone="outline">{active.workflowId}</Badge>
              <span className="text-[11px] text-muted-2">
                {formatDate(active.startedAt)} · {formatTime(active.startedAt)} BST
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11.5px] sm:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Duration</p>
                <p className="mt-0.5 font-medium tabular">{active.durationSec ? formatDuration(active.durationSec) : "Running"}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Trigger</p>
                <p className="mt-0.5 font-medium">{active.trigger}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Outcome</p>
                <p className="mt-0.5 font-medium capitalize">{active.status}</p>
              </div>
            </div>

            {active.failedStep && (
              <div className="rounded-lg border border-danger/30 bg-danger-soft/40 p-3">
                <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-danger">
                  <AlertTriangle className="size-3.5" /> Failed at {active.failedStep}
                </p>
                <p className="mt-1 text-[11.5px] leading-5 text-muted">{active.error}</p>
              </div>
            )}

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.07em] text-muted-2">Steps executed</p>
              <ol className="space-y-2">
                {(workflowsSeed.find((workflow) => workflow.id === active.workflowId)?.steps ?? []).map((step, index) => {
                  const failedHere = active.failedStep?.includes(step.agent);
                  return (
                    <li key={index} className="flex items-start gap-2.5">
                      <StatusIcon status={failedHere ? "failed" : active.status === "running" && index === 0 ? "queued" : "success"} className="mt-0.5" />
                      <div>
                        <p className="text-[12px] font-medium">{step.agent}</p>
                        <p className="text-[11px] text-muted">{step.action}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </Modal>

      <Card className="mt-4">
        <CardHeader title="Failure patterns" subtitle="Most common reasons a run stops." icon={<CalendarClock className="size-4" />} />
        <CardBody className="grid gap-3 md:grid-cols-3 text-[11.5px]">
          {[
            ["Expired API token", "Meta Marketing API token needs reconnecting."],
            ["Upstream timeout", "A provider call exceeded 30 seconds."],
            ["Missing consent", "An outbound step was blocked for lack of consent."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-lg border border-border bg-surface-2/40 p-3">
              <p className="font-medium">{title}</p>
              <p className="mt-0.5 text-muted">{detail}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Run history is seeded demo data with deterministically generated entries. No workflow actually executed against a
        live provider.
      </ProvenanceNote>
    </>
  );
}
