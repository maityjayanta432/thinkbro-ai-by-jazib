import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db
from .models import User


password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        return password_hash.verify(password, stored_hash)
    except Exception:
        return False


def issue_token(user_id: uuid.UUID) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {'sub': str(user_id), 'iss': 'thinkbro', 'iat': now, 'exp': now + timedelta(minutes=settings.jwt_expire_minutes)},
        settings.jwt_secret,
        algorithm='HS256',
    )


def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    invalid = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid or missing token', headers={'WWW-Authenticate': 'Bearer'})
    if credentials is None:
        raise invalid
    try:
        payload = jwt.decode(credentials.credentials, get_settings().jwt_secret, algorithms=['HS256'], issuer='thinkbro', options={'require': ['sub', 'iss', 'exp']})
        user_id = uuid.UUID(payload['sub'])
    except (jwt.PyJWTError, ValueError, KeyError, TypeError):
        raise invalid from None
    user = db.get(User, user_id)
    if user is None:
        raise invalid
    return user
