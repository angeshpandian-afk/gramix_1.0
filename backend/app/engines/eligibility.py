from datetime import date
from typing import Any, Dict, List, Optional

from app.config import get_settings
from app.models import EducationRecord, Scheme, UserDocument, UserProfile

settings = get_settings()

SELECTABLE_DOCUMENTS: List[str] = [
    "Aadhaar Card",
    "Birth Certificate",
    "Community Certificate",
    "Native Certificate",
    "Income Certificate",
    "Driving Licence",
    "Voter ID",
    "PAN Card",
    "Smart Card",
    "Farmer Document",
    "Nalavariyam Card",
    "Farmer Card",
    "Others",
]

CITY_COORDINATES: Dict[str, tuple[float, float]] = {
    "chennai": (13.0827, 80.2707),
    "coimbatore": (11.0168, 76.9558),
    "madurai": (9.9252, 78.1198),
    "tiruchirappalli": (10.7905, 78.7047),
    "trichy": (10.7905, 78.7047),
    "salem": (11.6643, 78.1460),
    "tirunelveli": (8.7139, 77.7567),
    "vellore": (12.9165, 79.1325),
    "erode": (11.3410, 77.7172),
    "thanjavur": (10.7870, 79.1378),
    "bengaluru": (12.9716, 77.5946),
    "hyderabad": (17.3850, 78.4867),
}


def mask_id_value(raw: Optional[str], prefix_keep: int = 2, suffix_keep: int = 4) -> Optional[str]:
    if not raw:
        return None
    cleaned = raw.strip().replace(" ", "")
    if not cleaned:
        return None
    if len(cleaned) <= suffix_keep:
        return "*" * len(cleaned)
    if len(cleaned) <= prefix_keep + suffix_keep:
        return "*" * (len(cleaned) - suffix_keep) + cleaned[-suffix_keep:]
    return cleaned[:prefix_keep] + ("*" * (len(cleaned) - prefix_keep - suffix_keep)) + cleaned[-suffix_keep:]


def calculate_age(dob: Optional[date]) -> Optional[int]:
    if not dob:
        return None
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def get_age_dashboard_route(age: Optional[int]) -> Dict[str, str]:
    """Return age-based default landing section without restricting any global module."""
    if age is None:
        return {
            "age_group": "general",
            "default_section": "learning_path",
            "title": "Personalized Overview",
            "subtitle": "Select your Date of Birth and tick your available documents in Profile for tailored recommendations.",
        }
    if age <= 25:
        return {
            "age_group": "25_or_below",
            "default_section": "learning_path",
            "title": f"Age {age}: Learning Path & Scholarship Dashboard",
            "subtitle": "Prioritizing 10th/12th/College guidance, state & central scholarships, and early career skills.",
        }
    if age <= 45:
        return {
            "age_group": "26_to_45",
            "default_section": "job_seeker",
            "title": f"Age {age}: Job Seeker & Career Growth Dashboard",
            "subtitle": "Prioritizing Tamil Nadu employment matching, skill gap analysis, and livelihood schemes.",
        }
    return {
        "age_group": "above_45",
        "default_section": "government_schemes",
        "title": f"Age {age}: Government Schemes & Welfare Dashboard",
        "subtitle": "Prioritizing Tamil Nadu citizen welfare, pension/livelihood support, and agriculture benefits.",
    }


def get_selected_documents(profile: Optional[UserProfile]) -> List[str]:
    """Combine ticked list and legacy boolean flags into a normalized list of document names."""
    if not profile:
        return []
    selected: List[str] = list(profile.selected_documents or [])
    flag_map = [
        ("Aadhaar Card", bool(profile.has_aadhaar)),
        ("PAN Card", bool(profile.has_pan)),
        ("Voter ID", bool(profile.has_voter_id)),
        ("Smart Card", bool(profile.has_smart_card)),
        ("Driving Licence", bool(profile.has_driving_licence)),
        ("Others", bool(profile.has_other_document)),
    ]
    for label, active in flag_map:
        if active and label not in selected:
            selected.append(label)
    return selected


def check_profile_readiness(profile: Optional[UserProfile]) -> Dict[str, Any]:
    """Check profile age and ticked documents (zero mandatory lock)."""
    if not profile:
        return {
            "system_ready": False,
            "age": None,
            "missing_mandatory": [],
            "available_documents": [],
            "optional_documents": [],
        }

    age = calculate_age(profile.date_of_birth)
    selected = get_selected_documents(profile)
    # System works whenever age or any ticked document is available
    system_ready = age is not None or len(selected) > 0
    return {
        "system_ready": system_ready,
        "age": age,
        "missing_mandatory": [] if age is not None else ["Date of Birth (Age)"],
        "available_documents": selected,
        "optional_documents": [],
    }


