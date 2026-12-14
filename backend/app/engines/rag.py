import math
import re
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.config import get_settings
from app.engines.eligibility import calculate_age
from app.models import EducationRecord, FAQ, Job, Scheme, User, UserProfile

settings = get_settings()

LANGUAGE_LABELS = {
    "en": "English",
    "ta": "Tamil (தமிழ்)",
    "te": "Telugu (తెలుగు)",
    "kn": "Kannada (ಕನ್ನಡ)",
    "hi": "Hindi (हिन्दी)",
    "ml": "Malayalam (മലയാളം)",
}

LANGUAGE_GREETINGS = {
    "en": "Here is verified guidance based on GRAMMIX records:",
    "ta": "GRAMMIX சரிபார்க்கப்பட்ட தகவல்களின் அடிப்படையில் வழிகாட்டுதல்:",
    "te": "GRAMMIX ధృవీకరించిన సమాచారం ఆధారంగా మార్గదర్శకం:",
    "kn": "GRAMMIX ಪರಿಶೀಲಿಸಿದ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ ಮಾರ್ಗದರ್ಶನ:",
    "hi": "GRAMMIX के सत्यापित डेटा के आधार पर मार्गदर्शन:",
    "ml": "GRAMMIX പരിശോധിച്ച വിവരങ്ങളുടെ അടിസ്ഥാനത്തിൽ മാർഗ്ഗനിർദ്ദേശം:",
}

LANGUAGE_UNCERTAINTY = {
    "en": "Note: Eligibility and deadlines depend on official government/employer portal verification. GRAMMIX does not guarantee approval or selection.",
    "ta": "குறிப்பு: தகுதி மற்றும் கடைசி தேதி அதிகாரப்பூர்வ அரசு/நிறுவன இணையதள சரிபார்ப்பிற்கு உட்பட்டது. GRAMMIX ஒப்புதலுக்கு உத்தரவாதம் அளிக்காது.",
    "te": "గమనిక: అర్హత మరియు చివరి తేదీలు అధికారిక పోర్టల్ ధృవీకరణపై ఆధారపడి ఉంటాయి. GRAMMIX ఆమోదానికి హామీ ఇవ్వదు.",
    "kn": "ಸೂಚನೆ: ಅರ್ಹತೆ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕಗಳು ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಪರಿಶೀಲನೆಗೆ ಒಳಪಟ್ಟಿರುತ್ತವೆ.",
    "hi": "नोट: पात्रता और अंतिम तिथियाँ आधिकारिक पोर्टल सत्यापन के अधीन हैं। GRAMMIX स्वीकृति की गारंटी नहीं देता है।",
    "ml": "കുറിപ്പ്: യോഗ്യതയും അവസാന തീയതികളും ഔദ്യോഗിക പോർട്ടൽ പരിശോധനയ്ക്ക് വിധേയമാണ്.",
}


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-zA-Z0-9\u0B80-\u0BFF]+", text.lower())


def _bm25_like_score(query_tokens: List[str], doc_text: str) -> float:
    doc_tokens = _tokenize(doc_text)
    if not doc_tokens or not query_tokens:
        return 0.0
    freq: Dict[str, int] = {}
    for tok in doc_tokens:
        freq[tok] = freq.get(tok, 0) + 1
    score = 0.0
    k1 = 1.5
    for q in set(query_tokens):
        f = freq.get(q, 0)
        if f > 0:
            score += (f * (k1 + 1)) / (f + k1 * (0.5 + 0.5 * (len(doc_tokens) / 80.0)))
    return score


