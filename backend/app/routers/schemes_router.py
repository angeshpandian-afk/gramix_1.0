from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_optional_user
from app.database import get_db
from app.engines.eligibility import check_profile_readiness, evaluate_scheme_eligibility
from app.ingestion.auto_updater import get_sync_status, run_scholarship_auto_sync
from app.models import EducationRecord, LivePortalUpdate, Scheme, User, UserDocument, UserProfile

router = APIRouter(prefix="/api/schemes", tags=["Government Schemes & Scholarships"])


@router.get("/sync-status")
def schemes_sync_status():
    return get_sync_status()


@router.get("/live-updates")
def get_live_portal_updates(db: Session = Depends(get_db)):
    rows = db.query(LivePortalUpdate).order_by(LivePortalUpdate.id.desc()).limit(20).all()
    return {
        "total": len(rows),
        "sync_status": get_sync_status(),
        "items": [
            {
                "id": r.id,
                "portal_name": r.portal_name,
                "portal_url": r.portal_url,
                "headline": r.headline,
                "link_url": r.link_url,
                "academic_year": r.academic_year,
                "fetched_at": r.fetched_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.post("/auto-refresh")
def trigger_schemes_auto_refresh(
    probe_portals: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return run_scholarship_auto_sync(db, probe_portals=probe_portals, actor="live-auto-refresh@grammix.in")


@router.get("")
def list_schemes(
    scope: Optional[str] = Query(default=None, description="tamil_nadu_state | central_government"),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    farmer_only: Optional[bool] = Query(default=None),
    include_drafts: bool = Query(default=False),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    query = db.query(Scheme)
    if not include_drafts:
        query = query.filter(Scheme.verification_status.in_(["Verified", "Published"]))
    if scope:
        query = query.filter(Scheme.scheme_scope == scope)
    if category:
        query = query.filter(Scheme.category.ilike(f"%{category}%"))
    if farmer_only is not None:
        query = query.filter(Scheme.farmer_only.is_(farmer_only))

    schemes = query.all()
    if search:
        q = search.strip().lower()
        schemes = [
            s
            for s in schemes
            if q in s.name.lower()
            or q in s.description.lower()
            or q in s.category.lower()
            or q in s.source_department.lower()
        ]

    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first() if user else None
    docs = db.query(UserDocument).filter(UserDocument.user_id == user.id).all() if user else []
    readiness = check_profile_readiness(profile)

    evaluated = []
    for s in schemes:
        eval_res = evaluate_scheme_eligibility(s, profile, edu, docs)
        evaluated.append(
            {
                "id": s.id,
                "name": s.name,
                "description": s.description,
                "category": s.category,
                "scheme_scope": s.scheme_scope,
                "government_level": s.government_level,
                "target_state": s.target_state,
                "domicile_required": s.domicile_required,
                "eligible_residency": s.eligible_residency,
                "education_levels": s.education_levels,
                "min_marks_percent": s.min_marks_percent,
                "max_income_annual": s.max_income_annual,
                "community_categories": s.community_categories,
                "farmer_only": s.farmer_only,
                "required_documents": s.required_documents,
                "opening_date": s.opening_date,
                "deadline": s.deadline,
                "academic_year": s.academic_year,
                "benefit_amount": s.benefit_amount,
                "application_process": s.application_process,
                "official_source_url": s.official_source_url,
                "official_application_url": s.official_application_url,
                "source_department": s.source_department,
                "last_verified_date": s.last_verified_date,
                "verification_status": s.verification_status,
                **eval_res,
            }
        )

    evaluated.sort(key=lambda item: (item["eligibility_status"] != "Not eligible", item["match_score"]), reverse=True)
    live_rows = db.query(LivePortalUpdate).order_by(LivePortalUpdate.id.desc()).limit(12).all()
    return {
        "total": len(evaluated),
        "tamil_nadu_state_count": sum(1 for i in evaluated if i["scheme_scope"] == "tamil_nadu_state"),
        "central_government_count": sum(1 for i in evaluated if i["scheme_scope"] == "central_government"),
        "system_ready": readiness["system_ready"],
        "missing_mandatory": readiness["missing_mandatory"],
        "sync_status": get_sync_status(),
        "live_updates": [
            {
                "id": r.id,
                "portal_name": r.portal_name,
                "portal_url": r.portal_url,
                "headline": r.headline,
                "link_url": r.link_url,
                "academic_year": r.academic_year,
                "fetched_at": r.fetched_at.isoformat(),
            }
            for r in live_rows
        ],
        "items": evaluated,
    }


@router.get("/{scheme_id}")
def get_scheme_detail(
    scheme_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    s = db.query(Scheme).filter(Scheme.id == scheme_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Scheme not found.")
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first() if user else None
    docs = db.query(UserDocument).filter(UserDocument.user_id == user.id).all() if user else []
    eval_res = evaluate_scheme_eligibility(s, profile, edu, docs)
    return {
        "id": s.id,
        "name": s.name,
        "description": s.description,
        "category": s.category,
        "scheme_scope": s.scheme_scope,
        "government_level": s.government_level,
        "target_state": s.target_state,
        "eligible_residency": s.eligible_residency,
        "required_documents": s.required_documents,
        "deadline": s.deadline,
        "academic_year": s.academic_year,
        "benefit_amount": s.benefit_amount,
        "application_process": s.application_process,
        "official_source_url": s.official_source_url,
        "official_application_url": s.official_application_url,
        "source_department": s.source_department,
        "last_verified_date": s.last_verified_date,
        "verification_status": s.verification_status,
        **eval_res,
    }
