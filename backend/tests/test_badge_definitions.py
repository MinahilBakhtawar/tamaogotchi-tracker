"""Test badge definitions"""
from app.utils.badge_definitions import BADGES


def test_badges_exist():
    """Test that badges are defined"""
    assert len(BADGES) > 0


def test_all_badges_have_required_fields():
    """Test that all badges have required properties"""
    for badge in BADGES:
        assert badge.id
        assert badge.name
        assert badge.category in ["consistency", "balance", "momentum"]
        assert badge.tier in ["bronze", "silver", "gold"]
        assert badge.description


def test_consistency_badges_have_thresholds():
    """Test that consistency badges have thresholds"""
    consistency_badges = [b for b in BADGES if b.category == "consistency"]
    assert len(consistency_badges) > 0
    for badge in consistency_badges:
        assert badge.threshold > 0


def test_no_duplicate_badge_ids():
    """Test that badge IDs are unique"""
    badge_ids = [b.id for b in BADGES]
    assert len(badge_ids) == len(set(badge_ids))