def retrieve_grounding_context(
    db: Session, query: str, limit: int = 5
) -> Dict[str, Any]:
    """Hybrid keyword + BM25-style retrieval across Schemes, FAQs, and Jobs."""
    q_tokens = _tokenize(query)
    # Expand common Tamil/domain keywords to improve cross-lingual recall
    synonyms = {
        "scholarship": ["scholarship", "ssp", "nsp", "post", "matric", "pudhumai", "tamil", "pudhalvan", "கல்வி", "உதவித்தொகை"],
        "agriculture": ["farmer", "agriculture", "crop", "irrigation", "pm-kisan", "uzhavar", "விவசாயம்", "விவசாயி", "பயிர்"],
        "job": ["job", "career", "hiring", "developer", "chennai", "coimbatore", "madurai", "வேலை"],
        "10th": ["10th", "11th", "group", "bio-maths", "cs-maths", "pure", "commerce"],
        "12th": ["12th", "cutoff", "engineering", "tnea", "college", "degree", "course"],
    }
    expanded_tokens = list(q_tokens)
    for tok in q_tokens:
        for group in synonyms.values():
            if tok in group:
                expanded_tokens.extend(group)

    candidates: List[Dict[str, Any]] = []

    for s in db.query(Scheme).all():
        blob = f"{s.name} {s.category} {s.scheme_scope} {s.description} {s.source_department} {' '.join(s.interest_tags or [])}"
        score = _bm25_like_score(expanded_tokens, blob)
        if s.verification_status == "Verified":
            score += 0.2
        if score > 0.15:
            candidates.append(
                {
                    "type": "scheme",
                    "score": score,
                    "title": s.name,
                    "summary": f"{s.benefit_amount} — {s.description[:180]}",
                    "url": s.official_application_url or s.official_source_url,
                    "department": s.source_department,
                    "verification_status": s.verification_status,
                }
            )

    for f in db.query(FAQ).all():
        blob = f"{f.category} {f.question} {f.answer}"
        score = _bm25_like_score(expanded_tokens, blob)
        if score > 0.15:
            candidates.append(
                {
                    "type": "faq",
                    "score": score,
                    "title": f.question,
                    "summary": f.answer[:220],
                    "url": f.official_source_url or "https://www.tnesevai.tn.gov.in/",
                    "department": f"FAQ ({f.category})",
                    "verification_status": f.verification_status,
                }
            )

    for j in db.query(Job).all():
        blob = f"{j.title} {j.company} {j.city} {' '.join(j.skills or [])} {j.qualification}"
        score = _bm25_like_score(expanded_tokens, blob)
        if score > 0.15:
            candidates.append(
                {
                    "type": "job",
                    "score": score,
                    "title": f"{j.title} at {j.company} ({j.city})",
                    "summary": f"{j.job_type} ({j.work_mode}) • Skills: {', '.join(j.skills or [])} • {j.salary_range}",
                    "url": j.official_application_url,
                    "department": f"{j.source_name} ({j.verification_status})",
                    "verification_status": j.verification_status,
                }
            )

    candidates.sort(key=lambda x: x["score"], reverse=True)
    top = candidates[:limit]

    # Always provide official TN portals if nothing specific matched
    if not top:
        top = [
            {
                "type": "portal",
                "score": 0.5,
                "title": "Tamil Nadu State Scholarship Portal (TNSSP)",
                "summary": "Official portal for Tamil Nadu state scholarships and welfare schemes.",
                "url": "https://ssp.tn.gov.in/",
                "department": "Government of Tamil Nadu",
                "verification_status": "Verified",
            },
            {
                "type": "portal",
                "score": 0.4,
                "title": "National Scholarship Portal (NSP)",
                "summary": "Central Government scholarship portal accessible to Tamil Nadu students.",
                "url": "https://scholarships.gov.in/",
                "department": "Government of India",
                "verification_status": "Verified",
            },
        ]
    return {"items": top}


