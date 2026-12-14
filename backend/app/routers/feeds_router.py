from fastapi import APIRouter, Query

from app.engines.external_feeds import fetch_frankfurter_rates, fetch_gdelt_news

router = APIRouter(prefix="/api/feeds", tags=["External Public APIs (Frankfurter & GDELT)"])


@router.get("/frankfurter")
def get_frankfurter_fx(
    base: str = Query(default="INR", max_length=5),
    symbols: str = Query(default="USD,EUR,GBP,SGD,AUD"),
    amount: float = Query(default=100000.0, gt=0),
):
    return fetch_frankfurter_rates(base=base, symbols=symbols, amount=amount)


@router.get("/gdelt")
def get_gdelt_articles(
    query: str = Query(default="Tamil Nadu scholarship education agriculture"),
    max_records: int = Query(default=8, ge=1, le=20),
):
    return fetch_gdelt_news(query=query, max_records=max_records)
