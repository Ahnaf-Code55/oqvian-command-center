"use client";

import type { ReactNode } from "react";
import { CircleCheck, CircleEllipsis, CircleX, Info, TriangleExclamationPoint } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";

export type DataSource = "measured" | "estimated" | "demo" | "live" | "simulated";

const sourceMeta: Record<string, { label: string; tone: "success" | "warning" | "outline" | "primary" }> = {
  measured: { label: "Measured", tone: "success" },
  estimated: { label: "Estimated", tone: "warning" },
  demo: { label: "Demo", tone: "outline" },
  live: { label: "Live", tone: "primary" },
  simulated: { label: "Simulated", tone: "outline" },
};

export function SourceTag({ source = "demo", className }: { source?: DataSource | string; className?: string }) {
  const meta = sourceMeta[source] ?? sourceMeta.demo;
  return (
    <Badge tone={meta.tone} className={cn("shrink-0 px-1.5 py-0 text-[9.5px]", className)}>
      {meta.label}
    </Badge>
  );
}

const riskMeta = {
  low: { tone: "success" as const, label: "Low risk" },
  medium: { tone: "warning" as const, label: "Medium risk" },
  high: { tone: "danger" as const, label: "High risk" },
};

export function RiskTag({ risk, className }: { risk: "low" | "medium" | "high"; className?: string }) {
  const meta = riskMeta[risk];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

export function ProvenanceNote({
  children = "Figures in this view are seeded demo fixtures for Rongdhonu Interiors Ltd. They are not live API responses.",
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("flex items-start gap-1.5 text-[10.5px] leading-4 text-muted-2", className)}>
      <Info className="mt-px size-3 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function MiniStat({
  label,
  value,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger" | "primary";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate text-[10.5px] uppercase tracking-[0.07em] text-muted-2">{label}</p>
      <p
        className={cn(
          "mt-1 truncate text-[14px] font-semibold tabular tracking-[-0.01em]",
          tone === "success" && "text-success",
          tone === "warning" && "text-warning",
          tone === "danger" && "text-danger",
          tone === "primary" && "text-primary",
          tone === "default" && "text-foreground",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-[10.5px] text-muted-2">{hint}</p>}
    </div>
  );
}

export function FieldRow({
  label,
  children,
  mono,
}: {
  label: ReactNode;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border/60 py-2 last:border-0">
      <dt className="text-[11.5px] text-muted">{label}</dt>
      <dd className={cn("min-w-0 text-right text-[11.5px] text-foreground", mono && "font-mono text-[10.5px]")}>
        {children}
      </dd>
    </div>
  );
}

const statusIcons = {
  success: CircleCheck,
  failed: CircleX,
  partial: TriangleExclamationPoint,
  queued: CircleEllipsis,
};

export function StatusIcon({ status, className }: { status: keyof typeof statusIcons; className?: string }) {
  const Icon = statusIcons[status];
  return (
    <Icon
      className={cn(
        "size-3.5",
        status === "success" && "text-success",
        status === "failed" && "text-danger",
        status === "partial" && "text-warning",
        status === "queued" && "text-muted-2",
        className,
      )}
    />
  );
}

export function ScoreBar({ score, className }: { score: number; className?: string }) {
  const tone = score >= 80 ? "bg-success" : score >= 60 ? "bg-warning" : "bg-danger";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-3">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.max(4, Math.min(100, score))}%` }} />
      </div>
      <span className="text-[11px] tabular text-muted">{score}</span>
    </div>
  );
}
