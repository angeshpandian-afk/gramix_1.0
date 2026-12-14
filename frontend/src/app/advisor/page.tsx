"use client";

import React, { useEffect, useState } from "react";
import { Bot, ExternalLink, History, Send, ShieldCheck, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: { title: string; url: string; department: string; verification_status: string }[];
  provider?: string;
}

const STARTER_QUESTIONS = [
  "Which Tamil Nadu scholarships can college students apply for?",
  "What farmer welfare and drip irrigation subsidies exist in Tamil Nadu?",
  "Should I choose Bio-Maths or CS-Maths after 10th standard?",
  "Show job tips for Python developers in Chennai",
];

export default function AdvisorPage() {
  const { token, language, user } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [includeProfile, setIncludeProfile] = useState(true);
  const [loading, setLoading] = useState(false);

  const loadHistory = () => {
    if (!token) return;
    apiFetch<{ items: any[] }>("/api/advisor/conversations", {}, token)
      .then((res) => setHistory(res.items))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content }]);
    setLoading(true);
    try {
      const res = await apiFetch(
        "/api/advisor/chat",
        {
          method: "POST",
          body: JSON.stringify({
            message: content,
            conversation_id: conversationId,
            language,
            include_profile_context: includeProfile,
          }),
        },
        token
      );
      if (res.conversation_id) setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer,
          sources: res.sources,
          provider: res.provider,
        },
      ]);
      loadHistory();
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const deleteConv = async (id: number) => {
    await apiFetch(`/api/advisor/conversations/${id}`, { method: "DELETE" }, token);
    if (conversationId === id) {
      setConversationId(null);
      setMessages([]);
    }
    loadHistory();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar conversation history */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-blue-900 dark:text-blue-300">
              <History className="h-4 w-4" /> Conversation History
            </h2>
            <button
              onClick={() => {
                setConversationId(null);
                setMessages([]);
              }}
              className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
            >
              + New
            </button>
          </div>

          <label className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800">
            <input
              type="checkbox"
              checked={includeProfile}
              onChange={(e) => setIncludeProfile(e.target.checked)}
            />
            <span>Use masked profile context</span>
          </label>

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {!user && (
              <p className="text-xs text-slate-500">Sign in to save conversation history across sessions.</p>
            )}
            {history.map((c) => (
              <div
                key={c.id}
                className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs cursor-pointer ${
                  conversationId === c.id ? "bg-blue-50 text-blue-900 font-semibold" : "hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <button
                  onClick={() => {
                    setConversationId(c.id);
                    setMessages(c.messages);
                  }}
                  className="truncate text-left flex-1"
                >
                  {c.title}
                </button>
                <button onClick={() => deleteConv(c.id)} aria-label="Delete conversation" className="text-slate-400 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* Chat window */}
        <section className="lg:col-span-3 flex flex-col rounded-2xl border border-blue-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 min-h-[580px]">
          <div className="border-b border-slate-100 p-4 flex flex-wrap items-center justify-between gap-2 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-blue-900 dark:text-blue-300">
                  GRAMMIX Personal AI Advisor
                </h1>
                <p className="text-[11px] text-slate-500">
                  RAG-grounded in verified TNSSP, NSP, Career, Job & Agriculture records • Language: {language.toUpperCase()}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" /> Sensitive PII Masked
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="space-y-4 py-6">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Ask in Tamil, English, Telugu, Kannada, Hindi, or Malayalam about scholarships, career selection, jobs, or farmer schemes.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-left text-xs font-semibold text-blue-900 hover:bg-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-200"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-4 text-xs sm:text-sm ${
                  m.role === "user"
                    ? "ml-auto max-w-[85%] bg-blue-700 text-white"
                    : "mr-auto max-w-[92%] border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-2 dark:border-slate-700">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Official Sources:</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {m.sources.map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50 dark:bg-slate-900 dark:text-cyan-400 dark:ring-slate-700"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && <p className="text-xs text-blue-700 animate-pulse">Searching verified GRAMMIX records...</p>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-slate-100 p-3 flex gap-2 dark:border-slate-800"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about TN scholarships, 10th/12th courses, jobs, or farmer welfare..."
              aria-label="Ask Personal AI Advisor"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
