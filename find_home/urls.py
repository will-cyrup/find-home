from django.urls import path
from . import views

urlpatterns = [

    # ------------------- Public Pages -------------------

    path('', views.welcome, name='welcome'),
    path('home/', views.home, name='home'),

    # ------------------- Authentication -------------------

    path('register/', views.register_view, name='register'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),

    # ------------------- Learner Onboarding/Profile -------------------

    path('onboarding/', views.onboarding, name='onboarding'),
    path('welcome-player/', views.welcome_player, name='welcome_player'),
    path('profile/', views.learner_profile, name='learner_profile'),

    # ------------------- Gameplay -------------------

    path('adventure-map/', views.adventure_map, name='adventure_map'),
    path('game/', views.game, name='game'),
    path('game2/', views.game2, name='game2'),
    path('game3/', views.game_stage3, name='game3'),
    path('ar-mode/', views.ar_mode, name='ar_mode'),
    path(
        "api/billy/voice/",
        views.billy_voice,
        name="billy_voice",
    ),

    # ------------------- Scores & Sessions -------------------

    path('leaderboard/', views.leaderboard, name='leaderboard'),
    path('save-score/', views.save_score, name='save_score'),
    path('save-game-session/', views.save_game_session, name='save_game_session'),

    # ------------------- Teacher Dashboard -------------------

    path('teacher-dashboard/', views.teacher_dashboard, name='teacher_dashboard'),

    path(
        'teacher-analytics/',
        views.teacher_analytics,
        name='teacher_analytics',
    ),

    path(
        "teacher/learners/<int:user_id>/",
        views.teacher_learner_profile,
        name="teacher_learner_profile",
    ),

    path(
        "teacher/learners/<int:user_id>/live/",
        views.teacher_learner_live_data,
        name="teacher_learner_live_data",
    ),

    # ---------------------Vision Sequence------------

    path(
        "api/vision-blocks/sequence/",
        views.vision_blocks_sequence,
        name="vision_blocks_sequence",
    ),
]
