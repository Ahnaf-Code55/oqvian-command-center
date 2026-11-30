"use client";

import { memo } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Bot, Sparkles, SquareCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { HorizontalBars } from "@/components/charts/charts";
import { RiskTag, StatusIcon } from "@/components/domain/bits";
import { activitySeed } from "@/lib/data/ops";
import { masterOrchestrator } from "@/lib/data/agents";
import { departmentLoad } from "@/lib/data/metrics";
import { formatTime, relativeTime } from "@/lib/format";
import type { Approval } from "@/lib/types";

const DEPT_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
];

const DEPARTMENT_LOAD_ROWS = departmentLoad.map((item, index) => ({
  label: item.dept,
  value: item.tasks,
  hint: `${item.hours}h`,
  color: DEPT_COLORS[index],
}));

const ACTIVITY_PREVIEW = activitySeed.slice(0, 6);
const UPDATED_TIME = formatTime("2026-11-10T11:42:00+06:00");
const FMT_COUNT = (value: number) => `${value}`;

const ApprovalPreviewRow = memo(function ApprovalPreviewRow({
  item,
  onApprove,
}: {
  item: Approval;
  onApprove: (id: string, title: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="accent">{item.kind.replace("_", " ")}</Badge>
          <RiskTag risk={item.risk} />
          <span className="text-[10px] text-muted-2">{relativeTime(item.createdAt)}</span>
        </div>
        <p className="mt-1 truncate text-[12.5px] font-medium text-foreground">{item.title}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Link href="/approvals">
          <Button size="xs" variant="ghost">Review</Button>
        </Link>
        <Button size="xs" variant="primary" onClick={() => onApprove(item.id, item.title)}>
          Approve
        </Button>
      </div>
    </div>
  );
});

export const CommandCenterBelowFold = memo(function CommandCenterBelowFold({
  pendingApprovals,
  workingCount,
  attentionCount,
  onApprove,
}: {
  pendingApprovals: Approval[];
  workingCount: number;
  attentionCount: number;
  onApprove: (id: string, title: string) => void;
}) {
  return (
    <>
      <div className="below-fold mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="card-contain">
          <CardHeader
            title="Needs your decision"
            subtitle={`${pendingApprovals.length} pending`}
            icon={<SquareCheck className="size-4" />}
            actions={
              <Link href="/approvals">
                <Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>
                  Approval Center
                </Button>
              </Link>
            }
          />
          <div className="divide-y divide-border">
            {pendingApprovals.slice(0, 3).map((item) => (
              <ApprovalPreviewRow key={item.id} item={item} onApprove={onApprove} />
            ))}
            {pendingApprovals.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-muted">
                Nothing waiting. Every queued decision has been resolved.
              </p>
            )}
          </div>
        </Card>

        <Card className="card-contain">
          <CardHeader
            title="Live workforce"
            subtitle={`${workingCount} working · ${attentionCount} needs attention`}
            icon={<Activity className="size-4" />}
            actions={<Link href="/activity"><Button size="xs" variant="ghost">Feed</Button></Link>}
          />
          <div className="max-h-[300px] overflow-y-auto">
            {ACTIVITY_PREVIEW.map((event) => (
              <Link
                key={event.id}
                href={event.href}
                className="flex items-start gap-2.5 border-b border-border/60 px-4 py-2.5 last:border-0 hover:bg-surface-2/60"
              >
                <span className="mt-0.5">
                  <StatusIcon status={event.status === "success" ? "success" : event.status === "failed" ? "failed" : event.status === "running" ? "queued" : "partial"} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] leading-4 text-foreground">
                    <span className="font-medium">{event.agentName}</span> {event.action.toLowerCase()}
                  </span>
                </span>
                <span className="shrink-0 text-[9.5px] text-muted-2">{relativeTime(event.at)}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="card-contain">
          <CardHeader
            title="Master Orchestrator"
            icon={<Sparkles className="size-4" />}
            actions={<Badge tone="primary" dot>Working</Badge>}
          />
          <CardBody className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-2/60 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <Bot className="size-4" />
                    <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-card bg-success" />
                  </span>
                  <div>
                    <p className="text-[12px] font-medium">{masterOrchestrator.name}</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-[9.5px] text-muted-2">Delegated</p>
                  <p className="text-[15px] font-medium tabular">{masterOrchestrator.delegatedToday}</p>
                </div>
                <div>
                  <p className="text-[9.5px] text-muted-2">Queued</p>
                  <p className="text-[15px] font-medium tabular">{masterOrchestrator.queued}</p>
                </div>
                <div>
                  <p className="text-[9.5px] text-muted-2">Needs you</p>
                  <p className="text-[15px] font-medium tabular text-accent">{masterOrchestrator.awaitingApproval}</p>
                </div>
              </div>
              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] text-muted-2">
                  <span>Delegation success</span>
                  <span className="tabular text-foreground">{masterOrchestrator.delegationSuccess}%</span>
                </div>
                <Progress value={masterOrchestrator.delegationSuccess} tone="success" height={4} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10.5px] font-medium text-muted-2">
                Department load
              </p>
              <HorizontalBars rows={DEPARTMENT_LOAD_ROWS} fmt={FMT_COUNT} />
            </div>

            <Link href="/intelligence" className="block">
              <Button size="sm" variant="secondary" className="w-full" iconRight={<ArrowRight className="size-3.5" />}>
                Open AI Headquarters
              </Button>
            </Link>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-2">
        <span>Updated {UPDATED_TIME}</span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-success live-dot" /> Nominal
        </span>
      </div>
    </>
  );
});
