"use client";

import { useState } from "react";
import {
  Ban,
  Building,
  CircleAlert,
  Globe,
  Languages,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TriangleExclamationPoint,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { ConfirmDialog, Tabs } from "@/components/ui/overlay";
import { Field, Input, RadioCards, Select, Switch, Textarea } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast, type AutonomySettings } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme";
import { formatBdt } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Autonomy } from "@/lib/types";

const autonomyOptions: { id: Autonomy; title: string; description: string }[] = [
  { id: "readonly", title: "Read only", description: "The agent can look but never act." },
  { id: "recommend", title: "Recommend", description: "Suggests an action for a human to run." },
  { id: "approve", title: "Approve first", description: "Acts only after you approve each action." },
  { id: "autonomous", title: "Autonomous", description: "Acts within guardrails and logs everything." },
];

const autonomyFunctions: { key: keyof Pick<AutonomySettings, "content" | "support" | "calling" | "advertising" | "payments">; label: string; blurb: string }[] = [
  { key: "content", label: "Content & publishing", blurb: "Drafting, scheduling and posting to connected channels." },
  { key: "support", label: "Customer support", blurb: "Answering customers from the knowledge base." },
  { key: "calling", label: "Outbound calling", blurb: "Dialling leads and recording the outcome." },
  { key: "advertising", label: "Advertising spend", blurb: "Reallocating and scaling ad budgets." },
  { key: "payments", label: "Refunds & payments", blurb: "Issuing refunds or moving money." },
];

const timezones = ["Asia/Dhaka (BST, UTC+6)", "Asia/Kolkata (IST, UTC+5:30)", "Asia/Dubai (GST, UTC+4)", "UTC"];
const currencies = ["BDT — ৳ Bangladeshi Taka", "USD — $ US Dollar", "INR — ₹ Indian Rupee"];

