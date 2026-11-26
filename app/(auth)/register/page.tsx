import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { GraduateRegisterForm } from "@/components/auth/graduate-register-form";

export const metadata: Metadata = { title: "Graduate registration | GradLink" };

export default function GraduateRegisterPage() {
  return (
    <AuthShell
      variant="register"
      title="Create your graduate account"
      description="We'll match your record and confirm it's really you. Have your student number ready."
      footer={
        <p>
          Already registered?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <GraduateRegisterForm />
    </AuthShell>
  );
}
