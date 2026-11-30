"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Image as ImageIcon,
  Languages,
  Plus,
  Send,
  Sparkles,
  SquarePen,
  Trash,
  TriangleExclamationPoint,
  Type,
  Video,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Separator } from "@/components/ui/primitives";
import { Field, Input, SearchInput, Select, Textarea } from "@/components/ui/form";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { useAppActions, useAppSelector, useToast } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import type { ContentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Draft {
  id: string;
  title: string;
  caption: string;
  captionBn: string;
  hashtags: string;
  platform: ContentItem["platform"];
  mediaKind: ContentItem["mediaKind"];
  category: string;
  accent: string;
  scheduledFor: string;
  isNew: boolean;
}

function toLocalInput(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromItem(item: ContentItem): Draft {
  return {
    id: item.id,
    title: item.title,
    caption: item.caption,
    captionBn: item.captionBn ?? "",
    hashtags: item.hashtags.join(" "),
    platform: item.platform,
    mediaKind: item.mediaKind,
    category: item.category,
    accent: item.accent,
    scheduledFor: toLocalInput(item.scheduledFor),
    isNew: false,
  };
}

const captionLibrary: Record<string, { en: string; bn: string }> = {
  Transformation: {
    en: "A 1,150 sqft Gulshan flat that now lives like 1,500. Three moves did most of the work: a mirrored entry, a floating console, and one continuous oak floor.\n\nSwipe for the before, then tell us which room you would keep.",
    bn: "গুলশানের ১,১৫০ স্কয়ার ফিটের একটি ফ্ল্যাট এখন ১,৫০০ এর মতো প্রশস্ত মনে হয়। তিনটি সিদ্ধান্তেই বেশিরভাগ কাজ হয়েছে: আয়নাযুক্ত প্রবেশপথ, ভাসমান কনসোল, আর একটানা ওক ফ্লোরিং।\n\nআগের ছবিটা দেখুন, তারপর বলুন কোন ঘরটি আপনি রাখতেন।",
  },
  Kitchen: {
    en: "Dhaka humidity is why we specify marine-grade plywood, not MDF, inside every kitchen carcass. It costs about 8% more and buys years of straight doors.\n\nSave this if you are planning a modular kitchen this winter.",
    bn: "ঢাকার আর্দ্রতার কারণে প্রতিটি কিচেন কেবিনেটের ভেতরে MDF নয়, মেরিন-গ্রেড প্লাইউড ব্যবহার করি। খরচ প্রায় ৮% বেশি, কিন্তু দরজা বছরের পর বছর সোজা থাকে।\n\nএই শীতে মডুলার কিচেন করবেন বলে ভাবলে সেভ করে রাখুন।",
  },
  "Client story": {
    en: "Farhana wanted a home that could host forty people for Eid and still feel quiet on a Tuesday morning. We built the seating to disappear into the wall.\n\nClient story 14 of 41 this year.",
    bn: "ফরহানা চেয়েছিলেন এমন একটি বাড়ি, যেখানে ঈদে চল্লিশ জন অতিথি আসতে পারবেন, আবার মঙ্গলবার সকালে ঘরটা শান্ত থাকবে। বসার জায়গাটা দেয়ালের ভেতরে লুকিয়ে রাখার ব্যবস্থা করেছি।\n\nএই বছরের ৪১টি বাড়ির মধ্যে ক্লায়েন্ট গল্প ১৪।",
  },
  Education: {
    en: "Five questions that save more money than any discount: who owns the site measurement, what happens if a board is delayed, who pays for the second site visit, what is excluded from the quote, and when does the warranty start.\n\nAsk all five before signing.",
    bn: "যেকোনো ছাড়ের চেয়ে বেশি টাকা বাঁচায় এই পাঁচটি প্রশ্ন: সাইট মেজারমেন্টের দায়িত্ব কার, বোর্ড দেরি হলে কী হবে, দ্বিতীয় সাইট ভিজিটের খরচ কে দেবে, কোটেশন থেকে কী বাদ আছে, আর ওয়ারেন্টি কবে থেকে শুরু।\n\nচুক্তির আগে পাঁচটিই জিজ্ঞেস করুন।",
  },
  Offer: {
    en: "We are opening two extra consultation slots in Agrabad this month. No discount, just earlier access to the design team.\n\nMessage us for the available times.",
    bn: "এই মাসে আগরাবাদে অতিরিক্ত দুটি কনসালটেশন স্লট খুলছি। কোনো ছাড় নয়, শুধু ডিজাইন টিমের সাথে আগে দেখা করার সুযোগ।\n\nসময় জানতে মেসেজ করুন।",
  },
};

const LANG_TABS = [
  { id: "en" as const, label: "English" },
  { id: "bn" as const, label: "বাংলা" },
];

const DraftQueueItem = memo(function DraftQueueItem({
  item,
  isSelected,
  onSelect,
}: {
  item: ContentItem;
  isSelected: boolean;
  onSelect: (item: ContentItem) => void;
}) {
  return (
    <li>
      <button
        onClick={() => onSelect(item)}
        className={cn(
          "w-full px-3 py-2.5 text-left transition-colors",
          isSelected ? "bg-primary-soft/60" : "hover:bg-surface-2/60",
        )}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              item.status === "published"
                ? "bg-success"
                : item.status === "scheduled"
                  ? "bg-primary"
                  : item.status === "in_review"
                    ? "bg-accent"
                    : item.status === "rejected"
                      ? "bg-danger"
                      : "bg-muted-2",
            )}
          />
          <span className="truncate text-[11.5px] font-medium">{item.title}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-2">
          <span className="capitalize">{item.platform}</span>
          <span>·</span>
          <span>{item.scheduledFor ? formatDate(item.scheduledFor, { short: true }) : "unscheduled"}</span>
        </div>
      </button>
    </li>
  );
});

