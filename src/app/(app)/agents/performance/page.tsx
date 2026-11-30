"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, Clock, Gauge, TriangleExclamationPoint, TrendingUp, Zap } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Select } from "@/components/ui/form";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useAppStore } from "@/lib/store";
import { departments, masterOrchestrator } from "@/lib/data/agents";
import { departmentLoad, agentActivityByHour } from "@/lib/data/metrics";
import { formatBdt, relativeTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { useToast } from "@/lib/store";
import { HeatStrip, HorizontalBars, RadialScore } from "@/components/charts/charts";
import { ScoreBar, SourceTag, MiniStat } from "@/components/domain/bits";
import type { Agent } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AgentPerformancePage() {
  const router = useRouter();
  const { agents } = useAppStore();
  const { push } = useToast();
  const [department, setDepartment] = useState("all");
  const [sort, setSort] = useState<"tasks" | "success" | "cost">("tasks");

  const filtered = useMemo(() => {
    const list = department === "all" ? agents : agents.filter((agent) => agent.department === department);
    return [...list].sort((a, b) => {
      if (sort === "success") return b.metrics.successRate - a.metrics.successRate;
      if (sort === "cost") return b.metrics.costMonthBdt - a.metrics.costMonthBdt;
      return b.metrics.tasksCompleted - a.metrics.tasksCompleted;
    });
  }, [agents, department, sort]);

  const totals = useMemo(() => {
    const tasks = agents.reduce((sum, agent) => sum + agent.metrics.tasksCompleted, 0);
    const cost = agents.reduce((sum, agent) => sum + agent.metrics.costMonthBdt, 0);
    const interventions = agents.reduce((sum, agent) => sum + agent.metrics.humanInterventions, 0);
    const success = agents.reduce((sum, agent) => sum + agent.metrics.successRate, 0) / agents.length;
    return { tasks, cost, interventions, success };
  }, [agents]);

  const columns: Column<Agent>[] = [
    {
      id: "name", header: "Agent", accessor: (row) => row.name, sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded bg-surface-2"><Bot className="size-3 text-muted" /></span>
          <div>
            <Link href={`/agents/${row.slug}`} className="text-[11.5px] font-medium hover:text-primary">{row.name}</Link>
            <p className="text-[9.5px] capitalize text-muted-2">{row.department}</p>
          </div>
        </div>
      ),
    },
    { id: "tasks", header: "Tasks", accessor: (row) => row.metrics.tasksCompleted, sortable: true, align: "right", cell: (row) => <span className="tabular">{row.metrics.tasksCompleted.toLocaleString("en-IN")}</span> },
    { id: "success", header: "Success", accessor: (row) => row.metrics.successRate, sortable: true, align: "right", cell: (row) => <ScoreBar score={row.metrics.successRate} /> },
    { id: "latency", header: "Average latency", accessor: (row) => row.metrics.avgLatencySec, sortable: true, align: "right", cell: (row) => `${row.metrics.avgLatencySec}s` },
    { id: "interventions", header: "Human help", accessor: (row) => row.metrics.humanInterventions, sortable: true, align: "right", cell: (row) => row.metrics.humanInterventions },
    { id: "tokens", header: "Tokens", accessor: (row) => row.metrics.tokensMonth, sortable: true, align: "right", cell: (row) => row.metrics.tokensMonth.toLocaleString("en-IN") },
    { id: "cost", header: "Cost / month", accessor: (row) => row.metrics.costMonthBdt, sortable: true, align: "right", cell: (row) => formatBdt(row.metrics.costMonthBdt) },
    { id: "active", header: "Last active", accessor: (row) => row.lastActiveAt, sortable: true, align: "right", cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.lastActiveAt)}</span> },
  ];

  const leaderboard = [...agents].sort((a, b) => b.metrics.tasksCompleted - a.metrics.tasksCompleted).slice(0, 5);
  const costEfficient = [...agents].sort((a, b) => a.metrics.costMonthBdt / Math.max(1, a.metrics.tasksCompleted) - b.metrics.costMonthBdt / Math.max(1, b.metrics.tasksCompleted)).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow={<>Workforce analytics · last 30 days</>}
        title="Agent performance"
        description="Cost, throughput and quality in one register. Success rate falls whenever a task fails verification or a human reverses an action — those are the numbers worth watching."
        actions={
          <>
            <Select value={department} onChange={(event) => setDepartment(event.target.value)} className="h-8 w-[170px] text-[12px]">
              <option value="all">All departments</option>
              {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
            <Button
              size="sm"
              onClick={() => {
                downloadCsv("agent-performance", filtered.map((agent) => ({
                  agent: agent.name,
                  department: agent.department,
                  tasks: agent.metrics.tasksCompleted,
                  success_rate: agent.metrics.successRate,
                  latency_sec: agent.metrics.avgLatencySec,
                  tokens: agent.metrics.tokensMonth,
                  cost_bdt: agent.metrics.costMonthBdt,
                  interventions: agent.metrics.humanInterventions,
                })));
                push({ title: "Performance register exported", variant: "success" });
              }}
            >
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Tasks completed", value: totals.tasks.toLocaleString("en-IN"), hint: "+8.2% vs October", icon: <Zap className="size-3.5" /> },
          { label: "Weighted success", value: `${totals.success.toFixed(1)}%`, hint: "Across all 34 agents", icon: <Gauge className="size-3.5" /> },
          { label: "Human interventions", value: totals.interventions, hint: "Approvals and corrections", icon: <TriangleExclamationPoint className="size-3.5" /> },
          { label: "Total agent cost", value: formatBdt(totals.cost), hint: "Model + tool usage", icon: <TrendingUp className="size-3.5" /> },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] text-muted-2">{stat.label}</p>
              <span className="text-muted-2">{stat.icon}</span>
            </div>
            <p className="mt-1.5 text-[21px] font-medium tabular">{stat.value}</p>
            <p className="text-[10px] text-muted-2">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Throughput by department" subtitle="Tasks and agent-hours this month" actions={<SourceTag source="demo" />} />
          <CardBody>
            <HorizontalBars
              rows={departmentLoad.map((item) => ({ label: item.dept, value: item.tasks, hint: `${item.hours}h` }))}
              fmt={(value) => value.toLocaleString("en-IN")}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Quality gates" subtitle="Where tasks are stopped" />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-4">
              <RadialScore value={Math.round(masterOrchestrator.delegationSuccess)} label="passed" />
              <div className="text-[11px] leading-5 text-muted">
                <p className="font-medium text-foreground">96.8% of delegations pass verification.</p>
                <p className="mt-0.5">1 failed task is retried once, then escalated to a human with the full trace attached.</p>
              </div>
            </div>
            <div className="space-y-2">
              {[
                { label: "Schema validation", value: 99.6 },
                { label: "Brand & claims check", value: 97.2 },
                { label: "PII redaction", value: 100 },
                { label: "Spend guardrail", value: 100 },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-1 flex justify-between text-[10.5px]"><span className="text-muted">{item.label}</span><span className="tabular">{item.value}%</span></div>
                  <Progress value={item.value} height={4} tone={item.value === 100 ? "success" : "primary"} />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Busiest agents" subtitle="By completed tasks" />
          <div className="divide-y divide-border">
            {leaderboard.map((agent, index) => (
              <Link key={agent.slug} href={`/agents/${agent.slug}`} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-surface-2/60">
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-medium", index === 0 ? "bg-warning-soft text-warning" : "bg-surface-2 text-muted-2")}>{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-medium">{agent.name}</span>
                  <span className="block text-[9.5px] capitalize text-muted-2">{agent.department}</span>
                </span>
                <span className="text-[11px] tabular text-muted">{agent.metrics.tasksCompleted}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Best cost per task" subtitle="Taka spent per completed task" />
          <div className="divide-y divide-border">
            {costEfficient.map((agent) => (
              <Link key={agent.slug} href={`/agents/${agent.slug}`} className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-surface-2/60">
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-medium">{agent.name}</span>
                  <span className="block text-[9.5px] text-muted-2">{agent.metrics.tasksCompleted} tasks</span>
                </span>
                <span className="text-[11px] tabular text-success">{formatBdt(agent.metrics.costMonthBdt / Math.max(1, agent.metrics.tasksCompleted), { precise: true })}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Activity by hour" subtitle="Agent tasks · Asia/Dhaka" />
          <CardBody className="space-y-3">
            <HeatStrip
              values={agentActivityByHour.map((hour) => hour.tasks)}
              labels={agentActivityByHour.map((hour) => hour.hour)}
              unit="tasks"
            />
            <div className="flex items-center justify-between text-[10px] text-muted-2">
              <span className="flex items-center gap-1"><Clock className="size-3" /> 06:00</span>
              <span>Peak 11:00–13:00 and 20:00–22:00</span>
              <span>23:00</span>
            </div>
            <div className="border-t border-border pt-2 text-[10.5px] leading-4 text-muted">
              The workforce runs while Dhaka sleeps, but outbound calls and publishing stay inside the
              09:00–21:00 window you configured.
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <div className="flex flex-col gap-2 border-b border-border px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={sort}
              onValueChange={setSort}
              size="sm"
              tabs={[
                { id: "tasks", label: "Most active" },
                { id: "success", label: "Highest quality" },
                { id: "cost", label: "Highest cost" },
              ]}
            />
            <span className="text-[10px] text-muted-2">{filtered.length} agents · click a row to inspect</span>
          </div>
          <DataTable data={filtered} columns={columns} pageSize={10} onRowClick={(row) => router.push(`/agents/${row.slug}`)} />
        </Card>
      </div>
    </>
  );
}
