import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { GraduateLoginForm } from "@/components/auth/graduate-login-form";

export const metadata: Metadata = { title: "Graduate sign in | GradLink" };

export default function GraduateLoginPage() {
  return (
    <AuthShell
      variant="login"
      title="Graduate sign in"
      description="Use the email you registered with."
      footer={
        <>
          <p>
            New here?{" "}
            <Link
              href="/register"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Create your graduate account
            </Link>
          </p>
          <p>
            Coordinator?{" "}
            <Link
              href="/coordinator/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Staff sign in
            </Link>
          </p>
        </>
      }
    >
      <GraduateLoginForm />
    </AuthShell>
  );
}
