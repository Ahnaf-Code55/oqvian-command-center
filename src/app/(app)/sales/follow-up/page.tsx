"use client";

import { useMemo, useState } from "react";
import { AlarmClock, CalendarClock, Check, MessageSquare, Send, Sparkles, Timer } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Textarea } from "@/components/ui/form";
import { LeadDetailSheet, LeadStageBadge } from "@/components/domain/lead-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { formatBdt, formatDate, relativeTime } from "@/lib/format";
import type { Lead } from "@/lib/types";

type Bucket = "overdue" | "today" | "upcoming" | "all";

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

const channelFor = (lead: Lead) =>
  lead.source === "WhatsApp" ? "WhatsApp" : lead.source === "Phone" ? "Phone" : lead.source === "Instagram" ? "Instagram DM" : "Messenger";

export default function FollowUpPage() {
  const { leads, updateLead, moveLead } = useAppStore();
  const { push } = useToast();
  const [bucket, setBucket] = useState<Bucket>("today");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [draftFor, setDraftFor] = useState<Lead | null>(null);
  const [draft, setDraft] = useState("");

  const open = useMemo(() => leads.filter((lead) => lead.stage !== "converted" && lead.stage !== "lost"), [leads]);

  const buckets = useMemo(() => {
    const today = startOfToday();
    const tomorrow = today + 86_400_000;
    return {
      overdue: open.filter((lead) => new Date(lead.followUpAt).getTime() < today),
      today: open.filter((lead) => {
        const time = new Date(lead.followUpAt).getTime();
        return time >= today && time < tomorrow;
      }),
      upcoming: open.filter((lead) => new Date(lead.followUpAt).getTime() >= tomorrow),
    };
  }, [open]);

  const rows = useMemo(() => {
    if (bucket === "all") return [...open].sort((a, b) => new Date(a.followUpAt).getTime() - new Date(b.followUpAt).getTime());
    return [...buckets[bucket]].sort((a, b) => new Date(a.followUpAt).getTime() - new Date(b.followUpAt).getTime());
  }, [bucket, buckets, open]);

  const openDraft = (lead: Lead) => {
    setDraftFor(lead);
    setDraft(
      lead.locale === "bn"
        ? `আসসালামু আলাইকুম ${lead.name.split(" ")[0]}, রংধনু ইন্টেরিয়র্স থেকে বলছি। আপনার ${lead.requirement.toLowerCase()} নিয়ে আমরা একটি প্রস্তাব তৈরি করেছি। এই সপ্তাহে স্টুডিওতে ২০ মিনিট সময় দিতে পারলে মেটেরিয়াল ও বাজেট নিয়ে বিস্তারিত কথা বলতে পারি।`
        : `Hi ${lead.name.split(" ")[0]}, this is Rongdhonu Interiors following up on the ${lead.requirement.toLowerCase()}. We have a scope ready for your review. Would a 20-minute studio visit this week work for you?`,
    );
  };

  const snooze = (lead: Lead) => {
    const next = new Date(new Date(lead.followUpAt).getTime() + 86_400_000).toISOString();
    updateLead(lead.id, { followUpAt: next });
    push({ title: "Snoozed one day", description: `${lead.name} moved to ${formatDate(next, { time: true, short: true })}.`, variant: "info" });
  };

  const markContacted = (lead: Lead) => {
    moveLead(lead.id, lead.stage === "new" ? "contacted" : lead.stage);
    updateLead(lead.id, { lastTouchAt: new Date().toISOString() });
    push({ title: "Marked contacted", description: `${lead.name} · touch recorded. The stage moved to Contacted if it was New.`, variant: "success" });
  };

  const sendDraft = () => {
    if (!draftFor) return;
    updateLead(draftFor.id, {
      lastTouchAt: new Date().toISOString(),
      notes: [
        ...draftFor.notes,
        { at: new Date().toISOString(), author: "Follow-up Agent", body: `Draft approved for ${channelFor(draftFor)}: ${draft}` },
      ],
      stage: draftFor.stage === "new" ? "contacted" : draftFor.stage,
    });
    push({
      title: "Draft approved",
      description: `${draftFor.name} added to the outbound queue. No message is sent in demo mode.`,
      variant: "success",
    });
    setDraftFor(null);
    setDraft("");
  };

  const columns: Column<Lead>[] = [
    {
      id: "name",
      header: "Lead",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.requirement}</p>
        </div>
      ),
      accessor: (row) => row.name,
    },
    {
      id: "stage",
      header: "Stage",
      width: "140px",
      cell: (row) => <LeadStageBadge stage={row.stage} />,
      accessor: (row) => row.stage,
    },
    {
      id: "channel",
      header: "Channel",
      width: "115px",
      cell: (row) => <span className="text-[11px] text-muted">{channelFor(row)}</span>,
      accessor: (row) => channelFor(row),
    },
    {
      id: "due",
      header: "Follow-up due",
      width: "135px",
      cell: (row) => {
        const overdue = new Date(row.followUpAt).getTime() < Date.now();
        return (
          <div>
            <p className={`text-[11px] ${overdue ? "text-danger" : "text-foreground"}`}>{formatDate(row.followUpAt, { short: true })}</p>
            <p className="text-[9.5px] text-muted-2">{relativeTime(row.followUpAt)}</p>
          </div>
        );
      },
      accessor: (row) => row.followUpAt,
    },
    {
      id: "value",
      header: "Value",
      align: "right",
      width: "95px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.valueBdt, { compact: true })}</span>,
      accessor: (row) => row.valueBdt,
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "210px",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
          <Button size="xs" variant="ghost" icon={<Timer className="size-3" />} onClick={() => snooze(row)}>
            +1d
          </Button>
          <Button size="xs" variant="ghost" icon={<Check className="size-3" />} onClick={() => markContacted(row)}>
            Contacted
          </Button>
          <Button size="xs" variant="secondary" icon={<Sparkles className="size-3" />} onClick={() => openDraft(row)}>
            Draft
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CalendarClock className="size-3" /> Sales / follow-up
          </>
        }
        title="Follow-up queue"
        description="The agent prepares the message and the timing; you approve what leaves the building. Nothing is auto-sent in this demo."
        meta={
          <>
            <Badge tone="danger">{buckets.overdue.length} overdue</Badge>
            <Badge tone="warning">{buckets.today.length} due today</Badge>
            <Badge tone="outline">{buckets.upcoming.length} upcoming</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Send className="size-3.5" />}
            onClick={() =>
              push({
                title: "Batch drafts prepared",
                description: `${buckets.today.length} Bangla-first drafts are ready for review. Open one to edit and approve.`,
                variant: "info",
              })
            }
          >
            Prepare today's drafts
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Overdue", value: String(buckets.overdue.length), hint: "Past the scheduled time", tone: "text-danger" },
          { label: "Due today", value: String(buckets.today.length), hint: "Before midnight, Asia/Dhaka", tone: "text-warning" },
          { label: "Upcoming", value: String(buckets.upcoming.length), hint: "Later this week and beyond", tone: "" },
          { label: "Open pipeline", value: formatBdt(open.reduce((sum, lead) => sum + lead.valueBdt, 0), { compact: true }), hint: "Value in the queue", tone: "" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className={`mt-1.5 text-[20px] font-semibold tabular ${item.tone}`}>{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Queue"
          subtitle="Every row can be snoozed, marked contacted, or drafted."
          icon={<AlarmClock className="size-4" />}
          actions={
            <Tabs
              value={bucket}
              onValueChange={setBucket}
              size="sm"
              tabs={[
                { id: "overdue", label: "Overdue", count: buckets.overdue.length },
                { id: "today", label: "Today", count: buckets.today.length },
                { id: "upcoming", label: "Upcoming", count: buckets.upcoming.length },
                { id: "all", label: "All", count: open.length },
              ]}
            />
          }
        />
        <DataTable data={rows} columns={columns} pageSize={12} dense onRowClick={setActiveLead} />
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader compact title="Cadence" subtitle="How often the agent touches a lead." />
          <CardBody className="pt-3 space-y-1.5 text-[10.5px]">
            {[
              ["First touch", "within 15 minutes"],
              ["Second touch", "day 2, different channel"],
              ["Third touch", "day 5, value-first"],
              ["Nurture", "day 14, then monthly"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-muted">{label}</span>
                <span>{value}</span>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader compact title="Channel policy" subtitle="Why the agent picks a channel." />
          <CardBody className="pt-3 text-[11px] leading-4 text-muted">
            WhatsApp is used where the customer wrote first and consent is recorded. Messenger is used for Meta conversations.
            Phone callbacks are queued only when outbound calling is switched on and consent exists.
          </CardBody>
        </Card>
        <Card>
          <CardHeader compact title="Stop rules" subtitle="When the agent stops reaching out." />
          <CardBody className="pt-3 text-[11px] leading-4 text-muted">
            A reply pauses the sequence. An explicit “not interested” closes it and marks the lead lost. Two unanswered touches
            in a row escalate to a human rather than adding pressure.
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Follow-up times and drafts are demo fixtures. Approving a draft records the action locally and queues nothing with any
        messaging provider.
      </ProvenanceNote>

      <Modal
        open={Boolean(draftFor)}
        onClose={() => setDraftFor(null)}
        title={draftFor ? `Draft for ${draftFor.name}` : "Draft"}
        description={draftFor ? `${channelFor(draftFor)} · ${draftFor.locale === "bn" ? "বাংলা" : "English"} · grounded in the lead record` : undefined}
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setDraftFor(null)}>Cancel</Button>
            <Button size="sm" variant="secondary" onClick={() => openDraft(draftFor!)} icon={<Sparkles className="size-3.5" />}>
              Regenerate
            </Button>
            <Button size="sm" variant="primary" disabled={!draft.trim()} onClick={sendDraft} icon={<MessageSquare className="size-3.5" />}>
              Approve for sending
            </Button>
          </>
        }
      >
        <Textarea value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-32 text-[12.5px] leading-5" aria-label="Draft message" />
        <p className="mt-2 text-[10.5px] leading-4 text-muted-2">
          The draft may only use facts present on the lead: requirement, area, budget range and language. Discounts and delivery
          dates are never invented.
        </p>
      </Modal>

      <LeadDetailSheet lead={activeLead} open={Boolean(activeLead)} onClose={() => setActiveLead(null)} />
    </>
  );
}
