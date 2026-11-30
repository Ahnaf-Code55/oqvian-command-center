"use client";

import { memo } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Kpi } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/provider";
import { formatBdt, formatNumber } from "@/lib/format";
import { Delta } from "@/components/ui/surface";
import { Sparkline } from "@/components/charts/charts";
import { SourceTag } from "@/components/domain/bits";

export function kpiDisplayValue(item: Kpi, locale: "bn" | "en") {
  switch (item.format) {
    case "bdt":
      return formatBdt(item.value, { compact: true });
    case "percent":
      return item.key === "roas" ? `${item.value.toFixed(2)}×` : `${item.value.toFixed(1)}%`;
    case "duration":
      return `${Math.round(item.value)}s`;
    default:
      return formatNumber(item.value, locale);
  }
}

export const KpiCard = memo(function KpiCard({
  item,
  icon,
  spark,
  sparkColor,
  href,
  className,
  compact,
  featured,
  facts,
}: {
  item: Kpi;
  icon?: ReactNode;
  spark?: number[];
  sparkColor?: string;
  href?: string;
  className?: string;
  compact?: boolean;
  featured?: boolean;
  facts?: { label: string; value: string }[];
}) {
  const { locale, t } = useI18n();
  const label = t(`kpi.${item.key}`, locale === "bn" ? item.labelBn : item.label);
  const invert = item.key === "response";

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon && (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted">
              {icon}
            </span>
          )}
          <p className="truncate text-[11.5px] font-medium text-muted">{label}</p>
        </div>
        {href ? (
          <ArrowUpRight className="size-3.5 shrink-0 text-muted-2 transition-colors group-hover:text-primary" />
        ) : null}
      </div>

      <div className={cn("flex items-end justify-between gap-2", featured ? "mt-6" : "mt-2.5")}>
        <span className={cn("font-medium tabular tracking-[-0.02em] text-foreground", featured ? "text-[52px] leading-none" : compact ? "text-[19px]" : "text-[23px]")}>
          {kpiDisplayValue(item, locale)}
        </span>
        <Delta value={item.delta} invert={invert} className="mb-1" />
      </div>

      {facts && facts.length > 0 && (
        <dl
          className={cn("grid gap-x-3 gap-y-2 border-t border-border/60", featured ? "mt-5 grid-cols-2 pt-4 sm:grid-cols-4" : "mt-2.5 grid-cols-2 pt-2.5")}
        >
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="truncate text-[10.5px] text-muted-2">{fact.label}</dt>
              <dd className={cn("tabular font-medium text-foreground", featured ? "mt-0.5 text-[15px]" : "text-[12.5px]")}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {spark && spark.length > 1 && (
        <div className={cn("-mx-1 mt-1.5", featured && "mt-auto pt-6")}>
          <Sparkline data={spark} color={sparkColor ?? "var(--chart-1)"} height={featured ? 150 : 30} />
        </div>
      )}

      <div className={cn("mt-1.5 flex items-center justify-end gap-2", featured && "mt-3")}>
        <SourceTag source={item.source} />
      </div>
    </>
  );

  const classes = cn(
    "card-contain group relative flex flex-col rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong hover:bg-card-hover",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }
  return <div className={classes}>{body}</div>;
});
