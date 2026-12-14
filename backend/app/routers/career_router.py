from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_optional_user
from app.database import get_db
from app.engines.career import (
    COLLEGE_DOMAINS,
    evaluate_project_rubric,
    recommend_10th_groups,
    recommend_12th_courses,
    recommend_college_domains,
)
from app.models import Course, ProjectReviewRecord, User
from app.schemas import (
    Assessment10thRequest,
    Assessment12thRequest,
    CollegeAssessmentRequest,
    ProjectEvaluationRequest,
)

router = APIRouter(prefix="/api/career", tags=["Career Guidance"])


@router.post("/10th-assessment")
def assess_10th(req: Assessment10thRequest):
    return recommend_10th_groups(req)


@router.post("/12th-assessment")
def assess_12th(req: Assessment12thRequest, db: Session = Depends(get_db)):
    courses = db.query(Course).all()
    return recommend_12th_courses(req, courses)


@router.post("/college-assessment")
def assess_college(req: CollegeAssessmentRequest):
    return recommend_college_domains(req)


@router.get("/project-ideas")
def list_project_ideas(domain: Optional[str] = None):
    ideas = []
    for dom in COLLEGE_DOMAINS:
        if domain and domain.lower() not in dom["domain"].lower():
            continue
        for idea in dom["project_ideas"]:
            ideas.append({"domain": dom["domain"], **idea})
    return {"items": ideas}


@router.post("/project-evaluate")
def evaluate_project(
    req: ProjectEvaluationRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    result = evaluate_project_rubric(req)
    record = ProjectReviewRecord(
        user_id=user.id if user else None,
        title=req.title,
        domain=req.domain,
        description=req.description,
        repo_or_doc_link=req.repo_or_doc_link,
        rubric_scores=result["rubric_scores"],
        overall_score=result["overall_score"],
        feedback=result["feedback"],
    )
    db.add(record)
    db.commit()
    return result
