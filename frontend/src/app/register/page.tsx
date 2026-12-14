"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { LANGUAGES, LanguageCode } from "@/lib/i18n";

export default function RegisterPage() {
  const { setSession, language } = useApp();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    username: "",
    email: "",
    mobile_number: "",
    password: "",
    confirm_password: "",
    preferred_language: language as LanguageCode,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSession(res.access_token, res.user);
      router.push("/profile");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
          <UserPlus className="h-6 w-6" />
          <h1 className="text-xl font-extrabold">Create GRAMMIX Account</h1>
        </div>
        {error && <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-xs font-semibold">
            Full Name
            <input required className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold">
            Username
            <input required className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold">
            Email
            <input required type="email" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold">
            Mobile Number (optional)
            <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold">
              Password
              <input required type="password" minLength={6} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Confirm Password
              <input required type="password" minLength={6} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
            </label>
          </div>
          <label className="block text-xs font-semibold">
            Preferred Language
            <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value as LanguageCode })}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label} ({l.native})</option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700">
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>
        <p className="text-center text-xs text-slate-600">
          Already registered? <Link href="/login" className="font-bold text-blue-700 hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
