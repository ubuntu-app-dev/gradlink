import { connection } from "next/server";
import { getDepartmentCoordinatorsAction, getUniversityDepartmentsAction } from "@/lib/university/university-actions";
import { LoadNotice, PageHeader } from "./page-header";
import { DepartmentsManager } from "./university-departments-manager";

export async function UniversityDepartmentsView() {
  await connection();
  const [departments, coordinators] = await Promise.all([
    getUniversityDepartmentsAction(),
    getDepartmentCoordinatorsAction(),
  ]);

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Departments & Coordinators"
        description="Add departments and create their coordinator accounts. Only you can create department coordinator accounts; there is no public sign-up for them."
      />
      {!departments.ok ? (
        <LoadNotice message={departments.message} />
      ) : !coordinators.ok ? (
        <LoadNotice message={coordinators.message} />
      ) : (
        <DepartmentsManager departments={departments.data} coordinators={coordinators.data} />
      )}
    </div>
  );
}
