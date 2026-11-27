import { Suspense } from "react";
import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { FeedbackHost } from "@/components/ui/feedback";
import { SidebarNav } from "@/components/graduate/sidebar-nav";
import { MobileNav } from "@/components/graduate/mobile-nav";
import { TemporaryPasswordBanner } from "@/components/graduate/temporary-password-banner";
import { departmentNav } from "@/data/department-nav";
import { universityNav } from "@/data/university-nav";
import { coordinatorSignOutAction } from "@/lib/auth/actions";
import { getShellContext, type ShellContext } from "@/lib/coordinator/shell-context";

type Role = "department" | "university";

const CONFIG = {
  department: { nav: departmentNav, label: "Department coordinator", settings: "/department/settings" },
  university: { nav: universityNav, label: "University coordinator", settings: "/university/settings" },
} as const;

function initials(email: string) {
  const name = email.split("@")[0].replace(/[^a-z]/gi, " ").trim();
  const parts = name.split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "?";
}

/** Who is signed in, with sign out. Used at the bottom of the sidebar and of the phone menu. */
function UserCard({ ctx }: { ctx: ShellContext }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-background p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground" aria-hidden="true">
        {initials(ctx.email)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={ctx.departmentName ?? ctx.roleLabel}>{ctx.departmentName ?? ctx.roleLabel}</p>
        <p className="truncate text-xs text-muted-foreground" title={ctx.email}>{ctx.email}</p>
      </div>
      <form action={coordinatorSignOutAction}>
        <button type="submit" className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Sign out">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

function UserCardSkeleton() {
  return <div className="h-[66px] animate-pulse rounded-2xl bg-muted" />;
}

async function SidebarNavWithCounts({ role }: { role: Role }) {
  const ctx = await getShellContext();
  return <SidebarNav items={[...CONFIG[role].nav]} label={CONFIG[role].label} badges={ctx.badges} />;
}

async function SidebarUser() {
  return <UserCard ctx={await getShellContext()} />;
}

async function PhoneMenu({ role }: { role: Role }) {
  const ctx = await getShellContext();
  return (
    <MobileNav
      items={[...CONFIG[role].nav]}
      label={CONFIG[role].label}
      badges={ctx.badges}
      footer={<UserCard ctx={ctx} />}
    />
  );
}

async function HeaderContext() {
  const ctx = await getShellContext();
  return (
    <p className="hidden truncate text-sm text-muted-foreground md:block">
      <span className="font-medium text-foreground">{ctx.departmentName ?? "Lyceum-Northwestern University"}</span>
      <span className="mx-2 text-border">/</span>
      {ctx.roleLabel}
    </p>
  );
}

/**
 * The frame for both coordinator portals: sidebar on desktop, a menu button on phones. The frame itself is static
 * (renders instantly); who's signed in and the waiting counts stream in.
 */
export function CoordinatorShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { nav, label, settings } = CONFIG[role];
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-white p-5 lg:flex">
        <Logo className="mt-1 mb-8" />
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          <Suspense fallback={<SidebarNav items={[...nav]} label={label} />}>
            <SidebarNavWithCounts role={role} />
          </Suspense>
        </div>
        <div className="mt-4">
          <Suspense fallback={<UserCardSkeleton />}>
            <SidebarUser />
          </Suspense>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-white/85 px-4 backdrop-blur sm:px-8">
          <Suspense fallback={<MobileNav items={[...nav]} label={label} />}>
            <PhoneMenu role={role} />
          </Suspense>
          <div className="lg:hidden">
            <Logo className="text-lg" />
          </div>
          <Suspense fallback={null}>
            <HeaderContext />
          </Suspense>
          <Link
            href={settings}
            className="ml-auto inline-flex h-10 items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            <Settings className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Account</span>
          </Link>
        </header>
        <Suspense fallback={null}>
          <TemporaryPasswordBanner settingsHref={settings} />
        </Suspense>
        <main id="main" className="px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
      <FeedbackHost />
    </div>
  );
}
