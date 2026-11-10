"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bell,
  Building,
  CheckCheck,
  Command,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { allNavItems, pageTitles } from "@/lib/nav";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/lib/store";
import { relativeTime } from "@/lib/format";
import { Badge, Kbd } from "@/components/ui/primitives";
import { Dropdown, DropdownItem } from "@/components/ui/overlay";

export function Topbar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();
  const { notifications, markAllNotificationsRead, markNotificationRead, approvals } = useAppStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const unread = notifications.filter((n) => !n.read).length;
  const pending = approvals.filter((a) => a.status === "pending").length;

  const current = useMemo(() => {
    const best = allNavItems
      .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
    if (best) return best;
    const key = Object.keys(pageTitles)
      .filter((href) => pathname.startsWith(href.replace("[id]", "")))
      .sort((a, b) => b.length - a.length)[0];
    return key ? { href: key, labelKey: pageTitles[key], icon: Building } : null;
  }, [pathname]);

  const openPalette = () => window.dispatchEvent(new CustomEvent("oqvian:palette"));

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur-xl lg:px-5">
      <button
        onClick={onOpenMobile}
        className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-4.5" />
      </button>

      <div className="hidden min-w-0 items-center gap-2 md:flex">
        <span className="text-[11px] text-muted-2">{t("shell.demo")}</span>
        <span className="text-muted-2">/</span>
        <span className="truncate text-[12.5px] font-medium text-foreground">
          {current ? t(current.labelKey) : "Workspace"}
        </span>
      </div>

      <button
        onClick={openPalette}
        className="group ml-auto flex h-8 w-full max-w-[300px] items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-left text-[12px] text-muted-2 transition-colors hover:border-border-strong hover:text-muted sm:ml-4"
      >
        <Search className="size-3.5" />
        <span className="truncate">{t("shell.search")}</span>
        <span className="ml-auto hidden items-center gap-0.5 sm:flex">
          <Kbd>
            <Command className="size-2.5" />
          </Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="flex items-center gap-1 sm:gap-1.5">
        <Badge tone="outline" className="hidden xl:inline-flex">
          <span className="size-1.5 rounded-full bg-warning" />
          Demo data
        </Badge>

        {/* language */}
        <div className="flex items-center rounded-md border border-border bg-surface p-0.5">
          {(["bn", "en"] as const).map((id) => (
            <button
              key={id}
              onClick={() => setLocale(id)}
              className={cn(
                "rounded px-1.5 py-0.5 text-[10.5px] font-medium transition-colors",
                locale === id ? "bg-surface-3 text-foreground" : "text-muted-2 hover:text-foreground",
              )}
              aria-pressed={locale === id}
            >
              {id === "bn" ? "বাং" : "EN"}
            </button>
          ))}
        </div>

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>

        {/* notifications */}
        <Dropdown
          align="end"
          className="w-[340px] p-0"
          trigger={
            <button
              className="relative rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              aria-label={t("shell.notifications")}
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell className="size-4" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex size-3.5 items-center justify-center rounded-full bg-danger text-[8px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
          }
        >
          {(close) => (
            <div>
              <div className="flex items-center justify-between border-b border-border px-3 py-2">
                <span className="text-[11.5px] font-semibold">{t("shell.notifications")}</span>
                <button
                  onClick={() => markAllNotificationsRead()}
                  className="inline-flex items-center gap-1 text-[10.5px] text-muted transition-colors hover:text-foreground"
                >
                  <CheckCheck className="size-3" /> Mark all read
                </button>
              </div>
              <div className="max-h-[320px] overflow-y-auto">
                {notifications.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      markNotificationRead(item.id);
                      close();
                      router.push(item.href);
                    }}
                    className="flex w-full items-start gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-surface-2"
                  >
                    <span
                      className={cn(
                        "mt-1 size-1.5 shrink-0 rounded-full",
                        item.level === "critical"
                          ? "bg-danger"
                          : item.level === "warning"
                            ? "bg-warning"
                            : item.level === "success"
                              ? "bg-success"
                              : "bg-primary",
                        item.read && "opacity-30",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[11.5px] leading-4", item.read ? "text-muted" : "font-medium text-foreground")}>
                        {item.title}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[10.5px] leading-4 text-muted-2">
                        {item.body}
                      </span>
                      <span className="mt-1 block text-[9.5px] text-muted-2">{relativeTime(item.at)}</span>
                    </span>
                  </button>
                ))}
              </div>
              <Link
                href="/notifications"
                onClick={close}
                className="block border-t border-border px-3 py-2 text-center text-[11px] text-primary hover:bg-surface-2"
              >
                View all notifications
              </Link>
            </div>
          )}
        </Dropdown>

        {/* approvals shortcut */}
        <Link
          href="/approvals"
          className="relative hidden rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground sm:block"
          aria-label="Approval center"
        >
          <Shield className="size-4" />
          {pending > 0 && (
            <span className="absolute right-0.5 top-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground">
              {pending}
            </span>
          )}
        </Link>

        {/* account */}
        <Dropdown
          align="end"
          trigger={
            <button className="ml-0.5 flex items-center gap-2 rounded-full border border-border bg-surface p-0.5 pr-2 transition-colors hover:border-border-strong">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                AR
              </span>
              <span className="hidden text-[11.5px] font-medium text-foreground sm:block">
                Arif R.
              </span>
            </button>
          }
        >
          {(close) => (
            <div>
              <div className="border-b border-border px-2.5 py-2">
                <p className="text-[12px] font-medium">Arif Rahman Chowdhury</p>
                <p className="text-[10.5px] text-muted-2">arif@rongdhonu.com.bd</p>
                <Badge tone="primary" className="mt-1.5">
                  {t("common.owner")}
                </Badge>
              </div>
              <div className="p-1">
                <DropdownItem icon={<Settings className="size-3.5" />} onClick={() => { close(); router.push("/settings"); }}>
                  {t("nav.settings")}
                </DropdownItem>
                <DropdownItem icon={<Users className="size-3.5" />} onClick={() => { close(); router.push("/team"); }}>
                  {t("nav.team")}
                </DropdownItem>
                <DropdownItem icon={<Shield className="size-3.5" />} onClick={() => { close(); router.push("/security"); }}>
                  {t("nav.security")}
                </DropdownItem>
                <DropdownItem icon={<Building className="size-3.5" />} onClick={() => { close(); router.push("/admin"); }}>
                  {t("nav.admin")}
                </DropdownItem>
              </div>
              <div className="border-t border-border p-1">
                <DropdownItem icon={<LogOut className="size-3.5" />} danger onClick={() => { close(); router.push("/login"); }}>
                  {t("shell.signOut")}
                </DropdownItem>
              </div>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
