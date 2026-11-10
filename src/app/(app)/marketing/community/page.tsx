"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  Flag,
  Heart,
  MessageCircle,
  MessagesSquare,
  Send,
  ShieldCheck,
  Sparkles,
  TriangleExclamationPoint,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { SearchInput, Switch, Textarea } from "@/components/ui/form";
import { Tabs } from "@/components/ui/overlay";
import { useToast } from "@/lib/store";
import { communityComments, communityStats } from "@/lib/data/marketing";
import { formatNumber, relativeTime } from "@/lib/format";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { cn } from "@/lib/utils";

interface Comment {
  id: string;
  post: string;
  author: string;
  body: string;
  sentiment: "positive" | "neutral" | "negative";
  status: string;
  likes: number;
  at: string;
  reply: string;
  agent: string;
  localStatus: string;
}

const statusTone: Record<string, "success" | "warning" | "danger" | "neutral" | "primary"> = {
  replied: "success",
  pending: "warning",
  escalated: "danger",
  hidden: "neutral",
};

export default function CommunityPage() {
  const { push } = useToast();
  const [comments, setComments] = useState<Comment[]>(() =>
    communityComments.map((comment): Comment => ({ ...comment, localStatus: comment.status })),
  );
  const [tab, setTab] = useState<"all" | "pending" | "escalated" | "hidden">("all");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(communityComments[0].id);
  const [reply, setReply] = useState("");
  const [rules, setRules] = useState({ autoReply: true, hideSpam: true, escalateNegative: true, pricingApproval: true });

  const active = comments.find((comment) => comment.id === activeId) ?? comments[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return comments.filter((comment) => {
      if (tab !== "all" && comment.localStatus !== tab) return false;
      if (!q) return true;
      return (
        comment.author.toLowerCase().includes(q) ||
        comment.body.toLowerCase().includes(q) ||
        comment.post.toLowerCase().includes(q)
      );
    });
  }, [comments, tab, query]);

  const update = (id: string, patch: Partial<Comment>) => {
    setComments((prev) => prev.map((comment) => (comment.id === id ? { ...comment, ...patch } : comment)));
  };

  const sendReply = () => {
    if (!active || !reply.trim()) return;
    update(active.id, { reply: reply.trim(), localStatus: "replied" });
    push({
      title: "Reply queued",
      description: `${active.id} · ${active.author}. In production this posts through the official comment API after the policy check.`,
      variant: "success",
    });
    setReply("");
  };

  const counts = {
    all: comments.length,
    pending: comments.filter((comment) => comment.localStatus === "pending").length,
    escalated: comments.filter((comment) => comment.localStatus === "escalated").length,
    hidden: comments.filter((comment) => comment.localStatus === "hidden").length,
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <MessagesSquare className="size-3" /> Marketing / community
          </>
        }
        title="Community"
        description="Comments are a support queue in disguise. The agents answer factual questions, hide spam, and escalate anything that smells like a reputation risk."
        meta={
          <>
            <Badge tone="success" dot>{communityStats.repliedByAi} replied by AI this week</Badge>
            <Badge tone="warning">{counts.escalated} escalated</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<ShieldCheck className="size-3.5" />}
            onClick={() => push({ title: "Moderation policy", description: "Policy CP-2: hide spam, never delete criticism, escalate delivery complaints within 15 minutes.", variant: "info" })}
          >
            Moderation policy
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Comments this week", value: formatNumber(communityStats.commentsThisWeek), hint: "Across 12 posts" },
          { label: "Replied by AI", value: `${communityStats.repliedByAi}`, hint: `Avg ${communityStats.avgReplyMinutes} min first reply` },
          { label: "Spam hidden", value: String(communityStats.hiddenSpam), hint: "Policy CP-2, all logged" },
          { label: "Sentiment score", value: `${communityStats.sentimentScore}/100`, hint: "Negative cluster is project delays" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[22px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card>
          <CardHeader
            title="Comment inbox"
            subtitle="Newest first. The AI reply is a draft until it is sent."
            actions={
              <Tabs
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { id: "all", label: "All", count: counts.all },
                  { id: "pending", label: "Pending", count: counts.pending },
                  { id: "escalated", label: "Escalated", count: counts.escalated },
                  { id: "hidden", label: "Hidden", count: counts.hidden },
                ]}
              />
            }
          />
          <div className="border-b border-border px-4 py-2.5">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search comments, authors or posts…" className="w-full sm:w-80" />
          </div>
          <ul className="divide-y divide-border">
            {filtered.length === 0 && <li className="px-4 py-12 text-center text-[12px] text-muted">No comments match this view.</li>}
            {filtered.map((comment) => (
              <li key={comment.id}>
                <button
                  onClick={() => {
                    setActiveId(comment.id);
                    setReply(comment.reply);
                  }}
                  className={cn(
                    "flex w-full gap-3 px-4 py-3 text-left transition-colors",
                    active.id === comment.id ? "bg-primary-soft/50" : "hover:bg-surface-2/50",
                  )}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-[10px] font-semibold">
                    {comment.author.split(" ").map((part) => part[0]).slice(0, 2).join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-medium">{comment.author}</span>
                      <span className="text-[10px] text-muted-2">on “{comment.post}”</span>
                      <Badge tone={statusTone[comment.localStatus]}>{comment.localStatus}</Badge>
                      <span className="ml-auto text-[10px] text-muted-2">{relativeTime(comment.at)}</span>
                    </span>
                    <span className="mt-1 block line-clamp-2 text-[11.5px] leading-4 text-muted">{comment.body}</span>
                    {comment.reply && (
                      <span className="mt-1 flex items-start gap-1 text-[10.5px] leading-4 text-primary">
                        <Send className="mt-0.5 size-2.5 shrink-0" />
                        <span className="line-clamp-1">{comment.reply}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title={active.author}
              subtitle={`${active.id} · ${active.post}`}
              icon={<MessageCircle className="size-4" />}
              actions={<Badge tone={active.sentiment === "positive" ? "success" : active.sentiment === "negative" ? "danger" : "neutral"}>{active.sentiment}</Badge>}
            />
            <CardBody className="space-y-3">
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[12px] leading-5">{active.body}</p>
                <div className="mt-2 flex items-center gap-3 text-[10px] text-muted-2">
                  <span className="flex items-center gap-1"><Heart className="size-3" /> {active.likes}</span>
                  <span>{relativeTime(active.at)}</span>
                  <span className="ml-auto">{active.agent}</span>
                </div>
              </div>

              {active.reply && (
                <div className="rounded-lg border border-primary/20 bg-primary-soft/40 p-3">
                  <p className="text-[10px] uppercase tracking-[0.07em] text-primary">Existing reply</p>
                  <p className="mt-1 text-[11.5px] leading-5">{active.reply}</p>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[11px] font-medium">Reply as Rongdhonu</p>
                <Textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  className="min-h-24"
                  placeholder="Write a grounded reply, in the commenter's language."
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button size="xs" variant="ghost" onClick={() => setReply("ধন্যবাদ! বিস্তারিত তথ্য ইনবক্সে পাঠিয়ে দিয়েছি।")}>
                    Bangla template
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setReply("Thanks for asking — we have sent the details to your inbox.")}>
                    English template
                  </Button>
                  <Button size="xs" variant="ghost" icon={<Sparkles className="size-3" />} onClick={() => setReply("প্রশ্নটির উত্তর আমাদের সার্ভিস ক্যাটালগে আছে। নির্দিষ্ট স্কোপ জানালে আনুমানিক খরচ জানাতে পারি।")}>
                    Ask for scope
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" icon={<Send className="size-3.5" />} disabled={!reply.trim()} onClick={sendReply}>
                  Send reply
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Flag className="size-3.5" />}
                  onClick={() => {
                    update(active.id, { localStatus: "escalated" });
                    push({ title: "Escalated to Nabila Karim", description: `${active.id} is now a support escalation. SLA: first response within 15 minutes.`, variant: "warning" });
                  }}
                >
                  Escalate
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Ban className="size-3.5" />}
                  onClick={() => {
                    update(active.id, { localStatus: "hidden" });
                    push({ title: "Hidden as spam", description: "Only spam is hidden. Criticism stays public unless it breaks community rules.", variant: "info" });
                  }}
                >
                  Hide
                </Button>
              </div>
              <p className="text-[10px] leading-4 text-muted-2">
                Replies are screened for pricing claims and personal data before sending. Nothing is posted from this demo.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Automation rules" subtitle="Applied before a human sees the comment." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-3">
              <Switch checked={rules.autoReply} onCheckedChange={(value) => setRules({ ...rules, autoReply: value })} label="Auto-reply to factual questions" description="Only when confidence is above 0.85 and a source chunk is cited." />
              <Switch checked={rules.hideSpam} onCheckedChange={(value) => setRules({ ...rules, hideSpam: value })} label="Hide spam automatically" description="Policy CP-2. Every hide is logged with the matched rule." />
              <Switch checked={rules.escalateNegative} onCheckedChange={(value) => setRules({ ...rules, escalateNegative: value })} label="Escalate negative threads" description="Delivery delays, quality complaints and legal threats go to a human." />
              <Switch checked={rules.pricingApproval} onCheckedChange={(value) => setRules({ ...rules, pricingApproval: value })} label="Require approval for pricing replies" description="Any comment mentioning cost, discount or quote." />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Response SLA" subtitle="Comment first-response, last 7 days." />
            <CardBody className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Within 15 minutes</span><span className="tabular">82%</span></div>
                <Progress value={82} tone="success" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Within 1 hour</span><span className="tabular">96%</span></div>
                <Progress value={96} tone="primary" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-muted">Unanswered &gt; 4 hours</span><span className="tabular text-warning">3</span></div>
                <Progress value={4} tone="warning" />
              </div>
              <div className="flex items-start gap-2 rounded-md border border-danger/20 bg-danger-soft/30 p-2.5 text-[10.5px] leading-4 text-muted">
                <TriangleExclamationPoint className="mt-0.5 size-3 shrink-0 text-danger" />
                <span><span className="font-medium text-foreground">Reputation cluster:</span> 3 comments about the Khulshi delivery delay. A drafted response is waiting in approvals.</span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        Comment fixtures only. The AI replies shown are pre-written drafts; no text is sent to Facebook or Instagram from this demo.
      </ProvenanceNote>
    </>
  );
}
