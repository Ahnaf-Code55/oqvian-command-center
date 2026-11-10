/**
 * Display formatting. Everything money-related is BDT and everything
 * time-related defaults to Asia/Dhaka, per the platform's localisation rules.
 */

export const TZ = "Asia/Dhaka";
export const CURRENCY = "BDT";

const bdtNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const bdtPrecise = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const bnNumber = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 });

export function formatBdt(value: number, opts?: { compact?: boolean; precise?: boolean }) {
  if (opts?.compact) return `৳${compactBdt(value)}`;
  const n = opts?.precise ? bdtPrecise.format(value) : bdtNumber.format(value);
  return `৳${n}`;
}

/** 1,84,200 -> "1.84L"; 1,84,20,000 -> "1.84Cr" (Bangladeshi lakh/crore grouping). */
export function compactBdt(value: number) {
  if (Math.abs(value) >= 1_00_00_000) return `${(value / 1_00_00_000).toFixed(2)}Cr`;
  if (Math.abs(value) >= 1_00_000) return `${(value / 1_00_000).toFixed(2)}L`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return bdtNumber.format(value);
}

export function formatNumber(value: number, locale: "bn" | "en" = "en") {
  return locale === "bn" ? bnNumber.format(value) : bdtNumber.format(value);
}

export function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`;
}

export function formatDelta(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatPhone(raw: string) {
  // +8801712345678 -> +880 1712-345678
  const match = raw.match(/^\+880(\d{4})(\d{6})$/);
  if (!match) return raw;
  return `+880 ${match[1]}-${match[2]}`;
}

export function formatDate(iso: string, opts?: { time?: boolean; short?: boolean }) {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "2-digit",
    month: opts?.short ? "short" : "long",
    year: opts?.short ? undefined : "numeric",
    ...(opts?.time ? { hour: "2-digit", minute: "2-digit", hour12: true } : {}),
  }).format(date);
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso, { short: true });
}

export function daysAgo(n: number, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, (n * 17) % 60, 0, 0);
  return d.toISOString();
}

export function hoursAgo(n: number) {
  return new Date(Date.now() - n * 3600_000).toISOString();
}

export function minutesAgo(n: number) {
  return new Date(Date.now() - n * 60_000).toISOString();
}

export function daysFromNow(n: number, hour = 11) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
