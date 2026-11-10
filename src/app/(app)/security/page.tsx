"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  CircleCheck,
  Clock,
  Database,
  Download,
  Fingerprint,
  Globe,
  KeyRound,
  LogOut,
  Monitor,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  TriangleExclamationPoint,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput, Select, Switch } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { auditLog, teamSeed } from "@/lib/data/metrics";
import { useToast } from "@/lib/store";
import { downloadCsv } from "@/lib/export";
import { formatDate, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface AuditRow {
  id: string;
  actor: string;
  actorType: string;
  action: string;
  resource: string;
  at: string;
  ip: string;
}

const actionLabel: Record<string, string> = {
  approved_content: "Approved content",
  requested_budget_change: "Requested budget change",
  took_over_conversation: "Took over conversation",
  scheduled_post: "Scheduled post",
  connected_integration: "Connected integration",
  rotated_api_token: "Rotated API token",
  exported_contacts: "Exported contacts",
  blocked_action: "Blocked action",
};

const actionTone: Record<string, "success" | "primary" | "warning" | "danger" | "neutral"> = {
  approved_content: "success",
  requested_budget_change: "warning",
  took_over_conversation: "neutral",
  scheduled_post: "primary",
  connected_integration: "primary",
  rotated_api_token: "neutral",
  exported_contacts: "warning",
  blocked_action: "danger",
};

const sessions = [
  { id: "SS-1", device: "Chrome · macOS", location: "Dhaka, Bangladesh", ip: "103.68.14.22", lastSeen: relativeTime(new Date(Date.now() - 12 * 60_000).toISOString()), current: true },
  { id: "SS-2", device: "Safari · iPhone 15", location: "Dhaka, Bangladesh", ip: "103.68.14.22", lastSeen: relativeTime(new Date(Date.now() - 3 * 3_600_000).toISOString()), current: false },
  { id: "SS-3", device: "Chrome · Windows", location: "Chattogram, Bangladesh", ip: "103.68.14.51", lastSeen: relativeTime(new Date(Date.now() - 26 * 3_600_000).toISOString()), current: false },
  { id: "SS-4", device: "Edge · Windows", location: "Sylhet, Bangladesh", ip: "112.65.9.140", lastSeen: relativeTime(new Date(Date.now() - 4 * 86_400_000).toISOString()), current: false },
];

export default function SecurityPage() {
  const { push } = useToast();
  const [tab, setTab] = useState<"audit" | "sessions" | "controls">("audit");
  const [actorType, setActorType] = useState<"all" | "user" | "agent" | "system">("all");
  const [query, setQuery] = useState("");
  const [revoke, setRevoke] = useState<string | null>(null);
  const [mfaRequired, setMfaRequired] = useState(true);
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [ipAllowlist, setIpAllowlist] = useState(false);
  const [sceneAlerting, setSceneAlerting] = useState(true);

  const rows: AuditRow[] = useMemo(
    () => auditLog.map((row) => ({ ...row })) as AuditRow[],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (actorType !== "all" && row.actorType !== actorType) return false;
      if (!q) return true;
      const action = actionLabel[row.action] ?? row.action;
      return (
        row.actor.toLowerCase().includes(q) ||
        action.toLowerCase().includes(q) ||
        row.resource.toLowerCase().includes(q) ||
        row.ip.toLowerCase().includes(q)
      );
    });
  }, [rows, actorType, query]);

  const blocked = rows.filter((row) => row.action === "blocked_action").length;
  const mfaCoverage = (teamSeed.filter((member) => member.mfa).length / teamSeed.length) * 100;
  const securityScore = 92;

  const columns: Column<AuditRow>[] = [
    {
      id: "action",
      header: "Action",
      sortable: true,
      accessor: (row) => actionLabel[row.action] ?? row.action,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <Badge tone={actionTone[row.action] ?? "neutral"}>{actionLabel[row.action] ?? row.action}</Badge>
        </div>
      ),
    },
    {
      id: "actor",
      header: "Actor",
      sortable: true,
      width: "200px",
      accessor: (row) => row.actor,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.actor}</p>
          <p className="truncate text-[10.5px] text-muted-2">
            {row.actorType === "agent" ? "AI agent" : row.actorType === "system" ? "System" : "Team member"}
          </p>
        </div>
      ),
    },
    {
      id: "resource",
      header: "Resource",
      width: "200px",
      accessor: (row) => row.resource,
      cell: (row) => <span className="truncate font-mono text-[11px] text-muted">{row.resource}</span>,
    },
    {
      id: "ip",
      header: "Source",
      width: "130px",
      accessor: (row) => row.ip,
      cell: (row) => <span className="font-mono text-[11px] text-muted-2">{row.ip}</span>,
    },
    {
      id: "at",
      header: "When",
      align: "right",
      width: "130px",
      sortable: true,
      accessor: (row) => row.at,
      cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.at)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <ShieldCheck className="size-3" /> System / security
          </>
        }
        title="Security & audit"
        description="Every privileged action — human or agent — is recorded here. Tenant isolation, MFA and spend guardrails are enforced server-side, not just hidden in the interface."
        meta={
          <>
            <Badge tone="success">
              <ShieldCheck className="size-3" /> Posture {securityScore}/100
            </Badge>
            {blocked > 0 && <Badge tone="danger">{blocked} blocked action</Badge>}
            <Badge tone="outline">{rows.length} audit events</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Download className="size-3.5" />}
            onClick={() =>
              downloadCsv(
                "rongdhonu-audit-log",
                filtered.map((row) => ({
                  id: row.id,
                  actor: row.actor,
                  actor_type: row.actorType,
                  action: actionLabel[row.action] ?? row.action,
                  resource: row.resource,
                  source: row.ip,
                  at: row.at,
                })),
              )
            }
          >
            Export audit log
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Security score" value={`${securityScore} / 100`} hint="Weighted control coverage" tone="success" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="MFA coverage" value={`${mfaCoverage.toFixed(0)}%`} hint={`${teamSeed.filter((m) => m.mfa).length} of ${teamSeed.length} members`} tone={mfaCoverage >= 100 ? "success" : "warning"} />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Active sessions" value={String(sessions.length)} hint="Across 3 cities" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Blocked by guardrails" value={String(blocked)} hint="Last 7 days" tone={blocked > 0 ? "danger" : "default"} />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <Tabs
            value={tab}
            onValueChange={setTab}
            size="sm"
            tabs={[
              { id: "audit", label: "Audit log", count: rows.length },
              { id: "sessions", label: "Sessions", count: sessions.length },
              { id: "controls", label: "Controls" },
            ]}
          />
          {tab === "audit" && (
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search actor, action, resource..." className="w-64" />
              <Select
                value={actorType}
                onChange={(event) => setActorType(event.target.value as typeof actorType)}
                className="h-8 w-36 text-[12px]"
              >
                <option value="all">Any actor</option>
                <option value="user">Team members</option>
                <option value="agent">AI agents</option>
                <option value="system">System</option>
              </Select>
              <span className="text-[10.5px] text-muted-2">
                {filtered.length} of {rows.length}
              </span>
            </div>
          )}
        </div>

        {tab === "audit" ? (
          <DataTable
            data={filtered}
            columns={columns}
            pageSize={8}
            dense
            emptyTitle="No audit events match that filter"
            emptyDescription="Clear the search or switch the actor filter."
            footer={
              <p className="text-[10.5px] leading-4 text-muted-2">
                The audit log is append-only. Entries cannot be edited or deleted from the product, by any role.
              </p>
            }
          />
        ) : tab === "sessions" ? (
          <CardBody className="space-y-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/30 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted">
                    {session.device.includes("iPhone") ? <Fingerprint className="size-4" /> : <Monitor className="size-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[12px] font-medium">
                      {session.device}
                      {session.current && <Badge tone="success">This device</Badge>}
                    </p>
                    <p className="truncate text-[10.5px] text-muted-2">
                      {session.location} · <span className="font-mono">{session.ip}</span> · last active {session.lastSeen}
                    </p>
                  </div>
                </div>
                {session.current ? (
                  <Badge tone="outline">Current</Badge>
                ) : (
                  <Button size="sm" variant="secondary" icon={<LogOut className="size-3.5" />} onClick={() => setRevoke(session.id)}>
                    Revoke
                  </Button>
                )}
              </div>
            ))}
            <p className="text-[10.5px] leading-4 text-muted-2">
              Revoking a session invalidates its refresh token immediately. The member must sign in again and, if MFA is
              required, present a second factor.
            </p>
          </CardBody>
        ) : (
          <CardBody className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <Switch
                checked={mfaRequired}
                onCheckedChange={(value) => {
                  setMfaRequired(value);
                  push({ title: value ? "MFA required" : "MFA optional", description: "Demo change, stored in this browser.", variant: value ? "success" : "warning" });
                }}
                label="Require MFA for privileged roles"
                description="Owner, Manager and Lead roles must present a second factor."
              />
              <Switch
                checked={ssoEnabled}
                onCheckedChange={(value) => {
                  setSsoEnabled(value);
                  push({ title: value ? "SSO marked for setup" : "SSO disabled", description: "Configure SAML/OIDC provider details to go live.", variant: "info" });
                }}
                label="Single sign-on (SAML / OIDC)"
                description="Connect your identity provider so members sign in with company accounts."
              />
              <Switch
                checked={ipAllowlist}
                onCheckedChange={(value) => {
                  setIpAllowlist(value);
                  push({ title: value ? "IP allowlist enabled" : "IP allowlist disabled", description: "Demo change, stored in this browser.", variant: "info" });
                }}
                label="Restrict access by IP range"
                description="Only allow sign-in from 103.68.14.0/24 for the workspace."
              />
              <Switch
                checked={sceneAlerting}
                onCheckedChange={(value) => {
                  setSceneAlerting(value);
                  push({ title: value ? "Anomaly alerts on" : "Anomaly alerts off", description: "Demo change, stored in this browser.", variant: value ? "success" : "warning" });
                }}
                label="Impossible-travel and anomaly alerts"
                description="Notify the Owner when a session appears from a new city or device."
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-surface-2/40 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                  <KeyRound className="size-3" /> Authentication strength
                </p>
                <Progress value={mfaCoverage} height={6} tone={mfaCoverage >= 100 ? "success" : "warning"} />
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  {mfaCoverage >= 100
                    ? "Every member has a second factor. This is the strongest baseline."
                    : `${teamSeed.filter((m) => !m.mfa).length} member(s) still sign in with a password alone.`}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-2/40 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                  <Globe className="size-3" /> Network posture
                </p>
                <ul className="space-y-2 text-[11px] leading-5 text-muted">
                  <li className="flex items-center gap-2">
                    <CircleCheck className="size-3.5 shrink-0 text-success" /> All traffic over TLS 1.2+ only
                  </li>
                  <li className="flex items-center gap-2">
                    <CircleCheck className="size-3.5 shrink-0 text-success" /> Rate-limited sign-in with lockout after 5 failures
                  </li>
                  <li className={cn("flex items-center gap-2", !ipAllowlist && "text-muted-2")}>
                    {ipAllowlist ? <CircleCheck className="size-3.5 shrink-0 text-success" /> : <TriangleExclamationPoint className="size-3.5 shrink-0 text-warning" />}
                    {ipAllowlist ? "Sign-in restricted to an IP range" : "Sign-in open to any IP address"}
                  </li>
                </ul>
              </div>
            </div>
          </CardBody>
        )}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Tenant isolation" subtitle="Why one business can never see another's data." icon={<Database className="size-4" />} />
          <CardBody className="space-y-3 text-[11.5px] leading-5 text-muted">
            <p>
              Every table carries a <span className="font-mono text-foreground">tenant_id</span> and Postgres row-level
              security (RLS) is enabled. The API sets the tenant from the signed token — never from a client-supplied
              value — so a forged request still only returns its own rows.
            </p>
            <div className="rounded-lg border border-border bg-surface-2/40 p-3">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Enforced at three layers</p>
              <ul className="mt-2 space-y-1.5">
                <li className="flex items-center gap-2">
                  <CircleCheck className="size-3.5 shrink-0 text-success" /> Token-bound tenant on every request
                </li>
                <li className="flex items-center gap-2">
                  <CircleCheck className="size-3.5 shrink-0 text-success" /> Postgres RLS policies on all tenant tables
                </li>
                <li className="flex items-center gap-2">
                  <CircleCheck className="size-3.5 shrink-0 text-success" /> Vector index namespaced per tenant
                </li>
              </ul>
            </div>
            <p className="text-[10.5px] leading-4 text-muted-2">
              Cross-tenant reads are tested in CI and blocked deployments fail the security gate.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Data protection" subtitle="How business and customer data is stored." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-3 text-[11.5px] leading-5 text-muted">
            <div className="flex items-center justify-between">
              <span>Encryption at rest</span>
              <Badge tone="success">AES-256</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Encryption in transit</span>
              <Badge tone="success">TLS 1.2+</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Credential storage</span>
              <Badge tone="success">Environment secrets</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Backups</span>
              <Badge tone="primary">Nightly · 30-day retention</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Data residency</span>
              <Badge tone="outline">ap-south-1 · Mumbai</Badge>
            </div>
            <p className="border-t border-border pt-2 text-[10.5px] leading-4 text-muted-2">
              Customer recordings require explicit consent and are stored separately with a shorter retention window.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Agent guardrails" subtitle="Where the workforce is stopped automatically." icon={<ShieldAlert className="size-4" />} />
          <CardBody className="space-y-2.5 text-[11.5px]">
            {[
              { label: "Spend above daily cap", detail: "Ad and refund actions pause for approval" },
              { label: "Unverified outbound calling", detail: "Blocked before dialling" },
              { label: "Confidence below threshold", detail: "Escalated to a human" },
              { label: "Restricted knowledge cited", detail: "Reply withheld from customer" },
              { label: "Third failed retry", detail: "Agent paused and Owner notified" },
            ].map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-foreground">{row.label}</p>
                  <p className="text-[10.5px] text-muted-2">{row.detail}</p>
                </div>
                <Ban className="mt-0.5 size-3.5 shrink-0 text-danger" />
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Recent security activity" subtitle="Notable events pulled from the audit trail." icon={<ScrollText className="size-4" />} />
        <CardBody className="grid gap-3 md:grid-cols-2">
          {[
            { icon: ShieldAlert, tone: "danger" as const, title: "Outbound call blocked", detail: "Unverified provider — action stopped before dialling.", when: relativeTime(auditLog[7]?.at ?? new Date().toISOString()) },
            { icon: KeyRound, tone: "neutral" as const, title: "API token rotated", detail: "Meta Graph token rotated automatically, previous revoked.", when: relativeTime(auditLog[5]?.at ?? new Date().toISOString()) },
            { icon: TriangleExclamationPoint, tone: "warning" as const, title: "Contact export", detail: "128 CRM rows exported by a Sales Lead — logged with source IP.", when: relativeTime(auditLog[6]?.at ?? new Date().toISOString()) },
            { icon: Clock, tone: "primary" as const, title: "Session from new city", detail: "Chrome on Windows signed in from Chattogram for the first time.", when: sessions[2]?.lastSeen ?? "—" },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.title} className="flex items-start gap-3 rounded-lg border border-border bg-surface-2/30 p-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border",
                    row.tone === "danger" && "border-danger/30 bg-danger-soft text-danger",
                    row.tone === "warning" && "border-warning/30 bg-warning-soft text-warning",
                    row.tone === "primary" && "border-primary/30 bg-primary-soft text-primary",
                    row.tone === "neutral" && "border-border bg-surface text-muted",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium">{row.title}</p>
                  <p className="text-[11px] leading-5 text-muted">{row.detail}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-2">{row.when}</p>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Audit events, sessions and control states are seeded demo fixtures. Toggling a control or revoking a session
        updates this browser only and changes no real authentication system.
      </ProvenanceNote>

      <ConfirmDialog
        open={Boolean(revoke)}
        onClose={() => setRevoke(null)}
        onConfirm={() => {
          push({ title: "Session revoked (demo)", description: "That device would need to sign in again.", variant: "info" });
        }}
        title="Revoke this session?"
        description="The device is signed out immediately and must authenticate again. Nothing else is affected."
        confirmLabel="Revoke session"
        destructive
      />
    </>
  );
}
