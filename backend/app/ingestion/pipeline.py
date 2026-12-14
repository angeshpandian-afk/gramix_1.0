"""Authorized public government source ingestion & verification scaffold.

Only permitted public portals are referenced; never bypasses CAPTCHAs,
logins, or private records. Extracted items enter 'Extracted' state for
human admin review before publishing ('Draft -> Extracted -> Reviewed -> Verified -> Published').
"""

from datetime import datetime, timezone
from typing import Dict, List

AUTHORIZED_PUBLIC_SOURCES: List[Dict[str, str]] = [
    {
        "portal": "TNSSP (Tamil Nadu State Scholarship Portal)",
        "url": "https://ssp.tn.gov.in/",
        "scope": "tamil_nadu_state",
        "department": "Government of Tamil Nadu",
    },
    {
        "portal": "National Scholarship Portal (NSP)",
        "url": "https://scholarships.gov.in/All-Scholarships",
        "scope": "central_government",
        "department": "Government of India",
    },
    {
        "portal": "TN BC, MBC & DNC Welfare",
        "url": "https://bcmbcmw.tn.gov.in/welfschemes.htm",
        "scope": "tamil_nadu_state",
        "department": "BC, MBC & Minorities Welfare Department",
    },
    {
        "portal": "TN Tribal Welfare",
        "url": "https://tntribalwelfare.tn.gov.in/",
        "scope": "tamil_nadu_state",
        "department": "Adi Dravidar and Tribal Welfare Department",
    },
    {
        "portal": "TN Directorate of Collegiate Education",
        "url": "https://tndce.tn.gov.in/Home/scholarship_cms",
        "scope": "tamil_nadu_state",
        "department": "Higher Education Department",
    },
    {
        "portal": "Tamil Nadu e-Sevai",
        "url": "https://www.tnesevai.tn.gov.in/",
        "scope": "tamil_nadu_state",
        "department": "Tamil Nadu e-Governance Agency",
    },
]


def run_authorized_source_check() -> Dict[str, object]:
    """Return inventory of configured official portals and pipeline readiness."""
    return {
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "sources_count": len(AUTHORIZED_PUBLIC_SOURCES),
        "sources": AUTHORIZED_PUBLIC_SOURCES,
        "workflow": ["Draft", "Extracted", "Reviewed", "Verified", "Published"],
        "policy": "Only permitted public pages and manually verified circulars are ingested; login/CAPTCHA-gated endpoints are never scraped.",
    }
