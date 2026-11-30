"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  CircleCheck,
  Eye,
  EyeOff,
  Globe,
  Languages,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Field, Input } from "@/components/ui/form";
import { OqvianMark, OqvianWordmark } from "@/components/brand/logo";
import { SourceTag } from "@/components/domain/bits";
import { useToast } from "@/lib/store";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const highlights = [
  { icon: Bot, title: "34 agents, 7 departments", detail: "Marketing, community, support, voice, sales, advertising and consultancy working as one team." },
  { icon: ShieldCheck, title: "Guardrails you control", detail: "Spend caps, per-function autonomy and an approval gate on anything that spends, calls or refunds." },
  { icon: Globe, title: "Bangla and English", detail: "BDT reporting, Asia/Dhaka time, Bangladeshi phone formatting built in from the start." },
];

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const { locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();

  const [email, setEmail] = useState(DEMO_MODE ? "arif@rongdhonu.com.bd" : "");
  const [password, setPassword] = useState(DEMO_MODE ? "oqvian-demo" : "");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Enter your email and password to continue.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("That email address does not look valid.");
      return;
    }
    setError("");
    setSigningIn(true);

    if (DEMO_MODE) {
      push({ title: "Signing in", description: "Opening demo workspace.", variant: "info" });
      window.setTimeout(() => router.push("/command-center"), 650);
      return;
    }

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE || "/api/v1";
      const response = await fetch(`${apiBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        setError("Invalid email or password.");
        setSigningIn(false);
        return;
      }
      push({ title: "Signed in", description: "Redirecting to your workspace.", variant: "success" });
      router.push("/command-center");
    } catch {
      setError("Unable to reach authentication service.");
      setSigningIn(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Left: brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:flex">
        <div className="pointer-events-none absolute -left-24 top-1/4 size-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 size-80 rounded-full bg-accent/10 blur-3xl" />

        <OqvianWordmark />

        <div className="relative max-w-md">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-1 text-[10.5px] font-medium text-primary">
            <Sparkles className="size-3" /> AI Business Command Center
          </p>
          <h1 className="text-[30px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
            Run your whole business with an AI workforce behind you.
          </h1>
          <p className="mt-3 text-[13px] leading-6 text-muted">
            One command centre for marketing, customer service, sales, voice and business intelligence — built for
            Bangladeshi businesses, priced in BDT, fluent in Bangla.
          </p>

          <div className="mt-8 space-y-5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-[10.5px] text-muted-2">
          <OqvianMark className="size-5" />
          <span>OQVIAN · Dhaka, Bangladesh</span>
          <span className="ml-auto flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-success live-dot" /> All systems operational
          </span>
        </div>
      </div>

      {/* Right: form */}
      <div className="relative flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:px-10">
          <div className="lg:hidden">
            <OqvianWordmark />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setLocale(locale === "bn" ? "en" : "bn")}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-[11.5px] text-muted transition-colors hover:text-foreground"
            >
              <Languages className="size-3.5" />
              {locale === "bn" ? "বাংলা" : "English"}
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:text-foreground"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8 lg:px-10">
          <div className="w-full max-w-sm">
            <h2 className="text-[20px] font-medium tracking-[-0.02em] text-foreground">Sign in to your workspace</h2>
            <p className="mt-1 text-[12.5px] text-muted">
              {locale === "bn" ? "আপনার ওয়ার্কস্পেসে প্রবেশ করুন।" : "Sign in to your workspace."}
            </p>

            <form onSubmit={submit} className="mt-5 space-y-4">
              <Field label="Email address" required error={error}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-2" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="pl-9"
                    placeholder="you@company.com.bd"
                    autoComplete="username"
                  />
                </div>
              </Field>

              <Field label="Password" required>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-2" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="pl-9 pr-9"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-2 hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </button>
                </div>
              </Field>

              <div className="flex items-center justify-between text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setRemember((value) => !value)}
                  className="inline-flex items-center gap-2 text-muted"
                >
                  <span
                    className={cn(
                      "flex size-3.5 items-center justify-center rounded-[4px] border transition-colors",
                      remember ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-surface",
                    )}
                  >
                    {remember && (
                      <svg viewBox="0 0 10 8" className="size-2.5" fill="none">
                        <path d="M1 4L3.6 6.6L9 1.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    )}
                  </span>
                  Keep me signed in
                </button>
                <button
                  type="button"
                  onClick={() => push({ title: "Password reset", description: "In production this emails a secure reset link.", variant: "info" })}
                  className="font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <Button type="submit" variant="primary" size="md" className="w-full" loading={signingIn} iconRight={!signingIn ? <ArrowRight className="size-4" /> : undefined}>
                {signingIn ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            {DEMO_MODE && (
              <>
                <div className="my-5 flex items-center gap-3 text-[10.5px] text-muted-2">
                  <span className="h-px flex-1 bg-border" />
                  quick sign in
                  <span className="h-px flex-1 bg-border" />
                </div>

                <div className="space-y-2">
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full justify-start"
                    icon={<Sparkles className="size-4 text-primary" />}
                    onClick={() => router.push("/command-center")}
                  >
                    Continue as the owner (Arif Rahman Chowdhury)
                  </Button>
                  <Button
                    variant="ghost"
                    size="md"
                    className="w-full justify-start"
                    icon={<CircleCheck className="size-4 text-success" />}
                    onClick={() => router.push("/onboarding")}
                  >
                    See the setup flow instead
                  </Button>
                  <Link
                    href="/admin"
                    className="flex w-full items-center justify-start gap-2 rounded-lg px-3 py-2.5 text-[12.5px] text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                  >
                    <ShieldCheck className="size-4" /> OQVIAN operator portal
                  </Link>
                </div>
              </>
            )}

            <p className="mt-6 flex items-center justify-between text-[10.5px] text-muted-2">
              <span>Protected by MFA in production</span>
              {DEMO_MODE && <SourceTag source="demo" />}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
