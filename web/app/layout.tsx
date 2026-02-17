import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plant Disease Detector",
  description: "Upload plant photos and get disease predictions"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
