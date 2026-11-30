"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Building,
  CircleCheck,
  Database,
  Globe,
  LifeBuoy,
  Search,
  Server,
  ShieldAlert,
  Ticket,
  TriangleExclamationPoint,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { OqvianWordmark } from "@/components/brand/logo";
import { oqvianAdmin } from "@/lib/data/ops";
import { useToast } from "@/lib/store";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Tenant {
  id: string;
  name: string;
  plan: string;
  status: string;
  agents: number;
  spendBdt: number;
  health: number;
  region: string;
  created: string;
}

interface TicketRow {
  id: string;
  tenant: string;
  subject: string;
  priority: string;
  status: string;
  opened: string;
}

const tenantStatusTone: Record<string, "success" | "primary" | "warning" | "danger" | "neutral"> = {
  active: "success",
  trial: "primary",
  suspended: "danger",
};

const ticketStatusTone: Record<string, "success" | "primary" | "warning" | "neutral"> = {
  open: "warning",
  in_progress: "primary",
  resolved: "success",
};

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function AdminPortalPage() {
  if (!DEMO_MODE) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-6">
        <Card className="w-full max-w-md p-6 text-center">
          <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-surface-2 text-warning">
            <ShieldAlert className="size-5" />
          </div>
          <h1 className="text-[18px] font-medium text-foreground">Restricted operator area</h1>
          <p className="mt-2 text-[12.5px] leading-5 text-muted">
            Sign in with a verified operator session to access platform controls.
          </p>
          <div className="mt-5">
            <Link href="/login">
              <Button size="sm" variant="primary">
                Return to sign in
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }
  return <DemoAdminPortal />;
}

