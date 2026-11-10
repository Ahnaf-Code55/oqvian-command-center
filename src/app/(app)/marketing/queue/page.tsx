"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  Ellipsis,
  Pause,
  Send,
  TriangleExclamationPoint,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { SearchInput, Select } from "@/components/ui/form";
import { Dropdown, DropdownItem, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { useAppStore, useToast } from "@/lib/store";
import { formatDate, formatTime, relativeTime } from "@/lib/format";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import type { ContentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type QueueTab = "action" | "scheduled" | "published";

export default function PublishingQueuePage() {
  const { content, approveContent, publishContent, updateContent } = useAppStore();
  const { push } = useToast();
  const [tab, setTab] = useState<QueueTab>("action");
  const [platform, setPlatform] = useState("all");
  const [query, setQuery] = useState("");

  const needsAction = content.filter((item) => item.approval === "pending" || (item.status === "approved" && !item.approval));
  const scheduled = content
    .filter((item) => item.status === "scheduled" || item.status === "approved")
    .sort((a, b) => new Date(a.scheduledFor ?? 0).getTime() - new Date(b.scheduledFor ?? 0).getTime());
  const published = content
    .filter((item) => item.status === "published")
    .sort((a, b) => new Date(b.publishedAt ?? 0).getTime() - new Date(a.publishedAt ?? 0).getTime());

  const rows = useMemo(() => {
    const base = tab === "action" ? needsAction : tab === "scheduled" ? scheduled : published;
    const q = query.trim().toLowerCase();
    return base.filter((item) => {
      if (platform !== "all" && item.platform !== platform) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
    });
  }, [tab, needsAction, scheduled, published, platform, query]);

  const nextSeven = scheduled.filter((item) => {
    if (!item.scheduledFor) return false;
    const diff = new Date(item.scheduledFor).getTime() - Date.now();
    return diff > 0 && diff < 7 * 86_400_000;
  });

  const publish = (item: ContentItem) => {
    approveContent(item.id);
    publishContent(item.id);
    push({
      title: "Published to the demo workspace",
      description: `${item.id} marked published. No request was sent to Meta — this is a simulated action.`,
      variant: "success",
    });
  };

  const columns: Column<ContentItem>[] = [
    {
      id: "title",
      header: "Item",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.title}</p>
          <p className="truncate text-[10.5px] text-muted-2">
            {row.id} · {row.category} · {row.mediaKind}
          </p>
        </div>
      ),
      accessor: (row) => row.title,
    },
    {
      id: "platform",
      header: "Channel",
      width: "110px",
      cell: (row) => <span className="text-[11.5px] capitalize text-muted">{row.platform}</span>,
      accessor: (row) => row.platform,
    },
    {
      id: "slot",
      header: "Slot (BST)",
      width: "150px",
      cell: (row) => (
        <div>
          <p className="text-[11.5px]">{row.publishedAt ? formatDate(row.publishedAt, { short: true }) : row.scheduledFor ? formatDate(row.scheduledFor, { short: true }) : "—"}</p>
          <p className="text-[10px] text-muted-2">{row.publishedAt ? formatTime(row.publishedAt) : row.scheduledFor ? formatTime(row.scheduledFor) : "no slot"}</p>
        </div>
      ),
      accessor: (row) => row.scheduledFor ?? row.publishedAt ?? "",
    },
    {
      id: "approval",
      header: "Approval",
      width: "110px",
      cell: (row) => (
        <Badge tone={row.approval === "approved" ? "success" : row.approval === "pending" ? "warning" : row.approval === "rejected" ? "danger" : "outline"}>
          {row.approval.replace("_", " ")}
        </Badge>
      ),
      accessor: (row) => row.approval,
    },
    {
      id: "status",
      header: "State",
      width: "100px",
      cell: (row) => <Badge tone={row.status === "published" ? "success" : row.status === "scheduled" ? "primary" : "neutral"}>{row.status}</Badge>,
      accessor: (row) => row.status,
    },
    {
      id: "actions",
      header: "",
      width: "88px",
      align: "right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status !== "published" && row.approval === "pending" && (
            <Button
              size="xs"
              variant="secondary"
              icon={<Check className="size-3" />}
              onClick={(event) => {
                event.stopPropagation();
                approveContent(row.id);
                push({ title: "Approved", description: `${row.id} is ready to publish at its slot.`, variant: "success" });
              }}
            >
              Approve
            </Button>
          )}
          <Dropdown
            trigger={
              <button className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground" aria-label={`Actions for ${row.title}`}>
                <Ellipsis className="size-3.5" />
              </button>
            }
          >
            {(close) => (
              <>
                {row.status !== "published" && (
                  <DropdownItem
                    icon={<Send className="size-3.5" />}
                    onClick={() => {
                      publish(row);
                      close();
                    }}
                  >
                    Publish now
                  </DropdownItem>
                )}
                {row.status !== "published" && (
                  <DropdownItem
                    icon={<Pause className="size-3.5" />}
                    onClick={() => {
                      updateContent(row.id, { status: "draft", scheduledFor: undefined });
                      push({ title: "Returned to draft", description: `${row.id} will not publish until it is scheduled again.`, variant: "warning" });
                      close();
                    }}
                  >
                    Pause and unschedule
                  </DropdownItem>
                )}
                <DropdownItem
                  icon={<Clock className="size-3.5" />}
                  onClick={() => {
                    push({
                      title: "Activity history",
                      description: `${row.id}: created, reviewed, ${row.approval === "approved" ? "approved" : "pending approval"}. Full log on the Activity page.`,
                      variant: "info",
                    });
                    close();
                  }}
                >
                  View history
                </DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Send className="size-3" /> Marketing / publishing queue
          </>
        }
        title="Publishing queue"
        description="The last mile. Everything here has passed review or is explicitly waiting for it. Nothing bypasses this queue."
        meta={
          <>
            <Badge tone="warning" dot>{needsAction.length} need a decision</Badge>
            <Badge tone="primary">{nextSeven.length} in the next 7 days</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<CalendarDays className="size-3.5" />}
            onClick={() => push({ title: "Calendar", description: "Open Marketing → Content calendar to add a slot.", variant: "info" })}
          >
            Plan a slot
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Needs approval", value: needsAction.length, hint: "Oldest waiting 3 hours", tone: "warning" as const },
          { label: "Scheduled ahead", value: scheduled.length, hint: "Earliest 12 Nov, 12:00 pm", tone: "primary" as const },
          { label: "Published this month", value: published.length, hint: "Last post 8 hours ago", tone: "success" as const },
          { label: "Held by guardrails", value: content.filter((item) => item.approval === "rejected").length, hint: "Rejected drafts stay visible", tone: "danger" as const },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[22px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader
            title="Queue"
            subtitle="Approve, publish or send an item back. Every action is attributed."
            actions={
              <Tabs
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { id: "action", label: "Needs action", count: needsAction.length },
                  { id: "scheduled", label: "Scheduled", count: scheduled.length },
                  { id: "published", label: "Published", count: published.length },
                ]}
              />
            }
          />
          <DataTable
            data={rows}
            columns={columns}
            pageSize={8}
            emptyTitle="Nothing in this view"
            emptyDescription="Change the tab or clear the platform filter."
            toolbar={
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput value={query} onValueChange={setQuery} placeholder="Search the queue…" className="w-60" />
                <Select value={platform} onChange={(event) => setPlatform(event.target.value)} aria-label="Platform" className="h-8 w-36 text-[12px]">
                  <option value="all">All channels</option>
                  <option value="both">Cross-posted</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                </Select>
                <span className="ml-auto text-[10.5px] text-muted-2">{rows.length} items</span>
              </div>
            }
          />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Next seven days" subtitle="Send order." icon={<Clock className="size-4" />} />
            <CardBody className="space-y-3">
              {nextSeven.length === 0 && <p className="text-[11.5px] text-muted">No scheduled posts in the next week.</p>}
              {nextSeven.slice(0, 5).map((item) => (
                <div key={item.id} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span className={cn("size-2 rounded-full", item.approval === "approved" ? "bg-success" : "bg-warning")} />
                    <span className="mt-1 w-px flex-1 bg-border" />
                  </div>
                  <div className="min-w-0 pb-1">
                    <p className="truncate text-[11.5px] font-medium">{item.title}</p>
                    <p className="text-[10px] text-muted-2">
                      {item.scheduledFor ? `${formatDate(item.scheduledFor, { short: true })} · ${formatTime(item.scheduledFor)}` : "unscheduled"} · {item.platform}
                    </p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Held items" subtitle="Rejected or blocked by policy." icon={<TriangleExclamationPoint className="size-4" />} />
            <CardBody className="space-y-2">
              {content.filter((item) => item.approval === "rejected").length === 0 && (
                <p className="text-[11.5px] text-muted">Nothing is being held.</p>
              )}
              {content
                .filter((item) => item.approval === "rejected")
                .map((item) => (
                  <div key={item.id} className="rounded-lg border border-danger/20 bg-danger-soft/30 p-2.5">
                    <p className="text-[11.5px] font-medium">{item.title}</p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      Rejected {item.scheduledFor ? relativeTime(item.scheduledFor) : "earlier"}. Reason: brand policy on price-led hooks.
                    </p>
                  </div>
                ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Queue rules" subtitle="Why an item can sit here." />
            <CardBody>
              <ul className="space-y-1.5 text-[10.5px] leading-4 text-muted">
                <li>· A client photo needs written permission before approval.</li>
                <li>· A post cannot publish while the account is paused.</li>
                <li>· Emergency stop halts the whole queue immediately.</li>
                <li>· Failed channel calls retry twice, then alert a human.</li>
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Queue state is stored in your browser. “Publish” marks an item as published in the demo; no Meta API call is made and no
        external audience ever sees these posts.
      </ProvenanceNote>
    </>
  );
}
