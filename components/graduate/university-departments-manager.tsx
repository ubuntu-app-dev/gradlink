"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Copy, KeyRound, Plus, UserCheck, UserPlus, UserX } from "lucide-react";
import {
  createDepartmentAction,
  createDepartmentCoordinatorAction,
  moveDepartmentCoordinatorAction,
  resetDepartmentCoordinatorPasswordAction,
  setDepartmentCoordinatorActiveAction,
} from "@/lib/university/university-actions";
import type { UniversityDepartment } from "@/lib/university/university-departments-service";
import type { DepartmentCoordinator } from "@/lib/university/university-coordinators-service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { confirmAction, toast } from "@/components/ui/feedback";
import { Field, Modal } from "@/components/ui/modal";
import { NativeSelect } from "@/components/ui/native-select";
import { RowMenu } from "@/components/ui/row-menu";
import { Pagination, useClientPage } from "@/components/ui/pagination";
import { EmptyState } from "@/components/dashboard/panel";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Issued = { email: string; temporaryPassword: string; reset: boolean };

/** Shown once after creating an account or resetting a password. The password is not stored anywhere readable. */
function IssuedPassword({ issued, onClose }: { issued: Issued | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal
      open={issued !== null}
      onOpenChange={(o) => {
        if (!o) {
          setCopied(false);
          onClose();
        }
      }}
      title={issued?.reset ? "New temporary password" : "Coordinator account created"}
      description={issued?.email}
      footer={<Button size="pill" onClick={onClose}>Done</Button>}
    >
      {issued && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-primary-soft p-4">
            <KeyRound className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <code className="flex-1 font-mono text-xl tracking-wider select-all">{issued.temporaryPassword}</code>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full bg-white"
              onClick={async () => {
                await navigator.clipboard.writeText(issued.temporaryPassword);
                setCopied(true);
              }}
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-body">
            <li>Give it to the coordinator privately. <strong className="text-foreground">It is shown only once.</strong></li>
            <li>They sign in at <code className="text-xs">/coordinator/login</code> and must choose their own password straight away.</li>
          </ul>
        </div>
      )}
    </Modal>
  );
}

