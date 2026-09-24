from dataclasses import dataclass
from typing import Optional

from ..models import AdaptiveEvent, MissionAnalytics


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


@dataclass(frozen=True)
class AdaptiveEligibility:
    """
    Result of one governed CLIP adaptive-eligibility evaluation.

    Eligibility means that sufficient evidence exists to ask
    a new educational question.

    It does not mean that the learner has mastered a skill.
    """

    eligible: bool

    threshold_code: str

    observation: str

    interpretation: str

    evidence_ids: list[int]

    adaptive_focus: str

    permitted_adaptation: str

    variable_changed: str

    educational_purpose: str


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


def evaluate_transfer_route_eligibility(
        evidence_records,
) -> AdaptiveEligibility:
    """
    Evaluate whether recorded learner evidence is sufficient
    to justify an alternative-route transfer probe.

    TRANSFER_ROUTE_V1 asks:

        Has the learner produced enough recent independent
        sequencing/planning evidence for us to test whether
        that behaviour transfers to another route?

    This function determines eligibility only.

    It does not:
        - diagnose mastery,
        - generate a mission,
        - call AI,
        - create an AdaptiveEvent,
        - change gameplay.
    """

    threshold_code = "TRANSFER_ROUTE_V1"

    qualifying_records = [
        record
        for record in evidence_records
        if (
                record.completed
                and not record.transfer_probe
                and record.mission_type == "learning"
        )
    ]

    # ---------------------------------------------------------
    # EVIDENCE WINDOW
    #
    # Keep only the most recent qualifying record for each
    # distinct learning mission.
    #
    # This prevents repeated completion of one familiar route
    # from overwhelming evidence from other learning contexts.
    # ---------------------------------------------------------

    latest_by_mission = {}

    for record in qualifying_records:
        latest_by_mission[record.mission_id] = record

    relevant_records = list(
        latest_by_mission.values()
    )[-5:]

    # ---------------------------------------------------------
    # REQUIREMENT 1
    # Evidence must exist across at least two completed
    # learning missions.
    # ---------------------------------------------------------

    distinct_missions = {
        record.mission_id
        for record in relevant_records
    }

    enough_completed_missions = (
            len(distinct_missions) >= 2
    )

    # ---------------------------------------------------------
    # REQUIREMENT 2
    # At least two completed missions must have been solved
    # without hints.
    # ---------------------------------------------------------

    independent_records = [
        record
        for record in relevant_records
        if record.hints_used == 0
    ]

    independent_missions = {
        record.mission_id
        for record in independent_records
    }

    enough_independent_evidence = (
            len(independent_missions) >= 2
    )

    # ---------------------------------------------------------
    # REQUIREMENT 3
    # We need evidence of planning, not completion alone.
    #
    # command_plans is direct gameplay evidence that the
    # learner constructed a plan before/during execution.
    # ---------------------------------------------------------

    planning_records = [
        record
        for record in independent_records
        if record.command_plans
    ]

    planning_missions = {
        record.mission_id
        for record in planning_records
    }

    enough_planning_evidence = (
            len(planning_missions) >= 2
    )

    eligible = all(
        [
            enough_completed_missions,
            enough_independent_evidence,
            enough_planning_evidence,
        ]
    )

    evidence_ids = [
        record.id
        for record in planning_records
    ]

    if eligible:
        observation = (
            "The learner independently completed at least two "
            "different learning missions without hints and "
            "produced recorded command plans."
        )

        interpretation = (
            "The recorded evidence is sufficient to test whether "
            "the learner can transfer previously demonstrated "
            "sequencing and planning behaviour to an alternative route."
        )

    else:
        observation = (
            "The available evidence does not yet satisfy all "
            "requirements for an alternative-route transfer probe."
        )

        missing_requirements = []

        if not enough_completed_missions:
            missing_requirements.append(
                "completed learning missions across at least two different routes"
            )

        if not enough_independent_evidence:
            missing_requirements.append(
                "independent completion without hints across at least two missions"
            )

        if not enough_planning_evidence:
            missing_requirements.append(
                "recorded command-plan evidence across at least two missions"
            )

        interpretation = (
            "Continue normal learning experiences before testing "
            "alternative-route transfer."
        )

        if missing_requirements:
            interpretation += (
                    " More evidence is needed for: "
                    + "; ".join(missing_requirements)
                    + "."
            )

    return AdaptiveEligibility(
        eligible=eligible,

        threshold_code=threshold_code,

        observation=observation,

        interpretation=interpretation,

        evidence_ids=evidence_ids,

        adaptive_focus="transfer",

        permitted_adaptation="alternative_route",

        variable_changed="permitted_route",

        educational_purpose=(
            "Test whether previously demonstrated sequencing "
            "and planning behaviour transfers when the learner "
            "must use an alternative route."
        ),
    )


def record_transfer_route_evaluation(
        user,
        result: AdaptiveEligibility,
) -> AdaptiveEvent:
    """
    Persist the result of a TRANSFER_ROUTE_V1 evaluation.

    This creates the explainable decision trace only.

    It does not:
        - generate an adaptive mission,
        - change gameplay,
        - call AI,
        - present a challenge to the learner.
    """

    status = (
        "eligible"
        if result.eligible
        else "not_eligible"
    )

    evidence_signature = sorted(
        result.evidence_ids
    )

    latest_event = (
        AdaptiveEvent.objects
        .filter(
            user=user,
            threshold_code=result.threshold_code,
        )
        .order_by("-created_at")
        .first()
    )

    if latest_event:
        previous_signature = sorted(
            latest_event.triggering_evidence.values_list(
                "id",
                flat=True,
            )
        )

        if (
                latest_event.threshold_met == result.eligible
                and previous_signature == evidence_signature
        ):
            return latest_event

    event = AdaptiveEvent.objects.create(
        user=user,

        observation=result.observation,
        interpretation=result.interpretation,

        threshold_code=result.threshold_code,
        threshold_met=result.eligible,

        adaptation_type=result.permitted_adaptation,
        variable_changed=result.variable_changed,

        educational_purpose=result.educational_purpose,

        adaptation_config={
            "adaptive_focus": result.adaptive_focus,
            "threshold_version": "v1",
        },

        status=status,
    )

    if result.evidence_ids:
        triggering_evidence = (
            MissionAnalytics.objects
            .filter(
                user=user,
                id__in=result.evidence_ids,
            )
        )

        event.triggering_evidence.set(
            triggering_evidence
        )

    return event
