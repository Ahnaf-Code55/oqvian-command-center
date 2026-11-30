"use client";

import { memo, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Sidebar, MobileNav } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { useAppSelector } from "@/lib/store";
import { cn } from "@/lib/utils";

const EmergencyBanner = memo(function EmergencyBanner() {
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  if (!emergencyStopped) return null;
  return (
    <div className="flex items-center gap-2 border-b border-danger/25 bg-danger-soft px-4 py-2 text-[11.5px] text-danger lg:px-8">
      <span className="size-1.5 rounded-full bg-danger live-dot" />
      Emergency stop is engaged. Every agent is paused; scheduling, publishing and calls will
      not resume until you lift the stop.
    </div>
  );
});

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Demo data is clock-seeded (relativeTime etc.), so server and client text differ.
  // Render page content client-only on initial SSR to avoid hydration mismatches.
  const mounted = useSyncExternalStore(subscribeNoop, getClientMounted, getServerMounted);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("oqvian.sidebar") === "collapsed");
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      window.localStorage.setItem("oqvian.sidebar", value ? "expanded" : "collapsed");
      return !value;
    });
  }, []);

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border transition-[width] duration-200 lg:block",
          collapsed ? "w-[64px]" : "w-[248px]",
        )}
      >
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <MobileNav open={mobileOpen} onClose={closeMobile} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobile={openMobile} />
        <EmergencyBanner />
        <main className="app-ambient relative flex-1">
          <div className="mx-auto w-full max-w-[1440px] px-4 pb-14 pt-5 lg:px-8">
            {mounted ? children : null}
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
