"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/** Shared by TextField and TextAreaField so every control looks and focuses the same. */
export const inputClassName = cn(
  "h-12 w-full rounded-xl border bg-white px-4 text-base transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground/70",
  "hover:border-muted-foreground/40 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15",
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/15",
);

export type TextFieldProps = React.ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Content placed inside the right edge of the input (for example a show/hide button). */
  adornment?: React.ReactNode;
};

/** A labelled input with an error message. Works with react-hook-form's register(), which passes `ref` as a prop. */
export function TextField({
  label,
  error,
  hint,
  adornment,
  id,
  className,
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClassName, adornment && "pr-14", className)}
          {...props}
        />
        {adornment && (
          <div className="absolute inset-y-0 right-1.5 flex items-center">
            {adornment}
          </div>
        )}
      </div>
      {error ? (
        <p
          id={`${fieldId}-error`}
          className="text-sm text-destructive motion-safe:animate-rise [animation-duration:0.3s]"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
