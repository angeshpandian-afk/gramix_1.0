import sys
from datetime import date
from pathlib import Path

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.auth import require_admin  # noqa: E402
from app.database import Base  # noqa: E402
from app.engines import external_feeds  # noqa: E402
from app.ingestion.auto_updater import (  # noqa: E402
    CURRENT_ACADEMIC_YEAR,
    extract_live_announcements,
    run_scholarship_auto_sync,
)
from app.main import health_check  # noqa: E402
from app.models import User  # noqa: E402
from app.routers.admin_router import admin_overview, update_scheme_status  # noqa: E402
from app.routers.advisor_router import advisor_chat, list_faqs  # noqa: E402
from app.routers.auth_router import login, register  # noqa: E402
from app.routers.career_router import (  # noqa: E402
    assess_10th,
    assess_12th,
    assess_college,
    evaluate_project,
)
from app.routers.feeds_router import get_frankfurter_fx, get_gdelt_articles  # noqa: E402
from app.routers.jobs_router import (  # noqa: E402
    job_prep_assistant,
    search_jobs,
    toggle_save_job,
    track_job_application,
)
from app.routers.profile_router import get_recommended_resources, update_profile  # noqa: E402
from app.routers.schemes_router import list_schemes  # noqa: E402
from app.schemas import (  # noqa: E402
    AdvisorChatRequest,
    Assessment10thRequest,
    Assessment12thRequest,
    CollegeAssessmentRequest,
    JobApplicationRequest,
    LoginRequest,
    ProfileUpdateRequest,
    ProjectEvaluationRequest,
    RegisterRequest,
    SchemeStatusUpdateRequest,
)
from app.seed import seed_database  # noqa: E402


@pytest.fixture(scope="module")
def db():
    test_db = Path(__file__).parent / "test_grammix_unit.db"
    if test_db.exists():
        test_db.unlink()
    engine = create_engine(f"sqlite:///{test_db}", connect_args={"check_same_thread": False}, future=True)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
    Base.metadata.create_all(bind=engine)
    session = TestingSession()
    seed_database(session)
    try:
        yield session
    finally:
        session.close()
        engine.dispose()
        if test_db.exists():
            test_db.unlink()


def test_health():
    res = health_check()
    assert res["status"] == "ok"


def test_tick_mark_documents_no_mandatory_and_resources(db):
    reg = register(
        RegisterRequest(
            full_name="Arjun Kumar",
            username="arjun_tn",
            email="arjun@example.com",
            mobile_number="9876543210",
            password="Password@123",
            confirm_password="Password@123",
            preferred_language="ta",
        ),
        db=db,
    )
    assert reg.access_token
    user = db.query(User).filter(User.username == "arjun_tn").first()
    assert user is not None

    # Saving even a single ticked document without mandatory lock succeeds
    partial = update_profile(
        ProfileUpdateRequest(
            date_of_birth="2005-05-10",
            selected_documents=["Aadhaar Card", "Birth Certificate"],
        ),
        user=user,
        db=db,
    )
    assert partial["system_ready"] is True
    assert partial["profile"]["selected_documents"] == ["Aadhaar Card", "Birth Certificate"]

    # Tick full set of user-selectable documents + Others with certificate description
    prof1 = update_profile(
        ProfileUpdateRequest(
            date_of_birth="2005-05-10",
            district="Coimbatore",
            state="Tamil Nadu",
            education_level="Undergraduate",
            marks_12th_percent=86.0,
            family_income_annual=150000,
            community_category="BC",
            skills=["Python", "SQL"],
            interests=["scholarship", "ai"],
            selected_documents=[
                "Aadhaar Card",
                "Birth Certificate",
                "Community Certificate",
                "Native Certificate",
                "Income Certificate",
                "Driving Licence",
                "Voter ID",
                "Farmer Document",
                "Nalavariyam Card",
                "Farmer Card",
                "Others",
            ],
            other_document_name="First Graduate Certificate",
        ),
        user=user,
        db=db,
    )
    assert prof1["system_ready"] is True
    assert prof1["profile"]["is_farmer"] is True
    assert prof1["profile"]["other_document_name"] == "First Graduate Certificate"
    assert prof1["dashboard_route"]["default_section"] == "learning_path"

    rec = get_recommended_resources(user=user, db=db)
    assert rec["total_resources"] >= 6
    categories = " ".join(r["category"] for r in rec["resources"])
    assert "Category & Income Scholarships" in categories
    assert "Labour & Worker Welfare" in categories
    assert "Licence & Transport Opportunities" in categories
    assert "Other Selected Certificate" in categories

    # Age 26-45 -> job_seeker
    prof2 = update_profile(ProfileUpdateRequest(date_of_birth="1992-05-10"), user=user, db=db)
    assert prof2["dashboard_route"]["default_section"] == "job_seeker"

    # Age > 45 -> government_schemes
    prof3 = update_profile(ProfileUpdateRequest(date_of_birth="1970-05-10"), user=user, db=db)
    assert prof3["dashboard_route"]["default_section"] == "government_schemes"


