from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


SUPPORTED_LANGUAGES = ["ta", "en", "te", "kn", "hi", "ml"]


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=160)
    username: str = Field(..., min_length=3, max_length=120)
    email: EmailStr
    mobile_number: Optional[str] = Field(default=None, max_length=24)
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str = Field(..., min_length=6, max_length=128)
    preferred_language: str = Field(default="en", max_length=16)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=200)
    password: str = Field(..., min_length=1, max_length=128)
    preferred_language: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    preferred_language: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pin_code: Optional[str] = None
    skills: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    career_goals: Optional[str] = None
    preferred_career_domain: Optional[str] = None
    preferred_job_location: Optional[str] = None
    preferred_salary_range: Optional[str] = None
    family_income_annual: Optional[int] = None
    community_category: Optional[str] = None
    is_farmer: Optional[bool] = None
    land_acres: Optional[float] = None
    crop_type: Optional[str] = None
    consent_eligibility_matching: Optional[bool] = None
    # Tick-mark document selections (no mandatory gate)
    selected_documents: Optional[List[str]] = None
    has_aadhaar: Optional[bool] = None
    aadhaar_number: Optional[str] = None
    has_pan: Optional[bool] = None
    pan_number: Optional[str] = None
    has_voter_id: Optional[bool] = None
    voter_id_number: Optional[str] = None
    has_smart_card: Optional[bool] = None
    smart_card_number: Optional[str] = None
    has_driving_licence: Optional[bool] = None
    driving_licence_number: Optional[str] = None
    has_other_document: Optional[bool] = None
    other_document_name: Optional[str] = None
    other_document_number: Optional[str] = None
    # Education fields
    education_level: Optional[str] = None
    institution_name: Optional[str] = None
    board_or_university: Optional[str] = None
    marks_10th_percent: Optional[float] = None
    marks_12th_percent: Optional[float] = None
    subject_marks: Optional[Dict[str, float]] = None
    academic_cutoff: Optional[float] = None
    current_course: Optional[str] = None
    graduation_year: Optional[int] = None


class PreferencesUpdateRequest(BaseModel):
    theme: Optional[str] = None
    text_size: Optional[str] = None
    cursor_highlight: Optional[bool] = None
    cursor_highlight_color: Optional[str] = None
    preferred_language: Optional[str] = None
    notifications_enabled: Optional[bool] = None


class SchemeCreateRequest(BaseModel):
    name: str
    description: str
    category: str
    scheme_scope: str = "tamil_nadu_state"
    government_level: str = "State Government"
    target_state: str = "Tamil Nadu"
    domicile_required: bool = True
    eligible_residency: str = "Tamil Nadu Resident"
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    education_levels: List[str] = Field(default_factory=list)
    min_marks_percent: Optional[float] = None
    max_income_annual: Optional[int] = None
    community_categories: List[str] = Field(default_factory=list)
    course_or_institution_req: Optional[str] = None
    farmer_only: bool = False
    interest_tags: List[str] = Field(default_factory=list)
    required_documents: List[str] = Field(default_factory=list)
    opening_date: Optional[str] = None
    deadline: Optional[str] = None
    academic_year: Optional[str] = None
    benefit_amount: str
    application_process: str
    official_source_url: str
    official_application_url: str
    source_department: str
    last_verified_date: str
    verification_status: str = "Draft"
    is_sample: bool = False


class SchemeStatusUpdateRequest(BaseModel):
    verification_status: str


class Assessment10thRequest(BaseModel):
    student_name: str
    school_name: str = ""
    marks_10th_percent: float = Field(..., ge=0, le=100)
    subject_marks: Dict[str, float] = Field(default_factory=dict)
    favorite_subjects: List[str] = Field(default_factory=list)
    skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    preferred_career_areas: List[str] = Field(default_factory=list)
    future_goals: str = ""


class Assessment12thRequest(BaseModel):
    marks_12th_percent: float = Field(..., ge=0, le=100)
    academic_cutoff: float = Field(..., ge=0, le=200)
    academic_stream: str
    subject_marks: Dict[str, float] = Field(default_factory=dict)
    skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    preferred_career_field: str = ""
    preferred_college_location: str = "Tamil Nadu"
    career_goals: str = ""


class CollegeAssessmentRequest(BaseModel):
    current_degree: str
    academic_background: str = ""
    technical_skills: List[str] = Field(default_factory=list)
    soft_skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    previous_projects: List[str] = Field(default_factory=list)
    career_goals: str = ""


class ProjectEvaluationRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    domain: str = "Software Development"
    description: str = Field(..., min_length=20)
    technologies: List[str] = Field(default_factory=list)
    repo_or_doc_link: Optional[str] = None
    documentation_summary: str = ""


class AdvisorChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[int] = None
    language: str = "en"
    include_profile_context: bool = True


class FAQCreateRequest(BaseModel):
    category: str
    question: str
    answer: str
    official_source_url: Optional[str] = None
    verification_status: str = "Verified"


class JobApplicationRequest(BaseModel):
    notes: Optional[str] = None


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    document_type: str
    custom_document_name: Optional[str] = None
    original_filename: str
    mime_type: str
    file_size_bytes: int
    verification_note: str
    uploaded_at: datetime
