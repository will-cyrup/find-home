from dataclasses import dataclass


@dataclass(frozen=True)
class EducationalInterpretation:
    """
    A deterministic educational meaning derived from learner evidence.

    Interpretations describe what the recorded evidence may indicate
    educationally. They do not assign grades and do not replace teacher
    judgement.
    """

    code: str
    title: str
    summary: str
    evidence_basis: str
    strength: str


def build_educational_interpretations(
    learner: dict,
    evidence: list,
) -> list[EducationalInterpretation]:
    """
    Convert objective learner evidence into explainable educational meaning.

    Version 1 uses deterministic rules. Future versions may use richer
    gameplay signals while preserving explainability and teacher oversight.
    """

    total_attempts = learner.get("total_attempts", 0)
    successful_attempts = learner.get("successful_attempts", 0)
    completion_rate = learner.get("completion_rate", 0)

    interpretations: list[EducationalInterpretation] = []

    if total_attempts == 0:
        interpretations.append(
            EducationalInterpretation(
                code="awaiting-first-interaction",
                title="Beginning the Learning Journey",
                summary=(
                    "The learner has not yet produced enough gameplay evidence "
                    "for a detailed educational interpretation."
                ),
                evidence_basis="No recorded mission attempts.",
                strength="emerging",
            )
        )

        return interpretations

    if completion_rate < 50:
        interpretations.append(
            EducationalInterpretation(
                code="developing-foundations",
                title="Developing Foundational Understanding",
                summary=(
                    "The learner is still developing reliable control of the "
                    "core movement and sequencing concepts."
                ),
                evidence_basis=(
                    f"{successful_attempts} successful attempts from "
                    f"{total_attempts} recorded attempts."
                ),
                strength="support",
            )
        )

    elif completion_rate < 80:
        interpretations.append(
            EducationalInterpretation(
                code="building-reliability",
                title="Building Reliable Understanding",
                summary=(
                    "The learner demonstrates an emerging understanding of the "
                    "core concepts and is becoming more consistent across missions."
                ),
                evidence_basis=(
                    f"A current mission completion rate of {completion_rate}%."
                ),
                strength="developing",
            )
        )

    else:
        interpretations.append(
            EducationalInterpretation(
                code="consistent-understanding",
                title="Demonstrating Consistent Understanding",
                summary=(
                    "The learner is applying the core movement and sequencing "
                    "concepts successfully across recorded missions."
                ),
                evidence_basis=(
                    f"A current mission completion rate of {completion_rate}%."
                ),
                strength="strong",
            )
        )

    unsuccessful_attempts = max(
        total_attempts - successful_attempts,
        0,
    )

    if unsuccessful_attempts > 0:
        interpretations.append(
            EducationalInterpretation(
                code="continued-engagement",
                title="Continued Engagement Through Challenge",
                summary=(
                    "The learner has continued participating despite missions "
                    "that were not completed successfully."
                ),
                evidence_basis=(
                    f"{unsuccessful_attempts} recorded attempts required "
                    "further revision or another try."
                ),
                strength="developing",
            )
        )

    if evidence:
        interpretations.append(
            EducationalInterpretation(
                code="evidence-supported-profile",
                title="Evidence-Supported Learning Profile",
                summary=(
                    "The current interpretation is supported by observable "
                    "gameplay evidence rather than a grade or isolated score."
                ),
                evidence_basis=(
                    f"{len(evidence)} objective evidence observations are "
                    "currently available."
                ),
                strength="strong",
            )
        )

    return interpretations