def build_safe_profile_summary(
    user: Optional[User], profile: Optional[UserProfile], education: Optional[EducationRecord]
) -> str:
    """Minimize and mask sensitive fields before passing context to LLM or advisor."""
    if not user:
        return "Guest citizen in Tamil Nadu (no personal profile linked)."
    parts = [f"State: {profile.state if profile else 'Tamil Nadu'}"]
    if profile and profile.district:
        parts.append(f"District: {profile.district}")
    age = calculate_age(profile.date_of_birth) if profile else None
    if age is not None:
        parts.append(f"Age group: {age} years")
    if education and education.education_level:
        parts.append(f"Education stage: {education.education_level}")
    if profile and profile.skills:
        parts.append(f"Skills: {', '.join(profile.skills[:8])}")
    if profile and profile.interests:
        parts.append(f"Interests: {', '.join(profile.interests[:6])}")
    if profile and profile.is_farmer:
        parts.append("Farmer household: Yes")
    if profile and profile.consent_eligibility_matching and profile.family_income_annual is not None:
        bracket = "Below ₹2.5L" if profile.family_income_annual <= 250000 else "₹2.5L–₹8L" if profile.family_income_annual <= 800000 else "Above ₹8L"
        parts.append(f"Masked income bracket: {bracket}")
    return " | ".join(parts)


def generate_advisor_response(
    db: Session,
    message: str,
    language: str,
    user: Optional[User],
    profile: Optional[UserProfile],
    education: Optional[EducationRecord],
    include_profile_context: bool = True,
) -> Dict[str, Any]:
    lang = language if language in LANGUAGE_LABELS else "en"
    retrieved = retrieve_grounding_context(db, message)
    items = retrieved["items"]
    profile_summary = (
        build_safe_profile_summary(user, profile, education)
        if include_profile_context
        else "Profile sharing disabled by user."
    )

    sources = [
        {
            "title": item["title"],
            "url": item["url"],
            "department": item["department"],
            "verification_status": item["verification_status"],
        }
        for item in items
    ]

    # Try OpenAI Responses API if key is configured
    if settings.openai_api_key.strip():
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.openai_api_key.strip())
            context_lines = "\n".join(
                f"- [{i['type'].upper()}] {i['title']} ({i['verification_status']}): {i['summary']} | Official Link: {i['url']}"
                for i in items
            )
            system_prompt = (
                "You are GRAMMIX Personal AI Advisor for citizens, students, job seekers, and farmers of Tamil Nadu, India. "
                f"Respond clearly in {LANGUAGE_LABELS[lang]}. "
                "ONLY state scheme details, deadlines, or job facts supported by the retrieved context below. "
                "Distinguish verified facts from potential eligibility, include the official URLs, and never guarantee approval, admission, or employment."
            )
            user_prompt = (
                f"Permitted Profile Context (masked): {profile_summary}\n\n"
                f"Retrieved GRAMMIX Knowledge:\n{context_lines}\n\n"
                f"User Question: {message}"
            )
            resp = client.responses.create(
                model=settings.openai_model,
                instructions=system_prompt,
                input=user_prompt,
            )
            answer_text = getattr(resp, "output_text", "") or ""
            if answer_text.strip():
                return {
                    "answer": answer_text.strip(),
                    "sources": sources,
                    "provider": f"openai:{settings.openai_model}",
                }
        except Exception:
            # Fall back safely to grounded local synthesis without leaking API errors
            pass

    # Deterministic Grounded Local RAG Response (zero hallucination)
    intro = LANGUAGE_GREETINGS.get(lang, LANGUAGE_GREETINGS["en"])
    uncertainty = LANGUAGE_UNCERTAINTY.get(lang, LANGUAGE_UNCERTAINTY["en"])

    bullet_lines = []
    for idx, item in enumerate(items, 1):
        bullet_lines.append(
            f"{idx}. **{item['title']}** ({item['verification_status']})\n"
            f"   - {item['summary']}\n"
            f"   - Official Reference: {item['url']}"
        )

    answer = (
        f"{intro}\n\n"
        f"**Context used:** {profile_summary}\n\n"
        + "\n".join(bullet_lines)
        + f"\n\n{uncertainty}"
    )
    return {
        "answer": answer,
        "sources": sources,
        "provider": "local-grounded-rag",
    }
