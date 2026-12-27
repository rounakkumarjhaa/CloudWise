"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCcw,
  AlertCircle,
  Search,
  ArrowRight,
  Trash2,
  Loader2,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { TRAFFIC_PRESETS } from "@/config/cloudwise.config";
import { evaluateWorkload } from "@/lib/calculator";
import { formatINR, formatDateTime } from "@/lib/format";
import { HeroMount, Reveal, APPLE_SPRING, APPLE_EASE } from "./MotionPrimitives";
import { PresetGlyph } from "./PresetGlyph";
import { RecommendationHeroCard, AnalyticsBands } from "./ResultsDashboard";

const PRESET_LIST = Object.values(TRAFFIC_PRESETS);

const SHORT_PRESET_NAMES = {
  collegeErp: "College ERP",
  foodDelivery: "Food Delivery",
  saasStartup: "B2B SaaS",
  campusLibrary: "Archive",
  flashSalePaaS: "Flash Event",
  aiLabCompute: "ML / Custom OS",
  campusConsortium: "Exam Grid",
};

/** Tactile macOS-style switch control */
function AppleSwitch({ checked, onChange, label, description, accent = "#34c759" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 py-3 text-left group"
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors">
          {label}
        </p>
        <p className="text-[11px] text-[#86868b] leading-snug mt-0.5">{description}</p>
      </div>
      <span
        className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? "justify-end" : "justify-start"
        } p-[2px]`}
        style={{ backgroundColor: checked ? accent : "#d2d2d7" }}
      >
        <motion.span
          layout
          transition={APPLE_SPRING}
          className="inline-block h-[20px] w-[20px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
        />
      </span>
    </button>
  );
}

export default function WorkloadAdvisorClient() {
  const initialPreset = TRAFFIC_PRESETS.collegeErp;

  const [form, setForm] = useState({
    name: initialPreset.name,
    users: initialPreset.users,
    storageGb: initialPreset.storageGb,
    dataOutGb: initialPreset.dataOutGb,
    osControlNeeded: initialPreset.osControlNeeded,
    dataOnCampus: initialPreset.dataOnCampus,
    sharedCommunity: initialPreset.sharedCommunity,
    hourlyRps: [...initialPreset.hourlyRps],
  });

  const [activePresetId, setActivePresetId] = useState(initialPreset.id);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [recentScenarios, setRecentScenarios] = useState([]);
  const [dbError, setDbError] = useState(null);
  const [showHourlyEditor, setShowHourlyEditor] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [hoverHour, setHoverHour] = useState(null);

  const loadRecent = async () => {
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setDbError(err.error || "Database unavailable");
        setRecentScenarios([]);
        return;
      }
      const data = await res.json();
      setDbError(null);
      setRecentScenarios((data.scenarios || []).slice(0, 6));
    } catch {
      setDbError("Unable to reach /api/scenarios");
    }
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const validationErrors = useMemo(() => {
    const errs = [];
    const u = Number(form.users);
    if (!Number.isFinite(u) || u < 1 || !Number.isInteger(u)) {
      errs.push("Users must be a whole number of at least 1.");
    }
    if (!Number.isFinite(Number(form.storageGb)) || Number(form.storageGb) < 0) {
      errs.push("Storage (GB) cannot be negative.");
    }
    if (!Number.isFinite(Number(form.dataOutGb)) || Number(form.dataOutGb) < 0) {
      errs.push("Data Transfer Out (GB) cannot be negative.");
    }
    if (form.hourlyRps.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) {
      errs.push("Hourly req/s values cannot be negative.");
    }
    return errs;
  }, [form]);

  const { result, calcError } = useMemo(() => {
    try {
      const safeUsers = Math.max(1, Math.floor(Number(form.users) || 1));
      const safeStorage = Math.max(0, Number(form.storageGb) || 0);
      const safeDataOut = Math.max(0, Number(form.dataOutGb) || 0);
      const safeHourly = form.hourlyRps.map((v) => Math.max(0, Number(v) || 0));

      return {
        result: evaluateWorkload({
          name: form.name.trim() || "Untitled Workload",
          users: safeUsers,
          storageGb: safeStorage,
          dataOutGb: safeDataOut,
          osControlNeeded: Boolean(form.osControlNeeded),
          dataOnCampus: Boolean(form.dataOnCampus),
          sharedCommunity: Boolean(form.sharedCommunity),
          hourlyRps: safeHourly,
        }),
        calcError: null,
      };
    } catch (e) {
      return { result: null, calcError: e.message };
    }
  }, [form]);

  const handleAiFill = async (promptOverride = null) => {
    const text = (promptOverride ?? aiPrompt).trim();
    if (text.length < 5) {
      setAiStatus({
        type: "error",
        message: 'Describe your app in a few words (e.g., "food delivery app with 3000 users").',
      });
      return;
    }
    setAiLoading(true);
    setAiStatus(null);
    try {
      const res = await fetch("/api/ai-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiStatus({ type: "error", message: data.error || "Could not parse description." });
        return;
      }
      const w = data.workload;
      setActivePresetId(null);
      setSaveStatus(null);
      setForm({
        name: w.name,
        users: w.users,
        storageGb: w.storageGb,
        dataOutGb: w.dataOutGb,
        osControlNeeded: w.osControlNeeded,
        dataOnCampus: w.dataOnCampus,
        sharedCommunity: w.sharedCommunity,
        hourlyRps: [...w.hourlyRps],
      });
      setAiStatus({
        type: "success",
        message: `Loaded "${w.name}" · ${w.users.toLocaleString("en-IN")} users · peak ${Math.max(
          ...w.hourlyRps
        )} req/s (${data.sourceLabel})`,
      });
    } catch {
      setAiStatus({ type: "error", message: "Network error reaching /api/ai-parse." });
    } finally {
      setAiLoading(false);
    }
  };

  const applyPreset = (preset) => {
    setActivePresetId(preset.id);
    setSaveStatus(null);
    setForm({
      name: preset.name,
      users: preset.users,
      storageGb: preset.storageGb,
      dataOutGb: preset.dataOutGb,
      osControlNeeded: preset.osControlNeeded,
      dataOnCampus: preset.dataOnCampus,
      sharedCommunity: preset.sharedCommunity,
      hourlyRps: [...preset.hourlyRps],
    });
  };

  const updateHour = (hourIdx, value) => {
    setActivePresetId(null);
    setSaveStatus(null);
    setForm((prev) => {
      const next = [...prev.hourlyRps];
      next[hourIdx] = Math.max(0, Number(value) || 0);
      return { ...prev, hourlyRps: next };
    });
  };

  const scaleTraffic = (multiplier) => {
    setActivePresetId(null);
    setSaveStatus(null);
    setForm((prev) => ({
      ...prev,
      hourlyRps: prev.hourlyRps.map((v) => Math.round(v * multiplier)),
    }));
  };

  const flattenTraffic = () => {
    setActivePresetId(null);
    setSaveStatus(null);
    const avg = Math.round(form.hourlyRps.reduce((a, b) => a + b, 0) / 24);
    setForm((prev) => ({
      ...prev,
      hourlyRps: Array(24).fill(Math.max(1, avg)),
    }));
  };

  const handleDeleteScenario = async (id) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) setRecentScenarios((prev) => prev.filter((s) => s.id !== id));
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus(null);
    try {
      const payload = {
        name: form.name.trim() || "Untitled Workload",
        users: Math.max(1, Math.floor(Number(form.users) || 1)),
        storageGb: Math.max(0, Number(form.storageGb) || 0),
        dataOutGb: Math.max(0, Number(form.dataOutGb) || 0),
        osControlNeeded: Boolean(form.osControlNeeded),
        dataOnCampus: Boolean(form.dataOnCampus),
        sharedCommunity: Boolean(form.sharedCommunity),
        hourlyRps: form.hourlyRps.map((v) => Math.max(0, Number(v) || 0)),
      };
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveStatus({ type: "error", message: data.error || "Failed to save scenario." });
        return;
      }
      const fullUrl =
        typeof window !== "undefined" ? `${window.location.origin}${data.shareUrl}` : data.shareUrl;
      setSaveStatus({
        type: "success",
        message: `Saved to Cloud Postgres · ${fullUrl}`,
        shareUrl: data.shareUrl,
      });
      loadRecent();
    } catch {
      setSaveStatus({ type: "error", message: "Network error while saving scenario." });
    } finally {
      setSaving(false);
    }
  };

  const peakRps = Math.max(...form.hourlyRps, 1);
  const peakHourIdx = form.hourlyRps.indexOf(Math.max(...form.hourlyRps));

  return (
    <div className="w-full">
      {/* BAND 1 — Full-Bleed Apple Studio Gallery Hero (#F5F5F7) */}
      <section className="no-print bg-[#f5f5f7] pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10 sm:space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Editorial Copy */}
            <HeroMount className="lg:col-span-6 space-y-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6e6e73]">
                ABES Cloud Hackathon 2026 · 25VA302 · Problem 2
              </p>

              <h1 className="font-display text-[42px] sm:text-[56px] xl:text-[64px] leading-[1.04] font-semibold tracking-[-0.038em]">
                <span className="text-[#1d1d1f]">CloudWise.</span>
                <br />
                <span className="text-[#6e6e73]">The best way to architect your cloud.</span>
              </h1>

              <p className="text-[16px] sm:text-[18px] leading-[1.5] text-[#6e6e73] max-w-lg">
                Recommend the right service and deployment model, simulate 24-hour elastic scaling,
                and compare 30-day costs in INR.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a href="#configurator" className="btn-primary !px-5 !py-2.5 !text-[14px]">
                  Configure workload
                </a>
                <Link
                  href="/how-we-decide"
                  className="inline-flex items-center gap-0.5 text-[14px] text-[#0066cc] hover:underline px-2 py-2"
                >
                  How we decide <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </HeroMount>

            {/* Original Studio Hardware Sculpture Render */}
            <HeroMount delay={0.1} y={22} className="lg:col-span-6">
              <div className="rounded-[24px] overflow-hidden bg-[#f5f5f7] aspect-[16/10] sm:aspect-[16/9]">
                <img
                  src="/images/hero-slabs.jpg"
                  alt="Three floating frosted glass and brushed aluminum layers representing IaaS, PaaS, and SaaS"
                  className="w-full h-full object-cover mix-blend-multiply transition-transform duration-700 hover:scale-[1.02]"
                />
              </div>
            </HeroMount>
          </div>

          {/* Apple Store Product Showcase Tile Strip */}
          <HeroMount delay={0.18} className="pt-2">
            <div className="flex items-stretch justify-between gap-2 sm:gap-3 overflow-x-auto pb-2 no-scrollbar">
              {PRESET_LIST.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    title={preset.description}
                    className={`relative group flex-1 flex flex-col items-center gap-2 px-3 py-3 rounded-[16px] min-w-[104px] transition-colors ${
                      active ? "" : "hover:bg-white/70"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="preset-active-tile"
                        transition={APPLE_SPRING}
                        className="absolute inset-0 rounded-[16px] bg-white shadow-[0_8px_22px_-8px_rgba(0,0,0,0.12)] ring-1 ring-[#0071e3]/35"
                      />
                    )}
                    <div className="relative z-10 transition-transform duration-200 group-hover:-translate-y-0.5">
                      <PresetGlyph id={preset.id} active={active} />
                    </div>
                    <span
                      className={`relative z-10 text-[12px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors ${
                        active ? "text-[#0071e3]" : "text-[#1d1d1f]"
                      }`}
                    >
                      {SHORT_PRESET_NAMES[preset.id] || preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </HeroMount>
        </div>
      </section>

      {/* BAND 2 — Full-Bleed Pure White (#FFFFFF): Configurator & Obsidian Recommendation Showcase */}
      <section id="configurator" className="bg-white py-16 sm:py-24 scroll-mt-11">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#86868b]">
                Interactive Configurator
              </p>
              <h2 className="font-display text-[30px] sm:text-[40px] leading-[1.08] font-semibold tracking-[-0.032em]">
                <span className="text-[#1d1d1f]">The recommendation.</span>{" "}
                <span className="text-[#6e6e73]">Tailored to your workload.</span>
              </h2>
            </div>

            {/* Clean Spotlight Natural-Language Command Bar */}
            <div className="w-full lg:max-w-md space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAiFill();
                }}
                className="spotlight-bar rounded-full p-1 pl-4 flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-[#86868b] shrink-0" />
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe a workload in plain English…"
                  className="flex-1 min-w-0 bg-transparent text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  aria-label="Auto-fill form from description"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1d1d1f] hover:bg-[#0071e3] text-white transition-colors shrink-0 disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-2 text-[11px] text-[#6e6e73]">
                {[
                  {
                    label: "Food delivery · 3k",
                    prompt: "Food delivery app for 3000 users with 500 GB storage and 1 TB egress",
                  },
                  {
                    label: "Campus exam · 1.5k",
                    prompt: "Exam portal for 1500 students, data must stay on campus, peak 350 rps",
                  },
                  {
                    label: "SaaS CRM · 8",
                    prompt: "Small SaaS startup CRM with 8 users, 30 GB storage, flat 40 rps",
                  },
                ].map((item, idx) => (
                  <span key={item.label} className="inline-flex items-center gap-2">
                    {idx > 0 && <span className="text-[#d2d2d7]">·</span>}
                    <button
                      type="button"
                      onClick={() => {
                        setAiPrompt(item.prompt);
                        handleAiFill(item.prompt);
                      }}
                      className="text-[#0066cc] hover:underline"
                    >
                      {item.label}
                    </button>
                  </span>
                ))}
              </div>
              {aiStatus && (
                <p
                  className={`pl-2 text-[11.5px] font-medium ${
                    aiStatus.type === "error" ? "text-[#d70015]" : "text-[#248a3d]"
                  }`}
                >
                  {aiStatus.message}
                </p>
              )}
            </div>
          </Reveal>

          {/* Split Controls + Live Recommendation Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left Configurator */}
            <aside className="no-print lg:col-span-4 space-y-5 lg:sticky lg:top-16">
              <div className="surface-card-soft p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#1d1d1f]">Parameters</h3>
                    <p className="text-[11px] text-[#86868b]">
                      {activePresetId
                        ? `${SHORT_PRESET_NAMES[activePresetId]} preset`
                        : "Custom workload"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset(initialPreset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-black/[0.06] hover:bg-[#f5f5f7] text-[11px] font-medium text-[#6e6e73] hover:text-[#1d1d1f] transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    className="block text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#6e6e73]"
                    htmlFor="scenario-name"
                  >
                    Scenario Name
                  </label>
                  <input
                    id="scenario-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Campus Placement Portal"
                    className="field-input !bg-white w-full px-3.5 py-2 text-[13.5px] font-medium border border-black/[0.06]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { key: "users", label: "Users", min: 1 },
                    { key: "storageGb", label: "Storage GB", min: 0 },
                    { key: "dataOutGb", label: "Egress GB", min: 0 },
                  ].map((field) => (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.04em] text-[#6e6e73]">
                        {field.label}
                      </label>
                      <input
                        type="number"
                        min={field.min}
                        value={form[field.key]}
                        onChange={(e) => setForm((p) => ({ ...p, [field.key]: e.target.value }))}
                        className="field-input !bg-white w-full px-2.5 py-2 text-[13px] font-mono font-semibold tabular-nums border border-black/[0.06]"
                      />
                    </div>
                  ))}
                </div>

                {validationErrors.length > 0 && (
                  <div className="rounded-[12px] bg-[#ff3b30]/[0.08] px-3.5 py-2.5 text-[11.5px] text-[#d70015] space-y-1">
                    {validationErrors.map((err) => (
                      <p key={err} className="flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {err}
                      </p>
                    ))}
                  </div>
                )}

                <div className="divide-y divide-black/[0.06] border-y border-black/[0.06]">
                  <AppleSwitch
                    checked={form.osControlNeeded}
                    onChange={(v) => setForm((p) => ({ ...p, osControlNeeded: v }))}
                    label="OS-level control needed"
                    description="Root access or custom kernel → IaaS"
                    accent="#0071e3"
                  />
                  <AppleSwitch
                    checked={form.dataOnCampus}
                    onChange={(v) => setForm((p) => ({ ...p, dataOnCampus: v }))}
                    label="Data must stay on campus"
                    description="Residency → Private or Hybrid"
                    accent="#1d1d1f"
                  />
                  <AppleSwitch
                    checked={form.sharedCommunity}
                    onChange={(v) => setForm((p) => ({ ...p, sharedCommunity: v }))}
                    label="Shared consortium grid"
                    description="Multi-college → Community Cloud"
                    accent="#34c759"
                  />
                </div>

                {/* 24-Hour Curve */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHourlyEditor((v) => !v)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#1d1d1f] hover:text-[#0071e3]"
                    >
                      <span>24h Curve (req/s)</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#86868b] transition-transform ${
                          showHourlyEditor ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <div className="flex gap-1">
                      {[
                        { label: "Flat", onClick: flattenTraffic },
                        { label: "0.5×", onClick: () => scaleTraffic(0.5) },
                        { label: "1.5×", onClick: () => scaleTraffic(1.5) },
                        { label: "2×", onClick: () => scaleTraffic(2) },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={btn.onClick}
                          className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-white border border-black/[0.06] hover:bg-[#e5e5ea] text-[#1d1d1f] transition-colors"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[14px] bg-white border border-black/[0.05] px-3 pt-2.5 pb-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] font-mono text-[#6e6e73]">
                      <span>
                        {hoverHour !== null
                          ? `${String(hoverHour).padStart(2, "0")}:00`
                          : `Peak ${String(peakHourIdx).padStart(2, "0")}:00`}
                      </span>
                      <span className="font-semibold text-[#1d1d1f] tabular-nums">
                        {hoverHour !== null ? form.hourlyRps[hoverHour] : Math.max(...form.hourlyRps)}{" "}
                        req/s
                      </span>
                    </div>
                    <div
                      className="h-14 flex items-end gap-[3px]"
                      onMouseLeave={() => setHoverHour(null)}
                    >
                      {form.hourlyRps.map((rps, idx) => {
                        const active = idx === peakHourIdx || idx === hoverHour;
                        return (
                          <div
                            key={idx}
                            onMouseEnter={() => setHoverHour(idx)}
                            className={`flex-1 rounded-[2px] transition-all cursor-crosshair ${
                              active ? "bg-[#0071e3]" : "bg-[#1d1d1f]/20 hover:bg-[#1d1d1f]/55"
                            }`}
                            style={{ height: `${Math.max(8, Math.round((rps / peakRps) * 100))}%` }}
                          />
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-[#86868b] border-t border-black/[0.06] pt-1">
                      <span>00</span>
                      <span>06</span>
                      <span>12</span>
                      <span>18</span>
                      <span>23</span>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {showHourlyEditor && (
                      <motion.div
                        key="hourly-grid"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: APPLE_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-4 gap-1.5 max-h-52 overflow-y-auto pr-1 pt-0.5">
                          {form.hourlyRps.map((rps, hour) => (
                            <label
                              key={hour}
                              className="flex flex-col rounded-[10px] bg-white border border-black/[0.05] px-2 py-1.5 focus-within:border-[#0071e3] transition-colors"
                            >
                              <span className="text-[9.5px] font-mono text-[#86868b]">
                                {String(hour).padStart(2, "0")}h
                              </span>
                              <input
                                type="number"
                                min={0}
                                value={rps}
                                onChange={(e) => updateHour(hour, e.target.value)}
                                className="w-full bg-transparent text-[12px] font-mono font-semibold text-[#1d1d1f] focus:outline-none tabular-nums"
                              />
                            </label>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Saved Scenarios */}
              <div className="surface-card-soft p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#1d1d1f]">Saved Scenarios</h3>
                  <Link
                    href="/compare"
                    className="inline-flex items-center gap-0.5 text-[11.5px] text-[#0066cc] hover:underline"
                  >
                    Compare <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                {dbError ? (
                  <p className="text-[11.5px] text-[#6e6e73] leading-relaxed">
                    Connect <code className="font-mono text-[#1d1d1f]">DATABASE_URL</code> (Neon or
                    Supabase) to persist shareable links. Live simulation and PDF export work now.
                  </p>
                ) : recentScenarios.length === 0 ? (
                  <p className="text-[12px] text-[#86868b]">
                    No saved scenarios yet. Click <strong>Save &amp; Share</strong> to persist one.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {recentScenarios.map((s) => (
                      <li key={s.id} className="flex items-center gap-1">
                        <Link
                          href={`/scenario/${s.id}`}
                          className="flex-1 min-w-0 flex items-center justify-between gap-2 rounded-[10px] hover:bg-white px-2.5 py-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-[#1d1d1f] truncate">
                              {s.name}
                            </p>
                            <p className="text-[10.5px] text-[#86868b]">
                              {s.serviceModel} · {s.deploymentModel} · {formatDateTime(s.createdAt)}
                            </p>
                          </div>
                          <span className="text-[12px] font-mono font-semibold text-[#0071e3] shrink-0">
                            {formatINR(s.recommendedMonthlyCost)}
                          </span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(s.id)}
                          disabled={deletingId === s.id}
                          className="p-2 rounded-full hover:bg-[#ff3b30]/10 text-[#86868b] hover:text-[#d70015] transition-colors disabled:opacity-40"
                          title="Delete scenario"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>

            {/* Right Obsidian Hero Card */}
            <div className="lg:col-span-8">
              {calcError ? (
                <div className="surface-card-soft p-6 text-[13px] text-[#d70015]">
                  Calculation error: {calcError}
                </div>
              ) : (
                <RecommendationHeroCard
                  result={result}
                  onSave={handleSave}
                  saving={saving}
                  saveStatus={saveStatus}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BANDS 3–6: Monthly Economics, Dark Keynote Elasticity, Break-Even/Optimizer & API */}
      {result && <AnalyticsBands result={result} />}
    </div>
  );
}
