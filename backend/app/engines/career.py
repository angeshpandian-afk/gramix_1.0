from typing import Any, Dict, List

from app.models import Course
from app.schemas import (
    Assessment10thRequest,
    Assessment12thRequest,
    CollegeAssessmentRequest,
    ProjectEvaluationRequest,
)


GROUPS_11TH = [
    {
        "group_name": "Bio-Maths",
        "description": "Biology, Physics, Chemistry, and Mathematics — keeps both Medical/Life Sciences and Engineering pathways open.",
        "eligibility_requirements": "Strong foundation in Science and Mathematics (recommended 75%+ in 10th Science & Maths; check school cutoff).",
        "relevant_subjects": ["Biology", "Mathematics", "Physics", "Chemistry"],
        "future_college_courses": ["MBBS / BDS / AYUSH", "B.E. / B.Tech", "B.Sc Agriculture", "Biotechnology"],
        "career_opportunities": ["Doctor", "Biomedical Engineer", "Agricultural Scientist", "Researcher"],
        "skills_required": ["Analytical reasoning", "Lab observation", "Quantitative problem solving"],
        "keywords": ["biology", "medicine", "doctor", "agriculture", "biotech", "maths", "science"],
    },
    {
        "group_name": "CS-Maths",
        "description": "Computer Science, Mathematics, Physics, and Chemistry — ideal for Software, AI, Data Science, and Engineering.",
        "eligibility_requirements": "Good Mathematics and logical problem-solving scores (recommended 70%+ in 10th Maths).",
        "relevant_subjects": ["Computer Science", "Mathematics", "Physics", "Chemistry"],
        "future_college_courses": ["B.E./B.Tech CSE/AI/ECE", "B.Sc Computer Science", "BCA", "B.Sc Data Science"],
        "career_opportunities": ["Software Engineer", "AI/ML Engineer", "Cybersecurity Analyst", "Cloud Architect"],
        "skills_required": ["Logical thinking", "Coding curiosity", "Mathematics"],
        "keywords": ["computer", "coding", "software", "ai", "maths", "engineering", "technology", "it"],
    },
    {
        "group_name": "Pure Science",
        "description": "Physics, Chemistry, Botany, and Zoology — tailored for Medical, Allied Health, Pharmacy, and Agriculture.",
        "eligibility_requirements": "Interest in Biology and Chemistry (recommended 65%+ in 10th Science).",
        "relevant_subjects": ["Physics", "Chemistry", "Botany", "Zoology"],
        "future_college_courses": ["MBBS / Allied Health", "B.Pharm", "B.Sc Nursing", "B.Sc Agriculture / Forestry"],
        "career_opportunities": ["Healthcare Specialist", "Pharmacist", "Agronomist", "Microbiologist"],
        "skills_required": ["Memory & synthesis", "Scientific curiosity", "Lab discipline"],
        "keywords": ["biology", "botany", "zoology", "nursing", "pharma", "medical", "agriculture", "health"],
    },
    {
        "group_name": "CA-Business Maths",
        "description": "Accountancy, Commerce, Economics, and Business Mathematics — strong bridge to Finance, CA, and Analytics.",
        "eligibility_requirements": "Comfort with numbers and interest in business/finance (recommended 60%+ in 10th Maths).",
        "relevant_subjects": ["Accountancy", "Commerce", "Economics", "Business Mathematics"],
        "future_college_courses": ["B.Com (Hons/Accounting)", "BBA", "CA / CMA / CS", "Financial Analytics"],
        "career_opportunities": ["Chartered Accountant", "Financial Analyst", "Investment Banker", "Business Consultant"],
        "skills_required": ["Numerical accuracy", "Business awareness", "Structured thinking"],
        "keywords": ["commerce", "accounts", "finance", "business", "bank", "ca", "economics", "maths"],
    },
    {
        "group_name": "CA-Economics",
        "description": "Commerce, Accountancy, Economics, and Computer Applications — blends business management with digital tools.",
        "eligibility_requirements": "Pass in 10th standard with interest in commerce, entrepreneurship, or civil services.",
        "relevant_subjects": ["Commerce", "Accountancy", "Economics", "Computer Applications"],
        "future_college_courses": ["B.Com CA", "BBA", "B.A. Economics", "Integrated Law (B.Com LL.B)"],
        "career_opportunities": ["Accountant", "Digital Business Manager", "Civil Services Aspirant", "Tax Consultant"],
        "skills_required": ["Communication", "Spreadsheets & IT tools", "Economic reasoning"],
        "keywords": ["commerce", "economics", "management", "law", "upsc", "tnpsc", "computer", "business"],
    },
]


