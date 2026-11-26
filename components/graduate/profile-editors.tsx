"use client"

import { useId, useState } from "react"
import { Plus, X } from "lucide-react"
import { FileField } from "@/components/auth/file-field"
import { inputClassName } from "@/components/auth/text-field"
import { cn } from "@/lib/utils"

type ListEditorProps = {
  label: string
  items: string[]
  onChange: (items: string[]) => void
  max: number
  placeholder: string
  variant: "chips" | "rows"
  hint?: string
  error?: string
}

/** Add items one at a time (Enter or the plus button) and remove them again. */
export function ListEditor({ label, items, onChange, max, placeholder, variant, hint, error }: ListEditorProps) {
  const id = useId()
  const [draft, setDraft] = useState("")
  const full = items.length >= max
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  const add = () => {
    const v = draft.trim()
    if (!v || full) return
    onChange([...items, v])
    setDraft("")
  }
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i))

  const removeButton = (item: string, i: number) => (
    <button type="button" onClick={() => remove(i)} aria-label={`Remove ${item}`} className="grid size-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-white">
      <X className="size-3.5" aria-hidden="true" />
    </button>
  )

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="block text-sm font-medium">{label} <span className="font-normal text-muted-foreground">({items.length}/{max})</span></label>
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          disabled={full}
          placeholder={full ? `You've reached ${max}` : placeholder}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add() } }}
          className={inputClassName}
        />
        <button type="button" onClick={add} disabled={full || !draft.trim()} aria-label={`Add to ${label}`} className="grid size-12 shrink-0 place-items-center rounded-full border border-foreground/70 transition-colors hover:bg-muted disabled:opacity-40">
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>

      {variant === "chips" ? (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {items.map((item, i) => (
            <li key={item} className="flex items-center gap-1 rounded-full bg-primary-soft py-1 pr-1 pl-3.5 text-sm font-medium text-primary-soft-foreground motion-safe:animate-rise [animation-duration:0.3s]">{item}{removeButton(item, i)}</li>
          ))}
        </ul>
      ) : (
        <ul className="m-0 list-none space-y-2 p-0">
          {items.map((item, i) => (
            <li key={item} className="flex items-center justify-between gap-3 rounded-xl bg-muted py-2 pr-2 pl-4 text-sm motion-safe:animate-rise [animation-duration:0.3s]"><span className="min-w-0 break-all">{item}</span>{removeButton(item, i)}</li>
          ))}
        </ul>
      )}

      {error ? <p id={`${id}-error`} className="text-sm text-destructive">{error}</p> : hint ? <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

const PHOTO_TYPES = ["image/jpeg", "image/png"]
const PHOTO_MAX = 2 * 1024 * 1024

/** Crops to a square and shrinks to 256 px in the browser, so only a small image is sent to the server. */
async function toSquareJpeg(file: File, size = 256): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  canvas.getContext("2d")?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  return canvas.toDataURL("image/jpeg", 0.85)
}

type PhotoFieldProps = { currentUrl?: string; initials: string; onPrepared: (dataUrl: string | null) => void; error?: string | null }

export function PhotoField({ currentUrl, initials, onPrepared, error }: PhotoFieldProps) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const choose = async (f: File | null) => {
    setProblem(null)
    setFile(f)
    if (!f) { setPreview(null); onPrepared(null); return }
    if (!PHOTO_TYPES.includes(f.type)) { setProblem("Upload a JPG or PNG photo."); setPreview(null); onPrepared(null); return }
    if (f.size > PHOTO_MAX) { setProblem("That photo is too large. The limit is 2 MB."); setPreview(null); onPrepared(null); return }
    try {
      const url = await toSquareJpeg(f)
      setPreview(url)
      onPrepared(url)
    } catch {
      setProblem("We couldn't read that image. Try another one.")
      onPrepared(null)
    }
  }

  const shown = preview ?? currentUrl
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <div className={cn("grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft text-3xl font-medium text-primary-soft-foreground ring-4 ring-white", shown && "bg-muted")} aria-hidden={!shown}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small in-memory image, not a remote asset */}
        {shown ? <img src={shown} alt="Your profile picture" className="size-full object-cover" /> : initials}
      </div>
      <div className="min-w-0 flex-1">
        <FileField label="Choose a photo" accept=".jpg,.jpeg,.png,image/jpeg,image/png" file={file} onChange={choose} rules="JPG or PNG, up to 2 MB" hint="A clear head-and-shoulders photo works best. It is cropped to a square." error={problem ?? error} />
      </div>
    </div>
  )
}
