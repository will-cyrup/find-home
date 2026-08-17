from dataclasses import dataclass
from statistics import mean

from ..models import MissionAnalytics


@dataclass
class LearnerProfile:
    learner_name: str

    missions_completed: int

    average_attempts: float

    average_planning_time: float

    average_completion_time: float

    average_efficiency: float

    average_hints: float

    sequencing_score: float

    sequencing_stars: int

    confidence: str

    recommendation: str


def build_learner_profile(
        learner_name,
):
    missions = (
        MissionAnalytics.objects
        .filter(
            learner_name=learner_name
        )
        .order_by("created_at")
    )

    if not missions.exists():
        return None

    completed = missions.filter(
        completed=True
    )

    attempts = [
        m.attempts
        for m in completed
    ]

    planning = [
        m.planning_time_seconds
        for m in completed
        if m.planning_time_seconds
    ]

    completion = [
        m.total_time_seconds
        for m in completed
    ]

    efficiency = [
        float(
            m.efficiency_percent or 0
        )
        for m in completed
    ]

    hints = [
        m.hints_used
        for m in completed
    ]

    sequencing = [
        float(
            getattr(
                m,
                "sequencing_score",
                0,
            )
        )
        for m in completed
    ]

    avg_score = mean(
        sequencing
    ) if sequencing else 0

    if avg_score >= 90:

        confidence = "High"

        recommendation = (
            "Ready for Turning"
        )

        stars = 5

    elif avg_score >= 75:

        confidence = "Good"

        recommendation = (
            "More independent sequencing"
        )

        stars = 4

    elif avg_score >= 60:

        confidence = "Developing"

        recommendation = (
            "Practise longer sequences"
        )

        stars = 3

    elif avg_score >= 40:

        confidence = "Emerging"

        recommendation = (
            "Teacher guided sequencing"
        )

        stars = 2

    else:

        confidence = "Beginning"

        recommendation = (
            "Return to basic sequencing"
        )

        stars = 1

        return LearnerProfile(

            learner_name=learner_name,

            missions_completed=completed.count(),

            average_attempts=round(
                mean(attempts),
                2,
            ),

            average_planning_time=round(
                mean(planning),
                2,
            ) if planning else 0,

            average_completion_time=round(
                mean(completion),
                2,
            ),

            average_efficiency=round(
                mean(efficiency),
                2,
            ),

            average_hints=round(
                mean(hints),
                2,
            ),

            sequencing_score=round(
                avg_score,
                2,
            ),

            sequencing_stars=stars,

            confidence=confidence,

            recommendation=recommendation,
        )
