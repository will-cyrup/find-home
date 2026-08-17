from dataclasses import dataclass
from typing import Optional


@dataclass
class LearnerState:
    """
    Represents the learner's current educational position.

    This is intentionally descriptive rather than judgmental.
    Every adaptive recommendation is grounded in the learner's
    current state.
    """

    code: str

    title: str

    description: str

    current_focus: str

    next_goal: str

@dataclass
class AdaptiveRecommendation:
    """
    One adaptive learning recommendation.

    These recommendations are deterministic and are produced
    from learner evidence rather than AI inference.
    """

    priority: str
    title: str
    description: str
    action: str


@dataclass
class TeachingPlan:
    """
    A teacher-friendly lesson recommendation derived from adaptive learning.
    """

    mission: str

    objective: str

    activity: str

    teacher_prompt: str

def build_learner_state(
    learner: dict,
) -> LearnerState:
    """
    Determine the learner's current educational state.

    Version 1 uses deterministic educational rules.

    Future versions will combine multiple evidence streams,
    but the result will always remain explainable.
    """

    completion_rate = learner["completion_rate"]

    attempts = learner["total_attempts"]

    if attempts == 0:

        return LearnerState(

            code="exploring",

            title="Exploring",

            description=(
                "The learner is beginning their coding journey."
            ),

            current_focus="Understanding movement.",

            next_goal="Complete the first mission.",
        )

    if completion_rate < 50:

        return LearnerState(

            code="needs-targeted-support",

            title="Needs Targeted Support",

            description=(
                "The learner benefits from additional guided practice."
            ),

            current_focus="Build confidence with core movement.",

            next_goal="Complete one guided mission successfully.",
        )

    if completion_rate < 80:

        return LearnerState(

            code="building-confidence",

            title="Building Confidence",

            description=(
                "The learner understands the foundations and is improving."
            ),

            current_focus="Develop independent debugging.",

            next_goal="Solve routes with fewer retries.",
        )

    return LearnerState(

        code="ready-for-challenge",

        title="Ready for Challenge",

        description=(
            "The learner consistently succeeds and is ready for greater challenge."
        ),

        current_focus="Strengthen advanced planning.",

        next_goal="Complete longer coding sequences independently.",
    )


def build_adaptive_plan(
    learner: dict,
    evidence: list,
) -> list[AdaptiveRecommendation]:
    """
    Build the learner's next educational plan.

    Version 1 is rule-based.

    Later versions will become progressively more intelligent,
    but every recommendation will remain explainable.
    """

    recommendations = []

    learner_state = build_learner_state(
        learner,
    )


    completion_rate = learner["completion_rate"]
    attempts = learner["total_attempts"]

    if attempts == 0:

        recommendations.append(

            AdaptiveRecommendation(

                priority="normal",

                title="Begin Learning Journey",

                description=(
                    "Introduce the learner to the first coding mission."
                ),

                action="Assign Stage 1",

            )

        )

        return recommendations

    if completion_rate < 50:

        recommendations.append(

            AdaptiveRecommendation(

                priority="high",

                title="Increase Guided Practice",

                description=(
                    "Provide shorter coding paths with additional guidance."
                ),

                action="Reduce mission complexity",

            )

        )

    elif completion_rate < 80:

        recommendations.append(

            AdaptiveRecommendation(

                priority="medium",

                title="Build Confidence",

                description=(
                    "Continue practising with gradually longer missions."
                ),

                action="Increase route length slightly",

            )

        )

    else:

        recommendations.append(

            AdaptiveRecommendation(

                priority="low",

                title="Introduce Challenge",

                description=(
                    "The learner is consistently succeeding and is ready "
                    "for greater challenge."
                ),

                action="Unlock advanced mission",

            )

        )

    return recommendations

def build_teaching_plan(
    learner: dict,
    learner_state: LearnerState,
    recommendation: AdaptiveRecommendation,
) -> TeachingPlan:

    if learner_state.code == "needs-targeted-support":

        return TeachingPlan(

            mission="Stage 1",

            objective="Strengthen directional confidence.",

            activity=(
                "Repeat the previous mission using shorter "
                "movement sequences."
            ),

            teacher_prompt=(
                "Ask the learner why they chose each turn "
                "before pressing Run."
            ),

            success_indicator=(
                "The learner independently identifies the "
                "first incorrect movement."
            ),
        )

    if learner_state.code == "building-confidence":

        return TeachingPlan(

            mission="Next Guided Mission",

            objective="Increase independent planning.",

            activity="Introduce one longer coding route.",

            teacher_prompt=(
                "Ask the learner to predict the final position "
                "before running the commands."
            ),

            success_indicator=(
                "The learner completes the mission with fewer retries."
            ),
        )

    return TeachingPlan(

        mission="Advanced Mission",

        objective="Extend computational thinking.",

        activity="Introduce a more complex planning challenge.",

        teacher_prompt=(
            "Encourage the learner to explain their strategy "
            "before beginning."
        ),

        success_indicator=(
            "The learner completes a longer sequence independently."
        ),
    )

@dataclass
class TeachingPlan:
    """
    A teacher-friendly lesson recommendation derived from adaptive learning.
    """

    mission: str

    objective: str

    activity: str

    teacher_prompt: str

    success_indicator: str