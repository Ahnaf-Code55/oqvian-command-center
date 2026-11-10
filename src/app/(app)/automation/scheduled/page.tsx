"use client";

import { useMemo, useState } from "react";
import { Bell, CalendarClock, Clock, Plus, Timer, Trash } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { ConfirmDialog, Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { scheduledTasks, workflowsSeed } from "@/lib/data/ops";
import { useToast } from "@/lib/store";
import { formatDate, relativeTime } from "@/lib/format";

interface ScheduledRow {
  id: string;
  name: string;
  workflow: string;
  nextRun: string;
  cadence: string;
  agent: string;
  status: "scheduled" | "blocked" | "draft";
}

export default function ScheduledTasksPage() {
  const { push } = useToast();
  const [tasks, setTasks] = useState<ScheduledRow[]>(scheduledTasks as ScheduledRow[]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(scheduledTasks.map((task) => [task.id, task.status === "scheduled"])),
  );
  const [filter, setFilter] = useState<"all" | "scheduled" | "blocked" | "draft">("all");
  const [open, setOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ScheduledRow | null>(null);
  const [form, setForm] = useState({ name: "", workflow: workflowsSeed[0].name, cadence: "Daily · 20:00 BST", agent: workflowsSeed[0].steps[0].agent });

  const filtered = useMemo(
    () => tasks.filter((task) => filter === "all" || task.status === filter),
    [tasks, filter],
  );

  const columns: Column<ScheduledRow>[] = [
    {
      id: "name",
      header: "Task",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.workflow}</p>
        </div>
      ),
    },
    { id: "cadence", header: "Cadence", width: "160px", cell: (row) => <span className="text-[11.5px] text-muted">{row.cadence}</span>, accessor: (row) => row.cadence },
    {
      id: "agent",
      header: "Runs as",
      width: "190px",
      cell: (row) => <Badge tone="outline">{row.agent}</Badge>,
      accessor: (row) => row.agent,
    },
    {
      id: "next",
      header: "Next run",
      align: "right",
      width: "140px",
      sortable: true,
      accessor: (row) => row.nextRun,
      cell: (row) => (
        <div className="text-right">
          <p className="text-[11.5px]">{formatDate(row.nextRun, { short: true })}</p>
          <p className="text-[10.5px] text-muted-2">{relativeTime(row.nextRun)}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      width: "110px",
      cell: (row) => (
        <Badge tone={row.status === "scheduled" ? "success" : row.status === "blocked" ? "danger" : "neutral"}>{row.status}</Badge>
      ),
      accessor: (row) => row.status,
    },
    {
      id: "toggle",
      header: "Enabled",
      align: "right",
      width: "90px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={enabled[row.id] ?? false}
            disabled={row.status === "blocked"}
            onCheckedChange={(value) => {
              setEnabled((prev) => ({ ...prev, [row.id]: value }));
              push({ title: value ? "Task enabled" : "Task paused", description: `${row.name} — demo change.`, variant: value ? "success" : "info" });
            }}
          />
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "60px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          <Button size="sm" variant="ghost" className="text-danger" icon={<Trash className="size-3.5" />} onClick={() => setPendingDelete(row)}>
            <span className="sr-only">Delete {row.name}</span>
          </Button>
        </div>
      ),
    },
  ];

  const counts = {
    all: tasks.length,
    scheduled: tasks.filter((task) => task.status === "scheduled").length,
    blocked: tasks.filter((task) => task.status === "blocked").length,
    draft: tasks.filter((task) => task.status === "draft").length,
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CalendarClock className="size-3" /> Automation / scheduled
          </>
        }
        title="Scheduled tasks"
        description="Recurring jobs that keep the workspace current — daily reports, budget checks, re-scoring sweeps and appointment reminders."
        meta={
          <>
            <Badge tone="success">{counts.scheduled} scheduled</Badge>
            {counts.blocked > 0 && <Badge tone="danger">{counts.blocked} blocked</Badge>}
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={() => setOpen(true)}>
            New task
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Total tasks", value: counts.all, icon: <CalendarClock className="size-3.5" /> },
          { label: "Scheduled", value: counts.scheduled, icon: <Clock className="size-3.5" /> },
          { label: "Blocked", value: counts.blocked, icon: <Timer className="size-3.5" /> },
          { label: "Drafts", value: counts.draft, icon: <Bell className="size-3.5" /> },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted">{item.icon}</span>
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">{item.label}</p>
              <p className="text-[18px] font-semibold tabular">{item.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader title="Schedule" subtitle="Ordered by the time each job next runs." icon={<CalendarClock className="size-4" />} />
        <div className="border-b border-border px-4 py-3">
          <Tabs
            value={filter}
            onValueChange={setFilter}
            size="sm"
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "scheduled", label: "Scheduled", count: counts.scheduled },
              { id: "blocked", label: "Blocked", count: counts.blocked },
              { id: "draft", label: "Draft", count: counts.draft },
            ]}
          />
        </div>
        <DataTable
          data={[...filtered].sort((a, b) => a.nextRun.localeCompare(b.nextRun))}
          columns={columns}
          pageSize={10}
          dense
          emptyTitle="No tasks in this state"
          emptyDescription="Switch the filter or create a new scheduled task."
        />
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Timezone and timing" subtitle="All schedules run in Asia/Dhaka (BST, UTC+6)." icon={<Clock className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px] text-muted">
            <p>Reports run after the working day so the numbers are settled.</p>
            <p>Budget checks run every six hours to catch overspend early.</p>
            <p>Appointment reminders fire in the customer&apos;s language two hours before the slot.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Queue health" subtitle="Nothing here runs without a healthy integration." icon={<Timer className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px]">
            {[
              ["Ad budget check", "Blocked · Meta Marketing API token expired", "text-danger"],
              ["Competitor digest", "Draft · activate when ready", "text-muted"],
              ["All other tasks", "Healthy and on schedule", "text-success"],
            ].map(([label, detail, tone]) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <span className="text-muted">{label}</span>
                <span className={`text-right text-[10.5px] ${tone}`}>{detail}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Scheduled tasks are demo fixtures. Enabling, pausing and creating tasks updates this browser only and never
        triggers a real job.
      </ProvenanceNote>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New scheduled task"
        description="Choose a workflow, a cadence and the agent that will own it."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!form.name.trim()}
              onClick={() => {
                const trimmed = form.name.trim();
                if (!trimmed) return;
                const workflow = workflowsSeed.find((item) => item.name === form.workflow) ?? workflowsSeed[0];
                const row: ScheduledRow = {
                  id: `ST-${(tasks.length + 1).toString().padStart(2, "0")}`,
                  name: trimmed,
                  workflow: workflow.name,
                  nextRun: new Date(Date.now() + 86_400_000).toISOString(),
                  cadence: form.cadence,
                  agent: form.agent,
                  status: "scheduled",
                };
                setTasks((prev) => [...prev, row]);
                setEnabled((prev) => ({ ...prev, [row.id]: true }));
                setOpen(false);
                setForm({ name: "", workflow: workflowsSeed[0].name, cadence: "Daily · 20:00 BST", agent: workflowsSeed[0].steps[0].agent });
                push({ title: "Task scheduled", description: `${trimmed} will run ${form.cadence}.`, variant: "success" });
              }}
            >
              Create task
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Task name" required>
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="e.g. Monday pipeline digest" />
          </Field>
          <Field label="Workflow">
            <Select
              value={form.workflow}
              onChange={(event) => {
                const workflow = workflowsSeed.find((item) => item.name === event.target.value) ?? workflowsSeed[0];
                setForm((prev) => ({ ...prev, workflow: workflow.name, agent: workflow.steps[0].agent }));
              }}
            >
              {workflowsSeed.map((workflow) => (
                <option key={workflow.id} value={workflow.name}>
                  {workflow.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Cadence">
            <Select value={form.cadence} onChange={(event) => setForm((prev) => ({ ...prev, cadence: event.target.value }))}>
              <option>Daily · 07:00 BST</option>
              <option>Daily · 20:00 BST</option>
              <option>Daily · 22:00 BST</option>
              <option>Every 6 hours</option>
              <option>Sunday · 09:00 BST</option>
              <option>Monday · 08:00 BST</option>
            </Select>
          </Field>
          <Field label="Runs as" hint="The first agent in the selected workflow.">
            <Input value={form.agent} readOnly />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            setTasks((prev) => prev.filter((task) => task.id !== pendingDelete.id));
            push({ title: "Task removed", description: `${pendingDelete.name} deleted.`, variant: "info" });
          }
        }}
        title="Delete this scheduled task?"
        description="The job stops recurring. Existing run history is kept."
        confirmLabel="Delete task"
        destructive
      />
    </>
  );
}
