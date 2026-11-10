import { cn } from "@/lib/utils";

export function OqvianMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-7", className)} aria-hidden>
      <defs>
        <linearGradient id="oqvian-mark" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7BA5FF" />
          <stop offset="0.55" stopColor="#5B8CFF" />
          <stop offset="1" stopColor="#A47CFF" />
        </linearGradient>
      </defs>
      <path
        d="M16 1.8 28.9 9.3v13.4L16 30.2 3.1 22.7V9.3L16 1.8Z"
        stroke="url(#oqvian-mark)"
        strokeWidth="1.4"
        fill="rgba(91,140,255,0.10)"
      />
      <path d="M16 7.4 23.6 11.8v8.4L16 24.6l-7.6-4.4v-8.4L16 7.4Z" stroke="url(#oqvian-mark)" strokeWidth="1.1" opacity="0.65" />
      <circle cx="16" cy="16" r="2.6" fill="url(#oqvian-mark)" />
      <path d="M16 6.2v3.4M16 22.4v3.4M6.6 11.2l3 1.7M22.4 19.1l3 1.7M6.6 20.8l3-1.7M22.4 12.9l3-1.7" stroke="url(#oqvian-mark)" strokeWidth="1" opacity="0.55" />
    </svg>
  );
}

export function OqvianWordmark({ compact }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <OqvianMark />
      {!compact && (
        <span className="min-w-0">
          <span className="block text-[13px] font-semibold leading-4 tracking-[-0.01em] text-foreground">
            OQVIAN
          </span>
          <span className="block text-[9.5px] font-medium uppercase leading-3 tracking-[0.16em] text-muted-2">
            Command Center
          </span>
        </span>
      )}
    </span>
  );
}
