from typing import Any

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncDate

from ..models import (
    AIInsight,
    GameSession,
    LearnerProfile,
)
from .learning_intelligence import build_evidence_record

from .educational_interpretation import (
    build_educational_interpretations,
)

from .learning_journey import build_learning_journey

from .adaptive_learning import (
    build_adaptive_plan,
    build_learner_state,
    build_teaching_plan,
)

from .billy_ai import (
    build_billy_ai_guidance,
)

from .teaching_schemes import get_teaching_scheme


def get_recent_sessions():
    """
    Return learner game sessions with their associated user records.

    The dashboard currently displays all recorded sessions, ordered from
    newest to oldest.
    """

    return (
        GameSession.objects
        .select_related("user")
        .order_by("-date_played")
    )


def get_daily_session_statistics():
    """
    Group learner sessions by learner and date.

    Each record includes participation, successful completion,
    average planning length and average completion time.
    """

    statistics = list(
        GameSession.objects
        .annotate(
            date=TruncDate("date_played")
        )
        .values(
            "user__id",
            "user__username",
            "date",
        )
        .annotate(
            total_sessions=Count("id"),
            successful_sessions=Count(
                "id",
                filter=Q(success=True),
            ),
            avg_moves=Avg("moves_count"),
            avg_time=Avg("time_taken_seconds"),
        )
        .order_by(
            "-date",
            "user__username",
        )
    )

    for row in statistics:
        total_sessions = row["total_sessions"] or 0
        successful_sessions = (
                row["successful_sessions"] or 0
        )

        row["success_rate"] = (
            round(
                successful_sessions
                / total_sessions
                * 100,
                1,
            )
            if total_sessions
            else 0.0
        )

        if row["success_rate"] >= 75:
            row["learning_state"] = "Ready for Challenge"
            row["state_code"] = "strong"

        elif row["success_rate"] >= 45:
            row["learning_state"] = "Building Consistency"
            row["state_code"] = "developing"

        else:
            row["learning_state"] = "Review Recommended"
            row["state_code"] = "support"

    return statistics


def get_weekly_learning_trend():
    """
    Build a seven-day classroom evidence trend.

    Session columns are normalised against the busiest recorded day.
    Success remains a true percentage from 0 to 100.
    """

    weekly_rows = list(
        GameSession.objects
        .annotate(
            date=TruncDate("date_played")
        )
        .values("date")
        .annotate(
            sessions=Count("id"),
            successful=Count(
                "id",
                filter=Q(success=True),
            ),
            avg_moves=Avg("moves_count"),
            avg_time=Avg("time_taken_seconds"),
        )
        .order_by("-date")[:7]
    )

    weekly_rows.reverse()

    maximum_sessions = max(
        (
            row["sessions"] or 0
            for row in weekly_rows
        ),
        default=0,
    )

    trend = []

    for row in weekly_rows:
        sessions = row["sessions"] or 0
        successful = row["successful"] or 0

        success_rate = (
            round(
                successful
                / sessions
                * 100,
                1,
            )
            if sessions
            else 0.0
        )

        session_height = (
            round(
                sessions
                / maximum_sessions
                * 100,
                1,
            )
            if maximum_sessions
            else 0.0
        )

        trend.append(
            {
                "date": row["date"],
                "day": row["date"].strftime("%a"),
                "date_label": row["date"].strftime("%d %b"),
                "sessions": sessions,
                "successful": successful,
                "success_rate": success_rate,
                "session_height": session_height,
                "avg_moves": round(
                    row["avg_moves"] or 0,
                    1,
                ),
                "avg_time": round(
                    row["avg_time"] or 0,
                    1,
                ),
            }
        )

    return trend


