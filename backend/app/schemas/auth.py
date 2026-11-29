from pydantic import BaseModel, Field
from typing import Optional

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str
    full_name: str
    user_id: str

class PasswordResetRequest(BaseModel):
    participant_id: str
    new_password: str

class UpdateParticipantNameRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)

class AdminUpdateParticipantRequest(BaseModel):
    username: Optional[str] = Field(default=None, min_length=1, max_length=50)
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    new_password: Optional[str] = Field(default=None, max_length=128)

class ForgotPasswordRequestOTP(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[str] = Field(default=None)  # 'admin' or 'participant'

class ForgotPasswordVerifyOTP(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    otp: str = Field(..., min_length=6, max_length=6)

class ForgotPasswordResetRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    otp: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=6, max_length=128)

class ParticipantDirectoryItem(BaseModel):
    username: str
    full_name: str

class UserProfileResponse(BaseModel):
    id: str
    username: str
    role: str
    full_name: str
    is_active: bool
