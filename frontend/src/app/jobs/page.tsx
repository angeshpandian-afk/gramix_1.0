"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Briefcase, ExternalLink, MapPin, Search, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

const CITIES = ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Bengaluru", "Hyderabad", "All"];

export default function JobsPage() {
  const { token, user } = useApp();
  const [city, setCity] = useState("Chennai");
  const [workMode, setWorkMode] = useState("all");
  const [q, setQ] = useState("");
  const [skills, setSkills] = useState("Python, React, SQL");
  const [jobsData, setJobsData] = useState<{ items: any[]; notice: string }>({ items: [], notice: "" });
  const [prep, setPrep] = useState<any>(null);
  const [message, setMessage] = useState("");

  const loadJobs = () => {
    const params = new URLSearchParams();
    if (city && city !== "All") params.set("city", city);
    if (workMode !== "all") params.set("work_mode", workMode);
    if (q.trim()) params.set("q", q.trim());
    if (skills.trim()) params.set("skills", skills.trim());
    apiFetch<{ items: any[]; notice: string }>(`/api/jobs?${params.toString()}`, {}, token)
      .then((res) => {
        setMessage("");
        setJobsData(res);
      })
      .catch((err: any) => setMessage(err?.message || "Unable to fetch jobs right now."));
  };

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, workMode, token]);

  const toggleSave = async (jobId: number) => {
    if (!token) {
      setMessage("Sign in to save jobs and track applications.");
      return;
    }
    await apiFetch(`/api/jobs/${jobId}/save`, { method: "POST" }, token);
    loadJobs();
  };

  const trackApply = async (jobId: number) => {
    if (!token) {
      setMessage("Sign in to track job applications.");
      return;
    }
    await apiFetch(`/api/jobs/${jobId}/apply`, { method: "POST", body: JSON.stringify({ notes: "Tracked via GRAMMIX" }) }, token);
    setMessage("Application status saved to your tracker.");
    loadJobs();
  };

  const openPrep = async (jobId: number) => {
    const data = await apiFetch(`/api/jobs/${jobId}/prep`, {}, token);
    setPrep(data);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-slate-800 dark:text-white">
              <Briefcase className="h-6 w-6 text-blue-700" />
              <h1 className="text-2xl font-extrabold">Job Seeker & Skill Matching</h1>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Search opportunities across Tamil Nadu cities with skill-gap analysis, distance estimation, and interview prep.
            </p>
          </div>
          {jobsData.notice && (
            <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 border border-amber-200">
              {jobsData.notice}
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadJobs();
          }}
          className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Role, company, or qualification..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <select
            aria-label="Preferred city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Cities" : c}
              </option>
            ))}
          </select>
          <select
            aria-label="Work mode"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">Any Work Mode</option>
            <option value="Onsite">Onsite</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
          </select>
          <button type="submit" className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700">
            Search Jobs
          </button>
          <input
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="Your skills (comma-separated) e.g. Python, React, SQL"
            className="sm:col-span-2 lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </form>
      </div>

      {message && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-900">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {jobsData.items.map((job) => (
            <article key={job.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{job.title}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {job.company} • <MapPin className="inline h-3.5 w-3.5" /> {job.city}, {job.state} ({job.work_mode})
                    {job.distance_km != null && ` • ~${job.distance_km} km`}
                  </p>
                </div>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-900">
                  Skill Fit {job.match_score}%
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span><strong>Salary:</strong> {job.salary_range}</span>
                <span><strong>Experience:</strong> {job.experience_years}</span>
                <span><strong>Qualification:</strong> {job.qualification}</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.matched_skills?.map((s: string) => (
                  <span key={s} className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                    ✓ {s}
                  </span>
                ))}
                {job.missing_skills?.map((s: string) => (
                  <span key={s} className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                    Learn: {s}
                  </span>
                ))}
              </div>

              <p className="mt-2 text-xs text-slate-500">{job.explanation}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={job.official_application_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  Apply Externally <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  onClick={() => openPrep(job.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Resume & Interview Prep
                </button>
                <button
                  onClick={() => toggleSave(job.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    job.is_saved ? "border-blue-600 bg-blue-50 text-blue-800" : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" /> {job.is_saved ? "Saved" : "Save"}
                </button>
                {user && (
                  <button
                    onClick={() => trackApply(job.id)}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                  >
                    {job.application_status ? `Status: ${job.application_status}` : "Mark Applied"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm h-fit dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-extrabold text-blue-900 dark:text-blue-300">
            Resume & Interview Assistant
          </h2>
          {prep ? (
            <div className="mt-3 space-y-3 text-xs">
              <p className="font-bold text-slate-900 dark:text-white">{prep.job_title}</p>
              <div>
                <strong className="text-blue-800 dark:text-blue-300">Resume Bullets:</strong>
                <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {prep.resume_bullets.map((b: string, i: number) => <li key={i}>{b}</li>)}
                </ul>
              </div>
              <div>
                <strong className="text-blue-800 dark:text-blue-300">Practice Interview Questions:</strong>
                <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {prep.interview_questions.map((qItem: string, i: number) => <li key={i}>{qItem}</li>)}
                </ul>
              </div>
              <div>
                <strong className="text-blue-800 dark:text-blue-300">Skill Gap Plan:</strong>
                <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {prep.learning_plan.map((lp: string, i: number) => <li key={i}>{lp}</li>)}
                </ul>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              Select &ldquo;Resume &amp; Interview Prep&rdquo; on any job card to generate tailored talking points and a skill-gap checklist.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
