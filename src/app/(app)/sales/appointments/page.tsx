"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  MapPin,
  Phone,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input, Select } from "@/components/ui/form";
import { LeadDetailSheet } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { daysFromNow, formatDate, formatTime } from "@/lib/format";
import type { Lead } from "@/lib/types";

type AppointmentStatus = "confirmed" | "pending" | "completed" | "no_show" | "rescheduled";
type AppointmentType = "Studio consultation" | "Site visit" | "Video call" | "Material review";

interface Appointment {
  id: string;
  leadId: string;
  leadName: string;
  type: AppointmentType;
  at: string;
  durationMin: number;
  location: string;
  owner: string;
  status: AppointmentStatus;
  valueBdt: number;
}

const at = (days: number, hour: number, minute: number) => {
  const iso = daysFromNow(days, hour);
  const date = new Date(iso);
  date.setMinutes(minute);
  return date.toISOString();
};

const seedAppointments: Appointment[] = [
  { id: "AP-4101", leadId: "LD-2600", leadName: "Farhana Kabir", type: "Studio consultation", at: at(0, 16, 30), durationMin: 45, location: "Gulshan studio", owner: "Arif Rahman Chowdhury", status: "confirmed", valueBdt: 2_800_000 },
  { id: "AP-4102", leadId: "LD-2601", leadName: "Tanvir Hasan", type: "Material review", at: at(0, 18, 0), durationMin: 30, location: "Gulshan studio", owner: "Nabila Karim", status: "pending", valueBdt: 1_250_000 },
  { id: "AP-4103", leadId: "LD-2603", leadName: "Rafiqul Islam", type: "Site visit", at: at(1, 11, 0), durationMin: 60, location: "Uttara Sector 7", owner: "Tanvir Ahmed", status: "confirmed", valueBdt: 3_400_000 },
  { id: "AP-4104", leadId: "LD-2609", leadName: "Mahmudul Karim", type: "Video call", at: at(1, 15, 0), durationMin: 30, location: "Google Meet", owner: "Farzana Hossain", status: "confirmed", valueBdt: 1_950_000 },
  { id: "AP-4105", leadId: "LD-2610", leadName: "Farzana Hossain", type: "Studio consultation", at: at(2, 12, 0), durationMin: 45, location: "Gulshan studio", owner: "Arif Rahman Chowdhury", status: "confirmed", valueBdt: 3_800_000 },
  { id: "AP-4106", leadId: "LD-2611", leadName: "Rezaul Karim", type: "Studio consultation", at: at(-1, 17, 0), durationMin: 45, location: "Gulshan studio", owner: "Nabila Karim", status: "no_show", valueBdt: 180_000 },
  { id: "AP-4107", leadId: "LD-2605", leadName: "Imran Chowdhury", type: "Site visit", at: at(-2, 11, 0), durationMin: 60, location: "Banani", owner: "Tanvir Ahmed", status: "completed", valueBdt: 4_600_000 },
  { id: "AP-4108", leadId: "LD-2614", leadName: "Afsana Mimi", type: "Material review", at: at(-3, 16, 0), durationMin: 30, location: "Gulshan studio", owner: "Nabila Karim", status: "completed", valueBdt: 740_000 },
];

const statusMeta: Record<AppointmentStatus, { tone: "success" | "warning" | "neutral" | "danger" | "primary"; label: string }> = {
  confirmed: { tone: "success", label: "Confirmed" },
  pending: { tone: "warning", label: "Needs confirmation" },
  completed: { tone: "neutral", label: "Completed" },
  no_show: { tone: "danger", label: "No-show" },
  rescheduled: { tone: "primary", label: "Rescheduled" },
};

