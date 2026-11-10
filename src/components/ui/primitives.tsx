"use client";

import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LoaderCircle } from "lucide-react";

/* ---------------------------------------------------------------- button */
type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "success" | "link";
type Size = "xs" | "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_8px_20px_-12px_var(--primary)] hover:bg-primary-hover",
  secondary: "bg-surface-2 text-foreground border border-border hover:bg-surface-3",
  ghost: "text-muted hover:bg-surface-2 hover:text-foreground",
  outline: "border border-border-strong text-foreground hover:bg-surface-2",
  danger: "bg-danger text-white hover:brightness-110 dark:text-[#12070b]",
  success: "bg-success text-[#04231d] hover:brightness-105",
  link: "text-primary underline-offset-4 hover:underline px-0",
};

const sizes: Record<Size, string> = {
  xs: "h-7 px-2.5 text-[11px] gap-1.5 rounded-md",
  sm: "h-8 px-3 text-[12.5px] gap-1.5 rounded-md",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-lg",
  lg: "h-10 px-4.5 text-[13.5px] gap-2 rounded-lg",
  icon: "h-8 w-8 rounded-md",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", loading, icon, iconRight, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : icon}
      {children}
      {iconRight}
    </button>
  );
});

/* ------------------------------------------------------------------ badge */
export function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "primary" | "success" | "warning" | "danger" | "accent" | "outline";
  dot?: boolean;
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted border-border",
    primary: "bg-primary-soft text-primary border-primary/20",
    success: "bg-success-soft text-success border-success/20",
    warning: "bg-warning-soft text-warning border-warning/20",
    danger: "bg-danger-soft text-danger border-danger/20",
    accent: "bg-accent-soft text-accent border-accent/20",
    outline: "bg-transparent text-muted border-border-strong",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium leading-4 tracking-[0.01em] whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ pill */
export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { tone: Parameters<typeof Badge>[0]["tone"]; label: string }> = {
    working: { tone: "primary", label: "Working" },
    idle: { tone: "neutral", label: "Idle" },
    paused: { tone: "warning", label: "Paused" },
    error: { tone: "danger", label: "Error" },
    approval: { tone: "accent", label: "Awaiting approval" },
    active: { tone: "success", label: "Active" },
    success: { tone: "success", label: "Success" },
    completed: { tone: "success", label: "Completed" },
    failed: { tone: "danger", label: "Failed" },
    running: { tone: "primary", label: "Running" },
    in_progress: { tone: "primary", label: "Live" },
    queued: { tone: "neutral", label: "Queued" },
    awaiting_approval: { tone: "accent", label: "Awaiting approval" },
    done: { tone: "success", label: "Done" },
    pending: { tone: "warning", label: "Pending" },
    approved: { tone: "success", label: "Approved" },
    rejected: { tone: "danger", label: "Rejected" },
    revision: { tone: "warning", label: "Revision" },
    scheduled: { tone: "primary", label: "Scheduled" },
    published: { tone: "success", label: "Published" },
    draft: { tone: "neutral", label: "Draft" },
    in_review: { tone: "accent", label: "In review" },
    connected: { tone: "success", label: "Connected" },
    disconnected: { tone: "neutral", label: "Not connected" },
    not_configured: { tone: "neutral", label: "Not configured" },
    demo: { tone: "outline", label: "Demo" },
    missed: { tone: "danger", label: "Missed" },
    transferred: { tone: "accent", label: "Transferred" },
    ai_handled: { tone: "primary", label: "AI handled" },
    human: { tone: "success", label: "Human" },
    waiting: { tone: "warning", label: "Waiting" },
    escalated: { tone: "danger", label: "Escalated" },
    closed: { tone: "neutral", label: "Closed" },
    positive: { tone: "success", label: "Positive" },
    neutral: { tone: "neutral", label: "Neutral" },
    negative: { tone: "danger", label: "Negative" },
    indexing: { tone: "warning", label: "Indexing" },
    indexed: { tone: "success", label: "Indexed" },
    processing: { tone: "warning", label: "Processing" },
    invited: { tone: "warning", label: "Invited" },
    suspended: { tone: "danger", label: "Suspended" },
    converted: { tone: "success", label: "Converted" },
    lost: { tone: "danger", label: "Lost" },
    on_track: { tone: "success", label: "On track" },
    at_risk: { tone: "warning", label: "At risk" },
    over_budget: { tone: "danger", label: "Over budget" },
  };
  const item = map[status] ?? { tone: "neutral" as const, label: status };
  return (
    <Badge tone={item.tone} dot>
      {item.label}
    </Badge>
  );
}

/* ---------------------------------------------------------------- avatar */
export function Avatar({
  name,
  size = 32,
  className,
  tone = "primary",
}: {
  name: string;
  size?: number;
  className?: string;
  tone?: "primary" | "accent" | "success" | "warning";
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
  const tones = {
    primary: "bg-primary/12 text-primary border-primary/20",
    accent: "bg-accent/12 text-accent border-accent/20",
    success: "bg-success/12 text-success border-success/20",
    warning: "bg-warning/12 text-warning border-warning/20",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-semibold",
        tones[tone],
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/* -------------------------------------------------------------- progress */
export function Progress({
  value,
  tone = "primary",
  className,
  height = 6,
}: {
  value: number;
  tone?: "primary" | "success" | "warning" | "danger" | "accent";
  className?: string;
  height?: number;
}) {
  const tones = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    accent: "bg-accent",
  };
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-surface-3", className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------- kbd */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-2 px-1.5 font-mono text-[10px] text-muted">
      {children}
    </kbd>
  );
}

/* --------------------------------------------------------------- tooltip */
export function Hint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group/hint relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 scale-95 whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-[11px] text-foreground opacity-0 shadow-[var(--shadow-pop)] transition-all duration-100 group-hover/hint:scale-100 group-hover/hint:opacity-100">
        {label}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------- separator */
export function Separator({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-border", className)} />;
}
