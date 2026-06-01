"""Basic smoke tests"""


def test_imports():
    """Test that core modules can be imported"""
    from app import create_app
    from app.services.badges_service import get_user_badges, check_and_award_badges
    assert create_app is not None
    assert get_user_badges is not None
    assert check_and_award_badges is not None


def test_math_works():
    """Sanity check that pytest is running"""
    assert 1 + 1 == 2