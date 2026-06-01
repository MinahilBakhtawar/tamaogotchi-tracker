from typing import List, Dict, Any
from datetime import datetime, timedelta
from collections import defaultdict
from ..firebase import get_db
from ..utils.badge_definitions import BADGES


def get_user_badges(user_id: str) -> List[Dict]:
    """Get all badges for a user with unlocked status"""
    db = get_db()
    user_ref = db.collection("users").document(user_id)
    user_doc = user_ref.get()
    
    unlocked_badges = user_doc.to_dict().get("unlockedBadges", []) if user_doc.exists else []
    
    # Return all badges with unlocked status
    return [
        {
            "id": badge.id,
            "name": badge.name,
            "category": badge.category,
            "description": badge.description,
            "threshold": badge.threshold if hasattr(badge, 'threshold') else None,
            "tier": badge.tier,
            "unlocked": badge.id in unlocked_badges
        }
        for badge in BADGES
    ]


def check_and_award_badges(user_id: str) -> List[Dict]:
    """
    Fetch all user tasks, check completion counts, and unlock badges.
    Returns list of newly unlocked badge info.
    """
    db = get_db()
    
    # Fetch all tasks for the user
    tasks_ref = db.collection("users").document(user_id).collection("tasks")
    tasks = []
    for doc in tasks_ref.stream():
        task_data = doc.to_dict()
        task_data["id"] = doc.id
        tasks.append(task_data)
    
    # Get current unlocked badges
    user_ref = db.collection("users").document(user_id)
    user_doc = user_ref.get()
    unlocked_badges = user_doc.to_dict().get("unlockedBadges", []) if user_doc.exists else []
    
    # Filter completed tasks
    completed_tasks = [t for t in tasks if t.get("status") == "completed"]
    
    # Count completed tasks by category
    work_completed = sum(1 for t in completed_tasks if t.get("category") == "work")
    personal_completed = sum(1 for t in completed_tasks if t.get("category") == "personal")
    total_completed = len(completed_tasks)
    
    # Group completed tasks by date for momentum badges
    tasks_by_date = defaultdict(lambda: {"work": False, "personal": False})
    for task in completed_tasks:
        completed_at = task.get("completedAt")
        if completed_at:
            try:
                # Parse ISO date and extract just the date part
                date_str = datetime.fromisoformat(completed_at.replace('Z', '+00:00')).date().isoformat()
                category = task.get("category")
                if category in ["work", "personal"]:
                    tasks_by_date[date_str][category] = True
            except Exception:
                continue
    
    # Calculate streaks and bounce-back
    sorted_dates = sorted(tasks_by_date.keys())
    max_streak = 0
    current_streak = 0
    bounce_back_achieved = False
    
    if sorted_dates:
        prev_date = None
        missed_yesterday = False
        
        for date_str in sorted_dates:
            date = datetime.fromisoformat(date_str).date()
            both_categories = tasks_by_date[date_str]["work"] and tasks_by_date[date_str]["personal"]
            
            if prev_date is None:
                # First date
                if both_categories:
                    current_streak = 1
            else:
                # Check if consecutive day
                if date == prev_date + timedelta(days=1):
                    if both_categories:
                        current_streak += 1
                        # Check bounce back: missed yesterday but completed both today
                        if missed_yesterday:
                            bounce_back_achieved = True
                    else:
                        max_streak = max(max_streak, current_streak)
                        current_streak = 0
                else:
                    # Gap detected
                    max_streak = max(max_streak, current_streak)
                    current_streak = 1 if both_categories else 0
                    # Check if there was a 1-day gap for bounce back
                    if date == prev_date + timedelta(days=2) and both_categories:
                        bounce_back_achieved = True
            
            # Track if we missed yesterday for bounce back
            if prev_date and date == prev_date + timedelta(days=1):
                missed_yesterday = not both_categories
            
            prev_date = date
        
        max_streak = max(max_streak, current_streak)
    
    newly_unlocked = []
    
    # Check each badge
    for badge in BADGES:
        # Skip if already unlocked
        if badge.id in unlocked_badges:
            continue
        
        unlocked = False
        
        # Consistency badges
        if badge.category == "consistency":
            if badge.id.endswith("_w") and work_completed >= badge.threshold:
                unlocked = True
            elif badge.id.endswith("_p") and personal_completed >= badge.threshold:
                unlocked = True
        
        # Balance badges (total across all categories)
        elif badge.category == "balance":
            if badge.id.startswith("balance_") and total_completed >= badge.threshold:
                unlocked = True
        
        # Momentum badges (streak-based)
        elif badge.category == "momentum":
            if badge.id == "momentum_streak_2days" and max_streak >= 2:
                unlocked = True
            elif badge.id == "momentum_bounce_back" and bounce_back_achieved:
                unlocked = True
            elif badge.id == "momentum_streak_7days" and max_streak >= 7:
                unlocked = True
        
        if unlocked:
            unlocked_badges.append(badge.id)
            newly_unlocked.append({
                "id": badge.id,
                "name": badge.name,
                "description": badge.description,
                "tier": badge.tier
            })
        
    
    # Update user document with new unlocked badges
    if newly_unlocked:
        user_ref.update({"unlockedBadges": unlocked_badges})
    
    return newly_unlocked