"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  Info,
  Search,
  TriangleExclamationPoint,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { SearchInput, Switch } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";

type LevelFilter = "all" | AppNotification["level"];
type CategoryFilter = "all" | AppNotification["category"];

const levelMeta: Record<
  AppNotification["level"],
  { icon: typeof Info; tone: "primary" | "success" | "warning" | "danger"; label: string; ring: string }
> = {
  info: { icon: Info, tone: "primary", label: "Info", ring: "border-primary/30 bg-primary-soft text-primary" },
  success: { icon: CircleCheck, tone: "success", label: "Success", ring: "border-success/30 bg-success-soft text-success" },
  warning: { icon: TriangleExclamationPoint, tone: "warning", label: "Warning", ring: "border-warning/30 bg-warning-soft text-warning" },
  critical: { icon: CircleAlert, tone: "danger", label: "Critical", ring: "border-danger/30 bg-danger-soft text-danger" },
};

const categoryLabel: Record<AppNotification["category"], string> = {
  lead: "Leads",
  content: "Content",
  system: "System",
  billing: "Billing",
  agent: "Agents",
  voice: "Voice",
};

export default function NotificationsPage() {
  const router = useRouter();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppStore();
  const { push } = useToast();
  const [level, setLevel] = useState<LevelFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [query, setQuery] = useState("");
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    critical: true,
    warnings: true,
    approvals: true,
    digest: true,
    marketing: false,
    billing: true,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notifications
      .filter((item) => {
        if (level !== "all" && item.level !== level) return false;
        if (category !== "all" && item.category !== category) return false;
        if (onlyUnread && item.read) return false;
        if (!q) return true;
        return item.title.toLowerCase().includes(q) || item.body.toLowerCase().includes(q);
      })
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [notifications, level, category, onlyUnread, query]);

  const unread = notifications.filter((item) => !item.read).length;
  const critical = notifications.filter((item) => item.level === "critical" && !item.read).length;

  const open = (item: AppNotification) => {
    markNotificationRead(item.id);
    if (item.href) router.push(item.href);
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Bell className="size-3" /> System / notifications
          </>
        }
        title="Notification centre"
        description="Everything that needs your attention, ranked by severity. Critical items stay pinned until you act on them."
        meta={
          <>
            <Badge tone={unread > 0 ? "primary" : "outline"}>{unread} unread</Badge>
            {critical > 0 && <Badge tone="danger">{critical} critical</Badge>}
            <Badge tone="outline">{notifications.length} total</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<CheckCheck className="size-3.5" />}
            disabled={unread === 0}
            onClick={() => {
              markAllNotificationsRead();
              push({ title: "All marked read", description: `${unread} notifications cleared.`, variant: "success" });
            }}
          >
            Mark all read
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Unread" value={String(unread)} hint="Awaiting your attention" tone={unread > 0 ? "primary" : "success"} />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Critical" value={String(critical)} hint="Act today" tone={critical > 0 ? "danger" : "default"} />
        </Card>
        <Card className="p-3.5">
          <MiniStat
            label="Warnings"
            value={String(notifications.filter((item) => item.level === "warning").length)}
            hint="Watch these"
            tone="warning"
          />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Total" value={String(notifications.length)} hint="Across every category" />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardHeader
            title="Inbox"
            subtitle="Click a notification to open the related page."
            icon={<BellRing className="size-4" />}
            actions={
              <label className="flex items-center gap-2 text-[11px] text-muted">
                Unread only
                <Switch checked={onlyUnread} onCheckedChange={setOnlyUnread} />
              </label>
            }
          />
          <div className="border-b border-border px-4 py-3">
            <Tabs
              value={level}
              onValueChange={setLevel}
              size="sm"
              className="flex-wrap"
              tabs={[
                { id: "all", label: "All", count: notifications.length },
                { id: "critical", label: "Critical", count: notifications.filter((item) => item.level === "critical").length },
                { id: "warning", label: "Warnings", count: notifications.filter((item) => item.level === "warning").length },
                { id: "info", label: "Info", count: notifications.filter((item) => item.level === "info").length },
                { id: "success", label: "Success", count: notifications.filter((item) => item.level === "success").length },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search notifications..." className="w-64" />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as CategoryFilter)}
              className="h-8 rounded-lg border border-border bg-surface px-2 text-[12px] text-foreground focus:border-primary/60 focus:outline-none"
            >
              <option value="all">All categories</option>
              {(Object.keys(categoryLabel) as AppNotification["category"][]).map((key) => (
                <option key={key} value={key}>
                  {categoryLabel[key]}
                </option>
              ))}
            </select>
            <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
              <Search className="size-3" /> {filtered.length} shown
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<BellOff className="size-5" />}
              title="Nothing here"
              description="No notifications match the current filter. Try clearing the search or switching category."
            />
          ) : (
            <ul>
              {filtered.map((item) => {
                const meta = levelMeta[item.level];
                const Icon = meta.icon;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => open(item)}
                      className={cn(
                        "flex w-full items-start gap-3 border-b border-border/70 px-4 py-3.5 text-left transition-colors last:border-0 hover:bg-card-hover",
                        !item.read && "bg-surface-2/30",
                      )}
                    >
                      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border", meta.ring)}>
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={cn("text-[12.5px]", item.read ? "font-medium text-muted" : "font-semibold text-foreground")}>
                            {item.title}
                          </p>
                          {!item.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                        </div>
                        <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{item.body}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10.5px]">
                          <Badge tone="outline">{categoryLabel[item.category]}</Badge>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <span className="text-muted-2">{relativeTime(item.at)}</span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Notification preferences" subtitle="What reaches you, and where." icon={<BellRing className="size-4" />} />
            <CardBody className="space-y-3.5">
              {[
                { key: "critical", label: "Critical alerts", description: "High-intent leads, failed payments and outages." },
                { key: "warnings", label: "Warnings", description: "Budget pace, sentiment clusters and expiring tokens." },
                { key: "approvals", label: "Approval requests", description: "When an agent needs your decision." },
                { key: "digest", label: "Daily digest", description: "One summary at 20:00 BST each day." },
                { key: "marketing", label: "Marketing tips", description: "Product updates and optimisation suggestions." },
                { key: "billing", label: "Billing", description: "Invoices, usage thresholds and payment status." },
              ].map((row) => (
                <Switch
                  key={row.key}
                  checked={prefs[row.key] ?? false}
                  onCheckedChange={(value) => {
                    setPrefs((prev) => ({ ...prev, [row.key]: value }));
                    push({ title: value ? "Enabled" : "Disabled", description: `${row.label} notifications updated.`, variant: "info" });
                  }}
                  label={row.label}
                  description={row.description}
                />
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Delivery channels" subtitle="Where a notification can be sent." />
            <CardBody className="space-y-2 text-[11.5px]">
              {[
                ["In-app", "Connected", "text-success"],
                ["Email", "Demo mode", "text-primary"],
                ["SMS", "Not configured", "text-muted"],
                ["WhatsApp", "Not configured", "text-muted"],
              ].map(([label, value, tone]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-muted">{label}</span>
                  <span className={tone}>{value}</span>
                </div>
              ))}
              <p className="border-t border-border pt-2 text-[10.5px] leading-4 text-muted-2">
                Email runs in demo mode and logs to the outbox only. SMS and WhatsApp need credentials on the
                integrations page.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Notifications are seeded demo fixtures. Marking them read updates this browser only; the preference switches do
        not change any real delivery channel.
      </ProvenanceNote>
    </>
  );
}
