from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user, get_optional_user
from app.database import get_db
from app.engines.rag import generate_advisor_response
from app.models import AIConversation, AIMessage, EducationRecord, FAQ, User, UserProfile
from app.schemas import AdvisorChatRequest

router = APIRouter(prefix="/api", tags=["Personal AI Advisor & FAQs"])


@router.post("/advisor/chat")
def advisor_chat(
    req: AdvisorChatRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first() if user else None
    edu = db.query(EducationRecord).filter(EducationRecord.user_id == user.id).first() if user else None

    conv: Optional[AIConversation] = None
    if user:
        if req.conversation_id:
            conv = (
                db.query(AIConversation)
                .filter(AIConversation.id == req.conversation_id, AIConversation.user_id == user.id)
                .first()
            )
        if not conv:
            conv = AIConversation(
                user_id=user.id,
                title=req.message[:60],
                language=req.language,
            )
            db.add(conv)
            db.flush()

        db.add(AIMessage(conversation_id=conv.id, role="user", content=req.message))

    result = generate_advisor_response(
        db=db,
        message=req.message,
        language=req.language,
        user=user,
        profile=profile,
        education=edu,
        include_profile_context=req.include_profile_context,
    )

    if conv:
        db.add(
            AIMessage(
                conversation_id=conv.id,
                role="assistant",
                content=result["answer"],
                sources=result["sources"],
                provider=result["provider"],
            )
        )
        db.commit()

    return {
        "conversation_id": conv.id if conv else None,
        "answer": result["answer"],
        "sources": result["sources"],
        "provider": result["provider"],
    }


@router.get("/advisor/conversations")
def list_conversations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    convs = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == user.id)
        .order_by(AIConversation.id.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": c.id,
                "title": c.title,
                "language": c.language,
                "created_at": c.created_at.isoformat(),
                "messages": [
                    {
                        "id": m.id,
                        "role": m.role,
                        "content": m.content,
                        "sources": m.sources,
                        "provider": m.provider,
                        "created_at": m.created_at.isoformat(),
                    }
                    for m in c.messages
                ],
            }
            for c in convs
        ]
    }


@router.delete("/advisor/conversations/{conv_id}")
def delete_conversation(
    conv_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    conv = (
        db.query(AIConversation)
        .filter(AIConversation.id == conv_id, AIConversation.user_id == user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"message": "Conversation deleted."}


@router.get("/faqs")
def list_faqs(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(FAQ)
    if category and category.lower() != "all":
        query = query.filter(FAQ.category.ilike(f"%{category}%"))
    items = query.all()
    if search:
        q = search.strip().lower()
        items = [f for f in items if q in f.question.lower() or q in f.answer.lower() or q in f.category.lower()]
    return {
        "total": len(items),
        "items": [
            {
                "id": f.id,
                "category": f.category,
                "question": f.question,
                "answer": f.answer,
                "official_source_url": f.official_source_url,
                "verification_status": f.verification_status,
            }
            for f in items
        ],
    }
