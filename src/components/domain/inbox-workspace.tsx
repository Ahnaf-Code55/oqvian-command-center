"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Flag,
  Headphones,
  Inbox,
  Lock,
  MessagesSquare,
  Search,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/surface";
import { Avatar, Badge, Button, Progress } from "@/components/ui/primitives";
import { SearchInput, Textarea } from "@/components/ui/form";
import { Tabs } from "@/components/ui/overlay";
import { useToast } from "@/lib/store";
import { conversationsSeed, customersById } from "@/lib/data/crm";
import { formatPhone, formatTime, relativeTime } from "@/lib/format";
import { SourceTag, StatusIcon } from "@/components/domain/bits";
import type { ChatMessage, Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";

const channelLabel: Record<Conversation["channel"], string> = {
  messenger: "Messenger",
  instagram: "Instagram DM",
  whatsapp: "WhatsApp",
  webchat: "Web chat",
  phone: "Phone",
};

const statusTone: Record<Conversation["status"], "primary" | "success" | "warning" | "danger" | "neutral"> = {
  ai_handled: "primary",
  human: "success",
  waiting: "warning",
  escalated: "danger",
  closed: "neutral",
};

const statusLabel: Record<Conversation["status"], string> = {
  ai_handled: "AI handled",
  human: "With a human",
  waiting: "Waiting",
  escalated: "Escalated",
  closed: "Closed",
};

export type InboxMode = "all" | "messenger" | "whatsapp" | "support" | "escalations";

const banglaReply =
  "ধন্যবাদ আপনার বার্তার জন্য। আমি বিষয়টি দেখে নিচ্ছি — আপনার ফ্ল্যাটের আয়তন ও বাজেট জানালে আরও নির্দিষ্টভাবে সাহায্য করতে পারব।";
const englishReply =
  "Thanks for the message. I am checking this now — if you share the flat size and your budget range, I can give you a specific next step.";

function filterFor(mode: InboxMode, conversation: Conversation) {
  switch (mode) {
    case "messenger":
      return conversation.channel === "messenger";
    case "whatsapp":
      return conversation.channel === "whatsapp";
    case "support":
      return conversation.status === "waiting" || conversation.status === "ai_handled" || conversation.status === "human";
    case "escalations":
      return conversation.status === "escalated";
    default:
      return true;
  }
}

export function InboxWorkspace({ mode }: { mode: InboxMode }) {
  const { push } = useToast();
  const [threads, setThreads] = useState<Conversation[]>(() =>
    conversationsSeed.filter((conversation) => filterFor(mode, conversation)),
  );
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Conversation["status"]>("all");
  const [activeId, setActiveId] = useState<string | null>(threads[0]?.id ?? null);
  const [composer, setComposer] = useState("");

  const active = threads.find((thread) => thread.id === activeId) ?? threads[0] ?? null;
  const customer = active ? customersById(active.customerId) : undefined;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((thread) => {
      if (statusFilter !== "all" && thread.status !== statusFilter) return false;
      if (!q) return true;
      return (
        thread.customerName.toLowerCase().includes(q) ||
        thread.preview.toLowerCase().includes(q) ||
        thread.topic.toLowerCase().includes(q) ||
        thread.tags.join(" ").toLowerCase().includes(q)
      );
    });
  }, [threads, query, statusFilter]);

  const patch = (id: string, changes: Partial<Conversation>) => {
    setThreads((prev) => prev.map((thread) => (thread.id === id ? { ...thread, ...changes } : thread)));
  };

  const send = () => {
    if (!active || !composer.trim()) return;
    const message: ChatMessage = {
      id: `MSG-${Math.random().toString(36).slice(2, 8)}`,
      direction: "out",
      authorType: "human",
      author: "Arif Rahman Chowdhury",
      body: composer.trim(),
      at: new Date().toISOString(),
      locale: /[\u0980-\u09FF]/.test(composer) ? "bn" : "en",
    };
    patch(active.id, {
      messages: [...active.messages, message],
      preview: composer.trim(),
      lastMessageAt: message.at,
      status: "human",
      unread: 0,
    });
    setComposer("");
    push({
      title: "Message sent",
      description: `${active.channel} · ${active.customerName}. In production this calls the official channel API; here it updates the demo thread.`,
      variant: "success",
    });
  };

  const suggest = () => {
    if (!active) return;
    const lastInbound = [...active.messages].reverse().find((message) => message.direction === "in");
    setComposer(lastInbound?.locale === "bn" ? banglaReply : englishReply);
    push({ title: "Draft inserted", description: "Grounded suggestion from the knowledge base. Review before sending — it is not sent automatically.", variant: "info" });
  };

  const takeOver = () => {
    if (!active) return;
    patch(active.id, { status: "human", assignedHuman: "Arif Rahman Chowdhury", unread: 0 });
    push({ title: "Conversation taken over", description: `${active.customerName} is now talking to you. The AI agent is paused on this thread.`, variant: "success" });
  };

  const handBack = () => {
    if (!active) return;
    patch(active.id, { status: "ai_handled", assignedHuman: undefined });
    push({ title: "Handed back to AI", description: "The agent resumes with the full thread context and the same guardrails.", variant: "success" });
  };

  const resolve = () => {
    if (!active) return;
    patch(active.id, { status: "closed", unread: 0 });
    push({ title: "Conversation resolved", description: `${active.id} closed. It reopens automatically if the customer replies.`, variant: "success" });
  };

  const counts = {
    all: threads.length,
    waiting: threads.filter((thread) => thread.status === "waiting").length,
    escalated: threads.filter((thread) => thread.status === "escalated").length,
    unread: threads.reduce((sum, thread) => sum + thread.unread, 0),
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[330px_minmax(0,1fr)]">
      <Card className="h-fit overflow-hidden">
        <div className="border-b border-border p-3">
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search conversations…" />
          <div className="mt-2 flex items-center justify-between gap-2">
            <Tabs
              value={statusFilter}
              onValueChange={setStatusFilter}
              size="sm"
              tabs={[
                { id: "all", label: "All", count: counts.all },
                { id: "waiting", label: "Waiting", count: counts.waiting },
                { id: "escalated", label: "Escalated", count: counts.escalated },
              ]}
            />
            <Badge tone="outline">{counts.unread} unread</Badge>
          </div>
        </div>
        <ul className="max-h-[660px] divide-y divide-border overflow-y-auto">
          {visible.length === 0 && (
            <li className="px-4 py-12 text-center">
              <Inbox className="mx-auto size-5 text-muted-2" />
              <p className="mt-2 text-[12px] font-medium">No conversations</p>
              <p className="mt-0.5 text-[11px] text-muted">Nothing matches this filter.</p>
            </li>
          )}
          {visible.map((thread) => (
            <li key={thread.id}>
              <button
                onClick={() => {
                  setActiveId(thread.id);
                  patch(thread.id, { unread: 0 });
                }}
                className={cn(
                  "flex w-full gap-2.5 px-3.5 py-3 text-left transition-colors",
                  active?.id === thread.id ? "bg-primary-soft/60" : "hover:bg-surface-2/60",
                )}
              >
                <span className="relative">
                  <Avatar name={thread.customerName} size={30} tone={thread.channel === "whatsapp" ? "success" : "primary"} />
                  {thread.unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground">
                      {thread.unread}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium">{thread.customerName}</span>
                    <span className="shrink-0 text-[9.5px] text-muted-2">{relativeTime(thread.lastMessageAt)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <span className="text-[9.5px] uppercase tracking-[0.05em] text-muted-2">{channelLabel[thread.channel]}</span>
                    <Badge tone={statusTone[thread.status]} className="px-1 py-0 text-[8.5px]">{statusLabel[thread.status]}</Badge>
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted">{thread.preview}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      {active ? (
        <div className="grid gap-4">
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  {active.customerName}
                  <Badge tone={statusTone[active.status]}>{statusLabel[active.status]}</Badge>
                </span>
              }
              subtitle={`${active.id} · ${channelLabel[active.channel]} · ${active.topic} · scored ${active.score}/100`}
              icon={<MessagesSquare className="size-4" />}
              actions={
                <>
                  <Button
                    size="xs"
                    variant="secondary"
                    icon={<Flag className="size-3" />}
                    onClick={() => {
                      patch(active.id, { status: "escalated" });
                      push({ title: "Escalated", description: `${active.id} assigned to the support lead. The AI stops replying.`, variant: "warning" });
                    }}
                  >
                    Escalate
                  </Button>
                  {active.status === "human" ? (
                    <Button size="xs" variant="secondary" onClick={handBack}>Hand back to AI</Button>
                  ) : (
                    <Button size="xs" variant="primary" icon={<UserRound className="size-3" />} onClick={takeOver}>
                      Take over
                    </Button>
                  )}
                </>
              }
            />
            <div className="max-h-[460px] space-y-3 overflow-y-auto bg-surface/40 px-4 py-4">
              {active.messages.map((message) => {
                if (message.authorType === "system") {
                  return (
                    <div key={message.id} className="flex justify-center">
                      <div className="max-w-[85%] rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-center">
                        <p className="text-[10.5px] text-muted">{message.body}</p>
                        <p className="mt-0.5 text-[9px] text-muted-2">{formatTime(message.at)}</p>
                      </div>
                    </div>
                  );
                }
                const inbound = message.direction === "in";
                return (
                  <div key={message.id} className={cn("flex gap-2", inbound ? "justify-start" : "justify-end")}>
                    {inbound && <Avatar name={active.customerName} size={24} />}
                    <div className={cn("max-w-[78%]")}>
                      <div
                        className={cn(
                          "rounded-xl border px-3 py-2",
                          inbound
                            ? "rounded-tl-sm border-border bg-card"
                            : message.authorType === "ai"
                              ? "rounded-tr-sm border-primary/20 bg-primary-soft"
                              : "rounded-tr-sm border-success/20 bg-success-soft/60",
                        )}
                      >
                        <p className="whitespace-pre-line text-[12px] leading-5 text-foreground">{message.body}</p>
                      </div>
                      <div className={cn("mt-0.5 flex items-center gap-1.5 px-1 text-[9.5px] text-muted-2", !inbound && "justify-end")}>
                        <span>{inbound ? message.author : message.authorType === "ai" ? "AI agent" : message.author}</span>
                        <span>·</span>
                        <span>{formatTime(message.at)}</span>
                        {message.meta && (
                          <>
                            <span>·</span>
                            <span className="truncate text-primary">{message.meta}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-border p-3">
              <Textarea
                value={composer}
                onChange={(event) => setComposer(event.target.value)}
                placeholder={`Reply on ${channelLabel[active.channel]}…`}
                className="min-h-20"
                aria-label="Message composer"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Button size="xs" variant="ghost" icon={<Sparkles className="size-3" />} onClick={suggest}>
                    Suggest reply
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setComposer(banglaReply)}>বাংলা</Button>
                  <Button size="xs" variant="ghost" onClick={() => setComposer(englishReply)}>English</Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="ghost" icon={<CircleCheck className="size-3.5" />} onClick={resolve}>
                    Resolve
                  </Button>
                  <Button size="sm" variant="primary" icon={<Send className="size-3.5" />} disabled={!composer.trim()} onClick={send}>
                    Send
                  </Button>
                </div>
              </div>
              <p className="mt-1.5 text-[9.5px] text-muted-2">
                Demo thread. Sending updates this browser only; in production the message goes through the official channel API
                with an audit trail.
              </p>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader title="Customer context" subtitle="What the agent knows before it replies." icon={<UserRound className="size-4" />} />
              <CardBody className="space-y-2">
                {customer ? (
                  <>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Phone</span><span className="font-mono text-[10.5px]">{formatPhone(customer.phone)}</span></div>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Location</span><span>{customer.location}</span></div>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Segment</span><span className="capitalize">{customer.segment.replace("_", " ")}</span></div>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Lifetime value</span><span className="tabular">৳{customer.lifetimeValueBdt.toLocaleString("en-IN")}</span></div>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Orders</span><span className="tabular">{customer.orders}</span></div>
                    <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Customer since</span><span>{new Date(customer.since).getFullYear()}</span></div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {customer.tags.map((tag) => <Badge key={tag} tone="outline">{tag}</Badge>)}
                    </div>
                  </>
                ) : (
                  <p className="text-[11.5px] text-muted">No CRM record linked yet. The agent captured details from the conversation.</p>
                )}
                <div className="mt-2 rounded-md border border-border bg-surface px-2.5 py-2 text-[10.5px] leading-4 text-muted">
                  Consent to contact: <span className="font-medium text-success">granted</span> · locale {customer?.locale ?? "bn"} · no
                  marketing opt-out recorded.
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Agent handling" subtitle="Who is answering, and under what limits." icon={<Headphones className="size-4" />} />
              <CardBody className="space-y-2.5">
                <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Assigned agent</span><span>{active.assignedAgent}</span></div>
                <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Human owner</span><span>{active.assignedHuman ?? "none"}</span></div>
                <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Sentiment</span><Badge tone={active.sentiment === "positive" ? "success" : active.sentiment === "negative" ? "danger" : "neutral"}>{active.sentiment}</Badge></div>
                <div className="flex items-center justify-between text-[11.5px]"><span className="text-muted">Last inbound</span><span>{relativeTime(active.lastMessageAt)}</span></div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10.5px]"><span className="text-muted">First-response SLA</span><span className="tabular text-success">met · 42s</span></div>
                  <Progress value={92} tone="success" height={5} />
                </div>
                <div className="flex flex-wrap gap-1">
                  {active.tags.map((tag) => <Badge key={tag} tone={tag === "complaint" ? "danger" : "outline"}>{tag}</Badge>)}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-muted-2">
                  <Lock className="size-3" /> Payment details are redacted from the transcript.
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Inbox className="size-5" />}
            title="No conversation selected"
            description="Pick a thread from the list, or clear the filters to see everything in this queue."
          />
        </Card>
      )}
    </div>
  );
}

export function InboxQueueSummary({ mode }: { mode: InboxMode }) {
  const threads = conversationsSeed.filter((conversation) => filterFor(mode, conversation));
  const waiting = threads.filter((thread) => thread.status === "waiting").length;
  const escalated = threads.filter((thread) => thread.status === "escalated").length;
  const ai = threads.filter((thread) => thread.status === "ai_handled").length;
  const avgMinutes = threads.length ? Math.round(threads.reduce((sum, thread) => sum + (100 - thread.score) / 4, 0) / threads.length) : 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Open threads", value: threads.length, hint: `${ai} handled end-to-end by AI`, icon: <Inbox className="size-3.5" /> },
        { label: "Waiting on a human", value: waiting, hint: "SLA 15 minutes", icon: <Search className="size-3.5" /> },
        { label: "Escalated", value: escalated, hint: escalated ? "Owning lead notified" : "Nothing burning", icon: <Flag className="size-3.5" /> },
        { label: "Avg. handle time", value: `${avgMinutes}m`, hint: "Across the selected queue", icon: <Check className="size-3.5" /> },
      ].map((item) => (
        <Card key={item.label} className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <span className="text-muted-2">{item.icon}</span>
          </div>
          <p className="mt-1.5 text-[22px] font-semibold tabular">{item.value}</p>
          <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
        </Card>
      ))}
    </div>
  );
}

export function InboxLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-muted-2">
      <span className="flex items-center gap-1"><StatusIcon status="success" /> resolved</span>
      <span className="flex items-center gap-1"><StatusIcon status="partial" /> waiting</span>
      <span className="flex items-center gap-1"><StatusIcon status="failed" /> escalated</span>
      <span className="ml-auto flex items-center gap-1"><SourceTag source="demo" /> fixtures</span>
      <span className="flex items-center gap-1"><ArrowRight className="size-3" /> replies are not sent</span>
    </div>
  );
}
