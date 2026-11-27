import { ClaimReviewList } from "@/components/claims/claim-review-list";
import { LoadNotice, PageHeader } from "@/components/graduate/page-header";
import { getPendingClaims } from "@/lib/claims/service";

/** The whole "Pending claims" screen. The layout supplies the coordinator shell. */
export async function PendingClaimsView() {
  const result = await getPendingClaims();

  return (
    <>
      <PageHeader
        eyebrow="Account claims"
        title="Pending claims"
        description="Graduates who found their record and created an account. They can't sign in until you confirm it's really them."
      />
      {result.ok ? <ClaimReviewList initial={result.data} /> : <LoadNotice message={result.message} />}
    </>
  );
}
