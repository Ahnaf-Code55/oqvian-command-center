"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Layers, Search, Sparkles } from "lucide-react";
import { Card, CardHeader, PageHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { SearchInput } from "@/components/ui/form";
import { useAppStore } from "@/lib/store";
import { departments } from "@/lib/data/agents";
import { formatBdt, relativeTime } from "@/lib/format";
import { departmentIcon } from "@/lib/nav";
import { cn } from "@/lib/utils";

export default function DepartmentsPage() {
  const { agents } = useAppStore();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query) return departments;
    const needle = query.toLowerCase();
    return departments.filter(
      (department) =>
        department.name.toLowerCase().includes(needle) ||
        department.description.toLowerCase().includes(needle) ||
        agents.some((agent) => agent.department === department.id && agent.name.toLowerCase().includes(needle)),
    );
  }, [query, agents]);

  return (
    <>
      <PageHeader
        eyebrow={<>AI workforce · 7 departments</>}
        title="Agent departments"
        description="Each department owns a business function end to end. Autonomy is set per function, so marketing can publish after approval while advertising can never move money without you."
        actions={
          <>
            <div className="w-[230px]"><SearchInput value={query} onValueChange={setQuery} placeholder="Search departments or agents…" /></div>
            <Link href="/agents"><Button size="sm" variant="secondary" icon={<Bot className="size-3.5" />}>All agents</Button></Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {departments.map((department) => {
          const Icon = departmentIcon[department.id] ?? Layers;
          const live = agents.filter((agent) => agent.department === department.id && agent.status === "working").length;
          return (
            <a key={department.id} href={`#${department.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-border-strong hover:text-foreground">
              <Icon className="size-3" /> {department.name}
              <span className={cn("size-1.5 rounded-full", live > 0 ? "bg-success" : "bg-muted-2/40")} />
            </a>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <Card><EmptyState icon={<Search className="size-4" />} title="No department matches" description="Try a different term." /></Card>
      )}

      <div className="space-y-4">
        {filtered.map((department) => {
          const Icon = departmentIcon[department.id] ?? Layers;
          const list = agents.filter((agent) => agent.department === department.id);
          const done = list.reduce((sum, agent) => sum + agent.metrics.tasksCompleted, 0);
          const success = list.length ? list.reduce((sum, agent) => sum + agent.metrics.successRate, 0) / list.length : 0;
          const cost = list.reduce((sum, agent) => sum + agent.metrics.costMonthBdt, 0);
          const live = list.filter((agent) => agent.status === "working").length;

          return (
            <section key={department.id} id={department.id} className="scroll-mt-20">
              <Card>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
                      {department.name}
                      <Badge tone="outline" className="bn">{department.nameBn}</Badge>
                    </span>
                  }
                  subtitle={department.description}
                  actions={
                    <span className="flex items-center gap-2">
                      <Badge tone={live > 0 ? "success" : "neutral"} dot>{live} live</Badge>
                      <Link href={`/agents?department=${department.id}`}><Button size="xs" variant="ghost" iconRight={<ArrowRight className="size-3" />}>Filter agents</Button></Link>
                    </span>
                  }
                />
                <div className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
                  {[
                    { label: "Agents", value: `${list.length}` },
                    { label: "Tasks completed", value: done.toLocaleString("en-IN") },
                    { label: "Avg. success", value: `${success.toFixed(1)}%` },
                    { label: "Monthly cost", value: formatBdt(cost) },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-card px-4 py-2.5">
                      <p className="text-[9.5px] uppercase tracking-[0.08em] text-muted-2">{stat.label}</p>
                      <p className="mt-0.5 text-[14px] font-semibold tabular">{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((agent) => (
                    <Link key={agent.slug} href={`/agents/${agent.slug}`} className="group bg-card p-3.5 transition-colors hover:bg-card-hover">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-foreground group-hover:text-primary">{agent.name}</p>
                          <p className="truncate text-[10px] text-muted-2">{agent.role}</p>
                        </div>
                        <StatusPill status={agent.status} />
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-4 text-muted">{agent.currentTask ?? agent.description}</p>
                      <div className="mt-2 flex items-center justify-between text-[9.5px] text-muted-2">
                        <span>{agent.metrics.tasksCompleted} tasks · {agent.metrics.successRate}%</span>
                        <span>{relativeTime(agent.lastActiveAt)}</span>
                      </div>
                      <Progress className="mt-1.5" value={agent.metrics.successRate} height={3} tone={agent.metrics.successRate > 96 ? "success" : "primary"} />
                    </Link>
                  ))}
                </div>

                {list.length === 0 && (
                  <div className="px-4 py-8 text-center text-[11.5px] text-muted">No agents assigned to this department.</div>
                )}

                <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-[10px] text-muted-2">
                  <Sparkles className="size-3" />
                  Default autonomy for this department is set by the owner in{" "}
                  <Link href="/agents/permissions" className="text-primary hover:underline">Agent Permissions</Link>.
                </div>
              </Card>
            </section>
          );
        })}
      </div>
    </>
  );
}
