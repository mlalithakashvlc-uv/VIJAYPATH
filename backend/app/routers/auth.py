import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from typing import List

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.attempt import ExamAttempt
from backend.app.models.result import EvaluationResult
from backend.app.models.audit import AuditLog
from backend.app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    PasswordResetRequest,
    UpdateParticipantNameRequest,
    AdminUpdateParticipantRequest,
    ParticipantDirectoryItem,
    UserProfileResponse,
)
from backend.app.services.auth_service import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_user,
    require_admin
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

VALID_ID_PATTERN = re.compile(r"^[A-Za-z0-9_.-]+$")

@router.post("/login", response_model=LoginResponse)
async def login(login_data: LoginRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.username == login_data.username.strip())
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been deactivated"
        )

    token = create_access_token({"sub": user.username, "role": user.role, "id": user.id})
    return LoginResponse(
        access_token=token,
        role=user.role,
        username=user.username,
        full_name=user.full_name,
        user_id=user.id
    )

@router.get("/me", response_model=UserProfileResponse)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return UserProfileResponse(
        id=current_user.id,
        username=current_user.username,
        role=current_user.role,
        full_name=current_user.full_name,
        is_active=current_user.is_active
    )

@router.put("/me", response_model=UserProfileResponse)
@router.post("/me", response_model=UserProfileResponse)
async def update_my_profile(
    data: UpdateParticipantNameRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cleaned_name = data.full_name.strip()
    if not cleaned_name:
        raise HTTPException(status_code=400, detail="Name cannot be empty")

    current_user.full_name = cleaned_name
    await db.commit()
    await db.refresh(current_user)
    return UserProfileResponse(
        id=current_user.id,
        username=current_user.username,
        role=current_user.role,
        full_name=current_user.full_name,
        is_active=current_user.is_active
    )

@router.get("/participant-directory", response_model=List[ParticipantDirectoryItem])
async def get_participant_directory(db: AsyncSession = Depends(get_db)):
    """Public display names for participant login selector (no sensitive fields)."""
    stmt = select(User).where(User.role == "participant").order_by(User.created_at, User.username)
    res = await db.execute(stmt)
    participants = res.scalars().all()
    return [
        ParticipantDirectoryItem(username=p.username, full_name=p.full_name)
        for p in participants
    ]

@router.get("/participants", response_model=List[UserProfileResponse])
async def list_participants(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.role == "participant").order_by(User.created_at, User.username)
    res = await db.execute(stmt)
    participants = res.scalars().all()
    return [
        UserProfileResponse(
            id=p.id,
            username=p.username,
            role=p.role,
            full_name=p.full_name,
            is_active=p.is_active
        )
        for p in participants
    ]

@router.put("/participants/{participant_id}", response_model=UserProfileResponse)
@router.post("/participants/{participant_id}", response_model=UserProfileResponse)
async def update_participant(
    participant_id: str,
    data: AdminUpdateParticipantRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    old_id = participant_id.strip()
    stmt = select(User).where(User.username == old_id, User.role == "participant")
    res = await db.execute(stmt)
    participant = res.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail=f"Participant {participant_id} not found")

    if data.full_name is not None:
        cleaned_name = data.full_name.strip()
        if not cleaned_name:
            raise HTTPException(status_code=400, detail="Participant name cannot be empty")
        participant.full_name = cleaned_name

    if data.new_password is not None and data.new_password != "":
        if len(data.new_password) < 4:
            raise HTTPException(status_code=400, detail="Password must be at least 4 characters")
        participant.hashed_password = get_password_hash(data.new_password)

    if data.username is not None:
        new_id = data.username.strip()
        if not new_id:
            raise HTTPException(status_code=400, detail="Participant ID cannot be empty")
        if not VALID_ID_PATTERN.match(new_id):
            raise HTTPException(
                status_code=400,
                detail="Participant ID may only contain letters, numbers, underscores, hyphens, and dots"
            )
        if new_id != old_id:
            existing_stmt = select(User).where(User.username == new_id)
            existing_res = await db.execute(existing_stmt)
            if existing_res.scalar_one_or_none():
                raise HTTPException(
                    status_code=409,
                    detail=f"Participant ID '{new_id}' is already in use"
                )
            participant.username = new_id
            # Cascade participant_id across attempts, evaluation results, and audit logs
            await db.execute(
                update(ExamAttempt)
                .where(ExamAttempt.participant_id == old_id)
                .values(participant_id=new_id)
            )
            await db.execute(
                update(EvaluationResult)
                .where(EvaluationResult.participant_id == old_id)
                .values(participant_id=new_id)
            )
            await db.execute(
                update(AuditLog)
                .where(AuditLog.user_id == old_id)
                .values(user_id=new_id)
            )

    await db.commit()
    await db.refresh(participant)
    return UserProfileResponse(
        id=participant.id,
        username=participant.username,
        role=participant.role,
        full_name=participant.full_name,
        is_active=participant.is_active
    )

@router.post("/reset-password")
async def reset_participant_password(
    data: PasswordResetRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.username == data.participant_id.strip(), User.role == "participant")
    res = await db.execute(stmt)
    participant = res.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail=f"Participant {data.participant_id} not found")

    participant.hashed_password = get_password_hash(data.new_password)
    await db.commit()
    return {"message": f"Password for {participant.username} has been successfully updated"}
