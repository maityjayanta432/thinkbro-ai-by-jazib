import uuid
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import desc, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db
from .llm import ModelUnavailable, generate_reply
from .models import Bot, Message, User
from .schemas import BotCreate, BotOut, BotPatch, ChatIn, ChatOut, Credentials, TokenOut
from .security import current_user, hash_password, issue_token, verify_password


app = FastAPI(title='ThinkBro multi-tenant API', version='1.0.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in get_settings().allowed_origins.split(',') if origin.strip()],
    allow_credentials=False,
    allow_methods=['GET', 'POST', 'PATCH'],
    allow_headers=['Authorization', 'Content-Type'],
)


def owned_bot(db: Session, user_id: uuid.UUID, bot_id: uuid.UUID, lock: bool = False) -> Bot:
    query = select(Bot).where(Bot.id == bot_id, Bot.user_id == user_id)
    if lock:
        query = query.with_for_update()
    bot = db.scalar(query)
    if bot is None:
        raise HTTPException(status_code=404, detail='Bot not found')
    return bot


@app.post('/auth/signup', response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup(payload: Credentials, db: Session = Depends(get_db)):
    user = User(email=str(payload.email).lower(), password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail='Email already registered') from None
    return TokenOut(access_token=issue_token(user.id))


@app.post('/auth/login', response_model=TokenOut)
def login(payload: Credentials, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == str(payload.email).lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail='Invalid email or password')
    return TokenOut(access_token=issue_token(user.id))


@app.get('/bots', response_model=list[BotOut])
def list_bots(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Bot).where(Bot.user_id == user.id).order_by(desc(Bot.created_at), desc(Bot.id))).all()


@app.post('/bots', response_model=BotOut, status_code=status.HTTP_201_CREATED)
def create_bot(payload: BotCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    bot = Bot(
        user_id=user.id,
        name=payload.name.strip(),
        system_prompt=payload.system_prompt.strip(),
        model=payload.model or get_settings().default_model,
        temperature=payload.temperature,
    )
    db.add(bot)
    db.commit()
    db.refresh(bot)
    return bot


@app.patch('/bots/{bot_id}', response_model=BotOut)
def update_bot(bot_id: uuid.UUID, payload: BotPatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    bot = owned_bot(db, user.id, bot_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(bot, key, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(bot)
    return bot


@app.post('/bots/{bot_id}/chat', response_model=ChatOut)
def chat(bot_id: uuid.UUID, payload: ChatIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    bot = owned_bot(db, user.id, bot_id, lock=True)
    recent = db.scalars(
        select(Message).where(Message.bot_id == bot.id).order_by(desc(Message.created_at), desc(Message.id)).limit(20)
    ).all()
    messages = [{'role': 'system', 'content': bot.system_prompt}]
    messages.extend({'role': item.role, 'content': item.content} for item in reversed(recent))
    messages.append({'role': 'user', 'content': payload.content})
    try:
        reply = generate_reply(bot.model, bot.temperature, messages)
    except ModelUnavailable:
        db.rollback()
        raise HTTPException(status_code=502, detail='Model server unavailable') from None
    sent_at = datetime.now(timezone.utc)
    db.add_all([
        Message(bot_id=bot.id, role='user', content=payload.content, created_at=sent_at),
        Message(bot_id=bot.id, role='assistant', content=reply, created_at=sent_at + timedelta(microseconds=1)),
    ])
    db.commit()
    return ChatOut(bot_id=bot.id, reply=reply)


@app.get('/health')
def health():
    return {'status': 'ok'}
