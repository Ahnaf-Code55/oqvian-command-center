"use client";

import { useState } from "react";
import {
  CalendarClock,
  CircleCheck,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  UserRound,
  XCircle,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/overlay";
import { Field, Select, Textarea } from "@/components/ui/form";
import { FieldRow, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { formatBdt, formatDate, formatPhone, relativeTime } from "@/lib/format";
import { leadStageLabels, leadStageOrder } from "@/lib/data/crm";
import type { Lead, LeadStage } from "@/lib/types";

function toLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LeadScore({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <Progress
        value={value}
        height={5}
        tone={value >= 80 ? "success" : value >= 60 ? "primary" : "warning"}
        className="w-16"
      />
      <span className="text-[11px] tabular text-muted">{value}</span>
    </div>
  );
}

export function LeadDetailSheet({
  lead,
  open,
  onClose,
}: {
  lead: Lead | null;
  open: boolean;
  onClose: () => void;
}) {
  const { moveLead, updateLead } = useAppStore();
  const { push } = useToast();
  const [note, setNote] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [editingFollowUp, setEditingFollowUp] = useState(false);

  if (!lead) return null;

  const stageIndex = leadStageOrder.indexOf(lead.stage);
  const stageProgress = ((stageIndex + 1) / leadStageOrder.length) * 100;

  const addNote = () => {
    if (!note.trim()) return;
    updateLead(lead.id, {
      notes: [
        ...lead.notes,
        { at: new Date().toISOString(), author: "Arif Rahman Chowdhury", body: note.trim() },
      ],
      lastTouchAt: new Date().toISOString(),
    });
    setNote("");
    push({ title: "Note added", description: `${lead.name} · written to the lead record and audit trail.`, variant: "success" });
  };

  const saveFollowUp = () => {
    if (!followUp) return;
    updateLead(lead.id, { followUpAt: new Date(followUp).toISOString() });
    setEditingFollowUp(false);
    push({ title: "Follow-up scheduled", description: `${lead.name} · ${formatDate(new Date(followUp).toISOString(), { time: true })}`, variant: "success" });
  };

  const changeStage = (stage: LeadStage) => {
    moveLead(lead.id, stage);
    push({
      title: `Moved to ${leadStageLabels[stage]}`,
      description: `${lead.name} updated. The stage change is written to the audit log.`,
      variant: stage === "lost" ? "warning" : "success",
    });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          {lead.name}
          <Badge tone="outline">{lead.id}</Badge>
        </span>
      }
      description={`${lead.requirement} · ${lead.location}`}
      width="max-w-xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-muted-2">
            Consent {lead.consent ? "granted" : "not granted"} · demo record
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              icon={<XCircle className="size-3.5" />}
              onClick={() => changeStage("lost")}
            >
              Mark lost
            </Button>
            <Button
              size="sm"
              variant="success"
              icon={<CircleCheck className="size-3.5" />}
              onClick={() => changeStage("converted")}
            >
              Convert
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-border bg-surface p-2.5">
            <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Lead score</p>
            <p className="mt-1 text-[16px] font-semibold tabular">{lead.score}<span className="text-[11px] font-normal text-muted-2">/100</span></p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-2.5">
            <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Value</p>
            <p className="mt-1 truncate text-[16px] font-semibold tabular">{formatBdt(lead.valueBdt, { compact: true })}</p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-2.5">
            <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Source</p>
            <p className="mt-1 truncate text-[13px] font-medium">{lead.source}</p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px]">
            <span className="text-muted">Pipeline progress</span>
            <span className="text-muted-2">{leadStageLabels[lead.stage]}</span>
          </div>
          <Progress value={stageProgress} height={5} tone={lead.stage === "lost" ? "danger" : "primary"} />
          <div className="mt-2 flex flex-wrap gap-1">
            {leadStageOrder.filter((stage) => stage !== "lost").map((stage) => (
              <button
                key={stage}
                onClick={() => changeStage(stage)}
                className={`rounded border px-1.5 py-0.5 text-[9.5px] transition-colors ${
                  stage === lead.stage
                    ? "border-primary/30 bg-primary-soft text-primary"
                    : "border-border text-muted-2 hover:border-border-strong hover:text-foreground"
                }`}
              >
                {leadStageLabels[stage]}
              </button>
            ))}
          </div>
        </div>

        <dl>
          <FieldRow label="Phone" mono>{formatPhone(lead.phone)}</FieldRow>
          <FieldRow label="Email">{lead.email ?? "—"}</FieldRow>
          <FieldRow label="Language">{lead.locale === "bn" ? "বাংলা" : "English"}</FieldRow>
          <FieldRow label="Owner agent" mono>{lead.agentSlug}</FieldRow>
          <FieldRow label="Created">{formatDate(lead.createdAt, { short: true })}</FieldRow>
          <FieldRow label="Last touch">{relativeTime(lead.lastTouchAt)}</FieldRow>
          <FieldRow label="Next follow-up">{formatDate(lead.followUpAt, { time: true, short: true })}</FieldRow>
          <FieldRow label="Consent">
            {lead.consent ? <span className="text-success">granted</span> : <span className="text-warning">not granted</span>}
          </FieldRow>
        </dl>

        <div className="flex flex-wrap gap-1">
          {lead.tags.map((tag) => <Badge key={tag} tone="outline">{tag}</Badge>)}
          <SourceTag source="demo" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={<Phone className="size-3.5" />}
            onClick={() =>
              push({
                title: "Call not placed",
                description: "No telephony provider is connected. In production this opens a consented callback for the voice agent.",
                variant: "warning",
              })
            }
          >
            Call
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<MessageCircle className="size-3.5" />}
            onClick={() =>
              push({
                title: "WhatsApp draft created",
                description: `A Bangla follow-up for ${lead.name} is ready for review. Nothing is sent without your approval.`,
                variant: "info",
              })
            }
          >
            WhatsApp
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Sparkles className="size-3.5" />}
            onClick={() => setNote(
              lead.score >= 80
                ? `Thanks ${lead.name.split(" ")[0]} — based on the ${lead.requirement.toLowerCase()}, I can hold a studio consultation this week. Shall I confirm a slot?`
                : `Hi ${lead.name.split(" ")[0]}, following up on ${lead.requirement.toLowerCase()}. Would a short call help clarify scope and budget?`,
            )}
          >
            Draft
          </Button>
        </div>

        <Card>
          <CardHeader
            compact
            title="Next follow-up"
            subtitle="The follow-up agent uses this time to draft a message."
            icon={<CalendarClock className="size-4" />}
            actions={
              <Button size="xs" variant="ghost" onClick={() => {
                setFollowUp(toLocalInput(lead.followUpAt));
                setEditingFollowUp((value) => !value);
              }}>
                {editingFollowUp ? "Close" : "Change"}
              </Button>
            }
          />
          <CardBody className="pt-3">
            {editingFollowUp ? (
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Date and time" className="flex-1">
                  <input
                    type="datetime-local"
                    value={followUp}
                    onChange={(event) => setFollowUp(event.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-[13px]"
                  />
                </Field>
                <Button size="sm" variant="primary" disabled={!followUp} onClick={saveFollowUp}>Save</Button>
              </div>
            ) : (
              <p className="text-[12px] text-muted">
                {formatDate(lead.followUpAt, { time: true })} · in {Math.max(0, Math.round((new Date(lead.followUpAt).getTime() - Date.now()) / 86_400_000))} days
              </p>
            )}
          </CardBody>
        </Card>

        <div>
          <p className="mb-2 text-[12px] font-semibold">Notes</p>
          <ul className="space-y-2">
            {lead.notes.map((entry, index) => (
              <li key={index} className="rounded-lg border border-border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px] text-muted-2">
                  <span className="flex items-center gap-1"><UserRound className="size-2.5" /> {entry.author}</span>
                  <span>{relativeTime(entry.at)}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-4 text-muted">{entry.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-2">
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a note for the next person who opens this lead…"
              className="min-h-16 text-[12px]"
              aria-label="Lead note"
            />
            <div className="mt-1.5 flex items-center justify-between">
              <p className="text-[10px] text-muted-2">Notes are visible to every agent working this lead.</p>
              <Button size="xs" variant="primary" icon={<Send className="size-3" />} disabled={!note.trim()} onClick={addNote}>
                Add note
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}

export function LeadStageBadge({ stage }: { stage: LeadStage }) {
  const tone =
    stage === "converted" ? "success" : stage === "lost" ? "danger" : stage === "negotiation" || stage === "proposal" ? "accent" : stage === "new" ? "neutral" : "primary";
  return <Badge tone={tone}>{leadStageLabels[stage]}</Badge>;
}

export function StageSelect({ value, onChange }: { value: LeadStage; onChange: (stage: LeadStage) => void }) {
  return (
    <Select value={value} onChange={(event) => onChange(event.target.value as LeadStage)} className="h-8 w-40 text-[12px]">
      {leadStageOrder.map((stage) => (
        <option key={stage} value={stage}>{leadStageLabels[stage]}</option>
      ))}
    </Select>
  );
}
