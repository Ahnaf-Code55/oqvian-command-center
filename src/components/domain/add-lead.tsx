"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/overlay";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useAppStore, useToast } from "@/lib/store";
import type { Lead, LeadStage } from "@/lib/types";

const empty = {
  name: "",
  phone: "",
  location: "",
  requirement: "",
  valueLakh: "",
  source: "Messenger" as Lead["source"],
  locale: "bn" as Lead["locale"],
  stage: "new" as LeadStage,
  consent: true,
  note: "",
};

export function AddLeadButton({ size = "sm" }: { size?: "sm" | "xs" }) {
  const { addLead } = useAppStore();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 3) next.name = "Enter the customer's full name.";
    if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) next.phone = "Use a Bangladeshi mobile: 01XXXXXXXXX or +8801XXXXXXXXX.";
    if (form.location.trim().length < 3) next.location = "Enter an area and city.";
    if (form.requirement.trim().length < 5) next.requirement = "Describe the work in at least a few words.";
    const lakh = Number(form.valueLakh);
    if (!Number.isFinite(lakh) || lakh <= 0) next.valueLakh = "Enter an estimated value in lakh.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const now = new Date().toISOString();
    const lead: Lead = {
      id: `LD-${2700 + Math.floor(Math.random() * 299)}`,
      name: form.name.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      locale: form.locale,
      source: form.source,
      requirement: form.requirement.trim(),
      score: 55,
      stage: form.stage,
      valueBdt: Math.round(lakh * 100_000),
      agentSlug: "lead-capture",
      followUpAt: new Date(Date.now() + 86_400_000).toISOString(),
      createdAt: now,
      lastTouchAt: now,
      tags: ["manual-entry"],
      consent: form.consent,
      notes: form.note.trim()
        ? [{ at: now, author: "Arif Rahman Chowdhury", body: form.note.trim() }]
        : [],
    };
    addLead(lead);
    setOpen(false);
    setForm(empty);
    setErrors({});
    push({
      title: "Lead added",
      description: `${lead.name} saved as ${lead.id}. The qualification agent will score it within a minute in production.`,
      variant: "success",
    });
  };

  return (
    <>
      <Button size={size} variant="primary" icon={<UserPlus className="size-3.5" />} onClick={() => setOpen(true)}>
        Add lead
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add a lead by hand"
        description="For walk-ins, referrals and phone enquiries that never touched a channel."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={submit}>Save lead</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" required error={errors.name}>
              <Input value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="e.g. Farhana Kabir" />
            </Field>
            <Field label="Mobile" required error={errors.phone} hint="Bangladeshi mobile number">
              <Input value={form.phone} onChange={(event) => set("phone", event.target.value)} placeholder="01711 223344" inputMode="tel" />
            </Field>
          </div>
          <Field label="Area and city" required error={errors.location}>
            <Input value={form.location} onChange={(event) => set("location", event.target.value)} placeholder="Gulshan 2, Dhaka" />
          </Field>
          <Field label="What do they need?" required error={errors.requirement}>
            <Input value={form.requirement} onChange={(event) => set("requirement", event.target.value)} placeholder="Full apartment interior — 2,400 sqft" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Estimated value (lakh ৳)" required error={errors.valueLakh}>
              <Input value={form.valueLakh} onChange={(event) => set("valueLakh", event.target.value)} placeholder="28" inputMode="decimal" />
            </Field>
            <Field label="Source">
              <Select value={form.source} onChange={(event) => set("source", event.target.value as Lead["source"])}>
                {["Messenger", "Instagram", "WhatsApp", "Facebook", "Website", "Phone", "Referral"].map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Language">
              <Select value={form.locale} onChange={(event) => set("locale", event.target.value as Lead["locale"])}>
                <option value="bn">বাংলা</option>
                <option value="en">English</option>
              </Select>
            </Field>
            <Field label="Starting stage">
              <Select value={form.stage} onChange={(event) => set("stage", event.target.value as LeadStage)}>
                <option value="new">New lead</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
              </Select>
            </Field>
          </div>
          <Field label="Note" hint="Optional context for the next person.">
            <Textarea
              value={form.note}
              onChange={(event) => set("note", event.target.value)}
              placeholder="Met at the Gulshan studio. Wants design plus furniture, decision by December."
              className="min-h-16"
            />
          </Field>
          <label className="flex items-start gap-2 rounded-lg border border-border bg-surface p-2.5 text-[11px] leading-4 text-muted">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(event) => set("consent", event.target.checked)}
              className="mt-0.5 size-3.5 accent-[var(--primary)]"
            />
            <span>This person agreed to be contacted about their enquiry. Marketing messages stay off until they opt in separately.</span>
          </label>
        </div>
      </Modal>
    </>
  );
}
