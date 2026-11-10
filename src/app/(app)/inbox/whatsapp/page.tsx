"use client";

import { Download, Headphones } from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { InboxLegend, InboxQueueSummary, InboxWorkspace } from "@/components/domain/inbox-workspace";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { conversationsSeed, customersById } from "@/lib/data/crm";
import { downloadCsv } from "@/lib/export";
import { useToast } from "@/lib/store";

export default function WhatsAppInboxPage() {
  const { push } = useToast();
  const threads = conversationsSeed.filter((thread) => thread.channel === "whatsapp");

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Headphones className="size-3" /> Inbox / WhatsApp Business
          </>
        }
        title="WhatsApp"
        description="The highest-intent channel. Quote approvals, site-visit confirmations and delivery updates all run through here, with template messages where the 24-hour window has closed."
        meta={
          <>
            <Badge tone="success">{threads.length} active chats</Badge>
            <Badge tone="outline">Template-approved only</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Download className="size-3.5" />}
            onClick={() => {
              downloadCsv(
                "rongdhonu-whatsapp-threads",
                threads.map((thread) => ({
                  id: thread.id,
                  customer: thread.customerName,
                  phone: customersById(thread.customerId)?.phone ?? "",
                  status: thread.status,
                  topic: thread.topic,
                  last_message_at: thread.lastMessageAt,
                })),
              );
              push({ title: "WhatsApp queue exported", description: `${threads.length} threads written to CSV.`, variant: "success" });
            }}
          >
            Export
          </Button>
        }
      />

      <InboxQueueSummary mode="whatsapp" />

      <div className="mt-4">
        <InboxLegend />
      </div>

      <div className="mt-3">
        <InboxWorkspace mode="whatsapp" />
      </div>

      <ProvenanceNote className="mt-4">
        Demo threads. Production sends through the official WhatsApp Business Cloud API using pre-approved templates and records
        opt-in per customer; nothing here calls a live number.
      </ProvenanceNote>
    </>
  );
}