def summarize_document_signals(
    documents: List[UserDocument], profile: Optional[UserProfile] = None
) -> Dict[str, Any]:
    readiness = check_profile_readiness(profile)
    selected = readiness["available_documents"]
    low_set = {d.lower() for d in selected}
    notes: List[str] = []

    if selected:
        notes.append(f"Selected documents ({len(selected)}): {', '.join(selected)}.")
    else:
        notes.append("Tick any documents you have in Profile to personalize schemes and available resources.")

    has_agri = bool(
        (profile and profile.is_farmer)
        or any(k in low_set for k in {"farmer document", "farmer card"})
    )
    if has_agri:
        notes.append("Farmer Document / Farmer Card selected: prioritizing Tamil Nadu agriculture subsidies and PM-KISAN.")
    if "nalavariyam card" in low_set:
        notes.append("Nalavariyam Card selected: unlocking Tamil Nadu Unorganized Labour Welfare Board resources.")
    if "community certificate" in low_set or "income certificate" in low_set:
        notes.append("Community / Income Certificate selected: matching state and central scholarship criteria.")
    if "driving licence" in low_set:
        notes.append("Driving Licence selected: unlocking transport, logistics jobs, and driver welfare schemes.")
    if profile and profile.other_document_name:
        notes.append(f"Other certificate noted: {profile.other_document_name}.")

    return {
        "uploaded_types": sorted(low_set),
        "has_agri_doc": has_agri,
        "has_student_doc": bool(readiness["age"] is not None and readiness["age"] <= 25),
        "system_ready": readiness["system_ready"],
        "missing_mandatory": readiness["missing_mandatory"],
        "notes": notes,
    }