export default function AppointmentsPage() {
  const { leads } = useAppStore();
  const { push } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>(seedAppointments);
  const [bucket, setBucket] = useState<"upcoming" | "today" | "past" | "no_show">("upcoming");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [reschedule, setReschedule] = useState<Appointment | null>(null);
  const [newTime, setNewTime] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newFor, setNewFor] = useState({
    leadId: leads[1]?.id ?? "",
    type: "Studio consultation" as AppointmentType,
    date: "",
    time: "11:00",
    location: "Gulshan studio",
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = todayStart.getTime() + 86_400_000;

  const buckets = useMemo(() => {
    const now = Date.now();
    return {
      upcoming: appointments.filter((item) => new Date(item.at).getTime() >= todayEnd && item.status !== "no_show"),
      today: appointments.filter((item) => {
        const time = new Date(item.at).getTime();
        return time >= todayStart.getTime() && time < todayEnd;
      }),
      past: appointments.filter((item) => new Date(item.at).getTime() < todayStart.getTime() && item.status !== "no_show"),
      no_show: appointments.filter((item) => item.status === "no_show"),
      imminent: appointments
        .filter((item) => new Date(item.at).getTime() >= now && item.status !== "no_show")
        .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()),
    };
  }, [appointments, todayEnd, todayStart]);

  const rows = bucket === "no_show" ? buckets.no_show : buckets[bucket];

  const patch = (id: string, changes: Partial<Appointment>) =>
    setAppointments((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  const confirm = (item: Appointment) => {
    patch(item.id, { status: "confirmed" });
    push({ title: "Appointment confirmed", description: `${item.leadName} · ${formatDate(item.at, { time: true, short: true })}. A WhatsApp confirmation is queued in production.`, variant: "success" });
  };

  const noShow = (item: Appointment) => {
    patch(item.id, { status: "no_show" });
    push({ title: "Marked no-show", description: `${item.leadName} did not attend. The follow-up agent will offer two new slots.`, variant: "warning" });
  };

  const saveReschedule = () => {
    if (!reschedule || !newTime) return;
    patch(reschedule.id, { at: new Date(newTime).toISOString(), status: "rescheduled" });
    push({ title: "Appointment moved", description: `${reschedule.leadName} rescheduled. Both people get a new invite in production.`, variant: "success" });
    setReschedule(null);
    setNewTime("");
  };

  const createAppointment = () => {
    const lead = leads.find((item) => item.id === newFor.leadId);
    if (!lead || !newFor.date) {
      push({ title: "Pick a lead and a date", description: "An appointment needs an existing lead and a date.", variant: "warning" });
      return;
    }
    const when = new Date(`${newFor.date}T${newFor.time}:00`).toISOString();
    const item: Appointment = {
      id: `AP-${4200 + Math.floor(Math.random() * 299)}`,
      leadId: lead.id,
      leadName: lead.name,
      type: newFor.type,
      at: when,
      durationMin: newFor.type === "Site visit" ? 60 : 45,
      location: newFor.location,
      owner: "Arif Rahman Chowdhury",
      status: "confirmed",
      valueBdt: lead.valueBdt,
    };
    setAppointments((prev) => [item, ...prev]);
    setNewOpen(false);
    setNewFor((prev) => ({ ...prev, date: "" }));
    push({ title: "Appointment booked", description: `${lead.name} · ${formatDate(when, { time: true })} at ${newFor.location}.`, variant: "success" });
  };

  const columns: Column<Appointment>[] = [
    {
      id: "when",
      header: "When",
      width: "150px",
      cell: (row) => (
        <div>
          <p className="text-[11.5px] font-medium">{formatDate(row.at, { short: true })}</p>
          <p className="text-[10.5px] text-muted-2">{formatTime(row.at)} · {row.durationMin} min</p>
        </div>
      ),
      accessor: (row) => row.at,
    },
    {
      id: "lead",
      header: "Customer",
      cell: (row) => (
        <button
          className="flex items-center gap-2 text-left"
          onClick={(event) => {
            event.stopPropagation();
            setActiveLead(leads.find((lead) => lead.id === row.leadId) ?? null);
          }}
        >
          <Avatar name={row.leadName} size={26} />
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium">{row.leadName}</span>
            <span className="block text-[10px] text-muted-2">{row.leadId}</span>
          </span>
        </button>
      ),
      accessor: (row) => row.leadName,
    },
    {
      id: "type",
      header: "Type",
      width: "150px",
      cell: (row) => {
        const Icon = row.type === "Video call" ? Video : row.type === "Site visit" ? MapPin : row.type === "Material review" ? UserRound : CalendarDays;
        return (
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <Icon className="size-3" /> {row.type}
          </span>
        );
      },
      accessor: (row) => row.type,
    },
    {
      id: "location",
      header: "Location",
      cell: (row) => <span className="text-[11px] text-muted">{row.location}</span>,
      accessor: (row) => row.location,
    },
    {
      id: "owner",
      header: "Owner",
      width: "160px",
      cell: (row) => <span className="text-[11px] text-muted">{row.owner}</span>,
      accessor: (row) => row.owner,
    },
    {
      id: "status",
      header: "Status",
      width: "140px",
      cell: (row) => <Badge tone={statusMeta[row.status].tone}>{statusMeta[row.status].label}</Badge>,
      accessor: (row) => row.status,
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "190px",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
          {row.status === "pending" && (
            <Button size="xs" variant="ghost" icon={<Check className="size-3" />} onClick={() => confirm(row)}>Confirm</Button>
          )}
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              setReschedule(row);
              setNewTime(new Date(row.at).toISOString().slice(0, 16));
            }}
          >
            Move
          </Button>
          {row.status !== "completed" && row.status !== "no_show" && (
            <Button size="xs" variant="ghost" icon={<X className="size-3" />} onClick={() => noShow(row)}>No-show</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CalendarCheck className="size-3" /> Sales / appointments
          </>
        }
        title="Appointments"
        description="Studio consultations, site visits and video calls booked by the voice and chat agents. Confirm, move or mark a no-show — every action is attributed."
        meta={
          <>
            <Badge tone="primary">{buckets.today.length} today</Badge>
            <Badge tone="success">{buckets.upcoming.length} upcoming</Badge>
            <Badge tone="danger">{buckets.no_show.length} no-shows</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button size="sm" variant="primary" icon={<CalendarPlus className="size-3.5" />} onClick={() => setNewOpen(true)}>
            Book appointment
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Calendar"
            subtitle="Click a customer to open the lead record."
            icon={<CalendarDays className="size-4" />}
            actions={
              <Tabs
                value={bucket}
                onValueChange={setBucket}
                size="sm"
                tabs={[
                  { id: "upcoming", label: "Upcoming", count: buckets.upcoming.length },
                  { id: "today", label: "Today", count: buckets.today.length },
                  { id: "past", label: "Past", count: buckets.past.length },
                  { id: "no_show", label: "No-show", count: buckets.no_show.length },
                ]}
              />
            }
          />
          <DataTable
            data={rows}
            columns={columns}
            pageSize={10}
            dense
            emptyTitle="Nothing in this bucket"
            emptyDescription="Switch to another tab, or book a new appointment."
          />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Next up" subtitle="The next three confirmed slots." icon={<Clock className="size-4" />} />
            <CardBody className="space-y-2">
              {buckets.imminent.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-lg border border-border bg-surface p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11.5px] font-medium">{item.leadName}</span>
                    <Badge tone={statusMeta[item.status].tone} className="px-1.5 text-[9px]">{statusMeta[item.status].label}</Badge>
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-2">{item.type} · {formatDate(item.at, { time: true, short: true })}</p>
                  <p className="text-[10px] text-muted-2">{item.location}</p>
                </div>
              ))}
              {buckets.imminent.length === 0 && <p className="py-4 text-center text-[11px] text-muted-2">Nothing scheduled ahead.</p>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Attendance" subtitle="Last 30 days." icon={<UserRound className="size-4" />} />
            <CardBody className="space-y-2 text-[11px]">
              {[
                ["Attended", "41", "text-success"],
                ["Rescheduled", "9", "text-primary"],
                ["No-show", "6", "text-danger"],
                ["Cancelled", "5", "text-muted"],
              ].map(([label, value, tone]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-muted">{label}</span>
                  <span className={`tabular ${tone}`}>{value}</span>
                </div>
              ))}
              <div className="border-t border-border pt-2 text-[10.5px] text-muted-2">
                13% no-show rate. Reminder 24 hours ahead, then 2 hours ahead.
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Appointments are demo fixtures generated relative to today. Booking, confirming and rescheduling update this browser;
        no calendar invite is sent.
      </ProvenanceNote>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Book an appointment"
        description="Pick an existing lead. The agent would normally do this from a conversation."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={createAppointment}>Book</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Lead" required>
            <Select value={newFor.leadId} onChange={(event) => setNewFor((prev) => ({ ...prev, leadId: event.target.value }))}>
              {leads.filter((lead) => lead.stage !== "lost").map((lead) => (
                <option key={lead.id} value={lead.id}>{lead.name} — {lead.requirement}</option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select value={newFor.type} onChange={(event) => setNewFor((prev) => ({ ...prev, type: event.target.value as AppointmentType }))}>
                {["Studio consultation", "Site visit", "Video call", "Material review"].map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location">
              <Input value={newFor.location} onChange={(event) => setNewFor((prev) => ({ ...prev, location: event.target.value }))} />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Date" required>
              <Input type="date" value={newFor.date} onChange={(event) => setNewFor((prev) => ({ ...prev, date: event.target.value }))} />
            </Field>
            <Field label="Time">
              <Input type="time" value={newFor.time} onChange={(event) => setNewFor((prev) => ({ ...prev, time: event.target.value }))} />
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(reschedule)}
        onClose={() => setReschedule(null)}
        title={reschedule ? `Move ${reschedule.leadName}` : "Move appointment"}
        description="The customer and the owner both receive the new time in production."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setReschedule(null)}>Cancel</Button>
            <Button size="sm" variant="primary" disabled={!newTime} onClick={saveReschedule}>Save new time</Button>
          </>
        }
      >
        <Field label="New date and time" required>
          <input
            type="datetime-local"
            value={newTime}
            onChange={(event) => setNewTime(event.target.value)}
            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-[13px]"
          />
        </Field>
      </Modal>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
