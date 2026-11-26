import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import {
  Closing,
  Departments,
  Faq,
  Features,
  Hero,
  Principles,
  Process,
  Roles,
} from "@/components/sections";

export default function HomePage() {
  return (
    <div className="relative">
      <SiteHeader />
      <main id="main">
        <Hero />
        <Departments />
        <Features />
        <Process />
        <Principles />
        <Roles />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
    </div>
  );
}
