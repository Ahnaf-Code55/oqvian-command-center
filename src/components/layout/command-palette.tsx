"use client";

import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { CornerDownLeft, Search, ShieldOff, SunMoon } from "lucide-react";
import { allNavItems } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { push } = useToast();
  const emergencyStopped = useAppSelector((s) => s.emergencyStopped);
  const pending = useAppSelector((s) => s.approvals.reduce((n, item) => n + (item.status === "pending" ? 1 : 0), 0));
  const { setEmergencyStop } = useAppActions();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const navigation = allNavItems.map((item) => ({
      id: item.href,
      title: t(item.labelKey),
      subtitle: item.href,
      icon: item.icon,
      run: () => startTransition(() => router.push(item.href)),
    }));

    const actions: PaletteItem[] = [
      {
        id: "action-theme",
        title: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        subtitle: "Appearance · saved to this browser",
        icon: SunMoon,
        run: () => setTheme(theme === "dark" ? "light" : "dark"),
      },
      {
        id: "action-approvals",
        title: `Review ${pending} pending approval${pending === 1 ? "" : "s"}`,
        subtitle: "Approval Center · human decision required",
        icon: ShieldOff,
        run: () => startTransition(() => router.push("/approvals")),
      },
      {
        id: "action-stop",
        title: emergencyStopped ? "Resume all agents" : "Emergency stop",
        subtitle: "Pauses every agent immediately · audit logged",
        icon: ShieldOff,
        run: () => {
          setEmergencyStop(!emergencyStopped);
          push({
            title: emergencyStopped ? "Agents resumed" : "Emergency stop engaged",
            description: emergencyStopped
              ? "Every enabled agent returned to its previous schedule."
              : "All agents are paused. Data access is unchanged.",
            variant: emergencyStopped ? "success" : "warning",
          });
        },
      },
    ];

    const all = [...actions, ...navigation];
    const needle = query.trim().toLowerCase();
    if (!needle) return all.slice(0, 9);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.subtitle.toLowerCase().includes(needle),
      )
      .slice(0, 12);
  }, [query, router, t, theme, setTheme, pending, emergencyStopped, setEmergencyStop, push]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (item: PaletteItem) => {
    item.run();
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-start justify-center p-4 pt-[12vh]">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-[3px] animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl glass animate-scale-in"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-3">
          <Search className="size-4 text-muted-2" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(items.length - 1, value + 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(0, value - 1));
              }
              if (event.key === "Enter" && items[active]) {
                event.preventDefault();
                choose(items[active]);
              }
            }}
            placeholder="Search pages, agents, leads or run an action…"
            className="w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-2"
          />
          <Kbd>esc</Kbd>
        </div>

        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
          {items.length === 0 && (
            <p className="px-3 py-8 text-center text-[12px] text-muted">No matches for “{query}”.</p>
          )}
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                data-index={index}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(item)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                  active === index ? "bg-surface-2 text-foreground" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md border border-border",
                    active === index ? "bg-primary-soft text-primary" : "bg-surface text-muted-2",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium text-foreground">
                    {item.title}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-muted-2">
                    {item.subtitle}
                  </span>
                </span>
                {active === index && <CornerDownLeft className="size-3.5 text-muted-2" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface/70 px-3.5 py-2 text-[10.5px] text-muted-2">
          <span className="flex items-center gap-2">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate <Kbd>↵</Kbd> open
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const CommandPalette = memo(function CommandPalette() {
  const [open, setOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    const keyHandler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("oqvian:palette", openHandler);
    window.addEventListener("keydown", keyHandler);
    return () => {
      window.removeEventListener("oqvian:palette", openHandler);
      window.removeEventListener("keydown", keyHandler);
    };
  }, []);

  if (!open) return null;
  return <CommandPaletteDialog onClose={close} />;
});