export function DepartmentsManager({
  departments,
  coordinators,
}: {
  departments: UniversityDepartment[];
  coordinators: DepartmentCoordinator[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [issued, setIssued] = useState<Issued | null>(null);
  const [newDept, setNewDept] = useState("");
  const [email, setEmail] = useState("");
  const activeDepartments = departments.filter((d) => d.active);
  const { rows: coordinatorPage, bind: pager } = useClientPage(coordinators, 10);
  const [departmentId, setDepartmentId] = useState(activeDepartments[0]?.id ?? "");

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, success?: string, after?: () => void) =>
    start(async () => {
      const result = await fn();
      if (!result.ok) return toast.error(result.message ?? "Something went wrong.");
      if (success) toast.success(success);
      after?.();
      router.refresh();
    });

  function addDepartment(e: FormEvent) {
    e.preventDefault();
    run(() => createDepartmentAction(newDept), "Department added.", () => setNewDept(""));
  }

  function addCoordinator(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await createDepartmentCoordinatorAction({ email, departmentId });
      if (!result.ok) return toast.error(result.message);
      setIssued({ email: result.email, temporaryPassword: result.temporaryPassword, reset: false });
      setEmail("");
      router.refresh();
    });
  }

  async function resetPassword(c: DepartmentCoordinator) {
    const ok = await confirmAction({
      title: `Reset ${c.email}'s password?`,
      description: "Their current password stops working and they're signed out everywhere. You'll get a new temporary password to give them.",
      confirmLabel: "Reset password",
    });
    if (!ok) return;
    start(async () => {
      const result = await resetDepartmentCoordinatorPasswordAction(c.id);
      if (!result.ok) return toast.error(result.message);
      setIssued({ email: result.email, temporaryPassword: result.temporaryPassword, reset: true });
      router.refresh();
    });
  }

  async function toggleActive(c: DepartmentCoordinator) {
    if (c.status === "ACTIVE") {
      const ok = await confirmAction({
        title: `Disable ${c.email}?`,
        description: "They're signed out at once and can't sign in until you enable the account again.",
        confirmLabel: "Disable account",
        tone: "danger",
      });
      if (!ok) return;
      run(() => setDepartmentCoordinatorActiveAction(c.id, false), "Account disabled.");
    } else run(() => setDepartmentCoordinatorActiveAction(c.id, true), "Account enabled.");
  }

  async function move(c: DepartmentCoordinator, target: UniversityDepartment) {
    const ok = await confirmAction({
      title: `Move ${c.email} to ${target.name}?`,
      description: "They'll be signed out and will only see that department from now on.",
      confirmLabel: "Move coordinator",
    });
    if (ok) run(() => moveDepartmentCoordinatorAction(c.id, target.id), "Coordinator moved.");
  }

  return (
    <div className="space-y-10">
      <IssuedPassword issued={issued} onClose={() => setIssued(null)} />

      <section aria-labelledby="departments-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="departments-heading" className="text-xl font-medium tracking-tight">Departments</h2>
            <p className="text-sm text-muted-foreground">Each needs at least one active coordinator to approve its graduates&apos; claims.</p>
          </div>
          <form onSubmit={addDepartment} className="flex w-full gap-2 sm:w-auto">
            <Input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="New department name" aria-label="New department name" className="sm:w-72" />
            <Button type="submit" variant="outline" size="pill" className="h-11" disabled={pending || newDept.trim().length < 2}>
              <Plus className="size-4" aria-hidden="true" />Add
            </Button>
          </form>
        </div>
        {departments.length === 0 ? (
          <EmptyState icon={Building2} title="No departments yet" description="Add one to start importing graduates and creating coordinator accounts." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <div key={d.id} className={cn("rounded-2xl border bg-white p-5", !d.active && "opacity-60")}>
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    <Building2 className="size-5" aria-hidden="true" />
                  </span>
                  <p className="min-w-0 flex-1 leading-snug font-medium">{d.name}</p>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-muted/60 px-3 py-2">
                    <dt className="text-xs text-muted-foreground">Graduates</dt>
                    <dd className="font-medium tabular-nums">{d.graduateCount}</dd>
                  </div>
                  <div className="rounded-xl bg-muted/60 px-3 py-2">
                    <dt className="text-xs text-muted-foreground">Programs</dt>
                    <dd className="font-medium tabular-nums">{d.programCount}</dd>
                  </div>
                </dl>
                <div className="mt-3">
                  {!d.active ? (
                    <Badge>Inactive</Badge>
                  ) : d.coordinatorCount === 0 ? (
                    <Badge tone="danger"><UserX className="size-3" aria-hidden="true" />No coordinator</Badge>
                  ) : (
                    <Badge tone="success">{d.coordinatorCount} {d.coordinatorCount === 1 ? "coordinator" : "coordinators"}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="coordinators-heading">
        <div className="mb-4">
          <h2 id="coordinators-heading" className="text-xl font-medium tracking-tight">Department coordinators</h2>
          <p className="text-sm text-muted-foreground">Only you can create these accounts. Each gets a temporary password to change on first sign-in.</p>
        </div>

        <form onSubmit={addCoordinator} className="mb-4 grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-[minmax(0,1fr)_16rem_auto] sm:items-end">
          <Field label="Email" htmlFor="coord-email">
            <Input id="coord-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@lnu.edu.ph" required />
          </Field>
          <Field label="Department" htmlFor="coord-dept">
            <NativeSelect id="coord-dept" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
              {activeDepartments.length === 0 && <option value="">Add a department first</option>}
              {activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </NativeSelect>
          </Field>
          <Button type="submit" size="pill" className="h-11" disabled={pending || !email.trim() || !departmentId}>
            <UserPlus className="size-4" aria-hidden="true" />Create account
          </Button>
        </form>

        {coordinators.length === 0 ? (
          <EmptyState compact icon={UserPlus} title="No department coordinators yet" />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-white">
            <ul className="divide-y">
              {coordinatorPage.map((c) => (
                <li key={c.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_18rem_7rem_2.25rem] md:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary" aria-hidden="true">
                      {c.email.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{c.email}</p>
                      {c.mustChangePassword ? (
                        <p className="text-xs text-warning">Hasn&apos;t set their own password yet</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Since {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</p>
                      )}
                    </div>
                  </div>
                  <NativeSelect
                    value={c.departmentId ?? ""}
                    aria-label={`Department of ${c.email}`}
                    disabled={pending}
                    onChange={(e) => {
                      const target = departments.find((d) => d.id === e.target.value);
                      if (target) void move(c, target);
                    }}
                  >
                    {!c.departmentId && <option value="">— none —</option>}
                    {departments.map((d) => <option key={d.id} value={d.id} disabled={!d.active}>{d.name}</option>)}
                  </NativeSelect>
                  <div>
                    <Badge tone={c.status === "ACTIVE" ? "success" : "neutral"}>{c.status === "ACTIVE" ? "Active" : c.status === "DISABLED" ? "Disabled" : "Inactive"}</Badge>
                  </div>
                  <RowMenu
                    label={`Actions for ${c.email}`}
                    actions={[
                      { label: "Reset password", icon: KeyRound, onSelect: () => resetPassword(c) },
                      { label: c.status === "ACTIVE" ? "Disable account" : "Enable account", icon: c.status === "ACTIVE" ? UserX : UserCheck, onSelect: () => toggleActive(c), danger: c.status === "ACTIVE" },
                    ]}
                  />
                </li>
              ))}
            </ul>
            <Pagination {...pager} noun="coordinators" className="border-t px-5 py-3" />
          </div>
        )}
      </section>
    </div>
  );
}