def test_scholarship_auto_sync_and_live_html_parser(db):
    sample_html = """
    <html><head><title>Tamil Nadu State Scholarship Portal</title></head>
    <body>
      <a href="/fresh-2026">Post-Matric Scholarship Fresh Application 2026-2027 Open</a>
      <a href="/pudhumai">Pudhumai Penn Higher Education Scholarship Guidelines</a>
    </body></html>
    """
    parsed = extract_live_announcements(sample_html, "https://ssp.tn.gov.in/")
    assert parsed["page_title"] == "Tamil Nadu State Scholarship Portal"
    assert len(parsed["announcements"]) == 2
    assert parsed["announcements"][0]["link_url"] == "https://ssp.tn.gov.in/fresh-2026"

    sync_res = run_scholarship_auto_sync(db, probe_portals=False)
    assert sync_res["last_verified_date"] == date.today().isoformat()
    assert sync_res["academic_year"] == CURRENT_ACADEMIC_YEAR
    assert sync_res["updated_schemes_count"] >= 10


def test_schemes_scope_and_eligibility(db):
    user = db.query(User).filter(User.username == "demo_student").first()
    res = list_schemes(
        scope=None,
        category=None,
        search=None,
        farmer_only=None,
        include_drafts=False,
        db=db,
        user=user,
    )
    assert res["tamil_nadu_state_count"] >= 5
    assert res["central_government_count"] >= 3
    assert all("eligibility_status" in item and "reasons" in item for item in res["items"])


def test_career_guidance_workflows(db):
    r10 = assess_10th(
        Assessment10thRequest(
            student_name="Priya",
            school_name="Govt HSS Madurai",
            marks_10th_percent=92,
            subject_marks={"Mathematics": 95, "Science": 90},
            favorite_subjects=["Mathematics", "Computer Science"],
            skills=["Coding", "Logic"],
            interests=["Software", "AI"],
            preferred_career_areas=["Engineering"],
            future_goals="Become an AI software engineer",
        )
    )
    assert r10["recommendations"][0]["group_name"] in {"CS-Maths", "Bio-Maths"}

    r12 = assess_12th(
        Assessment12thRequest(
            marks_12th_percent=89,
            academic_cutoff=180,
            academic_stream="CS-Maths",
            skills=["Python", "Mathematics"],
            interests=["AI", "Engineering"],
            preferred_career_field="Software",
        ),
        db=db,
    )
    assert len(r12["recommendations"]) >= 3

    r_col = assess_college(
        CollegeAssessmentRequest(
            current_degree="B.E. CSE",
            technical_skills=["Python", "SQL", "Machine Learning"],
            interests=["Artificial Intelligence"],
        )
    )
    assert len(r_col["recommended_domains"]) == 5

    r_proj = evaluate_project(
        ProjectEvaluationRequest(
            title="Smart Tamil Crop Advisor",
            domain="Agriculture Technology",
            description="A multilingual platform to help Tamil Nadu farmers solve irrigation planning and subsidy discovery problems.",
            technologies=["Python", "FastAPI", "React", "PostgreSQL"],
            repo_or_doc_link="https://github.com/example/crop-advisor",
            documentation_summary="Includes architecture diagram, API endpoints, and test cases.",
        ),
        db=db,
        user=None,
    )
    assert len(r_proj["rubric_scores"]) == 8


