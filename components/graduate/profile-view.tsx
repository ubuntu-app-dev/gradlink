import Link from "next/link"
import { connection } from "next/server"
import { Reveal } from "@/components/shared/reveal"
import { readProfile } from "@/lib/graduate/graduate-service"
import { computeProfileCompletion } from "@/lib/profile/profile-completion"
import { LoadNotice, PageHeader } from "./page-header"
import { ProfileSections } from "./profile-sections"

export async function ProfileView() {
  await connection()
  const result = await readProfile()
  if (!result.ok) return <LoadNotice message={result.message} />

  const profile = result.data
  const { percent, next } = computeProfileCompletion(profile)
  return (
    <div className="max-w-3xl">
      <PageHeader title="My profile" description="Keep your details current so your department can reach you and report accurately." />
      <Reveal className="mb-6 rounded-2xl border bg-white p-6">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <p className="font-medium">Profile completion</p>
          <p className="text-2xl font-medium tabular-nums">{percent}%</p>
        </div>
        <div className="h-2.5 rounded-full bg-muted" role="progressbar" aria-label="Profile completion" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full origin-left scale-x-0 rounded-full bg-primary transition-transform duration-1000 ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none" style={{ width: `${percent}%`, transitionDelay: "200ms" }} />
        </div>
        <p className="mt-3 text-sm text-body">
          {next ? <>Next up: <Link href={next.href} className="font-medium text-primary underline-offset-4 hover:underline">{next.label}</Link> (+{next.gain}%).</> : "Everything is filled in. Thank you."}
        </p>
      </Reveal>
      <ProfileSections profile={profile} />
    </div>
  )
}
