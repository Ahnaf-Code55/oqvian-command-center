"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Building,
  Calendar,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Tag,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { Textarea } from "@/components/ui/form";
import { useToast } from "@/lib/store";
import { FieldRow, MiniStat, ProvenanceNote, SourceTag, StatusIcon } from "@/components/domain/bits";
import { customersSeed, conversationsSeed } from "@/lib/data/crm";
import { callsSeed } from "@/lib/data/voice";
import { formatBdt, formatDate, formatDuration, relativeTime } from "@/lib/format";
import { segmentMeta } from "../../page";
import { cn } from "@/lib/utils";

type Tab = "overview" | "conversations" | "calls" | "notes";

interface ProjectRow {
  id: string;
  name: string;
  scope: string;
  valueBdt: number;
  status: "completed" | "in_progress" | "scheduled";
  date: string;
}

export default function CustomerProfilePage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : "";
  const customer = useMemo(() => customersSeed.find((item) => item.id === id), [id]);
  const { push } = useToast();

  const [tab, setTab] = useState<Tab>("overview");
  const [notes, setNotes] = useState<{ at: string; author: string; body: string }[]>([
    {
      at: "2026-11-08T12:20:00.000Z",
      author: "Arif Rahman Chowdhury",
      body: "Owner note: happy to use the same fabric palette as the previous project.",
    },
  ]);
  const [draft, setDraft] = useState("");

  const threads = useMemo(
    () => conversationsSeed.filter((thread) => thread.customerId === id),
    [id],
  );
  const calls = useMemo(() => callsSeed.filter((call) => call.customerId === id), [id]);

  const projects = useMemo<ProjectRow[]>(() => {
    if (!customer) return [];
    const names = [
      ["Design consultation and 3D concept", "Concept design", "scheduled"],
      ["Full interior fit-out", "Design + furniture + install", "completed"],
      ["Modular kitchen and wardrobe", "Carpentry and installation", "completed"],
    ] as const;
    return Array.from({ length: Math.max(customer.orders, customer.orders === 0 ? 1 : customer.orders) }, (_, index) => {
      const [name, scope, status] = names[index % names.length];
      return {
        id: `PRJ-${2200 + index * 7 + 3}`,
        name: customer.tags[0] ? `${name} · ${customer.tags[0]}` : name,
        scope,
        valueBdt: customer.lifetimeValueBdt ? Math.round(customer.lifetimeValueBdt / Math.max(1, customer.orders)) : 0,
        status: customer.orders === 0 ? "scheduled" : (status as ProjectRow["status"]),
        date: formatDate(customer.since),
      };
    });
  }, [customer]);

  if (!customer) {
    return (
      <>
        <PageHeader
          eyebrow={
            <>
              <Building className="size-3" /> CRM / profiles
            </>
          }
          title="Profile not found"
          description={`No customer is recorded with the id “${id || "unknown"}”.`}
        />
        <Card>
          <EmptyState
            icon={<Building className="size-5" />}
            title="No profile with that id"
            description="The record may have been removed from this demo browser. Return to the profile list and choose a customer."
            action={
              <Link href="/crm/profiles">
                <Button size="sm" variant="primary" icon={<ArrowLeft className="size-3.5" />}>
                  Back to profiles
                </Button>
              </Link>
            }
          />
        </Card>
      </>
    );
  }

  const addNote = () => {
    const body = draft.trim();
    if (!body) return;
    setNotes((prev) => [{ at: new Date().toISOString(), author: "Arif Rahman Chowdhury", body }, ...prev]);
    setDraft("");
    push({ title: "Note added", description: `Recorded against ${customer.name}'s profile.`, variant: "success" });
  };

  return (
    <>
      <Link
        href="/crm/profiles"
        className="mb-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> All profiles
      </Link>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={customer.name} size={56} tone={customer.segment === "high_value" ? "success" : "primary"} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-semibold tracking-[-0.02em]">{customer.name}</h1>
              <Badge tone={segmentMeta[customer.segment].tone}>{segmentMeta[customer.segment].label}</Badge>
              <Badge tone={customer.sentiment === "positive" ? "success" : customer.sentiment === "negative" ? "danger" : "neutral"}>
                {customer.sentiment} sentiment
              </Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
              <span className="font-mono">{customer.id}</span>
              <span className="flex items-center gap-1">
                <MapPin className="size-3" /> {customer.location}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="size-3" /> Customer since {formatDate(customer.since)}
              </span>
              <SourceTag source="demo" />
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/inbox">
            <Button size="sm" variant="secondary" icon={<MessageSquare className="size-3.5" />}>
              Open conversation
            </Button>
          </Link>
          <Link href="/voice">
            <Button size="sm" variant="secondary" icon={<Phone className="size-3.5" />}>
              Call history
            </Button>
          </Link>
          <Button size="sm" variant="primary" icon={<Pencil className="size-3.5" />} onClick={() => setTab("notes")}>
            Add note
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Lifetime value" value={customer.lifetimeValueBdt ? formatBdt(customer.lifetimeValueBdt, { compact: true }) : "—"} hint="Signed projects to date" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Projects" value={String(customer.orders)} hint="Completed or scheduled" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Conversations" value={String(threads.length)} hint="Across every channel" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Calls" value={String(calls.length)} hint="Recorded in the voice log" tone={calls.length > 0 ? "success" : "default"} />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="border-b border-border px-4 py-3">
          <Tabs
            value={tab}
            onValueChange={setTab}
            size="sm"
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "conversations", label: "Conversations", count: threads.length },
              { id: "calls", label: "Calls", count: calls.length },
              { id: "notes", label: "Notes", count: notes.length },
            ]}
          />
        </div>

        {tab === "overview" && (
          <div className="grid gap-5 p-5 xl:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold">
                <ShieldCheck className="size-3.5 text-muted-2" /> Contact details
              </h3>
              <dl>
                <FieldRow label="Phone" mono>
                  {customer.phone}
                </FieldRow>
                <FieldRow label="Email" mono>
                  {customer.email ?? "Not on record"}
                </FieldRow>
                <FieldRow label="Location">{customer.location}</FieldRow>
                <FieldRow label="Language">{customer.locale === "bn" ? "বাংলা (Bangla)" : "English"}</FieldRow>
                <FieldRow label="Marketing consent">
                  <Badge tone="success">Granted</Badge>
                </FieldRow>
                <FieldRow label="Do-not-contact">
                  <Badge tone="neutral">No</Badge>
                </FieldRow>
              </dl>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold">
                <Tag className="size-3.5 text-muted-2" /> Tags and preferences
              </h3>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {customer.tags.map((tag) => (
                  <Badge key={tag} tone="outline">
                    {tag}
                  </Badge>
                ))}
                <Badge tone="primary">{customer.segment}</Badge>
              </div>

              <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold">
                <Building className="size-3.5 text-muted-2" /> Projects
              </h3>
              <div className="space-y-2">
                {projects.map((project) => (
                  <div key={project.id} className="rounded-lg border border-border bg-surface-2/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium">{project.name}</p>
                        <p className="text-[10.5px] text-muted-2">
                          {project.id} · {project.scope}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11.5px] font-medium tabular">
                        {project.valueBdt ? formatBdt(project.valueBdt, { compact: true }) : "—"}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Badge tone={project.status === "completed" ? "success" : project.status === "in_progress" ? "primary" : "warning"}>
                        {project.status.replace("_", " ")}
                      </Badge>
                      <span className="text-[10.5px] text-muted-2">{project.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "conversations" && (
          <CardBody className="space-y-3">
            {threads.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="size-5" />}
                title="No conversations recorded"
                description="This customer has not been in touch through a tracked channel yet."
              />
            ) : (
              threads.map((thread) => (
                <Link
                  key={thread.id}
                  href="/inbox"
                  className="block rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong hover:bg-card-hover"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{thread.topic}</p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">{thread.preview}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone="outline">{thread.channel}</Badge>
                      <span className="text-[10px] text-muted-2">{relativeTime(thread.lastMessageAt)}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone={thread.status === "escalated" ? "danger" : thread.status === "ai_handled" ? "success" : "neutral"}>
                      {thread.status.replace("_", " ")}
                    </Badge>
                    <Badge tone={thread.sentiment === "positive" ? "success" : thread.sentiment === "negative" ? "danger" : "neutral"}>
                      {thread.sentiment}
                    </Badge>
                    <span className="text-[10.5px] text-muted-2">{thread.messages.length} messages</span>
                  </div>
                </Link>
              ))
            )}
          </CardBody>
        )}

        {tab === "calls" && (
          <CardBody className="space-y-3">
            {calls.length === 0 ? (
              <EmptyState
                icon={<Phone className="size-5" />}
                title="No calls recorded"
                description="No voice interaction is linked to this customer in the demo dataset."
              />
            ) : (
              calls.map((call) => (
                <div key={call.id} className="rounded-lg border border-border bg-surface p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Badge tone={call.direction === "inbound" ? "primary" : "outline"}>{call.direction}</Badge>
                      <p className="truncate text-[12.5px] font-medium">{call.outcome}</p>
                    </div>
                    <span className="shrink-0 text-[10.5px] text-muted-2">{relativeTime(call.startedAt)}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11.5px] text-muted">{call.summary}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted-2">
                    <span className="tabular">{formatDuration(call.durationSec)}</span>
                    <span>Agent: {call.agentSlug}</span>
                    <span className="tabular">{formatBdt(call.costBdt)} est.</span>
                    <Badge tone={call.consent ? "success" : "warning"}>{call.consent ? "Recording consented" : "No recording"}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        )}

        {tab === "notes" && (
          <CardBody className="space-y-4">
            <div>
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Add a note about this customer. Notes are attributed to you and kept in the audit trail."
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[10.5px] text-muted-2">
                  <StickyNote className="mr-1 inline size-3" />
                  Notes are demo-only and stored in this browser.
                </span>
                <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={addNote} disabled={!draft.trim()}>
                  Add note
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              {notes.map((note, index) => (
                <div key={index} className="rounded-lg border border-border bg-surface-2/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium">{note.author}</span>
                    <span className="text-[10.5px] text-muted-2">{relativeTime(note.at)}</span>
                  </div>
                  <p className="mt-1 text-[12px] leading-5 text-muted">{note.body}</p>
                </div>
              ))}
            </div>
          </CardBody>
        )}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Consent and compliance" subtitle="What the agents are allowed to do." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px]">
            {[
              ["Marketing messages", "Allowed", "text-success"],
              ["Outbound calls", "Require consent", "text-warning"],
              ["Recording", "Consent required", "text-warning"],
              ["Data export", "Owner only", "text-muted"],
            ].map(([label, value, tone]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-muted">{label}</span>
                <span className={cn("font-medium", tone)}>{value}</span>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Recent activity" subtitle="Last five touches." icon={<Sparkles className="size-4" />} />
          <CardBody className="space-y-2.5 text-[11.5px]">
            {[...threads].slice(0, 2).map((thread) => (
              <div key={thread.id} className="flex items-start gap-2">
                <StatusIcon status="success" className="mt-0.5" />
                <div>
                  <p className="text-foreground">{thread.topic}</p>
                  <p className="text-[10.5px] text-muted-2">{relativeTime(thread.lastMessageAt)}</p>
                </div>
              </div>
            ))}
            {calls.slice(0, 2).map((call) => (
              <div key={call.id} className="flex items-start gap-2">
                <StatusIcon status="success" className="mt-0.5" />
                <div>
                  <p className="text-foreground">{call.outcome}</p>
                  <p className="text-[10.5px] text-muted-2">{relativeTime(call.startedAt)}</p>
                </div>
              </div>
            ))}
            {threads.length === 0 && calls.length === 0 && (
              <p className="text-muted-2">No joined history in the demo dataset for this customer.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Owner summary" subtitle="What an agent would relay to you." icon={<Mail className="size-4" />} />
          <CardBody className="text-[11.5px] leading-5 text-muted">
            {customer.name} is a {segmentMeta[customer.segment].label.toLowerCase()} customer in {customer.location} who
            prefers {customer.locale === "bn" ? "Bangla" : "English"}. {segmentMeta[customer.segment].blurb}. Next best
            action: {customer.segment === "at_risk" ? "assign a human owner and call today." : customer.segment === "dormant" ? "send a win-back message." : "follow up on the open enquiry."}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        This profile, its projects, joined conversations and calls are seeded demo fixtures. No live CRM, telephony or
        payment provider was queried.
      </ProvenanceNote>
    </>
  );
}
