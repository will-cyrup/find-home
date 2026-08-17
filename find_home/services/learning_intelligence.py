from dataclasses import asdict, dataclass
from typing import Any

from .competency_framework import get_mastery_band


@dataclass(frozen=True)
class SkillAssessment:
    """
    Evidence-based assessment result for one learning skill.

    The raw score is calculated from observable gameplay evidence.
    Stars are only a visual representation of the achievement band.
    """

    skill: str
    score: int
    stars: int
    achievement_level: str
    grading_summary: str
    evidence: list[str]
    next_step: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


SEQUENCING_SCORE_WEIGHTS = {
    "completion": 35,
    "independence": 20,
    "accuracy": 20,
    "efficiency": 15,
    "self_correction": 10,
}


def clamp_score(value: float) -> int:
    """
    Keep calculated scores within the permitted 0–100 range.
    """

    return max(0, min(100, round(value)))


def score_to_stars(score: int) -> int:
    return get_mastery_band(score).stars


def get_achievement_level_from_score(
    score: int,
) -> str:
    return get_mastery_band(score).teacher_meaning


def calculate_completion_score(
    completed: bool,
) -> float:
    """
    Completion contributes 35 points.

    A completed mission demonstrates that the learner produced
    a sequence capable of reaching the intended destination.
    """

    return 35.0 if completed else 0.0


def calculate_independence_score(
    completed: bool,
    hints_used: int,
) -> float:
    """
    Independence contributes 20 points.

    Full credit:
        Completed without hints.

    Partial credit:
        Completed with limited support.

    No independence credit:
        Mission was not completed.
    """

    if not completed:
        return 0.0

    if hints_used == 0:
        return 20.0

    if hints_used == 1:
        return 15.0

    if hints_used == 2:
        return 9.0

    return 4.0


def calculate_accuracy_score(
    blocked_runs: int,
    incomplete_runs: int,
) -> float:
    """
    Accuracy contributes 20 points.

    Blocked moves and incomplete plans are observable sequencing
    errors. Each error reduces the available accuracy score.
    """

    deduction = (
        blocked_runs * 5
        + incomplete_runs * 3
    )

    return max(0.0, 20.0 - deduction)


def calculate_efficiency_score(
    completed: bool,
    commands_used: int,
    shortest_known_solution: int | None,
) -> float:
    """
    Efficiency contributes 15 points.

    It compares the learner's successful sequence with the
    shortest known valid sequence for the mission.
    """

    if (
        not completed
        or not shortest_known_solution
        or commands_used <= 0
    ):
        return 0.0

    efficiency_ratio = (
        shortest_known_solution
        / commands_used
    )

    return min(
        15.0,
        15.0 * efficiency_ratio,
    )


def calculate_self_correction_score(
    completed: bool,
    attempts: int,
    blocked_runs: int,
    incomplete_runs: int,
) -> float:
    """
    Self-correction contributes 10 points.

    This rewards a learner who encounters an error and later
    succeeds. It does not reward random repeated attempts.
    """

    total_errors = (
        blocked_runs
        + incomplete_runs
    )

    if not completed:
        return 0.0

    if attempts == 1 and total_errors == 0:
        return 10.0

    if (
        attempts <= 3
        and total_errors >= 1
    ):
        return 8.0

    if attempts <= 5:
        return 5.0

    return 2.0


def build_sequencing_evidence(
    *,
    completed: bool,
    attempts: int,
    hints_used: int,
    blocked_runs: int,
    incomplete_runs: int,
    commands_used: int,
    shortest_known_solution: int | None,
) -> list[str]:
    evidence: list[str] = []

    if completed:
        evidence.append(
            "The learner produced a sequence that reached the destination."
        )
    else:
        evidence.append(
            "The learner did not yet produce a complete destination sequence."
        )

    evidence.append(
        f"The learner used {attempts} run attempt"
        f"{'' if attempts == 1 else 's'}."
    )

    evidence.append(
        f"The learner used {hints_used} hint"
        f"{'' if hints_used == 1 else 's'}."
    )

    if blocked_runs:
        evidence.append(
            f"{blocked_runs} run attempt"
            f"{'' if blocked_runs == 1 else 's'} "
            "included a blocked movement."
        )

    if incomplete_runs:
        evidence.append(
            f"{incomplete_runs} run attempt"
            f"{'' if incomplete_runs == 1 else 's'} "
            "ended before the destination was reached."
        )

    if shortest_known_solution:
        evidence.append(
            f"The successful plan used {commands_used} commands; "
            f"the shortest known solution uses "
            f"{shortest_known_solution}."
        )

    return evidence


