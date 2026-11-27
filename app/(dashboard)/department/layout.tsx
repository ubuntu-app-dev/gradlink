import { CoordinatorShell } from "@/components/coordinator/coordinator-shell";

export default function DepartmentLayout({ children }: { children: React.ReactNode }) {
  return <CoordinatorShell role="department">{children}</CoordinatorShell>;
}
