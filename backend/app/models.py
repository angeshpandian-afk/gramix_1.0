from datetime import date, datetime
from typing import Optional
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    username: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True, nullable=False)
    mobile_number: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="citizen", nullable=False)  # citizen | admin
    preferred_language: Mapped[str] = mapped_column(String(16), default="en", nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    reset_token: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    profile: Mapped[Optional["UserProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    preferences: Mapped[Optional["UserPreference"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    education: Mapped[Optional["EducationRecord"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    documents: Mapped[list["UserDocument"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    date_of_birth: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    district: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    state: Mapped[str] = mapped_column(String(100), default="Tamil Nadu", nullable=False)
    pin_code: Mapped[Optional[str]] = mapped_column(String(12), nullable=True)

    skills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    interests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    career_goals: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    preferred_career_domain: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    preferred_job_location: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    preferred_salary_range: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    family_income_annual: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    community_category: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    is_farmer: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    land_acres: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    crop_type: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    consent_eligibility_matching: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Tick-mark selectable documents (no mandatory lock; system works from selected items)
    selected_documents: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    has_aadhaar: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    aadhaar_masked: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    has_pan: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    pan_masked: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    has_voter_id: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    voter_id_masked: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    has_smart_card: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    smart_card_masked: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    has_driving_licence: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    driving_licence_masked: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    has_other_document: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    other_document_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    other_document_masked: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user: Mapped["User"] = relationship(back_populates="profile")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    theme: Mapped[str] = mapped_column(String(16), default="light", nullable=False)  # light | dark
    text_size: Mapped[str] = mapped_column(String(16), default="medium", nullable=False)  # small | medium | large
    cursor_highlight: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    cursor_highlight_color: Mapped[str] = mapped_column(String(24), default="#facc15", nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en", nullable=False)
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    user: Mapped["User"] = relationship(back_populates="preferences")


class EducationRecord(Base):
    __tablename__ = "education_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    education_level: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    institution_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    board_or_university: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    marks_10th_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    marks_12th_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    subject_marks: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    academic_cutoff: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    current_course: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    graduation_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    user: Mapped["User"] = relationship(back_populates="education")


class UserDocument(Base):
    __tablename__ = "user_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    document_type: Mapped[str] = mapped_column(String(80), nullable=False)
    custom_document_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    verification_note: Mapped[str] = mapped_column(
        String(255),
        default="Uploaded by user — official portal verification still required",
        nullable=False,
    )
    uploaded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="documents")


class Scheme(Base):
    __tablename__ = "schemes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(240), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)  # Scholarship | Welfare | Agriculture | Education
    scheme_scope: Mapped[str] = mapped_column(String(32), nullable=False)  # tamil_nadu_state | central_government
    government_level: Mapped[str] = mapped_column(String(64), nullable=False)
    target_state: Mapped[str] = mapped_column(String(64), default="Tamil Nadu", nullable=False)
    domicile_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    eligible_residency: Mapped[str] = mapped_column(String(120), default="Tamil Nadu Resident", nullable=False)

    min_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    max_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    education_levels: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    min_marks_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    max_income_annual: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    community_categories: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    course_or_institution_req: Mapped[Optional[str]] = mapped_column(String(240), nullable=True)
    farmer_only: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    interest_tags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    required_documents: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    opening_date: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    deadline: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    academic_year: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    benefit_amount: Mapped[str] = mapped_column(String(200), nullable=False)
    application_process: Mapped[str] = mapped_column(Text, nullable=False)
    official_source_url: Mapped[str] = mapped_column(String(320), nullable=False)
    official_application_url: Mapped[str] = mapped_column(String(320), nullable=False)
    source_department: Mapped[str] = mapped_column(String(200), nullable=False)
    last_verified_date: Mapped[str] = mapped_column(String(40), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(32), default="Verified", nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reliability_score: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    stream_group: Mapped[str] = mapped_column(String(80), nullable=False)
    target_stage: Mapped[str] = mapped_column(String(32), nullable=False)  # 10th | 12th | college
    description: Mapped[str] = mapped_column(Text, nullable=False)
    eligibility: Mapped[str] = mapped_column(String(240), nullable=False)
    required_subjects: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    min_cutoff: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    skills_required: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    career_opportunities: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    higher_education_options: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    official_admission_url: Mapped[str] = mapped_column(String(320), nullable=False)


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    company: Mapped[str] = mapped_column(String(160), nullable=False)
    skills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    qualification: Mapped[str] = mapped_column(String(160), nullable=False)
    experience_years: Mapped[str] = mapped_column(String(40), nullable=False)
    salary_range: Mapped[str] = mapped_column(String(80), nullable=False)
    city: Mapped[str] = mapped_column(String(80), nullable=False)
    state: Mapped[str] = mapped_column(String(80), default="Tamil Nadu", nullable=False)
    latitude: Mapped[float] = mapped_column(Float, default=13.0827, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, default=80.2707, nullable=False)
    job_type: Mapped[str] = mapped_column(String(40), nullable=False)  # Full-time | Internship | Apprenticeship
    work_mode: Mapped[str] = mapped_column(String(32), nullable=False)  # Onsite | Hybrid | Remote
    posted_date: Mapped[str] = mapped_column(String(32), nullable=False)
    expiry_date: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    official_application_url: Mapped[str] = mapped_column(String(320), nullable=False)
    source_name: Mapped[str] = mapped_column(String(120), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="Sample Listing", nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id", ondelete="CASCADE"), index=True)
    saved_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class JobApplication(Base):
    __tablename__ = "job_applications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(40), default="Applied", nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    applied_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class ProjectReviewRecord(Base):
    __tablename__ = "project_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    domain: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    repo_or_doc_link: Mapped[Optional[str]] = mapped_column(String(320), nullable=True)
    rubric_scores: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    feedback: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class FAQ(Base):
    __tablename__ = "faqs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    question: Mapped[str] = mapped_column(String(300), nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    official_source_url: Mapped[Optional[str]] = mapped_column(String(320), nullable=True)
    verification_status: Mapped[str] = mapped_column(String(32), default="Verified", nullable=False)


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    title: Mapped[str] = mapped_column(String(160), default="GRAMMIX Advisor Chat", nullable=False)
    language: Mapped[str] = mapped_column(String(16), default="en", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    messages: Mapped[list["AIMessage"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", order_by="AIMessage.id"
    )


class AIMessage(Base):
    __tablename__ = "ai_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("ai_conversations.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(16), nullable=False)  # user | assistant
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sources: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    provider: Mapped[str] = mapped_column(String(40), default="local-rag", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    conversation: Mapped["AIConversation"] = relationship(back_populates="messages")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor_email: Mapped[str] = mapped_column(String(200), nullable=False)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    target_type: Mapped[str] = mapped_column(String(80), nullable=False)
    target_id: Mapped[str] = mapped_column(String(80), nullable=False)
    details: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class LivePortalUpdate(Base):
    __tablename__ = "live_portal_updates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    portal_name: Mapped[str] = mapped_column(String(160), nullable=False)
    portal_url: Mapped[str] = mapped_column(String(320), nullable=False)
    headline: Mapped[str] = mapped_column(String(360), nullable=False)
    link_url: Mapped[str] = mapped_column(String(400), nullable=False)
    academic_year: Mapped[str] = mapped_column(String(32), default="2026-2027", nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

