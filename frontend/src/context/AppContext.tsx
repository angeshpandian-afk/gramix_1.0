"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { LanguageCode } from "@/lib/i18n";

export interface UserPreferencesState {
  theme: "light" | "dark";
  text_size: "small" | "medium" | "large";
  cursor_highlight: boolean;
  cursor_highlight_color: string;
  preferred_language: LanguageCode;
  notifications_enabled: boolean;
}

export interface AuthUser {
  id: number;
  full_name: string;
  username: string;
  email: string;
  role: string;
  preferred_language: LanguageCode;
  age?: number | null;
  system_ready?: boolean;
  missing_mandatory?: string[];
  dashboard_route?: {
    age_group: string;
    default_section: string;
    title: string;
    subtitle: string;
  };
  district?: string | null;
  state?: string;
  education_level?: string | null;
  preferences?: UserPreferencesState;
}

interface AppContextValue {
  token: string | null;
  user: AuthUser | null;
  language: LanguageCode;
  prefs: UserPreferencesState;
  setLanguage: (lang: LanguageCode) => void;
  updatePrefs: (patch: Partial<UserPreferencesState>) => void;
  setSession: (token: string, user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const DEFAULT_PREFS: UserPreferencesState = {
  theme: "light",
  text_size: "medium",
  cursor_highlight: false,
  cursor_highlight_color: "#facc15",
  preferred_language: "en",
  notifications_enabled: true,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [prefs, setPrefs] = useState<UserPreferencesState>(DEFAULT_PREFS);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem("grammix_token");
    const savedLang = (localStorage.getItem("grammix_lang") as LanguageCode) || "en";
    const savedPrefs = localStorage.getItem("grammix_prefs");
    if (savedLang) setLanguageState(savedLang);
    if (savedPrefs) {
      try {
        setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(savedPrefs) });
      } catch {
        // ignore invalid local prefs
      }
    }
    if (savedToken) {
      setToken(savedToken);
      apiFetch<AuthUser>("/api/auth/me", {}, savedToken)
        .then((u) => {
          setUser(u);
          if (u.preferred_language) setLanguageState(u.preferred_language);
          if (u.preferences) setPrefs({ ...DEFAULT_PREFS, ...u.preferences });
        })
        .catch(() => {
          localStorage.removeItem("grammix_token");
          setToken(null);
        });
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("dark", prefs.theme === "dark");
    html.classList.remove("text-small", "text-medium", "text-large");
    html.classList.add(`text-${prefs.text_size}`);
    html.style.setProperty("--cursor-hl-color", prefs.cursor_highlight_color);
    localStorage.setItem("grammix_prefs", JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (!prefs.cursor_highlight) {
      setCursorPos(null);
      return;
    }
    const onMove = (e: MouseEvent) => setCursorPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [prefs.cursor_highlight]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem("grammix_lang", lang);
    setPrefs((prev) => ({ ...prev, preferred_language: lang }));
    if (token) {
      apiFetch("/api/profile/preferences", { method: "PUT", body: JSON.stringify({ preferred_language: lang }) }, token).catch(() => {});
    }
  };

  const updatePrefs = (patch: Partial<UserPreferencesState>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      if (patch.preferred_language) {
        setLanguageState(patch.preferred_language);
        localStorage.setItem("grammix_lang", patch.preferred_language);
      }
      return next;
    });
    if (token) {
      apiFetch("/api/profile/preferences", { method: "PUT", body: JSON.stringify(patch) }, token).catch(() => {});
    }
  };

  const setSession = (newToken: string, newUser: AuthUser) => {
    localStorage.setItem("grammix_token", newToken);
    setToken(newToken);
    setUser(newUser);
    if (newUser.preferred_language) {
      setLanguageState(newUser.preferred_language);
      localStorage.setItem("grammix_lang", newUser.preferred_language);
    }
    if (newUser.preferences) {
      setPrefs({ ...DEFAULT_PREFS, ...newUser.preferences });
    }
  };

  const refreshUser = async () => {
    if (!token) return;
    const u = await apiFetch<AuthUser>("/api/auth/me", {}, token);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem("grammix_token");
    setToken(null);
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        token,
        user,
        language,
        prefs,
        setLanguage,
        updatePrefs,
        setSession,
        refreshUser,
        logout,
      }}
    >
      {children}
      {prefs.cursor_highlight && cursorPos && (
        <div
          className="cursor-highlight-ring"
          style={{ left: cursorPos.x, top: cursorPos.y }}
          aria-hidden="true"
        />
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
