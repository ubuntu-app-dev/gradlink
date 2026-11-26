import { GraduateShell } from "@/components/graduate/graduate-shell";

export default function GraduateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <GraduateShell>{children}</GraduateShell>;
}
