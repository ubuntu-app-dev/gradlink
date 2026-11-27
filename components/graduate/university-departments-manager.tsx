"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, Plus, UserPlus } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Issued = { email: string; temporaryPassword: string; reset: boolean };

/** Shown once after creating an account or resetting a password. The password is not stored anywhere readable. */
function IssuedPassword({ issued, onClose }: { issued: Issued; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="rounded-2xl border border-green-200 bg-green-50 p-5 text-sm text-green-900">
      <p className="font-medium">
        {issued.reset ? "New temporary password for" : "Account created for"} {issued.email}
      </p>
      <p className="mt-2">
        Temporary password:{" "}
        <code className="rounded bg-white px-2 py-1 font-mono text-base">{issued.temporaryPassword}</code>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-2"
          onClick={async () => {
            await navigator.clipboard.writeText(issued.temporaryPassword);
            setCopied(true);
          }}
        >
          <Copy className="mr-1 h-3.5 w-3.5" />{copied ? "Copied" : "Copy"}
        </Button>
      </p>
      <p className="mt-2 text-green-800">
        Give it to the coordinator privately. It is shown only once. They sign in at /coordinator/login and must choose a new password straight away.
      </p>
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onClose}>Done</Button>
    </div>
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
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [newDept, setNewDept] = useState("");
  const [email, setEmail] = useState("");
  const activeDepartments = departments.filter((d) => d.active);
  const [departmentId, setDepartmentId] = useState(activeDepartments[0]?.id ?? "");

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const result = await fn();
      if (!result.ok) return setError(result.message ?? "Something went wrong.");
      after?.();
      router.refresh();
    });

  function addDepartment(e: FormEvent) {
    e.preventDefault();
    run(() => createDepartmentAction(newDept), () => setNewDept(""));
  }

  function addCoordinator(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      setError(null);
      const result = await createDepartmentCoordinatorAction({ email, departmentId });
      if (!result.ok) return setError(result.message);
      setIssued({ email: result.email, temporaryPassword: result.temporaryPassword, reset: false });
      setEmail("");
      router.refresh();
    });
  }

  function resetPassword(c: DepartmentCoordinator) {
    if (!confirm(`Issue a new temporary password for ${c.email}? Their current password stops working and they are signed out.`)) return;
    start(async () => {
      setError(null);
      const result = await resetDepartmentCoordinatorPasswordAction(c.id);
      if (!result.ok) return setError(result.message);
      setIssued({ email: result.email, temporaryPassword: result.temporaryPassword, reset: true });
      router.refresh();
    });
  }

  const select = "h-10 rounded-md border bg-white px-3 text-sm";

  return (
    <div className="space-y-10">
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {issued && <IssuedPassword issued={issued} onClose={() => setIssued(null)} />}

      {/* Departments */}
      <section aria-labelledby="departments-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <h2 id="departments-heading" className="text-lg font-medium">Departments</h2>
          <form onSubmit={addDepartment} className="flex gap-2">
            <Input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="e.g. College of Engineering" aria-label="New department name" className="w-64" />
            <Button type="submit" variant="outline" disabled={pending || newDept.trim().length < 2}><Plus className="mr-1 h-4 w-4" />Add</Button>
          </form>
        </div>
        {departments.length === 0 ? (
          <p className="rounded-2xl bg-muted p-6 text-body">No departments yet. Add one to start importing graduates.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {departments.map((d) => (
              <div key={d.id} className="rounded-2xl border bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{d.name}</p>
                  {!d.active && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">Inactive</span>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {d.graduateCount} graduates · {d.programCount} programs ·{" "}
                  <span className={cn(d.coordinatorCount === 0 && "font-medium text-amber-700")}>
                    {d.coordinatorCount === 0 ? "no active coordinator" : `${d.coordinatorCount} coordinator${d.coordinatorCount > 1 ? "s" : ""}`}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Coordinators */}
      <section aria-labelledby="coordinators-heading">
        <h2 id="coordinators-heading" className="mb-4 text-lg font-medium">Department coordinators</h2>

        <form onSubmit={addCoordinator} className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-5">
          <div className="min-w-60 flex-1 space-y-1">
            <label htmlFor="coord-email" className="text-sm font-medium">Email</label>
            <Input id="coord-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="coordinator@lnu.edu.ph" required />
          </div>
          <div className="space-y-1">
            <label htmlFor="coord-dept" className="block text-sm font-medium">Department</label>
            <select id="coord-dept" className={select} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required>
              {activeDepartments.length === 0 && <option value="">Add a department first</option>}
              {activeDepartments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <Button type="submit" disabled={pending || !email.trim() || !departmentId}><UserPlus className="mr-2 h-4 w-4" />Create account</Button>
        </form>

        {coordinators.length === 0 ? (
          <p className="rounded-2xl bg-muted p-6 text-body">No department coordinators yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="p-3 font-medium">Coordinator</th>
                  <th className="p-3 font-medium">Department</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coordinators.map((c) => (
                  <tr key={c.id} className="border-t align-middle">
                    <td className="p-3">
                      <div className="font-medium">{c.email}</div>
                      {c.mustChangePassword && <div className="text-xs text-amber-700">Hasn&apos;t set their own password yet</div>}
                    </td>
                    <td className="p-3">
                      <select
                        className={select}
                        value={c.departmentId ?? ""}
                        aria-label={`Department of ${c.email}`}
                        disabled={pending}
                        onChange={(e) => {
                          const target = departments.find((d) => d.id === e.target.value);
                          if (target && confirm(`Move ${c.email} to ${target.name}? They will be signed out.`))
                            run(() => moveDepartmentCoordinatorAction(c.id, target.id));
                        }}
                      >
                        {!c.departmentId && <option value="">— none —</option>}
                        {departments.map((d) => <option key={d.id} value={d.id} disabled={!d.active}>{d.name}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", c.status === "ACTIVE" ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground")}>
                        {c.status === "ACTIVE" ? "Active" : c.status === "DISABLED" ? "Disabled" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => resetPassword(c)}>
                          <KeyRound className="mr-1 h-3.5 w-3.5" />Reset password
                        </Button>
                        {c.status === "ACTIVE" ? (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={pending}
                            onClick={() => confirm(`Disable ${c.email}? They are signed out and can't sign in until you enable the account again.`) && run(() => setDepartmentCoordinatorActiveAction(c.id, false))}
                          >
                            Disable
                          </Button>
                        ) : (
                          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => run(() => setDepartmentCoordinatorActiveAction(c.id, true))}>
                            Enable
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