export default function SettingsPage() {
  const { push } = useToast();
  const { autonomy, setAutonomy, emergencyStopped, setEmergencyStop, resetDemo } = useAppStore();
  const { locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();

  const [tab, setTab] = useState<"business" | "locale" | "guardrails" | "data">("business");
  const [resetOpen, setResetOpen] = useState(false);

  const [profile, setProfile] = useState({
    name: "Rongdhonu Interiors Ltd.",
    industry: "Interior design & modular furniture",
    phone: "+880 9610-007788",
    email: "hello@rongdhonu.com.bd",
    website: "https://rongdhonu.com.bd",
    address: "House 42, Road 11, Banani, Dhaka 1213, Bangladesh",
    areas: "Dhaka, Chattogram, Sylhet, Khulna",
    about:
      "Rongdhonu Interiors designs and builds modular kitchens, wardrobe systems and full home interiors across Bangladesh. We handle design, 3D visualisation and on-site installation.",
  });
  const [profileError, setProfileError] = useState("");

  const [localeForm, setLocaleForm] = useState({
    timezone: timezones[0],
    currency: currencies[0],
    dateFormat: "DD MMM YYYY",
    numberFormat: "Lakh / Crore (1,00,000)",
  });

  const [caps, setCaps] = useState({
    daily: String(autonomy.dailySpendCapBdt),
    monthly: String(autonomy.monthlySpendCapBdt),
    timeout: String(autonomy.approvalTimeoutMinutes),
  });
  const [capError, setCapError] = useState("");

  const saveProfile = () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      setProfileError("Business name and contact email are required.");
      return;
    }
    setProfileError("");
    push({ title: "Business profile saved (demo)", description: "Stored in this browser only.", variant: "success" });
  };

  const saveCaps = () => {
    const daily = Number(caps.daily);
    const monthly = Number(caps.monthly);
    const timeout = Number(caps.timeout);
    if (!Number.isFinite(daily) || daily <= 0 || !Number.isFinite(monthly) || monthly <= 0) {
      setCapError("Enter a daily and monthly cap greater than zero.");
      return;
    }
    if (daily > monthly) {
      setCapError("The daily cap cannot be larger than the monthly cap.");
      return;
    }
    setCapError("");
    setAutonomy({ dailySpendCapBdt: daily, monthlySpendCapBdt: monthly, approvalTimeoutMinutes: timeout });
    push({ title: "Guardrails updated", description: `Daily ${formatBdt(daily)}, monthly ${formatBdt(monthly)}.`, variant: "success" });
  };

  const guardrailCoverage = (() => {
    const values = autonomyFunctions.map((fn) => autonomy[fn.key]);
    const strict = values.filter((value) => value === "approve" || value === "readonly").length;
    return (strict / values.length) * 100;
  })();

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <SettingsIcon className="size-3" /> System / settings
          </>
        }
        title="Settings"
        description="Your business profile, language and currency, and the guardrails that keep the AI workforce inside limits you set. Changes here persist in this browser."
        meta={
          <>
            <Badge tone={emergencyStopped ? "danger" : "success"} dot>
              {emergencyStopped ? "Emergency stop active" : "Workforce running"}
            </Badge>
            <Badge tone="outline">{locale === "bn" ? "বাংলা" : "English"}</Badge>
            <Badge tone="outline">{theme}</Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      {emergencyStopped && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft/40 px-4 py-3">
          <div className="flex items-start gap-2 text-[11.5px] leading-5 text-muted">
            <CircleAlert className="mt-px size-4 shrink-0 text-danger" />
            <span>
              <span className="font-medium text-foreground">Emergency stop is engaged.</span> Every agent is paused and
              will make no outbound calls, posts or spends until you release it.
            </span>
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setEmergencyStop(false);
              push({ title: "Workforce resumed", description: "Enabled agents returned to idle.", variant: "success" });
            }}
          >
            Release stop
          </Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Daily spend cap" value={formatBdt(autonomy.dailySpendCapBdt)} hint="Ad & refund actions" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Monthly spend cap" value={formatBdt(autonomy.monthlySpendCapBdt)} hint="Resets on the 1st" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat
            label="Outbound calling"
            value={autonomy.outboundCallingEnabled ? "Enabled" : "Off"}
            hint={autonomy.outboundCallingEnabled ? "Requires approval per call" : "Blocked by default"}
            tone={autonomy.outboundCallingEnabled ? "warning" : "success"}
          />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Guardrail strictness" value={`${guardrailCoverage.toFixed(0)}%`} hint="Functions needing approval" tone="success" />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="border-b border-border px-4 py-3">
          <Tabs
            value={tab}
            onValueChange={setTab}
            size="sm"
            className="flex-wrap"
            tabs={[
              { id: "business", label: "Business profile" },
              { id: "locale", label: "Language & region" },
              { id: "guardrails", label: "Guardrails" },
              { id: "data", label: "Data & demo" },
            ]}
          />
        </div>

        {tab === "business" && (
          <CardBody className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" required error={profileError}>
                <Input value={profile.name} onChange={(event) => setProfile((prev) => ({ ...prev, name: event.target.value }))} />
              </Field>
              <Field label="Industry">
                <Input value={profile.industry} onChange={(event) => setProfile((prev) => ({ ...prev, industry: event.target.value }))} />
              </Field>
              <Field label="Contact phone">
                <Input value={profile.phone} onChange={(event) => setProfile((prev) => ({ ...prev, phone: event.target.value }))} />
              </Field>
              <Field label="Contact email" required>
                <Input type="email" value={profile.email} onChange={(event) => setProfile((prev) => ({ ...prev, email: event.target.value }))} />
              </Field>
              <Field label="Website">
                <Input value={profile.website} onChange={(event) => setProfile((prev) => ({ ...prev, website: event.target.value }))} />
              </Field>
              <Field label="Service areas">
                <Input value={profile.areas} onChange={(event) => setProfile((prev) => ({ ...prev, areas: event.target.value }))} />
              </Field>
            </div>
            <Field label="Registered address">
              <Input value={profile.address} onChange={(event) => setProfile((prev) => ({ ...prev, address: event.target.value }))} />
            </Field>
            <Field label="About the business" hint="Agents use this context when writing content and answering customers.">
              <Textarea
                rows={4}
                value={profile.about}
                onChange={(event) => setProfile((prev) => ({ ...prev, about: event.target.value }))}
              />
            </Field>
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => push({ title: "No changes discarded", description: "This form holds no unsaved server state.", variant: "info" })}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" icon={<Save className="size-3.5" />} onClick={saveProfile}>
                Save profile
              </Button>
            </div>
          </CardBody>
        )}

        {tab === "locale" && (
          <CardBody className="space-y-5">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-foreground">
                <Languages className="size-3.5" /> Interface language
              </p>
              <RadioCards
                value={locale}
                onValueChange={(value) => {
                  setLocale(value);
                  push({ title: value === "bn" ? "ভাষা পরিবর্তন হয়েছে" : "Language changed", description: value === "bn" ? "ইংরেজি থেকে বাংলায় পরিবর্তন করা হয়েছে।" : "Switched to English.", variant: "success" });
                }}
                options={[
                  { id: "en", title: "English", description: "Interface and reports in English." },
                  { id: "bn", title: "বাংলা", description: "ইন্টারফেস ও রিপোর্ট বাংলায়।" },
                ]}
              />
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-medium text-foreground">
                <Sparkles className="size-3.5" /> Theme
              </p>
              <RadioCards
                value={theme}
                onValueChange={(value) => {
                  setTheme(value);
                  push({ title: "Theme updated", description: `Switched to ${value} mode.`, variant: "info" });
                }}
                options={[
                  { id: "dark", title: "Dark", description: "The default workspace theme." },
                  { id: "light", title: "Light", description: "For bright rooms and printing." },
                ]}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Timezone">
                <Select value={localeForm.timezone} onChange={(event) => setLocaleForm((prev) => ({ ...prev, timezone: event.target.value }))}>
                  {timezones.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Currency">
                <Select value={localeForm.currency} onChange={(event) => setLocaleForm((prev) => ({ ...prev, currency: event.target.value }))}>
                  {currencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Date format">
                <Select value={localeForm.dateFormat} onChange={(event) => setLocaleForm((prev) => ({ ...prev, dateFormat: event.target.value }))}>
                  <option>DD MMM YYYY</option>
                  <option>DD/MM/YYYY</option>
                  <option>YYYY-MM-DD</option>
                </Select>
              </Field>
              <Field label="Number grouping">
                <Select value={localeForm.numberFormat} onChange={(event) => setLocaleForm((prev) => ({ ...prev, numberFormat: event.target.value }))}>
                  <option>Lakh / Crore (1,00,000)</option>
                  <option>Western (100,000)</option>
                </Select>
              </Field>
            </div>

            <div className="rounded-lg border border-border bg-surface-2/40 p-4">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Preview</p>
              <div className="mt-2 grid gap-2 text-[12px] sm:grid-cols-3">
                <div>
                  <p className="text-muted">Revenue</p>
                  <p className="tabular font-medium">{formatBdt(1_84_20_000, { compact: true })}</p>
                </div>
                <div>
                  <p className="text-muted">Today</p>
                  <p className="font-medium">10 Nov 2026</p>
                </div>
                <div>
                  <p className="text-muted">Language</p>
                  <p className="font-medium">{locale === "bn" ? "বাংলা" : "English"}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end">
              <Button
                variant="primary"
                size="sm"
                icon={<Save className="size-3.5" />}
                onClick={() => push({ title: "Region saved (demo)", description: "Stored in this browser only.", variant: "success" })}
              >
                Save region
              </Button>
            </div>
          </CardBody>
        )}

        {tab === "guardrails" && (
          <CardBody className="space-y-6">
            <div className="flex items-start gap-2 rounded-lg border border-primary/25 bg-primary-soft/40 px-4 py-3 text-[11.5px] leading-5 text-muted">
              <ShieldCheck className="mt-px size-4 shrink-0 text-primary" />
              <span>
                Autonomy is set per function, not globally. A low-risk function can run autonomously while calling and
                payments stay behind approval. Every action is written to the audit log regardless of level.
              </span>
            </div>

            <div className="space-y-5">
              {autonomyFunctions.map((fn) => (
                <div key={fn.key}>
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="text-[12.5px] font-medium text-foreground">{fn.label}</p>
                      <p className="text-[11px] text-muted">{fn.blurb}</p>
                    </div>
                    <Badge tone={autonomy[fn.key] === "autonomous" ? "success" : autonomy[fn.key] === "readonly" ? "outline" : "primary"}>
                      {autonomyOptions.find((option) => option.id === autonomy[fn.key])?.title}
                    </Badge>
                  </div>
                  <RadioCards
                    value={autonomy[fn.key]}
                    onValueChange={(value) => {
                      setAutonomy({ [fn.key]: value } as Partial<AutonomySettings>);
                      push({
                        title: "Autonomy updated",
                        description: `${fn.label} set to ${autonomyOptions.find((option) => option.id === value)?.title}.`,
                        variant: "info",
                      });
                    }}
                    options={autonomyOptions}
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <Field label="Daily spend cap (BDT)" error={capError}>
                <Input inputMode="numeric" value={caps.daily} onChange={(event) => setCaps((prev) => ({ ...prev, daily: event.target.value }))} />
              </Field>
              <Field label="Monthly spend cap (BDT)">
                <Input inputMode="numeric" value={caps.monthly} onChange={(event) => setCaps((prev) => ({ ...prev, monthly: event.target.value }))} />
              </Field>
              <Field label="Approval timeout (minutes)" hint="Pending approvals escalate to the Owner after this long.">
                <Input inputMode="numeric" value={caps.timeout} onChange={(event) => setCaps((prev) => ({ ...prev, timeout: event.target.value }))} />
              </Field>
              <div className="flex items-end">
                <Button variant="primary" size="sm" icon={<Save className="size-3.5" />} onClick={saveCaps} className="w-full">
                  Save guardrails
                </Button>
              </div>
            </div>

            <div className="space-y-4 border-t border-border pt-5">
              <Switch
                checked={autonomy.outboundCallingEnabled}
                onCheckedChange={(value) => {
                  setAutonomy({ outboundCallingEnabled: value });
                  push({
                    title: value ? "Outbound calling armed" : "Outbound calling off",
                    description: value ? "Each call still needs approval." : "The agent will not dial anyone.",
                    variant: value ? "warning" : "success",
                  });
                }}
                label="Allow outbound calling"
                description="When on, the voice agent may propose calls — every call still requires your approval."
              />
              <Switch
                checked={autonomy.recordingConsentRequired}
                onCheckedChange={(value) => {
                  setAutonomy({ recordingConsentRequired: value });
                  push({ title: value ? "Consent required" : "Consent not required", description: "Demo change, stored in this browser.", variant: value ? "success" : "error" });
                }}
                label="Require recording consent"
                description="Calls are recorded only after the customer agrees on the line."
              />
            </div>

            <div className={cn("rounded-lg border p-4", autonomy.payments === "readonly" ? "border-success/25 bg-success-soft/30" : "border-warning/25 bg-warning-soft/30")}>
              <div className="flex items-start gap-2">
                <TriangleExclamationPoint className={cn("mt-px size-4 shrink-0", autonomy.payments === "readonly" ? "text-success" : "text-warning")} />
                <div className="text-[11.5px] leading-5 text-muted">
                  <p className="font-medium text-foreground">Money movement is the highest-risk capability</p>
                  <p className="mt-0.5">
                    {autonomy.payments === "readonly"
                      ? "Refunds and payments are read-only. No agent can move money without you changing this."
                      : "Payments are not read-only. Every refund above the cap will still need approval, but review this setting carefully."}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                <SlidersHorizontal className="size-3" /> Approval strictness
              </p>
              <Progress value={guardrailCoverage} height={6} tone={guardrailCoverage >= 60 ? "success" : "warning"} />
              <p className="mt-1.5 text-[10.5px] text-muted-2">
                {guardrailCoverage.toFixed(0)}% of functions require approval or are read-only.
              </p>
            </div>
          </CardBody>
        )}

        {tab === "data" && (
          <CardBody className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="bg-surface-2/30">
                <CardBody className="space-y-3">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-medium">
                    <Ban className="size-3.5 text-danger" /> Emergency stop
                  </p>
                  <p className="text-[11.5px] leading-5 text-muted">
                    Pauses every agent immediately. Nothing is published, dialled or spent until you release it. Use this
                    if something looks wrong and you want a hard stop.
                  </p>
                  {emergencyStopped ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setEmergencyStop(false);
                        push({ title: "Workforce resumed", description: "Enabled agents returned to idle.", variant: "success" });
                      }}
                    >
                      Release emergency stop
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      size="sm"
                      className="w-full"
                      icon={<Zap className="size-3.5" />}
                      onClick={() => {
                        setEmergencyStop(true);
                        push({ title: "Emergency stop engaged", description: "All agents paused in this browser.", variant: "error" });
                      }}
                    >
                      Engage emergency stop
                    </Button>
                  )}
                </CardBody>
              </Card>

              <Card className="bg-surface-2/30">
                <CardBody className="space-y-3">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-medium">
                    <RotateCcw className="size-3.5 text-primary" /> Reset demo data
                  </p>
                  <p className="text-[11.5px] leading-5 text-muted">
                    Clears everything you have changed in this browser — approvals, leads, content, campaigns and
                    settings — and restores the seeded fixtures.
                  </p>
                  <Button variant="secondary" size="sm" className="w-full" icon={<RotateCcw className="size-3.5" />} onClick={() => setResetOpen(true)}>
                    Reset to demo fixtures
                  </Button>
                </CardBody>
              </Card>
            </div>

            <div className="rounded-lg border border-border bg-surface-2/40 p-4">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                <Globe className="size-3" /> Where this data lives
              </p>
              <ul className="space-y-1.5 text-[11.5px] leading-5 text-muted">
                <li>Changes you make here are stored in this browser's localStorage under <span className="font-mono text-foreground">oqvian.state.v1</span>.</li>
                <li>No change on this page is sent to a server or to any third party.</li>
                <li>Clearing site data, or the reset above, returns the workspace to the seeded fixtures.</li>
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-surface-2/40 p-4">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.07em] text-muted-2">
                <Building className="size-3" /> What is real vs demo
              </p>
              <div className="grid gap-2 text-[11.5px] sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Badge tone="outline">Demo</Badge>
                  <span className="text-muted">All figures, agents, leads and invoices</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="primary">Real</Badge>
                  <span className="text-muted">The interface, validation and interactions</span>
                </div>
              </div>
            </div>
          </CardBody>
        )}
      </Card>

      <ProvenanceNote className="mt-4">
        Settings are stored locally for demonstration. In production these values are persisted server-side, enforced on
        every agent action, and written to the audit log when they change.
      </ProvenanceNote>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemo();
          push({ title: "Demo data reset", description: "All seeded fixtures restored.", variant: "success" });
        }}
        title="Reset all demo data?"
        description="Every change you made in this browser — approvals, leads, content, campaigns and settings — will be discarded."
        confirmLabel="Reset everything"
        destructive
      />
    </>
  );
}
