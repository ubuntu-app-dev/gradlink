import { z } from "zod"

/* Shared by the forms (client) and the server actions, so the rules cannot drift apart. */

export const normalizeUrl = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)
export const isHttpUrl = (s: string) => {
  try {
    const u = new URL(s)
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".")
  } catch {
    return false
  }
}

const url = z.string().trim().min(1, "Enter a web address").max(200, "That address is too long").transform(normalizeUrl).refine(isHttpUrl, "Enter a valid web address, like linkedin.com/in/yourname")
const unique = (a: string[]) => new Set(a.map((x) => x.toLowerCase())).size === a.length

export const personalSchema = z.object({ contactNumber: z.string().trim().regex(/^[+0-9][0-9 ()-]{6,19}$/, "Enter a valid phone number") })
export const addressSchema = z.object({
  address: z.string().trim().min(5, "Enter your street address").max(120, "That address is too long"),
  city: z.string().trim().min(2, "Enter your city or municipality").max(60, "That is too long"),
  province: z.string().trim().min(2, "Enter your province").max(60, "That is too long"),
})
export const socialSchema = z.object({ links: z.array(url).max(5, "You can add up to 5 links").refine(unique, "Remove the duplicate link") })
export const skillsSchema = z.object({ skills: z.array(z.string().trim().min(1).max(40, "Keep each skill under 40 characters")).max(15, "You can add up to 15 skills").refine(unique, "Remove the duplicate skill") })
export const certificationsSchema = z.object({ certifications: z.array(z.string().trim().min(3, "Each certification needs at least 3 characters").max(100, "Keep each under 100 characters")).max(10, "You can add up to 10").refine(unique, "Remove the duplicate") })
export const photoSchema = z.object({ dataUrl: z.string().max(150_000, "That photo is too large").regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, "Upload a JPG or PNG photo") })

export const prefsSchema = z.object({ surveys: z.boolean(), announcements: z.boolean(), jobs: z.boolean(), events: z.boolean() })
export const idSchema = z.object({ id: z.string().min(1).max(100) })

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters").regex(/[A-Z]/, "Add an uppercase letter").regex(/[0-9]/, "Add a number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: "Choose a password you haven't used here", path: ["newPassword"] })

export const employmentInputSchema = z.object({ answers: z.record(z.string(), z.unknown()), employer: z.string().max(100), dateHired: z.string().max(10) })
