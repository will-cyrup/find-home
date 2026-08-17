from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True)
class MasteryBand:
    minimum_score: int
    maximum_score: int
    stars: int
    code: str
    label: str
    teacher_meaning: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class CompetencyDefinition:
    code: str
    name: str
    description: str

    learner_can_statement: str

    observable_behaviours: tuple[str, ...]
    evidence_sources: tuple[str, ...]

    common_misconceptions: tuple[str, ...]
    teacher_questions: tuple[str, ...]

    support_strategies: tuple[str, ...]
    extension_strategies: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        result = asdict(self)

        result["observable_behaviours"] = list(
            self.observable_behaviours
        )
        result["evidence_sources"] = list(
            self.evidence_sources
        )
        result["common_misconceptions"] = list(
            self.common_misconceptions
        )
        result["teacher_questions"] = list(
            self.teacher_questions
        )
        result["support_strategies"] = list(
            self.support_strategies
        )
        result["extension_strategies"] = list(
            self.extension_strategies
        )

        return result

MASTERY_BANDS = (
    MasteryBand(
        minimum_score=90,
        maximum_score=100,
        stars=5,
        code="mastered",
        label="Mastered",
        teacher_meaning=(
            "The learner demonstrates the competency accurately, "
            "independently, consistently, and efficiently."
        ),
    ),
    MasteryBand(
        minimum_score=75,
        maximum_score=89,
        stars=4,
        code="secure",
        label="Secure",
        teacher_meaning=(
            "The learner demonstrates strong understanding with "
            "only minor errors, inefficiency, or limited support."
        ),
    ),
    MasteryBand(
        minimum_score=60,
        maximum_score=74,
        stars=3,
        code="developing",
        label="Developing",
        teacher_meaning=(
            "The learner demonstrates partial understanding but "
            "still requires correction, practice, or occasional support."
        ),
    ),
    MasteryBand(
        minimum_score=40,
        maximum_score=59,
        stars=2,
        code="emerging",
        label="Emerging",
        teacher_meaning=(
            "The learner is beginning to demonstrate the competency "
            "but requires regular teacher guidance."
        ),
    ),
    MasteryBand(
        minimum_score=0,
        maximum_score=39,
        stars=1,
        code="beginning",
        label="Beginning",
        teacher_meaning=(
            "The available evidence does not yet demonstrate a "
            "functional understanding of the competency."
        ),
    ),
)

