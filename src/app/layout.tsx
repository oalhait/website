import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Omar Alhait — still becoming",
  description: "A living bonsai garden about discipline, damage, growth, and care.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
