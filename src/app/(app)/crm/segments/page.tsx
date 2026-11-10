"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Plus, Sparkles, Target, Trash, Users } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button, Progress } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlay";
import { Field, Input, Select } from "@/components/ui/form";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useToast } from "@/lib/store";
import { customersSeed } from "@/lib/data/crm";
import { segmentMeta } from "../page";
import { formatBdt } from "@/lib/format";
import type { Customer } from "@/lib/types";

interface SegmentRow {
  id: string;
  key: Customer["segment"] | "custom";
  name: string;
  blurb: string;
  tone: "success" | "primary" | "warning" | "danger" | "neutral";
  entry: string;
  exit: string;
  action: string;
  custom?: boolean;
}

const builtIn: SegmentRow[] = [
  {
    id: "SEG-HV",
    key: "high_value",
    name: "High value",
    blurb: "Lifetime value above ৳25 lakh, positive sentiment.",
    tone: "success",
    entry: "Lifetime value > ৳25,00,000 AND sentiment ≠ negative",
    exit: "No paid project in 12 months",
    action: "Assign a named owner; premium portfolio follow-up",
  },
  {
    id: "SEG-RP",
    key: "repeat",
    name: "Repeat",
    blurb: "Two or more paid projects delivered.",
    tone: "primary",
    entry: "Completed projects ≥ 2",
    exit: "9 months without contact",
    action: "Referral ask and loyalty discount offer",
  },
  {
    id: "SEG-AR",
    key: "at_risk",
    name: "At risk",
    blurb: "Negative sentiment or an open complaint.",
    tone: "warning",
    entry: "Sentiment = negative OR open complaint exists",
    exit: "Complaint closed and sentiment recovers",
    action: "Escalate to Support Lead within 24 hours",
  },
  {
    id: "SEG-NW",
    key: "new",
    name: "New",
    blurb: "Joined in the last 90 days.",
    tone: "neutral",
    entry: "First contact within 90 days",
    exit: "First project signed or 90 days elapse",
    action: "Onboarding sequence in the preferred language",
  },
  {
    id: "SEG-DR",
    key: "dormant",
    name: "Dormant",
    blurb: "No contact for nine months.",
    tone: "danger",
    entry: "Last touch > 9 months ago",
    exit: "Any inbound reply",
    action: "Single win-back message, then suppress",
  },
];

