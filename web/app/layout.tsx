import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nischay",
  description: "Speak your coding approach in Hinglish, learn to explain it in interview English.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
