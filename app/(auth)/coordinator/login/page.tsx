import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { CoordinatorLoginForm } from "@/components/auth/coordinator-login-form";

export const metadata: Metadata = { title: "Coordinator sign in | GradLink" };

export default function CoordinatorLoginPage() {
  return (
    <AuthShell
      variant="staff"
      title="Coordinator sign in"
      description="For department and university alumni coordinators."
      footer={
        <>
          <p>
            No account? Coordinator accounts are created by the university
            coordinator.
          </p>
          <p>
            Graduate?{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Graduate sign in
            </Link>
          </p>
        </>
      }
    >
      <CoordinatorLoginForm />
    </AuthShell>
  );
}
