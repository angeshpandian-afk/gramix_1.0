"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  Landmark,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch, resolveWorkingPortalUrl } from "@/lib/api";
import { t } from "@/lib/i18n";

const Grammix3DHero = dynamic(() => import("@/components/Grammix3DHero"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] sm:h-[340px] w-full items-center justify-center border-b border-sky-100 bg-gradient-to-b from-white to-sky-50">
      <div className="flex flex-col items-center gap-2">
        <div className="h-14 w-14 animate-pulse rounded-full bg-blue-600/20 ring-4 ring-sky-200" />
        <span className="text-xs font-semibold text-blue-700">Loading GRAMMIX AI...</span>
      </div>
    </div>
  ),
});

export default function OverviewPage() {
  const { user, token, language } = useApp();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [schemes, setSchemes] = useState<any[]>([]);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [resourcesData, setResourcesData] = useState<any>(null);
  const [apiError, setApiError] = useState<string>("");
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [agePreview, setAgePreview] = useState<"auto" | "under25" | "26to45" | "over45">("auto");

  useEffect(() => {
    setLoadingData(true);
    setApiError("");
    Promise.all([
      apiFetch<{ items: any[]; sync_status?: any }>("/api/schemes", {}, token).then((res) => {
        setSchemes(res.items.slice(0, 3));
        setSyncStatus(res.sync_status);
      }),
      apiFetch<{ items: any[] }>("/api/jobs", {}, token).then((res) => setJobs(res.items.slice(0, 3))),
      apiFetch("/api/resources/recommended", {}, token).then((res) => setResourcesData(res)),
    ])
      .catch((err: any) => setApiError(err?.message || "Unable to connect to backend API."))
      .finally(() => setLoadingData(false));
  }, [token]);

  const activeRoute = (() => {
    if (agePreview === "under25") {
      return {
        default_section: "learning_path",
        title: "Age <= 25: Learning Path & Scholarship Dashboard",
        subtitle: "Prioritizing 10th/12th/College guidance, state & central scholarships, and early career skills.",
        href: "/career",
      };
    }
    if (agePreview === "26to45") {
      return {
        default_section: "job_seeker",
        title: "Age 26–45: Job Seeker & Career Growth Dashboard",
        subtitle: "Prioritizing Tamil Nadu employment matching, skill gap analysis, and livelihood schemes.",
        href: "/jobs",
      };
    }
    if (agePreview === "over45") {
      return {
        default_section: "government_schemes",
        title: "Age > 45: Government Schemes & Welfare Dashboard",
        subtitle: "Prioritizing Tamil Nadu citizen welfare, pension/livelihood support, and agriculture benefits.",
        href: "/schemes",
      };
    }
    const r = user?.dashboard_route;
    const href =
      r?.default_section === "job_seeker"
        ? "/jobs"
        : r?.default_section === "government_schemes"
        ? "/schemes"
        : "/career";
    return {
      default_section: r?.default_section || "learning_path",
      title: r?.title || "Personalized Overview Dashboard",
      subtitle:
        r?.subtitle ||
        "Sign in and enter Date of Birth (Age) + mandatory documents (Aadhaar, PAN, Voter ID, Smart Card) in Profile.",
      href,
    };
  })();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/schemes?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="pb-12">
      {/* 3D Animated Hero directly below main navigation header */}
      <Grammix3DHero />

      <div className="mx-auto max-w-7xl px-4 pt-6 space-y-8">
        {/* Welcome & Search */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-600" />
                  <span>{t(language, "brandTagline")}</span>
                </span>
                {syncStatus && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                    Auto-Synced Till {syncStatus.last_verified_date} ({syncStatus.academic_year})
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-blue-900 dark:text-blue-300">
                {user ? `${t(language, "welcomeTitle")}, ${user.full_name.split(" ")[0]}` : t(language, "welcomeTitle")}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {t(language, "welcomeSubtitle")}
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(language, "searchPlaceholder")}
                  aria-label="Global search"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700"
              >
                {t(language, "searchBtn")}
              </button>
            </form>
          </div>

          {loadingData && (
            <p className="mt-4 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800">
              Loading live GRAMMIX data (waking cloud API if idle)...
            </p>
          )}
          {apiError && (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {apiError}
            </p>
          )}

          {/* Age-based default dashboard focus card */}
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                  <span>{t(language, "ageRoutingLabel")}</span>
                  {user?.age != null && <span>• Calculated Age: {user.age}</span>}
                </div>
                <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {activeRoute.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {activeRoute.subtitle} <span className="font-semibold">{t(language, "unrestrictedNotice")}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Preview age-based dashboard mode"
                  value={agePreview}
                  onChange={(e) => setAgePreview(e.target.value as any)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="auto">Profile Age (Auto)</option>
                  <option value="under25">Preview: Age ≤ 25 (Learning)</option>
                  <option value="26to45">Preview: Age 26–45 (Jobs)</option>
                  <option value="over45">Preview: Age &gt; 45 (Welfare)</option>
                </select>
                <Link
                  href={activeRoute.href}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <span>{t(language, "openSection")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Four Core Module Entry Cards + Agriculture Green Theme Card */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Link
            href="/schemes"
            className="group rounded-2xl border border-blue-200 bg-white p-5 shadow-sm transition hover:border-blue-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <Landmark className="h-7 w-7 text-blue-700" />
            <h3 className="mt-3 font-bold text-blue-900 dark:text-blue-300">{t(language, "navSchemes")}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Auto-updated TN State (TNSSP) & Central (NSP) schemes till date.
            </p>
          </Link>

          <Link
            href="/career"
            className="group rounded-2xl border border-sky-200 bg-white p-5 shadow-sm transition hover:border-sky-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <Compass className="h-7 w-7 text-sky-700" />
            <h3 className="mt-3 font-bold text-blue-900 dark:text-blue-300">{t(language, "navCareer")}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              10th group selector, 12th cutoff courses, college domains & project rubric review.
            </p>
          </Link>

          <Link
            href="/jobs"
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <Briefcase className="h-7 w-7 text-slate-700 dark:text-slate-300" />
            <h3 className="mt-3 font-bold text-slate-900 dark:text-white">{t(language, "navJobs")}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Chennai, Coimbatore, Madurai & Trichy job matching, skill gap & resume tips.
            </p>
          </Link>

          <Link
            href="/agriculture"
            className="group rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm transition hover:border-emerald-500 hover:shadow-md dark:border-emerald-900 dark:bg-emerald-950/30"
          >
            <Sprout className="h-7 w-7 text-emerald-700 dark:text-emerald-400" />
            <h3 className="mt-3 font-bold text-emerald-900 dark:text-emerald-300">{t(language, "navAgriculture")}</h3>
            <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">
              Farmer welfare, drip irrigation subsidies & PM-KISAN support.
            </p>
          </Link>

          <Link
            href="/advisor"
            className="group rounded-2xl border border-blue-700 bg-gradient-to-br from-blue-700 to-cyan-600 p-5 text-white shadow-sm transition hover:shadow-md"
          >
            <Bot className="h-7 w-7 text-amber-300" />
            <h3 className="mt-3 font-bold">{t(language, "navAdvisor")}</h3>
            <p className="mt-1 text-xs text-blue-100">
              Multilingual RAG advisor grounded in verified Tamil Nadu & Central portals.
            </p>
          </Link>
        </section>

        {/* Available Resources Recommended from Age + Mandatory/Optional Identity Docs */}
        {resourcesData && (
          <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-blue-900 dark:text-blue-300">
                  Available Resources Recommended For Your Profile
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Driven by your calculated Age and ticked documents in Profile.
                </p>
              </div>
              <Link href="/profile" className="text-xs font-bold text-blue-700 hover:underline">
                Manage Age &amp; ID Docs →
              </Link>
            </div>
            {resourcesData.resources?.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {resourcesData.resources.slice(0, 6).map((r: any, idx: number) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-cyan-400">
                        {r.category}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{r.description}</p>
                    <a
                      href={r.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-blue-700 hover:underline dark:text-cyan-400"
                    >
                      Open Resource <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-600">
                Sign in and enter your Date of Birth or tick your available documents in{" "}
                <Link href="/profile" className="font-bold text-blue-700 underline">
                  Profile
                </Link>{" "}
                to see all available resources unlocked for you.
              </div>
            )}
          </section>
        )}

        {/* Preview Recommendations Grid */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-blue-900 dark:text-blue-300">
                {t(language, "recommendedSchemes")}
              </h2>
              <Link href="/schemes" className="text-xs font-semibold text-blue-700 hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {schemes.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.name}</h3>
                    <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {s.eligibility_status} ({s.match_score}%)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {s.benefit_amount} • Verified {s.last_verified_date}
                  </p>
                  <a
                    href={resolveWorkingPortalUrl(s.official_application_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline dark:text-cyan-400"
                  >
                    <span>Official Portal</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-blue-900 dark:text-blue-300">
                {t(language, "jobOpportunitiesCard")}
              </h2>
              <Link href="/jobs" className="text-xs font-semibold text-blue-700 hover:underline">
                Explore jobs →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {jobs.map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{j.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {j.company} • {j.city} ({j.work_mode})
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Match {j.match_score}%
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {j.skills?.slice(0, 4).map((sk: string) => (
                      <span
                        key={sk}
                        className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & Official Verification Banner */}
        <section className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          <ShieldCheck className="h-5 w-5 shrink-0 text-blue-700 dark:text-cyan-400" />
          <p>{t(language, "officialDisclaimer")}</p>
        </section>
      </div>
    </div>
  );
}
