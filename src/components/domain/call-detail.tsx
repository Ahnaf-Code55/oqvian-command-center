"use client";

import { Headphones, Lock, Mic, PhoneIncoming, PhoneOutgoing, TriangleExclamationPoint } from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/surface";
import { Badge, Avatar, Button, Progress } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/overlay";
import { FieldRow, SourceTag } from "@/components/domain/bits";
import { callsSeed } from "@/lib/data/voice";
import { formatBdt, formatDate, formatDuration, formatPhone } from "@/lib/format";
import { useToast } from "@/lib/store";
import type { Call } from "@/lib/types";

const statusTone: Record<Call["status"], "success" | "danger" | "primary" | "accent" | "warning"> = {
  completed: "success",
  missed: "danger",
  in_progress: "primary",
  transferred: "accent",
  failed: "warning",
};

export function CallTranscript({ call }: { call: Call }) {
  if (call.transcript.length === 0) {
    return (
      <EmptyState
        icon={<Mic className="size-5" />}
        title="No transcript for this call"
        description={
          call.consent
            ? "The call ended before any audio was transcribed, or transcription was not enabled for this route."
            : "Recording and transcription were disabled because consent was not granted."
        }
      />
    );
  }

  return (
    <div className="space-y-2.5">
      {call.transcript.map((line, index) => {
        const ai = line.speaker === "ai";
        return (
          <div key={index} className={ai ? "flex gap-2" : "flex flex-row-reverse gap-2"}>
            <span className="mt-0.5">
              {ai ? (
                <span className="flex size-6 items-center justify-center rounded-full border border-primary/20 bg-primary-soft text-primary">
                  <Headphones className="size-3" />
                </span>
              ) : (
                <Avatar name={call.customerName} size={24} />
              )}
            </span>
            <div className={`max-w-[82%] ${ai ? "" : "text-right"}`}>
              <div
                className={`rounded-lg border px-2.5 py-2 text-[12px] leading-5 ${
                  ai ? "rounded-tl-sm border-primary/20 bg-primary-soft/70" : "rounded-tr-sm border-border bg-surface"
                }`}
              >
                {line.text}
              </div>
              <p className="mt-0.5 px-1 text-[9.5px] text-muted-2">
                {ai ? "AI agent" : call.customerName} · {formatDuration(line.at)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CallDetailSheet({
  call,
  open,
  onClose,
}: {
  call: Call | null;
  open: boolean;
  onClose: () => void;
}) {
  const { push } = useToast();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={call ? `${call.customerName} · ${call.id}` : "Call"}
      description={call ? `${formatDate(call.startedAt, { time: true })} · ${call.outcome}` : undefined}
      width="max-w-xl"
      footer={
        call ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-muted-2">
              {call.consent ? "Consent on file" : "No recording consent"} · provider {call.provider}
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                push({
                  title: "Callback queued",
                  description: `${call.customerName} will be called back by the appointment agent. Outbound dialling needs a connected provider and consent.`,
                  variant: "info",
                })
              }
            >
              Queue callback
            </Button>
          </div>
        ) : null
      }
    >
      {call ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-surface p-2.5">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Direction</p>
              <p className="mt-1 flex items-center gap-1.5 text-[12px] font-medium">
                {call.direction === "inbound" ? <PhoneIncoming className="size-3.5" /> : <PhoneOutgoing className="size-3.5" />}
                {call.direction}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2.5">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Duration</p>
              <p className="mt-1 text-[12px] font-medium tabular">{call.durationSec ? formatDuration(call.durationSec) : "—"}</p>
            </div>
          </div>

          <dl>
            <FieldRow label="From" mono>{formatPhone(call.from)}</FieldRow>
            <FieldRow label="To" mono>{formatPhone(call.to)}</FieldRow>
            <FieldRow label="Status"><Badge tone={statusTone[call.status]}>{call.status.replace("_", " ")}</Badge></FieldRow>
            <FieldRow label="Language">{call.locale === "bn" ? "বাংলা" : "English"}</FieldRow>
            <FieldRow label="Agent" mono>{call.agentSlug}</FieldRow>
            <FieldRow label="Sentiment">
              <Badge tone={call.sentiment === "positive" ? "success" : call.sentiment === "negative" ? "danger" : "neutral"}>
                {call.sentiment}
              </Badge>
            </FieldRow>
            <FieldRow label="Consent">
              {call.consent ? <span className="text-success">granted</span> : <span className="text-warning">not granted</span>}
            </FieldRow>
            <FieldRow label="Cost">{formatBdt(call.costBdt, { precise: true })}</FieldRow>
            <FieldRow label="Provider"><SourceTag source="demo" /></FieldRow>
          </dl>

          <Card>
            <CardHeader compact title="Summary" subtitle="Written by the agent after the call." />
            <CardBody className="pt-3 text-[12px] leading-5 text-muted">{call.summary}</CardBody>
          </Card>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold">Transcript</p>
              <Badge tone={call.consent ? "outline" : "warning"}>
                {call.consent ? "consented" : "not recorded"}
              </Badge>
            </div>
            <CallTranscript call={call} />
          </div>

          {!call.consent && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-soft px-3 py-2">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-warning" />
              <p className="text-[10.5px] leading-4 text-muted">
                Recording was withheld because consent was not captured. The AI still answered the call; only the audio and
                transcript are suppressed.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </Sheet>
  );
}

export function callsForAgent(slug: string) {
  return callsSeed.filter((call) => call.agentSlug === slug);
}

export function VoiceGuardrails() {
  return (
    <Card>
      <CardHeader
        title="Consent and disclosure"
        subtitle="What the voice agent will never do without a human."
        icon={<TriangleExclamationPoint className="size-4" />}
      />
      <CardBody className="space-y-3">
        <div className="rounded-lg border border-border bg-surface p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-medium">Calls with consent captured</span>
            <span className="tabular text-muted">89%</span>
          </div>
          <Progress value={89} tone="success" height={5} />
        </div>
        <ul className="space-y-2 text-[11px] leading-4 text-muted">
          <li>• Every call opens with an AI disclosure and the studio name.</li>
          <li>• Outbound calls only run where a written opt-in exists.</li>
          <li>• Recordings are suppressed when consent is not captured.</li>
          <li>• Refunds, discounts above ৳25,000 and delivery dates are handed to a human.</li>
          <li>• Numbers, prices and availability are read from the knowledge base, never improvised.</li>
        </ul>
      </CardBody>
    </Card>
  );
}
