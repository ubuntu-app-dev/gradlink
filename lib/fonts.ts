import { Host_Grotesk } from "next/font/google";

/** Single family for display and body. Exposed as --font-host-grotesk, mapped to font-sans in styles/tokens.css. */
export const fontSans = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-host-grotesk",
  display: "swap",
});
