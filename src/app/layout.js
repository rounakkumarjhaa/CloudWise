import Link from "next/link";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { PROJECT_META } from "@/config/cloudwise.config";

export const metadata = {
  title: `${PROJECT_META.appName} — ${PROJECT_META.subtitle}`,
  description:
    "Service-Model & Cost Advisor for ABES Engineering College Cloud Hackathon 2026 (Problem 2). Compare IaaS, PaaS, SaaS, and On-Premise using the ABES Cloud Rate Card.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f] antialiased selection:bg-[#0071e3]/15 selection:text-[#0071e3]">
        <Navbar />
        {/* Full-bleed main container so individual bands span edge-to-edge like apple.com */}
        <main className="flex-1 w-full">{children}</main>

        {/* Authentic Apple Store India–style Footer */}
        <footer className="no-print bg-[#f5f5f7] border-t border-[#d2d2d7]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-8 text-[12px] text-[#6e6e73]">
            {/* Apple-style Footnote Disclaimer */}
            <div className="pb-5 border-b border-[#d2d2d7] space-y-1.5 text-[11px] leading-[1.5] text-[#6e6e73]">
              <p>
                1. All prices displayed on {PROJECT_META.appName} are simulated using the fictional{" "}
                <strong className="font-medium text-[#1d1d1f]">ABES Cloud Rate Card</strong> (INR)
                for a 30-day (720-hour) billing month at 70% target instance utilisation. No real
                cloud resources are provisioned and no billing occurs.
              </p>
              <p>
                2. All system parameters and pricing values live in{" "}
                <code className="font-mono text-[10.5px] text-[#1d1d1f]">
                  src/config/cloudwise.config.js
                </code>{" "}
                for fast live modification during evaluation.
              </p>
            </div>

            {/* Clean 4-Column Apple Directory */}
            <div className="py-7 grid grid-cols-2 sm:grid-cols-4 gap-8 border-b border-[#d2d2d7]">
              <div className="space-y-2.5">
                <p className="text-[12px] font-semibold text-[#1d1d1f] tracking-[-0.01em]">
                  {PROJECT_META.appName}
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#424245]">
                  <li>
                    <Link href="/" className="hover:underline">
                      Cost Advisor
                    </Link>
                  </li>
                  <li>
                    <Link href="/#configurator" className="hover:underline">
                      Configurator
                    </Link>
                  </li>
                  <li>
                    <Link href="/compare" className="hover:underline">
                      Compare Scenarios
                    </Link>
                  </li>
                  <li>
                    <Link href="/how-we-decide" className="hover:underline">
                      How We Decide
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[12px] font-semibold text-[#1d1d1f] tracking-[-0.01em]">
                  Analytics &amp; Tools
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#424245]">
                  <li>
                    <Link href="/#cost-comparison" className="hover:underline">
                      30-Day Comparison
                    </Link>
                  </li>
                  <li>
                    <Link href="/#elasticity-simulator" className="hover:underline">
                      Elasticity Simulator
                    </Link>
                  </li>
                  <li>
                    <Link href="/#break-even" className="hover:underline">
                      Break-Even Horizon
                    </Link>
                  </li>
                  <li>
                    <Link href="/#mixed-optimizer" className="hover:underline">
                      Mixed Plan Optimizer
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[12px] font-semibold text-[#1d1d1f] tracking-[-0.01em]">
                  Developers &amp; API
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#424245]">
                  <li>
                    <a
                      href="/health"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline font-mono text-[11px]"
                    >
                      GET /health
                    </a>
                  </li>
                  <li>
                    <a
                      href="/api/config"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline font-mono text-[11px]"
                    >
                      GET /api/config
                    </a>
                  </li>
                  <li className="font-mono text-[11px] text-[#6e6e73]">POST /api/estimate</li>
                  <li className="font-mono text-[11px] text-[#6e6e73]">POST /api/ai-parse</li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[12px] font-semibold text-[#1d1d1f] tracking-[-0.01em]">
                  Submission
                </p>
                <ul className="space-y-1.5 text-[12px] text-[#424245]">
                  <li className="font-medium text-[#1d1d1f]">{PROJECT_META.studentName}</li>
                  <li className="font-mono text-[11px] text-[#6e6e73]">
                    {PROJECT_META.rollNumber}
                  </li>
                  <li>ABES Engineering College</li>
                  <li>{PROJECT_META.courseCode} · Problem {PROJECT_META.problemNumber}</li>
                </ul>
              </div>
            </div>

            {/* Bottom Baseline — Designed & Engineered credit locked cleanly on ONE single line */}
            <div className="pt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px] text-[#6e6e73]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Copyright © 2026 {PROJECT_META.appName}. Simulated pricing.</span>
                <span className="hidden md:inline text-[#d2d2d7]">|</span>
                <span className="hidden md:inline">India (INR)</span>
              </div>

              <p className="whitespace-nowrap tracking-[-0.01em] text-[#6e6e73]">
                Designed &amp; Engineered by{" "}
                <strong className="font-semibold text-[#1d1d1f]">
                  {PROJECT_META.studentName}
                </strong>
                <span className="mx-1.5 text-[#a1a1a6]">/</span>
                <span className="font-mono text-[10.5px] font-medium text-[#424245]">
                  {PROJECT_META.rollNumber}
                </span>
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
