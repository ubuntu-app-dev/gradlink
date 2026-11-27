import { CoordinatorShell } from "@/components/coordinator/coordinator-shell";

export default function UniversityLayout({ children }: { children: React.ReactNode }) {
  return <CoordinatorShell role="university">{children}</CoordinatorShell>;
}
