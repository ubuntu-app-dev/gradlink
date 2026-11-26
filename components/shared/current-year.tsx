"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";

/**
 * Shows the current year without reading the clock during prerendering
 * (Next.js 16 Cache Components rejects `new Date()` in server components).
 * The server renders the launch year; the browser swaps in the real year after mount.
 */
export function CurrentYear() {
  const [year, setYear] = useState<number>(siteConfig.launchYear);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return <>{year}</>;
}