def recommend_10th_groups(req: Assessment10thRequest) -> Dict[str, Any]:
    """Decision-tree + weighted scoring for 11th standard group selection."""
    fav_low = {s.lower() for s in req.favorite_subjects}
    text_blob = " ".join(req.favorite_subjects + req.skills + req.interests + req.preferred_career_areas + [req.future_goals]).lower()

    maths = req.subject_marks.get("Mathematics", req.subject_marks.get("Maths", req.marks_10th_percent))
    science = req.subject_marks.get("Science", req.marks_10th_percent)

    recommendations: List[Dict[str, Any]] = []
    for grp in GROUPS_11TH:
        score = 40.0
        reasons: List[str] = []

        # Decision tree gates + weighted factors
        if grp["group_name"] in {"Bio-Maths", "CS-Maths"}:
            if maths >= 75:
                score += 22
                reasons.append(f"Strong Mathematics score ({maths}%) supports quantitative coursework.")
            elif maths >= 60:
                score += 12
            else:
                score -= 10
                reasons.append("Mathematics score suggests extra support may be needed for Maths-heavy streams.")

        if grp["group_name"] in {"Bio-Maths", "Pure Science"}:
            if science >= 70:
                score += 18
                reasons.append(f"Science score ({science}%) fits lab and life-science pathways.")

        keyword_hits = [kw for kw in grp["keywords"] if kw in text_blob]
        if keyword_hits:
            score += min(25, len(keyword_hits) * 6)
            reasons.append(f"Matches your stated interests/subjects: {', '.join(keyword_hits[:4])}.")

        if grp["group_name"] == "CS-Maths" and any("computer" in s or "math" in s for s in fav_low):
            score += 12
        if grp["group_name"] == "Bio-Maths" and ("biology" in fav_low or "science" in fav_low) and ("maths" in fav_low or "mathematics" in fav_low):
            score += 12

        if not reasons:
            reasons.append("Viable option based on overall 10th performance; verify school seat availability.")

        recommendations.append(
            {
                "group_name": grp["group_name"],
                "score": round(min(98.0, max(25.0, score)), 1),
                "description": grp["description"],
                "eligibility_requirements": grp["eligibility_requirements"],
                "relevant_subjects": grp["relevant_subjects"],
                "future_college_courses": grp["future_college_courses"],
                "career_opportunities": grp["career_opportunities"],
                "skills_required": grp["skills_required"],
                "reasons": reasons,
            }
        )

    recommendations.sort(key=lambda x: x["score"], reverse=True)
    return {
        "student_name": req.student_name,
        "disclaimer": "Recommendations use a rule-based decision tree and weighted scoring. Admission depends on official school/Tamil Nadu Directorate of School Education cutoffs.",
        "recommendations": recommendations,
    }


