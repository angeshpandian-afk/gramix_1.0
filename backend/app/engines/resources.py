"""Available Resources Recommender based on calculated Age & Tick-Mark Selected Documents."""

from typing import Any, Dict, List, Optional

from app.engines.eligibility import check_profile_readiness, get_selected_documents
from app.models import EducationRecord, UserProfile


def recommend_available_resources(
    profile: Optional[UserProfile], education: Optional[EducationRecord] = None
) -> Dict[str, Any]:
    readiness = check_profile_readiness(profile)
    age = readiness["age"]
    selected = get_selected_documents(profile)
    low_set = {d.lower() for d in selected}

    has_aadhaar = "aadhaar card" in low_set
    has_birth = "birth certificate" in low_set
    has_community = "community certificate" in low_set
    has_native = "native certificate" in low_set
    has_income = "income certificate" in low_set
    has_dl = "driving licence" in low_set
    has_voter = "voter id" in low_set
    has_pan = "pan card" in low_set
    has_smart = "smart card" in low_set
    has_farmer = ("farmer document" in low_set) or ("farmer card" in low_set) or bool(profile and profile.is_farmer)
    has_nalavariyam = "nalavariyam card" in low_set
    has_other = "others" in low_set

    resources: List[Dict[str, Any]] = []

    if has_aadhaar or has_smart:
        matched = [x for x in ["Aadhaar Card" if has_aadhaar else "", "Smart Card" if has_smart else ""] if x]
        resources.append(
            {
                "title": "Tamil Nadu State Scholarship Portal (TNSSP) & e-Sevai DBT",
                "category": "Scholarships & Citizen Services",
                "status": "Available Now",
                "matched_inputs": matched + ([f"Age {age}"] if age is not None else []),
                "description": "Enables Direct Benefit Transfer (DBT) scholarship verification, TNPDS smart card services, and e-Sevai certificates.",
                "official_url": "https://ssp.tn.gov.in/",
                "secondary_url": "https://www.tnesevai.tn.gov.in/",
            }
        )

    if has_community or has_income:
        matched = [x for x in ["Community Certificate" if has_community else "", "Income Certificate" if has_income else ""] if x]
        resources.append(
            {
                "title": "TN BC/MBC/DNC, SC/ST Scholarships & NSP Merit-Cum-Means",
                "category": "Category & Income Scholarships",
                "status": "Available Now",
                "matched_inputs": matched,
                "description": "Your selected Community / Income certificate supports Post-Matric scholarships and tuition concessions on TNSSP & NSP.",
                "official_url": "https://bcmbcmw.tn.gov.in/welfschemes.htm",
                "secondary_url": "https://scholarships.gov.in/",
            }
        )

    if has_birth or has_native:
        matched = [x for x in ["Birth Certificate" if has_birth else "", "Native Certificate" if has_native else ""] if x]
        resources.append(
            {
                "title": "Tamil Nadu Domicile, First Graduate & Admission Counseling",
                "category": "Domicile & Education Admissions",
                "status": "Available Now",
                "matched_inputs": matched,
                "description": "Birth & Native certificates support Tamil Nadu state quota, First Graduate concession, TNEA, and TNGASA admissions.",
                "official_url": "https://www.tnesevai.tn.gov.in/",
                "secondary_url": "https://www.tneaonline.org/",
            }
        )

    if has_farmer:
        matched = [x for x in ["Farmer Document" if "farmer document" in low_set else "", "Farmer Card" if "farmer card" in low_set else ""] if x] or ["Farmer Profile"]
        resources.append(
            {
                "title": "TN Agrisnet Subsidies, Uzhavar Pathukappu & PM-KISAN",
                "category": "Agriculture & Farmer Welfare",
                "status": "Available Now",
                "matched_inputs": matched,
                "description": "Access drip/sprinkler irrigation subsidies, crop insurance, farmer social security, and PM-KISAN income support.",
                "official_url": "https://www.tnagrisnet.tn.gov.in/",
                "secondary_url": "https://pmkisan.gov.in/",
            }
        )

    if has_nalavariyam:
        resources.append(
            {
                "title": "Tamil Nadu Unorganized Workers & Nalavariyam Welfare Schemes",
                "category": "Labour & Worker Welfare",
                "status": "Available Now",
                "matched_inputs": ["Nalavariyam Card"],
                "description": "Registered Nalavariyam members can access education assistance, marriage/maternity support, and pension welfare.",
                "official_url": "https://www.tnesevai.tn.gov.in/",
                "secondary_url": "https://labour.tn.gov.in/",
            }
        )

    if has_dl:
        resources.append(
            {
                "title": "Transport, Logistics Careers & Parivahan / Driver Welfare",
                "category": "Licence & Transport Opportunities",
                "status": "Available Now",
                "matched_inputs": ["Driving Licence"],
                "description": "Explore commercial driving/logistics openings, EV fleet subsidies, and Tamil Nadu Drivers Welfare Board schemes.",
                "official_url": "https://parivahan.gov.in/",
                "secondary_url": "https://www.ncs.gov.in/",
            }
        )

    if has_voter:
        resources.append(
            {
                "title": "Tamil Nadu Employment Exchange & National Career Service",
                "category": "Jobs & Citizen Registration",
                "status": "Available Now" if (age is None or age >= 18) else "Adult Threshold (18+)",
                "matched_inputs": ["Voter ID"] + ([f"Age {age}"] if age is not None else []),
                "description": "Register for Tamil Nadu state employment exchange renewals, skill training, and public/private job drives.",
                "official_url": "https://tnvelaivaaippu.gov.in/",
                "secondary_url": "https://www.ncs.gov.in/",
            }
        )

    if has_pan:
        resources.append(
            {
                "title": "Vidya Lakshmi Education Loan & Udyam / Mudra Readiness",
                "category": "Finance & Employment",
                "status": "Available Now",
                "matched_inputs": ["PAN Card"],
                "description": "Supports bank education loans, formal payroll/EPFO onboarding, and Udyam MSME registration.",
                "official_url": "https://www.vidyalakshmi.co.in/",
                "secondary_url": "https://udyamregistration.gov.in/",
            }
        )

    if age is not None:
        if age <= 25:
            resources.append(
                {
                    "title": "Naan Mudhalvan & Student Skill / Scholarship Resources",
                    "category": "Youth & Education (Age ≤ 25)",
                    "status": "Available Now",
                    "matched_inputs": [f"Age {age}", education.education_level if education and education.education_level else "Youth Profile"],
                    "description": "Industry upskilling, TNEA/TNGASA college admissions, and Tamil Pudhalvan / Pudhumai Penn scholarships.",
                    "official_url": "https://www.naanmudhalvan.tn.gov.in/",
                    "secondary_url": "https://ssp.tn.gov.in/",
                }
            )
        elif age <= 45:
            resources.append(
                {
                    "title": "TN Skill Development & Working-Age Career Transition Resources",
                    "category": "Career & Livelihood (Age 26–45)",
                    "status": "Available Now",
                    "matched_inputs": [f"Age {age}"],
                    "description": "State employment drives, entrepreneurship credit, and upskilling across Tamil Nadu.",
                    "official_url": "https://www.tnskill.tn.gov.in/",
                    "secondary_url": "https://www.ncs.gov.in/",
                }
            )
        else:
            resources.append(
                {
                    "title": "Tamil Nadu Citizen Social Security & Senior Welfare Portal",
                    "category": "Citizen & Senior Welfare (Age > 45)",
                    "status": "Available Now",
                    "matched_inputs": [f"Age {age}"],
                    "description": "Explore pension schemes, farmer security, and household welfare via TN e-Sevai.",
                    "official_url": "https://www.tnesevai.tn.gov.in/",
                    "secondary_url": "https://www.tnagrisnet.tn.gov.in/",
                }
            )

    if has_other and profile and profile.other_document_name:
        resources.append(
            {
                "title": f"Additional Certificate Noted: {profile.other_document_name}",
                "category": "Other Selected Certificate",
                "status": "Recorded",
                "matched_inputs": [f"Others: {profile.other_document_name}"],
                "description": "Recorded alongside your ticked profile certificates to tailor scheme & job recommendations.",
                "official_url": "https://www.tnesevai.tn.gov.in/",
                "secondary_url": "https://ssp.tn.gov.in/",
            }
        )

    return {
        "system_ready": readiness["system_ready"],
        "age": age,
        "selected_documents": selected,
        "other_document_name": profile.other_document_name if profile else None,
        "total_resources": len(resources),
        "resources": resources,
    }
