"""Live public external API integrations: Frankfurter (FX) and GDELT (News/Events).

Both APIs are free, open, and require no API key. Responses are cached briefly
in memory to respect rate limits and degrade cleanly if offline.
"""

import time
from typing import Any, Dict, List
from urllib.parse import quote_plus

import httpx

_CACHE: Dict[str, tuple[float, Any]] = {}
_LAST_GDELT_CALL: float = 0.0
CACHE_TTL_SECONDS = 300  # 5 minutes

FRANKFURTER_URL = "https://api.frankfurter.app/latest"
GDELT_DOC_URL = "https://api.gdeltproject.org/api/v2/doc/doc"


def _get_cached(key: str) -> Any | None:
    item = _CACHE.get(key)
    if not item:
        return None
    expires_at, data = item
    if time.time() > expires_at:
        _CACHE.pop(key, None)
        return None
    return data


def _set_cached(key: str, value: Any) -> None:
    _CACHE[key] = (time.time() + CACHE_TTL_SECONDS, value)


def fetch_frankfurter_rates(
    base: str = "INR",
    symbols: str = "USD,EUR,GBP,SGD,AUD",
    amount: float = 100000.0,
) -> Dict[str, Any]:
    """Fetch live exchange rates from Frankfurter API (useful for study-abroad & agri-export planning)."""
    base_clean = (base or "INR").strip().upper()[:5]
    symbols_clean = ",".join(
        s.strip().upper()[:5]
        for s in (symbols or "USD,EUR,GBP").split(",")
        if s.strip() and s.strip().upper() != base_clean
    )
    if not symbols_clean:
        symbols_clean = "USD,EUR,GBP"

    cache_key = f"fx:{base_clean}:{symbols_clean}:{amount}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return {**cached, "cached": True}

    params = {"from": base_clean, "to": symbols_clean, "amount": amount}
    try:
        with httpx.Client(timeout=6.0, follow_redirects=True) as client:
            resp = client.get(FRANKFURTER_URL, params=params)
            resp.raise_for_status()
            data = resp.json()
        result = {
            "source": "Frankfurter API (ECB reference rates)",
            "source_url": "https://www.frankfurter.app/",
            "status": "live",
            "base": data.get("base", base_clean),
            "amount": data.get("amount", amount),
            "date": data.get("date"),
            "rates": data.get("rates", {}),
            "cached": False,
        }
        _set_cached(cache_key, result)
        return result
    except Exception as exc:
        return {
            "source": "Frankfurter API",
            "source_url": "https://www.frankfurter.app/",
            "status": "unavailable",
            "base": base_clean,
            "amount": amount,
            "date": None,
            "rates": {},
            "cached": False,
            "error": f"Unable to reach Frankfurter API right now ({type(exc).__name__}).",
        }


def fetch_gdelt_news(
    query: str = "Tamil Nadu education scholarship agriculture jobs",
    max_records: int = 8,
) -> Dict[str, Any]:
    """Fetch recent public news articles via GDELT Project DOC 2.0 API."""
    global _LAST_GDELT_CALL
    q_clean = (query or "Tamil Nadu").strip()[:200]
    limit = max(1, min(20, int(max_records)))
    cache_key = f"gdelt:{q_clean.lower()}:{limit}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return {**cached, "cached": True}

    elapsed = time.time() - _LAST_GDELT_CALL
    if _LAST_GDELT_CALL > 0 and elapsed < 5.2:
        time.sleep(5.2 - elapsed)

    url = (
        f"{GDELT_DOC_URL}?query={quote_plus(q_clean)}"
        f"&mode=ArtList&maxrecords={limit}&format=json&sort=DateDesc"
    )
    try:
        _LAST_GDELT_CALL = time.time()
        with httpx.Client(
            timeout=12.0,
            follow_redirects=True,
            headers={"User-Agent": "GRAMMIX/1.0 (+https://ssp.tn.gov.in/)"},
        ) as client:
            resp = client.get(url)
            if resp.status_code == 429:
                return {
                    "source": "GDELT Project DOC 2.0 API",
                    "source_url": "https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/",
                    "status": "rate_limited",
                    "query": q_clean,
                    "total": 0,
                    "articles": [],
                    "cached": False,
                    "error": "GDELT rate limit (1 request per 5 seconds). Please wait 5 seconds and retry.",
                }
            resp.raise_for_status()
            payload = resp.json()
        raw_articles = payload.get("articles") or []
        articles: List[Dict[str, Any]] = [
            {
                "title": a.get("title", "Untitled"),
                "url": a.get("url", ""),
                "domain": a.get("domain", ""),
                "language": a.get("language", ""),
                "source_country": a.get("sourcecountry", ""),
                "seen_date": a.get("seendate", ""),
            }
            for a in raw_articles
            if a.get("url") and a.get("title")
        ]
        result = {
            "source": "GDELT Project DOC 2.0 API",
            "source_url": "https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/",
            "status": "live",
            "query": q_clean,
            "total": len(articles),
            "articles": articles,
            "cached": False,
        }
        _set_cached(cache_key, result)
        return result
    except Exception as exc:
        return {
            "source": "GDELT Project DOC 2.0 API",
            "source_url": "https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/",
            "status": "unavailable",
            "query": q_clean,
            "total": 0,
            "articles": [],
            "cached": False,
            "error": f"Unable to reach GDELT API right now ({type(exc).__name__}).",
        }
