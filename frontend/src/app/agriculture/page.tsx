"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, FileCheck2, ShieldAlert, Sprout } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch, resolveWorkingPortalUrl } from "@/lib/api";

export default function AgriculturePage() {
  const { token } = useApp();
  const [schemes, setSchemes] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    apiFetch<{ items: any[] }>("/api/schemes?category=Agriculture", {}, token)
      .then((res) => setSchemes(res.items))
      .catch((err: any) => setError(err?.message || "Unable to fetch agriculture schemes."));
  }, [token]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <section className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-600 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sprout className="h-4 w-4 text-lime-200" />
              <span>Tamil Nadu Agriculture & Farmer Welfare</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold">
              Farmer Subsidies, Crop Welfare & Agricultural Support
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-emerald-50">
              Dedicated green-theme resource hub for Tamil Nadu farmers covering irrigation subsidies, farmer social security, PM-KISAN, and agricultural scholarships.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <FileCheck2 className="h-4 w-4" />
              Tick Farmer Document / Card in Profile
            </Link>
            <a
              href="https://www.tnagrisnet.tn.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              TN Agrisnet <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
        <p>
          GRAMMIX matches agriculture welfare schemes using your Age and ticked documents (such as Farmer Document, Farmer Card, Aadhaar, or Nalavariyam Card). Always verify land records and e-KYC on official portals.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {schemes.map((s) => (
          <article
            key={s.id}
            className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                {s.scheme_scope === "tamil_nadu_state" ? "Tamil Nadu State" : "Central Govt"}
              </span>
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {s.eligibility_status} ({s.match_score}%)
              </span>
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-emerald-950 dark:text-emerald-200">{s.name}</h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.description}</p>
            <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-xs space-y-1 dark:bg-emerald-950/30">
              <p><strong>Benefit:</strong> {s.benefit_amount}</p>
              <p><strong>Process:</strong> {s.application_process}</p>
              <p><strong>Source:</strong> {s.source_department} (Verified {s.last_verified_date})</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.required_documents?.map((d: string) => (
                <span key={d} className="rounded bg-emerald-100/70 px-2 py-0.5 text-[11px] font-medium text-emerald-900">
                  {d}
                </span>
              ))}
            </div>
            <a
              href={resolveWorkingPortalUrl(s.official_application_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Apply on Official Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