export default function CrmSegmentsPage() {
  const router = useRouter();
  const { push } = useToast();
  const [custom, setCustom] = useState<SegmentRow[]>([]);
  const [open, setOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SegmentRow | null>(null);

  const [form, setForm] = useState({ name: "", minValue: "0", tag: "", sentiment: "any", locale: "any" });
  const [error, setError] = useState("");

  const all = [...builtIn, ...custom];

  const countFor = (row: SegmentRow) =>
    row.custom ? 0 : customersSeed.filter((customer) => customer.segment === row.key).length;

  const totalValue = useMemo(
    () => customersSeed.reduce((sum, customer) => sum + customer.lifetimeValueBdt, 0),
    [],
  );

  const create = () => {
    const name = form.name.trim();
    if (!name) {
      setError("Give the segment a name.");
      return;
    }
    const matches = customersSeed.filter((customer) => {
      if (Number(form.minValue) > 0 && customer.lifetimeValueBdt < Number(form.minValue)) return false;
      if (form.tag && !customer.tags.includes(form.tag)) return false;
      if (form.sentiment !== "any" && customer.sentiment !== form.sentiment) return false;
      if (form.locale !== "any" && customer.locale !== form.locale) return false;
      return true;
    });
    const row: SegmentRow = {
      id: `SEG-C${custom.length + 1}`,
      key: "custom",
      name,
      blurb: `Custom rule · ${matches.length} matching customers`,
      tone: "primary",
      entry: [
        form.minValue !== "0" && `Lifetime value ≥ ${formatBdt(Number(form.minValue), { compact: true })}`,
        form.tag && `Tag includes “${form.tag}”`,
        form.sentiment !== "any" && `Sentiment = ${form.sentiment}`,
        form.locale !== "any" && `Language = ${form.locale}`,
      ]
        .filter(Boolean)
        .join(" AND ") || "All customers",
      exit: "Manually refreshed",
      action: "Recompute after every interaction",
      custom: true,
    };
    setCustom((prev) => [...prev, row]);
    setOpen(false);
    setForm({ name: "", minValue: "0", tag: "", sentiment: "any", locale: "any" });
    setError("");
    push({ title: "Segment created", description: `${name} matched ${matches.length} customers.`, variant: "success" });
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Layers className="size-3" /> CRM / segments
          </>
        }
        title="Segments"
        description="Rules the agents evaluate after every interaction. A segment decides who gets a premium follow-up, who gets a win-back, and who must not be contacted again."
        meta={
          <>
            <Badge tone="primary">{all.length} segments</Badge>
            <Badge tone="outline">{customersSeed.length} customers evaluated</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={() => setOpen(true)}>
            Create segment
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {all.map((row) => {
          const members = row.custom ? [] : customersSeed.filter((customer) => customer.segment === row.key);
          const count = row.custom ? 0 : members.length;
          const value = members.reduce((sum, customer) => sum + customer.lifetimeValueBdt, 0);
          return (
            <Card key={row.id} className="flex flex-col">
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    {row.name}
                    <Badge tone={row.tone}>{row.key === "custom" ? "custom" : segmentMeta[row.key as Customer["segment"]].label}</Badge>
                    {row.custom && <Badge tone="outline">yours</Badge>}
                  </span>
                }
                subtitle={row.blurb}
                icon={<Target className="size-4" />}
                actions={
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => router.push("/crm/profiles")}>
                      View
                    </Button>
                    {row.custom && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash className="size-3.5" />}
                        onClick={() => setPendingDelete(row)}
                        className="text-danger"
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                }
              />
              <CardBody className="space-y-3">
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-2/40 p-2.5 text-center">
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Customers</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular">{row.custom ? "—" : countFor(row)}</p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Combined value</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular">
                      {row.custom ? "—" : formatBdt(value, { compact: true })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Share</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular">
                      {row.custom ? "—" : `${((value / totalValue) * 100).toFixed(0)}%`}
                    </p>
                  </div>
                </div>

                {!row.custom && (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted-2">
                      <span>Share of customer value</span>
                      <span className="tabular">{formatBdt(value, { compact: true })}</span>
                    </div>
                    <Progress value={(value / totalValue) * 100} height={4} tone={row.tone === "danger" ? "danger" : row.tone === "warning" ? "warning" : "primary"} />
                  </div>
                )}

                <div className="space-y-2 text-[11.5px]">
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Entry rule</p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-foreground">{row.entry}</p>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Exit rule</p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-foreground">{row.exit}</p>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Agent action</p>
                    <p className="mt-0.5 text-[11px] text-foreground">{row.action}</p>
                  </div>
                </div>

                {!row.custom && members.length > 0 && (
                  <div className="flex items-center gap-1.5 border-t border-border pt-3">
                    <div className="flex -space-x-2">
                      {members.slice(0, 5).map((member) => (
                        <Avatar key={member.id} name={member.name} size={26} className="ring-2 ring-card" />
                      ))}
                    </div>
                    {members.length > 5 && (
                      <span className="text-[10.5px] text-muted-2">+{members.length - 5} more</span>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4">
        <CardHeader title="How evaluation works" subtitle="Segments are computed, not hand-tagged." icon={<Sparkles className="size-4" />} />
        <CardBody>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { step: "1", title: "Ingest", detail: "Every message, call and project update updates the customer record." },
              { step: "2", title: "Evaluate", detail: "Each rule runs in order; a customer may belong to several segments." },
              { step: "3", title: "Act", detail: "Membership triggers the enrolled agent, within your autonomy settings." },
            ].map((item) => (
              <div key={item.step} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-[12px] font-semibold text-primary">
                  {item.step}
                </span>
                <div>
                  <p className="text-[12.5px] font-medium">{item.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Members by segment" subtitle="Click a customer to open their profile." icon={<Users className="size-4" />} />
        <CardBody className="flex flex-wrap gap-2">
          {customersSeed.map((customer) => (
            <button
              key={customer.id}
              onClick={() => router.push(`/crm/profiles/${customer.id}`)}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-left transition-colors hover:border-border-strong hover:bg-card-hover"
            >
              <Avatar name={customer.name} size={22} tone={customer.segment === "high_value" ? "success" : "primary"} />
              <span className="text-[11.5px]">{customer.name}</span>
              <Badge tone={segmentMeta[customer.segment].tone} className="px-1.5 py-0 text-[9.5px]">
                {segmentMeta[customer.segment].label}
              </Badge>
            </button>
          ))}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Segment rules and membership are demo fixtures. Creating a segment here filters the seeded customer list in your
        browser only; it does not change any production system.
      </ProvenanceNote>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create a segment"
        description="Combine the rules below. The match count updates when you save."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={create}>
              Create segment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Segment name" required error={error}>
            <Input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="e.g. Chattogram premium enquiries"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum lifetime value" hint="In BDT. Leave 0 for any value.">
              <Select value={form.minValue} onChange={(event) => setForm((prev) => ({ ...prev, minValue: event.target.value }))}>
                <option value="0">Any value</option>
                <option value="1000000">৳10 lakh+</option>
                <option value="2500000">৳25 lakh+</option>
                <option value="4000000">৳40 lakh+</option>
              </Select>
            </Field>
            <Field label="Require tag" hint="Exact tag match from the customer record.">
              <Input
                value={form.tag}
                onChange={(event) => setForm((prev) => ({ ...prev, tag: event.target.value }))}
                placeholder="e.g. commercial"
              />
            </Field>
            <Field label="Sentiment">
              <Select value={form.sentiment} onChange={(event) => setForm((prev) => ({ ...prev, sentiment: event.target.value }))}>
                <option value="any">Any sentiment</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </Select>
            </Field>
            <Field label="Language">
              <Select value={form.locale} onChange={(event) => setForm((prev) => ({ ...prev, locale: event.target.value }))}>
                <option value="any">Any language</option>
                <option value="bn">বাংলা</option>
                <option value="en">English</option>
              </Select>
            </Field>
          </div>
          <p className="text-[10.5px] leading-4 text-muted-2">
            Preview: {customersSeed.filter((customer) => (Number(form.minValue) === 0 || customer.lifetimeValueBdt >= Number(form.minValue)) && (!form.tag || customer.tags.includes(form.tag)) && (form.sentiment === "any" || customer.sentiment === form.sentiment) && (form.locale === "any" || customer.locale === form.locale)).length}{" "}
            customers would match this rule.
          </p>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            setCustom((prev) => prev.filter((row) => row.id !== pendingDelete.id));
            push({ title: "Segment deleted", description: `${pendingDelete.name} removed.`, variant: "info" });
          }
        }}
        title="Delete this segment?"
        description="The rule is removed from this browser. Existing customers keep their computed segments."
        confirmLabel="Delete segment"
        destructive
      />
    </>
  );
}
