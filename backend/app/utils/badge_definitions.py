from typing import List
from ..schemas.badges import Badge

BADGES: List[Badge] = [
   
    Badge(
        id="consistency_5_w",
        name="Work Novice",
        category="consistency",
        description="Completed 5 activities in work category",
        threshold=5,
        tier="bronze"
    ),
    
    Badge(
        id="consistency_10_w",
        name="Work Expert",
        category="consistency",
        description="Completed 10 activities in work category",
        threshold=10,
        tier="silver"
    ),
    
    Badge(
        id="consistency_50_w",
        name="Work Guru",
        category="consistency",
        description="Completed 50 activities in work category",
        threshold=50,
        tier="gold"
    ),
    Badge(
        id="consistency_5_p",
        name="Personal Novice",
        category="consistency",
        description="Completed 5 activities in personal category",
        threshold=5,
        tier="bronze"
    ),
    Badge(
        id="consistency_10_p",
        name="Personal Expert",
        category="consistency",
        description="Completed 10 activities in personal category",
        threshold=10,
        tier="silver"
    ),
    Badge(
        id="consistency_50_p",
        name="Personal Guru",
        category="consistency",
        description="Completed 50 activities in personal category",
        threshold=50,
        tier="gold"
    ),

    # Balance badges (simplified)
    Badge(
        id="balance_5_all",
        name="Balance Beginner",
        category="balance",
        description="Completed 5 tasks across all categories",
        threshold=5,
        tier="bronze"
    ),
    Badge(
        id="balance_20_all",
        name="Balance Pro",
        category="balance",
        description="Completed 20 tasks across all categories",
        threshold=20,
        tier="silver"
    ),
    Badge(
        id="balance_50_all",
        name="Balance Master",
        category="balance",
        description="Completed 50 tasks across all categories",
        threshold=50,
        tier="gold"
    ),

    # Momentum badges (time-based)
    Badge(
        id="momentum_streak_2days",
        name="Momentum Starter",
        category="momentum",
        description="Completed at least 1 task in both categories on 2 consecutive days",
        tier="bronze"
    ),
    Badge(
        id="momentum_bounce_back",
        name="Bounce Back",
        category="momentum",
        description="After missing a day, completed tasks in both categories the next day",
        tier="silver"
    ),
    Badge(
        id="momentum_streak_7days",
        name="Momentum Master",
        category="momentum",
        description="Completed at least 1 task in both categories for 7 consecutive days",
        tier="gold"
    ),
]
