import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { Terminal, ArrowUpRight } from "lucide-react";
import { AUTHOR_PROFILE } from "@/data/projects";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "B S Namish Nidarshan — Systems, ML & Backend Engineering Portfolio",
  description:
    "Project-first engineering portfolio showcasing QuickSim (Numba Monte Carlo + MILP + LightGBM) and SQLPilot (Schema-aware NL2SQL + sqlglot AST security sandbox) with live in-browser demos and verified benchmarks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#EEF2F6] text-slate-900 antialiased selection:bg-sky-100 selection:text-slate-900">
        <header className="sticky top-0 z-40 border-b border-slate-300 bg-white/95 shadow-xs backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-1.5 sm:gap-2 text-sm font-semibold tracking-tight text-slate-900 hover:text-slate-700 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-emerald-700">
                <Terminal className="h-4 w-4" />
              </span>
              <span className="font-mono text-xs sm:text-sm">namish.dev</span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2 text-[11px] sm:text-sm">
              <Link
                href="/#projects"
                className="rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors"
              >
                Projects
              </Link>
              <Link
                href="/demos"
                className="rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-800 transition-colors whitespace-nowrap"
              >
                <span className="hidden sm:inline">Live </span>Demos
              </Link>
              <Link
                href="/#benchmarks"
                className="hidden md:inline-block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-sky-800 transition-colors"
              >
                Benchmarks
              </Link>
              <a
                href={AUTHOR_PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors"
              >
                GitHub
                <ArrowUpRight className="hidden sm:inline h-3.5 w-3.5 text-slate-500" />
              </a>
              <Link
                href="/#contact"
                className="rounded-md border border-slate-300 bg-slate-50 px-2 py-1 sm:px-2.5 sm:py-1.5 font-semibold text-slate-900 hover:border-slate-400 hover:bg-slate-100 transition-colors"
              >
                Contact
              </Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>
      </body>
    </html>
  );
}