COMPETENCIES = {
    "sequencing": CompetencyDefinition(
        code="sequencing",
        name="Sequencing",
        description=(
            "The ability to arrange instructions in a logical order "
            "so that they produce the intended outcome."
        ),
        learner_can_statement=(
            "I can place instructions in the correct order to help "
            "the Explorer reach a destination."
        ),
        observable_behaviours=(
            "Places movement commands in a logical order.",
            "Predicts where the Explorer will move.",
            "Produces a complete route to the destination.",
            "Identifies when an instruction is missing or misplaced.",
            "Improves the order of commands after testing.",
        ),
        evidence_sources=(
            "Command plans submitted before each Run.",
            "Successful mission completion.",
            "Blocked and incomplete runs.",
            "Final successful command sequence.",
            "Difference between the submitted and shortest valid sequence.",
        ),
        common_misconceptions=(
            "Believing commands execute from right to left.",
            "Choosing commands one at a time without planning the route.",
            "Assuming the Explorer moves immediately when a command is placed.",
            "Repeating the same failed sequence without changing it.",
        ),
        teacher_questions=(
            "Which instruction should come first?",
            "What will the Explorer do after this command?",
            "What could happen if we swap these two commands?",
            "Can you explain your complete plan before pressing Run?",
        ),
        support_strategies=(
            "Use physical command cards with two-step routes.",
            "Ask the learner to point to each path tile before choosing commands.",
            "Model a short sequence and read it aloud from left to right.",
            "Reduce the route length before rebuilding the full sequence.",
        ),
        extension_strategies=(
            "Introduce a longer route.",
            "Ask the learner to find two valid solutions.",
            "Introduce turning commands.",
            "Ask the learner to identify the shortest valid sequence.",
        ),
    ),

    "planning": CompetencyDefinition(
        code="planning",
        name="Planning",
        description=(
            "The ability to think through a route and prepare a solution "
            "before testing it."
        ),
        learner_can_statement=(
            "I can think about the whole route before I press Run."
        ),
        observable_behaviours=(
            "Studies the route before selecting commands.",
            "Builds more than one command before pressing Run.",
            "Explains the intended route.",
            "Uses previous results to revise a plan.",
        ),
        evidence_sources=(
            "Planning time before the first Run.",
            "Number of commands placed before testing.",
            "First-attempt success.",
            "Command changes between attempts.",
        ),
        common_misconceptions=(
            "Treating Run as a way to discover every next move.",
            "Confusing fast action with good planning.",
            "Changing commands randomly after an unsuccessful attempt.",
        ),
        teacher_questions=(
            "Where does the Explorer need to finish?",
            "How many moves do you think are needed?",
            "Can you show me the route before pressing Run?",
            "What part of your previous plan will you change?",
        ),
        support_strategies=(
            "Ask the learner to trace the route with a finger.",
            "Use think-aloud teacher modelling.",
            "Pause the learner before Run and ask for a prediction.",
            "Break the route into smaller sections.",
        ),
        extension_strategies=(
            "Ask the learner to plan without moving physical markers.",
            "Introduce alternative routes.",
            "Ask for an estimated command count before planning.",
        ),
    ),

    "direction_awareness": CompetencyDefinition(
        code="direction_awareness",
        name="Direction Awareness",
        description=(
            "The ability to understand orientation and how forward, left, "
            "and right depend on the direction the Explorer is facing."
        ),
        learner_can_statement=(
            "I can tell which way the Explorer is facing and choose the "
            "correct movement or turn."
        ),
        observable_behaviours=(
            "Identifies the Explorer's starting direction.",
            "Chooses left and right relative to the Explorer.",
            "Predicts the Explorer's new facing direction after a turn.",
            "Avoids repeated direction-based blocked moves.",
        ),
        evidence_sources=(
            "Starting-direction selections.",
            "Turn-command accuracy.",
            "Direction-related blocked moves.",
            "Repeated left-right corrections.",
        ),
        common_misconceptions=(
            "Using the learner's own left and right instead of the Explorer's.",
            "Believing left and right remain fixed on the screen.",
            "Assuming a turn command also moves the Explorer forward.",
        ),
        teacher_questions=(
            "Which way is the Explorer facing?",
            "Where is the Explorer's left side now?",
            "After turning, which way will forward take us?",
            "Does a turn move the Explorer to another tile?",
        ),
        support_strategies=(
            "Let the learner physically face the same direction as the Explorer.",
            "Use arrow cards to represent orientation.",
            "Practise turns without forward movement.",
            "Use short routes containing only one turn.",
        ),
        extension_strategies=(
            "Use routes with multiple changes of direction.",
            "Ask the learner to predict final orientation.",
            "Introduce routes that begin facing different directions.",
        ),
    ),

    "independence": CompetencyDefinition(
        code="independence",
        name="Independence",
        description=(
            "The ability to complete a learning task with limited external help."
        ),
        learner_can_statement=(
            "I can try, check, and improve my solution by myself."
        ),
        observable_behaviours=(
            "Begins the task without waiting for direct answers.",
            "Uses available information before requesting a hint.",
            "Corrects errors without teacher intervention.",
            "Completes the mission with limited support.",
        ),
        evidence_sources=(
            "Hints used.",
            "Teacher-support events when later recorded.",
            "Successful completion without intervention.",
            "Reset and retry behaviour.",
        ),
        common_misconceptions=(
            "Believing independence means never asking for help.",
            "Repeatedly using hints without first examining the route.",
            "Waiting for the teacher to supply the next command.",
        ),
        teacher_questions=(
            "What could you try before asking for a hint?",
            "What did the game show you after the last attempt?",
            "Which part can you solve independently?",
        ),
        support_strategies=(
            "Use graduated hints rather than giving the complete answer.",
            "Praise effective self-correction.",
            "Give the learner a clear first step and allow independent continuation.",
        ),
        extension_strategies=(
            "Reduce automatic hints.",
            "Ask the learner to explain a solution to a peer.",
            "Introduce a challenge mission without route highlighting.",
        ),
    ),

    "persistence": CompetencyDefinition(
        code="persistence",
        name="Persistence",
        description=(
            "The ability to continue working constructively after an error "
            "or unsuccessful attempt."
        ),
        learner_can_statement=(
            "I can keep trying and make useful changes when my first plan "
            "does not work."
        ),
        observable_behaviours=(
            "Attempts the task again after an error.",
            "Remains engaged after an unsuccessful Run.",
            "Makes a meaningful adjustment before retrying.",
            "Eventually completes the mission after difficulty.",
        ),
        evidence_sources=(
            "Attempts after blocked or incomplete runs.",
            "Time spent engaged after an error.",
            "Successful recovery.",
            "Changes between command plans.",
        ),
        common_misconceptions=(
            "Believing persistence means repeating an unchanged plan.",
            "Giving up after one unsuccessful attempt.",
            "Making many random changes without reviewing evidence.",
        ),
        teacher_questions=(
            "What did you learn from that attempt?",
            "What is one useful change you can make?",
            "Which part of your plan was already correct?",
        ),
        support_strategies=(
            "Help the learner identify one correct part of the failed plan.",
            "Encourage one change at a time.",
            "Use Billy to normalize mistakes as part of learning.",
        ),
        extension_strategies=(
            "Introduce a route requiring deliberate debugging.",
            "Ask the learner to document each improvement.",
            "Encourage comparison between the first and final solution.",
        ),
    ),

    "problem_solving": CompetencyDefinition(
        code="problem_solving",
        name="Problem Solving",
        description=(
            "The ability to interpret a challenge, test a strategy, use "
            "feedback, and improve the solution."
        ),
        learner_can_statement=(
            "I can use clues from the game to improve my solution."
        ),
        observable_behaviours=(
            "Identifies why a plan did not work.",
            "Changes the relevant command rather than changing randomly.",
            "Uses route and movement feedback.",
            "Develops a more accurate solution across attempts.",
        ),
        evidence_sources=(
            "Differences between successive command plans.",
            "Reduction in errors across attempts.",
            "Recovery after blocked movement.",
            "Final successful solution.",
        ),
        common_misconceptions=(
            "Changing unrelated commands after an error.",
            "Focusing only on the final destination and ignoring the failed step.",
            "Treating feedback as punishment rather than information.",
        ),
        teacher_questions=(
            "At which command did the problem begin?",
            "What evidence tells you that?",
            "Which command should change?",
            "How is this plan better than the previous plan?",
        ),
        support_strategies=(
            "Replay the failed route slowly.",
            "Highlight the first incorrect step.",
            "Ask the learner to compare two command plans.",
            "Model debugging as finding and fixing one problem.",
        ),
        extension_strategies=(
            "Provide more than one possible solution.",
            "Introduce obstacles that require route comparison.",
            "Ask the learner to optimize a working plan.",
        ),
    ),
}

def get_mastery_band(score: int) -> MasteryBand:
    safe_score = max(0, min(100, int(round(score))))

    for band in MASTERY_BANDS:
        if (
            band.minimum_score
            <= safe_score
            <= band.maximum_score
        ):
            return band

    return MASTERY_BANDS[-1]


def get_competency(
    competency_code: str,
) -> CompetencyDefinition:
    try:
        return COMPETENCIES[competency_code]
    except KeyError as error:
        raise ValueError(
            f"Unknown competency: {competency_code}"
        ) from error


def get_stage_one_competencies() -> list[dict[str, Any]]:
    competency_order = (
        "sequencing",
        "planning",
        "direction_awareness",
        "independence",
        "persistence",
        "problem_solving",
    )

    return [
        get_competency(code).to_dict()
        for code in competency_order
    ]


def get_mastery_scale() -> list[dict[str, Any]]:
    return [
        band.to_dict()
        for band in MASTERY_BANDS
    ]