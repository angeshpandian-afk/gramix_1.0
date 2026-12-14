"use client";

import React, { useEffect, useState } from "react";
import { ArrowRightLeft, ExternalLink, Newspaper, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";

const PRESET_QUERIES = [
  "Tamil Nadu scholarship education",
  "Tamil Nadu agriculture farmer",
  "Tamil Nadu jobs IT",
  "India student welfare scheme",
];

export default function FeedsPage() {
  const [amount, setAmount] = useState("100000");
  const [baseCurrency, setBaseCurrency] = useState("INR");
  const [fxData, setFxData] = useState<any>(null);
  const [fxLoading, setFxLoading] = useState(false);

  const [query, setQuery] = useState("Tamil Nadu scholarship education");
  const [gdeltData, setGdeltData] = useState<any>(null);
  const [gdeltLoading, setGdeltLoading] = useState(false);

  const loadFx = async () => {
    setFxLoading(true);
    try {
      const amt = Math.max(1, Number(amount) || 100000);
      const res = await apiFetch(
        `/api/feeds/frankfurter?base=${encodeURIComponent(baseCurrency)}&symbols=USD,EUR,GBP,SGD,AUD&amount=${amt}`
      );
      setFxData(res);
    } finally {
      setFxLoading(false);
    }
  };

  const loadGdelt = async (qOverride?: string) => {
    setGdeltLoading(true);
    try {
      const q = (qOverride ?? query).trim() || "Tamil Nadu";
      const res = await apiFetch(
        `/api/feeds/gdelt?query=${encodeURIComponent(q)}&max_records=8`
      );
      setGdeltData(res);
    } finally {
      setGdeltLoading(false);
    }
  };

  useEffect(() => {
    loadFx();
    loadGdelt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold text-blue-900 dark:text-blue-300">
          Live Global Public APIs (Frankfurter &amp; GDELT)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Live currency conversion for scholarship/study-abroad &amp; agri-export planning (Frankfurter API) plus real-time public news monitoring (GDELT DOC 2.0 API).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Frankfurter FX Widget */}
        <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-blue-900 dark:text-blue-300">
              <ArrowRightLeft className="h-5 w-5 text-cyan-600" /> Frankfurter FX Converter
            </h2>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
              {fxData?.status === "live" ? "LIVE" : fxData?.status || "..."}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadFx();
            }}
            className="space-y-2.5"
          >
            <div className="flex gap-2">
              <select
                aria-label="Base currency"
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value)}
                className="rounded-lg border px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-label="Amount to convert"
                className="flex-1 rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={fxLoading}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${fxLoading ? "animate-spin" : ""}`} />
              Convert Live Rates
            </button>
          </form>

          {fxData?.error && (
            <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">{fxData.error}</p>
          )}

          {fxData?.rates && Object.keys(fxData.rates).length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500">
                Reference date: {fxData.date} • {fxData.source}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(fxData.rates).map(([cur, val]: any) => (
                  <div key={cur} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                    <span className="text-[11px] font-bold text-slate-500">{cur}</span>
                    <p className="text-sm font-extrabold text-blue-900 dark:text-cyan-300">
                      {Number(val).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* GDELT Live News Feed */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-blue-900 dark:text-blue-300">
              <Newspaper className="h-5 w-5 text-red-600" /> GDELT Live News &amp; Policy Feed
            </h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-900">
              {gdeltData?.status === "live" ? `${gdeltData.total} Articles` : gdeltData?.status || "..."}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_QUERIES.map((pq) => (
              <button
                key={pq}
                onClick={() => {
                  setQuery(pq);
                  loadGdelt(pq);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  query === pq
                    ? "bg-blue-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {pq}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadGdelt();
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search global news via GDELT..."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={gdeltLoading}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              {gdeltLoading ? "Loading..." : "Search GDELT"}
            </button>
          </form>

          {gdeltData?.error && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{gdeltData.error}</p>
          )}

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {gdeltData?.articles?.map((art: any, idx: number) => (
              <a
                key={idx}
                href={art.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {art.title}
                  </h3>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {art.domain} • {art.source_country || "Global"} • {art.language || "News"}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
