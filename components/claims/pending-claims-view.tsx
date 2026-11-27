import { Suspense } from "react";
import { DepartmentShell } from "@/components/graduate/department-shell";
import { ClaimReviewList } from "@/components/claims/claim-review-list";
import { PageHeader } from "@/components/graduate/page-header";
import { Container } from "@/components/shared/container";
import { getPendingClaims } from "@/lib/claims/service";

/** The whole "Pending claims" screen. The route file only renders this, so its name stays unique. */
export async function PendingClaimsView() {
  const result = await getPendingClaims();

  return (
    <DepartmentShell>
      <main id="main">
        <Container className="max-w-5xl py-8">
          <PageHeader
            title="Pending Claims"
            description="These graduates asked you to confirm their identity because the university has no working contact for their record. Approve only when you are satisfied it is really them."
          />
          {result.ok ? (
            <ClaimReviewList initial={result.data} />
          ) : (
            <p role="status" className="rounded-2xl bg-muted p-6 text-body">
              {result.message}
            </p>
          )}
        </Container>
      </main>
    </DepartmentShell>
  );
}
