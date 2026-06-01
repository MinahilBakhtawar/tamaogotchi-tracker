from pydantic import BaseModel, Field
from typing import Optional


class Streak(BaseModel):
    current: int = 0
    best: int = 0


class Equipped(BaseModel):
    head: Optional[str] = None
    neck: Optional[str] = None
    back: Optional[str] = None


class Category(BaseModel):
    baseHealth: float
    asOf: str  # ISO


class Categories(BaseModel):
    work: Category
    personal: Category


class UserDoc(BaseModel):
    displayName: str
    level: int = Field(ge=0)
    xp: int = Field(ge=0)
    streak: Streak
    equipped: Equipped
    categories: Categories
    createdAt: str
    updatedAt: str


class UserUpdate(BaseModel):
    displayName: Optional[str] = None
    level: Optional[int] = Field(default=None, ge=0)
    xp: Optional[int] = Field(default=None, ge=0)
    streak: Optional[Streak] = None
    equipped: Optional[Equipped] = None
    categories: Optional[Categories] = None
    updatedAt: Optional[str] = None
