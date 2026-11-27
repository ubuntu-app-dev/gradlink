"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * In-app replacements for window.confirm() and window.alert(): styled, accessible, and non-blocking.
 *
 *   if (await confirmAction({ title: "Delete this job?", tone: "danger", confirmLabel: "Delete" })) …
 *   toast.success("Job posted");  toast.error(result.message);
 *
 * Mount <FeedbackHost /> once per layout (the coordinator shell does).
 */

type ConfirmRequest = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  resolve: (ok: boolean) => void;
};
type Toast = { id: number; kind: "success" | "error"; message: string };
type State = { confirm: ConfirmRequest | null; toasts: Toast[] };

let state: State = { confirm: null, toasts: [] };
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER_STATE: State = { confirm: null, toasts: [] };

/** Ask before a destructive or significant action. Resolves true when confirmed. */
export function confirmAction(options: Omit<ConfirmRequest, "resolve">): Promise<boolean> {
  return new Promise((resolve) => {
    state.confirm?.resolve(false); // only one at a time
    emit({ confirm: { ...options, resolve } });
  });
}

let nextId = 1;
function push(kind: Toast["kind"], message: string) {
  const id = nextId++;
  emit({ toasts: [...state.toasts.slice(-2), { id, kind, message }] });
  return id;
}
const dismiss = (id: number) => emit({ toasts: state.toasts.filter((t) => t.id !== id) });

export const toast = {
  success: (message: string): void => void push("success", message),
  error: (message: string): void => void push("error", message),
};

function ToastItem({ t }: { t: Toast }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), t.kind === "error" ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [t.id, t.kind]);
  const Icon = t.kind === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={t.kind === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border bg-white p-4 text-sm shadow-[0_18px_40px_-20px_rgb(43_9_20/0.45)] motion-safe:animate-rise"
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", t.kind === "success" ? "text-success" : "text-danger")} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-foreground">{t.message}</p>
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        className="-m-1 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Dismiss"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function FeedbackHost() {
  const s = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  const request = s.confirm;
  const close = (ok: boolean) => {
    request?.resolve(ok);
    emit({ confirm: null });
  };

  return (
    <>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
      >
        {s.toasts.map((t) => (
          <ToastItem key={t.id} t={t} />
        ))}
      </div>

      <AlertDialog.Root open={!!request} onOpenChange={(open) => !open && close(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 shadow-[0_30px_60px_-28px_rgb(43_9_20/0.55)] transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {request && (
              <>
                <AlertDialog.Title className="text-lg font-medium tracking-tight">{request.title}</AlertDialog.Title>
                {request.description && (
                  <AlertDialog.Description className="mt-2 text-sm text-body">{request.description}</AlertDialog.Description>
                )}
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" size="pill" onClick={() => close(false)}>
                    {request.cancelLabel ?? "Cancel"}
                  </Button>
                  <Button
                    size="pill"
                    autoFocus
                    onClick={() => close(true)}
                    className={cn(request.tone === "danger" && "bg-danger text-white hover:bg-danger/90")}
                  >
                    {request.confirmLabel ?? "Confirm"}
                  </Button>
                </div>
              </>
            )}
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
