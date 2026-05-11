import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "NexGen Career OS | AI-Powered Career Operating System for Students",
  description:
    "A futuristic AI-powered career intelligence dashboard for students, parents, teachers, and career switchers with roadmaps, recommendations, learning plans, gamification, and global opportunities.",
  keywords: [
    "AI career coach",
    "career roadmap",
    "student dashboard",
    "future careers",
    "career recommendation engine",
    "study abroad",
    "gamified learning",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#020617",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  );
}
