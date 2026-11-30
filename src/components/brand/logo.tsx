import { cn } from "@/lib/utils";

export function OqvianMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-7", className)} aria-hidden>
            <path
        d="M16 1.8 28.9 9.3v13.4L16 30.2 3.1 22.7V9.3L16 1.8Z"
        stroke="var(--primary)"
        strokeWidth="1.4"
        fill="var(--primary-soft)"
      />
      <path d="M16 7.4 23.6 11.8v8.4L16 24.6l-7.6-4.4v-8.4L16 7.4Z" stroke="var(--primary)" strokeWidth="1.1" opacity="0.65" />
      <circle cx="16" cy="16" r="2.6" fill="var(--primary)" />
      <path d="M16 6.2v3.4M16 22.4v3.4M6.6 11.2l3 1.7M22.4 19.1l3 1.7M6.6 20.8l3-1.7M22.4 12.9l3-1.7" stroke="var(--primary)" strokeWidth="1" opacity="0.55" />
    </svg>
  );
}

export function OqvianWordmark({ compact }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <OqvianMark />
      {!compact && (
        <span className="min-w-0">
          <span className="block text-[13px] font-medium leading-4 tracking-[-0.01em] text-foreground">
            OQVIAN
          </span>
          <span className="block text-[10.5px] font-medium leading-3 text-muted-2">
            Command Center
          </span>
        </span>
      )}
    </span>
  );
}
