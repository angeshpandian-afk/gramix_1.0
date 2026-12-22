"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Filter,
  Landmark,
  Radio,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch, resolveWorkingPortalUrl } from "@/lib/api";

function getWorkingPortalLink(url: string, scope?: string, category?: string): { primary: string; label: string; hasLegacyCertIssue: boolean } {
  const resolved = resolveWorkingPortalUrl(url);
  const hasLegacyCertIssue = Boolean(url && resolved !== url);
  if (hasLegacyCertIssue) {
    return {
      primary: resolved,
      label: "Open Working Official Portal",
      hasLegacyCertIssue: true,
    };
  }
  if (category === "Agriculture") {
    return { primary: url || "https://www.tnagrisnet.tn.gov.in/", label: "Official Application Link", hasLegacyCertIssue: false };
  }
  return {
    primary: url || (scope === "central_government" ? "https://scholarships.gov.in/" : "https://www.tnesevai.tn.gov.in/"),
    label: "Official Application Link",
    hasLegacyCertIssue: false,
  };
}

export default function SchemesPage() {
  const { token, user } = useApp();
  const [scope, setScope] = useState<"all" | "tamil_nadu_state" | "central_government">("all");
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [data, setData] = useState<{
    items: any[];
    tamil_nadu_state_count: number;
    central_government_count: number;
    sync_status?: any;
    live_updates?: any[];
  }>({
    items: [],
    tamil_nadu_state_count: 0,
    central_government_count: 0,
    live_updates: [],
  });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [selectedScheme, setSelectedScheme] = useState<any>(null);

  const fetchSchemes = () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (scope !== "all") params.set("scope", scope);
    if (category !== "all") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiFetch(`/api/schemes?${params.toString()}`, {}, token)
      .then((res) => setData(res))
      .catch((err: any) => setError(err?.message || "Unable to load schemes from backend API."))
      .finally(() => setLoading(false));
  };

  const handleAutoRefresh = async () => {
    setSyncing(true);
    try {
      await apiFetch("/api/schemes/auto-refresh", { method: "POST" }, token);
      fetchSchemes();
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("search")) setSearch(sp.get("search") || "");
      if (sp.get("category")) setCategory(sp.get("category") || "all");
    }
  }, []);

  useEffect(() => {
    fetchSchemes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, category, token]);

  const badgeClass = (status: string) => {
    if (status === "Eligible") return "bg-emerald-100 text-emerald-900 border-emerald-300";
    if (status === "Potentially eligible") return "bg-blue-100 text-blue-900 border-blue-300";
    if (status === "Not eligible") return "bg-red-100 text-red-900 border-red-300";
    return "bg-amber-100 text-amber-900 border-amber-300";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <Landmark className="h-6 w-6" />
              <h1 className="text-2xl font-extrabold">Tamil Nadu &amp; Central Government Schemes</h1>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Auto-synced till date ({data.sync_status?.last_verified_date || "Today"} •{" "}
              {data.sync_status?.academic_year || "2026-2027"}). Matched using your Age and ticked documents.
              {!user && " Sign in to match against your ticked documents."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <button
              onClick={handleAutoRefresh}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Fetching Live Updates..." : "Sync Live Updates Now"}
            </button>
            <a
              href="https://www.tn.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 hover:bg-blue-100"
            >
              TN Govt Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://tndce.tn.gov.in/Home/scholarship_cms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 hover:bg-blue-100"
            >
              TNDCE Scholarships <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://scholarships.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 hover:bg-blue-100"
            >
              NSP Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.myscheme.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 hover:bg-blue-100"
            >
              MyScheme <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {data.sync_status && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <span>
              <strong>Automatic Self-Update Active:</strong> Verified till{" "}
              <strong>{data.sync_status.last_verified_date}</strong> ({data.sync_status.academic_year}) •{" "}
              {data.sync_status.updated_schemes_count || data.items.length} schemes •{" "}
              {data.live_updates?.length || 0} live portal notices
            </span>
            <span>Auto-refreshes every {data.sync_status.sync_interval_hours || 6}h</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { id: "all", label: "All Verified Schemes" },
              { id: "tamil_nadu_state", label: "Tamil Nadu State" },
              { id: "central_government", label: "Central Government" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setScope(tab.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  scope === tab.id
                    ? "bg-blue-700 text-white shadow-sm"
                    : "text-slate-700 hover:text-blue-700 dark:text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Filter scheme category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Categories</option>
              <option value="Scholarship">Scholarships</option>
              <option value="Education">Education</option>
              <option value="Agriculture">Agriculture</option>
              <option value="Welfare">Welfare</option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchSchemes();
            }}
            className="flex flex-1 min-w-[220px] gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by scheme name or department..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button type="submit" className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700">
              Apply
            </button>
          </form>
        </div>
      </div>

      {data.live_updates && data.live_updates.length > 0 && (
        <section className="rounded-2xl border border-cyan-200 bg-cyan-50/50 p-5 shadow-sm dark:border-cyan-900 dark:bg-cyan-950/20">
          <div className="flex items-center gap-2 text-cyan-900 dark:text-cyan-300">
            <Radio className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold">Live Official Portal Updates (Auto-Fetched)</h2>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.live_updates.slice(0, 6).map((u: any) => (
              <a
                key={u.id}
                href={u.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-cyan-200 bg-white p-3 text-xs transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
              >
                <span className="text-[10px] font-bold text-blue-700 dark:text-cyan-400">{u.portal_name}</span>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white line-clamp-2">{u.headline}</p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                  Open Official Portal <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Evaluating eligibility rules...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((s) => {
            const safeLink = getWorkingPortalLink(s.official_application_url, s.scheme_scope, s.category);
            return (
              <article
                key={s.id}
                className={`rounded-2xl border p-5 shadow-sm transition ${
                  s.category === "Agriculture"
                    ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20"
                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                      {s.scheme_scope === "tamil_nadu_state" ? "TN State" : "Central Govt"}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        s.category === "Agriculture" ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {s.category}
                    </span>
                    {s.academic_year && (
                      <span className="rounded-md bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-cyan-800">
                        {s.academic_year}
                      </span>
                    )}
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeClass(s.eligibility_status)}`}>
                    {s.eligibility_status} • {s.match_score}%
                  </span>
                </div>

                <h2 className="mt-3 text-base font-extrabold text-blue-950 dark:text-blue-200">{s.name}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.description}</p>

                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-800/80">
                  <p>
                    <strong>Benefit:</strong> {s.benefit_amount}
                  </p>
                  <p>
                    <strong>Department:</strong> {s.source_department}
                  </p>
                  <p>
                    <strong>Deadline / Schedule:</strong> {s.deadline || "Check official portal"} •{" "}
                    <span className="text-slate-500">Auto-Verified: {s.last_verified_date}</span>
                  </p>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {s.reasons?.map((r: string, i: number) => (
                    <p key={i} className="flex items-start gap-1.5 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>{r}</span>
                    </p>
                  ))}
                  {s.hard_fail_reasons?.map((r: string, i: number) => (
                    <p key={i} className="flex items-start gap-1.5 text-red-700 dark:text-red-300">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>{r}</span>
                    </p>
                  ))}
                  {s.verification_needed?.slice(0, 2).map((v: string, i: number) => (
                    <p key={i} className="flex items-start gap-1.5 text-amber-800 dark:text-amber-300">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>{v}</span>
                    </p>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.required_documents?.map((doc: string) => (
                    <span
                      key={doc}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {doc}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedScheme(s)}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Application Guide
                  </button>
                  <a
                    href={safeLink.primary}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    {safeLink.label} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href="https://www.tnesevai.tn.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300"
                  >
                    TN e-Sevai <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                {safeLink.hasLegacyCertIssue && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Direct legacy URL ({s.official_application_url}) may show a government SSL certificate warning in some browsers; use the verified working link above or{" "}
                    <a href={s.official_application_url} target="_blank" rel="noopener noreferrer" className="underline">
                      open direct URL
                    </a>
                    .
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* In-app Application Guide Modal */}
      {selectedScheme && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="max-w-xl w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-blue-700">{selectedScheme.source_department}</span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{selectedScheme.name}</h3>
              </div>
              <button
                onClick={() => setSelectedScheme(null)}
                aria-label="Close application guide"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{selectedScheme.description}</p>
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5 dark:bg-slate-800">
              <p><strong>Benefit:</strong> {selectedScheme.benefit_amount}</p>
              <p><strong>How to Apply:</strong> {selectedScheme.application_process}</p>
              <p><strong>Required Documents:</strong> {(selectedScheme.required_documents || []).join(", ")}</p>
              <p><strong>Academic Year:</strong> {selectedScheme.academic_year} • Verified: {selectedScheme.last_verified_date}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={getWorkingPortalLink(selectedScheme.official_application_url, selectedScheme.scheme_scope, selectedScheme.category).primary}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Open Working Official Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.myscheme.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-blue-300 px-4 py-2 text-xs font-semibold text-blue-800"
              >
                Search on MyScheme.gov.in <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
