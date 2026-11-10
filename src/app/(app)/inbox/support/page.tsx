"use client";

import { LifeBuoy, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { InboxLegend, InboxQueueSummary, InboxWorkspace } from "@/components/domain/inbox-workspace";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useToast } from "@/lib/store";

export default function SupportInboxPage() {
  const { push } = useToast();

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <LifeBuoy className="size-3" /> Inbox / service desk
          </>
        }
        title="Customer support"
        description="Post-purchase questions, warranty claims and installation scheduling. The support agent resolves what the knowledge base covers and escalates the rest with a written summary."
        meta={
          <>
            <Badge tone="success">First response 42s</Badge>
            <Badge tone="warning">SLA 15 min for waiting threads</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="primary"
            icon={<Sparkles className="size-3.5" />}
            onClick={() =>
              push({
                title: "Knowledge gap check queued",
                description: "The support agent will compare this week's unresolved threads against the knowledge base and propose articles.",
                variant: "info",
              })
            }
          >
            Find knowledge gaps
          </Button>
        }
      />

      <InboxQueueSummary mode="support" />

      <div className="mt-4">
        <InboxLegend />
      </div>

      <div className="mt-3">
        <InboxWorkspace mode="support" />
      </div>

      <ProvenanceNote className="mt-4">
        Support threads are demo fixtures. Resolution states change locally; in production every status change writes an audit
        record and reopens the thread if the customer replies.
      </ProvenanceNote>
    </>
  );
}