def build_sequencing_summary(
    score: int,
    stars: int,
) -> str:
    summaries = {
        5: (
            "The learner demonstrated secure sequencing by arranging "
            "commands logically, completing the mission independently, "
            "and using an accurate and efficient plan."
        ),
        4: (
            "The learner demonstrated strong sequencing and completed "
            "the mission with only minor inefficiency or limited support."
        ),
        3: (
            "The learner demonstrated developing sequencing knowledge "
            "but still required some correction, support, or repeated testing."
        ),
        2: (
            "The learner demonstrated an emerging understanding of command "
            "order but required regular guidance to build a working sequence."
        ),
        1: (
            "The available evidence does not yet demonstrate a complete "
            "understanding of sequencing. More guided practice is required."
        ),
    }

    return (
        f"Sequencing score: {score}/100. "
        f"{summaries[stars]}"
    )


def get_sequencing_next_step(
    stars: int,
) -> str:
    next_steps = {
        5: (
            "Introduce longer sequences or a challenge containing "
            "turning commands."
        ),
        4: (
            "Provide one additional independent sequencing mission "
            "before introducing a more complex route."
        ),
        3: (
            "Practise predicting the complete route before pressing Run."
        ),
        2: (
            "Use physical command cards and model a short sequence "
            "with the learner."
        ),
        1: (
            "Return to two-step and three-step sequencing with direct "
            "teacher demonstration and guided practice."
        ),
    }

    return next_steps[stars]


def assess_sequencing(
    *,
    completed: bool,
    attempts: int,
    hints_used: int,
    blocked_runs: int,
    incomplete_runs: int,
    commands_used: int,
    shortest_known_solution: int | None,
) -> SkillAssessment:
    """
    Produce a transparent sequencing assessment from gameplay data.
    """

    component_scores = {
        "completion": calculate_completion_score(
            completed
        ),
        "independence": calculate_independence_score(
            completed,
            hints_used,
        ),
        "accuracy": calculate_accuracy_score(
            blocked_runs,
            incomplete_runs,
        ),
        "efficiency": calculate_efficiency_score(
            completed,
            commands_used,
            shortest_known_solution,
        ),
        "self_correction": calculate_self_correction_score(
            completed,
            attempts,
            blocked_runs,
            incomplete_runs,
        ),
    }

    score = clamp_score(
        sum(component_scores.values())
    )

    stars = score_to_stars(score)

    return SkillAssessment(
        skill="sequencing",
        score=score,
        stars=stars,
        achievement_level=get_mastery_band(
            score
        ).label,

        grading_summary=build_sequencing_summary(
            score,
            stars,
        ),
        evidence=build_sequencing_evidence(
            completed=completed,
            attempts=attempts,
            hints_used=hints_used,
            blocked_runs=blocked_runs,
            incomplete_runs=incomplete_runs,
            commands_used=commands_used,
            shortest_known_solution=shortest_known_solution,
        ),
        next_step=get_sequencing_next_step(
            stars
        ),
    )

from dataclasses import dataclass


@dataclass
class EvidenceItem:
    """
    One observable piece of learner evidence.

    Evidence must describe what actually happened during
    gameplay without interpreting ability.
    """

    category: str
    statement: str
    strength: str


def build_evidence_record(
    learner,
    attempts,
):
    """
    Convert learner gameplay into educational evidence.

    This layer contains observations only.
    No educational conclusions are made here.
    """

    evidence = []

    if learner["total_attempts"] == 0:

        evidence.append(
            EvidenceItem(
                category="Participation",
                statement="No gameplay has been recorded yet.",
                strength="neutral",
            )
        )

        return evidence

    if learner["completion_rate"] >= 80:

        evidence.append(
            EvidenceItem(
                category="Mission Completion",
                statement="Successfully completed most assigned missions.",
                strength="strong",
            )
        )

    elif learner["completion_rate"] >= 50:

        evidence.append(
            EvidenceItem(
                category="Mission Completion",
                statement="Completed some missions successfully.",
                strength="developing",
            )
        )

    else:

        evidence.append(
            EvidenceItem(
                category="Mission Completion",
                statement="Frequently required additional attempts.",
                strength="support",
            )
        )

    if learner["successful_attempts"] > 0:

        evidence.append(
            EvidenceItem(
                category="Persistence",
                statement="Returned to continue playing after previous attempts.",
                strength="strong",
            )
        )

    if len(attempts) >= 5:

        evidence.append(
            EvidenceItem(
                category="Engagement",
                statement="Consistently interacted with multiple coding missions.",
                strength="strong",
            )
        )

    return evidence