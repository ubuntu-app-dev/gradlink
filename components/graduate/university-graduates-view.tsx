import { getUniversityGraduatesAction } from "@/lib/university/university-actions";
import type { SearchParams } from "@/lib/coordinator/list-query";
import { GraduatesTable } from "@/components/dashboard/graduates-table";
import { LoadNotice, PageHeader } from "./page-header";
import { GraduateImport } from "./university-graduate-import";

export async function UniversityGraduatesView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const result = await getUniversityGraduatesAction(await searchParams);

  return (
    <>
      <PageHeader
        eyebrow="Records"
        title="Graduates"
        description="Every graduate record across the university. Import the registrar's list; each graduate then claims their record and their department coordinator approves it."
      >
        <GraduateImport />
      </PageHeader>
      {result.ok ? (
        <GraduatesTable showDepartment data={result.data} emptyText="Import the registrar's CSV to add graduate records." />
      ) : (
        <LoadNotice message={result.message} />
      )}
    </>
  );
}
