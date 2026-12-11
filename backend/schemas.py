from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_]+$")
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    username: str
    password: str

class UserPublic(BaseModel):
    id: int
    username: str
    bio: str
    model_config = ConfigDict(from_attributes=True)

class UserUpdate(BaseModel):
    bio: str = Field(max_length=250)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserPublic

class PostCreate(BaseModel):
    content: str = Field(min_length=1, max_length=1000)

class CommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=500)

class CommentPublic(BaseModel):
    id: int
    username: str
    content: str
    created_at: datetime

class PostPublic(BaseModel):
    id: int
    username: str
    user_id: int
    content: str
    created_at: datetime
    like_count: int
    comments: list[CommentPublic]
