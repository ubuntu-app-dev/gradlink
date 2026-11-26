import { Mail } from "lucide-react"
import { FacebookIcon, LinkedinIcon } from "@/components/shared/social-icons"
import type { FooterColumn, NavLink, SocialLink } from "@/types/landing"

export const navLinks: NavLink[] = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#process" },
  { label: "Roles", href: "#roles" },
  { label: "FAQ", href: "#faq" },
]

export const footerColumns: FooterColumn[] = [
  { title: "GradLink", links: [
    { label: "Features", href: "#features" },
    { label: "How it works", href: "#process" },
    { label: "Roles", href: "#roles" },
  ] },
  { title: "Access", links: [
    { label: "Sign in", href: "/login" },
    { label: "Graduate registration", href: "/register" },
    { label: "Forgot password", href: "/forgot-password" },
  ] },
  { title: "Support", links: [
    { label: "Help", href: "/help" },
    { label: "Privacy notice", href: "/privacy" },
    { label: "Terms of use", href: "/terms" },
  ] },
]

/* Placeholder links. Point these at L-NU's official pages. */
export const socialLinks: SocialLink[] = [
  { label: "Facebook", href: "#", icon: FacebookIcon },
  { label: "LinkedIn", href: "#", icon: LinkedinIcon },
  { label: "Email", href: "#", icon: Mail },
]
