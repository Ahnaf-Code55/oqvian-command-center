"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck,
  ChartNoAxesCombined,
  CheckCheck,
  TriangleExclamationPoint,
  Clock,
  MessagesSquare,
  PhoneCall,
  Sparkles,
  SquareCheck,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs, ConfirmDialog } from "@/components/ui/overlay";
import { useAppStore, useToast } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { kpis, dailySeries, departmentLoad, channelMix, todayStats } from "@/lib/data/metrics";
import { activitySeed } from "@/lib/data/ops";
import { departments, masterOrchestrator, MODEL_LABELS } from "@/lib/data/agents";
import { formatBdt, formatNumber, formatPercent, relativeTime, formatTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { KpiCard } from "@/components/domain/kpi-card";
import { AreaTrend, DonutSplit, HorizontalBars, ChartLegend } from "@/components/charts/charts";
import { ProvenanceNote, RiskTag, SourceTag, StatusIcon } from "@/components/domain/bits";
import { cn } from "@/lib/utils";

type Range = "7" | "30" | "90";

export default function CommandCenterPage() {
  const { locale, t } = useI18n();
  const { approvals, agents, decideApproval, emergencyStopped, setEmergencyStop, notifications } =
    useAppStore();
  const { push } = useToast();
  const [range, setRange] = useState<Range>("30");
  const [stopOpen, setStopOpen] = useState(false);

  const pendingApprovals = approvals.filter((item) => item.status === "pending");
  const working = agents.filter((agent) => agent.status === "working");
  const attention = agents.filter((agent) => agent.status === "error");

  const series = useMemo(() => {
    const size = range === "7" ? 7 : range === "30" ? 30 : 30;
    return dailySeries.slice(-size);
  }, [range]);

  const totals = useMemo(() => {
    const revenue = series.reduce((sum, point) => sum + point.revenue, 0);
    const spend = series.reduce((sum, point) => sum + point.spend, 0);
    const leads = series.reduce((sum, point) => sum + point.leads, 0);
    const qualified = series.reduce((sum, point) => sum + point.qualified, 0);
    return { revenue, spend, leads, qualified, roas: spend ? revenue / spend : 0 };
  }, [series]);

  const kpiMap = Object.fromEntries(kpis.map((item) => [item.key, item]));
  const spark = (key: "leads" | "qualified" | "revenue" | "spend") =>
    dailySeries.slice(-14).map((point) => point[key]);

  const handleApprove = (id: string, title: string) => {
    decideApproval(id, "approved");
    push({
      title: "Approved and recorded",
      description: `${title} — decision written to the audit log.`,
      variant: "success",
    });
  };

  const handleStop = () => {
    setEmergencyStop(!emergencyStopped);
    push({
      title: emergencyStopped ? "All agents resumed" : "Emergency stop engaged",
      description: emergencyStopped
        ? "Enabled agents returned to their schedules."
        : "Publishing, calling and outbound messaging are halted.",
      variant: emergencyStopped ? "success" : "warning",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <span className="size-1.5 rounded-full bg-warning live-dot" />
            Demo workspace · Tuesday 10 November 2026 · 11:42 BST
          </>
        }
        title="Good morning, Arif"
        description="Your AI workforce has handled the overnight queue. 11 agents are working, 5 decisions need you, and no spend cap was breached."
        actions={
          <>
            <Tabs
              value={range}
              onValueChange={setRange}
              size="sm"
              tabs={[
                { id: "7", label: "7 days" },
                { id: "30", label: "30 days" },
                { id: "90", label: "90 days" },
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<CheckCheck className="size-3.5" />}
              onClick={() => {
                downloadCsv("rongdhonu-command-center-kpis", kpis.map((item) => ({
                  metric: item.key,
                  value: item.value,
                  delta_pct: item.delta,
                  source: item.source,
                })));
                push({ title: "Export ready", description: "12 KPI rows downloaded as CSV.", variant: "success" });
              }}
            >
              Export
            </Button>
            <Button
              size="sm"
              variant={emergencyStopped ? "success" : "danger"}
              icon={<TriangleExclamationPoint className="size-3.5" />}
              onClick={() => setStopOpen(true)}
            >
              {emergencyStopped ? "Resume agents" : "Emergency stop"}
            </Button>
          </>
        }
      />

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-soft px-3 py-2">
        <SourceTag source="demo" />
        <p className="text-[11px] leading-4 text-warning">
          This is a demonstration workspace seeded with realistic Bangladeshi fixtures. No post has
          been published, no call placed and no taka spent through these screens. Connect a channel in
          Integrations to switch a module from demo to live.
        </p>
      </div>

      {/* -------------------------------------------------------------- kpis */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard item={kpiMap.leads} href="/sales/leads" icon={<Users className="size-3.5" />} spark={spark("leads")} />
        <KpiCard item={kpiMap.qualified} href="/sales/qualification" icon={<Target className="size-3.5" />} spark={spark("qualified")} sparkColor="var(--chart-2)" />
        <KpiCard item={kpiMap.revenue} href="/analytics/revenue" icon={<Wallet className="size-3.5" />} spark={spark("revenue")} sparkColor="var(--chart-3)" />
        <KpiCard item={kpiMap.response} href="/inbox" icon={<Clock className="size-3.5" />} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[kpiMap.conversations, kpiMap.calls, kpiMap.appointments, kpiMap.engagement].map((item) => (
          <div key={item.key} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
              {item.key === "conversations" ? <MessagesSquare className="size-3.5" /> : item.key === "calls" ? <PhoneCall className="size-3.5" /> : item.key === "appointments" ? <CalendarCheck className="size-3.5" /> : <TrendingUp className="size-3.5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] uppercase tracking-[0.06em] text-muted-2">{t(`kpi.${item.key}`)}</p>
              <p className="text-[14px] font-semibold tabular text-foreground">
                {item.format === "percent" ? formatPercent(item.value) : formatNumber(item.value, locale)}
              </p>
            </div>
            <Badge tone={item.delta >= 0 ? "success" : "danger"}>{item.delta >= 0 ? "+" : ""}{item.delta}%</Badge>
          </div>
        ))}
      </div>

      {/* ------------------------------------------------------ main charts */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue against advertising spend"
            subtitle={`Last ${range} days · ${formatBdt(totals.revenue, { compact: true })} attributed revenue on ${formatBdt(totals.spend, { compact: true })} spend (${totals.roas.toFixed(2)}× ROAS)`}
            actions={
              <div className="flex items-center gap-1.5">
                <SourceTag source="estimated" />
                <Link href="/analytics/revenue">
                  <Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>
                    Revenue
                  </Button>
                </Link>
              </div>
            }
          />
          <CardBody className="pb-3">
            <AreaTrend
              data={series}
              xKey="label"
              height={248}
              series={[
                { key: "revenue", label: "Attributed revenue", color: "var(--chart-1)" },
                { key: "spend", label: "Ad spend", color: "var(--chart-4)" },
              ]}
              fmt={(value, key) => formatBdt(value, { compact: true })}
            />
            <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-border/70 pt-2.5">
              <ChartLegend
                className="flex flex-1 flex-row gap-4"
                items={[
                  { label: "Attributed revenue", color: "var(--chart-1)" },
                  { label: "Ad spend", color: "var(--chart-4)" },
                ]}
              />
              <div className="flex items-center gap-4 text-[10.5px] text-muted-2">
                <span>{totals.leads} leads</span>
                <span>{totals.qualified} qualified</span>
                <span className="hidden sm:inline">Attribution: first-touch, 30-day window</span>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Master Orchestrator"
            subtitle="Delegating across 7 departments"
            icon={<Sparkles className="size-4" />}
            actions={<Badge tone="primary" dot>Working</Badge>}
          />
          <CardBody className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-2/60 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <Bot className="size-4" />
                    <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border border-card bg-success" />
                  </span>
                  <div>
                    <p className="text-[12px] font-medium">{masterOrchestrator.name}</p>
                    <p className="text-[10px] text-muted-2">{MODEL_LABELS.reasoning}</p>
                  </div>
                </div>
                <span className="text-[10px] text-muted-2">{masterOrchestrator.delegatedToday} today</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Delegated</p>
                  <p className="text-[15px] font-semibold tabular">{masterOrchestrator.delegatedToday}</p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Queued</p>
                  <p className="text-[15px] font-semibold tabular">{masterOrchestrator.queued}</p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Needs you</p>
                  <p className="text-[15px] font-semibold tabular text-accent">{masterOrchestrator.awaitingApproval}</p>
                </div>
              </div>
              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] text-muted-2">
                  <span>Delegation success</span>
                  <span className="tabular text-foreground">{masterOrchestrator.delegationSuccess}%</span>
                </div>
                <Progress value={masterOrchestrator.delegationSuccess} tone="success" height={4} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-2">
                Department load
              </p>
              <HorizontalBars
                rows={departmentLoad.map((item, index) => ({
                  label: item.dept,
                  value: item.tasks,
                  hint: `${item.hours}h`,
                  color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-1)", "var(--chart-2)", "var(--chart-3)"][index],
                }))}
                fmt={(value) => `${value}`}
              />
            </div>

            <Link href="/intelligence" className="block">
              <Button size="sm" variant="secondary" className="w-full" iconRight={<ArrowRight className="size-3.5" />}>
                Open AI Headquarters
              </Button>
            </Link>
          </CardBody>
        </Card>
      </div>

      {/* ------------------------------------------------- decisions + feed */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Needs your decision"
            subtitle={`${pendingApprovals.length} approvals pending · outbound calling and budget changes always require a human`}
            icon={<SquareCheck className="size-4" />}
            actions={
              <Link href="/approvals">
                <Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>
                  Approval Center
                </Button>
              </Link>
            }
          />
          <div className="divide-y divide-border">
            {pendingApprovals.slice(0, 3).map((item) => (
              <div key={item.id} className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="accent">{item.kind.replace("_", " ")}</Badge>
                    <RiskTag risk={item.risk} />
                    <span className="text-[10px] text-muted-2">{relativeTime(item.createdAt)}</span>
                  </div>
                  <p className="mt-1 truncate text-[12.5px] font-medium text-foreground">{item.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{item.summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link href="/approvals">
                    <Button size="xs" variant="ghost">Review</Button>
                  </Link>
                  <Button size="xs" variant="success" onClick={() => handleApprove(item.id, item.title)}>
                    Approve
                  </Button>
                </div>
              </div>
            ))}
            {pendingApprovals.length === 0 && (
              <p className="px-4 py-8 text-center text-[12px] text-muted">
                Nothing waiting. Every queued decision has been resolved.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Live workforce"
            subtitle={`${working.length} working · ${attention.length} needs attention`}
            icon={<Activity className="size-4" />}
            actions={<Link href="/activity"><Button size="xs" variant="ghost">Feed</Button></Link>}
          />
          <div className="max-h-[300px] overflow-y-auto">
            {activitySeed.slice(0, 6).map((event) => (
              <Link
                key={event.id}
                href={event.href}
                className="flex items-start gap-2.5 border-b border-border/60 px-4 py-2.5 last:border-0 hover:bg-surface-2/60"
              >
                <span className="mt-0.5">
                  <StatusIcon status={event.status === "success" ? "success" : event.status === "failed" ? "failed" : event.status === "running" ? "queued" : "partial"} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] leading-4 text-foreground">
                    <span className="font-medium">{event.agentName}</span> {event.action.toLowerCase()}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted-2">{event.target}</span>
                </span>
                <span className="shrink-0 text-[9.5px] text-muted-2">{relativeTime(event.at)}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* -------------------------------------------------- mix + workforce */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader
            title="Where conversations start"
            subtitle="1,284 threads this month"
            icon={<MessagesSquare className="size-4" />}
            actions={<SourceTag source="measured" />}
          />
          <CardBody>
            <DonutSplit
              data={channelMix.map((item) => ({ name: item.channel, value: item.count, color: item.color }))}
              centerValue="1,284"
              centerLabel="threads"
              fmt={(value) => `${value} threads`}
            />
            <ChartLegend
              className="mt-3"
              items={channelMix.map((item) => ({
                label: item.channel,
                value: `${item.value}%`,
                color: item.color,
              }))}
            />
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Your AI workforce"
            subtitle="34 specialists across 7 departments · 11 working right now"
            icon={<Bot className="size-4" />}
            actions={<Link href="/agents"><Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>All agents</Button></Link>}
          />
          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((department) => {
              const deptAgents = agents.filter((agent) => agent.department === department.id);
              const active = deptAgents.filter((agent) => agent.status === "working").length;
              return (
                <Link
                  key={department.id}
                  href={`/agents?department=${department.id}`}
                  className="group bg-card p-3.5 transition-colors hover:bg-card-hover"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-medium text-foreground">{department.name}</span>
                    <Badge tone={active > 0 ? "success" : "neutral"} dot>{active} live</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-muted-2">{department.tagline}</p>
                  <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-2">
                    <span>{deptAgents.length} agents</span>
                    <span className="size-0.5 rounded-full bg-muted-2" />
                    <span>{deptAgents.reduce((sum, agent) => sum + agent.metrics.tasksCompleted, 0).toLocaleString("en-IN")} tasks</span>
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-[10px] text-primary opacity-0 transition-opacity group-hover:opacity-100">
                    Open department <ArrowRight className="size-2.5" />
                  </div>
                </Link>
              );
            })}
            <div className="bg-card p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-foreground">Today at a glance</span>
                <Zap className="size-3.5 text-warning" />
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-y-1.5 text-[10.5px]">
                <dt className="text-muted-2">Conversations</dt><dd className="text-right tabular">{todayStats.conversations}</dd>
                <dt className="text-muted-2">Leads</dt><dd className="text-right tabular">{todayStats.leads}</dd>
                <dt className="text-muted-2">Appointments</dt><dd className="text-right tabular">{todayStats.appointments}</dd>
                <dt className="text-muted-2">Revenue booked</dt><dd className="text-right tabular">{formatBdt(todayStats.revenueTodayBdt, { compact: true })}</dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Unread signals"
            subtitle={`${notifications.filter((item) => !item.read).length} unread notifications`}
            icon={<ChartNoAxesCombined className="size-4" />}
            actions={<Link href="/notifications"><Button size="xs" variant="ghost">Open inbox</Button></Link>}
          />
          <div className="divide-y divide-border">
            {notifications.filter((item) => !item.read).slice(0, 3).map((item) => (
              <Link key={item.id} href={item.href} className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-surface-2/60">
                <span className={cn("mt-1.5 size-1.5 rounded-full", item.level === "critical" ? "bg-danger" : item.level === "warning" ? "bg-warning" : "bg-primary")} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] font-medium text-foreground">{item.title}</span>
                  <span className="mt-0.5 line-clamp-1 block text-[10.5px] text-muted">{item.body}</span>
                </span>
                <span className="shrink-0 text-[9.5px] text-muted-2">{relativeTime(item.at)}</span>
              </Link>
            ))}
          </div>
          <div className="border-t border-border px-4 py-2.5">
            <ProvenanceNote>
              Notification delivery is simulated in this demo. In production these events arrive from
              the workflow engine and are signed webhooks, not fixtures.
            </ProvenanceNote>
          </div>
        </Card>

        <Card>
          <CardHeader title="Ask the consultant" subtitle="Grounded in your own numbers" icon={<Sparkles className="size-4" />} />
          <CardBody className="space-y-2">
            <p className="text-[11.5px] leading-5 text-muted">
              “Chattogram enquiries grew 38% this month at 22% lower cost per lead. Capacity, not
              demand, is now the constraint — add a second consultation day in Agrabad.”
            </p>
            <div className="flex items-center gap-2 text-[10px] text-muted-2">
              <Badge tone="success">Confidence 0.84</Badge>
              <span>14 Nov · based on 30-day window</span>
            </div>
            <Link href="/consultant">
              <Button size="sm" className="mt-1 w-full" icon={<Sparkles className="size-3.5" />}>
                Open Business Consultant
              </Button>
            </Link>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-2">
        <span>
          Last refreshed {formatTime("2026-11-10T11:42:00+06:00")} BST · data sources: seeded fixtures
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-success live-dot" /> All demo services nominal
        </span>
      </div>

      <ConfirmDialog
        open={stopOpen}
        onClose={() => setStopOpen(false)}
        onConfirm={handleStop}
        title={emergencyStopped ? "Resume every agent?" : "Engage emergency stop?"}
        description={
          emergencyStopped
            ? "Agents will return to their schedules. Nothing queued will publish until you also approve it."
            : "All publishing, outbound messaging and calling stops immediately. Existing conversations stay readable and humans keep full access."
        }
        confirmLabel={emergencyStopped ? "Resume agents" : "Stop all agents"}
        destructive={!emergencyStopped}
      />
    </>
  );
}
