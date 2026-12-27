"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Menu, X, ArrowUpRight } from "lucide-react";
import { PROJECT_META } from "@/config/cloudwise.config";
import { APPLE_EASE, ScrollProgressHairline } from "./MotionPrimitives";

const DROPDOWN_MENUS = {
  advisor: {
    label: "Advisor",
    columns: [
      {
        heading: "Explore CloudWise",
        links: [
          { href: "/", label: "Service-Model Advisor", desc: "Live sizing & pricing engine" },
          { href: "/#configurator", label: "Workload Configurator", desc: "24-hour curve & toggles" },
          { href: "/#cost-comparison", label: "30-Day Cost Comparison", desc: "IaaS, PaaS, SaaS & On-Prem" },
          { href: "/#elasticity-simulator", label: "Elasticity Simulator", desc: "1-hour delay SLA analysis" },
        ],
      },
      {
        heading: "Optimizers & Export",
        links: [
          { href: "/#break-even", label: "Break-Even Horizon", desc: "36-month CapEx vs OpEx" },
          { href: "/#mixed-optimizer", label: "Mixed Plan Optimizer", desc: "Reserved + On-Demand mix" },
          { href: "/#api-inspector", label: "REST API Inspector", desc: "Copy cURL & export JSON" },
        ],
      },
    ],
  },
  models: {
    label: "Models",
    columns: [
      {
        heading: "Service Models",
        links: [
          { href: "/how-we-decide#service-rules", label: "IaaS", desc: "Full OS & VM control (S/M/L)" },
          { href: "/how-we-decide#service-rules", label: "PaaS", desc: "Managed auto-scaling runtime" },
          { href: "/how-we-decide#service-rules", label: "SaaS", desc: "Turnkey per-user subscription" },
        ],
      },
      {
        heading: "Deployment Models",
        links: [
          { href: "/how-we-decide#deployment-rules", label: "Public Cloud", desc: "Elastic & pay-as-you-go" },
          { href: "/how-we-decide#deployment-rules", label: "Private Cloud", desc: "Campus data residency" },
          { href: "/how-we-decide#deployment-rules", label: "Hybrid & Community", desc: "Bursting & college grids" },
        ],
      },
    ],
  },
  developers: {
    label: "Resources",
    columns: [
      {
        heading: "Documentation",
        links: [
          { href: "/how-we-decide", label: "Decision Rules", desc: "Deterministic S1–S4 & D1–D4" },
          { href: "/how-we-decide#rate-card", label: "ABES Cloud Rate Card", desc: "Simulated pricing in INR" },
          { href: "/compare", label: "Compare Scenarios", desc: "Side-by-side architecture diff" },
        ],
      },
      {
        heading: "Live Endpoints",
        links: [
          { href: "/health", label: "GET /health", desc: "Roll, problem & commit hash", external: true },
          { href: "/api/config", label: "GET /api/config", desc: "Centralized viva config JSON", external: true },
        ],
      },
    ],
  },
};

function BrandMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.2 12.2h7.6a2.7 2.7 0 0 0 .35-5.38A4 4 0 0 0 4.5 5.95a2.9 2.9 0 0 0-.3 6.25Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);
  const lastHoverOpenAt = useRef(0);

  const handleMenuHover = (key) => {
    if (openMenu !== key) {
      lastHoverOpenAt.current = Date.now();
      setOpenMenu(key);
    }
  };

  const handleMenuClick = (key) => {
    if (openMenu === key && Date.now() - lastHoverOpenAt.current < 400) {
      return; // Clicking right after hover keeps the dropdown pinned instead of slamming it shut
    }
    setOpenMenu(openMenu === key ? null : key);
  };

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <div ref={navRef} className="no-print sticky top-0 z-50">
      <header
        className="relative h-11 border-b border-black/[0.08] bg-[#fbfbfd]/90 backdrop-blur-xl backdrop-saturate-[180%]"
        onMouseLeave={() => setOpenMenu(null)}
      >
        <ScrollProgressHairline />
        <div className="max-w-[1280px] h-full mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-1.5 text-[#1d1d1f] hover:opacity-70 transition-opacity shrink-0"
          >
            <BrandMark />
            <span className="text-[13px] font-semibold tracking-[-0.02em]">
              {PROJECT_META.appName}
            </span>
          </Link>

          {/* Desktop Center Navigation with Functional Dropdowns */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            <button
              type="button"
              onMouseEnter={() => handleMenuHover("advisor")}
              onClick={() => handleMenuClick("advisor")}
              aria-expanded={openMenu === "advisor"}
              className={`inline-flex items-center gap-1 text-[12px] tracking-[-0.01em] py-1 transition-colors ${
                pathname === "/" || openMenu === "advisor"
                  ? "text-[#1d1d1f] font-medium"
                  : "text-[#1d1d1f]/75 hover:text-[#1d1d1f]"
              }`}
            >
              Advisor
              <ChevronDown
                className={`w-3 h-3 opacity-60 transition-transform duration-200 ${
                  openMenu === "advisor" ? "rotate-180" : ""
                }`}
              />
            </button>

            <Link
              href="/compare"
              onMouseEnter={() => setOpenMenu(null)}
              className={`text-[12px] tracking-[-0.01em] py-1 transition-colors ${
                pathname.startsWith("/compare")
                  ? "text-[#1d1d1f] font-medium"
                  : "text-[#1d1d1f]/75 hover:text-[#1d1d1f]"
              }`}
            >
              Compare
            </Link>

            <button
              type="button"
              onMouseEnter={() => handleMenuHover("models")}
              onClick={() => handleMenuClick("models")}
              aria-expanded={openMenu === "models"}
              className={`inline-flex items-center gap-1 text-[12px] tracking-[-0.01em] py-1 transition-colors ${
                pathname.startsWith("/how-we-decide") || openMenu === "models"
                  ? "text-[#1d1d1f] font-medium"
                  : "text-[#1d1d1f]/75 hover:text-[#1d1d1f]"
              }`}
            >
              Models
              <ChevronDown
                className={`w-3 h-3 opacity-60 transition-transform duration-200 ${
                  openMenu === "models" ? "rotate-180" : ""
                }`}
              />
            </button>

            <Link
              href="/how-we-decide"
              onMouseEnter={() => setOpenMenu(null)}
              className={`text-[12px] tracking-[-0.01em] py-1 transition-colors ${
                pathname.startsWith("/how-we-decide")
                  ? "text-[#1d1d1f] font-medium"
                  : "text-[#1d1d1f]/75 hover:text-[#1d1d1f]"
              }`}
            >
              How We Decide
            </Link>

            <button
              type="button"
              onMouseEnter={() => handleMenuHover("developers")}
              onClick={() => handleMenuClick("developers")}
              aria-expanded={openMenu === "developers"}
              className={`inline-flex items-center gap-1 text-[12px] tracking-[-0.01em] py-1 transition-colors ${
                openMenu === "developers"
                  ? "text-[#1d1d1f] font-medium"
                  : "text-[#1d1d1f]/75 hover:text-[#1d1d1f]"
              }`}
            >
              Resources
              <ChevronDown
                className={`w-3 h-3 opacity-60 transition-transform duration-200 ${
                  openMenu === "developers" ? "rotate-180" : ""
                }`}
              />
            </button>
          </nav>

          {/* Right Utility */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-[#1d1d1f]/80 hover:text-[#0071e3] transition-colors"
              title="Inspect mandatory /health endpoint"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#34c759]" />
              /health
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="md:hidden p-1.5 -mr-1.5 text-[#1d1d1f] hover:opacity-70 transition-opacity"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Apple-Style Translucent Dropdown Curtain */}
        <AnimatePresence>
          {openMenu && DROPDOWN_MENUS[openMenu] && (
            <motion.div
              key={openMenu}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: APPLE_EASE }}
              className="hidden md:block absolute left-0 right-0 top-11 bg-[#fbfbfd]/95 backdrop-blur-2xl backdrop-saturate-[180%] border-b border-black/[0.08] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.12)]"
            >
              <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-9 grid grid-cols-12 gap-10">
                {DROPDOWN_MENUS[openMenu].columns.map((col, idx) => (
                  <div
                    key={col.heading}
                    className={idx === 0 ? "col-span-5 space-y-3" : "col-span-5 space-y-3"}
                  >
                    <p className="text-[11px] font-normal text-[#6e6e73] tracking-[0.01em]">
                      {col.heading}
                    </p>
                    <ul className="space-y-2.5">
                      {col.links.map((item) =>
                        item.external ? (
                          <li key={item.label}>
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => setOpenMenu(null)}
                              className="group block"
                            >
                              <span className="inline-flex items-center gap-1 text-[20px] font-semibold tracking-[-0.025em] text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors">
                                {item.label}
                                <ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                              </span>
                              <p className="text-[12px] text-[#6e6e73] mt-0.5">{item.desc}</p>
                            </a>
                          </li>
                        ) : (
                          <li key={item.label}>
                            <Link
                              href={item.href}
                              onClick={() => setOpenMenu(null)}
                              className="group block"
                            >
                              <span className="text-[20px] font-semibold tracking-[-0.025em] text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors">
                                {item.label}
                              </span>
                              <p className="text-[12px] text-[#6e6e73] mt-0.5">{item.desc}</p>
                            </Link>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Full-Screen Frosted Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className="md:hidden fixed inset-x-0 top-11 bottom-0 z-50 bg-[#fbfbfd]/98 backdrop-blur-2xl overflow-y-auto px-6 py-8"
          >
            <nav className="space-y-6">
              <div className="space-y-3 pb-6 border-b border-[#d2d2d7]">
                {[
                  { href: "/", label: "Advisor" },
                  { href: "/compare", label: "Compare" },
                  { href: "/how-we-decide", label: "How We Decide" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-[28px] font-semibold tracking-[-0.03em] text-[#1d1d1f] hover:text-[#0071e3] transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-3">
                <p className="text-[12px] font-medium text-[#86868b]">Quick Sections</p>
                <div className="grid grid-cols-1 gap-2.5 text-[15px] text-[#424245]">
                  <Link href="/#configurator" onClick={() => setMobileOpen(false)}>
                    Workload Configurator
                  </Link>
                  <Link href="/#cost-comparison" onClick={() => setMobileOpen(false)}>
                    30-Day Cost Comparison
                  </Link>
                  <Link href="/#elasticity-simulator" onClick={() => setMobileOpen(false)}>
                    24-Hour Elasticity Simulator
                  </Link>
                  <Link href="/#break-even" onClick={() => setMobileOpen(false)}>
                    Break-Even Analysis
                  </Link>
                  <a
                    href="/health"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 font-mono text-[13px] pt-2 text-[#1d1d1f]"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#34c759]" />
                    GET /health
                  </a>
                </div>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Blur Backdrop when Dropdown Open */}
      <AnimatePresence>
        {openMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpenMenu(null)}
            className="hidden md:block fixed inset-0 top-11 -z-10 bg-black/15 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
