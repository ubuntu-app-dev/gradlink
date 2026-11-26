import { ClaimReviewList } from "@/components/claims/claim-review-list";
import { Logo } from "@/components/layout/logo";
import { Container } from "@/components/shared/container";
import { demoClaims } from "@/data/claims-demo";

/** The whole "Pending claims" screen. The route file only renders this, so its name stays unique. */
export function PendingClaimsView() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white">
        <Container className="flex h-16 items-center justify-between">
          <Logo />
          <span className="text-sm text-muted-foreground">
            Department coordinator
          </span>
        </Container>
      </header>
      <main id="main">
        <Container className="max-w-3xl py-12">
          <h1 className="mb-2 text-3xl font-medium tracking-tight md:text-4xl">
            Pending claims
          </h1>
          <p className="mb-8 max-w-[38em] text-body">
            These graduates asked you to confirm their identity because the
            university has no working contact for their record. Approve only
            when you are satisfied it is really them.
          </p>
          <p className="mb-8 rounded-xl bg-muted p-4 text-sm text-muted-foreground">
            Sample data. Before this page goes live, require the department
            coordinator role and load only the claims of that coordinator&apos;s
            own department.
          </p>
          <ClaimReviewList initial={demoClaims} />
        </Container>
      </main>
    </div>
  );
}
