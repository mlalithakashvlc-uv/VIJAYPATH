from pydantic import BaseModel, Field
from typing import Optional

class LoginRequest(BaseModel):
    username: str
    password: Optional[str] = ""

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str
    full_name: str
    user_id: str

class UpdateParticipantNameRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)

class AdminUpdateParticipantRequest(BaseModel):
    username: Optional[str] = Field(default=None, min_length=1, max_length=50)
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)

class ParticipantDirectoryItem(BaseModel):
    username: str
    full_name: str

class UserProfileResponse(BaseModel):
    id: str
    username: str
    role: str
    full_name: str
    is_active: bool
