"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

const WORKFLOW_STATES = ["Draft", "Extracted", "Reviewed", "Verified", "Published"];

export default function AdminPage() {
  const { token, user } = useApp();
  const [overview, setOverview] = useState<any>(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadOverview = () => {
    if (!token) return;
    apiFetch("/api/admin/overview", {}, token)
      .then((res) => setOverview(res))
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-2">
        <ShieldCheck className="mx-auto h-10 w-10 text-blue-700" />
        <h1 className="text-xl font-extrabold text-blue-900">Administrator Access Required</h1>
        <p className="text-xs text-slate-600">Sign in with an administrator account to manage scheme verification, ingestion, and audit logs.</p>
      </div>
    );
  }

  const updateStatus = async (schemeId: number, status: string) => {
    await apiFetch(
      `/api/admin/schemes/${schemeId}/status`,
      { method: "PATCH", body: JSON.stringify({ verification_status: status }) },
      token
    );
    setMsg(`Updated scheme #${schemeId} to ${status}.`);
    loadOverview();
  };

  const runIngestion = async () => {
    const res = await apiFetch("/api/admin/ingestion/check", { method: "POST" }, token);
    setMsg(`Checked ${res.sources_count} authorized public government portals.`);
    loadOverview();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900 dark:text-blue-300">Admin Verification & Pipeline Dashboard</h1>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Workflow: Draft → Extracted → Reviewed → Verified → Published
          </p>
        </div>
        <button onClick={runIngestion} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800">
          <RefreshCw className="h-4 w-4" /> Run Official Source Check
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}
      {msg && <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">{msg}</div>}

      {overview && (
        <>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7">
            {Object.entries(overview.metrics).map(([k, v]: any) => (
              <div key={k} className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                <p className="text-lg font-extrabold text-blue-800 dark:text-cyan-400">{v}</p>
                <p className="text-[11px] text-slate-500 capitalize">{k.replace(/_/g, " ")}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-blue-900 dark:text-blue-300">Scheme Verification Workflow</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-slate-500">
                    <th className="py-2 pr-3">Scheme</th>
                    <th className="py-2 pr-3">Scope</th>
                    <th className="py-2 pr-3">Last Verified</th>
                    <th className="py-2">Workflow Status</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.schemes.map((s: any) => (
                    <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-3 font-semibold">{s.name}</td>
                      <td className="py-2 pr-3">{s.scheme_scope}</td>
                      <td className="py-2 pr-3">{s.last_verified_date}</td>
                      <td className="py-2">
                        <select
                          aria-label={`Verification status for ${s.name}`}
                          value={s.verification_status}
                          onChange={(e) => updateStatus(s.id, e.target.value)}
                          className="rounded border px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                        >
                          {WORKFLOW_STATES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-blue-900 dark:text-blue-300">Recent Audit Logs</h2>
            <div className="mt-3 space-y-1.5 text-xs">
              {overview.audit_logs.map((l: any) => (
                <div key={l.id} className="flex flex-wrap justify-between rounded bg-slate-50 px-3 py-1.5 dark:bg-slate-800">
                  <span><strong>{l.action}</strong> ({l.target_type}:{l.target_id}) — {l.details}</span>
                  <span className="text-slate-500">{l.actor_email}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
