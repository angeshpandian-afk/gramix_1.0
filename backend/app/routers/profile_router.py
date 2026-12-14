from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import get_current_user, get_optional_user
from app.database import get_db
from app.engines.eligibility import (
    SELECTABLE_DOCUMENTS,
    calculate_age,
    check_profile_readiness,
    get_age_dashboard_route,
    get_selected_documents,
    mask_id_value,
    summarize_document_signals,
)
from app.engines.resources import recommend_available_resources
from app.models import EducationRecord, User, UserPreference, UserProfile
from app.schemas import PreferencesUpdateRequest, ProfileUpdateRequest, SUPPORTED_LANGUAGES

router = APIRouter(prefix="/api", tags=["Profile & Available Resources"])


@router.get("/profile")
def get_full_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first()
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()

    age = calculate_age(profile.date_of_birth) if profile else None
    readiness = check_profile_readiness(profile)
    selected_docs = get_selected_documents(profile)
    doc_signals = summarize_document_signals([], profile=profile)
    resources = recommend_available_resources(profile, edu)

    return {
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "username": user.username,
            "email": user.email,
            "mobile_number": user.mobile_number,
            "role": user.role,
            "preferred_language": user.preferred_language,
        },
        "age": age,
        "system_ready": readiness["system_ready"],
        "selectable_documents": SELECTABLE_DOCUMENTS,
        "dashboard_route": get_age_dashboard_route(age),
        "profile": {
            "date_of_birth": profile.date_of_birth.isoformat() if profile and profile.date_of_birth else None,
            "address": profile.address if profile else "",
            "district": profile.district if profile else "",
            "state": profile.state if profile else "Tamil Nadu",
            "pin_code": profile.pin_code if profile else "",
            "skills": profile.skills if profile else [],
            "interests": profile.interests if profile else [],
            "career_goals": profile.career_goals if profile else "",
            "preferred_career_domain": profile.preferred_career_domain if profile else "",
            "preferred_job_location": profile.preferred_job_location if profile else "Chennai",
            "preferred_salary_range": profile.preferred_salary_range if profile else "",
            "family_income_annual": profile.family_income_annual if profile else None,
            "community_category": profile.community_category if profile else "",
            "is_farmer": profile.is_farmer if profile else False,
            "land_acres": profile.land_acres if profile else None,
            "crop_type": profile.crop_type if profile else "",
            "consent_eligibility_matching": profile.consent_eligibility_matching if profile else True,
            "selected_documents": selected_docs,
            "other_document_name": profile.other_document_name if profile else None,
        },
        "education": {
            "education_level": edu.education_level if edu else "",
            "institution_name": edu.institution_name if edu else "",
            "board_or_university": edu.board_or_university if edu else "",
            "marks_10th_percent": edu.marks_10th_percent if edu else None,
            "marks_12th_percent": edu.marks_12th_percent if edu else None,
            "subject_marks": edu.subject_marks if edu else {},
            "academic_cutoff": edu.academic_cutoff if edu else None,
            "current_course": edu.current_course if edu else "",
            "graduation_year": edu.graduation_year if edu else None,
        },
        "preferences": {
            "theme": prefs.theme if prefs else "light",
            "text_size": prefs.text_size if prefs else "medium",
            "cursor_highlight": prefs.cursor_highlight if prefs else False,
            "cursor_highlight_color": prefs.cursor_highlight_color if prefs else "#facc15",
            "preferred_language": prefs.preferred_language if prefs else user.preferred_language,
            "notifications_enabled": prefs.notifications_enabled if prefs else True,
        },
        "document_signals": doc_signals,
        "available_resources": resources,
    }


