"use client";

import { useEffect, useState } from "react";
import { Sidebar, MobileNav } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { emergencyStopped, hydrated } = useAppStore();

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("oqvian.sidebar") === "collapsed");
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      window.localStorage.setItem("oqvian.sidebar", value ? "expanded" : "collapsed");
      return !value;
    });
  };

  return (
    <div className="flex min-h-dvh bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border transition-[width] duration-200 lg:block",
          collapsed ? "w-[64px]" : "w-[248px]",
        )}
      >
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        {emergencyStopped && (
          <div className="flex items-center gap-2 border-b border-danger/25 bg-danger-soft px-4 py-2 text-[11.5px] text-danger lg:px-8">
            <span className="size-1.5 rounded-full bg-danger live-dot" />
            Emergency stop is engaged. Every agent is paused; scheduling, publishing and calls will
            not resume until you lift the stop.
          </div>
        )}
        <main className="app-ambient relative flex-1">
          <div
            className={cn(
              "mx-auto w-full max-w-[1440px] px-4 pb-14 pt-5 lg:px-8",
              !hydrated && "opacity-95",
            )}
          >
            {children}
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
