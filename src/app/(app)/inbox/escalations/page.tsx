"use client";

import { Flag, Lock, TriangleExclamationPoint } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge } from "@/components/ui/primitives";
import { InboxLegend, InboxQueueSummary, InboxWorkspace } from "@/components/domain/inbox-workspace";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { conversationsSeed } from "@/lib/data/crm";
import { relativeTime } from "@/lib/format";

export default function EscalationsPage() {
  const escalated = conversationsSeed.filter((thread) => thread.status === "escalated");

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Flag className="size-3" /> Inbox / escalations
          </>
        }
        title="Escalations"
        description="Threads where the agent stopped on purpose: refund requests, safety complaints, legal wording, or a customer who asked for a person. A human owns every one of these."
        meta={
          <>
            <Badge tone="danger">{escalated.length} need a decision</Badge>
            <Badge tone="outline">AI paused on each thread</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <InboxQueueSummary mode="escalations" />

      {escalated.length > 0 && (
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {escalated.slice(0, 3).map((thread) => (
            <Card key={thread.id} className="border-danger/25">
              <CardHeader
                compact
                title={<span className="flex items-center gap-1.5"><TriangleExclamationPoint className="size-3.5 text-danger" /> {thread.customerName}</span>}
                subtitle={`${thread.id} · ${thread.topic}`}
              />
              <CardBody className="space-y-2">
                <p className="line-clamp-2 text-[11.5px] leading-4 text-muted">{thread.preview}</p>
                <div className="flex items-center justify-between text-[10.5px] text-muted-2">
                  <span>Escalated {relativeTime(thread.lastMessageAt)}</span>
                  <Badge tone="danger" className="px-1 py-0 text-[9px]">{thread.sentiment}</Badge>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-4">
        <InboxLegend />
      </div>

      <div className="mt-3">
        <InboxWorkspace mode="escalations" />
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-2" />
        <p className="text-[10.5px] leading-4 text-muted">
          Escalation is a guardrail, not a failure. Refunds, discounts above the cap and any promise of a delivery date are
          hard-stopped for human approval in the approvals queue.
        </p>
      </div>

      <ProvenanceNote className="mt-4">
        Escalation cases are seeded demo fixtures. No customer was contacted, and no refund or compensation was issued.
      </ProvenanceNote>
    </>
  );
}
