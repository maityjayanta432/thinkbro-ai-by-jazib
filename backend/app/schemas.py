import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra='forbid')


class Credentials(StrictModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenOut(StrictModel):
    access_token: str
    token_type: str = 'bearer'


class BotCreate(StrictModel):
    name: str = Field(min_length=1, max_length=80)
    system_prompt: str = Field(default='You are a helpful ThinkBro assistant.', min_length=1, max_length=4000)
    model: str | None = Field(default=None, min_length=1, max_length=120)
    temperature: float = Field(default=0.7, ge=0, le=2)

    @field_validator('name', 'system_prompt', 'model')
    @classmethod
    def nonblank(cls, value):
        if value is not None and not value.strip():
            raise ValueError('Field cannot be blank')
        return value


class BotPatch(StrictModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    system_prompt: str | None = Field(default=None, min_length=1, max_length=4000)
    model: str | None = Field(default=None, min_length=1, max_length=120)
    temperature: float | None = Field(default=None, ge=0, le=2)

    @field_validator('name', 'system_prompt', 'model')
    @classmethod
    def nonblank(cls, value):
        if value is not None and not value.strip():
            raise ValueError('Field cannot be blank')
        return value

    @model_validator(mode='after')
    def no_null_changes(self):
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError('Bot fields cannot be null')
        return self


class BotOut(StrictModel):
    model_config = ConfigDict(extra='forbid', from_attributes=True)
    id: uuid.UUID
    name: str
    system_prompt: str
    model: str
    temperature: float
    created_at: datetime


class ChatIn(StrictModel):
    content: str = Field(min_length=1, max_length=12000)

    @field_validator('content')
    @classmethod
    def nonblank(cls, value):
        if not value.strip():
            raise ValueError('Message cannot be blank')
        return value


class ChatOut(StrictModel):
    bot_id: uuid.UUID
    reply: str
