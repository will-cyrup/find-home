from .models import LearnerProfile


def active_player(request):
    if not request.user.is_authenticated:
        return {
            "active_player": {
                "name": "Explorer",
                "avatar_type": "girl",
                "current_level": 1,
                "total_stars": 0,
                "skin_tone": "tone_1",
            }
        }

    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user,
        defaults={
            "display_name": request.user.username,
            "avatar_type": "girl",
            "current_level": 1,
            "total_stars": 0,
            "skin_tone": "tone_1",
        }
    )

    display_name = profile.display_name or request.user.username

    return {
        "profile": profile,
        "active_player": {
            "name": display_name,
            "avatar_type": profile.avatar_type or "girl",
            "current_level": profile.current_level or 1,
            "total_stars": profile.total_stars or 0,
            "skin_tone": profile.skin_tone or "tone_1",
        }
    }
