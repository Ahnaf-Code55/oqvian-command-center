"use client";

import { Download, Inbox, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { InboxLegend, InboxQueueSummary, InboxWorkspace } from "@/components/domain/inbox-workspace";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { conversationsSeed } from "@/lib/data/crm";
import { downloadCsv } from "@/lib/export";
import { useToast } from "@/lib/store";

export default function InboxPage() {
  const { push } = useToast();

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Inbox className="size-3" /> Department / customer conversations
          </>
        }
        title="Unified inbox"
        description="Every channel in one queue: Messenger, Instagram DM, WhatsApp, web chat and phone follow-ups. The agents answer first; you step in when the thread needs judgement."
        meta={
          <>
            <Badge tone="success" dot>24h coverage</Badge>
            <Badge tone="warning">{conversationsSeed.filter((thread) => thread.status === "waiting").length} waiting on a human</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() => {
                downloadCsv(
                  "rongdhonu-inbox",
                  conversationsSeed.map((thread) => ({
                    id: thread.id,
                    customer: thread.customerName,
                    channel: thread.channel,
                    status: thread.status,
                    topic: thread.topic,
                    sentiment: thread.sentiment,
                    unread: thread.unread,
                    last_message_at: thread.lastMessageAt,
                  })),
                );
                push({ title: "Inbox exported", description: `${conversationsSeed.length} threads written to CSV.`, variant: "success" });
              }}
            >
              Export queue
            </Button>
            <Button size="sm" variant="primary" icon={<Sparkles className="size-3.5" />} onClick={() => push({ title: "Triage started", description: "The triage agent re-ran priority scoring on unread threads. Prioritisation is local to this demo.", variant: "info" })}>
              Re-triage now
            </Button>
          </>
        }
      />

      <InboxQueueSummary mode="all" />

      <div className="mt-4">
        <InboxLegend />
      </div>

      <div className="mt-3">
        <InboxWorkspace mode="all" />
      </div>

      <ProvenanceNote className="mt-4">
        Threads, messages and customer records are seeded demo fixtures. Replying updates this browser only — no message is
        delivered to Meta, WhatsApp or a telephony provider.
      </ProvenanceNote>
    </>
  );
}
