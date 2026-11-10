"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building,
  Check,
  CircleCheck,
  Languages,
  Layers,
  Mail,
  Plug,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Card, CardBody } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Field, Input, RadioCards, Select, Switch } from "@/components/ui/form";
import { OqvianWordmark } from "@/components/brand/logo";
import { SourceTag } from "@/components/domain/bits";
import { departments } from "@/lib/data/agents";
import { knowledgeDocsSeed } from "@/lib/data/ops";
import { integrationsSeed } from "@/lib/data/metrics";
import { useToast } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { formatBdt } from "@/lib/format";
import { cn } from "@/lib/utils";

const stepMeta = [
  { id: 1, title: "Business profile", icon: Building },
  { id: 2, title: "Language & currency", icon: Languages },
  { id: 3, title: "Knowledge base", icon: BookOpen },
  { id: 4, title: "Connect channels", icon: Plug },
  { id: 5, title: "Choose your workforce", icon: Layers },
  { id: 6, title: "Guardrails", icon: ShieldCheck },
  { id: 7, title: "Invite your team", icon: Users },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { push } = useToast();
  const { locale, setLocale } = useI18n();
  const [step, setStep] = useState(1);

  const [profile, setProfile] = useState({
    name: "Rongdhonu Interiors Ltd.",
    industry: "Interior design & modular furniture",
    areas: "Dhaka, Chattogram, Sylhet",
  });
  const [currency, setCurrency] = useState("BDT — ৳ Bangladeshi Taka");

  const [selectedDocs, setSelectedDocs] = useState<string[]>(() => knowledgeDocsSeed.slice(0, 5).map((doc) => doc.id));
  const [connected, setConnected] = useState<string[]>(() => integrationsSeed.filter((item) => item.status === "connected").map((item) => item.id));
  const [enabledDepartments, setEnabledDepartments] = useState<string[]>(() => departments.map((dept) => dept.id));
  const [caps, setCaps] = useState({ daily: "5000", monthly: "80000", approveFirst: true });
  const [invites, setInvites] = useState<string[]>(["nusrat@rongdhonu.com.bd", "tanvir@rongdhonu.com.bd"]);
  const [inviteInput, setInviteInput] = useState("");

  const enabledAgents = useMemo(
    () => departments.filter((dept) => enabledDepartments.includes(dept.id)).reduce((sum, dept) => sum + dept.agentCount, 0),
    [enabledDepartments],
  );

  const canContinue = () => {
    if (step === 1) return profile.name.trim().length > 0;
    if (step === 3) return selectedDocs.length > 0;
    if (step === 5) return enabledDepartments.length > 0;
    return true;
  };

  const finish = () => {
    push({
      title: "Workspace set up (demo)",
      description: `${enabledAgents} agents enabled and ${connected.length} channels marked connected in this browser.`,
      variant: "success",
    });
    router.push("/command-center");
  };

  const addInvite = () => {
    const email = inviteInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      push({ title: "Check the email", description: "Enter a valid work email address.", variant: "error" });
      return;
    }
    if (invites.includes(email)) {
      push({ title: "Already added", description: "That person is already on the invite list.", variant: "info" });
      return;
    }
    setInvites((prev) => [...prev, email]);
    setInviteInput("");
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
          <OqvianWordmark />
          <div className="flex items-center gap-3 text-[11.5px] text-muted">
            <span className="hidden sm:inline">Step {step} of 7</span>
            <SourceTag source="demo" />
            <Button variant="ghost" size="sm" onClick={() => router.push("/command-center")}>
              Skip setup
            </Button>
          </div>
        </div>
        <div className="h-0.5 w-full bg-border">
          <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${(step / 7) * 100}%` }} />
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-8 lg:grid-cols-[220px_1fr]">
        {/* Stepper rail */}
        <nav className="hidden lg:block">
          <ol className="space-y-1">
            {stepMeta.map((item) => {
              const Icon = item.icon;
              const done = item.id < step;
              const active = item.id === step;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setStep(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors",
                      active ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-md border text-[10.5px] font-medium",
                        done && "border-success/30 bg-success-soft text-success",
                        active && "border-primary/40 bg-primary text-primary-foreground",
                        !done && !active && "border-border bg-surface",
                      )}
                    >
                      {done ? <Check className="size-3" /> : <Icon className="size-3" />}
                    </span>
                    {item.title}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 rounded-lg border border-border bg-surface-2/40 p-3 text-[11px] leading-5 text-muted">
            <p className="font-medium text-foreground">Takes about 8 minutes</p>
            <p className="mt-0.5">You can change every answer later from Settings.</p>
          </div>
        </nav>

        {/* Step content */}
        <div className="min-w-0">
          <div className="mb-5">
            <Badge tone="primary">Step {step} of 7</Badge>
            <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-foreground">{stepMeta[step - 1].title}</h1>
            <p className="mt-1 text-[12.5px] text-muted">{stepDescription(step)}</p>
          </div>

          <Card>
            <CardBody className="space-y-5">
              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Business name" required className="sm:col-span-2">
                    <Input value={profile.name} onChange={(event) => setProfile((prev) => ({ ...prev, name: event.target.value }))} />
                  </Field>
                  <Field label="Industry">
                    <Input value={profile.industry} onChange={(event) => setProfile((prev) => ({ ...prev, industry: event.target.value }))} />
                  </Field>
                  <Field label="Service areas">
                    <Input value={profile.areas} onChange={(event) => setProfile((prev) => ({ ...prev, areas: event.target.value }))} />
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium text-foreground">Primary language</p>
                    <RadioCards
                      value={locale}
                      onValueChange={setLocale}
                      options={[
                        { id: "en", title: "English", description: "Interface and reports in English." },
                        { id: "bn", title: "বাংলা", description: "ইন্টারফেস ও রিপোর্ট বাংলায়।" },
                      ]}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Currency">
                      <Select value={currency} onChange={(event) => setCurrency(event.target.value)}>
                        <option>BDT — ৳ Bangladeshi Taka</option>
                        <option>USD — $ US Dollar</option>
                      </Select>
                    </Field>
                    <Field label="Timezone">
                      <Select defaultValue="Asia/Dhaka (BST, UTC+6)">
                        <option>Asia/Dhaka (BST, UTC+6)</option>
                        <option>Asia/Kolkata (IST, UTC+5:30)</option>
                      </Select>
                    </Field>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-2/40 p-3 text-[11.5px] text-muted">
                    Prices will display as <span className="font-medium text-foreground">{formatBdt(1842000, { compact: true })}</span> and dates as{" "}
                    <span className="font-medium text-foreground">10 Nov 2026</span>.
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <p className="text-[11.5px] text-muted">
                    Pick the documents your agents may answer from. You can upload your own later.
                  </p>
                  {knowledgeDocsSeed.map((doc) => {
                    const on = selectedDocs.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => setSelectedDocs((prev) => (on ? prev.filter((id) => id !== doc.id) : [...prev, doc.id]))}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                          on ? "border-primary/40 bg-primary-soft" : "border-border bg-surface hover:border-border-strong",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                            on ? "border-primary bg-primary text-primary-foreground" : "border-border-strong",
                          )}
                        >
                          {on && <Check className="size-2.5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-medium">{doc.title}</span>
                          <span className="block text-[10.5px] text-muted-2">
                            {doc.category} · {doc.locale === "bn" ? "বাংলা" : "English"} · {doc.chunks} chunks
                          </span>
                        </span>
                        <Badge tone="outline">{doc.fileType.toUpperCase()}</Badge>
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <p className="text-[11.5px] text-muted">
                    Mark the channels you plan to use. Nothing is called until real credentials are configured.
                  </p>
                  {integrationsSeed.slice(0, 8).map((item) => {
                    const on = connected.includes(item.id);
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium">{item.provider}</p>
                          <p className="truncate text-[10.5px] text-muted-2">{item.note}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={on ? "secondary" : "primary"}
                          icon={on ? <CircleCheck className="size-3.5 text-success" /> : <Plug className="size-3.5" />}
                          onClick={() => setConnected((prev) => (on ? prev.filter((id) => id !== item.id) : [...prev, item.id]))}
                        >
                          {on ? "Selected" : "Connect"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <p className="text-[11.5px] text-muted">
                    Turn departments on or off. {enabledAgents} agents across {enabledDepartments.length} departments will be enabled.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {departments.map((dept) => {
                      const on = enabledDepartments.includes(dept.id);
                      return (
                        <button
                          key={dept.id}
                          onClick={() =>
                            setEnabledDepartments((prev) => (on ? prev.filter((id) => id !== dept.id) : [...prev, dept.id]))
                          }
                          className={cn(
                            "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                            on ? "border-primary/40 bg-primary-soft" : "border-border bg-surface hover:border-border-strong",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                              on ? "border-primary bg-primary text-primary-foreground" : "border-border-strong",
                            )}
                          >
                            {on && <Check className="size-2.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12px] font-medium">{dept.name}</span>
                            <span className="block text-[10.5px] text-muted-2">
                              {dept.agentCount} agents · {dept.tagline}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Daily spend cap (BDT)" hint="Ad and refund actions pause above this.">
                      <Input inputMode="numeric" value={caps.daily} onChange={(event) => setCaps((prev) => ({ ...prev, daily: event.target.value }))} />
                    </Field>
                    <Field label="Monthly spend cap (BDT)">
                      <Input inputMode="numeric" value={caps.monthly} onChange={(event) => setCaps((prev) => ({ ...prev, monthly: event.target.value }))} />
                    </Field>
                  </div>
                  <Switch
                    checked={caps.approveFirst}
                    onCheckedChange={(value) => setCaps((prev) => ({ ...prev, approveFirst: value }))}
                    label="Approve spend, calls and refunds first"
                    description="Recommended. Publishing and reputation replies can still run autonomously."
                  />
                  <div className="rounded-lg border border-success/25 bg-success-soft/30 p-3 text-[11.5px] leading-5 text-muted">
                    <p className="flex items-center gap-1.5 font-medium text-foreground">
                      <ShieldCheck className="size-3.5 text-success" /> Guardrails are on by default
                    </p>
                    <p className="mt-0.5">
                      Outbound calling starts disabled, refunds are read-only, and every action is written to the audit
                      log. You can loosen individual functions later.
                    </p>
                  </div>
                </div>
              )}

              {step === 7 && (
                <div className="space-y-4">
                  <Field label="Add a team member">
                    <div className="flex gap-2">
                      <Input
                        type="email"
                        value={inviteInput}
                        onChange={(event) => setInviteInput(event.target.value)}
                        onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), addInvite())}
                        placeholder="name@rongdhonu.com.bd"
                      />
                      <Button variant="secondary" size="md" onClick={addInvite}>
                        Add
                      </Button>
                    </div>
                  </Field>
                  <div className="space-y-2">
                    {invites.map((email) => (
                      <div key={email} className="flex items-center justify-between rounded-lg border border-border p-2.5">
                        <span className="flex items-center gap-2 text-[12px]">
                          <Mail className="size-3.5 text-muted-2" /> {email}
                        </span>
                        <button
                          onClick={() => setInvites((prev) => prev.filter((item) => item !== email))}
                          className="text-[11px] text-muted-2 hover:text-danger"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    {invites.length === 0 && (
                      <p className="text-[11.5px] text-muted-2">No invites yet — you can add them later from Team & access.</p>
                    )}
                  </div>
                  <p className="text-[10.5px] leading-4 text-muted-2">
                    Invitations are not sent in the demo. In production each person gets an email and sets their own
                    password with MFA.
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <div className="mt-5 flex items-center justify-between">
            <Button
              variant="ghost"
              size="md"
              icon={<ArrowLeft className="size-4" />}
              disabled={step === 1}
              onClick={() => setStep((value) => Math.max(1, value - 1))}
            >
              Back
            </Button>
            <div className="flex items-center gap-2">
              {step < 7 ? (
                <Button
                  variant="primary"
                  size="md"
                  disabled={!canContinue()}
                  iconRight={<ArrowRight className="size-4" />}
                  onClick={() => setStep((value) => Math.min(7, value + 1))}
                >
                  Continue
                </Button>
              ) : (
                <Button variant="primary" size="md" icon={<Sparkles className="size-4" />} onClick={finish}>
                  Enter command center
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function stepDescription(step: number) {
  switch (step) {
    case 1:
      return "Tell the workforce who you are so their content and answers sound like your business.";
    case 2:
      return "Choose the language your team works in and the currency your reports use.";
    case 3:
      return "Agents ground every answer in these documents. Restricted items are never quoted to customers.";
    case 4:
      return "Connect the channels you publish to and answer on. Credentials are added server-side later.";
    case 5:
      return "Enable only the departments you need today — you can add the rest at any time.";
    case 6:
      return "Set the limits the agents must respect. These can be tightened or loosened later.";
    case 7:
      return "Bring your team in with role-based access. The Owner keeps billing and security control.";
    default:
      return "";
  }
}