def build_weekly_learning_summary(
        weekly_trend: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Summarise the current weekly evidence for teacher interpretation.
    """

    if not weekly_trend:
        return {
            "total_sessions": 0,
            "average_success": 0.0,
            "average_moves": 0.0,
            "average_time": 0.0,
            "busiest_day": "No activity",
            "busiest_day_sessions": 0,
        }

    total_sessions = sum(
        row["sessions"]
        for row in weekly_trend
    )

    total_successful = sum(
        row["successful"]
        for row in weekly_trend
    )

    weighted_moves = sum(
        row["avg_moves"] * row["sessions"]
        for row in weekly_trend
    )

    weighted_time = sum(
        row["avg_time"] * row["sessions"]
        for row in weekly_trend
    )

    busiest_day = max(
        weekly_trend,
        key=lambda row: row["sessions"],
    )

    return {
        "total_sessions": total_sessions,
        "average_success": (
            round(
                total_successful
                / total_sessions
                * 100,
                1,
            )
            if total_sessions
            else 0.0
        ),
        "average_moves": (
            round(
                weighted_moves / total_sessions,
                1,
            )
            if total_sessions
            else 0.0
        ),
        "average_time": (
            round(
                weighted_time / total_sessions,
                1,
            )
            if total_sessions
            else 0.0
        ),
        "busiest_day": busiest_day["day"],
        "busiest_day_sessions": busiest_day["sessions"],
    }


def build_success_distribution(
        learner_records: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Summarise learner progress states across the current class.
    """

    total_learners = len(learner_records)

    ready_count = sum(
        1
        for learner in learner_records
        if learner["status_code"] == "progressing"
    )

    developing_count = sum(
        1
        for learner in learner_records
        if learner["status_code"] == "developing"
    )

    support_count = sum(
        1
        for learner in learner_records
        if learner["status_code"] == "needs-support"
    )

    not_started_count = sum(
        1
        for learner in learner_records
        if learner["status_code"] == "not-started"
    )

    def percentage(value: int) -> float:
        if total_learners == 0:
            return 0.0

        return round(
            value / total_learners * 100,
            1,
        )

    return {
        "total_learners": total_learners,
        "ready_count": ready_count,
        "ready_percentage": percentage(ready_count),
        "developing_count": developing_count,
        "developing_percentage": percentage(developing_count),
        "support_count": support_count,
        "support_percentage": percentage(support_count),
        "not_started_count": not_started_count,
        "not_started_percentage": percentage(not_started_count),
    }


def build_planning_efficiency(
        sessions: list,
) -> dict[str, Any]:
    """
    Analyse the command length of successful learner plans.

    Efficient plans use five or fewer commands.
    Developing plans use six to eight commands.
    Extended plans use nine or more commands.
    """

    successful_sessions = [
        session
        for session in sessions
        if session.success
    ]

    total_successful = len(successful_sessions)

    efficient_count = sum(
        1
        for session in successful_sessions
        if session.moves_count <= 5
    )

    developing_count = sum(
        1
        for session in successful_sessions
        if 6 <= session.moves_count <= 8
    )

    extended_count = sum(
        1
        for session in successful_sessions
        if session.moves_count >= 9
    )

    average_plan = 0.0
    shortest_plan = 0
    longest_plan = 0

    if successful_sessions:
        move_counts = [
            session.moves_count
            for session in successful_sessions
        ]

        average_plan = round(
            sum(move_counts) / total_successful,
            1,
        )

        shortest_plan = min(move_counts)
        longest_plan = max(move_counts)

    def percentage(value: int) -> float:
        if total_successful == 0:
            return 0.0

        return round(
            value / total_successful * 100,
            1,
        )

    return {
        "total_successful": total_successful,
        "efficient_count": efficient_count,
        "efficient_percentage": percentage(efficient_count),
        "developing_count": developing_count,
        "developing_percentage": percentage(developing_count),
        "extended_count": extended_count,
        "extended_percentage": percentage(extended_count),
        "average_plan": average_plan,
        "shortest_plan": shortest_plan,
        "longest_plan": longest_plan,
    }


def build_time_on_task(
        sessions: list,
) -> dict[str, Any]:
    """
    Group session duration into concise classroom time bands.

    Quick sessions may indicate confidence or rushed interaction.
    Focused sessions represent the expected working range.
    Extended sessions may indicate persistence or support needs.
    """

    valid_sessions = [
        session
        for session in sessions
        if session.time_taken_seconds is not None
           and session.time_taken_seconds >= 0
    ]

    total_sessions = len(valid_sessions)

    quick_count = sum(
        1
        for session in valid_sessions
        if session.time_taken_seconds < 45
    )

    focused_count = sum(
        1
        for session in valid_sessions
        if 45 <= session.time_taken_seconds <= 120
    )

    extended_count = sum(
        1
        for session in valid_sessions
        if session.time_taken_seconds > 120
    )

    average_time = 0.0
    shortest_time = 0.0
    longest_time = 0.0

    if valid_sessions:
        recorded_times = [
            session.time_taken_seconds
            for session in valid_sessions
        ]

        average_time = round(
            sum(recorded_times) / total_sessions,
            1,
        )

        shortest_time = round(
            min(recorded_times),
            1,
        )

        longest_time = round(
            max(recorded_times),
            1,
        )

    def percentage(value: int) -> float:
        if total_sessions == 0:
            return 0.0

        return round(
            value / total_sessions * 100,
            1,
        )

    return {
        "total_sessions": total_sessions,
        "quick_count": quick_count,
        "quick_percentage": percentage(quick_count),
        "focused_count": focused_count,
        "focused_percentage": percentage(focused_count),
        "extended_count": extended_count,
        "extended_percentage": percentage(extended_count),
        "average_time": average_time,
        "shortest_time": shortest_time,
        "longest_time": longest_time,
    }


def build_destination_progress(
        sessions: list,
) -> list[dict[str, Any]]:
    """
    Summarise participation and completion by Find Home destination.
    """

    destination_names = {
        1: "Home",
        2: "Grandma",
        3: "Bus Stop",
        4: "Sarah",
        5: "Journey Complete",
    }

    progress = []

    for stage, destination_name in destination_names.items():
        destination_sessions = [
            session
            for session in sessions
            if session.stage == stage
        ]

        total_attempts = len(destination_sessions)

        successful_attempts = sum(
            1
            for session in destination_sessions
            if session.success
        )

        learner_count = len({
            session.user_id
            for session in destination_sessions
        })

        completion_rate = (
            round(
                successful_attempts
                / total_attempts
                * 100,
                1,
            )
            if total_attempts
            else 0.0
        )

        if total_attempts == 0:
            state_code = "not-started"
            state_label = "No evidence"

        elif completion_rate >= 75:
            state_code = "strong"
            state_label = "Strong completion"

        elif completion_rate >= 45:
            state_code = "developing"
            state_label = "Developing"

        else:
            state_code = "support"
            state_label = "Review opportunity"

        progress.append(
            {
                "stage": stage,
                "destination": destination_name,
                "total_attempts": total_attempts,
                "successful_attempts": successful_attempts,
                "learner_count": learner_count,
                "completion_rate": completion_rate,
                "state_code": state_code,
                "state_label": state_label,
            }
        )

    return progress


def build_computational_thinking_indicators(
        *,
        sessions: list,
        learner_records: list[dict[str, Any]],
        destination_progress: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """
    Build class-level computational-thinking indicators from
    evidence currently captured by Find Home.

    These indicators will later feed learner-state and adaptive
    decision engines. No unsupported skill is inferred here.
    """

    total_sessions = len(sessions)

    successful_sessions = [
        session
        for session in sessions
        if session.success
    ]

    successful_count = len(successful_sessions)

    sequencing_score = (
        round(
            successful_count
            / total_sessions
            * 100,
            1,
        )
        if total_sessions
        else 0.0
    )

    efficient_successes = sum(
        1
        for session in successful_sessions
        if session.moves_count is not None
        and session.moves_count <= 5
    )

    planning_score = (
        round(
            efficient_successes
            / successful_count
            * 100,
            1,
        )
        if successful_count
        else 0.0
    )

    sessions_by_user: dict[int, list] = {}

    for session in sessions:
        sessions_by_user.setdefault(
            session.user_id,
            [],
        ).append(session)

    learners_with_attempts = 0
    learners_showing_persistence = 0

    for learner_sessions in sessions_by_user.values():
        ordered_sessions = sorted(
            learner_sessions,
            key=lambda session: session.date_played,
        )

        if ordered_sessions:
            learners_with_attempts += 1

        failure_seen = False
        recovered_after_failure = False

        for session in ordered_sessions:
            if not session.success:
                failure_seen = True

            elif failure_seen:
                recovered_after_failure = True
                break

        if recovered_after_failure:
            learners_showing_persistence += 1

    persistence_score = (
        round(
            learners_showing_persistence
            / learners_with_attempts
            * 100,
            1,
        )
        if learners_with_attempts
        else 0.0
    )

    destinations_with_evidence = [
        destination
        for destination in destination_progress
        if destination["total_attempts"] > 0
    ]

    destinations_with_success = [
        destination
        for destination in destinations_with_evidence
        if destination["successful_attempts"] > 0
    ]

    transfer_score = (
        round(
            len(destinations_with_success)
            / len(destinations_with_evidence)
            * 100,
            1,
        )
        if destinations_with_evidence
        else 0.0
    )

    def build_indicator(
            *,
            code: str,
            title: str,
            score: float,
            evidence: str,
            adaptive_signal: str,
    ) -> dict[str, Any]:
        if score >= 75:
            state_code = "strong"
            state_label = "Strong evidence"

        elif score >= 45:
            state_code = "developing"
            state_label = "Developing evidence"

        else:
            state_code = "support"
            state_label = "Support opportunity"

        return {
            "code": code,
            "title": title,
            "score": score,
            "state_code": state_code,
            "state_label": state_label,
            "evidence": evidence,
            "adaptive_signal": adaptive_signal,
        }

    return [
        build_indicator(
            code="sequencing",
            title="Sequencing Success",
            score=sequencing_score,
            evidence=(
                f"{successful_count} of "
                f"{total_sessions} recorded missions were completed."
            ),
            adaptive_signal=(
                "Controls whether learners repeat sequencing practice "
                "or advance to more complex routes."
            ),
        ),
        build_indicator(
            code="planning",
            title="Planning Efficiency",
            score=planning_score,
            evidence=(
                f"{efficient_successes} of "
                f"{successful_count} successful plans used five "
                "commands or fewer."
            ),
            adaptive_signal=(
                "Influences route length, command limits and whether "
                "Billy asks the learner to find a shorter plan."
            ),
        ),
        build_indicator(
            code="persistence",
            title="Debugging Persistence",
            score=persistence_score,
            evidence=(
                f"{learners_showing_persistence} of "
                f"{learners_with_attempts} active learners succeeded "
                "after an earlier unsuccessful attempt."
            ),
            adaptive_signal=(
                "Influences hint timing and whether learners receive "
                "more independent debugging time."
            ),
        ),
        build_indicator(
            code="transfer",
            title="Journey Transfer",
            score=transfer_score,
            evidence=(
                f"Successful completion appears across "
                f"{len(destinations_with_success)} of "
                f"{len(destinations_with_evidence)} destinations "
                "with recorded evidence."
            ),
            adaptive_signal=(
                "Influences progression to new destinations and the "
                "introduction of unfamiliar route structures."
            ),
        ),
    ]


def build_classroom_insight(
        *,
        indicators: list[dict[str, Any]],
        planning_efficiency: dict[str, Any],
        time_on_task: dict[str, Any],
        destination_progress: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Fuse multiple classroom evidence signals into one explainable
    educational insight.

    The output keeps four layers separate:

    1. Evidence
    2. Observation
    3. Interpretation
    4. Suggested next learning experience

    No AI reasoning occurs here. AI may later communicate this
    structured result without changing its meaning.
    """

    indicator_lookup = {
        indicator["code"]: indicator
        for indicator in indicators
    }

    sequencing = indicator_lookup.get("sequencing")
    planning = indicator_lookup.get("planning")
    persistence = indicator_lookup.get("persistence")
    transfer = indicator_lookup.get("transfer")

    sequencing_score = (
        sequencing["score"]
        if sequencing
        else 0.0
    )

    planning_score = (
        planning["score"]
        if planning
        else 0.0
    )

    persistence_score = (
        persistence["score"]
        if persistence
        else 0.0
    )

    transfer_score = (
        transfer["score"]
        if transfer
        else 0.0
    )

    extended_time_percentage = (
        time_on_task.get(
            "extended_percentage",
            0.0,
        )
    )

    recorded_session_count = (
        time_on_task.get(
            "total_sessions",
            0,
        )
    )

    destinations_with_evidence = [
        destination
        for destination in destination_progress
        if destination["total_attempts"] > 0
    ]

    support_destinations = [
        destination
        for destination in destinations_with_evidence
        if destination["state_code"] == "support"
    ]

    developing_destinations = [
        destination
        for destination in destinations_with_evidence
        if destination["state_code"] == "developing"
    ]

    evidence = []
    observation = ""
    interpretation = ""
    next_experience = ""
    adaptive_focus = ""
    confidence_code = "limited"
    confidence_label = "Limited evidence"

    if recorded_session_count == 0:
        return {
            "state_code": "waiting",
            "state_label": "Waiting for evidence",
            "observation": (
                "There is not yet enough recorded classroom activity "
                "to identify a reliable learning pattern."
            ),
            "evidence": [
                "No completed gameplay sessions are currently available.",
            ],
            "interpretation": (
                "No educational interpretation should be made until "
                "learner interactions have been recorded."
            ),
            "next_experience": (
                "Allow learners to complete their first Find Home "
                "missions before adapting the classroom experience."
            ),
            "adaptive_focus": "Collect baseline evidence",
            "confidence_code": "limited",
            "confidence_label": "Limited evidence",
        }

    if (
            sequencing_score >= 75
            and planning_score < 70
    ):
        evidence = [
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
            (
                f"Planning Efficiency is "
                f"{planning_score:.1f}%."
            ),
        ]

        observation = (
            "Learners are frequently reaching their destinations, "
            "but many successful solutions use more commands than "
            "the current efficiency target."
        )

        interpretation = (
            "The evidence suggests that learners can arrange commands "
            "in a workable sequence but may not yet be consistently "
            "comparing or optimising different solutions."
        )

        next_experience = (
            "Present another route using the same command set and ask "
            "learners to discover whether the destination can be "
            "reached with fewer commands."
        )

        adaptive_focus = "Planning efficiency"

    elif (
            sequencing_score < 45
            and extended_time_percentage >= 30
    ):
        evidence = [
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
            (
                f"{extended_time_percentage:.1f}% of recorded sessions "
                "lasted longer than 120 seconds."
            ),
        ]

        if support_destinations:
            destination_names = ", ".join(
                destination["destination"]
                for destination in support_destinations
            )

            evidence.append(
                f"Support-level completion evidence appears at "
                f"{destination_names}."
            )

        observation = (
            "Learners are taking extended time while successful "
            "mission completion remains limited."
        )

        interpretation = (
            "The combined evidence suggests that the current routes "
            "may require more planning support before additional "
            "complexity is introduced."
        )

        next_experience = (
            "Keep the same sequencing objective, reduce the next route "
            "by one movement, and model the first planning decision "
            "with Billy before independent execution."
        )

        adaptive_focus = "Guided sequencing"

    elif (
            sequencing_score >= 75
            and planning_score >= 75
            and transfer_score >= 70
    ):
        evidence = [
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
            (
                f"Planning Efficiency is "
                f"{planning_score:.1f}%."
            ),
            (
                f"Journey Transfer is "
                f"{transfer_score:.1f}%."
            ),
        ]

        observation = (
            "Learners are completing missions successfully, using "
            "concise plans and applying those behaviours across "
            "multiple destinations."
        )

        interpretation = (
            "The combined evidence suggests readiness to apply the "
            "same computational-thinking skills to a less familiar "
            "route structure."
        )

        next_experience = (
            "Keep the command vocabulary unchanged and introduce one "
            "new route variation, such as an additional turn or a "
            "different starting direction."
        )

        adaptive_focus = "Transfer and extension"

    elif (
            persistence_score >= 60
            and sequencing_score >= 45
    ):
        evidence = [
            (
                f"Debugging Persistence is "
                f"{persistence_score:.1f}%."
            ),
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
        ]

        observation = (
            "A meaningful proportion of learners succeed after an "
            "earlier unsuccessful attempt."
        )

        interpretation = (
            "The evidence suggests that learners are benefiting from "
            "retrying and adjusting their plans rather than requiring "
            "immediate intervention."
        )

        next_experience = (
            "Maintain the current route complexity and allow one "
            "independent retry before Billy offers a planning hint."
        )

        adaptive_focus = "Independent debugging"

    elif support_destinations:
        destination_names = ", ".join(
            destination["destination"]
            for destination in support_destinations
        )

        evidence = [
            (
                f"Support-level completion evidence appears at "
                f"{destination_names}."
            ),
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
        ]

        observation = (
            "Mission completion becomes less consistent at one or "
            "more points in the learning journey."
        )

        interpretation = (
            "The evidence suggests that learners may benefit from "
            "consolidating the current destination before progressing."
        )

        next_experience = (
            "Repeat the current learning objective using a different "
            "route layout while keeping route length and command "
            "vocabulary unchanged."
        )

        adaptive_focus = "Journey consolidation"

    else:
        evidence = [
            (
                f"Sequencing Success is "
                f"{sequencing_score:.1f}%."
            ),
            (
                f"Planning Efficiency is "
                f"{planning_score:.1f}%."
            ),
            (
                f"Debugging Persistence is "
                f"{persistence_score:.1f}%."
            ),
            (
                f"Journey Transfer is "
                f"{transfer_score:.1f}%."
            ),
        ]

        observation = (
            "The current evidence shows developing computational-"
            "thinking behaviours without one dominant classroom pattern."
        )

        interpretation = (
            "More learner interactions are needed before making a "
            "stronger adaptive change."
        )

        next_experience = (
            "Continue with the current mission structure while "
            "collecting additional sequencing, planning and retry "
            "evidence."
        )

        adaptive_focus = "Continue evidence collection"

    evidence_signal_count = len(evidence)

    if (
            recorded_session_count >= 20
            and evidence_signal_count >= 3
    ):
        confidence_code = "strong"
        confidence_label = "Strong evidence"

    elif (
            recorded_session_count >= 8
            and evidence_signal_count >= 2
    ):
        confidence_code = "developing"
        confidence_label = "Developing evidence"

    if support_destinations:
        state_code = "support"

    elif developing_destinations:
        state_code = "developing"

    elif (
            sequencing_score >= 75
            and planning_score >= 70
    ):
        state_code = "strong"

    else:
        state_code = "developing"

    state_labels = {
        "strong": "Ready to extend",
        "developing": "Continue developing",
        "support": "Support opportunity",
    }

    return {
        "state_code": state_code,
        "state_label": state_labels[state_code],
        "observation": observation,
        "evidence": evidence,
        "interpretation": interpretation,
        "next_experience": next_experience,
        "adaptive_focus": adaptive_focus,
        "confidence_code": confidence_code,
        "confidence_label": confidence_label,
    }


def build_billy_classroom_message(
        classroom_insight: dict[str, Any],
) -> dict[str, str]:
    """
    Convert structured classroom reasoning into teacher-friendly
    Billy communication.

    Billy does not create new conclusions here. Every sentence is
    derived directly from the evidence-fusion output.
    """

    state_code = classroom_insight.get(
        "state_code",
        "developing",
    )

    observation = classroom_insight.get(
        "observation",
        "",
    )

    interpretation = classroom_insight.get(
        "interpretation",
        "",
    )

    next_experience = classroom_insight.get(
        "next_experience",
        "",
    )

    adaptive_focus = classroom_insight.get(
        "adaptive_focus",
        "Continue learning",
    )

    confidence_label = classroom_insight.get(
        "confidence_label",
        "Limited evidence",
    )

    openings = {
        "strong": (
            "The class is showing a strong learning pattern."
        ),
        "developing": (
            "The class is making progress, with one pattern worth "
            "watching closely."
        ),
        "support": (
            "The current evidence shows an opportunity for focused "
            "teacher support."
        ),
        "waiting": (
            "I am waiting for more learner activity before drawing "
            "a classroom conclusion."
        ),
    }

    opening = openings.get(
        state_code,
        openings["developing"],
    )

    if state_code == "waiting":
        teacher_message = (
            f"{opening} {interpretation} {next_experience}"
        )

        learner_message = (
            "Let the learners complete a few missions first. "
            "I will look for reliable patterns as their evidence grows."
        )

    else:
        teacher_message = (
            f"{opening} {observation} {interpretation} "
            f"For the next learning experience, {next_experience[:1].lower()}"
            f"{next_experience[1:]}"
        )

        learner_message = (
            f"Our next focus is {adaptive_focus.lower()}. "
            "I will keep the learning objective clear and change only "
            "the one feature needed to support that focus."
        )

    return {
        "opening": opening,
        "teacher_message": teacher_message,
        "learner_message": learner_message,
        "focus": adaptive_focus,
        "confidence": confidence_label,
    }


def get_recent_ai_insights(limit: int = 20):
    """
    Return the newest stored learning insights.

    These are the existing rule-based insights. They will later be
    replaced or supplemented by CIEM evidence-based interpretations.
    """

    return (
        AIInsight.objects
        .select_related(
            "user",
            "session",
        )
        .order_by("-created_at")[:limit]
    )


def get_learner_profiles():
    """
    Return all learner profiles in alphabetical username order.
    """

    return (
        LearnerProfile.objects
        .select_related("user")
        .order_by("user__username")
    )


def build_dashboard_summary(
        *,
        sessions: list,
        insights: list,
        profiles: list,
) -> dict[str, Any]:
    """
    Build class-level summary values from the loaded dashboard data.
    """

    total_sessions = len(sessions)
    total_insights = len(insights)
    total_learners = len(profiles)

    successful_sessions = sum(
        1
        for session in sessions
        if session.success
    )

    retry_user_ids = {
        session.user_id
        for session in sessions
        if not session.success
    }

    completion_rate = 0.0

    if total_sessions > 0:
        completion_rate = round(
            successful_sessions
            / total_sessions
            * 100,
            1,
        )

    return {
        "total_sessions": total_sessions,
        "total_insights": total_insights,
        "total_learners": total_learners,
        "successful_sessions": successful_sessions,
        "learners_needing_retry": len(retry_user_ids),
        "completion_rate": completion_rate,
        "analytics_status": "Active",
    }


def build_learner_records(
        *,
        profiles: list,
        sessions: list,
) -> list[dict[str, Any]]:
    """
    Consolidate gameplay attempts into one teacher-facing record per learner.

    Individual attempts remain available inside each learner record, but the
    main workspace no longer needs to display every attempt as a separate row.
    """

    sessions_by_user: dict[int, list] = {}

    for session in sessions:
        sessions_by_user.setdefault(
            session.user_id,
            [],
        ).append(session)

    learner_records = []

    for profile in profiles:
        learner_sessions = sessions_by_user.get(
            profile.user_id,
            [],
        )

        total_attempts = len(learner_sessions)

        successful_attempts = sum(
            1
            for session in learner_sessions
            if session.success
        )

        completion_rate = 0.0

        if total_attempts > 0:
            completion_rate = round(
                successful_attempts
                / total_attempts
                * 100,
                1,
            )

        latest_session = (
            learner_sessions[0]
            if learner_sessions
            else None
        )

        if total_attempts == 0:
            progress_status = "Not Started"
            status_code = "not-started"

        elif completion_rate >= 80:
            progress_status = "Progressing Well"
            status_code = "progressing"

        elif completion_rate >= 50:
            progress_status = "Developing"
            status_code = "developing"

        else:
            progress_status = "Needs Support"
            status_code = "needs-support"

        display_name = (
            profile.display_name.strip()
            if profile.display_name
            else profile.user.username
        )

        learner_records.append(
            {
                "profile": profile,
                "user": profile.user,
                "display_name": display_name,
                "initial": display_name[0].upper(),
                "avatar_type": profile.avatar_type,
                "skin_tone": profile.skin_tone,
                "current_level": profile.current_level,
                "total_stars": profile.total_stars,
                "total_attempts": total_attempts,
                "successful_attempts": successful_attempts,
                "completion_rate": completion_rate,
                "progress_status": progress_status,
                "status_code": status_code,
                "latest_session": latest_session,
                "last_active": (
                    latest_session.date_played
                    if latest_session
                    else None
                ),
                "recent_attempts": learner_sessions[:5],
            }
        )

    status_priority = {
        "needs-support": 0,
        "developing": 1,
        "not-started": 2,
        "progressing": 3,
    }

    learner_records.sort(
        key=lambda record: (
            status_priority.get(
                record["status_code"],
                4,
            ),
            record["display_name"].lower(),
        )
    )

    return learner_records


def build_teacher_dashboard_context(
        stage: int = 1,
) -> dict[str, Any]:
    """
    Assemble all information required by the Teacher Workspace.
    """

    sessions = list(
        get_recent_sessions()
    )

    insights = list(
        get_recent_ai_insights()
    )

    profiles = list(
        get_learner_profiles()
    )

    teaching_scheme = get_teaching_scheme(
        stage
    )

    summary = build_dashboard_summary(
        sessions=sessions,
        insights=insights,
        profiles=profiles,
    )

    learner_records = build_learner_records(
        profiles=profiles,
        sessions=sessions,
    )

    learners_needing_support = [
        learner
        for learner in learner_records
        if learner["status_code"] == "needs-support"
    ]

    developing_learners = [
        learner
        for learner in learner_records
        if learner["status_code"] == "developing"
    ]

    inactive_learners = [
        learner
        for learner in learner_records
        if learner["status_code"] == "not-started"
    ]

    teacher_actions = []

    if learners_needing_support:
        teacher_actions.append(
            {
                "priority": "High priority",
                "priority_code": "high",
                "title": (
                    f"{len(learners_needing_support)} "
                    f"learner{'s' if len(learners_needing_support) != 1 else ''} "
                    "need teacher support"
                ),
                "description": (
                    "Recent mission evidence shows low completion consistency. "
                    "Review these learner records before the next independent activity."
                ),
                "action_label": "Review learners",
                "action_url": "#learner-records",
            }
        )

    if developing_learners:
        teacher_actions.append(
            {
                "priority": "Teaching opportunity",
                "priority_code": "medium",
                "title": (
                    f"{len(developing_learners)} "
                    f"learner{'s are' if len(developing_learners) != 1 else ' is'} "
                    "building consistency"
                ),
                "description": (
                    "Use guided prediction and route-planning questions before "
                    "these learners begin their next mission."
                ),
                "action_label": "Open lesson guidance",
                "action_url": "#today-lesson",
            }
        )

    if inactive_learners:
        teacher_actions.append(
            {
                "priority": "Participation",
                "priority_code": "low",
                "title": (
                    f"{len(inactive_learners)} "
                    f"learner{'s have' if len(inactive_learners) != 1 else ' has'} "
                    "not started"
                ),
                "description": (
                    "No gameplay evidence has been recorded yet. Confirm that "
                    "these learners can access the activity."
                ),
                "action_label": "View learner records",
                "action_url": "#learner-records",
            }
        )

    if not teacher_actions:
        teacher_actions.append(
            {
                "priority": "Class ready",
                "priority_code": "positive",
                "title": "No urgent teacher actions",
                "description": (
                    "Current classroom evidence does not show any immediate "
                    "support concerns."
                ),
                "action_label": "Review analytics",
                "action_url": "/teacher-analytics/",
            }
        )

    return {
        "sessions": sessions,
        "insights": insights,
        "profiles": profiles,
        "learner_records": learner_records,
        "teaching_scheme": teaching_scheme,
        "dashboard_summary": summary,
        "teacher_actions": teacher_actions,
        "active_stage": stage,
    }


def build_teacher_analytics_context() -> dict[str, Any]:
    """
    Assemble class-level evidence for the dedicated Analytics workspace.
    """

    sessions = list(
        get_recent_sessions()
    )

    profiles = list(
        get_learner_profiles()
    )

    insights = list(
        get_recent_ai_insights()
    )

    daily_statistics = get_daily_session_statistics()
    weekly_trend = get_weekly_learning_trend()
    weekly_summary = build_weekly_learning_summary(
        weekly_trend
    )

    summary = build_dashboard_summary(
        sessions=sessions,
        insights=insights,
        profiles=profiles,
    )

    learner_records = build_learner_records(
        profiles=profiles,
        sessions=sessions,
    )

    success_distribution = build_success_distribution(
        learner_records
    )

    planning_efficiency = build_planning_efficiency(
        sessions
    )

    time_on_task = build_time_on_task(
        sessions
    )

    destination_progress = build_destination_progress(
        sessions
    )

    computational_thinking_indicators = (
        build_computational_thinking_indicators(
            sessions=sessions,
            learner_records=learner_records,
            destination_progress=destination_progress,
        )
    )

    classroom_insight = build_classroom_insight(
        indicators=computational_thinking_indicators,
        planning_efficiency=planning_efficiency,
        time_on_task=time_on_task,
        destination_progress=destination_progress,
    )

    billy_classroom_message = build_billy_classroom_message(
        classroom_insight
    )

    strongest_days = [
        row
        for row in daily_statistics
        if row["success_rate"] >= 75
    ]

    support_days = [
        row
        for row in daily_statistics
        if row["success_rate"] < 45
    ]

    return {
        "stats": daily_statistics,
        "weekly_trend": weekly_trend,
        "weekly_summary": weekly_summary,
        "dashboard_summary": summary,
        "learner_records": learner_records,
        "success_distribution": success_distribution,
        "planning_efficiency": planning_efficiency,
        "time_on_task": time_on_task,
        "destination_progress": destination_progress,
        "computational_thinking_indicators": (
            computational_thinking_indicators
        ),
        "classroom_insight": classroom_insight,
        "billy_classroom_message": billy_classroom_message,
        "strongest_days_count": len(strongest_days),
        "support_days_count": len(support_days),
    }


def build_billy_learner_summary(
        learner: dict[str, Any],
) -> dict[str, str]:
    """
    Convert a learner's structured record into a short,
    teacher-friendly explanation.

    This function does not invent a learner trait or diagnosis.
    It communicates only what is supported by the learner record.
    """

    learner_name = learner["display_name"]
    status_code = learner["status_code"]
    total_attempts = learner["total_attempts"]
    successful_attempts = learner["successful_attempts"]
    current_level = learner["current_level"]

    if total_attempts == 0:
        return {
            "state_code": "not-started",
            "state_label": "Waiting for learning evidence",
            "opening": f"Tell me about {learner_name}",
            "summary": (
                f"{learner_name} has not completed a recorded Find Home "
                "mission yet. There is not enough learning evidence to make "
                "a reliable educational interpretation."
            ),
            "celebration": (
                "The learner profile is ready and can begin collecting "
                "learning evidence."
            ),
            "teaching_focus": "Begin with a supported first mission",
            "next_action": (
                f"Help {learner_name} complete one simple route using "
                "Forward, Left and Right commands. Allow the learner to "
                "predict each movement before pressing Play."
            ),
            "evidence_note": (
                "No gameplay attempts have been recorded."
            ),
        }

    if status_code == "progressing":
        return {
            "state_code": "progressing",
            "state_label": "Ready to move forward",
            "opening": f"Here is what matters about {learner_name}",
            "summary": (
                f"{learner_name} is completing missions consistently and "
                f"has successfully completed {successful_attempts} of "
                f"{total_attempts} recorded attempts."
            ),
            "celebration": (
                "Celebrate the learner's consistent sequencing and ability "
                "to complete planned routes."
            ),
            "teaching_focus": "Introduce one manageable new challenge",
            "next_action": (
                f"Keep the current command vocabulary and give "
                f"{learner_name} a route with one additional planning step "
                f"at Stage {current_level}."
            ),
            "evidence_note": (
                f"This summary is based on {total_attempts} recorded "
                f"attempts and a {learner['completion_rate']}% mission "
                "completion rate."
            ),
        }

    if status_code == "developing":
        return {
            "state_code": "developing",
            "state_label": "Building consistency",
            "opening": f"Here is what matters about {learner_name}",
            "summary": (
                f"{learner_name} is successfully completing some missions, "
                "but the current evidence is not yet consistent across "
                f"all {total_attempts} recorded attempts."
            ),
            "celebration": (
                "Celebrate successful attempts and the learner's continued "
                "participation in route planning."
            ),
            "teaching_focus": "Strengthen planning before execution",
            "next_action": (
                f"Ask {learner_name} to point to each command and predict "
                "where the Explorer will move before pressing Play. Keep "
                "the route difficulty unchanged for the next attempt."
            ),
            "evidence_note": (
                f"This summary is based on {successful_attempts} successful "
                f"attempts from {total_attempts} recorded attempts."
            ),
        }

    return {
        "state_code": "needs-support",
        "state_label": "Teacher support recommended",
        "opening": f"Here is what matters about {learner_name}",
        "summary": (
            f"{learner_name} has participated in {total_attempts} recorded "
            "attempts, but successful mission completion is currently "
            "inconsistent."
        ),
        "celebration": (
            "Celebrate the learner's willingness to attempt the activity "
            "and continue working toward the destination."
        ),
        "teaching_focus": "Use one guided correction at a time",
        "next_action": (
            f"Complete the next route alongside {learner_name}. Ask the "
            "learner to identify the first command that needs changing, "
            "then rerun the same route before introducing anything new."
        ),
        "evidence_note": (
            f"This summary is based on {successful_attempts} successful "
            f"attempts from {total_attempts} recorded attempts."
        ),
    }


def build_individual_learner_context(
        user_id: int,
) -> dict[str, Any] | None:
    """
    Build the teacher-facing profile context for one learner.

    This function consolidates the learner's profile and gameplay attempts
    into one educational record. CIEM interpretation will be added separately.
    """

    profiles = list(
        get_learner_profiles()
    )

    learner_profile = next(
        (
            profile
            for profile in profiles
            if profile.user_id == user_id
        ),
        None,
    )

    if learner_profile is None:
        return None

    sessions = [
        session
        for session in get_recent_sessions()
        if session.user_id == user_id
    ]

    learner_records = build_learner_records(
        profiles=[learner_profile],
        sessions=sessions,
    )

    if not learner_records:
        return None

    learner = learner_records[0]

    billy_learner_summary = build_billy_learner_summary(
        learner=learner,
    )

    evidence = build_evidence_record(
        learner=learner,
        attempts=sessions,
    )

    interpretations = build_educational_interpretations(
        learner=learner,
        evidence=evidence,
    )

    learner_state = build_learner_state(
        learner,
    )

    adaptive_plan = build_adaptive_plan(
        learner=learner,
        evidence=evidence,
    )

    adaptive_recommendation = (
        adaptive_plan[0]
        if adaptive_plan
        else None
    )

    teaching_plan = (
        build_teaching_plan(
            learner=learner,
            learner_state=learner_state,
            recommendation=adaptive_recommendation,
        )
        if adaptive_recommendation
        else None
    )


    adaptive_recommendation = (
        adaptive_plan[0]
        if adaptive_plan
        else None
    )

    primary_interpretation = (
        interpretations[0]
        if interpretations
        else None
    )

    adaptive_intelligence = {

        "current_state":
            learner_state.title,

        "why":
            (
                primary_interpretation.summary
                if primary_interpretation
                else
                "More learning evidence is required before adaptive recommendations can be generated."
            ),

        "recommended_activity":
            (
                adaptive_recommendation.title
                if adaptive_recommendation
                else ""
            ),

        "teacher_action":
            (
                adaptive_recommendation.action
                if adaptive_recommendation
                else ""
            ),

        "expected_outcome":
            learner_state.next_goal,

    }

    billy_ai = build_billy_ai_guidance(
        learner=learner,
        evidence=evidence,
        learner_state=learner_state,
        interpretations=interpretations,
        adaptive_intelligence=adaptive_intelligence,
        teaching_plan=teaching_plan,
    )

    learning_journey = build_learning_journey(
        learner=learner,
        learner_state=learner_state,
        interpretations=interpretations,
    )

    latest_session = learner["latest_session"]

    if latest_session:
        latest_activity = latest_session.date_played.strftime("%d %b %Y")
    else:
        latest_activity = "No recorded activity"

    learning_snapshot = {
        "readiness": billy_learner_summary["state_label"],
        "current_stage": f"Stage {learner['current_level']}",
        "latest_activity": latest_activity,
        "teaching_focus": billy_learner_summary["teaching_focus"],
    }



    return {
        "learner": learner,
        "learner_profile": learner_profile,
        "learner_sessions": sessions,
        "recent_attempts": learner["recent_attempts"],
        "billy_learner_summary": billy_learner_summary,
        "learning_snapshot": learning_snapshot,
        "evidence": evidence,
        "interpretations": interpretations,
        "learner_state": learner_state,
        "adaptive_plan": adaptive_plan,
        "learning_journey": learning_journey,
        "adaptive_intelligence":
            adaptive_intelligence,
        "billy_ai":
            billy_ai,
        "teaching_plan":
            teaching_plan,
    }




