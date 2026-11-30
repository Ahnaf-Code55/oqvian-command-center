"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { MouseEvent } from "react";
import { LiquidGlass } from "@/components/ui/liquid-glass";
import { ChevronDown, ChevronRight, TriangleExclamationPoint, PanelLeftClose, PanelLeftOpen, Radio, ShieldCheck, Gauge, Bot, Megaphone, Headphones, TrendingUp, Target, ContactRound, ChartNoAxesCombined, Workflow, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { allNavItems, navIconColor, navSections, type NavSection } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/provider";
import { useAppSelector } from "@/lib/store";
import { OqvianMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/primitives";

const prefetchedHrefs = new Set<string>();

const PRIORITY_PREFETCH = [
  "/command-center",
  "/overview",
  "/activity",
  "/agents",
  "/marketing",
  "/inbox",
  "/sales",
  "/ads",
  "/crm",
  "/analytics",
  "/approvals",
  "/settings",
];

const sectionColors: Record<string, string> = {
  "section.overview": "var(--ic-blue)",
  "section.workforce": "var(--ic-purple)",
  "section.marketing": "var(--ic-orange)",
  "section.customerOps": "var(--ic-phone)",
  "section.sales": "var(--ic-yellow)",
  "section.advertising": "var(--ic-facebook)",
  "section.crm": "var(--ic-instagram)",
  "section.bi": "var(--ic-teal)",
  "section.automation": "var(--ic-red)",
  "section.system": "var(--ic-slate)",
};

const sectionIcons: Record<string, typeof Gauge> = {
  "section.overview": Gauge,
  "section.workforce": Bot,
  "section.marketing": Megaphone,
  "section.customerOps": Headphones,
  "section.sales": TrendingUp,
  "section.advertising": Target,
  "section.crm": ContactRound,
  "section.bi": ChartNoAxesCombined,
  "section.automation": Workflow,
  "section.system": Settings,
};

function isModifiedEvent(event: MouseEvent<HTMLAnchorElement>) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

const SidebarSectionGroup = memo(function SidebarSectionGroup({
  section,
  closed,
  collapsed,
  bestHref,
  pendingApprovals,
  t,
  onToggleSection,
  onSelectLink,
  onWarmRoute,
  onTransitionEnd,
}: {
  section: NavSection;
  closed: boolean;
  collapsed: boolean;
  bestHref: string | undefined;
  pendingApprovals: number;
  t: (key: string, fallback?: string) => string;
  onToggleSection: (labelKey: string, currentlyClosed: boolean) => void;
  onSelectLink: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onWarmRoute: (href: string) => void;
  onTransitionEnd: () => void;
}) {
  const SectionIcon = sectionIcons[section.labelKey];

  return (
    <div className="mt-2 border-t border-border-strong/70 pt-2 first:mt-0 first:border-t-0 first:pt-0">
      {!collapsed && (
        <button
          onClick={() => onToggleSection(section.labelKey, closed)}
          className="group relative flex h-9 w-full items-center justify-between rounded-md pl-3 pr-1 text-[12.5px] font-medium text-foreground transition-colors hover:text-foreground"
        >
          <span className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full"
              style={{ background: sectionColors[section.labelKey] }}
            />
            {SectionIcon ? (
              <span
                className="flex size-6 items-center justify-center rounded-md border"
                style={{
                  color: sectionColors[section.labelKey],
                  background: `color-mix(in oklab, ${sectionColors[section.labelKey]} 14%, transparent)`,
                  borderColor: `color-mix(in oklab, ${sectionColors[section.labelKey]} 32%, transparent)`,
                }}
              >
                <SectionIcon className="size-3.5" />
              </span>
            ) : null}
            {t(section.labelKey)}
          </span>
          <ChevronDown
            className={cn("size-3.5 opacity-50 transition-[transform,opacity] group-hover:opacity-100", closed && "-rotate-90")}
          />
        </button>
      )}
      {collapsed && <div className="mx-2 my-2 h-px bg-border first:hidden" />}
      <div
        inert={closed && !collapsed}
        onTransitionEnd={(e) => {
          if (e.propertyName === "grid-template-rows") onTransitionEnd();
        }}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          closed && !collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        )}
      >
        <div className={cn("flex min-h-0 flex-col gap-0.5 overflow-hidden", !collapsed && "ml-[15px] border-l border-border pl-2")}>
          {section.items.map((item) => {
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
                onClick={(e) => onSelectLink(e, item.href)}
                onMouseEnter={() => onWarmRoute(item.href)}
                onFocus={() => onWarmRoute(item.href)}
                title={collapsed ? t(item.labelKey) : undefined}
                className={cn(
                  "group relative flex items-center rounded-md text-[13px] font-medium transition-colors duration-150",
                  collapsed ? "mx-auto h-8 w-8 justify-center" : "h-8 gap-3 px-2",
                  active ? "font-medium text-foreground" : "text-foreground/75 hover:bg-surface-2/60 hover:text-foreground",
                )}
                data-active={active}
              >
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105"
                  style={{
                    color: navIconColor(item.href),
                    background: `color-mix(in oklab, ${navIconColor(item.href)} ${active ? 24 : 15}%, transparent)`,
                  }}
                >
                  <Icon className="size-[15px]" strokeWidth={2.25} />
                </span>
                {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                {!collapsed && badge !== undefined && (
                  <span
                    className={cn(
                      "ml-auto rounded px-1.5 text-[11px] font-medium leading-5 tabular",
                      badge === "live"
                        ? "bg-success-soft text-success"
                        : "bg-primary-soft text-primary",
                    )}
                  >
                    {badge === "live" ? "Live" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
});

const SidebarFooter = memo(function SidebarFooter({
  collapsed,
  onSelectLink,
  onWarmRoute,
}: {
  collapsed: boolean;
  onSelectLink: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onWarmRoute: (href: string) => void;
}) {
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  const agents = useAppSelector((s) => s.agents);
  const activeAgents = useMemo(
    () => agents.reduce((n, a) => n + (a.status === "working" ? 1 : 0), 0),
    [agents],
  );

  return (
    <div className="shrink-0 border-t border-border p-3">
      {!collapsed ? (
        <div className="space-y-2">
          <div
            className={cn(
              "rounded-lg border px-3 py-3",
              emergencyStopped ? "border-danger/30 bg-danger-soft" : "glass no-backdrop",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[12px] font-medium text-foreground">
                {emergencyStopped ? (
                  <TriangleExclamationPoint className="size-3 text-danger" />
                ) : (
                  <Radio className="size-3 text-success" />
                )}
                {emergencyStopped ? "Workforce stopped" : "Workforce operating"}
              </span>
              <span className="text-[11px] tabular text-muted-2">
                {emergencyStopped ? 0 : activeAgents}/{agents.length}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1">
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
            onClick={(e) => onSelectLink(e, "/security")}
            onMouseEnter={() => onWarmRoute("/security")}
            className="flex h-8 items-center justify-between rounded-md px-2 text-[12px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-3 text-success" />
              Guardrails active
            </span>
            <ChevronRight className="size-3" />
          </Link>
        </div>
      ) : (
        <Link
          href="/security"
          onClick={(e) => onSelectLink(e, "/security")}
          onMouseEnter={() => onWarmRoute("/security")}
          className="mx-auto flex size-8 items-center justify-center rounded-md text-success hover:bg-surface-2"
          aria-label="Guardrails"
        >
          <ShieldCheck className="size-4" />
        </Link>
      )}
    </div>
  );
});

export const Sidebar = memo(function Sidebar({
  collapsed,
  onToggleCollapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const pendingApprovals = useAppSelector((s) =>
    s.approvals.reduce((n, a) => n + (a.status === "pending" ? 1 : 0), 0),
  );
  const [closedSections, setClosedSections] = useState<Record<string, boolean>>({});
  const [pendingNav, setPendingNav] = useState<{ from: string; to: string } | null>(null);
  const [, startNavTransition] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef(false);
  const lastWidthRef = useRef(0);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [glide, setGlide] = useState(false);

  const effectivePath = pendingNav && pendingNav.from === pathname ? pendingNav.to : pathname;

  const bestHref = useMemo(
    () =>
      allNavItems
        .filter((item) => effectivePath === item.href || effectivePath.startsWith(`${item.href}/`))
        .sort((a, b) => b.href.length - a.href.length)[0]?.href,
    [effectivePath],
  );

  const warmRoute = useCallback(
    (href: string) => {
      if (href === pathname || prefetchedHrefs.has(href)) return;
      prefetchedHrefs.add(href);
      router.prefetch(href);
    },
    [pathname, router],
  );

  const handleSelectLink = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, href: string) => {
      if (isModifiedEvent(event)) return;
      event.preventDefault();
      onNavigate?.();
      if (href === pathname) return;
      startNavTransition(() => {
        setPendingNav({ from: pathname, to: href });
        router.push(href);
      });
    },
    [onNavigate, pathname, router],
  );

  const handleToggleSection = useCallback((labelKey: string, currentlyClosed: boolean) => {
    setClosedSections((prev) => ({ ...prev, [labelKey]: !currentlyClosed }));
  }, []);

  // Measure the active pill via rAF + startTransition so it never preempts route commits or forces sync layout.
  const measurePill = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const el = wrap.querySelector<HTMLElement>('[data-active="true"]');
    if (!el) {
      startTransition(() => setPill((prev) => (prev === null ? prev : null)));
      return;
    }
    // The active item sits in a collapsed group: hide the lens instead of leaving it floating.
    if (el.closest("[inert]")) {
      startTransition(() => setPill((prev) => (prev === null ? prev : null)));
      return;
    }
    const a = wrap.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const next = {
      x: Math.round(b.left - a.left),
      y: Math.round(b.top - a.top),
      w: Math.round(b.width),
      h: Math.round(b.height),
    };
    if (next.w < 4 || next.h < 4) return;
    startTransition(() => {
      setPill((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
          ? prev
          : next,
      );
    });
  }, []);

  const scheduleMeasure = useCallback(() => {
    requestAnimationFrame(measurePill);
  }, [measurePill]);

  // Re-measure whenever a group opens or closes, so the lens follows or hides with its item.
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(measurePill));
    return () => cancelAnimationFrame(id);
  }, [closedSections, measurePill]);

  // Single long-lived ResizeObserver that only re-measures on horizontal width changes (not section height animations).
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let raf = 0;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      if (w === lastWidthRef.current) return;
      lastWidthRef.current = w;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measurePill);
    });
    ro.observe(wrap);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [measurePill]);

  useEffect(() => {
    const raf = requestAnimationFrame(measurePill);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!glideRef.current) {
      timer = setTimeout(() => {
        glideRef.current = true;
        setGlide(true);
      }, 80);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [bestHref, collapsed, measurePill]);

  // Idle-prefetch visible sidebar routes + primary destinations so clicks hit warmed routes immediately.
  const visibleHrefs = useMemo(() => {
    const set = new Set<string>();
    for (const section of navSections) {
      const closed = closedSections[section.labelKey] ?? !section.items.some((item) => item.href === bestHref);
      if (!closed || collapsed) {
        for (const item of section.items) set.add(item.href);
      }
    }
    for (const href of PRIORITY_PREFETCH) set.add(href);
    set.delete(pathname);
    return Array.from(set);
  }, [closedSections, bestHref, collapsed, pathname]);

  useEffect(() => {
    const queue = visibleHrefs.filter((href) => !prefetchedHrefs.has(href));
    if (queue.length === 0) return;
    let cancelled = false;
    let idx = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idleId: number | undefined;

    const scheduleNext = () => {
      if (cancelled || idx >= queue.length) return;
      const run = () => {
        if (cancelled || idx >= queue.length) return;
        const href = queue[idx++];
        if (!prefetchedHrefs.has(href)) {
          prefetchedHrefs.add(href);
          router.prefetch(href);
        }
        timer = setTimeout(scheduleNext, 90);
      };
      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        idleId = (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(run, { timeout: 400 });
      } else {
        timer = setTimeout(run, 90);
      }
    };

    timer = setTimeout(scheduleNext, 250);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (idleId !== undefined && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      }
    };
  }, [visibleHrefs, router]);

  return (
    <div className="glass glass-flat no-backdrop flex h-full flex-col">
      {/* brand + workspace: a small bento on a drafting grid */}
      {!collapsed ? (
        <div className="relative shrink-0 border-b border-border p-3">
          <div aria-hidden className="sidebar-grid pointer-events-none absolute inset-0" />
          <div className="relative grid grid-cols-[minmax(0,1fr)] gap-2">
            <div className="flex h-14 items-center justify-between rounded-xl border border-border bg-card pl-2 pr-1.5">
              <Link href="/command-center" onClick={(e) => handleSelectLink(e, "/command-center")} className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-soft">
                  <OqvianMark className="size-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium leading-5 tracking-[0.04em] text-foreground">OQVIAN</span>
                  <span className="block text-[11px] leading-4 text-muted-2">Command Center</span>
                </span>
              </Link>
              <button
                onClick={onToggleCollapsed}
                className="flex size-8 items-center justify-center rounded-md text-muted-2 transition-colors hover:bg-surface-2 hover:text-foreground"
                aria-label={t("shell.collapse")}
              >
                <PanelLeftClose className="size-4" />
              </button>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-[13px] font-medium text-primary">
                RI
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium leading-4 text-foreground">{t("shell.tenant")}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-muted-2">Dhaka, BDT</p>
              </div>
              <Badge tone="outline">Scale</Badge>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex h-14 shrink-0 items-center justify-center border-b border-border">
            <Link href="/command-center" onClick={(e) => handleSelectLink(e, "/command-center")}>
              <OqvianMark className="size-7" />
            </Link>
          </div>
          <div className="flex justify-center border-b border-border py-2">
            <button
              onClick={onToggleCollapsed}
              className="rounded-md p-1.5 text-muted-2 hover:bg-surface-2 hover:text-foreground"
              aria-label={t("shell.expand")}
            >
              <PanelLeftOpen className="size-4" />
            </button>
          </div>
        </>
      )}

      {/* navigation */}
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
        <div ref={wrapRef} className="relative">
          {navSections.map((section) => {
            const containsActive = section.items.some((item) => item.href === bestHref);
            const closed = closedSections[section.labelKey] ?? !containsActive;
            return (
              <SidebarSectionGroup
                key={section.labelKey}
                section={section}
                closed={closed}
                collapsed={collapsed}
                bestHref={containsActive ? bestHref : undefined}
                pendingApprovals={pendingApprovals}
                t={t}
                onToggleSection={handleToggleSection}
                onSelectLink={handleSelectLink}
                onWarmRoute={warmRoute}
                onTransitionEnd={scheduleMeasure}
              />
            );
          })}
          {pill && (
            <LiquidGlass
              w={pill.w}
              h={pill.h}
              radius={10}
              motionKey={bestHref}
              className="pointer-events-none absolute left-0 top-0 z-20"
              style={{
                width: pill.w,
                height: pill.h,
                transform: `translate(${pill.x}px, ${pill.y}px)`,
                transition: glide ? "transform 460ms cubic-bezier(0.34, 1.3, 0.5, 1), width 300ms, height 300ms" : "none",
              }}
            />
          )}
        </div>
      </nav>

      {/* status footer */}
      <SidebarFooter collapsed={collapsed} onSelectLink={handleSelectLink} onWarmRoute={warmRoute} />
    </div>
  );
});

export const MobileNav = memo(function MobileNav({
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
});
