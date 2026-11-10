"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CircleCheck,
  CircleX,
  Clock,
  GitBranch,
  Play,
  RotateCw,
  Workflow as WorkflowIcon,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { HorizontalBars } from "@/components/charts/charts";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { scheduledTasks, workflowRunsSeed, workflowsSeed } from "@/lib/data/ops";
import { useToast } from "@/lib/store";
import { formatDuration, formatNumber, relativeTime } from "@/lib/format";
import type { WorkflowRun } from "@/lib/types";

const workflowStatusTone: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  active: "success",
  paused: "warning",
  draft: "neutral",
  error: "danger",
};

export default function AutomationPage() {
  const { push } = useToast();
  const [filter, setFilter] = useState<"all" | "active" | "paused" | "error">("all");

  const workflows = useMemo(
    () => workflowsSeed.filter((workflow) => filter === "all" || workflow.status === filter),
    [filter],
  );

  const totalRuns = workflowsSeed.reduce((sum, workflow) => sum + workflow.runsTotal, 0);
  const activeCount = workflowsSeed.filter((workflow) => workflow.status === "active").length;
  const avgSuccess =
    workflowsSeed.filter((workflow) => workflow.runsTotal > 0).reduce((sum, workflow) => sum + workflow.successRate, 0) /
    Math.max(1, workflowsSeed.filter((workflow) => workflow.runsTotal > 0).length);

  const runColumns: Column<WorkflowRun>[] = [
    {
      id: "workflow",
      header: "Workflow",
      sortable: true,
      accessor: (row) => row.workflowName,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.workflowName}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.trigger}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      cell: (row) => (
        <Badge tone={row.status === "success" ? "success" : row.status === "failed" ? "danger" : "primary"}>
          {row.status}
        </Badge>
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
      cell: (row) => <span className="tabular text-[11.5px]">{row.durationSec ? formatDuration(row.durationSec) : "—"}</span>,
    },
    {
      id: "started",
      header: "Started",
      align: "right",
      width: "120px",
      cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.startedAt)}</span>,
      accessor: (row) => row.startedAt,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <WorkflowIcon className="size-3" /> Operations / automation
          </>
        }
        title="Automation"
        description="Workflows chain your agents into repeatable, auditable pipelines. Every step is visible, and nothing money-related runs without your approval."
        meta={
          <>
            <Badge tone="primary">{workflowsSeed.length} workflows</Badge>
            <Badge tone="success">{activeCount} active</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs
              value={filter}
              onValueChange={setFilter}
              size="sm"
              tabs={[
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "paused", label: "Paused" },
                { id: "error", label: "Needs fix" },
              ]}
            />
            <Link href="/automation/history">
              <Button size="sm" variant="secondary">
                Run history
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total runs", value: formatNumber(totalRuns), hint: "Across all workflows", icon: <RotateCw className="size-3.5" /> },
          { label: "Active workflows", value: `${activeCount} / ${workflowsSeed.length}`, hint: "Enabled and healthy", icon: <GitBranch className="size-3.5" /> },
          { label: "Average success", value: `${avgSuccess.toFixed(1)}%`, hint: "Weighted by runs", icon: <CircleCheck className="size-3.5" /> },
          { label: "Scheduled tasks", value: String(scheduledTasks.length), hint: "Recurring jobs", icon: <CalendarClock className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span className="text-muted-2">{item.icon}</span>
              {item.label}
            </div>
            <p className="mt-2 text-[21px] font-semibold tabular tracking-[-0.02em]">{item.value}</p>
            <p className="mt-0.5 text-[10px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Workflows" subtitle="Each workflow is a chain of agents with a trigger and an audit trail." icon={<WorkflowIcon className="size-4" />} />
          <CardBody className="space-y-3">
            {workflows.map((workflow) => (
              <div key={workflow.id} className="rounded-lg border border-border bg-surface p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[12.5px] font-semibold">{workflow.name}</p>
                      <Badge tone={workflowStatusTone[workflow.status]}>{workflow.status}</Badge>
                      <Badge tone="outline">{workflow.triggerType}</Badge>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-5 text-muted">{workflow.description}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-muted-2">{formatNumber(workflow.runsTotal)} runs</p>
                    <p className="text-[11px] text-muted-2">{workflow.successRate.toFixed(1)}% success</p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {workflow.steps.map((step, index) => (
                    <span key={`${workflow.id}-${step.agentSlug}`} className="flex items-center gap-1.5">
                      {index > 0 && <ArrowRight className="size-3 text-muted-2" />}
                      <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-[10.5px] text-muted">{step.agent}</span>
                    </span>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                    <Clock className="size-3" /> Last run {relativeTime(workflow.lastRunAt)} · avg {formatDuration(workflow.avgDurationSec)}
                    {workflow.schedule && <> · {workflow.schedule}</>}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Play className="size-3.5" />}
                    onClick={() =>
                      push({
                        title: "Demo dry run",
                        description: `${workflow.name} was simulated locally. No external call or real action was taken.`,
                        variant: "info",
                      })
                    }
                  >
                    Dry run
                  </Button>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Reliability" subtitle="Success rate per workflow." icon={<CircleCheck className="size-4" />} />
            <CardBody>
              <HorizontalBars
                rows={workflowsSeed
                  .filter((workflow) => workflow.runsTotal > 0)
                  .map((workflow) => ({
                    label: workflow.name,
                    value: workflow.successRate,
                    color: workflow.successRate >= 95 ? "var(--success)" : workflow.successRate >= 90 ? "var(--warning)" : "var(--danger)",
                  }))}
                fmt={(value) => `${value.toFixed(1)}%`}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Needs attention" subtitle="Workflows not in a healthy state." icon={<CircleX className="size-4" />} />
            <CardBody className="space-y-2.5">
              {workflowsSeed.filter((workflow) => workflow.status === "error" || workflow.status === "paused" || workflow.status === "draft").length === 0 ? (
                <p className="text-[11.5px] text-muted-2">Every workflow is healthy.</p>
              ) : (
                workflowsSeed
                  .filter((workflow) => workflow.status === "error" || workflow.status === "paused" || workflow.status === "draft")
                  .map((workflow) => (
                    <div key={workflow.id} className="flex items-start gap-2.5">
                      <span className={workflow.status === "error" ? "text-danger" : "text-warning"}>
                        {workflow.status === "error" ? <CircleX className="size-3.5" /> : <Clock className="size-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium">{workflow.name}</p>
                        <p className="text-[10.5px] leading-4 text-muted-2">
                          {workflow.status === "error"
                            ? "Failing — the Meta Marketing API token expired."
                            : workflow.status === "paused"
                              ? "Paused until a telephony provider is configured."
                              : "Draft — activate when you are ready."}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Next scheduled runs" subtitle="Coming up in BST." icon={<CalendarClock className="size-4" />} />
            <CardBody className="space-y-2 text-[11.5px]">
              {scheduledTasks.slice(0, 4).map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{task.name}</p>
                    <p className="truncate text-[10.5px] text-muted-2">{task.cadence}</p>
                  </div>
                  <Badge tone={task.status === "blocked" ? "danger" : task.status === "draft" ? "neutral" : "success"}>{task.status}</Badge>
                </div>
              ))}
              <Link href="/automation/scheduled" className="inline-flex items-center gap-1 pt-1 text-[11px] font-medium text-primary hover:underline">
                All scheduled tasks <ArrowRight className="size-3" />
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Recent runs"
          subtitle="The last executions across every workflow."
          icon={<Zap className="size-4" />}
          actions={
            <Link href="/automation/history" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
              Full history <ArrowRight className="size-3" />
            </Link>
          }
        />
        <DataTable data={workflowRunsSeed} columns={runColumns} pageSize={6} dense />
      </Card>

      <div className="mt-4">
        <Card>
          <CardHeader title="How automation stays safe" subtitle="Guardrails that apply to every workflow." icon={<GitBranch className="size-4" />} />
          <CardBody className="grid gap-4 md:grid-cols-4">
            {[
              { title: "Approval gates", detail: "Budget, refund and outbound calling steps always pause for a human." },
              { title: "Spend caps", detail: "No workflow can exceed the daily or monthly cap set in settings." },
              { title: "Audit trail", detail: "Every step writes actor, timestamp and resource to the audit log." },
              { title: "Kill switch", detail: "The emergency stop pauses every agent and workflow immediately." },
            ].map((item) => (
              <div key={item.title}>
                <p className="text-[12px] font-medium">{item.title}</p>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">{item.detail}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader title="Run health this week" subtitle="Success versus failures, by day." />
          <CardBody className="space-y-3">
            {[
              { day: "Mon 03 Nov", success: 96, total: 148 },
              { day: "Tue 04 Nov", success: 104, total: 156 },
              { day: "Wed 05 Nov", success: 118, total: 172 },
              { day: "Thu 06 Nov", success: 126, total: 184 },
              { day: "Fri 07 Nov", success: 142, total: 196 },
              { day: "Sat 08 Nov", success: 134, total: 180 },
              { day: "Sun 09 Nov", success: 158, total: 204 },
            ].map((row) => (
              <div key={row.day}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">{row.day}</span>
                  <span className="tabular text-muted">
                    {row.success} / {row.total} succeeded
                  </span>
                </div>
                <Progress value={(row.success / row.total) * 100} height={4} tone="success" />
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Workflows, runs and schedules are seeded demo fixtures. The dry-run control simulates a workflow in your browser —
        no agent, external API or channel was actually invoked.
      </ProvenanceNote>
    </>
  );
}
