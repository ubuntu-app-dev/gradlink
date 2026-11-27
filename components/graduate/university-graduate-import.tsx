"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileUp, Upload } from "lucide-react";
import { commitGraduateImportAction, previewGraduateImportAction } from "@/lib/university/university-actions";
import type { ImportPreview } from "@/lib/university/university-import-service";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TEMPLATE =
  "studentNumber,firstName,lastName,graduationYear,department,program,major,email,phone\r\n" +
  "2020-00123,Juan,Dela Cruz,2024,College of Engineering,BS Civil Engineering,,juan.delacruz@example.com,09171234567\r\n";
const MAX_BYTES = 2 * 1024 * 1024;

const ACTION_LABEL = { create: "New", update: "Update", skip: "Skip" } as const;

/** Upload the registrar's CSV → see what would happen → confirm. Nothing is saved until "Import". */
export function GraduateImport() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [pending, start] = useTransition();

  function reset() {
    setFile(null);
    setPreview(null);
    setOnlyProblems(false);
    if (input.current) input.current.value = "";
  }

  async function choose(f: File | undefined) {
    setMessage(null);
    setPreview(null);
    if (!f) return;
    if (f.size > MAX_BYTES) return setMessage({ kind: "error", text: "The file is larger than 2 MB. Split it into smaller files." });
    if (!/\.csv$/i.test(f.name)) return setMessage({ kind: "error", text: "Choose a .csv file. In Excel: File → Save As → CSV UTF-8." });
    const text = await f.text();
    setFile({ name: f.name, text });
    start(async () => {
      const result = await previewGraduateImportAction(text);
      if (result.ok) {
        setPreview(result.preview);
        setOnlyProblems(result.preview.counts.errors > 0);
      } else setMessage({ kind: "error", text: result.message });
    });
  }

  function commit() {
    if (!file) return;
    start(async () => {
      const result = await commitGraduateImportAction(file.text);
      if (result.ok) {
        setMessage({
          kind: "success",
          text: `Imported: ${result.created} new, ${result.updated} updated${result.skipped ? `, ${result.skipped} skipped (already claimed)` : ""}.`,
        });
        reset();
        router.refresh();
      } else {
        setMessage({ kind: "error", text: result.message });
        if (result.preview) setPreview(result.preview);
      }
    });
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "graduates-template.csv" });
    a.click();
    URL.revokeObjectURL(url);
  }

  const rows = preview ? (onlyProblems ? preview.rows.filter((r) => r.errors.length || r.action === "skip") : preview.rows) : [];
  const ready = preview && preview.counts.errors === 0 && preview.counts.create + preview.counts.update > 0;

  return (
    <section className="rounded-2xl border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">Import graduates</h2>
          <p className="mt-1 max-w-[42em] text-sm text-muted-foreground">
            Upload a CSV with the columns <code className="text-xs">studentNumber, firstName, lastName, graduationYear, department, program, major, email, phone</code>.
            The last three are optional. Departments must already exist; new programs are created. A student number that is already on file
            updates that record, unless the graduate has already claimed it.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={downloadTemplate}><Download className="mr-2 h-4 w-4" />Template</Button>
          <Button type="button" onClick={() => input.current?.click()} disabled={pending}><FileUp className="mr-2 h-4 w-4" />Choose CSV</Button>
          <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
        </div>
      </div>

      {message && (
        <p role="status" className={cn("mt-4 rounded-lg px-4 py-3 text-sm", message.kind === "error" ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800")}>
          {message.text}
        </p>
      )}
      {pending && !preview && <p className="mt-4 text-sm text-muted-foreground">Checking {file?.name}…</p>}

      {preview && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-green-100 px-3 py-1 text-green-800">{preview.counts.create} new</span>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">{preview.counts.update} updates</span>
            {preview.counts.skip > 0 && <span className="rounded-full bg-muted px-3 py-1">{preview.counts.skip} skipped</span>}
            {preview.counts.errors > 0 && <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">{preview.counts.errors} with errors</span>}
            <label className="ml-auto flex items-center gap-2">
              <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
              Only show problems
            </label>
          </div>
          {preview.newPrograms.length > 0 && (
            <p className="text-sm text-muted-foreground">New programs that will be created: {preview.newPrograms.join(", ")}.</p>
          )}
          {preview.counts.errors > 0 && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
              Nothing will be imported until every row is valid. Fix the rows below in the file and upload it again.
            </p>
          )}

          <div className="max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted text-left">
                <tr>
                  <th className="p-2 font-medium">Line</th>
                  <th className="p-2 font-medium">Student no.</th>
                  <th className="p-2 font-medium">Name</th>
                  <th className="p-2 font-medium">Department / Program</th>
                  <th className="p-2 font-medium">Year</th>
                  <th className="p-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 500).map((r) => (
                  <tr key={r.line} className={cn("border-t align-top", r.errors.length && "bg-red-50/60")}>
                    <td className="p-2 text-muted-foreground">{r.line}</td>
                    <td className="p-2">{r.studentNumber}</td>
                    <td className="p-2">{r.fullName}</td>
                    <td className="p-2">{r.department}<div className="text-xs text-muted-foreground">{r.program}</div></td>
                    <td className="p-2">{r.graduationYear}</td>
                    <td className="p-2">
                      {r.errors.length ? (
                        <ul className="list-disc pl-4 text-red-800">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                      ) : (
                        <>
                          <span className="font-medium">{ACTION_LABEL[r.action]}</span>
                          {r.note && <div className="text-xs text-muted-foreground">{r.note}</div>}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 500 && <p className="border-t p-2 text-center text-xs text-muted-foreground">Showing the first 500 of {rows.length} rows.</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => { reset(); setMessage(null); }} disabled={pending}>Cancel</Button>
            <Button type="button" onClick={commit} disabled={!ready || pending}>
              <Upload className="mr-2 h-4 w-4" />
              {pending ? "Importing…" : `Import ${preview.counts.create + preview.counts.update} graduate${preview.counts.create + preview.counts.update === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
