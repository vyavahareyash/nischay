import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nischay",
  description: "From I think to I'm sure. Practise coding and project interviews out loud in your language, and get coached to answer in English.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
