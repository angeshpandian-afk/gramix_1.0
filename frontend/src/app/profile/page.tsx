"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Square,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

const DOCUMENT_OPTIONS = [
  { id: "Aadhaar Card", label: "Aadhaar Card" },
  { id: "Birth Certificate", label: "Birth Certificate" },
  { id: "Community Certificate", label: "Community Certificate" },
  { id: "Native Certificate", label: "Native Certificate" },
  { id: "Income Certificate", label: "Income Certificate" },
  { id: "Driving Licence", label: "Driving Licence" },
  { id: "Voter ID", label: "Voter ID" },
  { id: "PAN Card", label: "PAN Card" },
  { id: "Smart Card", label: "Smart Card" },
  { id: "Farmer Document", label: "Farmer Document" },
  { id: "Nalavariyam Card", label: "Nalavariyam Card" },
  { id: "Farmer Card", label: "Farmer Card" },
  { id: "Others", label: "Others (Describe Certificate Name)" },
];

function computeLiveAge(dobStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age >= 0 ? age : null;
}

export default function ProfilePage() {
  const { token, user, refreshUser } = useApp();
  const [data, setData] = useState<any>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Personal & Education fields
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("Tamil Nadu");
  const [pinCode, setPinCode] = useState("");
  const [eduLevel, setEduLevel] = useState("");
  const [marks10, setMarks10] = useState("");
  const [marks12, setMarks12] = useState("");
  const [cutoff, setCutoff] = useState("");
  const [skills, setSkills] = useState("");
  const [interests, setInterests] = useState("");
  const [income, setIncome] = useState("");
  const [community, setCommunity] = useState("");
  const [isFarmer, setIsFarmer] = useState(false);

  // Tick-mark document selections (no mandatory restriction)
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [otherDocName, setOtherDocName] = useState("");

  const liveAge = useMemo(() => computeLiveAge(dob), [dob]);

  const loadProfile = async () => {
    if (!token) return;
    const res = await apiFetch("/api/profile", {}, token);
    setData(res);
    setFullName(res.user.full_name || "");
    setDob(res.profile.date_of_birth || "");
    setDistrict(res.profile.district || "");
    setStateName(res.profile.state || "Tamil Nadu");
    setPinCode(res.profile.pin_code || "");
    setEduLevel(res.education.education_level || "");
    setMarks10(res.education.marks_10th_percent ?? "");
    setMarks12(res.education.marks_12th_percent ?? "");
    setCutoff(res.education.academic_cutoff ?? "");
    setSkills((res.profile.skills || []).join(", "));
    setInterests((res.profile.interests || []).join(", "));
    setIncome(res.profile.family_income_annual ?? "");
    setCommunity(res.profile.community_category || "");
    setIsFarmer(Boolean(res.profile.is_farmer));
    setSelectedDocs(res.profile.selected_documents || []);
    setOtherDocName(res.profile.other_document_name || "");
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!token || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-blue-900 dark:text-blue-300">
          Sign in to personalize your GRAMMIX Profile
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Enter your Date of Birth (for automatic Age calculation) and tick the certificates/documents you have so GRAMMIX can recommend available schemes and resources.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login" className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white">
            Sign In
          </Link>
          <Link href="/register" className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white">
            Register
          </Link>
        </div>
      </div>
    );
  }

  const toggleDocument = (docId: string) => {
    setSelectedDocs((prev) =>
      prev.includes(docId) ? prev.filter((item) => item !== docId) : [...prev, docId]
    );
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    if (selectedDocs.includes("Others") && !otherDocName.trim()) {
      setErrorMsg("Please describe the certificate name for 'Others'.");
      return;
    }

    try {
      const updated = await apiFetch(
        "/api/profile",
        {
          method: "PUT",
          body: JSON.stringify({
            full_name: fullName,
            date_of_birth: dob || null,
            district,
            state: stateName,
            pin_code: pinCode,
            education_level: eduLevel,
            marks_10th_percent: marks10 !== "" ? Number(marks10) : null,
            marks_12th_percent: marks12 !== "" ? Number(marks12) : null,
            academic_cutoff: cutoff !== "" ? Number(cutoff) : null,
            skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
            interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
            family_income_annual: income !== "" ? Number(income) : null,
            community_category: community || null,
            is_farmer:
              isFarmer ||
              selectedDocs.includes("Farmer Document") ||
              selectedDocs.includes("Farmer Card"),
            selected_documents: selectedDocs,
            other_document_name: selectedDocs.includes("Others") ? otherDocName.trim() : "",
          }),
        },
        token
      );
      setData(updated);
      await refreshUser();
      setStatusMsg("Profile saved! Recommendations updated from your Age and ticked documents.");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* Age & Selection Status Banner */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex flex-wrap items-center justify-between gap-3 dark:border-blue-900 dark:bg-blue-950/30">
        <div>
          <p className="text-xs font-extrabold uppercase text-blue-800 dark:text-cyan-400">
            {data?.dashboard_route?.title || "Profile & Document Selection"}
          </p>
          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
            {data?.dashboard_route?.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-blue-900 shadow-sm dark:bg-slate-900 dark:text-blue-200">
            <UserCheck className="h-4 w-4 text-blue-600" />
            Age: {liveAge !== null ? `${liveAge} yrs` : "Not set"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            {selectedDocs.length} Ticked
          </span>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Personal Info + Tick-Mark Document Selection */}
        <form
          onSubmit={saveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <h1 className="text-xl font-extrabold text-blue-900 dark:text-blue-300">
            Profile, Age Calculation &amp; Document Selection
          </h1>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">
              Full Name
              <input
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>

            <label className="text-xs font-semibold">
              Date of Birth (Age Calculation)
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  className="w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
                <span className="shrink-0 rounded-lg bg-blue-100 px-2.5 py-2 text-xs font-extrabold text-blue-900">
                  {liveAge !== null ? `${liveAge} yrs` : "--"}
                </span>
              </div>
            </label>

            <label className="text-xs font-semibold">
              District
              <input
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Chennai, Madurai"
              />
            </label>
            <label className="text-xs font-semibold">
              PIN Code
              <input
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
              />
            </label>

            <label className="text-xs font-semibold">
              Education Level
              <select
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={eduLevel}
                onChange={(e) => setEduLevel(e.target.value)}
              >
                <option value="">Select level</option>
                <option value="10th Pass">10th Pass</option>
                <option value="12th Pass">12th Pass</option>
                <option value="Diploma">Diploma / ITI</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </label>
            <label className="text-xs font-semibold">
              12th Marks (%)
              <input
                type="number"
                step="0.1"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={marks12}
                onChange={(e) => setMarks12(e.target.value)}
              />
            </label>
            <label className="text-xs font-semibold">
              Family Annual Income (₹)
              <input
                type="number"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
              />
            </label>
            <label className="text-xs font-semibold">
              Community Category
              <select
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={community}
                onChange={(e) => setCommunity(e.target.value)}
              >
                <option value="">Prefer not to specify</option>
                <option value="OC">OC / General</option>
                <option value="BC">BC</option>
                <option value="MBC">MBC / DNC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold">
              Skills (comma-separated)
              <input
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </label>
            <label className="block text-xs font-semibold">
              Interests (comma-separated)
              <input
                className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
              />
            </label>
          </div>

          {/* TICK-MARK SELECTION FOR ALL DOCUMENTS */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3 dark:border-blue-900 dark:bg-blue-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-blue-900 dark:text-blue-300">
                Select Available Documents / Certificates (Tick Mark)
              </h2>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
                NO MANDATORY LOCK
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Tick all documents you currently hold. The system works directly from your selected items to match schemes and resources.
            </p>

            <div className="grid gap-2 sm:grid-cols-2">
              {DOCUMENT_OPTIONS.map((doc) => {
                const checked = selectedDocs.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggleDocument(doc.id)}
                    aria-pressed={checked}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                      checked
                        ? "border-blue-600 bg-blue-700 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-amber-300" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span>{doc.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedDocs.includes("Others") && (
              <label className="block pt-1 text-xs font-semibold">
                Describe the Certificate Name <span className="text-red-600">*</span>
                <input
                  required
                  value={otherDocName}
                  onChange={(e) => setOtherDocName(e.target.value)}
                  placeholder="e.g. Bonafide Certificate, First Graduate Certificate, Passport..."
                  className="mt-1 w-full rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
          >
            Save Selected Documents &amp; Update Recommendations
          </button>
        </form>

        {/* Right: Recommended Available Resources based on Age + Ticked Documents */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-900 dark:text-blue-300">
                <Sparkles className="h-5 w-5 text-cyan-600" />
                <h2 className="text-lg font-extrabold">Available Resources For Your Selection</h2>
              </div>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                {data?.available_resources?.total_resources || 0} Resources
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Automatically calculated from your Age and the documents you ticked on the left.
            </p>

            <div className="mt-4 space-y-3">
              {data?.available_resources?.resources?.length > 0 ? (
                data.available_resources.resources.map((res: any, idx: number) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-cyan-400">
                          {res.category}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {res.title}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                        {res.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{res.description}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {res.matched_inputs?.map((m: string) => (
                        <span
                          key={m}
                          className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-blue-800 ring-1 ring-blue-200 dark:bg-slate-900 dark:text-blue-200"
                        >
                          ✓ {m}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
                      <a
                        href={res.official_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline dark:text-cyan-400"
                      >
                        Open Official Resource <ExternalLink className="h-3 w-3" />
                      </a>
                      {res.secondary_url && (
                        <a
                          href={res.secondary_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-600 hover:underline dark:text-slate-300"
                        >
                          Related Portal <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Tick any documents on the left and save to view available schemes and resources.
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              Ticking a document lets GRAMMIX recommend matching benefits without storing unnecessary files. Official government portals perform final document verification when you apply.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
