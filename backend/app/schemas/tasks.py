from pydantic import BaseModel, Field, field_validator
from typing import Optional, Literal
import re

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")  # YYYY-MM-DD


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    notes: Optional[str] = None
    status: Literal["pending", "completed"] = "pending"
    category: Literal["work", "personal"]
    dueAt: str
    scheduleId: Optional[str] = None
    xpAmount: int = Field(ge=0)
    createdAt: str
    updatedAt: str
    # task recurring
    isRecurring: Optional[bool] = False
    recurrence: Optional[str] = None
    recurrenceInterval: Optional[int] = 1
    isPublic: Optional[bool] = False

    @field_validator("dueAt")
    @classmethod
    def _date_fmt(cls, v: str) -> str:
        if not DATE_RE.match(v):
            raise ValueError("dueAt must be YYYY-MM-DD")
        return v


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    notes: Optional[str] = None
    status: Optional[Literal["pending", "completed"]] = None
    category: Optional[Literal["work", "personal"]] = None
    dueAt: Optional[str] = None
    scheduleId: Optional[str] = None
    xpAmount: Optional[int] = Field(default=None, ge=0)
    updatedAt: Optional[str] = None
    # task recurring
    isRecurring: Optional[bool] = None
    recurrence: Optional[str] = None
    recurrenceInterval: Optional[int] = None
    isPublic: Optional[bool] = None

    @field_validator("dueAt")
    @classmethod
    def _date_fmt(cls, v: str | None) -> str | None:
        if v and not DATE_RE.match(v):
            raise ValueError("dueAt must be YYYY-MM-DD")
        return v
