from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user, get_optional_user
from app.database import get_db
from app.engines.jobs import build_resume_and_interview_tips, score_and_explain_job
from app.models import Job, JobApplication, SavedJob, User, UserProfile
from app.schemas import JobApplicationRequest

router = APIRouter(prefix="/api/jobs", tags=["Job Seeker"])


@router.get("")
def search_jobs(
    q: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    work_mode: Optional[str] = Query(default=None),
    job_type: Optional[str] = Query(default=None),
    skills: Optional[str] = Query(default=None, description="Comma-separated skills"),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    jobs = db.query(Job).all()
    if city and city.lower() != "all":
        c_low = city.strip().lower()
        jobs = [j for j in jobs if c_low in j.city.lower() or j.work_mode.lower() == "remote"]
    if work_mode and work_mode.lower() != "all":
        jobs = [j for j in jobs if j.work_mode.lower() == work_mode.strip().lower()]
    if job_type and job_type.lower() != "all":
        jobs = [j for j in jobs if j.job_type.lower() == job_type.strip().lower()]
    if q:
        ql = q.strip().lower()
        jobs = [
            j
            for j in jobs
            if ql in j.title.lower()
            or ql in j.company.lower()
            or ql in j.qualification.lower()
            or any(ql in s.lower() for s in (j.skills or []))
        ]

    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    query_skills = [s.strip() for s in skills.split(",") if s.strip()] if skills else None

    saved_ids = (
        {s.job_id for s in db.query(SavedJob).filter(SavedJob.user_id == user.id).all()}
        if user
        else set()
    )
    applied_map = (
        {a.job_id: a.status for a in db.query(JobApplication).filter(JobApplication.user_id == user.id).all()}
        if user
        else {}
    )

    items = []
    for j in jobs:
        scored = score_and_explain_job(j, profile, preferred_city=city, query_skills=query_skills)
        scored["is_saved"] = j.id in saved_ids
        scored["application_status"] = applied_map.get(j.id)
        items.append(scored)

    items.sort(key=lambda x: x["match_score"], reverse=True)
    return {
        "total": len(items),
        "notice": "Jobs marked 'Sample Listing' demonstrate workflow & skill matching. Verify live openings on official portals.",
        "items": items,
    }


@router.get("/{job_id}/prep")
def job_prep_assistant(
    job_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    return build_resume_and_interview_tips(job, profile)


@router.post("/{job_id}/save")
def toggle_save_job(
    job_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    existing = db.query(SavedJob).filter(SavedJob.user_id == user.id, SavedJob.job_id == job_id).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"saved": False}
    db.add(SavedJob(user_id=user.id, job_id=job_id))
    db.commit()
    return {"saved": True}


@router.post("/{job_id}/apply")
def track_job_application(
    job_id: int,
    req: JobApplicationRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    existing = db.query(JobApplication).filter(JobApplication.user_id == user.id, JobApplication.job_id == job_id).first()
    if existing:
        existing.status = "Applied"
        if req.notes:
            existing.notes = req.notes
    else:
        db.add(JobApplication(user_id=user.id, job_id=job_id, status="Applied", notes=req.notes))
    db.commit()
    return {"status": "Applied", "job_id": job_id}
