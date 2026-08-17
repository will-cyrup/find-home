from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class LearningJourneyMilestone:
    """
    Represents a meaningful point in the learner's educational journey.

    Milestones describe educational progress rather than raw gameplay.
    """

    date: str
    title: str
    description: str
    milestone_type: str


def build_learning_journey(
    learner: dict,
    learner_state,
    interpretations: list,
) -> list[LearningJourneyMilestone]:
    """
    Build the learner's educational journey.

    Version 1 creates milestone summaries from the learner's
    current educational position.

    Future versions will use historical progression data.
    """

    today = datetime.now().strftime("%d %b %Y")

    milestones = []

    if learner["total_attempts"] == 0:

        milestones.append(

            LearningJourneyMilestone(

                date=today,

                title="Learning Journey Begins",

                description=(
                    "The learner is ready to begin the Find Home coding journey."
                ),

                milestone_type="starting-point",

            )

        )

        return milestones

    milestones.append(

        LearningJourneyMilestone(

            date=today,

            title=learner_state.title,

            description=(
                learner_state.description
            ),

            milestone_type="learning-state",

        )

    )

    for interpretation in interpretations:

        milestones.append(

            LearningJourneyMilestone(

                date=today,

                title=interpretation.title,

                description=interpretation.summary,

                milestone_type="educational-insight",

            )

        )

    return milestones