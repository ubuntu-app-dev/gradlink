import { UniversityShell } from "@/components/graduate/university-shell";

export default function UniversityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <UniversityShell>{children}</UniversityShell>;
}