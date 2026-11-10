"""Unified inbox: conversations and messages across channels."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.security import Principal, current_principal
from app.models import Conversation, Message
from app.schemas import ConversationOut, MessageOut, ReplyRequest

router = APIRouter(prefix="/conversations", tags=["inbox"])


@router.get("", response_model=list[ConversationOut])
async def list_conversations(
    channel: str | None = Query(default=None),
    status: str | None = Query(default=None),
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Conversation]:
    principal.require("inbox:read")
    stmt = (
        select(Conversation)
        .where(Conversation.tenant_id == principal.tenant_id)
        .order_by(Conversation.last_message_at.desc().nullslast())
    )
    if channel:
        stmt = stmt.where(Conversation.channel == channel)
    if status:
        stmt = stmt.where(Conversation.status == status)
    return list((await session.execute(stmt.limit(200))).scalars())


@router.get("/{conversation_id}/messages", response_model=list[MessageOut])
async def list_messages(
    conversation_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Message]:
    principal.require("inbox:read")
    conversation = (
        await session.execute(
            select(Conversation).where(
                Conversation.id == conversation_id, Conversation.tenant_id == principal.tenant_id
            )
        )
    ).scalar_one_or_none()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    stmt = (
        select(Message)
        .where(Message.conversation_id == conversation_id, Message.tenant_id == principal.tenant_id)
        .order_by(Message.created_at)
        .limit(500)
    )
    return list((await session.execute(stmt)).scalars())


@router.post("/{conversation_id}/reply", response_model=MessageOut, status_code=201)
async def reply(
    conversation_id: str,
    payload: ReplyRequest,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Message:
    """Record an outbound reply.

    Sending to the real channel happens through a configured adapter; when no
    adapter is configured the message is still stored so the workspace reflects
    reality, but `delivered=false` is reported by the integrations page. This
    route never pretends a send succeeded.
    """
    principal.require("inbox:write")
    conversation = (
        await session.execute(
            select(Conversation).where(
                Conversation.id == conversation_id, Conversation.tenant_id == principal.tenant_id
            )
        )
    ).scalar_one_or_none()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")

    message = Message(
        tenant_id=principal.tenant_id,
        conversation_id=conversation_id,
        direction="out",
        author_type="human" if payload.send_as == "human" else "ai",
        author_name="Arif Rahman Chowdhury" if payload.send_as == "human" else "AI assistant",
        body=payload.body,
        locale=payload.locale,
    )
    session.add(message)
    conversation.last_message_at = datetime.now(timezone.utc)
    conversation.unread = 0

    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user" if payload.send_as == "human" else "agent",
        actor_id=principal.user_id,
        action="replied_to_conversation",
        resource_type="conversation",
        resource_id=conversation_id,
        metadata={"send_as": payload.send_as, "locale": payload.locale},
    )
    await session.commit()
    await session.refresh(message)
    return message


@router.post("/{conversation_id}/takeover", response_model=ConversationOut)
async def takeover(
    conversation_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Conversation:
    principal.require("inbox:write")
    conversation = (
        await session.execute(
            select(Conversation).where(
                Conversation.id == conversation_id, Conversation.tenant_id == principal.tenant_id
            )
        )
    ).scalar_one_or_none()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    conversation.status = "human_handling"
    conversation.assigned_user_id = principal.user_id
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="took_over_conversation",
        resource_type="conversation",
        resource_id=conversation_id,
    )
    await session.commit()
    await session.refresh(conversation)
    return conversation
