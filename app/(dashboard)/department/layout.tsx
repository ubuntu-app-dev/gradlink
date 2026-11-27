import { DepartmentShell } from "@/components/graduate/department-shell";

export default function DepartmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DepartmentShell>{children}</DepartmentShell>;
}