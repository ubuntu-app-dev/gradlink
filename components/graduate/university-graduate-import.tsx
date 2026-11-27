"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Download, FileSpreadsheet, Upload, UploadCloud } from "lucide-react";
import { commitGraduateImportAction, previewGraduateImportAction } from "@/lib/university/university-actions";
import type { ImportPreview } from "@/lib/university/university-import-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/feedback";
import { Modal } from "@/components/ui/modal";
import { Pagination, useClientPage } from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

const TEMPLATE =
  "studentNumber,firstName,lastName,graduationYear,department,program,major,email,phone\r\n" +
  "2020-00123,Juan,Dela Cruz,2024,College of Engineering,BS Civil Engineering,,juan.delacruz@example.com,09171234567\r\n";
const MAX_BYTES = 2 * 1024 * 1024;
const COLUMNS = ["studentNumber", "firstName", "lastName", "graduationYear", "department", "program", "major", "email", "phone"];
const OPTIONAL = new Set(["major", "email", "phone"]);
const ACTION = {
  create: { label: "New", tone: "success" },
  update: { label: "Update", tone: "info" },
  skip: { label: "Skip", tone: "neutral" },
} as const;

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "graduates-template.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

/** "Import graduates" button → dialog: drop the registrar's CSV → preview what will happen → import. */
export function GraduateImport() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pending, start] = useTransition();

  function reset() {
    setFile(null);
    setPreview(null);
    setError(null);
    setOnlyProblems(false);
    if (input.current) input.current.value = "";
  }

  async function choose(f: File | undefined) {
    setError(null);
    setPreview(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) return setError("Choose a .csv file. In Excel: File → Save As → CSV UTF-8.");
    if (f.size > MAX_BYTES) return setError("The file is larger than 2 MB. Split it into smaller files.");
    const text = await f.text();
    setFile({ name: f.name, text });
    start(async () => {
      const result = await previewGraduateImportAction(text);
      if (result.ok) {
        setPreview(result.preview);
        setOnlyProblems(result.preview.counts.errors > 0);
      } else setError(result.message);
    });
  }

  function commit() {
    if (!file) return;
    start(async () => {
      const result = await commitGraduateImportAction(file.text);
      if (result.ok) {
        toast.success(
          `Imported ${result.created} new and ${result.updated} updated graduate records${result.skipped ? ` (${result.skipped} skipped: already claimed)` : ""}.`,
        );
        reset();
        setOpen(false);
        router.refresh();
      } else {
        setError(result.message);
        if (result.preview) setPreview(result.preview);
      }
    });
  }

  const rows = preview ? (onlyProblems ? preview.rows.filter((r) => r.errors.length || r.action === "skip") : preview.rows) : [];
  const count = preview ? preview.counts.create + preview.counts.update : 0;
  const { rows: pageRows, bind: pager } = useClientPage(rows, 50, `${file?.name}:${onlyProblems}`);
  const ready = preview && preview.counts.errors === 0 && count > 0;

  return (
    <>
      <Button size="pill" onClick={() => setOpen(true)}>
        <Upload className="size-4" aria-hidden="true" />
        Import graduates
      </Button>

      <Modal
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) reset();
        }}
        size="lg"
        title="Import graduates"
        description="Upload the registrar's list as a CSV. Nothing is saved until you confirm."
        footer={
          preview ? (
            <>
              <Button variant="outline" size="pill" onClick={reset} disabled={pending}>Choose another file</Button>
              <Button size="pill" onClick={commit} disabled={!ready || pending}>
                {pending ? "Importing…" : `Import ${count} ${count === 1 ? "graduate" : "graduates"}`}
              </Button>
            </>
          ) : (
            <Button variant="outline" size="pill" onClick={downloadTemplate}>
              <Download className="size-4" aria-hidden="true" />
              Download template
            </Button>
          )
        }
      >
        {error && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        {!preview ? (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void choose(e.dataTransfer.files?.[0]);
              }}
              disabled={pending}
              className={cn(
                "flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                dragging ? "border-primary bg-primary-soft" : "border-border bg-background hover:border-primary/40 hover:bg-primary-soft/40",
              )}
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                {pending ? <FileSpreadsheet className="size-6 animate-pulse" aria-hidden="true" /> : <UploadCloud className="size-6" aria-hidden="true" />}
              </span>
              <span className="mt-4 font-medium">{pending ? `Checking ${file?.name}…` : "Drop a CSV here, or click to choose"}</span>
              <span className="mt-1 text-sm text-muted-foreground">Up to 5,000 graduates or 2 MB per file</span>
            </button>
            <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />

            <div>
              <p className="text-sm font-medium">Columns</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLUMNS.map((c) => (
                  <code key={c} className={cn("rounded-md px-2 py-1 text-xs", OPTIONAL.has(c) ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary-soft-foreground")}>
                    {c}{OPTIONAL.has(c) && " (optional)"}
                  </code>
                ))}
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-body">
                <li>Departments must already exist. New programs are created for you.</li>
                <li>A student number already on file updates that record, unless the graduate has claimed it.</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-medium">
                <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
                {file?.name}
              </span>
              <Badge tone="success">{preview.counts.create} new</Badge>
              <Badge tone="info">{preview.counts.update} updates</Badge>
              {preview.counts.skip > 0 && <Badge>{preview.counts.skip} skipped</Badge>}
              {preview.counts.errors > 0 && <Badge tone="danger">{preview.counts.errors} with errors</Badge>}
              <label className="ml-auto flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-primary" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
                Only problems
              </label>
            </div>

            {preview.counts.errors > 0 && (
              <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
                Nothing is imported until every row is valid. Fix these rows in the file and upload it again.
              </p>
            )}
            {preview.newPrograms.length > 0 && (
              <p className="text-sm text-muted-foreground">New programs: {preview.newPrograms.join(", ")}.</p>
            )}

            <div className="max-h-[22rem] overflow-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left text-xs tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Line</th>
                    <th className="px-3 py-2 font-medium">Graduate</th>
                    <th className="px-3 py-2 font-medium">Department / program</th>
                    <th className="px-3 py-2 font-medium">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageRows.map((r) => (
                    <tr key={r.line} className={cn("align-top", r.errors.length > 0 && "bg-danger-soft/50")}>
                      <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{r.line}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium">{r.fullName}</div>
                        <div className="text-xs text-muted-foreground">{r.studentNumber} · {r.graduationYear}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        {r.department}
                        <div className="text-xs text-muted-foreground">{r.program}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        {r.errors.length ? (
                          <ul className="space-y-0.5 text-danger">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                        ) : (
                          <>
                            <Badge tone={ACTION[r.action].tone}>{ACTION[r.action].label}</Badge>
                            {r.note && <div className="mt-1 text-xs text-muted-foreground">{r.note}</div>}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pager} noun="rows" />
          </div>
        )}
      </Modal>
    </>
  );
}
