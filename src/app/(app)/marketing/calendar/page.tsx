"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Select } from "@/components/ui/form";
import { Modal, Sheet, Tabs } from "@/components/ui/overlay";
import { useAppStore, useToast } from "@/lib/store";
import { bestPostingTimes } from "@/lib/data/marketing";
import { formatDate, formatTime, relativeTime } from "@/lib/format";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import type { ContentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const platformTone: Record<ContentItem["platform"], string> = {
  facebook: "bg-primary/15 text-primary border-primary/25",
  instagram: "bg-accent/15 text-accent border-accent/25",
  both: "bg-success/15 text-success border-success/25",
};

export default function ContentCalendarPage() {
  const { content, approveContent, publishContent, addContent } = useAppStore();
  const { push } = useToast();
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [platform, setPlatform] = useState<"all" | ContentItem["platform"]>("all");
  const [status, setStatus] = useState<"all" | "scheduled" | "published" | "draft">("all");
  const [dayOpen, setDayOpen] = useState<Date | null>(null);
  const [selected, setSelected] = useState<ContentItem | null>(null);
  const [view, setView] = useState<"month" | "list">("month");

  const events = useMemo(() => {
    const list: { item: ContentItem; date: Date }[] = [];
    content.forEach((item) => {
      const iso = item.publishedAt ?? item.scheduledFor;
      if (!iso) return;
      if (platform !== "all" && item.platform !== platform) return;
      if (status !== "all") {
        if (status === "draft" && item.status !== "draft") return;
        if (status === "scheduled" && item.status !== "scheduled" && item.status !== "approved") return;
        if (status === "published" && item.status !== "published") return;
      }
      list.push({ item, date: new Date(iso) });
    });
    return list.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [content, platform, status]);

  const firstOfMonth = new Date(cursor.year, cursor.month, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - startOffset + 1;
    return day >= 1 && day <= daysInMonth ? new Date(cursor.year, cursor.month, day) : null;
  });

  const eventsFor = (date: Date) =>
    events.filter(
      (event) =>
        event.date.getFullYear() === date.getFullYear() &&
        event.date.getMonth() === date.getMonth() &&
        event.date.getDate() === date.getDate(),
    );

  const monthEvents = events.filter(
    (event) => event.date.getFullYear() === cursor.year && event.date.getMonth() === cursor.month,
  );

  const upcoming = events
    .filter((event) => event.date.getTime() >= Date.now() && event.item.publishedAt === undefined)
    .slice(0, 6);

  const shift = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const scheduleOn = (date: Date) => {
    const when = new Date(date);
    when.setHours(20, 0, 0, 0);
    const id = `CT-${Math.floor(3300 + Math.random() * 600)}`;
    addContent({
      id,
      title: "Unplanned slot — needs a brief",
      platform: "both",
      caption: "",
      hashtags: ["#RongdhonuInteriors"],
      mediaKind: "image",
      status: "draft",
      approval: "not_required",
      scheduledFor: when.toISOString(),
      agentSlug: "content-planner",
      category: "Unplanned",
      accent: "from-slate-500/20 to-slate-700/10",
    });
    setDayOpen(null);
    push({
      title: "Slot reserved",
      description: `${formatDate(when.toISOString(), { short: true })} at 8:00 pm BST. A draft was created — nothing will publish unapproved.`,
      variant: "success",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CalendarDays className="size-3" /> Marketing / calendar
          </>
        }
        title="Content calendar"
        description="A month at a glance, with the approvals and channel mix attached. Drag-free on purpose: every move is an explicit decision."
        meta={
          <>
            <Badge tone="primary" dot>{monthEvents.length} items this month</Badge>
            <Badge tone="outline">{events.filter((event) => event.item.status === "published").length} published</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Tabs
              value={view}
              onValueChange={setView}
              size="sm"
              tabs={[
                { id: "month", label: "Month" },
                { id: "list", label: "List" },
              ]}
            />
            <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={() => scheduleOn(new Date())}>
              Schedule a post
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Button size="icon" variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <h2 className="min-w-[150px] text-center text-[14px] font-semibold tracking-[-0.01em]">
                {MONTHS[cursor.month]} {cursor.year}
              </h2>
              <Button size="icon" variant="secondary" aria-label="Next month" onClick={() => shift(1)}>
                <ChevronRight className="size-4" />
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setCursor({ year: today.getFullYear(), month: today.getMonth() })}
              >
                Today
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Select value={platform} onChange={(event) => setPlatform(event.target.value as typeof platform)} aria-label="Platform filter" className="h-8 w-36 text-[12px]">
                <option value="all">All channels</option>
                <option value="both">Cross-posted</option>
                <option value="facebook">Facebook</option>
                <option value="instagram">Instagram</option>
              </Select>
              <Select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} aria-label="Status filter" className="h-8 w-32 text-[12px]">
                <option value="all">All statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </Select>
            </div>
          </div>

          {view === "month" ? (
            <div className="p-3">
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="px-1 py-1.5 text-center text-[10px] font-medium uppercase tracking-[0.08em] text-muted-2">
                    {day}
                  </div>
                ))}
                {cells.map((date, index) => {
                  if (!date) return <div key={`empty-${index}`} className="min-h-[92px] rounded-md bg-surface-2/20" />;
                  const dayEvents = eventsFor(date);
                  const isToday =
                    date.getDate() === today.getDate() &&
                    date.getMonth() === today.getMonth() &&
                    date.getFullYear() === today.getFullYear();
                  return (
                    <button
                      key={date.toISOString()}
                      onClick={() => setDayOpen(date)}
                      className={cn(
                        "group flex min-h-[92px] flex-col rounded-md border border-border/60 p-1.5 text-left transition-colors hover:border-border-strong hover:bg-surface-2/50",
                        isToday && "border-primary/40 bg-primary-soft/30",
                      )}
                    >
                      <span className={cn("mb-1 flex items-center justify-between text-[10.5px]", isToday ? "font-semibold text-primary" : "text-muted")}>
                        {date.getDate()}
                        {dayEvents.length > 0 && <span className="text-[9px] text-muted-2">{dayEvents.length}</span>}
                      </span>
                      <span className="flex flex-1 flex-col gap-0.5">
                        {dayEvents.slice(0, 2).map(({ item, date: when }) => (
                          <span
                            key={item.id}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelected(item);
                            }}
                            className={cn("truncate rounded border px-1 py-0.5 text-[9px] leading-3", platformTone[item.platform])}
                          >
                            {formatTime(when.toISOString())} {item.title}
                          </span>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="px-1 text-[9px] text-muted-2">+{dayEvents.length - 2} more</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-2 text-[10px] text-muted-2">
                <span className="flex items-center gap-1"><span className="size-2 rounded-sm border border-primary/25 bg-primary/15" /> Facebook</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-sm border border-accent/25 bg-accent/15" /> Instagram</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-sm border border-success/25 bg-success/15" /> Cross-posted</span>
                <span className="ml-auto">Times shown in Asia/Dhaka (BST)</span>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {monthEvents.length === 0 && <li className="px-4 py-10 text-center text-[12px] text-muted">Nothing in this month for the selected filters.</li>}
              {monthEvents.map(({ item, date }) => (
                <li key={`${item.id}-${date.toISOString()}`}>
                  <button onClick={() => setSelected(item)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/50">
                    <div className="w-16 shrink-0 text-center">
                      <p className="text-[15px] font-semibold tabular">{date.getDate()}</p>
                      <p className="text-[9.5px] uppercase tracking-[0.08em] text-muted-2">{WEEKDAYS[date.getDay()]}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium">{item.title}</p>
                      <p className="text-[10.5px] text-muted-2">
                        {formatTime(date.toISOString())} · {item.platform} · {item.category}
                      </p>
                    </div>
                    <Badge tone={item.status === "published" ? "success" : item.status === "scheduled" ? "primary" : "outline"}>{item.status}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Next up" subtitle="Scheduled and waiting." icon={<Clock className="size-4" />} />
            <CardBody className="space-y-2.5">
              {upcoming.length === 0 && <p className="text-[11.5px] text-muted">Nothing scheduled ahead.</p>}
              {upcoming.map(({ item, date }) => (
                <button key={item.id} onClick={() => setSelected(item)} className="w-full text-left">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-[11.5px] font-medium">{item.title}</p>
                    <span className={cn("mt-0.5 size-1.5 shrink-0 rounded-full", item.approval === "approved" ? "bg-success" : "bg-warning")} />
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-2">
                    {formatDate(date.toISOString(), { short: true })} · {formatTime(date.toISOString())} · {item.platform}
                  </p>
                </button>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Best posting times" subtitle="From 90 days of measured reach." icon={<Sparkles className="size-4" />} />
            <CardBody className="space-y-1.5">
              {bestPostingTimes.map((slot) => (
                <div key={slot.day} className="flex items-center gap-2">
                  <span className="w-8 text-[10.5px] text-muted-2">{slot.day}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${slot.score}%` }} />
                  </div>
                  <span className="w-16 text-right text-[10px] tabular text-muted">{slot.hour}</span>
                </div>
              ))}
              <p className="pt-1 text-[10px] text-muted-2">Thursday 9–11 pm is the strongest slot by 2.4×.</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Month health" />
            <CardBody className="space-y-2 text-[11px]">
              <div className="flex justify-between"><span className="text-muted">Planned slots</span><span className="tabular">{monthEvents.length}</span></div>
              <div className="flex justify-between"><span className="text-muted">Approved</span><span className="tabular">{monthEvents.filter((event) => event.item.approval === "approved").length}</span></div>
              <div className="flex justify-between"><span className="text-muted">Awaiting approval</span><span className="tabular">{monthEvents.filter((event) => event.item.approval === "pending").length}</span></div>
              <div className="flex justify-between"><span className="text-muted">Bangla captions</span><span className="tabular">{monthEvents.filter((event) => event.item.captionBn).length}</span></div>
              <div className="flex justify-between"><span className="text-muted">Gap days (no post)</span><span className="tabular">{Math.max(0, daysInMonth - new Set(monthEvents.map((event) => event.date.getDate())).size)}</span></div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="mt-4">
        <ProvenanceNote>
          Calendar slots come from seeded demo content. “Published” items are local fixtures, not Meta posts. Approving here changes
          only the demo state.
        </ProvenanceNote>
      </div>

      <Modal
        open={Boolean(dayOpen)}
        onClose={() => setDayOpen(null)}
        title={dayOpen ? formatDate(dayOpen.toISOString(), { short: false, time: false }) : "Day"}
        description="Everything scheduled for this day, in Asia/Dhaka time."
        footer={
          dayOpen && (
            <>
              <Button variant="ghost" size="sm" onClick={() => setDayOpen(null)}>Close</Button>
              <Button variant="primary" size="sm" icon={<Plus className="size-3.5" />} onClick={() => scheduleOn(dayOpen)}>
                Reserve 8:00 pm slot
              </Button>
            </>
          )
        }
      >
        {dayOpen && (
          <div className="space-y-2">
            {eventsFor(dayOpen).length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                <CalendarDays className="mx-auto size-5 text-muted-2" />
                <p className="mt-2 text-[12px] font-medium">No content planned</p>
                <p className="mt-0.5 text-[11px] text-muted">An empty day is allowed. Reserving a slot creates an unapproved draft.</p>
              </div>
            ) : (
              eventsFor(dayOpen).map(({ item, date }) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setSelected(item);
                    setDayOpen(null);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface p-2.5 text-left hover:border-border-strong"
                >
                  <span className={cn("rounded border px-1.5 py-0.5 text-[9.5px] capitalize", platformTone[item.platform])}>{item.platform}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium">{item.title}</span>
                    <span className="block text-[10px] text-muted-2">{formatTime(date.toISOString())} · {item.status}</span>
                  </span>
                  <ChevronRight className="size-3.5 text-muted-2" />
                </button>
              ))
            )}
          </div>
        )}
      </Modal>

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? "Post"}
        description={selected ? `${selected.id} · ${selected.category} · ${selected.mediaKind}` : undefined}
        footer={
          selected && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-muted-2">{selected.scheduledFor ? relativeTime(selected.scheduledFor) : "No slot"}</span>
              <div className="flex gap-2">
                {selected.approval !== "approved" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Check className="size-3.5" />}
                    onClick={() => {
                      approveContent(selected.id);
                      setSelected({ ...selected, approval: "approved", status: "scheduled" });
                      push({ title: "Approved", description: `${selected.id} can publish at its slot.`, variant: "success" });
                    }}
                  >
                    Approve
                  </Button>
                )}
                {selected.status !== "published" && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Send className="size-3.5" />}
                    onClick={() => {
                      approveContent(selected.id);
                      publishContent(selected.id);
                      setSelected({ ...selected, status: "published", approval: "approved" });
                      push({ title: "Marked as published", description: "Demo state only — no API call was made.", variant: "success" });
                    }}
                  >
                    Publish
                  </Button>
                )}
              </div>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className={cn("flex h-32 items-center justify-center rounded-lg bg-gradient-to-br", selected.accent)}>
              <Badge tone="outline">{selected.mediaKind} placeholder</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={selected.approval === "approved" ? "success" : selected.approval === "rejected" ? "danger" : "warning"}>
                approval: {selected.approval}
              </Badge>
              <Badge tone="outline">{selected.status}</Badge>
              <Badge tone="outline">{selected.platform}</Badge>
            </div>
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">English caption</p>
              <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-foreground">{selected.caption || "Not written yet."}</p>
            </div>
            {selected.captionBn && (
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">বাংলা ক্যাপশন</p>
                <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-foreground">{selected.captionBn}</p>
              </div>
            )}
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.07em] text-muted-2">Hashtags</p>
              <p className="mt-1 text-[11px] text-primary">{selected.hashtags.join(" ")}</p>
            </div>
            <dl className="text-[11.5px]">
              <div className="flex justify-between border-b border-border/60 py-2"><dt className="text-muted">Scheduled</dt><dd>{selected.scheduledFor ? formatDate(selected.scheduledFor, { time: true }) : "—"}</dd></div>
              <div className="flex justify-between border-b border-border/60 py-2"><dt className="text-muted">Author agent</dt><dd>{selected.agentSlug}</dd></div>
              <div className="flex justify-between border-b border-border/60 py-2"><dt className="text-muted">Reach</dt><dd className="tabular">{selected.metrics ? selected.metrics.reach.toLocaleString("en-IN") : "not published"}</dd></div>
            </dl>
          </div>
        )}
      </Sheet>
    </>
  );
}