def recommend_12th_courses(req: Assessment12thRequest, courses: List[Course]) -> Dict[str, Any]:
    """Rule-based eligibility filter + weighted ranking for 12th standard college courses."""
    stream_low = req.academic_stream.lower()
    text_blob = " ".join(req.skills + req.interests + [req.preferred_career_field, req.career_goals]).lower()

    results: List[Dict[str, Any]] = []
    for c in courses:
        if c.target_stage != "12th":
            continue
        reasons: List[str] = []
        eligible = True

        # Stream gate
        req_subjs = " ".join(c.required_subjects).lower()
        if "physics" in req_subjs and "maths" in req_subjs:
            if "bio" not in stream_low and "cs" not in stream_low and "pcm" not in stream_low and "science" not in stream_low:
                eligible = False
        if "biology" in req_subjs and ("commerce" in stream_low or "arts" in stream_low):
            eligible = False

        score = 45.0
        if c.min_cutoff is not None:
            if req.academic_cutoff >= c.min_cutoff:
                score += 25
                reasons.append(f"Cutoff ({req.academic_cutoff}/200) meets reference threshold ({c.min_cutoff}).")
            else:
                score -= 12
                reasons.append(f"Cutoff ({req.academic_cutoff}) is below typical {c.min_cutoff} benchmark; check category/counselling rounds.")

        hits = [s for s in c.skills_required + [c.stream_group, c.title] if any(tok in text_blob for tok in s.lower().split())]
        if hits:
            score += min(25, len(hits) * 8)
            reasons.append(f"Aligns with your interests and skills ({', '.join(hits[:3])}).")

        if not eligible:
            score = min(score, 32.0)
            reasons.append(f"Stream mismatch: requires {', '.join(c.required_subjects)}.")

        results.append(
            {
                "id": c.id,
                "title": c.title,
                "stream_group": c.stream_group,
                "eligible": eligible,
                "score": round(min(98.0, max(15.0, score)), 1),
                "description": c.description,
                "eligibility": c.eligibility,
                "required_subjects": c.required_subjects,
                "min_cutoff": c.min_cutoff,
                "skills_required": c.skills_required,
                "career_opportunities": c.career_opportunities,
                "higher_education_options": c.higher_education_options,
                "official_admission_url": c.official_admission_url,
                "reasons": reasons or ["Recommended based on your 12th academic profile."],
            }
        )

    results.sort(key=lambda x: (x["eligible"], x["score"]), reverse=True)
    return {
        "disclaimer": "Check official TNEA / TNAU / TNGASA admission portals for exact counselling cutoffs and seat eligibility.",
        "recommendations": results,
    }


