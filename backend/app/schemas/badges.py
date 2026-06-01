from pydantic import BaseModel
from typing import Optional, Literal

class Badge(BaseModel):
    id: str
    name: str
    category: Literal["consistency", "momentum", "balance"]
    description: str         
    threshold: Optional[int] = None  
    tier: Literal["bronze", "silver", "gold"] 



class UserBadge(BaseModel):
    """
    Represents a badge earned by a user.
    """
    badge_id: str      
    earned_at: str      
    progress: Optional[int] = None

