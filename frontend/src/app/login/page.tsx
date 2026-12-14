"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { LANGUAGES, LanguageCode } from "@/lib/i18n";

export default function LoginPage() {
  const { setSession, language } = useApp();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLang, setPreferredLang] = useState<LanguageCode>(language);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitLogin = async (idVal: string, pwVal: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: idVal,
          password: pwVal,
          preferred_language: preferredLang,
        }),
      });
      setSession(res.access_token, res.user);
      router.push("/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
          <LogIn className="h-6 w-6" />
          <h1 className="text-xl font-extrabold">Sign In to GRAMMIX</h1>
        </div>

        {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitLogin(identifier, password);
          }}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold">
            Username or Email
            <input required className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </label>
          <label className="block text-xs font-semibold">
            Password
            <input required type="password" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="block text-xs font-semibold">
            Preferred Language
            <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={preferredLang} onChange={(e) => setPreferredLang(e.target.value as LanguageCode)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label} ({l.native})</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2 dark:border-slate-700 dark:bg-slate-800">
          <p className="font-bold text-slate-700 dark:text-slate-200">Sample Demo Accounts (for testing):</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => submitLogin("demo_student", "Grammix@123")} className="rounded-lg bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white">
              Sample Student
            </button>
            <button type="button" onClick={() => submitLogin("demo_farmer", "Grammix@123")} className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white">
              Sample Farmer
            </button>
            <button type="button" onClick={() => submitLogin("admin", "Admin@123")} className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950">
              Sample Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 dark:text-slate-400">
          New to GRAMMIX? <Link href="/register" className="font-bold text-blue-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
