import { memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------- card */
export const Card = memo(function Card({
  children,
  className,
  hover,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  as?: "div" | "section" | "article" | "li";
}) {
  return (
    <Tag
      className={cn(
        "relative rounded-xl border border-border bg-card shadow-[var(--shadow-card)]",
        hover && "transition-colors duration-150 hover:border-border-strong hover:bg-card-hover",
        className,
      )}
    >
      {children}
    </Tag>
  );
});

export const CardHeader = memo(function CardHeader({
  title,
  subtitle,
  actions,
  icon,
  className,
  compact,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-border",
        compact ? "px-4 py-3" : "px-5 py-4",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[13.5px] font-medium leading-5 tracking-[-0.01em] text-foreground">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 truncate text-[11.5px] leading-4 text-muted">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
    </div>
  );
});

export const CardBody = memo(function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("p-5", className)}>{children}</div>;
});

export const CardFooter = memo(function CardFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 border-t border-border px-5 py-3", className)}>
      {children}
    </div>
  );
});

/* --------------------------------------------------------------- page head */
export const PageHeader = memo(function PageHeader({
  title,
  description,
  actions,
  meta,
}: {
  /** @deprecated ignored: the top bar already shows where you are */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-medium leading-7 tracking-[-0.02em] text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 line-clamp-1 max-w-3xl text-[13px] leading-5 text-muted">{description}</p>
        )}
        {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
});

/* ------------------------------------------------------------------ delta */
export const Delta = memo(function Delta({
  value,
  suffix = "",
  invert,
  className,
}: {
  value: number;
  suffix?: string;
  invert?: boolean;
  className?: string;
}) {
  const positive = invert ? value < 0 : value > 0;
  const negative = invert ? value > 0 : value < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11.5px] font-medium tabular",
        positive && "text-success",
        negative && "text-danger",
        !positive && !negative && "text-muted",
        className,
      )}
    >
      {value > 0 ? "▲" : value < 0 ? "▼" : "•"} {Math.abs(value).toFixed(1)}
      {suffix || "%"}
    </span>
  );
});

/* ------------------------------------------------------------- empty state */
export const EmptyState = memo(function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && (
        <div className="mb-3 flex size-10 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-2">
          {icon}
        </div>
      )}
      <p className="text-[13px] font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[12px] leading-5 text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
});

/* ------------------------------------------------------------------ panel */
export const Panel = memo(function Panel({
  children,
  className,
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            {title && <h2 className="text-[13px] font-medium">{title}</h2>}
            {subtitle && <p className="text-[11.5px] text-muted">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
});

/* ---------------------------------------------------------------- section */
export const SectionTitle = memo(function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[13px] font-medium tracking-[-0.01em]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[11.5px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
});
