"use client";

import React, { useEffect, useState } from "react";
import { Award, BookOpen, Compass, ExternalLink, Lightbulb } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function CareerPage() {
  const [stage, setStage] = useState<"10th" | "12th" | "college" | "project">("10th");

  // 10th state
  const [form10, setForm10] = useState({
    student_name: "",
    school_name: "",
    marks_10th_percent: 82,
    maths: 84,
    science: 80,
    favorite_subjects: "Mathematics, Computer Science",
    skills: "Coding, Logical Thinking",
    interests: "Software, AI",
    preferred_career_areas: "Engineering, Technology",
    future_goals: "Build software and AI systems",
  });
  const [res10, setRes10] = useState<any>(null);

  // 12th state
  const [form12, setForm12] = useState({
    marks_12th_percent: 85,
    academic_cutoff: 175,
    academic_stream: "CS-Maths",
    skills: "Python, Mathematics",
    interests: "Engineering, AI",
    preferred_career_field: "Software Engineering",
    preferred_college_location: "Chennai / Coimbatore",
    career_goals: "B.E. CSE or Data Science",
  });
  const [res12, setRes12] = useState<any>(null);

  // College state
  const [formCollege, setFormCollege] = useState({
    current_degree: "B.E. Computer Science",
    academic_background: "3rd Year UG",
    technical_skills: "Python, SQL, React",
    soft_skills: "Communication, Teamwork",
    interests: "Artificial Intelligence, Software Development",
    previous_projects: "Student Portal",
    career_goals: "Full-Stack / AI Engineer",
  });
  const [resCollege, setResCollege] = useState<any>(null);

  // Project evaluation state
  const [ideas, setIdeas] = useState<any[]>([]);
  const [projForm, setProjForm] = useState({
    title: "",
    domain: "Artificial Intelligence",
    description: "",
    technologies: "Python, FastAPI, Next.js",
    repo_or_doc_link: "",
    documentation_summary: "",
  });
  const [projResult, setProjResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ items: any[] }>("/api/career/project-ideas")
      .then((d) => setIdeas(d.items))
      .catch(() => {});
  }, []);

  const splitCsv = (val: string) =>
    val.split(",").map((s) => s.trim()).filter(Boolean);

  const submit10th = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/api/career/10th-assessment", {
        method: "POST",
        body: JSON.stringify({
          student_name: form10.student_name || "Student",
          school_name: form10.school_name,
          marks_10th_percent: Number(form10.marks_10th_percent),
          subject_marks: { Mathematics: Number(form10.maths), Science: Number(form10.science) },
          favorite_subjects: splitCsv(form10.favorite_subjects),
          skills: splitCsv(form10.skills),
          interests: splitCsv(form10.interests),
          preferred_career_areas: splitCsv(form10.preferred_career_areas),
          future_goals: form10.future_goals,
        }),
      });
      setRes10(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submit12th = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/api/career/12th-assessment", {
        method: "POST",
        body: JSON.stringify({
          marks_12th_percent: Number(form12.marks_12th_percent),
          academic_cutoff: Number(form12.academic_cutoff),
          academic_stream: form12.academic_stream,
          skills: splitCsv(form12.skills),
          interests: splitCsv(form12.interests),
          preferred_career_field: form12.preferred_career_field,
          preferred_college_location: form12.preferred_college_location,
          career_goals: form12.career_goals,
        }),
      });
      setRes12(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/api/career/college-assessment", {
        method: "POST",
        body: JSON.stringify({
          current_degree: formCollege.current_degree,
          academic_background: formCollege.academic_background,
          technical_skills: splitCsv(formCollege.technical_skills),
          soft_skills: splitCsv(formCollege.soft_skills),
          interests: splitCsv(formCollege.interests),
          previous_projects: splitCsv(formCollege.previous_projects),
          career_goals: formCollege.career_goals,
        }),
      });
      setResCollege(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/api/career/project-evaluate", {
        method: "POST",
        body: JSON.stringify({
          title: projForm.title,
          domain: projForm.domain,
          description: projForm.description,
          technologies: splitCsv(projForm.technologies),
          repo_or_doc_link: projForm.repo_or_doc_link || null,
          documentation_summary: projForm.documentation_summary,
        }),
      });
      setProjResult(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
          <Compass className="h-6 w-6" />
          <h1 className="text-2xl font-extrabold">Career & Education Guidance</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Choose your education stage for structured decision-tree recommendations, course eligibility, skill analysis, and project evaluation.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: "10th", label: "10th Standard (11th Group Selector)" },
            { id: "12th", label: "12th Standard (College Course Finder)" },
            { id: "college", label: "College Student (Skill & Domain Analysis)" },
            { id: "project", label: "Project Ideas & Rubric Review" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStage(tab.id as any)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                stage === tab.id
                  ? "bg-blue-700 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {stage === "10th" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submit10th} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-blue-900 dark:text-blue-300">10th Standard Group Assessment</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                Student Name
                <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.student_name} onChange={(e) => setForm10({ ...form10, student_name: e.target.value })} placeholder="e.g. Karthik" />
              </label>
              <label className="text-xs font-semibold">
                School Name
                <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.school_name} onChange={(e) => setForm10({ ...form10, school_name: e.target.value })} placeholder="e.g. Govt HSS Trichy" />
              </label>
              <label className="text-xs font-semibold">
                10th Overall %
                <input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.marks_10th_percent} onChange={(e) => setForm10({ ...form10, marks_10th_percent: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold">
                Mathematics Marks %
                <input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.maths} onChange={(e) => setForm10({ ...form10, maths: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold">
                Science Marks %
                <input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.science} onChange={(e) => setForm10({ ...form10, science: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold">
                Favorite Subjects
                <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.favorite_subjects} onChange={(e) => setForm10({ ...form10, favorite_subjects: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Skills & Interests (comma-separated)
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.interests} onChange={(e) => setForm10({ ...form10, interests: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Future Goals
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form10.future_goals} onChange={(e) => setForm10({ ...form10, future_goals: e.target.value })} />
            </label>
            <button type="submit" className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700">
              Recommend 11th Groups
            </button>
          </form>

          <div className="space-y-3">
            {res10 ? (
              <>
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">{res10.disclaimer}</p>
                {res10.recommendations.map((g: any) => (
                  <div key={g.group_name} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-extrabold text-blue-900 dark:text-blue-300">{g.group_name}</h3>
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">Score {g.score}%</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{g.description}</p>
                    <p className="mt-2 text-xs"><strong>Future Courses:</strong> {g.future_college_courses.join(", ")}</p>
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400"><strong>Why recommended:</strong> {g.reasons.join(" ")}</p>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                Submit the 10th Standard assessment form to compare Bio-Maths, CS-Maths, Pure Science, CA-Economics, and CA-Business Maths.
              </div>
            )}
          </div>
        </div>
      )}

      {stage === "12th" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submit12th} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-blue-900 dark:text-blue-300">12th Standard Course Recommender</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                12th Percentage
                <input type="number" min={0} max={100} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form12.marks_12th_percent} onChange={(e) => setForm12({ ...form12, marks_12th_percent: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold">
                Academic Cutoff (out of 200)
                <input type="number" min={0} max={200} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form12.academic_cutoff} onChange={(e) => setForm12({ ...form12, academic_cutoff: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold">
                12th Stream
                <select className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form12.academic_stream} onChange={(e) => setForm12({ ...form12, academic_stream: e.target.value })}>
                  <option value="CS-Maths">CS-Maths (PCM + CS)</option>
                  <option value="Bio-Maths">Bio-Maths (PCMB)</option>
                  <option value="Pure Science">Pure Science (PCB)</option>
                  <option value="Commerce">Commerce / CA</option>
                  <option value="Arts">Arts / Humanities</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                Preferred Field
                <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form12.preferred_career_field} onChange={(e) => setForm12({ ...form12, preferred_career_field: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Skills & Interests
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={form12.interests} onChange={(e) => setForm12({ ...form12, interests: e.target.value })} />
            </label>
            <button type="submit" className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700">
              Find Eligible College Courses
            </button>
          </form>

          <div className="space-y-3">
            {res12 ? (
              <>
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">{res12.disclaimer}</p>
                {res12.recommendations.map((c: any) => (
                  <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-blue-900 dark:text-blue-300">{c.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${c.eligible ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-800"}`}>
                        {c.eligible ? `Match ${c.score}%` : "Stream Mismatch"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{c.description}</p>
                    <p className="mt-2 text-xs"><strong>Careers:</strong> {c.career_opportunities.join(", ")}</p>
                    <p className="mt-1 text-xs text-slate-500">{c.reasons.join(" ")}</p>
                    <a href={c.official_admission_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
                      Official Admission Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                Enter your 12th stream and cutoff to inspect Engineering, IT, Agriculture, Commerce, and Healthcare course pathways.
              </div>
            )}
          </div>
        </div>
      )}

      {stage === "college" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitCollege} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-blue-900 dark:text-blue-300">College Skill & Domain Analyzer</h2>
            <label className="block text-xs font-semibold">
              Current Degree
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={formCollege.current_degree} onChange={(e) => setFormCollege({ ...formCollege, current_degree: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Technical Skills (comma-separated)
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={formCollege.technical_skills} onChange={(e) => setFormCollege({ ...formCollege, technical_skills: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Interests / Target Domains
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={formCollege.interests} onChange={(e) => setFormCollege({ ...formCollege, interests: e.target.value })} />
            </label>
            <button type="submit" className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700">
              Analyze Skills & Recommend Domains
            </button>
          </form>

          <div className="space-y-3">
            {resCollege ? (
              resCollege.recommended_domains.map((d: any) => (
                <div key={d.domain} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-blue-900 dark:text-blue-300">{d.domain}</h3>
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">{d.score}% fit</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{d.reason}</p>
                  <p className="mt-2 text-xs"><strong>Roadmap:</strong> {d.roadmap.join(" → ")}</p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                Submit your degree and skills to get personalized domain rankings across AI, ML, Software, Cloud, Cybersecurity, UI/UX, and AgriTech.
              </div>
            )}
          </div>
        </div>
      )}

      {stage === "project" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitProject} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
              <Award className="h-5 w-5" />
              <h2 className="text-lg font-bold">Submit Project for 8-Point Rubric Evaluation</h2>
            </div>
            <label className="block text-xs font-semibold">
              Project Title
              <input required className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} placeholder="e.g. Multilingual TN Scholarship Navigator" />
            </label>
            <label className="block text-xs font-semibold">
              Domain
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={projForm.domain} onChange={(e) => setProjForm({ ...projForm, domain: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Problem Statement & Implementation Description (min 20 chars)
              <textarea required rows={4} className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              Technologies Used
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={projForm.technologies} onChange={(e) => setProjForm({ ...projForm, technologies: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold">
              GitHub / Demo Link (optional)
              <input className="mt-1 w-full rounded-lg border px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" value={projForm.repo_or_doc_link} onChange={(e) => setProjForm({ ...projForm, repo_or_doc_link: e.target.value })} />
            </label>
            <button type="submit" className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300">
              Evaluate Project Rubric
            </button>
          </form>

          <div className="space-y-4">
            {projResult && (
              <div className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-blue-900 dark:text-blue-300">{projResult.title}</h3>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-900">
                    Overall {projResult.overall_score} / {projResult.max_score}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(projResult.rubric_scores).map(([k, v]: any) => (
                    <div key={k} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-slate-800">
                      <span>{k}</span>
                      <strong>{v}/10</strong>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Improvement Suggestions:</strong>
                  {projResult.feedback.map((f: string, idx: number) => (
                    <p key={idx}>• {f}</p>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-bold">Curated Student Project Ideas</h3>
              </div>
              <div className="mt-3 space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {ideas.slice(0, 6).map((idea, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/70">
                    <span className="text-[11px] font-bold text-blue-700 dark:text-cyan-400">{idea.domain} • {idea.difficulty}</span>
                    <h4 className="font-bold text-slate-900 dark:text-white">{idea.title}</h4>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{idea.problem_statement}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Tech: {idea.technologies.join(", ")}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
