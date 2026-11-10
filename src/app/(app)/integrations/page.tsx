"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CircleCheck,
  ExternalLink,
  KeyRound,
  Link2,
  Plug,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from "@/components/ui/surface";
import { Badge, Button, StatusPill } from "@/components/ui/primitives";
import { ConfirmDialog, Modal, Tabs } from "@/components/ui/overlay";
import { SearchInput } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { integrationsSeed } from "@/lib/data/metrics";
import { useToast } from "@/lib/store";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Integration } from "@/lib/types";

type StatusFilter = "all" | Integration["status"];

const categoryLabel: Record<Integration["category"], string> = {
  social: "Social publishing",
  messaging: "Messaging",
  ads: "Advertising",
  voice: "Voice & telephony",
  ai: "AI models",
  automation: "Automation",
  payments: "Payments",
  email: "Email",
};

export default function IntegrationsPage() {
  const { push } = useToast();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState<"all" | Integration["category"]>("all");
  const [query, setQuery] = useState("");
  const [overrides, setOverrides] = useState<Record<string, Integration["status"]>>({});
  const [detail, setDetail] = useState<Integration | null>(null);
  const [pendingDisconnect, setPendingDisconnect] = useState<Integration | null>(null);

  const resolved = useMemo(
    () => integrationsSeed.map((item) => ({ ...item, status: overrides[item.id] ?? item.status })),
    [overrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resolved.filter((item) => {
      if (status !== "all" && item.status !== status) return false;
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.provider.toLowerCase().includes(q) ||
        (item.account ?? "").toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [resolved, status, category, query]);

  const counts = useMemo(
    () => ({
      all: resolved.length,
      connected: resolved.filter((item) => item.status === "connected").length,
      demo: resolved.filter((item) => item.status === "demo").length,
      not_configured: resolved.filter((item) => item.status === "not_configured").length,
      error: resolved.filter((item) => item.status === "error").length,
    }),
    [resolved],
  );

  const connect = (item: Integration) => {
    setOverrides((prev) => ({ ...prev, [item.id]: "demo" }));
    push({
      title: "Connection simulated (demo)",
      description: `${item.provider} marked as connected in this browser only. Set ${item.requiredEnv[0] ?? "credentials"} to go live.`,
      variant: "success",
    });
  };

  const retry = (item: Integration) => {
    setOverrides((prev) => ({ ...prev, [item.id]: "demo" }));
    push({ title: "Reconnect attempted (demo)", description: `${item.provider} token refreshed locally. No live call was made.`, variant: "info" });
  };

  const statusIcon = (value: Integration["status"]) =>
    value === "connected" || value === "demo" ? (
      <CircleCheck className="size-4 shrink-0 text-success" />
    ) : value === "error" ? (
      <AlertTriangle className="size-4 shrink-0 text-danger" />
    ) : (
      <Unlink className="size-4 shrink-0 text-muted-2" />
    );

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Plug className="size-3" /> System / integrations
          </>
        }
        title="Integrations"
        description="Every external service the workforce uses. Nothing is called until real credentials are set — the demo workspace simulates each connection and never sends live traffic."
        meta={
          <>
            <Badge tone="primary">{counts.connected + counts.demo} connected</Badge>
            {counts.error > 0 && <Badge tone="danger">{counts.error} needs attention</Badge>}
            <Badge tone="outline">{counts.not_configured} not configured</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-primary/25 bg-primary-soft/40 px-4 py-3 text-[11.5px] leading-5 text-muted">
        <ShieldCheck className="mt-px size-4 shrink-0 text-primary" />
        <span>
          Credentials are stored server-side as environment variables and are never written to the browser or the audit
          log. Clicking connect here is a local demo toggle — it performs no OAuth flow and no network request.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Connected" value={String(counts.connected)} hint="Live credentials present" tone="success" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Demo mode" value={String(counts.demo)} hint="Simulated, no live traffic" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Not configured" value={String(counts.not_configured)} hint="Awaiting credentials" />
        </Card>
        <Card className="p-3.5">
          <MiniStat
            label="Needs attention"
            value={String(counts.error)}
            hint="Token or scope problem"
            tone={counts.error > 0 ? "danger" : "default"}
          />
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Connections"
          subtitle="Filter by state or category, then connect, reconnect or disconnect."
          icon={<Plug className="size-4" />}
          actions={<Badge tone="outline">{filtered.length} shown</Badge>}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <Tabs
            value={status}
            onValueChange={setStatus}
            size="sm"
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "connected", label: "Connected", count: counts.connected },
              { id: "demo", label: "Demo", count: counts.demo },
              { id: "not_configured", label: "Not set", count: counts.not_configured },
              { id: "error", label: "Errors", count: counts.error },
            ]}
          />
          <div className="flex items-center gap-2">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search provider or account..." className="w-56" />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as typeof category)}
              className="h-8 rounded-lg border border-border bg-surface px-2 text-[12px] text-foreground focus:border-primary/60 focus:outline-none"
            >
              <option value="all">All categories</option>
              {(Object.keys(categoryLabel) as Integration["category"][]).map((key) => (
                <option key={key} value={key}>
                  {categoryLabel[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Plug className="size-5" />}
            title="No integrations match those filters"
            description="Clear the search or switch the state or category filter."
          />
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-col rounded-xl border border-border bg-surface">
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-start gap-3">
                    {statusIcon(item.status)}
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">{item.provider}</p>
                      <p className="truncate text-[11px] text-muted-2">
                        {categoryLabel[item.category]}
                        {item.account ? ` · ${item.account}` : ""}
                      </p>
                    </div>
                  </div>
                  <StatusPill status={item.status} />
                </div>

                <CardBody className="space-y-3 pt-0">
                  <p className="text-[11.5px] leading-5 text-muted">{item.note}</p>

                  {item.scopes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.scopes.map((scope) => (
                        <Badge key={scope} tone="outline" className="font-mono">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                    <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                      <KeyRound className="size-3" /> Required environment
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {item.requiredEnv.map((env) => (
                        <span
                          key={env}
                          className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted"
                        >
                          {env}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10.5px] text-muted-2">
                    <span>
                      {item.lastSyncAt ? `Last sync ${relativeTime(item.lastSyncAt)}` : "Never synced"}
                    </span>
                    <button onClick={() => setDetail(item)} className="font-medium text-primary hover:underline">
                      View details
                    </button>
                  </div>
                </CardBody>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
                  {item.docsUrl ? (
                    <a
                      href={item.docsUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-foreground"
                    >
                      Documentation <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-muted-2">No public docs link</span>
                  )}
                  <div className="flex items-center gap-2">
                    {item.status === "connected" || item.status === "demo" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Unlink className="size-3.5" />}
                        onClick={() => setPendingDisconnect(item)}
                      >
                        Disconnect
                      </Button>
                    ) : item.status === "error" ? (
                      <Button size="sm" variant="primary" icon={<RefreshCw className="size-3.5" />} onClick={() => retry(item)}>
                        Reconnect
                      </Button>
                    ) : (
                      <Button size="sm" variant="primary" icon={<Link2 className="size-3.5" />} onClick={() => connect(item)}>
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-4">
        <CardHeader title="Going live safely" subtitle="What happens when you add real credentials." icon={<ShieldCheck className="size-4" />} />
        <CardBody className="grid gap-4 md:grid-cols-3">
          {[
            { title: "Set the variables", detail: "Add each required key to the server environment, then restart the API. No key ever reaches the browser." },
            { title: "Reconnect and verify", detail: "Reconnect the integration and run a read-only check before enabling any write scope." },
            { title: "Keep approvals on", detail: "Publishing, spending and calling stay behind your approval gate until you explicitly loosen them." },
          ].map((item) => (
            <div key={item.title}>
              <p className="text-[12px] font-medium">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-5 text-muted">{item.detail}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Integration records, statuses and scopes are seeded demo fixtures. Connect, reconnect and disconnect act on this
        browser only and make no external request.
      </ProvenanceNote>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.provider ?? ""} description={detail ? categoryLabel[detail.category] : ""} size="md">
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={overrides[detail.id] ?? detail.status} />
              {detail.account && <Badge tone="outline">{detail.account}</Badge>}
            </div>
            <p className="text-[12px] leading-5 text-muted">{detail.note}</p>
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">Scopes requested</p>
              {detail.scopes.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {detail.scopes.map((scope) => (
                    <Badge key={scope} tone="outline" className="font-mono">
                      {scope}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-[11.5px] text-muted-2">No scopes requested yet — configure credentials first.</p>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">Environment variables</p>
              <div className="space-y-1.5">
                {detail.requiredEnv.map((env) => (
                  <div key={env} className="flex items-center justify-between rounded-md border border-border bg-surface-2/40 px-2.5 py-1.5">
                    <span className="font-mono text-[11px]">{env}</span>
                    <Badge tone="warning">Not set</Badge>
                  </div>
                ))}
              </div>
            </div>
            <div className={cn("rounded-lg border p-3 text-[11.5px] leading-5", detail.status === "error" ? "border-danger/30 bg-danger-soft/40 text-muted" : "border-border bg-surface-2/40 text-muted")}>
              {detail.status === "error"
                ? "This integration is failing. The last error was an authentication problem — reconnect to refresh the token."
                : "The demo workspace simulates this connection. Set the variables above and reconnect to go live."}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDisconnect)}
        onClose={() => setPendingDisconnect(null)}
        onConfirm={() => {
          if (pendingDisconnect) {
            setOverrides((prev) => ({ ...prev, [pendingDisconnect.id]: "not_configured" }));
            push({ title: "Disconnected (demo)", description: `${pendingDisconnect.provider} paused in this browser.`, variant: "info" });
          }
        }}
        title="Disconnect this integration?"
        description="Agents that depend on it will pause until it is reconnected. Nothing is deleted."
        confirmLabel="Disconnect"
        destructive
      />
    </>
  );
}
