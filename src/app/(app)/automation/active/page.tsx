"use client";

import { useMemo, useState } from "react";
import { CircleCheck, Clock, GitBranch, Lock, Play, ShieldCheck, Zap } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/form";
import { Dropdown, DropdownItem } from "@/components/ui/overlay";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { workflowRunsSeed, workflowsSeed } from "@/lib/data/ops";
import { useToast } from "@/lib/store";
import { formatDuration, formatNumber, relativeTime } from "@/lib/format";

const approvalSlugs = new Set(["campaign-optimization", "advertising-strategist", "customer-escalation"]);

export default function ActiveWorkflowsPage() {
  const { push } = useToast();
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(workflowsSeed.map((workflow) => [workflow.id, workflow.status === "active"])),
  );

  const active = useMemo(() => workflowsSeed.filter((workflow) => workflow.status !== "draft"), []);

  const activeCount = Object.values(enabled).filter(Boolean).length;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <GitBranch className="size-3" /> Automation / active
          </>
        }
        title="Active workflows"
        description="Turn a workflow on or off, and inspect every agent step it runs. Steps that touch money always hold for your approval."
        meta={
          <>
            <Badge tone="success">{activeCount} enabled</Badge>
            <Badge tone="outline">{workflowsSeed.length} total</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-warning/30 bg-warning-soft/40 px-4 py-3 text-[11.5px] text-muted">
        <ShieldCheck className="size-4 shrink-0 text-warning" />
        Toggling a workflow here updates this browser only. In production these switches write an audit entry and take
        effect on the next trigger.
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {active.map((workflow) => {
          const isOn = enabled[workflow.id] ?? false;
          const runs = workflowRunsSeed.filter((run) => run.workflowId === workflow.id);
          const lastRun = runs[0];
          return (
            <Card key={workflow.id}>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    {workflow.name}
                    <Badge tone={workflow.status === "error" ? "danger" : workflow.status === "paused" ? "warning" : "success"}>
                      {workflow.status}
                    </Badge>
                  </span>
                }
                subtitle={workflow.description}
                icon={<GitBranch className="size-4" />}
                actions={
                  <Dropdown
                    trigger={
                      <Button size="sm" variant="ghost">
                        •••
                      </Button>
                    }
                  >
                    <DropdownItem
                      icon={<Play className="size-3.5" />}
                      onClick={() =>
                        push({ title: "Demo dry run", description: `${workflow.name} simulated locally. No real action taken.`, variant: "info" })
                      }
                    >
                      Dry run
                    </DropdownItem>
                    <DropdownItem
                      icon={<Clock className="size-3.5" />}
                      onClick={() =>
                        push({ title: "Schedule (demo)", description: "Scheduling is available in the scheduled tasks view.", variant: "info" })
                      }
                    >
                      Reschedule
                    </DropdownItem>
                  </Dropdown>
                }
              />
              <CardBody className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2/40 p-3">
                  <div>
                    <p className="text-[12px] font-medium">Workflow enabled</p>
                    <p className="text-[10.5px] text-muted-2">
                      {isOn ? "Runs automatically on its trigger." : "Will not run until you enable it."}
                    </p>
                  </div>
                  <Switch
                    checked={isOn}
                    onCheckedChange={(value) => {
                      setEnabled((prev) => ({ ...prev, [workflow.id]: value }));
                      push({
                        title: value ? "Workflow enabled" : "Workflow paused",
                        description: `${workflow.name} — demo change, stored in this browser.`,
                        variant: value ? "success" : "info",
                      });
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Total runs</p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular">{formatNumber(workflow.runsTotal)}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Success</p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular">{workflow.successRate.toFixed(1)}%</p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Avg time</p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular">{formatDuration(workflow.avgDurationSec)}</p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.07em] text-muted-2">Steps</p>
                  <ol className="space-y-2">
                    {workflow.steps.map((step, index) => {
                      const needsApproval = approvalSlugs.has(step.agentSlug);
                      return (
                        <li key={`${workflow.id}-${index}`} className="flex items-start gap-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-[10.5px] font-medium text-muted">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[12px] font-medium">{step.agent}</p>
                              {needsApproval && (
                                <Badge tone="warning" className="gap-1">
                                  <Lock className="size-2.5" /> Approval
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted">{step.action}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {lastRun && (
                  <div className="flex items-center justify-between border-t border-border pt-3 text-[10.5px] text-muted-2">
                    <span className="flex items-center gap-1">
                      <Zap className="size-3" /> Last run {relativeTime(lastRun.startedAt)} · {lastRun.status}
                    </span>
                    <span>{workflow.schedule ?? `Trigger: ${workflow.trigger}`}</span>
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4">
        <CardHeader title="Step coverage" subtitle="How often each class of step runs across all workflows." icon={<CircleCheck className="size-4" />} />
        <CardBody className="grid gap-4 md:grid-cols-3">
          {[
            { label: "Read & classify steps", value: 68, tone: "primary" as const },
            { label: "Draft & propose steps", value: 24, tone: "success" as const },
            { label: "Approval-gated steps", value: 8, tone: "warning" as const },
          ].map((item) => (
            <div key={item.label}>
              <div className="mb-1 flex items-center justify-between text-[11.5px]">
                <span className="text-muted">{item.label}</span>
                <span className="tabular font-medium">{item.value}%</span>
              </div>
              <Progress value={item.value} height={5} tone={item.tone} />
            </div>
          ))}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Enabling, pausing and dry-running are local demo interactions. No workflow executed a real agent, external API or
        channel action.
      </ProvenanceNote>
    </>
  );
}
