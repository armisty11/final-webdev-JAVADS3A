from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
import jwt

from .database import Base, engine, get_db
from . import models, schemas
from .security import hash_password, verify_password, create_access_token, decode_access_token

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title="WatchuThink API",
    description="Backend API for the WatchuThink social media application.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

bearer_scheme = HTTPBearer(auto_error=False)

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please log in to access this feature.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired login session.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = db.get(models.User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="User account not found.")
    return user

def post_to_dict(post: models.Post):
    return {
        "id": post.id,
        "username": post.author.username,
        "user_id": post.user_id,
        "content": post.content,
        "created_at": post.created_at,
        "like_count": len(post.likes),
        "comments": [
            {
                "id": comment.id,
                "username": comment.author.username,
                "content": comment.content,
                "created_at": comment.created_at
            }
            for comment in post.comments
        ]
    }

@app.get("/")
def home():
    return {"message": "Welcome to the WatchuThink API", "docs": "/docs"}

@app.post("/auth/register", response_model=schemas.UserPublic, status_code=201)
def register(data: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.scalar(select(models.User).where(models.User.username == data.username))
    if existing:
        raise HTTPException(status_code=409, detail="That username is already taken.")

    user = models.User(
        username=data.username,
        password_hash=hash_password(data.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(data: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.username == data.username))
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect username or password.")

    token = create_access_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@app.get("/users/me", response_model=schemas.UserPublic)
def read_my_profile(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.patch("/users/me", response_model=schemas.UserPublic)
def update_my_profile(
    data: schemas.UserUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_user.bio = data.bio
    db.commit()
    db.refresh(current_user)
    return current_user

@app.get("/users/me/posts")
def read_my_posts(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    posts = db.scalars(
        select(models.Post)
        .where(models.Post.user_id == current_user.id)
        .options(joinedload(models.Post.author), joinedload(models.Post.likes),
                 joinedload(models.Post.comments).joinedload(models.Comment.author))
        .order_by(models.Post.created_at.desc())
    ).unique().all()
    return [post_to_dict(post) for post in posts]

@app.get("/posts")
def read_posts(db: Session = Depends(get_db)):
    posts = db.scalars(
        select(models.Post)
        .options(joinedload(models.Post.author), joinedload(models.Post.likes),
                 joinedload(models.Post.comments).joinedload(models.Comment.author))
        .order_by(models.Post.created_at.desc())
    ).unique().all()
    return [post_to_dict(post) for post in posts]

@app.post("/posts", status_code=201)
def create_post(
    data: schemas.PostCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    post = models.Post(content=data.content.strip(), user_id=current_user.id)
    db.add(post)
    db.commit()
    db.refresh(post)
    return {"message": "Post published successfully.", "post_id": post.id}

@app.post("/posts/{post_id}/like")
def like_post(
    post_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    post = db.get(models.Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found.")

    existing = db.scalar(
        select(models.Like).where(
            models.Like.post_id == post_id,
            models.Like.user_id == current_user.id
        )
    )

    if existing:
        db.delete(existing)
        message = "Like removed."
    else:
        db.add(models.Like(user_id=current_user.id, post_id=post_id))
        message = "Post liked."

    db.commit()
    return {"message": message}

@app.post("/posts/{post_id}/comments", status_code=201)
def add_comment(
    post_id: int,
    data: schemas.CommentCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    post = db.get(models.Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found.")

    comment = models.Comment(
        content=data.content.strip(),
        user_id=current_user.id,
        post_id=post_id
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return {"message": "Comment added successfully.", "comment_id": comment.id}
