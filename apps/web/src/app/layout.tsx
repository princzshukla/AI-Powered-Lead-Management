import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Agent",
  description: "Lead management with an AI sales assistant",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
