import Link from "next/link";
import { requireCoordinator } from "@/lib/auth/session";

/** Shown on every coordinator page while the account still uses the temporary password it was issued. */
export async function TemporaryPasswordBanner({ settingsHref }: { settingsHref: string }) {
  const me = await requireCoordinator();
  if (!me.mustChangePassword) return null;
  return (
    <div role="alert" className="border-b border-warning/20 bg-warning-soft px-4 py-3 text-sm text-warning sm:px-8">
      You&apos;re signed in with a temporary password.{" "}
      <Link href={settingsHref} className="font-medium underline">Choose your own password now</Link>.
    </div>
  );
}
