import hashlib
import hmac
import os
import re
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.attempt import ExamAttempt
from backend.app.models.result import EvaluationResult
from backend.app.models.audit import AuditLog
from backend.app.models.otp import PasswordResetOTP
from backend.app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    PasswordResetRequest,
    UpdateParticipantNameRequest,
    AdminUpdateParticipantRequest,
    ForgotPasswordRequestOTP,
    ForgotPasswordVerifyOTP,
    ForgotPasswordResetRequest,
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
OTP_TTL_SECONDS = 300
OTP_MAX_ATTEMPTS = 5
_otp_table_initialized = False


async def _ensure_otp_table(db: AsyncSession):
    global _otp_table_initialized
    if not _otp_table_initialized:
        conn = await db.connection()
        await conn.run_sync(lambda sync_conn: PasswordResetOTP.__table__.create(sync_conn, checkfirst=True))
        _otp_table_initialized = True


def _hash_otp(otp_id: str, otp_code: str) -> str:
    return hashlib.sha256(f"{otp_id}:{otp_code}".encode("utf-8")).hexdigest()


def _send_otp_email_if_configured(recipient_email: Optional[str], username: str, otp_code: str) -> bool:
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    if not smtp_host or not recipient_email:
        return False

    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user or "noreply@upsc-exam.local").strip()

    msg = EmailMessage()
    msg["Subject"] = "UPSC Examination Portal — Password Reset OTP"
    msg["From"] = smtp_from
    msg["To"] = recipient_email.strip()
    msg.set_content(
        f"Your One-Time Password (OTP) for resetting account '{username}' is: {otp_code}\n"
        f"This OTP is valid for 5 minutes. Do not share it with anyone."
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
        server.starttls()
        if smtp_user and smtp_password:
            server.login(smtp_user, smtp_password)
        server.send_message(msg)
    return True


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


@router.post("/forgot-password/request-otp")
async def request_forgot_password_otp(
    data: ForgotPasswordRequestOTP,
    db: AsyncSession = Depends(get_db)
):
    await _ensure_otp_table(db)
    username = data.username.strip()
    stmt = select(User).where(User.username == username)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(status_code=404, detail=f"Account '{username}' not found")

    if data.role and user.role != data.role:
        raise HTTPException(
            status_code=403,
            detail=f"Account '{username}' is not registered as a {data.role}"
        )

    # Invalidate any prior unused OTPs for this user
    await db.execute(
        update(PasswordResetOTP)
        .where(PasswordResetOTP.username == username, PasswordResetOTP.is_used == False)
        .values(is_used=True)
    )

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    otp_id = secrets.token_hex(16)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(seconds=OTP_TTL_SECONDS)

    sent_via_email = False
    if data.email and data.email.strip():
        try:
            sent_via_email = _send_otp_email_if_configured(data.email, username, otp_code)
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Failed to send OTP email: {exc}")

    otp_record = PasswordResetOTP(
        id=otp_id,
        username=username,
        otp_hash=_hash_otp(otp_id, otp_code),
        delivery_target=data.email.strip() if sent_via_email and data.email else "local_preview",
        expires_at=expires_at,
        attempts=0,
        is_verified=False,
        is_used=False,
    )
    db.add(otp_record)
    await db.commit()

    print(f"[OTP] Password reset OTP for '{username}': {otp_code} (expires in {OTP_TTL_SECONDS}s)")

    payload = {
        "message": (
            f"A 6-digit OTP has been sent to {data.email.strip()}."
            if sent_via_email
            else f"A 6-digit OTP has been generated for '{username}'."
        ),
        "delivery_mode": "email" if sent_via_email else "local_preview",
        "expires_in_seconds": OTP_TTL_SECONDS,
    }
    if not sent_via_email:
        payload["preview_otp"] = otp_code
    return payload


@router.post("/forgot-password/verify-otp")
async def verify_forgot_password_otp(
    data: ForgotPasswordVerifyOTP,
    db: AsyncSession = Depends(get_db)
):
    await _ensure_otp_table(db)
    username = data.username.strip()
    otp_code = data.otp.strip()

    stmt = (
        select(PasswordResetOTP)
        .where(PasswordResetOTP.username == username, PasswordResetOTP.is_used == False)
        .order_by(PasswordResetOTP.created_at.desc())
    )
    res = await db.execute(stmt)
    otp_rec = res.scalars().first()

    if not otp_rec:
        raise HTTPException(status_code=400, detail="No active OTP request found. Please request a new OTP.")

    exp = otp_rec.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > exp:
        otp_rec.is_used = True
        await db.commit()
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new OTP.")

    if otp_rec.attempts >= OTP_MAX_ATTEMPTS:
        otp_rec.is_used = True
        await db.commit()
        raise HTTPException(status_code=429, detail="Maximum OTP attempts exceeded. Please request a new OTP.")

    expected_hash = _hash_otp(otp_rec.id, otp_code)
    if not hmac.compare_digest(expected_hash, otp_rec.otp_hash):
        otp_rec.attempts += 1
        remaining = max(0, OTP_MAX_ATTEMPTS - otp_rec.attempts)
        if remaining == 0:
            otp_rec.is_used = True
        await db.commit()
        raise HTTPException(
            status_code=400,
            detail=f"Invalid OTP. {remaining} attempt(s) remaining." if remaining > 0 else "Maximum OTP attempts exceeded. Request a new OTP."
        )

    otp_rec.is_verified = True
    await db.commit()
    return {"verified": True, "message": "OTP verified successfully. You may now set your new password."}


@router.post("/forgot-password/reset")
async def reset_password_with_otp(
    data: ForgotPasswordResetRequest,
    db: AsyncSession = Depends(get_db)
):
    await _ensure_otp_table(db)
    username = data.username.strip()
    otp_code = data.otp.strip()

    stmt = (
        select(PasswordResetOTP)
        .where(PasswordResetOTP.username == username, PasswordResetOTP.is_used == False)
        .order_by(PasswordResetOTP.created_at.desc())
    )
    res = await db.execute(stmt)
    otp_rec = res.scalars().first()

    if not otp_rec:
        raise HTTPException(status_code=400, detail="No active OTP session found. Please request a new OTP.")

    exp = otp_rec.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > exp:
        otp_rec.is_used = True
        await db.commit()
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new OTP.")

    if not otp_rec.is_verified:
        raise HTTPException(status_code=400, detail="OTP must be verified before changing the password.")

    if not hmac.compare_digest(_hash_otp(otp_rec.id, otp_code), otp_rec.otp_hash):
        raise HTTPException(status_code=400, detail="OTP verification mismatch.")

    u_stmt = select(User).where(User.username == username)
    u_res = await db.execute(u_stmt)
    user = u_res.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=404, detail=f"Account '{username}' not found")

    user.hashed_password = get_password_hash(data.new_password)
    otp_rec.is_used = True
    db.add(AuditLog(user_id=user.username, action="password_reset_via_otp", details={"role": user.role}))
    await db.commit()

    return {"message": f"Password for '{user.username}' has been changed successfully."}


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
