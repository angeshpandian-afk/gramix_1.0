from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.ingestion.pipeline import run_authorized_source_check
from app.models import AIMessage, AuditLog, FAQ, Job, ProjectReviewRecord, Scheme, User
from app.schemas import FAQCreateRequest, SchemeCreateRequest, SchemeStatusUpdateRequest

router = APIRouter(prefix="/api/admin", tags=["Admin & Verification"])

VALID_WORKFLOW_STATES = {"Draft", "Extracted", "Reviewed", "Verified", "Published"}


@router.get("/overview")
def admin_overview(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    schemes = db.query(Scheme).all()
    logs = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(20).all()
    return {
        "metrics": {
            "total_users": db.query(User).count(),
            "total_schemes": len(schemes),
            "verified_schemes": sum(1 for s in schemes if s.verification_status in {"Verified", "Published"}),
            "total_jobs": db.query(Job).count(),
            "total_faqs": db.query(FAQ).count(),
            "project_reviews": db.query(ProjectReviewRecord).count(),
            "ai_messages": db.query(AIMessage).count(),
        },
        "schemes": [
            {
                "id": s.id,
                "name": s.name,
                "category": s.category,
                "scheme_scope": s.scheme_scope,
                "verification_status": s.verification_status,
                "last_verified_date": s.last_verified_date,
                "official_source_url": s.official_source_url,
            }
            for s in schemes
        ],
        "ingestion": run_authorized_source_check(),
        "audit_logs": [
            {
                "id": log.id,
                "actor_email": log.actor_email,
                "action": log.action,
                "target_type": log.target_type,
                "target_id": log.target_id,
                "details": log.details,
                "created_at": log.created_at.isoformat(),
            }
            for log in logs
        ],
    }


@router.post("/schemes", status_code=status.HTTP_201_CREATED)
def create_scheme(
    req: SchemeCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if req.verification_status not in VALID_WORKFLOW_STATES:
        raise HTTPException(status_code=400, detail="Invalid verification workflow status.")
    scheme = Scheme(**req.model_dump())
    db.add(scheme)
    db.flush()
    db.add(
        AuditLog(
            actor_email=admin.email,
            action="CREATE_SCHEME",
            target_type="scheme",
            target_id=str(scheme.id),
            details=f"Created scheme '{scheme.name}' with status {scheme.verification_status}",
        )
    )
    db.commit()
    db.refresh(scheme)
    return {"id": scheme.id, "name": scheme.name, "verification_status": scheme.verification_status}


@router.patch("/schemes/{scheme_id}/status")
def update_scheme_status(
    scheme_id: int,
    req: SchemeStatusUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if req.verification_status not in VALID_WORKFLOW_STATES:
        raise HTTPException(status_code=400, detail=f"Status must be one of {sorted(VALID_WORKFLOW_STATES)}")
    scheme = db.query(Scheme).filter(Scheme.id == scheme_id).first()
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found.")
    old = scheme.verification_status
    scheme.verification_status = req.verification_status
    db.add(
        AuditLog(
            actor_email=admin.email,
            action="UPDATE_SCHEME_STATUS",
            target_type="scheme",
            target_id=str(scheme.id),
            details=f"{old} -> {req.verification_status}",
        )
    )
    db.commit()
    return {"id": scheme.id, "verification_status": scheme.verification_status}


@router.post("/faqs", status_code=status.HTTP_201_CREATED)
def create_faq(
    req: FAQCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    faq = FAQ(**req.model_dump())
    db.add(faq)
    db.flush()
    db.add(
        AuditLog(
            actor_email=admin.email,
            action="CREATE_FAQ",
            target_type="faq",
            target_id=str(faq.id),
            details=f"Added FAQ in {faq.category}",
        )
    )
    db.commit()
    return {"id": faq.id, "category": faq.category, "question": faq.question}


@router.post("/ingestion/check")
def trigger_ingestion_check(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    res = run_authorized_source_check()
    db.add(
        AuditLog(
            actor_email=admin.email,
            action="INGESTION_SOURCE_CHECK",
            target_type="pipeline",
            target_id="official_portals",
            details=f"Verified {res['sources_count']} authorized official portal references.",
        )
    )
    db.commit()
    return res
