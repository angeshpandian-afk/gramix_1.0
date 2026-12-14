"use client";

import React from "react";
import { Accessibility, Moon, Sun } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LANGUAGES, LanguageCode } from "@/lib/i18n";

export default function SettingsPage() {
  const { prefs, language, setLanguage, updatePrefs } = useApp();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
          <Accessibility className="h-6 w-6" />
          <h1 className="text-2xl font-extrabold">Accessibility & Display Settings</h1>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div>
              <p className="font-bold">Display Theme</p>
              <p className="text-xs text-slate-500">Switch between Bright/Light mode and Dark mode.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => updatePrefs({ theme: "light" })}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  prefs.theme === "light" ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
              <button
                onClick={() => updatePrefs({ theme: "dark" })}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  prefs.theme === "dark" ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div>
              <p className="font-bold">Text Size</p>
              <p className="text-xs text-slate-500">Adjust reading size across all GRAMMIX pages.</p>
            </div>
            <div className="flex gap-2">
              {(["small", "medium", "large"] as const).map((sz) => (
                <button
                  key={sz}
                  onClick={() => updatePrefs({ text_size: sz })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                    prefs.text_size === sz ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div>
              <p className="font-bold">Cursor Highlight Ring</p>
              <p className="text-xs text-slate-500">High-visibility cursor halo for low-vision accessibility.</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="color"
                aria-label="Cursor highlight color"
                value={prefs.cursor_highlight_color}
                onChange={(e) => updatePrefs({ cursor_highlight_color: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border"
              />
              <button
                onClick={() => updatePrefs({ cursor_highlight: !prefs.cursor_highlight })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  prefs.cursor_highlight ? "bg-amber-400 text-slate-950" : "bg-slate-100 text-slate-700"
                }`}
              >
                {prefs.cursor_highlight ? "Enabled" : "Disabled"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div>
              <p className="font-bold">Preferred Language</p>
              <p className="text-xs text-slate-500">Tamil, English, Telugu, Kannada, Hindi, Malayalam.</p>
            </div>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div>
              <p className="font-bold">Deadline & Scheme Notifications</p>
              <p className="text-xs text-slate-500">Receive alerts when matched scholarship windows open.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.notifications_enabled}
              onChange={(e) => updatePrefs({ notifications_enabled: e.target.checked })}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
