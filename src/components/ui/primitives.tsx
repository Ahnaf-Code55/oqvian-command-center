"use client";

import { forwardRef, memo } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LoaderCircle } from "lucide-react";
import {
  Badge as FrostedBadge,
  Button as FrostedButton,
  Kbd as FrostedKbd,
  Progress as FrostedProgress,
  Separator as FrostedSeparator,
  Tooltip as FrostedTooltip,
} from "frosted-ui";

/* ---------------------------------------------------------------- button */
type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "success" | "link";
type Size = "xs" | "sm" | "md" | "lg" | "icon";

const frosted: Record<Exclude<Variant, "link">, { variant: "solid" | "surface" | "ghost" | "soft"; color?: "gray" | "danger" | "success" }> = {
  primary: { variant: "solid" },
  secondary: { variant: "surface", color: "gray" },
  ghost: { variant: "ghost", color: "gray" },
  outline: { variant: "surface", color: "gray" },
  danger: { variant: "solid", color: "danger" },
  success: { variant: "solid", color: "success" },
};

const sizes: Record<Size, "1" | "2" | "3"> = { xs: "1", sm: "1", md: "2", lg: "3", icon: "2" };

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
  const content = (
    <>
      {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : icon}
      {children}
      {iconRight}
    </>
  );
  if (variant === "link") {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium text-primary underline-offset-4 transition-colors hover:underline disabled:opacity-50", className)}
        {...props}
      >
        {content}
      </button>
    );
  }
  const f = frosted[variant];
  return (
    <FrostedButton
      ref={ref as never}
      variant={f.variant}
      color={f.color}
      size={sizes[size]}
      disabled={disabled || loading}
      className={cn(size === "icon" && "!px-0 aspect-square", f.variant === "solid" ? "glass-tint" : f.variant === "surface" && "glass no-backdrop", className)}
      {...(props as object)}
    >
      {content}
    </FrostedButton>
  );
});

/* ------------------------------------------------------------------ badge */
const BADGE_MAP = {
  neutral: { variant: "soft", color: "gray" },
  primary: { variant: "soft", color: undefined },
  success: { variant: "soft", color: "success" },
  warning: { variant: "soft", color: "warning" },
  danger: { variant: "soft", color: "danger" },
  accent: { variant: "soft", color: "info" },
  outline: { variant: "outline", color: "gray" },
} as const;

type BadgeTone = keyof typeof BADGE_MAP;

export const Badge = memo(function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  const m = BADGE_MAP[tone];
  return (
    <FrostedBadge size="1" variant={m.variant} color={m.color} className={cn("whitespace-nowrap", className)}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </FrostedBadge>
  );
});

/* ------------------------------------------------------------------ pill */
const STATUS_MAP: Record<string, { tone: BadgeTone; label: string }> = {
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

export const StatusPill = memo(function StatusPill({ status }: { status: string }) {
  const item = STATUS_MAP[status] ?? { tone: "neutral" as const, label: status };
  return (
    <Badge tone={item.tone} dot>
      {item.label}
    </Badge>
  );
});

/* ---------------------------------------------------------------- avatar */
const AVATAR_TONES = {
  primary: "bg-primary/12 text-primary border-primary/20",
  accent: "bg-accent/12 text-accent border-accent/20",
  success: "bg-success/12 text-success border-success/20",
  warning: "bg-warning/12 text-warning border-warning/20",
} as const;

export const Avatar = memo(function Avatar({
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
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-medium",
        AVATAR_TONES[tone],
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      aria-hidden
    >
      {initials}
    </span>
  );
});

/* -------------------------------------------------------------- progress */
const PROGRESS_COLORS = { primary: undefined, success: "success", warning: "warning", danger: "danger", accent: "info" } as const;

export const Progress = memo(function Progress({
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
  const size = height <= 4 ? "1" : height <= 6 ? "2" : height <= 8 ? "3" : "4";
  return (
    <FrostedProgress
      value={Math.min(100, Math.max(0, value))}
      size={size}
      color={PROGRESS_COLORS[tone]}
      className={cn("w-full", className)}
    />
  );
});

/* ------------------------------------------------------------------- kbd */
export const Kbd = memo(function Kbd({ children }: { children: ReactNode }) {
  return <FrostedKbd size="1">{children}</FrostedKbd>;
});

/* --------------------------------------------------------------- tooltip */
export const Hint = memo(function Hint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <FrostedTooltip content={label}>
      <span className="inline-flex">{children}</span>
    </FrostedTooltip>
  );
});

/* ------------------------------------------------------------- separator */
export const Separator = memo(function Separator({ className }: { className?: string }) {
  return <FrostedSeparator size="4" className={className} />;
});