function DemoAdminPortal() {
  const { push } = useToast();
  const [tab, setTab] = useState<"tenants" | "infrastructure" | "tickets">("tenants");
  const [query, setQuery] = useState("");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [pendingSuspend, setPendingSuspend] = useState<Tenant | null>(null);

  const tenants: Tenant[] = useMemo(
    () => oqvianAdmin.tenants.map((tenant) => ({ ...tenant, status: overrides[tenant.id] ?? tenant.status })),
    [overrides],
  );

  const filteredTenants = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (tenant) => tenant.name.toLowerCase().includes(q) || tenant.plan.toLowerCase().includes(q) || tenant.region.toLowerCase().includes(q),
    );
  }, [tenants, query]);

  const mrr = tenants.filter((tenant) => tenant.status === "active").reduce((sum, tenant) => sum + tenant.spendBdt, 0);
  const totalAgents = tenants.reduce((sum, tenant) => sum + tenant.agents, 0);
  const openTickets = oqvianAdmin.tickets.filter((ticket) => ticket.status !== "resolved").length;
  const degraded = oqvianAdmin.infrastructure.filter((service) => service.status !== "operational").length;

  const tenantColumns: Column<Tenant>[] = [
    {
      id: "name",
      header: "Tenant",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-2">
            <Building className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium">{row.name}</p>
            <p className="truncate font-mono text-[10.5px] text-muted-2">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      id: "plan",
      header: "Plan",
      width: "95px",
      sortable: true,
      accessor: (row) => row.plan,
      cell: (row) => <Badge tone="outline">{row.plan}</Badge>,
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      accessor: (row) => row.status,
      cell: (row) => (
        <Badge tone={tenantStatusTone[row.status] ?? "neutral"} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      id: "agents",
      header: "Agents",
      align: "right",
      width: "80px",
      sortable: true,
      accessor: (row) => row.agents,
      cell: (row) => <span className="tabular text-[11.5px]">{row.agents}</span>,
    },
    {
      id: "health",
      header: "Health",
      width: "130px",
      sortable: true,
      accessor: (row) => row.health,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Progress value={row.health} height={5} tone={row.health >= 90 ? "success" : row.health >= 70 ? "warning" : "danger"} className="w-14" />
          <span className="tabular text-[10.5px] text-muted-2">{row.health}</span>
        </div>
      ),
    },
    {
      id: "spend",
      header: "MRR",
      align: "right",
      width: "100px",
      sortable: true,
      accessor: (row) => row.spendBdt,
      cell: (row) => <span className="tabular text-[11.5px]">{row.spendBdt ? formatBdt(row.spendBdt) : "—"}</span>,
    },
    {
      id: "created",
      header: "Created",
      align: "right",
      width: "110px",
      sortable: true,
      accessor: (row) => row.created,
      cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.created, { short: true })}</span>,
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "110px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          {row.status === "suspended" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setOverrides((prev) => ({ ...prev, [row.id]: "active" }));
                push({ title: "Tenant reactivated", description: `${row.name} restored to active.`, variant: "success" });
              }}
            >
              Reactivate
            </Button>
          ) : (
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setPendingSuspend(row)}>
              Suspend
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-4">
            <OqvianWordmark />
            <span className="hidden h-6 w-px bg-border sm:block" />
            <span className="hidden items-center gap-2 text-[12px] font-medium text-muted sm:flex">
              <ShieldAlert className="size-4 text-warning" /> Operator portal
              <Badge tone="warning">Internal</Badge>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <SourceTag source="demo" />
            <Link href="/command-center">
              <Button size="sm" variant="secondary" icon={<ArrowLeft className="size-3.5" />}>
                Tenant workspace
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] px-5 py-7">
        <div className="mb-6">
          <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-muted-2">
            <ShieldAlert className="size-3" /> OQVIAN · operations
          </p>
          <h1 className="mt-1.5 text-[22px] font-medium tracking-[-0.02em] text-foreground">Platform control</h1>
          <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-muted">
            Cross-tenant view for the OQVIAN team only. Tenant data is isolated; this portal sees billing, health and
            infrastructure — never the contents of a customer's conversations or knowledge base.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-3.5">
            <MiniStat label="Active tenants" value={String(tenants.filter((tenant) => tenant.status === "active").length)} hint={`${tenants.length} total`} tone="success" />
          </Card>
          <Card className="p-3.5">
            <MiniStat label="Recurring revenue" value={formatBdt(mrr)} hint="Monthly, active tenants" tone="primary" />
          </Card>
          <Card className="p-3.5">
            <MiniStat label="Agents running" value={String(totalAgents)} hint="Across all tenants" tone="primary" />
          </Card>
          <Card className="p-3.5">
            <MiniStat
              label="Attention needed"
              value={String(degraded + openTickets)}
              hint={`${degraded} service(s), ${openTickets} ticket(s)`}
              tone={degraded + openTickets > 0 ? "warning" : "success"}
            />
          </Card>
        </div>

        <Card className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <Tabs
              value={tab}
              onValueChange={setTab}
              size="sm"
              tabs={[
                { id: "tenants", label: "Tenants", count: tenants.length },
                { id: "infrastructure", label: "Infrastructure", count: oqvianAdmin.infrastructure.length },
                { id: "tickets", label: "Support", count: openTickets },
              ]}
            />
            {tab === "tenants" && (
              <div className="flex items-center gap-2">
                <SearchInput value={query} onValueChange={setQuery} placeholder="Search tenant, plan, region..." className="w-60" />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Database className="size-3.5" />}
                  onClick={() =>
                    downloadCsv(
                      "oqvian-tenants",
                      filteredTenants.map((tenant) => ({
                        id: tenant.id,
                        name: tenant.name,
                        plan: tenant.plan,
                        status: tenant.status,
                        agents: tenant.agents,
                        mrr_bdt: tenant.spendBdt,
                        health: tenant.health,
                        region: tenant.region,
                        created: tenant.created,
                      })),
                    )
                  }
                >
                  Export
                </Button>
              </div>
            )}
          </div>

          {tab === "tenants" && (
            <DataTable
              data={filteredTenants}
              columns={tenantColumns}
              pageSize={10}
              dense
              emptyTitle="No tenants match that search"
              emptyDescription="Clear the search box to see every tenant."
            />
          )}

          {tab === "infrastructure" && (
            <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {oqvianAdmin.infrastructure.map((service) => (
                <div key={service.name} className="rounded-xl border border-border bg-surface-2/30 p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium">
                      <Server className="size-3.5 text-muted-2" /> {service.name}
                    </span>
                    {service.status === "operational" ? (
                      <CircleCheck className="size-4 text-success" />
                    ) : (
                      <TriangleExclamationPoint className="size-4 text-warning" />
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11.5px]">
                    <span className="text-muted">Latency</span>
                    <span className="tabular">{service.latency}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11.5px]">
                    <span className="text-muted">30-day uptime</span>
                    <span className="tabular">{service.uptime}</span>
                  </div>
                  <div className="mt-3">
                    <Badge tone={service.status === "operational" ? "success" : "warning"} dot>
                      {service.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardBody>
          )}

          {tab === "tickets" && (
            <CardBody className="space-y-3">
              {oqvianAdmin.tickets.length === 0 ? (
                <EmptyState icon={<LifeBuoy className="size-5" />} title="No open tickets" description="Every tenant request has been handled." />
              ) : (
                (oqvianAdmin.tickets as TicketRow[]).map((ticket) => (
                  <div key={ticket.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-2">
                        <Ticket className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium">{ticket.subject}</p>
                        <p className="truncate text-[10.5px] text-muted-2">
                          {ticket.id} · {ticket.tenant} · opened {relativeTime(ticket.opened)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={ticket.priority === "high" ? "danger" : ticket.priority === "medium" ? "warning" : "outline"}>
                        {ticket.priority}
                      </Badge>
                      <Badge tone={ticketStatusTone[ticket.status] ?? "neutral"} dot>
                        {ticket.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          )}
        </Card>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader title="Revenue split" subtitle="By plan tier, active tenants." icon={<Activity className="size-4" />} />
            <CardBody className="space-y-3">
              {["Scale", "Growth", "Starter"].map((plan) => {
                const value = tenants.filter((tenant) => tenant.plan === plan && tenant.status === "active").reduce((sum, tenant) => sum + tenant.spendBdt, 0);
                const pct = mrr ? (value / mrr) * 100 : 0;
                return (
                  <div key={plan}>
                    <div className="mb-1 flex items-center justify-between text-[11.5px]">
                      <span className="text-muted">{plan}</span>
                      <span className="tabular">{formatBdt(value)}</span>
                    </div>
                    <Progress value={pct} height={5} tone="primary" />
                  </div>
                );
              })}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Tenant health" subtitle="Tenants below the healthy threshold." icon={<Globe className="size-4" />} />
            <CardBody className="space-y-2.5 text-[11.5px]">
              {tenants
                .filter((tenant) => tenant.health < 95)
                .map((tenant) => (
                  <div key={tenant.id} className="flex items-center justify-between">
                    <span className="truncate text-muted">{tenant.name}</span>
                    <Badge tone={tenant.health >= 90 ? "success" : tenant.health >= 70 ? "warning" : "danger"}>{tenant.health}</Badge>
                  </div>
                ))}
              {tenants.filter((tenant) => tenant.health < 95).length === 0 && (
                <p className="text-muted-2">Every tenant is above the healthy threshold.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Operator actions" subtitle="Supervised changes only." icon={<ShieldAlert className="size-4" />} />
            <CardBody className="space-y-3">
              {[
                { label: "Broadcast maintenance notice", icon: Users },
                { label: "Rotate platform API keys", icon: Database },
                { label: "Reindex all vector stores", icon: Server },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => push({ title: "Operator action", description: `${action.label} requires a change window and two approvals in production.`, variant: "info" })}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-left text-[12px] transition-colors hover:border-border-strong hover:bg-surface-2"
                  >
                    <Icon className="size-3.5 text-muted-2" />
                    {action.label}
                  </button>
                );
              })}
              <p className="text-[10.5px] leading-4 text-muted-2">
                Destructive platform actions remain disabled in this demo and require dual approval with an operator
                on-call.
              </p>
            </CardBody>
          </Card>
        </div>

        <ProvenanceNote className="mt-4">
          Tenant, infrastructure and ticket records are seeded demo fixtures for illustration. No live customer data is
          shown, and no operator action here affects any real system.
        </ProvenanceNote>
      </div>

      <ConfirmDialog
        open={Boolean(pendingSuspend)}
        onClose={() => setPendingSuspend(null)}
        onConfirm={() => {
          if (pendingSuspend) {
            setOverrides((prev) => ({ ...prev, [pendingSuspend.id]: "suspended" }));
            push({ title: "Tenant suspended", description: `${pendingSuspend.name} paused in this browser.`, variant: "warning" });
          }
        }}
        title={pendingSuspend ? `Suspend ${pendingSuspend.name}?` : "Suspend tenant?"}
        description="Their agents stop immediately and the workspace shows a suspension notice. Data is retained, not deleted."
        confirmLabel="Suspend tenant"
        destructive
      />
    </div>
  );
}