def evaluate_scheme_eligibility(
    scheme: Scheme,
    profile: Optional[UserProfile],
    education: Optional[EducationRecord],
    documents: List[UserDocument],
    weights: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """Deterministic rule-based eligibility check + configurable weighted scoring using ticked documents & age."""
    w = weights or {
        "education": settings.weight_education,
        "academic": settings.weight_academic,
        "interests": settings.weight_interests,
        "financial": settings.weight_financial,
        "location": settings.weight_location,
        "reliability": settings.weight_reliability,
    }

    reasons: List[str] = []
    verification_needed: List[str] = []
    hard_fail_reasons: List[str] = []

    readiness = check_profile_readiness(profile)
    age = readiness["age"]
    selected_docs = readiness["available_documents"]
    selected_lower = {d.lower() for d in selected_docs}
    consent = profile.consent_eligibility_matching if profile else True

    # 1. Residency / Domicile check (10% weight)
    user_state = (profile.state if profile and profile.state else "Tamil Nadu").strip().lower()
    if scheme.domicile_required and user_state not in {"tamil nadu", "tn"}:
        hard_fail_reasons.append(f"Requires {scheme.target_state} domicile (profile state is {profile.state}).")
        location_score = 0.0
    elif user_state in {"tamil nadu", "tn"}:
        location_score = 1.0
        if "native certificate" in selected_lower:
            reasons.append("Residency aligns with Tamil Nadu scope (Native Certificate selected).")
        else:
            reasons.append("Residency aligns with Tamil Nadu scope.")
    else:
        location_score = 0.5
        verification_needed.append("Confirm state domicile requirement on the official portal.")

    # 2. Age check
    if scheme.min_age is not None or scheme.max_age is not None:
        if age is None:
            verification_needed.append("Add Date of Birth in Profile to verify age criteria.")
        else:
            if scheme.min_age is not None and age < scheme.min_age:
                hard_fail_reasons.append(f"Minimum age is {scheme.min_age} (calculated age {age}).")
            if scheme.max_age is not None and age > scheme.max_age:
                hard_fail_reasons.append(f"Maximum age is {scheme.max_age} (calculated age {age}).")
            if not hard_fail_reasons:
                reasons.append(f"Calculated age ({age}) meets scheme age range.")

    # 3. Education level match (30% weight)
    edu_level = (education.education_level if education and education.education_level else "").strip().lower()
    req_levels = [lvl.lower() for lvl in (scheme.education_levels or [])]
    if not req_levels:
        education_score = 0.85
    elif not edu_level:
        education_score = 0.5
        verification_needed.append("Select your education level in Profile to confirm academic match.")
    elif any(edu_level in lvl or lvl in edu_level for lvl in req_levels):
        education_score = 1.0
        reasons.append(f"Education level ({education.education_level}) matches scheme requirement.")
    else:
        education_score = 0.0
        hard_fail_reasons.append(
            f"Targets {', '.join(scheme.education_levels)}; profile education is {education.education_level}."
        )

    # 4. Academic marks match (20% weight)
    best_marks: Optional[float] = None
    if education:
        candidates = [m for m in [education.marks_12th_percent, education.marks_10th_percent] if m is not None]
        if candidates:
            best_marks = max(candidates)

    if scheme.min_marks_percent is None:
        academic_score = 0.9
    elif best_marks is None:
        academic_score = 0.5
        verification_needed.append(f"Verify minimum {scheme.min_marks_percent}% marks requirement.")
    elif best_marks >= scheme.min_marks_percent:
        academic_score = 1.0
        reasons.append(f"Marks ({best_marks:.1f}%) meet minimum {scheme.min_marks_percent}% threshold.")
    else:
        academic_score = 0.1
        hard_fail_reasons.append(
            f"Requires at least {scheme.min_marks_percent}% marks (profile shows {best_marks:.1f}%)."
        )

    # 5. Financial & Community check (15% weight)
    income = profile.family_income_annual if (profile and consent) else None
    if scheme.max_income_annual is None:
        financial_score = 0.9
    elif income is None:
        financial_score = 0.5
        verification_needed.append(f"Verify family annual income is within ₹{scheme.max_income_annual:,}.")
    elif income <= scheme.max_income_annual:
        financial_score = 1.0
        reasons.append(f"Declared family income (₹{income:,}) is within ₹{scheme.max_income_annual:,} cap.")
    else:
        financial_score = 0.0
        hard_fail_reasons.append(
            f"Income ceiling is ₹{scheme.max_income_annual:,}/year (profile shows ₹{income:,})."
        )

    if scheme.community_categories:
        user_comm = (profile.community_category if (profile and consent) else None) or ""
        allowed = [c.lower() for c in scheme.community_categories]
        if "all" in allowed:
            reasons.append("Open across eligible categories.")
        elif not user_comm:
            verification_needed.append(
                f"Category requirement ({', '.join(scheme.community_categories)}) needs verification."
            )
        elif user_comm.lower() in allowed:
            reasons.append(f"Category ({user_comm}) matches scheme criteria.")
        else:
            hard_fail_reasons.append(
                f"Restricted to {', '.join(scheme.community_categories)} category."
            )

    # 6. Farmer / Agriculture condition (works from farmer toggle OR ticked Farmer Document / Farmer Card)
    has_farmer_signal = bool(
        (profile and profile.is_farmer)
        or ("farmer document" in selected_lower)
        or ("farmer card" in selected_lower)
    )
    if scheme.farmer_only:
        if has_farmer_signal:
            reasons.append("Matches selected Farmer Document / Farmer Card profile.")
        else:
            hard_fail_reasons.append("Intended for farmers (tick Farmer Document / Farmer Card in Profile if applicable).")

    # 7. User interests & ticked doc tags (15% weight)
    user_tags = set()
    if profile:
        user_tags.update(t.lower() for t in (profile.interests or []))
        user_tags.update(t.lower() for t in (profile.skills or []))
    if has_farmer_signal:
        user_tags.add("agriculture")
        user_tags.add("farmer")
    if age is not None and age <= 25:
        user_tags.add("scholarship")

    scheme_tags = {t.lower() for t in (scheme.interest_tags or [])}
    if not scheme_tags:
        interest_score = 0.75
    elif user_tags & scheme_tags:
        overlap = sorted(user_tags & scheme_tags)
        interest_score = 1.0
        reasons.append(f"Matches your profile tags: {', '.join(overlap)}.")
    else:
        interest_score = 0.45

    reliability_score = float(scheme.reliability_score or 0.95)

    # 8. Check ticked documents against scheme required documents
    missing_docs = []
    matched_docs = []
    for req_doc in scheme.required_documents or []:
        req_low = req_doc.lower()
        if any(req_low in u or u in req_low for u in selected_lower):
            matched_docs.append(req_doc)
        else:
            missing_docs.append(req_doc)

    if matched_docs:
        reasons.append(f"Ticked documents matched: {', '.join(matched_docs)}.")
    if missing_docs:
        verification_needed.append(f"Keep ready / tick in Profile: {', '.join(missing_docs)}.")

    if hard_fail_reasons:
        status = "Not eligible"
    elif len(missing_docs) == 0 and len(verification_needed) == 0:
        status = "Eligible"
    elif len(reasons) >= 2:
        status = "Potentially eligible"
    else:
        status = "Needs verification"

    weighted_score = (
        w["education"] * education_score
        + w["academic"] * academic_score
        + w["interests"] * interest_score
        + w["financial"] * financial_score
        + w["location"] * location_score
        + w["reliability"] * reliability_score
    )
    score_percent = round(weighted_score * 100, 1)
    if status == "Not eligible":
        score_percent = min(score_percent, 35.0)

    return {
        "eligibility_status": status,
        "match_score": score_percent,
        "system_ready": readiness["system_ready"],
        "score_breakdown": {
            "education": round(education_score * 100, 1),
            "academic": round(academic_score * 100, 1),
            "interests": round(interest_score * 100, 1),
            "financial": round(financial_score * 100, 1),
            "location": round(location_score * 100, 1),
            "reliability": round(reliability_score * 100, 1),
        },
        "reasons": reasons,
        "hard_fail_reasons": hard_fail_reasons,
        "verification_needed": verification_needed,
        "missing_documents": missing_docs,
    }
