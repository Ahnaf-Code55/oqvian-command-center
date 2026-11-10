"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  TriangleExclamationPoint,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { allNavItems, navSections } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/provider";
import { useAppStore } from "@/lib/store";
import { OqvianWordmark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/primitives";

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { approvals, emergencyStopped, agents } = useAppStore();
  const [closedSections, setClosedSections] = useState<Record<string, boolean>>({});

  const pendingApprovals = approvals.filter((a) => a.status === "pending").length;
  const activeAgents = agents.filter((a) => a.status === "working").length;
  const bestHref = allNavItems
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* brand */}
      <div className={cn("flex h-14 shrink-0 items-center border-b border-border px-3", collapsed ? "justify-center" : "justify-between")}>
        <Link href="/command-center" onClick={onNavigate} className="min-w-0">
          <OqvianWordmark compact={collapsed} />
        </Link>
        {!collapsed && (
          <button
            onClick={onToggleCollapsed}
            className="rounded-md p-1.5 text-muted-2 transition-colors hover:bg-surface-2 hover:text-foreground"
            aria-label={t("shell.collapse")}
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      {/* tenant context */}
      {!collapsed ? (
        <div className="border-b border-border px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md border border-border bg-surface-2 text-[10px] font-semibold text-primary">
              RI
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-medium leading-4 text-foreground">
                {t("shell.tenant")}
              </p>
              <p className="text-[10px] leading-3 text-muted-2">Dhaka · Asia/Dhaka · BDT</p>
            </div>
            <Badge tone="outline">Scale</Badge>
          </div>
        </div>
      ) : (
        <div className="flex justify-center border-b border-border py-2">
          <button
            onClick={onToggleCollapsed}
            className="rounded-md p-1.5 text-muted-2 hover:bg-surface-2 hover:text-foreground"
            aria-label={t("shell.expand")}
          >
            <PanelLeftOpen className="size-4" />
          </button>
        </div>
      )}

      {/* navigation */}
      <nav className="no-scrollbar flex-1 overflow-y-auto px-2 py-2">
        {navSections.map((section) => {
          const closed = closedSections[section.labelKey];
          return (
            <div key={section.labelKey} className="mb-1">
              {!collapsed && (
                <button
                  onClick={() =>
                    setClosedSections((prev) => ({ ...prev, [section.labelKey]: !prev[section.labelKey] }))
                  }
                  className="group flex w-full items-center justify-between px-2 pb-1 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-2 transition-colors hover:text-muted"
                >
                  <span>{t(section.labelKey)}</span>
                  <ChevronDown
                    className={cn("size-3 opacity-0 transition-all group-hover:opacity-60", closed && "-rotate-90 opacity-60")}
                  />
                </button>
              )}
              {collapsed && <div className="mx-2 my-2 h-px bg-border first:hidden" />}
              {!closed &&
                section.items.map((item) => {
                  const active = item.href === bestHref;
                  const Icon = item.icon;
                  const badge =
                    item.href === "/approvals"
                      ? pendingApprovals || undefined
                      : item.badge === "pending"
                        ? pendingApprovals || undefined
                        : item.badge;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? t(item.labelKey) : undefined}
                      className={cn(
                        "group relative flex items-center rounded-md text-[12.5px] font-medium transition-colors duration-150",
                        collapsed ? "mx-auto h-8 w-8 justify-center" : "h-[29px] gap-2.5 px-2",
                        active
                          ? "bg-surface-3 text-foreground"
                          : "text-muted hover:bg-surface-2 hover:text-foreground",
                      )}
                    >
                      {active && !collapsed && (
                        <span className="absolute -left-2 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r-full bg-primary" />
                      )}
                      <Icon
                        className={cn(
                          "size-[15px] shrink-0 transition-colors",
                          active ? "text-primary" : "text-muted-2 group-hover:text-muted",
                        )}
                      />
                      {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                      {!collapsed && badge !== undefined && (
                        <span
                          className={cn(
                            "ml-auto rounded px-1 text-[9.5px] font-semibold tabular",
                            badge === "live"
                              ? "bg-success-soft text-success"
                              : "bg-primary-soft text-primary",
                          )}
                        >
                          {badge === "live" ? "LIVE" : badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
            </div>
          );
        })}
      </nav>

      {/* status footer */}
      <div className="shrink-0 border-t border-border p-2">
        {!collapsed ? (
          <div className="space-y-2">
            <div
              className={cn(
                "rounded-lg border px-2.5 py-2",
                emergencyStopped ? "border-danger/30 bg-danger-soft" : "border-border bg-surface-2",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-foreground">
                  {emergencyStopped ? (
                    <TriangleExclamationPoint className="size-3 text-danger" />
                  ) : (
                    <Radio className="size-3 text-success" />
                  )}
                  {emergencyStopped ? "Workforce stopped" : "Workforce operating"}
                </span>
                <span className="text-[10px] tabular text-muted-2">
                  {emergencyStopped ? 0 : activeAgents}/{agents.length}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1">
                {agents.slice(0, 18).map((agent) => (
                  <span
                    key={agent.slug}
                    className={cn(
                      "h-1 w-full rounded-full",
                      emergencyStopped
                        ? "bg-danger/30"
                        : agent.status === "working"
                          ? "bg-success/70"
                          : agent.status === "approval"
                            ? "bg-accent/70"
                            : agent.status === "error"
                              ? "bg-danger/70"
                              : "bg-border-strong",
                    )}
                  />
                ))}
              </div>
            </div>
            <Link
              href="/security"
              onClick={onNavigate}
              className="flex items-center justify-between rounded-md px-2 py-1.5 text-[10.5px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-3 text-success" />
                Guardrails active
              </span>
              <ChevronRight className="size-3" />
            </Link>
          </div>
        ) : (
          <Link
            href="/security"
            className="mx-auto flex size-8 items-center justify-center rounded-md text-success hover:bg-surface-2"
            aria-label="Guardrails"
          >
            <ShieldCheck className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function MobileNav({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] lg:hidden">
      <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-[270px] border-r border-border shadow-[var(--shadow-pop)] animate-slide-in">
        <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((v) => !v)} onNavigate={onClose} />
      </div>
    </div>
  );
}

