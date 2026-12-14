"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Briefcase,
  Compass,
  FileText,
  Globe,
  HelpCircle,
  Landmark,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sprout,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LANGUAGES, LanguageCode, t } from "@/lib/i18n";

export function Navbar() {
  const pathname = usePathname();
  const { user, language, setLanguage, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Permanent 4 global navigation sections required on every page
  const primarySections = [
    { href: "/schemes", label: t(language, "navSchemes"), icon: Landmark },
    { href: "/career", label: t(language, "navCareer"), icon: Compass },
    { href: "/jobs", label: t(language, "navJobs"), icon: Briefcase },
    { href: "/advisor", label: t(language, "navAdvisor"), icon: Bot },
  ];

  const utilityLinks = [
    { href: "/", label: t(language, "navOverview") },
    { href: "/agriculture", label: t(language, "navAgriculture"), icon: Sprout },
    { href: "/feeds", label: "Live APIs (GDELT & FX)" },
    { href: "/profile", label: t(language, "navProfile"), icon: FileText },
    { href: "/faqs", label: t(language, "navFaqs"), icon: HelpCircle },
    { href: "/settings", label: t(language, "navSettings"), icon: Settings },
    ...(user?.role === "admin"
      ? [{ href: "/admin", label: t(language, "navAdmin"), icon: ShieldCheck }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 font-bold text-white shadow-sm">
              G
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-blue-800 dark:text-blue-400">
                GRAMMIX
              </span>
              <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                Tamil Nadu AI Citizen Platform
              </p>
            </div>
          </Link>
        </div>

        {/* Four permanent global navigation sections */}
        <nav aria-label="Primary Global Navigation" className="hidden items-center gap-1.5 lg:flex">
          {primarySections.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-blue-700 text-white shadow-sm"
                    : "text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
            <Globe className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span className="sr-only">Preferred language</span>
            <select
              aria-label="Preferred language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-slate-800 focus:outline-none dark:text-slate-100"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="text-slate-900">
                  {l.native}
                </option>
              ))}
            </select>
          </label>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/profile"
                className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span className="max-w-[110px] truncate">{user.full_name.split(" ")[0]}</span>
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-300"
                title={t(language, "logout")}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href="/login"
                className="rounded-lg border border-blue-600 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-300"
              >
                {t(language, "login")}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                {t(language, "register")}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Secondary utility bar for fast access */}
      <div className="hidden border-t border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60 lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs">
          <div className="flex items-center gap-3">
            {utilityLinks.map((u) => {
              const active = pathname === u.href;
              return (
                <Link
                  key={u.href}
                  href={u.href}
                  className={`rounded px-2 py-1 font-medium transition ${
                    active
                      ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
                      : "text-slate-600 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-300"
                  }`}
                >
                  {u.label}
                </Link>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            TNSSP • NSP • Agriculture • WCAG Accessible
          </span>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-1.5">
            {primarySections.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-blue-50 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  {item.label}
                </Link>
              );
            })}
            <hr className="my-1 border-slate-200 dark:border-slate-700" />
            {utilityLinks.map((u) => (
              <Link
                key={u.href}
                href={u.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {u.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2">
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  {t(language, "logout")}
                </button>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg border border-blue-600 px-3 py-2 text-center text-sm font-semibold text-blue-700"
                  >
                    {t(language, "login")}
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    {t(language, "register")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
