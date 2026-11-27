import { connection } from "next/server";
import { getUniversityGraduatesAction } from "@/lib/university/university-actions";
import { LoadNotice, PageHeader } from "./page-header";
import { GraduateImport } from "./university-graduate-import";
import { UniversityGraduatesTable } from "./university-graduates-table";

export async function UniversityGraduatesView() {
  await connection();
  const result = await getUniversityGraduatesAction();

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Graduates"
        description="Every graduate record across the university. Import the registrar's list here; each graduate then claims their record, and their department coordinator approves the claim."
      />
      <GraduateImport />
      {result.ok ? <UniversityGraduatesTable graduates={result.data} /> : <LoadNotice message={result.message} />}
    </div>
  );
}
