import math
from typing import Any, Dict, List, Optional

from app.engines.eligibility import CITY_COORDINATES
from app.models import Job, UserProfile


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return round(2 * r * math.asin(math.sqrt(a)), 1)


def score_and_explain_job(
    job: Job,
    profile: Optional[UserProfile],
    preferred_city: Optional[str] = None,
    query_skills: Optional[List[str]] = None,
) -> Dict[str, Any]:
    user_skills = set()
    if profile and profile.skills:
        user_skills.update(s.strip().lower() for s in profile.skills if s.strip())
    if query_skills:
        user_skills.update(s.strip().lower() for s in query_skills if s.strip())

    job_skills = job.skills or []
    matched = [s for s in job_skills if s.lower() in user_skills]
    missing = [s for s in job_skills if s.lower() not in user_skills]

    skill_ratio = len(matched) / max(1, len(job_skills))
    score = 40.0 + skill_ratio * 40.0

    # Geospatial distance to preferred city or profile district
    target_city = (preferred_city or (profile.preferred_job_location if profile else None) or (profile.district if profile else None) or "Chennai").strip().lower()
    distance_km: Optional[float] = None
    if target_city in CITY_COORDINATES:
        lat1, lon1 = CITY_COORDINATES[target_city]
        distance_km = haversine_km(lat1, lon1, job.latitude, job.longitude)
        if job.work_mode.lower() == "remote":
            score += 15.0
        elif distance_km <= 30:
            score += 18.0
        elif distance_km <= 150:
            score += 10.0
        else:
            score += 4.0
    elif job.city.lower() == target_city or job.work_mode.lower() == "remote":
        score += 16.0

    reasons: List[str] = []
    if matched:
        reasons.append(f"Matched {len(matched)}/{len(job_skills)} skills: {', '.join(matched)}.")
    else:
        reasons.append(f"Key skills requested: {', '.join(job_skills[:4])}.")

    if job.work_mode.lower() == "remote":
        reasons.append("Remote-friendly role accessible from any Tamil Nadu district.")
    elif distance_km is not None:
        reasons.append(f"Located in {job.city} (~{distance_km} km from {target_city.title()}).")

    return {
        "id": job.id,
        "title": job.title,
        "company": job.company,
        "skills": job_skills,
        "matched_skills": matched,
        "missing_skills": missing,
        "qualification": job.qualification,
        "experience_years": job.experience_years,
        "salary_range": job.salary_range,
        "city": job.city,
        "state": job.state,
        "job_type": job.job_type,
        "work_mode": job.work_mode,
        "posted_date": job.posted_date,
        "expiry_date": job.expiry_date,
        "official_application_url": job.official_application_url,
        "source_name": job.source_name,
        "verification_status": job.verification_status,
        "is_sample": job.is_sample,
        "distance_km": distance_km,
        "match_score": round(min(98.0, score), 1),
        "explanation": " ".join(reasons),
    }


def build_resume_and_interview_tips(
    job: Job, profile: Optional[UserProfile]
) -> Dict[str, Any]:
    scored = score_and_explain_job(job, profile)
    missing = scored["missing_skills"]
    matched = scored["matched_skills"]

    resume_bullets = [
        f"Highlight hands-on experience with {', '.join(matched or job.skills[:3])} in your top 3 project bullets.",
        f"Tailor your summary to {job.title} ({job.work_mode} • {job.city}) and include measurable outcomes.",
        "Keep resume to 1 page for freshers/early career; verify official application URL before submitting personal details.",
    ]
    interview_questions = [
        f"Walk through a real project where you applied {job.skills[0] if job.skills else 'your core skill'}.",
        f"How would you ramp up quickly on {', '.join(missing[:2]) or 'new tools'} in your first 30 days?",
        "Describe a challenge you solved while working with a team or tight deadline.",
    ]
    learning_plan = [
        f"Bridge missing skills: {', '.join(missing)}" if missing else "All core listed skills matched — focus on mock interviews and portfolio polish.",
        "Prepare a 2-minute self-introduction linking your education/projects in Tamil Nadu to this role.",
    ]

    return {
        "job_id": job.id,
        "job_title": job.title,
        "matched_skills": matched,
        "missing_skills": missing,
        "resume_bullets": resume_bullets,
        "interview_questions": interview_questions,
        "learning_plan": learning_plan,
    }
