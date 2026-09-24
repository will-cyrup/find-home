from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class LearnerProfile(models.Model):
    AVATAR_CHOICES = [
        ("boy", "Boy"),
        ("girl", "Girl"),
    ]

    SKIN_TONE_CHOICES = [
        ("tone_1", "Tone 1"),
        ("tone_2", "Tone 2"),
        ("tone_3", "Tone 3"),
        ("tone_4", "Tone 4"),
        ("tone_5", "Tone 5"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="learner_profile")
    display_name = models.CharField(max_length=50, blank=True)
    avatar_type = models.CharField(max_length=20, choices=AVATAR_CHOICES, blank=True)
    skin_tone = models.CharField(max_length=20, choices=SKIN_TONE_CHOICES, blank=True)
    onboarding_completed = models.BooleanField(default=False)
    current_level = models.PositiveSmallIntegerField(default=1)
    total_stars = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        name = self.display_name or self.user.username
        return f"{name}'s Profile"


class GameScore(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="game_scores")
    score = models.IntegerField(default=0)
    moves_used = models.IntegerField(default=0)
    level = models.PositiveSmallIntegerField(default=1)
    date_played = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - Level {self.level} - {self.score} pts"


class GameSession(models.Model):
    STAGE_CHOICES = [
        (1, "Stage 1"),
        (2, "Stage 2"),
        (3, "Stage 3"),
        (4, "Stage 4"),
        (5, "Stage 5"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="game_sessions")
    stage = models.PositiveSmallIntegerField(choices=STAGE_CHOICES, default=1)
    moves_sequence = models.TextField(
        blank=True,
        help_text="Comma-separated moves e.g. F,R,F,L"
    )
    moves_count = models.IntegerField(default=0)
    completed = models.BooleanField(default=False)
    success = models.BooleanField(default=False)
    time_taken_seconds = models.FloatField(default=0)
    date_played = models.DateTimeField(default=timezone.now)

    def __str__(self):
        status = "Complete" if self.completed or self.success else "Incomplete"
        return f"{self.user.username} - Stage {self.stage} - {self.moves_count} moves - {status}"


class AIInsight(models.Model):
    INSIGHT_TYPES = [
        ("sequencing", "Sequencing"),
        ("debugging", "Debugging"),
        ("efficiency", "Efficiency"),
        ("progress", "Progress"),
        ("support", "Support Needed"),
    ]

    session = models.OneToOneField(
        GameSession,
        on_delete=models.CASCADE,
        related_name="ai_insight"
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="ai_insights"
    )
    insight_type = models.CharField(
        max_length=30,
        choices=INSIGHT_TYPES,
        default="progress"
    )
    summary = models.TextField()
    recommendation = models.TextField(blank=True)
    confidence_score = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"AI Insight for {self.user.username} - {self.insight_type}"


class MissionAnalytics(models.Model):
    """
    Stores one completed or attempted Find Home mission session.

    This becomes the evidence layer used by:
    - the Teacher Dashboard;
    - Smart Billy;
    - adaptive difficulty;
    - learner progress recommendations.
    """

    INPUT_METHOD_CHOICES = [
        ("screen", "Screen Controls"),
        ("vision_coding", "Vision Coding"),
        ("touch", "Touchscreen"),
        ("whiteboard", "Interactive Whiteboard"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="mission_analytics",
        null=True,
        blank=True,
        db_index=True,
    )

    learner_name = models.CharField(
        max_length=120,
        db_index=True,
    )

    learner_avatar = models.CharField(
        max_length=20,
        blank=True,
    )

    stage = models.PositiveIntegerField(
        default=1,
    )

    level = models.PositiveIntegerField(
        default=1,
    )

    mission_id = models.CharField(
        max_length=80,
        db_index=True,
    )

    mission_title = models.CharField(
        max_length=120,
    )

    destination_name = models.CharField(
        max_length=120,
    )

    mission_type = models.CharField(
        max_length=30,
        default="learning",
        db_index=True,
    )

    starting_location = models.JSONField(
        default=dict,
        blank=True,
    )

    starting_orientation = models.CharField(
        max_length=20,
        blank=True,
    )

    route_constraints = models.JSONField(
        default=dict,
        blank=True,
    )

    available_commands = models.JSONField(
        default=list,
        blank=True,
    )

    transfer_probe = models.BooleanField(
        default=False,
    )

    assessment_skill = models.CharField(
        max_length=120,
        blank=True,
    )

    assessment_skill = models.CharField(
        max_length=120,
        blank=True,
    )

    teacher_focus = models.CharField(
        max_length=255,
        blank=True,
    )

    mission_started_at = models.DateTimeField()

    mission_completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    total_time_seconds = models.PositiveIntegerField(
        default=0,
    )

    planning_time_seconds = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    attempts = models.PositiveIntegerField(
        default=0,
    )

    successful_runs = models.PositiveIntegerField(
        default=0,
    )

    blocked_runs = models.PositiveIntegerField(
        default=0,
    )

    incomplete_runs = models.PositiveIntegerField(
        default=0,
    )

    hints_used = models.PositiveIntegerField(
        default=0,
    )

    replays = models.PositiveIntegerField(
        default=0,
    )

    resets = models.PositiveIntegerField(
        default=0,
    )

    undos = models.PositiveIntegerField(
        default=0,
    )

    commands_used = models.PositiveIntegerField(
        default=0,
    )

    shortest_known_solution = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    efficiency_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
    )

    coins_collected = models.PositiveIntegerField(
        default=0,
    )

    input_method = models.CharField(
        max_length=30,
        choices=INPUT_METHOD_CHOICES,
        default="screen",
    )

    used_vision_coding = models.BooleanField(
        default=False,
    )

    completed = models.BooleanField(
        default=False,
    )

    direction_choices = models.JSONField(
        default=list,
        blank=True,
    )

    command_plans = models.JSONField(
        default=list,
        blank=True,
    )

    final_commands = models.JSONField(
        default=list,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = [
            "-created_at",
        ]

        indexes = [
            models.Index(
                fields=[
                    "learner_name",
                    "mission_id",
                ]
            ),
            models.Index(
                fields=[
                    "stage",
                    "level",
                ]
            ),
            models.Index(
                fields=[
                    "completed",
                    "created_at",
                ]
            ),
        ]

        verbose_name = "Mission Analytics Record"
        verbose_name_plural = "Mission Analytics Records"

    def __str__(self):
        status = (
            "Completed"
            if self.completed
            else "Attempted"
        )

        return (
            f"{self.learner_name} — "
            f"{self.destination_name} — "
            f"{status}"
        )


class AdaptiveEvent(models.Model):
    """
    Traceable record of a Cyrup adaptive-learning decision.

    MissionAnalytics records what the learner did.
    AdaptiveEvent records why CLIP permitted a change to the
    learning experience and what happened after that change.
    """

    ADAPTATION_TYPE_CHOICES = [
        ("alternative_route", "Alternative Route"),
        ("starting_orientation", "Starting Orientation"),
        ("block_limit", "Block Limit"),
        ("repeat_required", "Repeat Required"),
        ("obstacle_change", "Obstacle Change"),
        ("reduced_scaffolding", "Reduced Scaffolding"),
    ]

    STATUS_CHOICES = [
        ("not_eligible", "Not Eligible"),
        ("eligible", "Eligible"),
        ("presented", "Presented"),
        ("completed", "Completed"),
        ("not_completed", "Not Completed"),
    ]

    # ---------------------------------------------------------
    # LEARNER
    # ---------------------------------------------------------

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="adaptive_events",
        db_index=True,
    )

    # ---------------------------------------------------------
    # TRIGGERING EVIDENCE
    # ---------------------------------------------------------

    triggering_evidence = models.ManyToManyField(
        MissionAnalytics,
        related_name="triggered_adaptive_events",
        blank=True,
    )

    # ---------------------------------------------------------
    # CLIP DECISION TRACE
    # ---------------------------------------------------------

    observation = models.TextField()

    interpretation = models.TextField()

    threshold_code = models.CharField(
        max_length=80,
    )

    threshold_met = models.BooleanField(
        default=False,
    )

    # ---------------------------------------------------------
    # GOVERNED AI ENRICHMENT
    # ---------------------------------------------------------

    ai_interpretation = models.TextField(
        blank=True,
    )

    ai_reasoning = models.TextField(
        blank=True,
    )

    # ---------------------------------------------------------
    # PERMITTED ADAPTATION
    # ---------------------------------------------------------

    adaptation_type = models.CharField(
        max_length=40,
        choices=ADAPTATION_TYPE_CHOICES,
    )

    variable_changed = models.CharField(
        max_length=80,
    )

    educational_purpose = models.TextField()

    adaptation_config = models.JSONField(
        default=dict,
        blank=True,
    )

    # ---------------------------------------------------------
    # ADAPTIVE MISSION
    # ---------------------------------------------------------

    source_mission_id = models.CharField(
        max_length=80,
        blank=True,
    )

    adaptive_mission_id = models.CharField(
        max_length=80,
        blank=True,
    )

    resulting_evidence = models.ForeignKey(
        MissionAnalytics,
        on_delete=models.SET_NULL,
        related_name="result_of_adaptive_events",
        null=True,
        blank=True,
    )

    # ---------------------------------------------------------
    # OUTCOME
    # ---------------------------------------------------------

    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="eligible",
        db_index=True,
    )

    outcome_summary = models.TextField(
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["user", "created_at"],
            ),
            models.Index(
                fields=["adaptation_type", "status"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.user.username} | "
            f"{self.adaptation_type} | "
            f"{self.status}"
        )
