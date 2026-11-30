"use client";

import { Checkbox as FrostedCheckbox, Switch as FrostedSwitch } from "frosted-ui";
import { forwardRef, useId } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, Search, X } from "lucide-react";

const base =
  "w-full rounded-lg border border-border bg-surface px-3 text-[13px] text-foreground placeholder:text-muted-2 transition-colors focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(base, "h-9", className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(base, "min-h-24 py-2 leading-5", className)} {...props} />;
  },
);

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(base, "h-9 appearance-none pr-8", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-2" />
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  required,
  className,
}: {
  label: ReactNode;
  hint?: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-center gap-1 text-[11.5px] font-medium text-foreground">
        {label}
        {required && <span className="text-danger">*</span>}
      </label>
      <div id={id}>{children}</div>
      {error ? (
        <p className="text-[11px] text-danger">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-2">{hint}</p>
      ) : null}
    </div>
  );
}

export function SearchInput({
  value,
  onValueChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-2" />
      <input
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        className={cn(base, "h-8 pl-8 pr-7 text-[12.5px]")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onValueChange("")}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-2 hover:bg-surface-2 hover:text-foreground"
          aria-label="Clear search"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  disabled,
  label,
  description,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: ReactNode;
  description?: string;
}) {
  const control = <FrostedSwitch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} size="1" />;

  if (!label) return control;

  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <div className="text-[12.5px] font-medium text-foreground">{label}</div>
        {description && <p className="mt-0.5 text-[11.5px] leading-4 text-muted">{description}</p>}
      </div>
      {control}
    </div>
  );
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  indeterminate,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  indeterminate?: boolean;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-foreground">
      <FrostedCheckbox
        checked={indeterminate ? "indeterminate" : checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        size="1"
      />
      {label}
    </label>
  );
}

export function RadioCards<T extends string>({
  value,
  onValueChange,
  options,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: { id: T; title: string; description: string; icon?: ReactNode }[];
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onValueChange(option.id)}
            className={cn(
              "flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors",
              selected
                ? "border-primary/50 bg-primary-soft"
                : "border-border bg-surface hover:border-border-strong",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                selected ? "border-primary" : "border-border-strong",
              )}
            >
              {selected && <span className="size-2 rounded-full bg-primary" />}
            </span>
            <span>
              <span className="block text-[12px] font-medium">{option.title}</span>
              <span className="mt-0.5 block text-[11px] leading-4 text-muted">{option.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