def test_jobs_advisor_faqs_and_admin_rbac(db):
    student_tok = login(LoginRequest(identifier="demo_student", password="Grammix@123"), db=db)
    assert student_tok.access_token
    student = db.query(User).filter(User.username == "demo_student").first()

    jobs_res = search_jobs(q=None, city="Chennai", work_mode=None, job_type=None, skills="Python,React", db=db, user=student)
    assert jobs_res["total"] >= 1
    job_id = jobs_res["items"][0]["id"]
    assert jobs_res["items"][0]["is_sample"] is True

    saved = toggle_save_job(job_id=job_id, user=student, db=db)
    assert saved["saved"] is True
    applied = track_job_application(job_id=job_id, req=JobApplicationRequest(notes="Test"), user=student, db=db)
    assert applied["status"] == "Applied"
    prep = job_prep_assistant(job_id=job_id, db=db, user=student)
    assert len(prep["resume_bullets"]) >= 2

    adv = advisor_chat(
        AdvisorChatRequest(
            message="What Tamil Nadu scholarship schemes are available for college students?",
            language="ta",
        ),
        db=db,
        user=student,
    )
    assert len(adv["sources"]) >= 1
    assert "180000" not in adv["answer"]

    faqs = list_faqs(category=None, search="scholarship", db=db)
    assert faqs["total"] >= 1

    with pytest.raises(HTTPException) as exc:
        require_admin(user=student)
    assert exc.value.status_code == 403

    admin = db.query(User).filter(User.username == "admin").first()
    ov = admin_overview(admin=admin, db=db)
    assert ov["metrics"]["total_schemes"] >= 12
    first_scheme_id = ov["schemes"][0]["id"]
    upd = update_scheme_status(
        scheme_id=first_scheme_id,
        req=SchemeStatusUpdateRequest(verification_status="Published"),
        admin=admin,
        db=db,
    )
    assert upd["verification_status"] == "Published"


def test_external_feeds_frankfurter_and_gdelt(monkeypatch):
    class FakeResp:
        def __init__(self, payload):
            self._payload = payload
            self.status_code = 200

        def raise_for_status(self):
            return None

        def json(self):
            return self._payload

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def get(self, url, params=None):
            if "frankfurter" in url:
                return FakeResp(
                    {"base": "INR", "amount": 100000.0, "date": "2026-12-11", "rates": {"USD": 1180.5, "EUR": 1110.2}}
                )
            return FakeResp(
                {
                    "articles": [
                        {
                            "title": "Tamil Nadu expands higher education scholarships",
                            "url": "https://example.org/news1",
                            "domain": "example.org",
                            "language": "English",
                            "sourcecountry": "India",
                            "seendate": "20261214T000000Z",
                        }
                    ]
                }
            )

    external_feeds._CACHE.clear()
    monkeypatch.setattr(external_feeds.httpx, "Client", FakeClient)

    fx = get_frankfurter_fx(base="INR", symbols="USD,EUR", amount=100000.0)
    assert fx["status"] == "live"
    assert fx["rates"]["USD"] == 1180.5

    news = get_gdelt_articles(query="Tamil Nadu scholarship", max_records=5)
    assert news["status"] == "live"
    assert news["total"] == 1
    assert "Tamil Nadu" in news["articles"][0]["title"]