COLLEGE_DOMAINS = [
    {
        "domain": "Artificial Intelligence",
        "required_skills": ["Python", "Mathematics", "Machine Learning", "Prompt Engineering", "APIs"],
        "project_ideas": [
            {
                "title": "Tamil Voice & Text Welfare Scheme Navigator",
                "problem_statement": "Rural citizens struggle to navigate long English PDF circulars for TN government schemes.",
                "objectives": ["Parse public scheme PDFs", "Index bilingual Q&A", "Return verified official portal links"],
                "technologies": ["Python", "FastAPI", "RAG", "Next.js", "PostgreSQL"],
                "difficulty": "Intermediate",
                "implementation_steps": [
                    "Collect verified public circulars from tn.gov.in.",
                    "Chunk and index text with metadata filters.",
                    "Build accessible Tamil + English chat UI with source links.",
                ],
                "expected_output": "Web app returning scheme answers with source URLs and uncertainty notices.",
                "learning_outcomes": ["RAG pipelines", "Document parsing", "Responsible AI guardrails"],
            }
        ],
        "roadmap": ["Python & Linear Algebra", "NLP & Embeddings", "RAG & Evaluation", "Deploy FastAPI + LLM Service"],
    },
    {
        "domain": "Machine Learning",
        "required_skills": ["Python", "Statistics", "Scikit-learn", "Pandas", "Feature Engineering"],
        "project_ideas": [
            {
                "title": "District-Level Crop Yield & Rainfall Advisory Model",
                "problem_statement": "Smallholder farmers need transparent seasonal risk indicators for Tamil Nadu districts.",
                "objectives": ["Analyze public IMD/Agri datasets", "Train baseline regression models", "Explain feature drivers"],
                "technologies": ["Python", "Pandas", "Scikit-learn", "FastAPI", "Recharts"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Clean historical district crop data", "Train cross-validated models", "Visualize district forecasts"],
                "expected_output": "Interactive dashboard showing yield ranges and confidence intervals.",
                "learning_outcomes": ["Time-series validation", "Model explainability", "Data hygiene"],
            }
        ],
        "roadmap": ["NumPy & Pandas", "Supervised Learning", "Model Validation", "MLOps Basics"],
    },
    {
        "domain": "Data Science",
        "required_skills": ["SQL", "Python", "Data Visualization", "Statistics", "Excel"],
        "project_ideas": [
            {
                "title": "Tamil Nadu Scholarship Utilization & Dropout Analytics",
                "problem_statement": "Identify awareness gaps across districts using open education datasets.",
                "objectives": ["Aggregate open data", "Build district heatmaps", "Generate policy summaries"],
                "technologies": ["SQL", "Python", "Recharts", "PostgreSQL"],
                "difficulty": "Beginner",
                "implementation_steps": ["Normalize district datasets", "Create SQL views", "Build interactive charts"],
                "expected_output": "Clean executive analytics dashboard.",
                "learning_outcomes": ["SQL aggregation", "Storytelling with data"],
            }
        ],
        "roadmap": ["SQL Mastery", "Exploratory Data Analysis", "Statistical Inference", "BI Dashboards"],
    },
    {
        "domain": "Software Development",
        "required_skills": ["TypeScript", "React", "Python", "REST APIs", "SQL", "Git"],
        "project_ideas": [
            {
                "title": "GRAMMIX Community Opportunity Tracker",
                "problem_statement": "Students miss local apprenticeship and scholarship deadlines.",
                "objectives": ["Build authenticated CRUD platform", "Add deadline reminders", "Ensure WCAG accessibility"],
                "technologies": ["Next.js", "TypeScript", "FastAPI", "PostgreSQL"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Design DB schema", "Implement JWT API", "Build responsive Next.js UI"],
                "expected_output": "Full-stack deployed web application.",
                "learning_outcomes": ["Full-stack architecture", "Testing", "API security"],
            }
        ],
        "roadmap": ["Data Structures", "Backend APIs", "Frontend React/Next.js", "Testing & CI/CD"],
    },
    {
        "domain": "Cybersecurity",
        "required_skills": ["Networking", "Linux", "OWASP Top 10", "Python", "Authentication"],
        "project_ideas": [
            {
                "title": "Public Portal Link & Phishing Verifier",
                "problem_statement": "Citizens often get misled by fake scholarship websites.",
                "objectives": ["Verify official .gov.in / .tn.gov.in domains", "Flag suspicious lookalike URLs"],
                "technologies": ["Python", "FastAPI", "TLS Inspection", "React"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Build official domain allowlist", "Implement lookalike distance checks", "Expose verification API"],
                "expected_output": "Browser-friendly URL trust checker.",
                "learning_outcomes": ["AppSec fundamentals", "Domain verification"],
            }
        ],
        "roadmap": ["Networking & Linux", "Web Security (OWASP)", "Secure Coding", "SOC/Pentest Labs"],
    },
    {
        "domain": "Cloud Computing",
        "required_skills": ["Linux", "Docker", "CI/CD", "SQL", "Cloud Storage"],
        "project_ideas": [
            {
                "title": "Containerized Multi-Service Citizen Portal",
                "problem_statement": "Local civic apps fail under sudden scholarship deadline traffic.",
                "objectives": ["Containerize API + frontend", "Add Redis caching & health probes"],
                "technologies": ["Docker", "Nginx", "FastAPI", "Redis", "GitHub Actions"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Write multi-stage Dockerfiles", "Configure Compose & healthchecks", "Add automated CI tests"],
                "expected_output": "Reproducible containerized deployment stack.",
                "learning_outcomes": ["Containers", "Observability", "CI/CD"],
            }
        ],
        "roadmap": ["Linux & Shell", "Docker & Compose", "Cloud Networking", "IaC & Monitoring"],
    },
    {
        "domain": "Networking",
        "required_skills": ["TCP/IP", "DNS", "Routing", "Linux", "Wireshark"],
        "project_ideas": [
            {
                "title": "Rural School Bandwidth & Latency Monitor",
                "problem_statement": "Schools need lightweight monitoring to diagnose digital classroom outages.",
                "objectives": ["Track packet loss and DNS latency", "Log daily uptime summaries"],
                "technologies": ["Python", "SQLite", "FastAPI", "Charts"],
                "difficulty": "Beginner",
                "implementation_steps": ["Schedule ping/DNS probes", "Store metrics", "Render uptime dashboard"],
                "expected_output": "Lightweight network health dashboard.",
                "learning_outcomes": ["Network diagnostics", "Telemetry"],
            }
        ],
        "roadmap": ["OSI & TCP/IP", "Switching & Routing", "Network Security", "Automation"],
    },
    {
        "domain": "Mobile Development",
        "required_skills": ["React Native", "TypeScript", "REST APIs", "Offline Storage", "UI Design"],
        "project_ideas": [
            {
                "title": "Offline-First Tamil Nadu Farm & Weather Companion",
                "problem_statement": "Low-connectivity villages need cached advisories and scheme checklists.",
                "objectives": ["Sync verified bulletins when online", "Serve cached Tamil guides offline"],
                "technologies": ["React Native", "TypeScript", "SQLite", "FastAPI"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Design offline cache layer", "Build multilingual cards", "Add background sync"],
                "expected_output": "Installable PWA/mobile app working offline.",
                "learning_outcomes": ["Offline-first sync", "Mobile UX"],
            }
        ],
        "roadmap": ["TypeScript & React", "Mobile Navigation", "Offline Caching", "App Publishing"],
    },
    {
        "domain": "UI/UX",
        "required_skills": ["Figma", "Accessibility", "Wireframing", "User Research", "CSS"],
        "project_ideas": [
            {
                "title": "Accessible Multilingual e-Sevai Form Redesign",
                "problem_statement": "Complex forms exclude first-time rural smartphone users.",
                "objectives": ["Simplify form steps", "Add WCAG contrast & large-text mode", "Validate with 5 users"],
                "technologies": ["Figma", "Tailwind CSS", "WCAG 2.1", "React"],
                "difficulty": "Beginner",
                "implementation_steps": ["Audit friction points", "Create accessible component tokens", "Prototype & test"],
                "expected_output": "Usability report + responsive component library.",
                "learning_outcomes": ["Human-centered design", "Accessibility audits"],
            }
        ],
        "roadmap": ["Design Principles", "Wireframing & Figma", "WCAG Accessibility", "Design Systems"],
    },
    {
        "domain": "Agriculture Technology",
        "required_skills": ["IoT Basics", "Python", "Data Analysis", "GIS", "Mobile/Web UI"],
        "project_ideas": [
            {
                "title": "Smart Drip Irrigation & Subsidy Eligibility Companion",
                "problem_statement": "Farmers lack unified guidance on micro-irrigation scheduling and TN subsidy schemes.",
                "objectives": ["Combine moisture thresholds with TN Micro-Irrigation scheme checklist", "Deliver alerts in Tamil"],
                "technologies": ["Python", "FastAPI", "React", "Sensor Simulation"],
                "difficulty": "Intermediate",
                "implementation_steps": ["Model crop water rules", "Link official TN Agri subsidy rules", "Build green mobile-friendly dashboard"],
                "expected_output": "Advisory dashboard + verified subsidy checklist.",
                "learning_outcomes": ["AgriTech workflows", "Domain-driven software"],
            }
        ],
        "roadmap": ["Agri Domain Basics", "Sensor/GIS Data", "Backend APIs", "Farmer-Friendly UX"],
    },
]


def recommend_college_domains(req: CollegeAssessmentRequest) -> Dict[str, Any]:
    user_skills = {s.strip().lower() for s in req.technical_skills + req.soft_skills if s.strip()}
    text_blob = " ".join(
        req.technical_skills + req.soft_skills + req.interests + req.previous_projects + [req.current_degree, req.career_goals]
    ).lower()

    ranked: List[Dict[str, Any]] = []
    for dom in COLLEGE_DOMAINS:
        req_sk = dom["required_skills"]
        matched = [s for s in req_sk if s.lower() in user_skills or s.lower() in text_blob]
        missing = [s for s in req_sk if s not in matched]
        skill_ratio = len(matched) / max(1, len(req_sk))
        domain_hit = 0.25 if dom["domain"].lower() in text_blob else 0.0
        score = round(min(98.0, 35.0 + skill_ratio * 50.0 + domain_hit * 50.0), 1)

        ranked.append(
            {
                "domain": dom["domain"],
                "score": score,
                "matched_skills": matched,
                "missing_skills": missing,
                "roadmap": dom["roadmap"],
                "project_ideas": dom["project_ideas"],
                "reason": (
                    f"Matched {len(matched)}/{len(req_sk)} core skills ({', '.join(matched) or 'starter foundation'}); "
                    f"next focus: {', '.join(missing[:3]) or 'capstone project'}."
                ),
            }
        )

    ranked.sort(key=lambda x: x["score"], reverse=True)
    return {
        "current_degree": req.current_degree,
        "recommended_domains": ranked[:5],
        "all_domains": ranked,
    }


def evaluate_project_rubric(req: ProjectEvaluationRequest) -> Dict[str, Any]:
    """8-criterion rubric evaluation for student projects."""
    desc = req.description.strip()
    words = len(desc.split())
    tech_count = len(req.technologies)
    has_link = bool(req.repo_or_doc_link and req.repo_or_doc_link.strip())
    has_docs = len(req.documentation_summary.strip()) >= 25

    def clamp(val: float) -> float:
        return round(min(10.0, max(3.0, val)), 1)

    problem_statement = clamp(6.0 + (2.0 if any(k in desc.lower() for k in ["problem", "solve", "help", "reduce", "improve", "rural", "student", "farmer"]) else 0.5) + min(1.5, words / 40))
    implementation = clamp(5.5 + min(2.5, tech_count * 0.6) + (1.5 if has_link else 0.0))
    technical_skills = clamp(5.5 + min(3.5, tech_count * 0.7))
    creativity = clamp(6.0 + (1.5 if any(k in desc.lower() for k in ["ai", "tamil", "offline", "multilingual", "iot", "automated"]) else 0.5))
    functionality = clamp(5.5 + (2.0 if words >= 30 else 0.5) + (1.5 if has_link else 0.0))
    code_quality = clamp(5.0 + (2.5 if has_link else 0.5) + (1.5 if has_docs else 0.0))
    presentation = clamp(5.5 + (2.0 if has_docs else 0.5) + min(1.5, words / 50))
    learning_outcomes = clamp(6.0 + min(2.5, tech_count * 0.5) + (1.0 if words >= 25 else 0.0))

    rubric = {
        "Problem statement": problem_statement,
        "Implementation": implementation,
        "Technical skills": technical_skills,
        "Creativity": creativity,
        "Functionality": functionality,
        "Code quality": code_quality,
        "Presentation": presentation,
        "Learning outcomes": learning_outcomes,
    }
    overall = round(sum(rubric.values()) / len(rubric), 1)

    feedback: List[str] = []
    if not has_link:
        feedback.append("Add a GitHub repository or live demo link so reviewers can inspect code quality and functionality.")
    if not has_docs:
        feedback.append("Include architecture notes, setup instructions, and sample outputs in the documentation summary.")
    if tech_count < 3:
        feedback.append("Specify the exact backend, frontend, database, or testing tools used.")
    if words < 30:
        feedback.append("Expand the problem statement with target users in Tamil Nadu, measurable goals, and edge cases.")
    if not feedback:
        feedback.append("Strong submission! Add automated unit/integration tests and accessibility verification for a portfolio-ready showcase.")

    return {
        "title": req.title,
        "domain": req.domain,
        "rubric_scores": rubric,
        "overall_score": overall,
        "max_score": 10.0,
        "feedback": feedback,
    }
