"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Dialog, SegmentedControl } from "frosted-ui";
import { LiquidGlass } from "./liquid-glass";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./primitives";

const MODAL_WIDTHS = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" } as const;

/* ------------------------------------------------------------------ modal */
export const Modal = memo(function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  if (!open) return null;
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Content className={cn("w-full", MODAL_WIDTHS[size])}>
        <Dialog.Title>{title}</Dialog.Title>
        {description ? <Dialog.Description>{description}</Dialog.Description> : null}
        <div className="max-h-[62vh] overflow-y-auto py-4">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2">{footer}</div>}
      </Dialog.Content>
    </Dialog.Root>
  );
});

/* ------------------------------------------------------------------ sheet */
export const Sheet = memo(function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[95]">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        className={cn(
          "absolute right-0 top-0 flex h-full w-full flex-col glass animate-slide-in",
          width,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-[14px] font-medium">{title}</h2>
            {description && <p className="mt-0.5 text-[11.5px] text-muted">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
            aria-label="Close panel"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="border-t border-border px-5 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
});

/* --------------------------------------------------------------- dropdown */
export const Dropdown = memo(function Dropdown({
  trigger,
  children,
  align = "end",
  className,
}: {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "start" | "end";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          className={cn(
            "absolute z-50 mt-1.5 min-w-[190px] overflow-hidden rounded-lg glass p-1 animate-scale-in",
            align === "end" ? "right-0" : "left-0",
            className,
          )}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      )}
    </div>
  );
});

export const DropdownItem = memo(function DropdownItem({
  children,
  onClick,
  icon,
  danger,
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition-colors",
        danger ? "text-danger hover:bg-danger-soft" : "text-foreground hover:bg-surface-2",
      )}
    >
      {icon && <span className="text-muted-2">{icon}</span>}
      {children}
    </button>
  );
});

/* ------------------------------------------------------------------- tabs */
export function Tabs<T extends string>({
  tabs,
  value,
  onValueChange,
  className,
  size = "md",
}: {
  tabs: { id: T; label: string; count?: number; icon?: ReactNode }[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef(false);
  const [thumb, setThumb] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [glide, setGlide] = useState(false);

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const el = list.querySelector<HTMLElement>('[data-state="active"]');
    if (!el) return;
    const next = {
      x: Math.round(el.offsetLeft),
      y: Math.round(el.offsetTop),
      w: Math.round(el.offsetWidth),
      h: Math.round(el.offsetHeight),
    };
    if (next.w < 4 || next.h < 4) return;
    setThumb((prev) =>
      prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
        ? prev
        : next,
    );
  }, []);

  // Keep a single ResizeObserver for the lifetime of the tab list instead of recreating it on every tab switch.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(list);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [measure]);

  // Measure via rAF so mount never forces synchronous layout during route paint.
  useEffect(() => {
    let raf = requestAnimationFrame(measure);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!glideRef.current) {
      timer = setTimeout(() => {
        glideRef.current = true;
        setGlide(true);
      }, 60);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [value, tabs.length, measure]);

  return (
    <SegmentedControl.Root value={value} onValueChange={(v) => onValueChange(v as T)} className={className}>
      <SegmentedControl.List ref={listRef}>
        {tabs.map((tab) => (
          <SegmentedControl.Trigger key={tab.id} value={tab.id} className={cn("gap-1.5", size === "sm" && "text-[11px]")}>
            {tab.icon}
            {tab.label}
            {typeof tab.count === "number" && <span className="tabular text-[10px] opacity-70">{tab.count}</span>}
          </SegmentedControl.Trigger>
        ))}
        {thumb && (
          <LiquidGlass
            w={thumb.w}
            h={thumb.h}
            radius={thumb.h / 2}
            motionKey={value}
            className="pointer-events-none absolute left-0 top-0 z-10"
            style={{
              width: thumb.w,
              height: thumb.h,
              transform: `translate(${thumb.x}px, ${thumb.y}px)`,
              transition: glide ? "transform 480ms cubic-bezier(0.34, 1.3, 0.5, 1), width 480ms cubic-bezier(0.34, 1.3, 0.5, 1)" : "none",
            }}
          />
        )}
      </SegmentedControl.List>
    </SegmentedControl.Root>
  );
}

export const ConfirmDialog = memo(function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            size="sm"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[12.5px] leading-5 text-muted">
        This action is written to the audit log with your name, timestamp and IP address.
      </p>
    </Modal>
  );
});
