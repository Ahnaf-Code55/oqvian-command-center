"use client";

import { MessagesSquare } from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { Badge } from "@/components/ui/primitives";
import { InboxLegend, InboxQueueSummary, InboxWorkspace } from "@/components/domain/inbox-workspace";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { conversationsSeed } from "@/lib/data/crm";

export default function MessengerInboxPage() {
  const threads = conversationsSeed.filter((thread) => thread.channel === "messenger" || thread.channel === "instagram");

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <MessagesSquare className="size-3" /> Inbox / Meta messaging
          </>
        }
        title="Messenger & Instagram"
        description="Facebook Page Messenger and Instagram DMs share one queue. Comments that turn into buying intent are promoted here automatically."
        meta={
          <>
            <Badge tone="primary">{threads.length} threads</Badge>
            <Badge tone="outline">Official Meta API in production</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <InboxQueueSummary mode="messenger" />

      <div className="mt-4">
        <InboxLegend />
      </div>

      <div className="mt-3">
        <InboxWorkspace mode="messenger" />
      </div>

      <ProvenanceNote className="mt-4">
        These threads imitate a Messenger inbox. Production uses the official Meta Messaging API with page-scoped tokens — no
        scraping, no unofficial automation, and no message leaves this browser in the demo.
      </ProvenanceNote>
    </>
  );
}
