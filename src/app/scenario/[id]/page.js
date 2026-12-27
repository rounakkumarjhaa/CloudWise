"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Copy, Check, GitCompare, AlertCircle, Loader2, Trash2 } from "lucide-react";
import ResultsDashboard from "@/components/ResultsDashboard";
import { formatDateTime } from "@/lib/format";

export default function ScenarioDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          if (active) setError(data.error || "Scenario not found.");
          return;
        }
        if (active) setScenario(data.scenario);
      } catch {
        if (active) setError("Failed to fetch scenario.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const copyLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDelete = async () => {
    if (typeof window !== "undefined" && !window.confirm("Delete this saved scenario permanently?")) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) router.push("/");
      else setError("Failed to delete scenario.");
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-[#6e6e73] gap-3 bg-[#f5f5f7]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0071e3]" />
        <p className="text-[13px]">Loading saved scenario…</p>
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="py-20 px-4 bg-[#f5f5f7]">
        <div className="max-w-md mx-auto surface-card p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#ff3b30] mx-auto" />
          <h1 className="font-display text-[22px] font-semibold text-[#1d1d1f]">
            Unable to load scenario
          </h1>
          <p className="text-[13px] text-[#6e6e73]">
            {error || "This scenario ID does not exist."}
          </p>
          <Link href="/" className="btn-primary">
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to Advisor
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="no-print bg-[#f5f5f7] border-b border-black/[0.06] py-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11.5px] text-[#86868b]">
              <Link href="/" className="inline-flex items-center gap-0.5 hover:text-[#0071e3]">
                <ChevronLeft className="w-3.5 h-3.5" />
                Advisor
              </Link>
              <span>/</span>
              <span className="font-mono">{scenario.id.slice(0, 8)}…</span>
            </div>
            <h1 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
              {scenario.name}
            </h1>
            <p className="text-[12.5px] text-[#6e6e73]">
              Saved {formatDateTime(scenario.createdAt)} · Persisted in Cloud Postgres
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copyLink} className="btn-secondary !py-2 !px-4 !text-[12px]">
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#248a3d]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>
            <Link
              href={`/compare?a=${scenario.id}`}
              className="btn-primary !py-2 !px-4 !text-[12px]"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Compare
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ff3b30]/10 hover:bg-[#ff3b30]/15 text-[12px] font-semibold text-[#d70015] transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      </div>

      <ResultsDashboard
        result={scenario.result}
        scenarioId={scenario.id}
        createdAt={scenario.createdAt}
      />
    </div>
  );
}