@router.put("/profile")
def update_profile(
    req: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first()
    if not edu:
        edu = EducationRecord(user_id=user.id)
        db.add(edu)

    if req.date_of_birth is not None:
        if req.date_of_birth > date.today():
            raise HTTPException(status_code=400, detail="Date of birth cannot be in the future.")
        calc_age = calculate_age(req.date_of_birth)
        if calc_age is None or calc_age < 5 or calc_age > 110:
            raise HTTPException(status_code=400, detail="Calculated age must be between 5 and 110 years.")

    if req.full_name is not None:
        user.full_name = req.full_name.strip()
    if req.mobile_number is not None:
        user.mobile_number = req.mobile_number
    if req.preferred_language is not None and req.preferred_language in SUPPORTED_LANGUAGES:
        user.preferred_language = req.preferred_language
        prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
        if prefs:
            prefs.preferred_language = req.preferred_language

    profile_fields = [
        "date_of_birth",
        "address",
        "district",
        "state",
        "pin_code",
        "skills",
        "interests",
        "career_goals",
        "preferred_career_domain",
        "preferred_job_location",
        "preferred_salary_range",
        "family_income_annual",
        "community_category",
        "is_farmer",
        "land_acres",
        "crop_type",
        "consent_eligibility_matching",
    ]
    for field in profile_fields:
        val = getattr(req, field)
        if val is not None:
            setattr(profile, field, val)

    # Tick-mark selection process (no mandatory gate)
    if req.selected_documents is not None:
        cleaned = [d for d in req.selected_documents if d in SELECTABLE_DOCUMENTS]
        profile.selected_documents = cleaned
        low = {d.lower() for d in cleaned}
        profile.has_aadhaar = "aadhaar card" in low
        profile.has_pan = "pan card" in low
        profile.has_voter_id = "voter id" in low
        profile.has_smart_card = "smart card" in low
        profile.has_driving_licence = "driving licence" in low
        profile.has_other_document = "others" in low
        if "farmer document" in low or "farmer card" in low:
            profile.is_farmer = True

    if req.other_document_name is not None:
        profile.other_document_name = req.other_document_name.strip() or None
        if profile.other_document_name and "Others" not in (profile.selected_documents or []):
            profile.selected_documents = list(profile.selected_documents or []) + ["Others"]
            profile.has_other_document = True

    if req.aadhaar_number:
        profile.aadhaar_masked = mask_id_value(req.aadhaar_number, 0, 4)
    if req.pan_number:
        profile.pan_masked = mask_id_value(req.pan_number.upper(), 3, 2)
    if req.voter_id_number:
        profile.voter_id_masked = mask_id_value(req.voter_id_number.upper(), 2, 4)
    if req.smart_card_number:
        profile.smart_card_masked = mask_id_value(req.smart_card_number, 3, 4)
    if req.driving_licence_number:
        profile.driving_licence_masked = mask_id_value(req.driving_licence_number.upper(), 4, 4)
    if req.other_document_number:
        profile.other_document_masked = mask_id_value(req.other_document_number, 2, 4)

    edu_fields = [
        "education_level",
        "institution_name",
        "board_or_university",
        "marks_10th_percent",
        "marks_12th_percent",
        "subject_marks",
        "academic_cutoff",
        "current_course",
        "graduation_year",
    ]
    for field in edu_fields:
        val = getattr(req, field)
        if val is not None:
            setattr(edu, field, val)

    db.commit()
    return get_full_profile(user=user, db=db)


@router.put("/profile/preferences")
def update_preferences(
    req: PreferencesUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not prefs:
        prefs = UserPreference(user_id=user.id)
        db.add(prefs)

    if req.theme in {"light", "dark"}:
        prefs.theme = req.theme
    if req.text_size in {"small", "medium", "large"}:
        prefs.text_size = req.text_size
    if req.cursor_highlight is not None:
        prefs.cursor_highlight = req.cursor_highlight
    if req.cursor_highlight_color is not None:
        prefs.cursor_highlight_color = req.cursor_highlight_color
    if req.preferred_language in SUPPORTED_LANGUAGES:
        prefs.preferred_language = req.preferred_language
        user.preferred_language = req.preferred_language
    if req.notifications_enabled is not None:
        prefs.notifications_enabled = req.notifications_enabled

    db.commit()
    return {
        "theme": prefs.theme,
        "text_size": prefs.text_size,
        "cursor_highlight": prefs.cursor_highlight,
        "cursor_highlight_color": prefs.cursor_highlight_color,
        "preferred_language": prefs.preferred_language,
        "notifications_enabled": prefs.notifications_enabled,
    }


@router.get("/resources/recommended")
def get_recommended_resources(
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first() if user else None
    return recommend_available_resources(profile, edu)
