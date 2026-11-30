"use client";

import { useToast, useToasts } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CircleCheckBig, Info, X, CircleX, TriangleExclamationPoint } from "lucide-react";

export function ToastViewport() {
  const toasts = useToasts();
  const { dismiss } = useToast();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((toast) => {
        const Icon =
          toast.variant === "success"
            ? CircleCheckBig
            : toast.variant === "error"
              ? CircleX
              : toast.variant === "warning"
                ? TriangleExclamationPoint
                : Info;
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 rounded-lg border bg-surface px-3.5 py-3 shadow-[var(--shadow-pop)] animate-slide-in",
              toast.variant === "success" && "border-success/25",
              toast.variant === "error" && "border-danger/25",
              toast.variant === "warning" && "border-warning/25",
              toast.variant === "info" && "border-border-strong",
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 size-4 shrink-0",
                toast.variant === "success" && "text-success",
                toast.variant === "error" && "text-danger",
                toast.variant === "warning" && "text-warning",
                toast.variant === "info" && "text-primary",
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium leading-4 text-foreground">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11.5px] leading-4 text-muted">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="rounded p-0.5 text-muted-2 transition-colors hover:text-foreground"
              aria-label="Dismiss notification"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
