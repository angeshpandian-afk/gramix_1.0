from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth import (
    create_token_pair,
    decode_token,
    generate_reset_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.engines.eligibility import (
    calculate_age,
    check_profile_readiness,
    get_age_dashboard_route,
)
from app.models import AuditLog, EducationRecord, User, UserPreference, UserProfile
from app.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    SUPPORTED_LANGUAGES,
    TokenResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def serialize_user(user: User, db: Session) -> dict:
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first()
    age = calculate_age(profile.date_of_birth) if profile else None
    readiness = check_profile_readiness(profile)
    return {
        "id": user.id,
        "full_name": user.full_name,
        "username": user.username,
        "email": user.email,
        "mobile_number": user.mobile_number,
        "role": user.role,
        "preferred_language": user.preferred_language,
        "age": age,
        "system_ready": readiness["system_ready"],
        "missing_mandatory": readiness["missing_mandatory"],
        "dashboard_route": get_age_dashboard_route(age),
        "district": profile.district if profile else None,
        "state": profile.state if profile else "Tamil Nadu",
        "education_level": edu.education_level if edu else None,
        "preferences": {
            "theme": prefs.theme if prefs else "light",
            "text_size": prefs.text_size if prefs else "medium",
            "cursor_highlight": prefs.cursor_highlight if prefs else False,
            "cursor_highlight_color": prefs.cursor_highlight_color if prefs else "#facc15",
            "preferred_language": prefs.preferred_language if prefs else user.preferred_language,
            "notifications_enabled": prefs.notifications_enabled if prefs else True,
        },
    }


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if req.password != req.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    lang = req.preferred_language if req.preferred_language in SUPPORTED_LANGUAGES else "en"

    existing = (
        db.query(User)
        .filter(or_(User.email == req.email.lower(), User.username == req.username.lower()))
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="Email or username is already registered.")

    user = User(
        full_name=req.full_name.strip(),
        username=req.username.strip().lower(),
        email=req.email.strip().lower(),
        mobile_number=req.mobile_number,
        password_hash=hash_password(req.password),
        role="citizen",
        preferred_language=lang,
        is_verified=True,
    )
    db.add(user)
    db.flush()

    db.add(UserProfile(user_id=user.id, state="Tamil Nadu"))
    db.add(UserPreference(user_id=user.id, preferred_language=lang))
    db.add(EducationRecord(user_id=user.id))
    db.add(
        AuditLog(
            actor_email=user.email,
            action="USER_REGISTERED",
            target_type="user",
            target_id=str(user.id),
        )
    )
    db.commit()
    db.refresh(user)

    access, refresh = create_token_pair(user)
    return TokenResponse(access_token=access, refresh_token=refresh, user=serialize_user(user, db))


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    ident = req.identifier.strip().lower()
    user = db.query(User).filter(or_(User.email == ident, User.username == ident)).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username/email or password.")

    if req.preferred_language and req.preferred_language in SUPPORTED_LANGUAGES:
        user.preferred_language = req.preferred_language
        prefs = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
        if prefs:
            prefs.preferred_language = req.preferred_language
        db.commit()

    access, refresh = create_token_pair(user)
    return TokenResponse(access_token=access, refresh_token=refresh, user=serialize_user(user, db))


@router.post("/refresh")
def refresh_token(refresh_token: str, db: Session = Depends(get_db)):
    payload = decode_token(refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token.")
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found.")
    access, new_refresh = create_token_pair(user)
    return {"access_token": access, "refresh_token": new_refresh, "token_type": "bearer"}


@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user:
        return {"message": "If the email exists, password reset instructions have been prepared."}
    token = generate_reset_token()
    user.reset_token = token
    db.commit()
    return {
        "message": "Password reset token generated (development preview).",
        "reset_token_preview": token,
    }


@router.post("/reset-password")
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == req.token).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")
    user.password_hash = hash_password(req.new_password)
    user.reset_token = None
    db.commit()
    return {"message": "Password updated successfully."}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user(user, db)


@router.post("/logout")
def logout():
    return {"message": "Logged out successfully."}
