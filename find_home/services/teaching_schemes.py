from dataclasses import dataclass

from .competency_framework import (
    get_competency,
)


@dataclass
class TeachingScheme:
    stage: int

    lesson_title: str

    concept: str

    lesson_duration: str

    learning_objectives: list[str]

    lesson_notes: list[str]

    teacher_demonstration: list[str]

    guided_practice: list[str]

    independent_practice: list[str]

    assessment_focus: list[str]

    reflection_questions: list[str]

    competencies: list[str]


STAGE_ONE = TeachingScheme(

    stage=1,

    lesson_title="Getting Home",

    concept="Sequencing",

    lesson_duration="30 minutes",

    learning_objectives=[

        "Understand that instructions happen in order.",

        "Create a simple movement sequence.",

        "Predict movement before pressing Run.",

        "Correct mistakes after testing.",

    ],

    lesson_notes=[

        "Children are introduced to programming as giving clear instructions.",

        "Stress that computers follow every instruction exactly as written.",

        "Encourage children to think before testing.",

    ],

    teacher_demonstration=[

        "Show the School and Home.",

        "Trace the path with your finger.",

        "Choose commands one at a time.",

        "Read every command aloud.",

        "Press Run.",

        "Discuss why the Explorer arrived home.",

    ],

    guided_practice=[

        "Complete another route together.",

        "Ask learners which command comes next.",

        "Predict movement before every Run.",

    ],

    independent_practice=[

        "Learners complete Stage One individually.",

        "Teacher observes rather than solving.",

        "Billy provides encouragement.",

    ],

    assessment_focus=[

        "Sequencing",

        "Planning",

        "Independence",

        "Persistence",

    ],

    reflection_questions=[

        "Which command came first?",

        "How did you know?",

        "What changed after your first attempt?",

        "What would you do differently next time?",

    ],

    competencies=[

        "sequencing",

        "planning",

        "independence",

        "persistence",

    ],

)

def get_teaching_scheme(stage):

    if stage == 1:

        scheme = STAGE_ONE

    else:

        raise ValueError(
            "Unknown stage."
        )

    competency_details = []

    for code in scheme.competencies:

        competency_details.append(

            get_competency(code).to_dict()

        )

    return {

        "stage": scheme.stage,

        "lesson_title": scheme.lesson_title,

        "concept": scheme.concept,

        "lesson_duration": scheme.lesson_duration,

        "learning_objectives": scheme.learning_objectives,

        "lesson_notes": scheme.lesson_notes,

        "teacher_demonstration": scheme.teacher_demonstration,

        "guided_practice": scheme.guided_practice,

        "independent_practice": scheme.independent_practice,

        "assessment_focus": scheme.assessment_focus,

        "reflection_questions": scheme.reflection_questions,

        "competencies": competency_details,

    }