export default function ContentStudioPage() {
  const content = useAppSelector((s) => s.content);
  const { updateContent, approveContent, scheduleContent, publishContent, addContent, deleteContent } = useAppActions();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [statusFilter, setStatusFilter] = useState<"all" | ContentItem["status"]>("all");
  const [lang, setLang] = useState<"en" | "bn">("en");
  const [draft, setDraft] = useState<Draft>(() => fromItem(content[0]));
  const deferredDraft = useDeferredValue(draft);
  const [generating, setGenerating] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const active = useMemo(() => content.find((item) => item.id === draft.id), [content, draft.id]);
  const pendingApprovalCount = useMemo(
    () => content.reduce((n, item) => n + (item.approval === "pending" ? 1 : 0), 0),
    [content],
  );

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return content.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [content, deferredQuery, statusFilter]);

  const select = useCallback((item: ContentItem) => {
    setDraft(fromItem(item));
    setLang(item.captionBn ? "bn" : "en");
  }, []);

  const createNew = () => {
    const id = `CT-${Math.floor(3200 + Math.random() * 700)}`;
    const now = new Date();
    now.setDate(now.getDate() + 2);
    now.setHours(20, 0, 0, 0);
    const item: ContentItem = {
      id,
      title: "Untitled draft",
      platform: "both",
      caption: "",
      captionBn: "",
      hashtags: ["#RongdhonuInteriors"],
      mediaKind: "image",
      status: "draft",
      approval: "not_required",
      scheduledFor: now.toISOString(),
      agentSlug: "ai-copywriter",
      category: "Transformation",
      accent: "bg-surface-3",
    };
    addContent(item);
    setDraft({ ...fromItem(item), isNew: true });
    setLang("en");
    push({ title: "New draft created", description: `${id} is open in the editor. Nothing will publish until you approve it.`, variant: "success" });
  };

  const save = (patch: Partial<ContentItem> = {}) => {
    const next = {
      title: draft.title,
      caption: draft.caption,
      captionBn: draft.captionBn,
      hashtags: draft.hashtags.split(/\s+/).filter(Boolean),
      platform: draft.platform,
      mediaKind: draft.mediaKind,
      category: draft.category,
      accent: draft.accent,
      scheduledFor: draft.scheduledFor ? new Date(draft.scheduledFor).toISOString() : undefined,
      ...patch,
    };
    updateContent(draft.id, next);
    setDraft({ ...draft, isNew: false });
    push({ title: "Draft saved", description: `${draft.id} · ${draft.title}.`, variant: "success" });
  };

  const generate = () => {
    setGenerating(true);
    const key = draft.category in captionLibrary ? draft.category : "Transformation";
    window.setTimeout(() => {
      const generated = captionLibrary[key];
      setDraft((prev) => ({
        ...prev,
        caption: generated.en,
        captionBn: generated.bn,
        title: prev.title === "Untitled draft" ? `${key} — ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}` : prev.title,
      }));
      setGenerating(false);
      push({ title: "Two caption variants drafted", description: "English and Bangla, grounded in the brand voice guide. Edit before saving.", variant: "success" });
    }, 700);
  };

  const checks = useMemo(
    () => [
      {
        label: "No discount-led hook",
        pass: !/discount|ছাড়|off\b|TK off/i.test(`${deferredDraft.caption} ${deferredDraft.captionBn}`),
        detail: "Brand policy CP-4 forbids price-led openings.",
      },
      {
        label: "Client permission recorded",
        pass: deferredDraft.category !== "Client story" || Boolean(active?.approval === "approved"),
        detail: "Client stories need written photo permission before approval.",
      },
      {
        label: "Both languages present",
        pass: Boolean(deferredDraft.caption.trim() && deferredDraft.captionBn.trim()),
        detail: "Bangla and English are both customer-facing languages.",
      },
      {
        label: "Within channel limits",
        pass: deferredDraft.caption.length <= 2200,
        detail: `${deferredDraft.caption.length} / 2,200 characters (Instagram).`,
      },
    ],
    [deferredDraft.caption, deferredDraft.captionBn, deferredDraft.category, active?.approval],
  );
  const blocked = checks.some((check) => !check.pass);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="size-3" /> Marketing / content studio
          </>
        }
        title="Content studio"
        description="Plan, write and approve in one place. Every caption is grounded in the knowledge base, drafts both languages, and stops at a human before publishing."
        meta={
          <>
            <Badge tone="primary" dot>AI Copywriter ready</Badge>
            <SourceTag source="demo" />
            <span className="text-[11px] text-muted-2">{content.length} items · {pendingApprovalCount} awaiting approval</span>
          </>
        }
        actions={
          <>
            <Link href="/marketing/queue">
              <Button size="sm" variant="secondary" icon={<Send className="size-3.5" />}>
                Publishing queue
              </Button>
            </Link>
            <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={createNew}>
              New post
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_340px]">
        {/* ------------------------------------------------------------ queue */}
        <Card className="h-fit overflow-hidden">
          <div className="border-b border-border p-3">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search drafts…" />
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
              aria-label="Filter by status"
              className="mt-2 h-8 text-[12px]"
            >
              <option value="all">All statuses</option>
              <option value="draft">Drafts</option>
              <option value="in_review">In review</option>
              <option value="approved">Approved</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>
          <ul className="max-h-[640px] divide-y divide-border overflow-y-auto">
            {filtered.length === 0 && (
              <li className="px-3 py-10 text-center text-[11px] text-muted">No content matches this filter.</li>
            )}
            {filtered.map((item) => (
              <DraftQueueItem key={item.id} item={item} isSelected={draft.id === item.id} onSelect={select} />
            ))}
          </ul>
        </Card>

        {/* ----------------------------------------------------------- editor */}
        <Card className="h-fit">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <SquarePen className="size-3.5 text-muted" />
                {draft.isNew ? "New draft" : draft.id}
              </span>
            }
            subtitle={active ? `${active.status.replace("_", " ")} · approval ${active.approval.replace("_", " ")}` : "Not yet saved"}
            actions={
              <div className="flex items-center gap-1.5">
                <Button size="xs" variant="ghost" icon={<Trash className="size-3" />} onClick={() => setDeleteOpen(true)}>
                  Discard
                </Button>
                <Button size="xs" variant="secondary" onClick={() => save()}>
                  Save draft
                </Button>
              </div>
            }
          />
          <CardBody className="space-y-4">
            <Field label="Working title" hint="Internal only — never shown to customers.">
              <Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </Field>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Tabs value={lang} onValueChange={setLang} size="sm" tabs={LANG_TABS} />
                <Badge tone="outline"><Languages className="size-2.5" /> bilingual</Badge>
              </div>
              <Button size="xs" variant="ghost" icon={<Sparkles className="size-3" />} loading={generating} onClick={generate}>
                {generating ? "Drafting…" : "Generate captions"}
              </Button>
            </div>

            {lang === "en" ? (
              <Field
                label="Caption — English"
                hint={`${draft.caption.length.toLocaleString("en-IN")} characters · Instagram limit 2,200`}
                error={draft.caption.length > 2200 ? "Over the Instagram caption limit." : undefined}
              >
                <Textarea
                  value={draft.caption}
                  onChange={(event) => setDraft({ ...draft, caption: event.target.value })}
                  className="min-h-44"
                  placeholder="Write the English caption, or generate a grounded draft."
                />
              </Field>
            ) : (
              <Field label="ক্যাপশন — বাংলা" hint="বাংলা ক্যাপশন সরাসরি লেখা হয়, মেশিন অনুবাদ নয়।">
                <Textarea
                  value={draft.captionBn}
                  onChange={(event) => setDraft({ ...draft, captionBn: event.target.value })}
                  className="min-h-44"
                  placeholder="বাংলা ক্যাপশন লিখুন অথবা ড্রাফট তৈরি করুন।"
                />
              </Field>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Platform">
                <Select value={draft.platform} onChange={(event) => setDraft({ ...draft, platform: event.target.value as Draft["platform"] })}>
                  <option value="both">Facebook + Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                </Select>
              </Field>
              <Field label="Format">
                <Select value={draft.mediaKind} onChange={(event) => setDraft({ ...draft, mediaKind: event.target.value as Draft["mediaKind"] })}>
                  <option value="image">Single image</option>
                  <option value="carousel">Carousel</option>
                  <option value="video">Short video</option>
                  <option value="text">Text only</option>
                </Select>
              </Field>
              <Field label="Theme">
                <Select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                  {Object.keys(captionLibrary).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Hashtags" hint="Space-separated. Three to five perform best.">
                <Input value={draft.hashtags} onChange={(event) => setDraft({ ...draft, hashtags: event.target.value })} />
              </Field>
              <Field label="Scheduled for (BST)">
                <Input
                  type="datetime-local"
                  value={draft.scheduledFor}
                  onChange={(event) => setDraft({ ...draft, scheduledFor: event.target.value })}
                />
              </Field>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[11px] font-medium">Media</p>
              <div className="mt-2 flex items-center gap-3">
                <div className={cn("flex h-16 w-24 items-center justify-center rounded-md", draft.accent)}>
                  {draft.mediaKind === "video" ? (
                    <Video className="size-5 text-foreground/50" />
                  ) : draft.mediaKind === "text" ? (
                    <Type className="size-5 text-foreground/50" />
                  ) : (
                    <ImageIcon className="size-5 text-foreground/50" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11.5px] text-muted">
                    {draft.mediaKind === "carousel" ? "4 images" : draft.mediaKind === "video" ? "1 video · 0:24" : draft.mediaKind === "text" ? "No media" : "1 image"}
                  </p>
                  <p className="text-[10.5px] text-muted-2">Generated assets are drafts and are never posted automatically.</p>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="mt-1 px-0"
                    onClick={() => push({ title: "Asset picker", description: "In production this opens the tenant media library. Demo workspace has no uploaded assets.", variant: "info" })}
                  >
                    Replace media
                  </Button>
                </div>
              </div>
            </div>

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10.5px] text-muted-2">
                <Clock className="size-3" />
                {draft.scheduledFor ? formatDate(new Date(draft.scheduledFor).toISOString(), { time: true }) : "No slot selected"}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPublishOpen(true)}
                  disabled={!draft.caption || blocked}
                >
                  Publish now
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={blocked}
                  onClick={() => {
                    save({ status: "in_review", approval: "pending" });
                    setPublishOpen(false);
                    push({ title: "Sent for approval", description: `${draft.id} is now in your approvals queue. Nothing is scheduled until you approve.`, variant: "info" });
                  }}
                >
                  Request approval
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Check className="size-3.5" />}
                  disabled={blocked}
                  onClick={() => {
                    save({ status: "scheduled", approval: "approved" });
                    approveContent(draft.id);
                    if (draft.scheduledFor) scheduleContent(draft.id, new Date(draft.scheduledFor).toISOString());
                    push({ title: "Approved and scheduled", description: `${draft.id} will publish at the selected slot. You can pause it from the queue.`, variant: "success" });
                  }}
                >
                  Approve & schedule
                </Button>
              </div>
            </div>
            {blocked && (
              <p className="flex items-center gap-1.5 text-[10.5px] text-warning">
                <TriangleExclamationPoint className="size-3" />
                Resolve the guardrail checks on the right before approval.
              </p>
            )}
          </CardBody>
        </Card>

        {/* ---------------------------------------------------------- preview */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="Live preview" subtitle="Approximate channel rendering." icon={<ImageIcon className="size-4" />} actions={<SourceTag source="simulated" />} />
            <CardBody className="p-3">
              <div className="overflow-hidden rounded-lg border border-border bg-surface">
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-[9px] font-medium text-primary">RI</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-medium">Rongdhonu Interiors</p>
                    <p className="text-[9.5px] text-muted-2">
                      {draft.platform === "instagram" ? "Instagram" : "Facebook"} · Sponsored
                    </p>
                  </div>
                </div>
                <div className={cn("flex aspect-[4/3] items-center justify-center", draft.accent)}>
                  <span className="rounded-md bg-black/25 px-2 py-1 text-[9px] text-white/80">
                    {draft.mediaKind} placeholder
                  </span>
                </div>
                <div className="p-3">
                  <p className="whitespace-pre-line text-[11px] leading-4 text-foreground">
                    {(lang === "bn" ? draft.captionBn : draft.caption) || "Captions will appear here as you write them."}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-primary">{draft.hashtags}</p>
                  <div className="mt-2 flex items-center gap-3 border-t border-border pt-2 text-[10px] text-muted-2">
                    <span>♥ Like</span>
                    <span>Comment</span>
                    <span>↗ Share</span>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-muted-2">
                Rendering is indicative. Meta crops and truncates differently per surface and device.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Guardrails" subtitle="Evaluated on the unsaved draft." icon={<Check className="size-4" />} />
            <CardBody className="space-y-2.5">
              {checks.map((check) => (
                <div key={check.label} className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                      check.pass ? "border-success/25 bg-success-soft text-success" : "border-warning/25 bg-warning-soft text-warning",
                    )}
                  >
                    {check.pass ? <Check className="size-2.5" /> : <TriangleExclamationPoint className="size-2.5" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium">{check.label}</p>
                    <p className="text-[10px] leading-4 text-muted-2">{check.detail}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Publishing history" subtitle="This item." />
            <CardBody className="space-y-2">
              {[
                { label: "Draft created", value: draft.isNew ? "just now" : "6 days ago" },
                { label: "Last edited", value: draft.isNew ? "just now" : "2 hours ago" },
                { label: "Approval", value: active?.approval ?? "not requested" },
                { label: "Scheduled", value: draft.scheduledFor ? formatDate(new Date(draft.scheduledFor).toISOString(), { short: true }) : "—" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted">{row.label}</span>
                  <span className="text-foreground">{row.value}</span>
                </div>
              ))}
              <Link href="/approvals" className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                Open approvals <ArrowRight className="size-3" />
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="mt-4">
        <ProvenanceNote>
          The studio runs entirely against local demo fixtures. “Generate captions” uses a fixed template library, not a live model
          call; scheduling updates browser state and sends nothing to Meta.
        </ProvenanceNote>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteContent(draft.id);
          const next = content.find((item) => item.id !== draft.id);
          if (next) setDraft(fromItem(next));
          push({ title: "Draft discarded", description: `${draft.id} removed.`, variant: "info" });
        }}
        title="Discard this draft?"
        description={`${draft.title} will be removed from the content list. Published posts are never deleted from the channel.`}
        confirmLabel="Discard draft"
        destructive
      />

      <ConfirmDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onConfirm={() => {
          approveContent(draft.id);
          publishContent(draft.id);
          push({ title: "Marked as published", description: `${draft.id} updated locally. No request was sent to Meta.`, variant: "success" });
        }}
        title="Publish now?"
        description="This marks the item as published."
        confirmLabel="Publish"
      />
    </>
  );
}
