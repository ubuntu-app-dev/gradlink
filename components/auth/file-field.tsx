"use client";

import { useId, useState } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { formatBytes } from "@/lib/uploads/diploma-rules";
import { cn } from "@/lib/utils";

type FileFieldProps = {
  label: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
  hint?: string;
  error?: string | null;
  /** Shown inside the drop area, under "Choose a file or drop it here". */
  rules?: string;
};

/** A drop area that is also a real, keyboard-reachable file input. */
export function FileField({
  label,
  accept,
  file,
  onChange,
  hint,
  error,
  rules,
}: FileFieldProps) {
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="file"
          accept={accept}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="peer sr-only"
          onChange={(e) => {
            onChange(e.target.files?.[0] ?? null);
            e.target.value = ""; // so choosing the same file again still fires
          }}
        />
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onChange(dropped);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed bg-white px-4 py-8 text-center transition-[border-color,background-color,box-shadow] duration-200",
            "hover:border-primary/60 hover:bg-primary-soft/40 peer-focus-visible:border-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/15",
            dragging && "border-primary bg-primary-soft",
            error && "border-destructive",
          )}
        >
          <UploadCloud
            className={cn(
              "size-7 text-primary transition-transform duration-200",
              dragging && "-translate-y-1",
            )}
            aria-hidden="true"
          />
          <span className="font-medium">
            {file ? "Choose a different file" : "Choose a file or drop it here"}
          </span>
          {rules && (
            <span className="text-sm text-muted-foreground">{rules}</span>
          )}
        </label>
      </div>

      {file && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-sm motion-safe:animate-rise [animation-duration:0.3s]">
          <span className="flex min-w-0 items-center gap-2">
            <FileText
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="truncate font-medium">{file.name}</span>
            <span className="shrink-0 text-muted-foreground">
              {formatBytes(file.size)}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove file"
            className="grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
