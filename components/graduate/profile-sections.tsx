"use client"

import { useState } from "react"
import { TextField } from "@/components/auth/text-field"
import { addressSchema, certificationsSchema, personalSchema, photoSchema, skillsSchema, socialSchema } from "@/lib/graduate/graduate-schemas"
import { removePhotoAction, saveAddressAction, saveCertificationsAction, savePersonalAction, savePhotoAction, saveSkillsAction, saveSocialAction } from "@/lib/graduate/graduate-actions"
import type { GraduateProfile } from "@/types/graduate"
import { ListEditor, PhotoField } from "./profile-editors"
import { SaveBar, useSave } from "./save-controls"

/** The section ids match the links on the dashboard's completion checklist (#address, #photo, ...). */
function Card({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border bg-white p-6 sm:p-8">
      <h2 className="text-xl font-medium tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

const Row = ({ k, v }: { k: string; v?: string }) => (
  <div className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v || "Not added"}</dd></div>
)

export function ProfileSections({ profile }: { profile: GraduateProfile }) {
  return (
    <div className="space-y-6">
      <PersonalCard profile={profile} />
      <section id="academic" className="scroll-mt-24 rounded-2xl border bg-white p-6 sm:p-8">
        <h2 className="text-xl font-medium tracking-tight">Academic background</h2>
        <p className="mt-1 text-sm text-muted-foreground">From your university record, so you can&apos;t change it here. If something is wrong, ask your department coordinator.</p>
        <dl className="mt-6 divide-y rounded-xl bg-muted px-5 text-sm">
          <Row k="Degree" v={profile.program} />
          <Row k="Major" v={profile.major} />
          <Row k="Year graduated" v={String(profile.graduationYear)} />
        </dl>
      </section>
      <AddressCard profile={profile} />
      <PhotoCard profile={profile} />
      <SocialCard profile={profile} />
      <SkillsCard profile={profile} />
      <CertificationsCard profile={profile} />
    </div>
  )
}

function PersonalCard({ profile }: { profile: GraduateProfile }) {
  const [contactNumber, setContactNumber] = useState(profile.contactNumber ?? "")
  const { state, run, fail } = useSave()
  return (
    <Card id="personal" title="Personal information" description="Your name comes from your university record. Your email is changed under Account settings.">
      <form noValidate onSubmit={async (e) => {
        e.preventDefault()
        const p = personalSchema.safeParse({ contactNumber })
        if (!p.success) return fail("Check the highlighted field.", { contactNumber: p.error.issues[0].message })
        await run(() => savePersonalAction({ contactNumber }))
      }}>
        <dl className="mb-5 divide-y rounded-xl bg-muted px-5 text-sm"><Row k="Name" v={profile.fullName} /><Row k="Email" v={profile.email} /></dl>
        <TextField label="Contact number" type="tel" autoComplete="tel" inputMode="tel" placeholder="0917 000 0000" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} error={state.errors?.contactNumber} />
        <SaveBar state={state} />
      </form>
    </Card>
  )
}

function AddressCard({ profile }: { profile: GraduateProfile }) {
  const [v, setV] = useState({ address: profile.address ?? "", city: profile.city ?? "", province: profile.province ?? "" })
  const { state, run, fail } = useSave()
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })
  return (
    <Card id="address" title="Address" description="Where you live now. Your department uses it to reach you.">
      <form noValidate onSubmit={async (e) => {
        e.preventDefault()
        const p = addressSchema.safeParse(v)
        if (!p.success) return fail("Check the highlighted fields.", Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message]).reverse()))
        await run(() => saveAddressAction(v))
      }}>
        <div className="space-y-5">
          <TextField label="Street address" autoComplete="street-address" value={v.address} onChange={set("address")} error={state.errors?.address} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="City or municipality" autoComplete="address-level2" value={v.city} onChange={set("city")} error={state.errors?.city} />
            <TextField label="Province" autoComplete="address-level1" value={v.province} onChange={set("province")} error={state.errors?.province} />
          </div>
        </div>
        <SaveBar state={state} />
      </form>
    </Card>
  )
}

function PhotoCard({ profile }: { profile: GraduateProfile }) {
  const [prepared, setPrepared] = useState<string | null>(null)
  const { state, run, fail } = useSave()
  const initials = profile.fullName.split(" ").map((w) => w[0]).slice(0, 2).join("")
  return (
    <Card id="photo" title="Profile picture" description="Optional, but it makes your profile feel complete.">
      <form noValidate onSubmit={async (e) => {
        e.preventDefault()
        const p = photoSchema.safeParse({ dataUrl: prepared })
        if (!p.success) return fail("Choose a photo first.")
        if (await run(() => savePhotoAction({ dataUrl: prepared }), "Photo saved.")) setPrepared(null)
      }}>
        <PhotoField currentUrl={profile.photoUrl} initials={initials} onPrepared={setPrepared} />
        <div className="flex flex-wrap items-center gap-3">
          <SaveBar state={state} label="Save photo" disabled={!prepared} />
          {profile.photoUrl && (
            <button type="button" onClick={() => run(() => removePhotoAction(), "Photo removed.")} className="mt-6 text-sm font-medium text-primary underline-offset-4 hover:underline">Remove current photo</button>
          )}
        </div>
      </form>
    </Card>
  )
}

function ListCard({ id, title, description, field, initial, max, placeholder, variant, hint, schema, action }: {
  id: string; title: string; description: string; field: "links" | "skills" | "certifications"; initial: string[]; max: number; placeholder: string; variant: "chips" | "rows"; hint?: string
  schema: typeof socialSchema | typeof skillsSchema | typeof certificationsSchema
  action: (input: unknown) => Promise<import("@/types/graduate").GraduateActionResult>
}) {
  const [items, setItems] = useState(initial)
  const { state, run, fail } = useSave()
  return (
    <Card id={id} title={title} description={description}>
      <form noValidate onSubmit={async (e) => {
        e.preventDefault()
        const p = schema.safeParse({ [field]: items })
        if (!p.success) return fail(p.error.issues[0].message, { [field]: p.error.issues[0].message })
        await run(() => action({ [field]: items }))
      }}>
        <ListEditor label={title} items={items} onChange={setItems} max={max} placeholder={placeholder} variant={variant} hint={hint} error={state.errors?.[field]} />
        <SaveBar state={state} />
      </form>
    </Card>
  )
}

const SocialCard = ({ profile }: { profile: GraduateProfile }) => (
  <ListCard id="social" title="Social links" description="LinkedIn, Facebook or a portfolio. Employers may look at these." field="links" initial={profile.socialLinks} max={5} placeholder="linkedin.com/in/yourname" variant="rows" schema={socialSchema} action={saveSocialAction} />
)
const SkillsCard = ({ profile }: { profile: GraduateProfile }) => (
  <ListCard id="skills" title="Skills" description="Technical and professional skills. Add at least three." field="skills" initial={profile.skills} max={15} placeholder="For example, SQL" variant="chips" hint="Press Enter to add a skill." schema={skillsSchema} action={saveSkillsAction} />
)
const CertificationsCard = ({ profile }: { profile: GraduateProfile }) => (
  <ListCard id="certifications" title="Certifications" description="Licenses, trainings and certificates you have earned." field="certifications" initial={profile.certifications} max={10} placeholder="For example, PRC license, 2024" variant="rows" schema={certificationsSchema} action={saveCertificationsAction} />
)
