"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, HelpCircle, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";

const FAQ_CATEGORIES = [
  "All",
  "Education",
  "Scholarships",
  "Career Guidance",
  "Job Seeker",
  "Agriculture",
  "Government Schemes",
  "Personal AI Advisor",
];

export default function FaqsPage() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [faqs, setFaqs] = useState<any[]>([]);
  const [error, setError] = useState("");

  const loadFaqs = () => {
    setError("");
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiFetch<{ items: any[] }>(`/api/faqs?${params.toString()}`)
      .then((res) => setFaqs(res.items))
      .catch((err: any) => setError(err?.message || "Unable to fetch FAQs."));
  };

  useEffect(() => {
    loadFaqs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
          <HelpCircle className="h-6 w-6" />
          <h1 className="text-2xl font-extrabold">FAQ & Citizen Helpdesk</h1>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {FAQ_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                category === c ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadFaqs();
          }}
          className="mt-4 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search FAQs..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button type="submit" className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white">
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {faqs.map((f) => (
          <div key={f.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">{f.category}</span>
            <h2 className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">{f.question}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{f.answer}</p>
            {f.official_source_url && (
              <a href={f.official_source_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">
                Official Source <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
