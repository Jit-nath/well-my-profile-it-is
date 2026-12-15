import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jitendra.exe — Personal archive",
  description: "A small life archive, served from a very old computer.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
