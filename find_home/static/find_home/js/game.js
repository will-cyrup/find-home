/* STAGE 1 v2.1 JS PATCH
Replace your current game.js with this version.
*/

document.addEventListener("DOMContentLoaded", () => {
    const MAX_COMMANDS = 20;

    const playerData = document.getElementById("playerData");
    const billySpeech = document.getElementById("billySpeech");
    const commandPickers = document.querySelectorAll("[data-piece-type='block'], [data-action]");
    const connectorPickers = document.querySelectorAll("[data-piece-type='connector']");
    const dropSlots = Array.from(document.querySelectorAll(".drop-slot"));
    const blockSlots = Array.from(document.querySelectorAll(".block-slot"));
    const connectorSlots = Array.from(document.querySelectorAll(".connector-slot"));
    const undoBtn = document.getElementById("undoBtn");
    const resetBtn = document.getElementById("resetBtn");
    const hintBtn = document.getElementById("hintBtn");
    const floatingHintBtn = document.getElementById("floatingHintBtn");
    const runPlanBtn = document.getElementById("runPlanBtn");
    const blocksUsed = document.getElementById("blocksUsed");
    const blocksProgress = document.getElementById("blocksProgress");
    const movesCount = document.getElementById("movesCount");
    const soundToggle = document.getElementById("soundToggle");
    const soundSlider = document.getElementById("soundSlider");
    const stageAmbiance = document.getElementById("stageAmbiance");
    const moveJingle = document.getElementById("moveJingle");
    const turnLeftSound = document.getElementById("turnLeftSound");
    const turnRightSound = document.getElementById("turnRightSound");
    const blockPickupSound = document.getElementById("blockPickupSound");
    const blockSnapSound = document.getElementById("blockSnapSound");
    const victorySound = document.getElementById("victorySound");

    let findHomeSoundEnabled = true;

    if (stageAmbiance) {
        stageAmbiance.volume = 0.30;
    }
    if (moveJingle) {
    moveJingle.volume = 0.35;
    }

    if (turnLeftSound) {
        turnLeftSound.volume = 0.35;
    }

    if (turnRightSound) {
        turnRightSound.volume = 0.35;
    }

    if (blockPickupSound) {
        blockPickupSound.volume = 0.30;
    }

    if (blockSnapSound) {
        blockSnapSound.volume = 0.40;
    }

    if (victorySound) {
        victorySound.volume = 0.55;
    }

    const playerToken = document.getElementById("playerToken");
    const directionBadge = document.getElementById("directionBadge");
    const successPop = document.getElementById("successPop");
    const closeSuccess = document.getElementById("closeSuccess");
    const paletteExpandBtn = document.getElementById("paletteExpandBtn");
    const primaryBlocks = document.getElementById("primaryBlocks");
    const secondaryBlocks = document.getElementById("secondaryBlocks");
    const worldScrollUp = document.getElementById("worldScrollUp");
    const worldScrollDown = document.getElementById("worldScrollDown");
    const worldCoins = [...document.querySelectorAll("[data-coin]")];
    const missionCompletePanel = document.getElementById("missionCompletePanel");
    const missionCompleteTitle = document.getElementById("missionCompleteTitle");
    const missionCompleteText = document.getElementById("missionCompleteText");
    const replayMissionBtn = document.getElementById("replayMissionBtn");
    const continueMissionBtn = document.getElementById("continueMissionBtn");
    const runPreviewRibbon = document.getElementById("runPreviewRibbon");
    const billyPopup = document.getElementById("billyPopup");
    const billyPopupBubble = document.getElementById("billyPopupBubble");
    const visionStatus = document.getElementById("visionStatus");
    const visionStatusTitle = document.getElementById("visionStatusTitle");
    const visionStatusText = document.getElementById("visionStatusText");
    const startingDirectionPanel =
    document.getElementById("startingDirectionPanel");

const startingDirectionOptions =
    document.getElementById("startingDirectionOptions");

    const activePlayer = {
        name: playerData?.dataset.name || "Explorer",
        avatar: playerData?.dataset.avatar || "girl",
        level: Number(playerData?.dataset.level || 1),
        stars: Number(playerData?.dataset.stars || 0)
    };

    const plan = Array.from({ length: MAX_COMMANDS }, () => ({ command: null, connector: null }));

    let startPosition = { x: 2, y: 3 };
    let goalPosition = { x: 5, y: 3 };

    let currentMissionIndex = 0;
    let cyrupCoinsCollected = 0;

    const DESTINATION_CELEBRATION_TIME = 4000;

    /* =========================================================
   FIND HOME LEARNING ANALYTICS
   Records how the learner plans, tests and improves.
   ========================================================= */

let missionAnalytics = null;
let missionTimerInterval = null;

function createMissionAnalytics(mission) {
    const now = Date.now();

    return {
        learnerName: activePlayer.name,
        learnerAvatar: activePlayer.avatar,

        stage: 1,
        level: activePlayer.level,

        missionId: mission.id,
missionTitle: mission.title,
destinationName: mission.destinationName,

missionType:
    mission.missionType || "learning",

startingLocation: {
    x: mission.start?.x ?? null,
    y: mission.start?.y ?? null
},

startingOrientation:
    mission.startDirections?.[0] || "right",

routeConstraints:
    mission.routeConstraints || {},

availableCommands:
    mission.availableCommands || [
        "forward",
        "left",
        "right",
        "back"
    ],

transferProbe:
    mission.transferProbe === true,

assessmentSkill: mission.assessmentSkill,
teacherFocus: mission.teacherFocus,

        missionStartedAt: now,
        missionCompletedAt: null,

        totalTimeSeconds: 0,
        planningTimeSeconds: null,

        attempts: 0,
        successfulRuns: 0,
        blockedRuns: 0,
        incompleteRuns: 0,

        hintsUsed: 0,
        replays: 0,
        resets: 0,
        undos: 0,

        directionChoices: [],
        commandPlans: [],
        finalCommands: [],

        commandsUsed: 0,
        shortestKnownSolution:
            mission.shortestKnownSolution || null,
        efficiencyPercent: null,

        coinsAtStart: cyrupCoinsCollected,
        coinsCollected: 0,

        inputMethod: "screen",
        usedVisionCoding: false,

        completed: false
    };
}

function startMissionAnalytics(mission) {
    window.clearInterval(missionTimerInterval);

    missionAnalytics =
        createMissionAnalytics(mission);

    missionTimerInterval =
        window.setInterval(() => {
            if (!missionAnalytics) {
                return;
            }

            missionAnalytics.totalTimeSeconds =
                Math.floor(
                    (
                        Date.now() -
                        missionAnalytics.missionStartedAt
                    ) / 1000
                );
        }, 1000);
}

function getMissionAnalyticsSnapshot() {
    if (!missionAnalytics) {
        return null;
    }

    return {
        ...missionAnalytics,
        directionChoices: [
            ...missionAnalytics.directionChoices
        ],
        commandPlans:
            missionAnalytics.commandPlans.map(
                (commands) => [...commands]
            ),
        finalCommands: [
            ...missionAnalytics.finalCommands
        ]
    };
}

/* =========================================================
   CYRUP LEARNING EVIDENCE PIPELINE
   Sends gameplay evidence to Django.
   ========================================================= */

async function saveMissionEvidence(success) {
    if (!missionAnalytics) {
        return false;
    }

    const latestCommands =
        missionAnalytics.commandPlans[
            missionAnalytics.commandPlans.length - 1
        ] || [];

    const commandCodes = {
        forward: "F",
        left: "L",
        right: "R",
        back: "B",
        repeat: "REPEAT"
    };

    const movesSequence = latestCommands
        .map((command) => commandCodes[command] || command)
        .join(",");

    missionAnalytics.totalTimeSeconds = Math.floor(
        (
            Date.now() -
            missionAnalytics.missionStartedAt
        ) / 1000
    );

    const payload = {
    stage: currentMissionIndex + 1,
    level: currentMissionIndex + 1,
    success: success,

    moves_sequence: movesSequence,
    moves_count: latestCommands.length,
    time_taken_seconds:
        missionAnalytics.totalTimeSeconds,

    mission_id:
        missionAnalytics.missionId,

    mission_title:
        missionAnalytics.missionTitle,

    destination_name:
    missionAnalytics.destinationName,

mission_type:
    missionAnalytics.missionType,

starting_location:
    missionAnalytics.startingLocation,

starting_orientation:
    missionAnalytics.startingOrientation,

route_constraints:
    missionAnalytics.routeConstraints,

available_commands:
    missionAnalytics.availableCommands,

transfer_probe:
    missionAnalytics.transferProbe,

attempts:
    missionAnalytics.attempts,

    hints_used:
        missionAnalytics.hintsUsed,

    resets_used:
        missionAnalytics.resets,

    replay_count:
        missionAnalytics.replays,

    undos:
        missionAnalytics.undos,

    planning_time_seconds:
        missionAnalytics.planningTimeSeconds,

    blocked_runs:
        missionAnalytics.blockedRuns,

    successful_runs:
        missionAnalytics.successfulRuns,

    incomplete_runs:
        missionAnalytics.incompleteRuns,

    teacher_focus:
        missionAnalytics.teacherFocus,

    assessment_skill:
        missionAnalytics.assessmentSkill,

    shortest_known_solution:
        missionAnalytics.shortestKnownSolution,

    efficiency_percent:
        missionAnalytics.efficiencyPercent,

    coins_collected:
        missionAnalytics.coinsCollected,

    input_method:
        missionAnalytics.inputMethod,

    used_vision_coding:
        missionAnalytics.usedVisionCoding,

    completed:
        success,

    direction_choices:
        missionAnalytics.directionChoices,

    command_plans:
        missionAnalytics.commandPlans,

    final_commands:
        missionAnalytics.finalCommands,

    mission_started_at:
        new Date(
            missionAnalytics.missionStartedAt
        ).toISOString(),

    mission_completed_at:
        success
            ? new Date().toISOString()
            : null
};

    try {
        const response = await fetch(
            "/save-game-session/",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        if (!response.ok) {
            console.error(
                "Game evidence was rejected:",
                response.status,
                await response.text()
            );

            return false;
        }

        const result = await response.json();

        console.log(
            "FIND HOME EVIDENCE SAVED",
            result
        );

        return true;
    } catch (error) {
        console.error(
            "Unable to save gameplay evidence.",
            error
        );

        return false;
    }
}

    /* =========================================================
   JOURNEY GLOW — successful route memory
   ========================================================= */

    let currentAttemptPath = [];

    const completedJourneyTiles = new Set();
    let lastCommittedJourneyKeys = [];

    const journeyGlowTheme =
        activePlayer.avatar === "boy"
            ? "journey-glow-boy"
            : "journey-glow-girl";

    const coinCounter = document.getElementById("coinCounter");
    const destinationCount = document.getElementById("destinationCount");
    const missionPanelTitle = document.getElementById("missionPanelTitle");
    const missionPanelText = document.getElementById("missionPanelText");


const missions = [
    {
        id: "school_to_home",

        title: "Go Home",

        start: {
            x: 2,
            y: 3
        },

        goal: {
            x: 5,
            y: 3
        },

        startDirections: [
            "right"
        ],

        billyStart:
            "Let's go home from school!",

        billyHint:
            "Look at the path carefully. Which block will move the explorer forward?",

        billySuccess:
            "You made it home! Great thinking!",


        transitionMessage:
            "Grandma baked some delicious cookies! Let's visit her next.",

        panelTitle:
            "Go Home",

        panelText:
            "School is over. Let’s walk home together.",

        destinationName:
            "Home",

        destinationType:
            "home",

        celebration:
            "home",

        allowReplay:
            true,

        coinTarget:
            2,

        hintLimit:
            3,

        heritageMoment:
            null,

        teacherFocus:
            "Sequencing forward movements",

        assessmentSkill:
            "sequencing",

        shortestKnownSolution:
        3,

        voicePack:
            null,

        wowMoment:
            null
    },

    {
        id: "home_to_grandma",

        title: "Visit Grandma",

        start: {
            x: 5,
            y: 3
        },

        goal: {
            x: 7,
            y: 6
        },

        startDirections: [
            "right",
            "down"
        ],

        billyStart:
            "Grandma is waiting in her garden!",

        billyHint:
            "There is more than one way to begin. First choose which direction the explorer should face.",

        billySuccess:
            "Wonderful! You found Grandma's Garden!",

        transitionMessage:
            "Great job! Now let's walk to the Bus Stop together.",

        panelTitle:
            "Visit Grandma",

        panelText:
            "Grandma made cookies, but she needs fresh fruit from her garden.",

        destinationName:
            "Grandma",

        destinationType:
            "garden",

        celebration:
            "grandma",

        allowReplay:
            true,

        coinTarget:
            3,

        hintLimit:
            2,

        heritageMoment:
            null,

        teacherFocus:
            "Orientation, turning and route planning",

        assessmentSkill:
            "directional_reasoning",

        voicePack:
            null,

        wowMoment:
            null
    },

    {
        id: "grandma_to_bus",

        title: "Catch the Bus",

        start: {
            x: 7,
            y: 6
        },

        goal: {
            x: 9,
            y: 9
        },

        startDirections: [
            "right"
        ],

        billyStart:
            "Now let's find the bus stop!",

        billyHint:
            "Think about the direction the explorer is facing before adding a turn.",

        billySuccess:
            "Great job! The bus stop is here!",

        transitionMessage:
            "The bus ride is over. Sarah is waiting for us!",

        panelTitle:
            "Catch the Bus",

        panelText:
            "The bus stop is ahead. Let’s find the best path together.",

        destinationName:
            "Bus Stop",

        destinationType:
            "transport",

        celebration:
            "bus_stop",

        allowReplay:
            true,

        coinTarget:
            2,

        hintLimit:
            2,

        heritageMoment:
            null,

        teacherFocus:
            "Combining movement and turning commands",

        assessmentSkill:
            "route_planning",

        voicePack:
            null,

        wowMoment:
            null
    },

    {
        id: "bus_to_sarah",

        title: "Visit Sarah",

        start: {
            x: 9,
            y: 9
        },

        goal: {
            x: 9,
            y: 12
        },

        startDirections: [
            "right"
        ],

        billyStart:
            "Sarah is waiting for us. Let’s find her house!",

        billyHint:
            "Look at the path below the bus stop and think about the turn you need first.",

        billySuccess:
            "You found Sarah! We completed our first big journey!",

        transitionMessage:
            "Fantastic! You completed today's adventure!",

        panelTitle:
            "Visit Sarah",

        panelText:
            "The bus has stopped. Let’s follow the path to Sarah’s house.",

        destinationName:
            "Sarah",

        destinationType:
            "friend",

        celebration:
            "sarah",

        allowReplay:
            true,

        coinTarget:
            2,

        hintLimit:
            2,

        heritageMoment:
            null,

        teacherFocus:
            "Applying a complete sequence independently",

        assessmentSkill:
            "independent_sequencing",

        voicePack:
            null,

        wowMoment:
            null
    }
];

    const directions = ["right", "down", "left", "up"];

const directionData = {
    right: { x: 1, y: 0, arrow: "→" },
    down: { x: 0, y: 1, arrow: "↓" },
    left: { x: -1, y: 0, arrow: "←" },
    up: { x: 0, y: -1, arrow: "↑" }
};

let currentFacing = "right";
let directionChoiceRequired = false;
let directionChoiceCompleted = true;



    const commandNames = {
        forward: "Forward",
        right: "Turn Right",
        left: "Turn Left",
        back: "Back",
        repeat: "Repeat"
    };

    const commandConnectorColors = {
    forward: "green",
    right: "blue",
    left: "purple",
    back: "yellow"
};

const CYRUP_PLANNER_COLUMNS = 4;

    const messages = {
        start: { title: "Great!", text: "Drag puzzle blocks and connectors into your plan." },
        empty: { title: "Add blocks first!", text: "Drag a Forward block into the first empty slot." },
        added: { title: "Nice!", text: "That puzzle piece is now part of your plan." },
        connector: { title: "Good thinking!", text: "You placed a connector between your blocks." },
        reset: { title: "Fresh start!", text: "Your puzzle plan is clear. Try a new route." },
        undo: { title: "No problem!", text: "I removed the last puzzle piece." },
        hint: { title: "Billy hint:", text: "Try placing five Forward blocks, then one Turn Right block." },
        run: { title: "Let’s test it!", text: "Watch each puzzle piece light up as your explorer moves." },
        blocked: { title: "Oops!", text: "This block made the explorer leave the safe path." },
        success: { title: "You found home!", text: "Great sequencing. Your puzzle plan worked!" },
        notHome: { title: "Good try!", text: "Your plan ran, but the explorer has not reached home yet." },
        locked: { title: "Coming soon!", text: "Repeat starts in Level 2. Today we are practising sequencing." }
    };

    let draggedData = null;
    let dragGhost = null;
    let activeDragSource = null;
    let activePointerId = null;
    let isRunning = false;
    let spriteBlinker = null;

    const spriteSources = getSpriteSources();

/* =========================================================
   SMARTER BILLY — CURRENT PLAY SESSION MEMORY
   ========================================================= */

    const billyMemory = {
    missionAttempts: 0,
    replayCount: 0,
    usedVisionCoding: false,
    blockedRuns: 0,
    successfulRuns: 0,
    persistenceMessageGiven: false
};

    function assetBase() {
        return "/static/find_home/img/game_assets/stage_1/";
    }

    function blockSrc(command) {
        const files = {
            forward: "puzzle_blocks/block_forward.png",
            right: "puzzle_blocks/block_turn_right.png",
            left: "puzzle_blocks/block_turn_left.png",
            back: "puzzle_blocks/block_back.png",
            repeat: "puzzle_blocks/block_repeat.png"
        };
        return assetBase() + (files[command] || files.forward);
    }

    function connectorSrc(connector) {
        const files = {
            green: "connectors/connector_green.png",
            blue: "connectors/connector_blue.png",
            purple: "connectors/connector_purple.png",
            yellow: "connectors/connector_yellow.png"
        };
        return assetBase() + (files[connector] || files.green);
    }

    function getSpriteSources() {
        if (!playerToken) return { idle: "", walk: "" };
        const idleSrc = playerToken.getAttribute("src") || "";
        return { idle: idleSrc, walk: idleSrc.replace(".png", "_walk_01.png") };
    }

    function setBillyMessage(message) {
        if (!billySpeech || !message) return;
        billySpeech.innerHTML = `<strong>${message.title}</strong><span>${message.text}</span>`;
    }

    /* =========================================================
   BILLY VOICE — ELEVENLABS
   Speaks Billy's contextual gameplay guidance through the
   protected Django voice endpoint.
   ========================================================= */


function getFindHomeCsrfToken() {
    const csrfInput =
        document.querySelector(
            "#findHomeCsrfForm input[name='csrfmiddlewaretoken']"
        );

    return csrfInput
        ? csrfInput.value
        : "";
}


function showBillyPopup(
    text,
    duration = 3000,
    {
        speak = true
    } = {}
) {
    if (!billyPopup || !billyPopupBubble) {
        return;
    }

    billyPopup.classList.remove(
        "hidden",
        "leaving"
    );

    billyPopupBubble.textContent = text;

    if (speak) {
        speakBilly(text);
    }

    clearTimeout(showBillyPopup.timer);
    clearTimeout(showBillyPopup.hideTimer);

    showBillyPopup.timer = setTimeout(() => {
        billyPopup.classList.add("leaving");

        showBillyPopup.hideTimer = setTimeout(() => {
            billyPopup.classList.add("hidden");
            billyPopup.classList.remove("leaving");
        }, 450);
    }, duration);
}


    const tileMap = new Map();

document.querySelectorAll(".game-board .tile").forEach((tile) => {
    const styleValue = tile.getAttribute("style") || "";

    const xMatch = styleValue.match(/--x:\s*(\d+)/);
    const yMatch = styleValue.match(/--y:\s*(\d+)/);

    if (!xMatch || !yMatch) {
        return;
    }

    const x = Number(xMatch[1]);
    const y = Number(yMatch[1]);

    tileMap.set(`${x},${y}`, tile);
});

function getTile(x, y) {
    return tileMap.get(`${x},${y}`) || null;
}


function getCurrentDestinationTile() {
    return getTile(
        goalPosition.x,
        goalPosition.y
    );
}

/* =========================================================
   LIVING LANDMARK ENGINE
   Gives every important destination a visual identity that
   children can recognise without needing to read its label.
   ========================================================= */

const landmarkClassMap = {
    home: "landmark-home",
    grandma: "landmark-grandma",
    bus_stop: "landmark-bus-stop",
    sarah: "landmark-sarah"
};

function initialiseLivingLandmarks() {
    document
        .querySelectorAll(".living-landmark-aura")
        .forEach((aura) => {
            aura.remove();
        });

    document
        .querySelectorAll(".tile.living-landmark")
        .forEach((tile) => {
            tile.classList.remove(
                "living-landmark",
                "landmark-home",
                "landmark-grandma",
                "landmark-bus-stop",
                "landmark-sarah",
                "is-active-landmark"
            );
        });

    missions.forEach((mission) => {
        if (!mission.goal || !mission.celebration) {
            return;
        }

        const destinationTile = getTile(
            mission.goal.x,
            mission.goal.y
        );

        const landmarkClass =
            landmarkClassMap[mission.celebration];

        if (!destinationTile || !landmarkClass) {
            return;
        }

        destinationTile.classList.add(
            "living-landmark",
            landmarkClass
        );

        const aura = document.createElement("span");

        aura.className = "living-landmark-aura";
        aura.setAttribute("aria-hidden", "true");

        destinationTile.prepend(aura);
    });
}

function updateActiveLivingLandmark() {
    document
        .querySelectorAll(".tile.is-active-landmark")
        .forEach((tile) => {
            tile.classList.remove("is-active-landmark");
        });

    const destinationTile =
        getCurrentDestinationTile();

    if (!destinationTile) {
        return;
    }

    destinationTile.classList.add(
        "is-active-landmark"
    );
}

/* =========================================================
   ACTIVE DESTINATION GLOW
   Shows the learner where the current journey is heading.
   ========================================================= */

function clearDestinationGlow() {
    document
        .querySelectorAll(".destination-goal-glow")
        .forEach((glow) => {
            glow.remove();
        });

    document
        .querySelectorAll(".tile.active-destination")
        .forEach((tile) => {
            tile.classList.remove("active-destination");
        });
}

function showDestinationGlow() {
    clearDestinationGlow();

    const destinationTile = getCurrentDestinationTile();

    if (!destinationTile) {
        return;
    }

    const glowLayer = document.createElement("span");

    glowLayer.className = "destination-goal-glow";
    glowLayer.setAttribute("aria-hidden", "true");

    destinationTile.prepend(glowLayer);
    destinationTile.classList.add("active-destination");
}


function clearDestinationCelebrations() {
    document
        .querySelectorAll(".tile.destination-celebrating")
        .forEach((tile) => {
            tile.classList.remove(
                "destination-celebrating",
                "celebration-home",
                "celebration-grandma",
                "celebration-bus-stop",
                "celebration-sarah"
            );
        });
}


    function canWalkOnTile(tile) {
    if (!tile) {
        return false;
    }

    return (
        tile.classList.contains("path") ||
        tile.classList.contains("bridge") ||
        tile.classList.contains("school-tile") ||
        tile.classList.contains("home-tile") ||
        tile.classList.contains("stage2-destination") ||
        tile.classList.contains("stage3-destination") ||
        tile.classList.contains("stage4-destination")
    );
}

function directionLabel(direction) {
    const labels = {
        right: "Face Right",
        down: "Face Down",
        left: "Face Left",
        up: "Face Up"
    };

    return labels[direction] || direction;
}

function closeStartingDirectionPanel() {
    if (startingDirectionPanel) {
        startingDirectionPanel.classList.add("hidden");
    }
}

function chooseStartingDirection(direction) {
    currentFacing = direction;
    directionChoiceCompleted = true;

    if (missionAnalytics) {
    missionAnalytics.directionChoices.push({
        direction,
        selectedAtSeconds:
            missionAnalytics.totalTimeSeconds
    });
}

    updateDirectionBadge();
    setPlayerFacing();
    closeStartingDirectionPanel();

    setBillyMessage({
        title: "Direction chosen!",
        text: `The explorer is ready to ${directionLabel(direction).toLowerCase()}.`
    });

    showBillyPopup(
        `${directionLabel(direction)} selected. Now build your puzzle plan!`,
        3000
    );
}

function showStartingDirectionChoice(mission) {
    const allowedDirections =
        Array.isArray(mission.startDirections)
            ? mission.startDirections
            : ["right"];

    directionChoiceRequired = allowedDirections.length > 1;
    directionChoiceCompleted = !directionChoiceRequired;

    if (!directionChoiceRequired) {
        currentFacing = allowedDirections[0] || "right";

        updateDirectionBadge();
        setPlayerFacing();
        closeStartingDirectionPanel();

        return;
    }

    if (!startingDirectionPanel || !startingDirectionOptions) {
        directionChoiceCompleted = true;
        currentFacing = allowedDirections[0] || "right";
        updateDirectionBadge();
        setPlayerFacing();
        return;
    }

    startingDirectionOptions.innerHTML = "";

    allowedDirections.forEach((direction) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className =
            `starting-direction-btn direction-${direction}`;

        button.dataset.direction = direction;

        button.innerHTML = `
            <span>${directionData[direction]?.arrow || "→"}</span>
            <strong>${directionLabel(direction)}</strong>
        `;

        button.addEventListener("click", () => {
            chooseStartingDirection(direction);
        });

        startingDirectionOptions.appendChild(button);
    });

    startingDirectionPanel.classList.remove("hidden");

    setBillyMessage({
        title: "Plan before you code!",
        text: "Look at the paths and choose which way the explorer should face."
    });

    showBillyPopup(
        "Which direction should we face before building our plan?",
        6000
    );
}

function turnFacing(command) {
    let index = directions.indexOf(currentFacing);

    if (command === "right") {
        index = (index + 1) % directions.length;
    }

    if (command === "left") {
        index = (index + directions.length - 1) % directions.length;
    }

    currentFacing = directions[index];
}

function getNextPosition(current, command) {
    if (command === "right" || command === "left") {
        turnFacing(command);

        return {
            x: current.x,
            y: current.y
        };
    }

    let moveDirection = currentFacing;

    if (command === "back") {
        const index = directions.indexOf(currentFacing);
        moveDirection = directions[(index + 2) % directions.length];
    }

    const move = directionData[moveDirection];

    return {
        x: current.x + move.x,
        y: current.y + move.y
    };
}
    function setPlayerSprite(type = "idle") {
        if (!playerToken) return;
        const nextSrc = type === "walk" ? spriteSources.walk : spriteSources.idle;
        if (nextSrc && playerToken.getAttribute("src") !== nextSrc) playerToken.setAttribute("src", nextSrc);
    }

    function startWalkSpriteLoop() {
        if (!playerToken) return;
        stopWalkSpriteLoop();
        let walking = false;
        playerToken.classList.add("walking-now");
        spriteBlinker = setInterval(() => {
            walking = !walking;
            setPlayerSprite(walking ? "walk" : "idle");
        }, 190);
    }

    function stopWalkSpriteLoop() {
        if (spriteBlinker) {
            clearInterval(spriteBlinker);
            spriteBlinker = null;
        }
        if (playerToken) {
            playerToken.classList.remove("walking-now");
            setPlayerSprite("idle");
        }
    }

    function updateDirectionBadge() {
    if (directionBadge) {
        directionBadge.textContent = directionData[currentFacing]?.arrow || "→";
    }
}

    function setPlayerFacing() {
    if (!playerToken) return;

    playerToken.classList.remove("face-right", "face-left", "face-up", "face-down");
    playerToken.classList.add(`face-${currentFacing}`);
}

    function movePlayerToTile(x, y, command = "forward") {
    const tile = getTile(x, y);

    if (!tile || !playerToken) {
        return;
    }

    tile.appendChild(playerToken);

    if (directionBadge) {
        tile.appendChild(directionBadge);
    }

    updateDirectionBadge();
    setPlayerFacing();
}

    function clearVisited() {
        document.querySelectorAll(".tile.visited, .tile.blocked-shake, .tile.step-glow").forEach((tile) => {
            tile.classList.remove("visited", "blocked-shake", "step-glow");
        });
        dropSlots.forEach((slot) => slot.classList.remove("active-step", "error-step"));
    }

function collectCoinAtTile(tile) {
    if (!tile || !tile.dataset.coin) return;

    if (tile.dataset.collected === "true") return;

    tile.dataset.collected = "true";
    tile.classList.add("coin-collected");

    cyrupCoinsCollected += 1;
    updateProgressHud();

    const coinImg = tile.querySelector("img");
    if (coinImg && coinCounter) {
        flyCoinToCounter(coinImg);
    }
}

function flyCoinToCounter(coinImg) {
    const startRect = coinImg.getBoundingClientRect();
    const endRect = coinCounter.getBoundingClientRect();

    const flyingCoin = coinImg.cloneNode(true);
    flyingCoin.classList.add("flying-coin");

    document.body.appendChild(flyingCoin);

    flyingCoin.style.left = `${startRect.left}px`;
    flyingCoin.style.top = `${startRect.top}px`;

    requestAnimationFrame(() => {
        flyingCoin.style.transform = `translate(${endRect.left - startRect.left}px, ${endRect.top - startRect.top}px) scale(0.35)`;
        flyingCoin.style.opacity = "0";
    });

    setTimeout(() => {
        flyingCoin.remove();
    }, 650);
}

    function journeyTileKey(x, y) {
    return `${x},${y}`;
}

function rememberCurrentAttemptTile(x, y) {
    const key = journeyTileKey(x, y);

    const alreadyRecorded = currentAttemptPath.some(
        (step) => step.key === key
    );

    if (alreadyRecorded) {
        return;
    }

    currentAttemptPath.push({
        key,
        x,
        y
    });
}

function clearCurrentAttemptPath() {
    currentAttemptPath = [];

    document
        .querySelectorAll(".tile.visited")
        .forEach((tile) => {
            tile.classList.remove("visited");
        });
}

function renderCompletedJourneyTile(x, y) {
    const tile = getTile(x, y);

    if (!tile) {
        return;
    }

    tile.classList.add(
        "journey-completed",
        journeyGlowTheme
    );
}

function commitSuccessfulJourney() {
    lastCommittedJourneyKeys = [];

    currentAttemptPath.forEach((step) => {
        completedJourneyTiles.add(step.key);
        lastCommittedJourneyKeys.push(step.key);

        renderCompletedJourneyTile(
            step.x,
            step.y
        );
    });
}

function renderCompletedJourney() {
    completedJourneyTiles.forEach((key) => {
        const [x, y] = key
            .split(",")
            .map(Number);

        renderCompletedJourneyTile(x, y);
    });
}

function removeLastCommittedJourney() {
    lastCommittedJourneyKeys.forEach((key) => {
        completedJourneyTiles.delete(key);

        const [x, y] = key
            .split(",")
            .map(Number);

        const tile = getTile(x, y);

        if (!tile) {
            return;
        }

        tile.classList.remove(
            "journey-completed",
            "journey-glow-boy",
            "journey-glow-girl",
            "journey-celebration",
            "visited",
            "step-glow"
        );
    });

    lastCommittedJourneyKeys = [];
    clearCurrentAttemptPath();
    clearVisited();
    renderCompletedJourney();
}

function celebrateCompletedJourneyPath() {
    const completedTiles = document.querySelectorAll(
        ".tile.journey-completed"
    );

    completedTiles.forEach((tile, index) => {
        window.setTimeout(() => {
            tile.classList.add("journey-celebration");

            window.setTimeout(() => {
                tile.classList.remove("journey-celebration");
            }, 900);
        }, index * 55);
    });
}


function markVisited(x, y) {
    const tile = getTile(x, y);

    if (!tile) {
        return;
    }

    rememberCurrentAttemptTile(x, y);

    tile.classList.add(
        "visited",
        "step-glow"
    );

    collectCoinAtTile(tile);

    setTimeout(() => {
        tile.classList.remove("step-glow");
    }, 650);
}

    function renderPlanner(activeIndex = -1) {
        blockSlots.forEach((slot) => {
            const index = Number(slot.dataset.index);
            const command = plan[index]?.command;
            slot.innerHTML = "";
            slot.classList.toggle("active-step", index === activeIndex);
            if (command) {
                const img = document.createElement("img");
                img.src = blockSrc(command);
                img.alt = commandNames[command] || command;
                slot.appendChild(img);
            }
        });

        connectorSlots.forEach((slot) => {
    const index = Number(slot.dataset.index);
    const connector = plan[index]?.connector;

    slot.innerHTML = "";
    slot.classList.toggle("active-step", index === activeIndex);

    if (connector) {
        const img = document.createElement("img");
        img.src = connectorSrc(connector);
        img.alt = `${connector} connector`;
        slot.appendChild(img);
    }
});

        const commands = getCommands();
        if (blocksUsed) blocksUsed.textContent = commands.length;
        if (movesCount) movesCount.textContent = commands.length;
        if (blocksProgress) blocksProgress.style.width = `${Math.min((commands.length / 10) * 100, 100)}%`;
    }

    function setPlannerActiveStep(activeIndex = -1) {
    blockSlots.forEach((slot) => {
        const index = Number(slot.dataset.index);

        slot.classList.toggle(
            "active-step",
            index === activeIndex
        );
    });

    connectorSlots.forEach((slot) => {
        const index = Number(slot.dataset.index);

        slot.classList.toggle(
            "active-step",
            index === activeIndex
        );
    });
}

    function getCommands() {
    const result = [];

    for (let i = 0; i < plan.length; i++) {
        if (plan[i].command) {
            result.push(plan[i].command);
        }
    }

    return result;
}

function buildCyrupExecutionPath() {
    const firstCommandIndex = plan.findIndex(
        (item) => Boolean(item.command)
    );

    if (firstCommandIndex === -1) {
        return {
            valid: false,
            reason: "empty",
            commands: [],
            indexes: []
        };
    }

    const commands = [];
    const indexes = [];

    let currentIndex = firstCommandIndex;

    while (
        currentIndex >= 0 &&
        currentIndex < plan.length
    ) {
        const currentItem = plan[currentIndex];

        if (!currentItem?.command) {
            break;
        }

        const currentCommand = currentItem.command;
        const currentConnector = currentItem.connector;

        commands.push(currentCommand);
        indexes.push(currentIndex);

        /*
         * CYRUP RULES 2 + 3
         *
         * A connector belongs to the puzzle piece above it.
         * Its colour must therefore match that source command.
         */
        if (currentConnector) {
            const requiredConnectorColor =
                commandConnectorColors[currentCommand];

            if (
                !requiredConnectorColor ||
                currentConnector !== requiredConnectorColor
            ) {
                return {
                    valid: false,
                    reason: "connector-color",
                    commands,
                    indexes,
                    sourceIndex: currentIndex,
                    expectedConnector: requiredConnectorColor,
                    actualConnector: currentConnector
                };
            }

            /*
             * CYRUP RULES 4, 5, 6 + 9
             *
             * The connector changes control flow immediately.
             *
             * It drops vertically into the same column on the
             * next row. Any remaining pieces to the right on the
             * current row are ignored. Any pieces to the left on
             * the destination row are also ignored.
             */
            const nextRowIndex =
                currentIndex + CYRUP_PLANNER_COLUMNS;

            if (
                nextRowIndex >= plan.length ||
                !plan[nextRowIndex]?.command
            ) {
                return {
                    valid: false,
                    reason: "connector-destination",
                    commands,
                    indexes,
                    sourceIndex: currentIndex,
                    destinationIndex: nextRowIndex
                };
            }

            currentIndex = nextRowIndex;
            continue;
        }

        /*
         * CYRUP RULE 1
         *
         * With no connector, execution continues only to the
         * right inside the current row.
         */
        const currentColumn =
            currentIndex % CYRUP_PLANNER_COLUMNS;

        const isLastColumn =
            currentColumn ===
            CYRUP_PLANNER_COLUMNS - 1;

        if (isLastColumn) {
            /*
             * CYRUP RULE 7
             *
             * Reaching the edge of a row does NOT automatically
             * wrap onto the next row.
             */
            break;
        }

        const nextIndex = currentIndex + 1;

        if (!plan[nextIndex]?.command) {
            break;
        }

        currentIndex = nextIndex;
    }

    /*
     * If there are puzzle pieces on a lower row that were not
     * reached through the execution path, determine whether they
     * represent an illegal attempted continuation.
     *
     * Pieces intentionally skipped because a connector already
     * redirected execution are allowed and simply remain outside
     * the executable path.
     */
    const lastExecutedIndex =
        indexes[indexes.length - 1];

    const lastExecutedRow =
        Math.floor(
            lastExecutedIndex /
            CYRUP_PLANNER_COLUMNS
        );

    const lastExecutedItem =
        plan[lastExecutedIndex];

    if (!lastExecutedItem.connector) {
        const hasCommandsOnLowerRows =
            plan.some((item, index) => {
                if (!item.command) {
                    return false;
                }

                const row =
                    Math.floor(
                        index /
                        CYRUP_PLANNER_COLUMNS
                    );

                return row > lastExecutedRow;
            });

        if (hasCommandsOnLowerRows) {
            return {
                valid: false,
                reason: "missing-connector",
                commands,
                indexes,
                sourceIndex: lastExecutedIndex
            };
        }
    }

    return {
        valid: true,
        reason: null,
        commands,
        indexes
    };
}

    function firstEmptyBlockSlotIndex() {
        return plan.findIndex((item) => !item.command);
    }

    function lastFilledBlockSlotIndex() {
        let last = -1;
        plan.forEach((item, index) => {
            if (item.command) last = index;
        });
        return last;
    }

    function placeBlock(index, command) {
        if (isRunning) return;
        if (command === "repeat") {
            setBillyMessage(messages.locked);
            return;
        }
        if (index < 0 || index >= MAX_COMMANDS) return;
        plan[index].command = command;
        renderPlanner();
        setBillyMessage(messages.added);
    }

    function placeConnector(index, connector) {
        if (isRunning) return;
        if (index < 0 || index >= MAX_COMMANDS) return;
        plan[index].connector = connector;
        renderPlanner();
        setBillyMessage(messages.connector);
    }

    function undoPlan() {
        if (isRunning) return;

            if (missionAnalytics) {
        missionAnalytics.undos += 1;
    }
        const last = lastFilledBlockSlotIndex();
        if (last === -1) {
            setBillyMessage(messages.empty);
            return;
        }
        plan[last].command = null;
        plan[last].connector = null;
        if (last > 0) plan[last - 1].connector = null;
        renderPlanner();
        setBillyMessage(messages.undo);
    }

    function resetPlan({
    restoreMissionCoins = true,
    reopenDirectionChoice = true
        } = {}) {

        clearDestinationCelebrations();

        if (isRunning) return;
        plan.forEach((item) => {
            item.command = null;
            item.connector = null;
        });
        renderPlanner();
        clearVisited();
        stopWalkSpriteLoop();

        const mission = getCurrentMission();

        currentFacing =
            mission.startDirections?.[0] || "right";

        updateDirectionBadge();
        setPlayerFacing();


        movePlayerToTile(startPosition.x, startPosition.y, "forward");
        if (playerToken) playerToken.classList.remove("success-hop", "is-moving");

        if (restoreMissionCoins) {
        resetMissionCoinsAndSubtract();
    }

        setBillyMessage(messages.reset);

        if (reopenDirectionChoice) {
    window.setTimeout(() => {
        showStartingDirectionChoice(mission);
    }, 400);
    }
}

    function wait(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async function speakBillyThen(
    text,
    {
        pauseAfter = 250
    } = {}
) {
    const cleanText =
        String(text || "").trim();

    if (!cleanText) {
        return;
    }

    await speakBilly(cleanText);

    if (pauseAfter > 0) {
        await wait(pauseAfter);
    }
}
    function getCurrentMission() {
    return missions[currentMissionIndex];
}

function currentMissionData() {
    return missions[currentMissionIndex] || missions[0];
}

const journeyStops = [
    "journey-school",
    "journey-home",
    "journey-grandma",
    "journey-bus",
    "journey-sarah"
];

function updateProgressHud() {
    if (coinCounter) {
        coinCounter.textContent = cyrupCoinsCollected;
    }

    if (movesCount) {
        movesCount.textContent = getCommands().length;
    }

    if (destinationCount) {
        destinationCount.textContent = `${currentMissionIndex + 1}/${missions.length}`;
    }
}

function updateJourneyTracker() {

    journeyStops.forEach((id, index) => {

        const stop = document.getElementById(id);

        if (!stop) return;

        stop.classList.remove("completed");
        stop.classList.remove("current");

        if (index < currentMissionIndex + 1) {
            stop.classList.add("completed");
        }

        if (index === currentMissionIndex + 1) {
            stop.classList.remove("completed");
            stop.classList.add("current");
        }

    });

}

async function applyMission(mission) {
    startPosition = { ...mission.start };
    goalPosition = { ...mission.goal };

    startMissionAnalytics(mission);

    currentFacing =
        mission.startDirections?.[0] || "right";

    updateDirectionBadge();
    setPlayerFacing();
    movePlayerToTile(
        startPosition.x,
        startPosition.y,
        "forward"
    );

    renderCompletedJourney();
    updateJourneyTracker();
    updateProgressHud();
    showDestinationGlow();
    updateActiveLivingLandmark();

    if (continueMissionBtn) {
    continueMissionBtn.disabled = false;
    continueMissionBtn.textContent = "Continue →";
    continueMissionBtn.classList.remove("journey-finished-btn");
}

if (replayMissionBtn) {
    replayMissionBtn.textContent = "↻ Replay";
}

    if (missionPanelTitle) {
    missionPanelTitle.textContent = mission.panelTitle || mission.title;
}

    if (missionPanelText) {
    missionPanelText.textContent = mission.panelText || mission.billyStart;
}

    setBillyMessage({
        title: mission.title,
        text: mission.billyStart
    });

    showBillyPopup(
    mission.billyStart,
    3000,
    {
        speak: false
    }
);

await speakBillyThen(
    mission.billyStart
);

showStartingDirectionChoice(
    mission
);
}

function showMissionCompletePanel() {
    const mission = getCurrentMission();
    const isFinalMission = currentMissionIndex === missions.length - 1;

    if (!missionCompletePanel) {
        return;
    }

    if (missionCompleteTitle) {
        missionCompleteTitle.textContent = isFinalMission
            ? "Journey complete!"
            : "Destination reached!";
    }

    if (missionCompleteText) {
        missionCompleteText.textContent = isFinalMission
            ? "You helped the explorer travel from School to Home, Grandma, the Bus Stop, and Sarah!"
            : mission.billySuccess;
    }

    if (replayMissionBtn) {
        replayMissionBtn.textContent = isFinalMission
            ? "↻ Replay Final Journey"
            : "↻ Replay";
    }

    if (continueMissionBtn) {
        continueMissionBtn.textContent = isFinalMission
            ? "Stage 1 Complete ✓"
            : "Continue →";

        continueMissionBtn.disabled = isFinalMission;
        continueMissionBtn.classList.toggle(
            "journey-finished-btn",
            isFinalMission
        );
    }

    missionCompletePanel.classList.remove("hidden");
}

function resetCoinsVisualOnly() {
    worldCoins.forEach((coin) => {
        coin.dataset.collected = "false";
        coin.classList.remove("coin-collected");

        const img = coin.querySelector("img");
        if (img) {
            img.style.opacity = "";
            img.style.transform = "";
        }
    });
}

function resetCoins() {
    resetCoinsVisualOnly();
}

function replayCurrentMission() {
    billyMemory.replayCount += 1;

    if (missionAnalytics) {
    missionAnalytics.replays += 1;
}

    clearDestinationCelebrations();

    resetVisionSequenceOnPageLoad();
    removeLastCommittedJourney();

    if (missionCompletePanel) {
        missionCompletePanel.classList.add("hidden");
    }

    resetPlan();
    applyMission(getCurrentMission());

    window.setTimeout(() => {
        if (billyMemory.replayCount === 1) {
            setBillyMessage({
                title: "Let’s explore again!",
                text: "Trying a journey again can help us discover a different solution."
            });

            showBillyPopup(
                "Let’s explore the journey again and test another idea!",
                3000
            );
        }
    }, 700);
}

function resetMissionCoinsAndSubtract() {
    worldCoins.forEach((coin) => {
        if (coin.dataset.collected === "true") {
            coin.dataset.collected = "false";
            coin.classList.remove("coin-collected");
            cyrupCoinsCollected = Math.max(0, cyrupCoinsCollected - 1);
        }
    });

    updateProgressHud();
}

async function continueToNextMission() {
    if (isRunning) {
        return;
    }

    const completedMission = currentMissionData();

    clearDestinationCelebrations();

    if (missionCompletePanel) {
        missionCompletePanel.classList.add("hidden");
    }

    if (currentMissionIndex >= missions.length - 1) {
        return;
    }

    if (continueMissionBtn) {
        continueMissionBtn.disabled = true;
    }

    const transitionMessage =
        completedMission.transitionMessage ||
        "Wonderful! Let’s continue to our next destination.";

    setBillyMessage({
        title: "Our journey continues!",
        text: transitionMessage
    });

    showBillyPopup(
    transitionMessage,
    3000,
    {
        speak: false
    }
);

/*
 * Billy completes the transition message before the
 * next mission introduces itself.
 */
await speakBilly(
    transitionMessage
);

await wait(250);

currentMissionIndex += 1;

    resetPlan({
        restoreMissionCoins: false,
        reopenDirectionChoice: false
    });

    resetCoinsVisualOnly();

    await applyMission(
        currentMissionData()
    );
}

function playDestinationCelebration(mission) {
    const destinationTile = getCurrentDestinationTile();

    if (!destinationTile || !mission) {
        return;
    }

    clearDestinationCelebrations();
    clearDestinationGlow();

    const celebrationClassMap = {
        home: "celebration-home",
        grandma: "celebration-grandma",
        bus_stop: "celebration-bus-stop",
        sarah: "celebration-sarah"
    };

    const celebrationClass =
        celebrationClassMap[mission.celebration];

    destinationTile.classList.add(
        "destination-celebrating"
    );

    if (celebrationClass) {
        destinationTile.classList.add(
            celebrationClass
        );
    }

    window.setTimeout(() => {
    destinationTile.classList.remove(
        "destination-celebrating",
        "celebration-home",
        "celebration-grandma",
        "celebration-bus-stop",
        "celebration-sarah"
    );
}, 3200);
}

function advanceMission() {
    const currentMission = currentMissionData();

    playDestinationCelebration(
        currentMission
    );

    setBillyMessage({
        title: currentMission.title,
        text: currentMission.billySuccess
    });

    showBillyPopup(
        currentMission.billySuccess,
        3000
    );

    window.setTimeout(() => {
        showMissionCompletePanel();
    }, DESTINATION_CELEBRATION_TIME);
}



    function showRunPreview(commands) {

    if (!runPreviewRibbon) return;

    runPreviewRibbon.innerHTML = "";

    commands.forEach((command, index) => {

        const img = document.createElement("img");

        img.src = blockSrc(command);

        img.alt = commandNames[command] || command;

        img.dataset.previewIndex = index;

        runPreviewRibbon.appendChild(img);

    });

    runPreviewRibbon.classList.remove("hidden");

}

function updateRunPreview(activeIndex) {

    if (!runPreviewRibbon) return;

    runPreviewRibbon
        .querySelectorAll("img")
        .forEach((img, index) => {

            img.classList.toggle(
                "active-preview",
                index === activeIndex
            );

        });

}

function hideRunPreview() {

    if (!runPreviewRibbon) return;

    runPreviewRibbon.classList.add("hidden");

}

    function animatePlayerMove(nextTile, command) {
    return new Promise((resolve) => {
        if (!playerToken || !nextTile) {
            resolve();
            return;
        }

        const startRect = playerToken.getBoundingClientRect();

        nextTile.appendChild(playerToken);

        if (directionBadge) {
            nextTile.appendChild(directionBadge);
        }

        updateDirectionBadge();
        setPlayerFacing();

        const endRect = playerToken.getBoundingClientRect();

        const deltaX = startRect.left - endRect.left;
        const deltaY = startRect.top - endRect.top;

        playerToken.style.transition = "none";
        playerToken.style.transform =
            `translate3d(${deltaX}px, ${deltaY}px, 0)`;

        /*
         * Force the browser to register the starting position
         * before applying the animated destination.
         */
        void playerToken.offsetWidth;

        playerToken.classList.add("is-moving");
        startWalkSpriteLoop();

        let movementFinished = false;

        const finishMovement = () => {
            if (movementFinished) {
                return;
            }

            movementFinished = true;

            playerToken.removeEventListener(
                "transitionend",
                handleTransitionEnd
            );

            window.clearTimeout(fallbackTimer);

            playerToken.style.transition = "";
            playerToken.style.transform = "";

            playerToken.classList.remove("is-moving");
            stopWalkSpriteLoop();

            resolve();
        };

        const handleTransitionEnd = (event) => {
            if (
                event.target === playerToken &&
                event.propertyName === "transform"
            ) {
                finishMovement();
            }
        };

        playerToken.addEventListener(
            "transitionend",
            handleTransitionEnd
        );

        const fallbackTimer = window.setTimeout(
            finishMovement,
        860
        );

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                playerToken.style.transition =
                    "transform 760ms cubic-bezier(.22,.72,.28,1)";

                playerToken.style.transform =
                    "translate3d(0, 0, 0)";
            });
        });
    });
}

async function runPlan() {
    if (isRunning) return;

    const placedCommands = getCommands();

    if (placedCommands.length === 0) {
        setBillyMessage(messages.empty);
        return;
    }

    const cyrupProgram =
        buildCyrupExecutionPath();

    if (!cyrupProgram.valid) {
        if (
            cyrupProgram.reason ===
            "connector-color"
        ) {
            setBillyMessage({
                title: "Check your connector!",
                text: "The connector must match the colour of the puzzle piece above it."
            });

            showBillyPopup(
                "Match the connector to the puzzle piece above it.",
                3000
            );

            return;
        }

        if (
            cyrupProgram.reason ===
            "connector-destination"
        ) {
            setBillyMessage({
                title: "Connect to a puzzle piece!",
                text: "Your connector needs a puzzle piece directly below it on the next line."
            });

            showBillyPopup(
                "Put a puzzle piece where your connector lands.",
                3000
            );

            return;
        }

        if (
            cyrupProgram.reason ===
            "missing-connector"
        ) {
            setBillyMessage({
                title: "Connect your lines!",
                text: "Use a connector when your code moves down to another line."
            });

            showBillyPopup(
                "You need a connector to move down to the next line.",
                3000
            );

            return;
        }

        return;
    }

    const commands =
        cyrupProgram.commands;

    const commandPlanIndexes =
        cyrupProgram.indexes;


    if (
    directionChoiceRequired &&
    !directionChoiceCompleted
) {
    setBillyMessage({
        title: "Choose a direction first!",
        text: "Pick which way the explorer should face before running the plan."
    });

    showBillyPopup(
        "Choose the explorer’s starting direction first.",
        3000
    );

    startingDirectionPanel?.classList.remove("hidden");
    return;
}



    billyMemory.missionAttempts += 1;

if (missionAnalytics) {
    missionAnalytics.attempts += 1;

    if (
        missionAnalytics.planningTimeSeconds === null
    ) {
        missionAnalytics.planningTimeSeconds =
            missionAnalytics.totalTimeSeconds;
    }

    missionAnalytics.commandPlans.push(
        [...commands]
    );

    missionAnalytics.commandsUsed =
        commands.length;

    missionAnalytics.usedVisionCoding =
        billyMemory.usedVisionCoding;

    missionAnalytics.inputMethod =
        billyMemory.usedVisionCoding
            ? "vision_coding"
            : "screen";
}

isRunning = true;

    clearCurrentAttemptPath();
    clearVisited();
    renderCompletedJourney();


    updateDirectionBadge();
    setPlayerFacing();

    let current = { ...startPosition };
    let blocked = false;

    movePlayerToTile(current.x, current.y, "forward");
    markVisited(current.x, current.y);

    if (playerToken) playerToken.classList.remove("success-hop");

    setBillyMessage(messages.run);

showBillyPopup(
    "Let’s test your puzzle plan!",
    3000,
    {
        speak: false
    }
);

showRunPreview(commands);

await speakBilly(
    "Let’s test your puzzle plan!"
);

await wait(180);

for (let index = 0; index < commands.length; index++) {
        const command = commands[index];

        setPlannerActiveStep(
        commandPlanIndexes[index]
        );
        updateRunPreview(index);

        const next = getNextPosition(current, command);

        updateDirectionBadge();
        setPlayerFacing();

        if (command === "left") {
            playFindHomeSound(turnLeftSound);
        }

        if (command === "right") {
            playFindHomeSound(turnRightSound);
        }

        await wait(180);

        if (!canWalkOnTile(getTile(next.x, next.y))) {
            const blockedTile = getTile(next.x, next.y);

            if (blockedTile) blockedTile.classList.add("blocked-shake");
            if (blockSlots[index]) blockSlots[index].classList.add("error-step");

            billyMemory.blockedRuns += 1;

            if (missionAnalytics) {
                missionAnalytics.blockedRuns += 1;
            }

            setBillyMessage(messages.blocked);

            if (
            billyMemory.blockedRuns >= 2 &&
            !billyMemory.persistenceMessageGiven
            ) {
            billyMemory.persistenceMessageGiven = true;

            showBillyPopup(
             "I like how you keep testing your ideas. Great programmers learn by debugging!",
            3000
             );
        } else {
            showBillyPopup(
                "Oops! That path is blocked. Try debugging your plan.",
                3000
            );
        }

            blocked = true;
            break;
        }

        if (next.x === current.x && next.y === current.y) {
            await wait(350);
        } else {
        playFindHomeSound(moveJingle);

        await animatePlayerMove(
                getTile(next.x, next.y),
                command
            );
        }

        current = next;
        markVisited(current.x, current.y);
    }

    setPlannerActiveStep();
    await wait(220);

    if (!blocked && current.x === goalPosition.x && current.y === goalPosition.y) {
    billyMemory.successfulRuns += 1;

    if (missionAnalytics) {
    missionAnalytics.successfulRuns += 1;
    missionAnalytics.completed = true;

    missionAnalytics.missionCompletedAt =
        Date.now();

    missionAnalytics.totalTimeSeconds =
        Math.floor(
            (
                missionAnalytics.missionCompletedAt -
                missionAnalytics.missionStartedAt
            ) / 1000
        );

    missionAnalytics.finalCommands =
        [...commands];

        if (
    missionAnalytics.shortestKnownSolution &&
    commands.length > 0
) {
    missionAnalytics.efficiencyPercent =
        Math.min(
            100,
            (
                missionAnalytics.shortestKnownSolution /
                commands.length
            ) * 100
        );
}

    missionAnalytics.coinsCollected =
        Math.max(
            0,
            cyrupCoinsCollected -
            missionAnalytics.coinsAtStart
        );

    window.clearInterval(
        missionTimerInterval
    );

    console.log(
        "FIND HOME MISSION ANALYTICS",
        getMissionAnalyticsSnapshot()
    );
}

    if (playerToken) {
        playerToken.classList.add("success-hop");
    }

    commitSuccessfulJourney();
    celebrateCompletedJourneyPath();

    playFindHomeSound(victorySound);

    advanceMission();

        } else if (!blocked) {
        if (missionAnalytics) {
            missionAnalytics.incompleteRuns += 1;
        }

        setBillyMessage(messages.notHome);
    }

    const attemptSucceeded =
        !blocked &&
        current.x === goalPosition.x &&
        current.y === goalPosition.y;

    await saveMissionEvidence(
        attemptSucceeded
    );

    setTimeout(hideRunPreview, 1200);

if (
    blocked ||
    !(current.x === goalPosition.x && current.y === goalPosition.y)
) {
    clearCurrentAttemptPath();
    clearVisited();
    renderCompletedJourney();

    const mission = getCurrentMission();

    currentFacing =
        mission.startDirections?.[0] || "right";

    updateDirectionBadge();
    setPlayerFacing();

    movePlayerToTile(
        startPosition.x,
        startPosition.y,
        "forward"
    );

    if (
    Array.isArray(mission.startDirections) &&
    mission.startDirections.length > 1
) {
    const retryDirectionMessage =
        `That plan didn't get us to ${mission.destinationName}. ` +
        `Let's try again! Choose which way you want to face, then build a new plan.`;

    setBillyMessage({
        title: "Let’s try another idea!",
        text: retryDirectionMessage
    });

    showBillyPopup(
        retryDirectionMessage,
        5000,
        {
            speak: false
        }
    );

    await speakBillyThen(
        retryDirectionMessage,
        {
            pauseAfter: 300
        }
    );
}

showStartingDirectionChoice(mission);
}

isRunning = false;
}


/* =========================================================
   PUZZLE DRAG EXPERIENCE
   Mouse + touch + interactive whiteboard support
   ========================================================= */

function createDragGhost(source, clientX, clientY) {
    removeDragGhost();

    const sourceImage = source.querySelector("img");

    if (!sourceImage) {
        return;
    }

    dragGhost = sourceImage.cloneNode(true);
    dragGhost.classList.add("puzzle-drag-ghost");

    if (
    source.dataset.pieceType === "connector"
) {
    dragGhost.classList.add(
        "drag-ghost-connector"
    );
}

    document.body.appendChild(dragGhost);

    moveDragGhost(clientX, clientY);

    source.classList.add("is-being-dragged");
}

function moveDragGhost(clientX, clientY) {
    if (!dragGhost) {
        return;
    }

    dragGhost.style.left = `${clientX}px`;
    dragGhost.style.top = `${clientY}px`;
}

function removeDragGhost() {
    if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
    }

    if (activeDragSource) {
        activeDragSource.classList.remove(
            "is-being-dragged"
        );
    }

    document
        .querySelectorAll(".drop-slot.drag-over")
        .forEach((slot) => {
            slot.classList.remove("drag-over");
        });
}

function getDropSlotAtPoint(clientX, clientY) {
    const element =
        document.elementFromPoint(clientX, clientY);

    return element?.closest(".drop-slot") || null;
}

function canDropPieceOnSlot(slot, data) {
    if (!slot || !data) {
        return false;
    }

    const slotType = slot.dataset.slotType;

    return (
        slotType === data.pieceType
    );
}

function placeDraggedPiece(slot, data) {
    if (!canDropPieceOnSlot(slot, data)) {
        return false;
    }

    const index = Number(slot.dataset.index);

    if (
        data.pieceType === "block" &&
        data.command
    ) {
        placeBlock(index, data.command);
        return true;
    }

    if (
        data.pieceType === "connector" &&
        data.connector
    ) {
        placeConnector(index, data.connector);
        return true;
    }

    return false;
}

function finishPointerDrag(clientX, clientY) {
    const targetSlot =
        getDropSlotAtPoint(clientX, clientY);

    const pieceWasPlaced =
        placeDraggedPiece(
            targetSlot,
            draggedData
        );

    if (pieceWasPlaced && targetSlot) {
        playFindHomeSound(blockSnapSound);
        targetSlot.classList.add(
            "puzzle-piece-landed"
        );

        window.setTimeout(() => {
            targetSlot.classList.remove(
                "puzzle-piece-landed"
            );
        }, 550);
    }

    removeDragGhost();

    draggedData = null;
    activeDragSource = null;
    activePointerId = null;
}

function setupDragSource(source) {
    /*
     * Use one Pointer Events system for:
     * - laptop mouse
     * - touchscreen
     * - interactive whiteboard
     *
     * Native HTML drag is disabled because it conflicts
     * with the custom visual drag ghost.
     */
    source.draggable = false;

    source
        .querySelectorAll("img")
        .forEach((image) => {
            image.draggable = false;
        });

    source.addEventListener("pointerdown", (event) => {
        if (isRunning) {
            return;
        }

        /*
         * Undo and Reset remain ordinary clickable buttons.
         */
        if (source.dataset.action) {
            return;
        }

        if (
            event.pointerType === "mouse" &&
            event.button !== 0
        ) {
            return;
        }

        draggedData = {
            pieceType:
                source.dataset.pieceType,

            command:
                source.dataset.command || null,

            connector:
                source.dataset.connector || null
        };

        activeDragSource = source;
        activePointerId = event.pointerId;

        source.setPointerCapture(event.pointerId);

        playFindHomeSound(blockPickupSound);

        createDragGhost(
            source,
            event.clientX,
            event.clientY
        );

        event.preventDefault();
    });

    source.addEventListener("pointermove", (event) => {
        if (
            activePointerId !== event.pointerId ||
            !draggedData
        ) {
            return;
        }

        moveDragGhost(
            event.clientX,
            event.clientY
        );

        document
            .querySelectorAll(".drop-slot.drag-over")
            .forEach((slot) => {
                slot.classList.remove("drag-over");
            });

        const targetSlot =
            getDropSlotAtPoint(
                event.clientX,
                event.clientY
            );

        if (
            canDropPieceOnSlot(
                targetSlot,
                draggedData
            )
        ) {
            targetSlot.classList.add("drag-over");
        }

        event.preventDefault();
    });

    source.addEventListener("pointerup", (event) => {
        if (
            activePointerId !== event.pointerId
        ) {
            return;
        }

        finishPointerDrag(
            event.clientX,
            event.clientY
        );

        event.preventDefault();
    });

    source.addEventListener("pointercancel", () => {
        removeDragGhost();

        draggedData = null;
        activeDragSource = null;
        activePointerId = null;
    });

    source.addEventListener(
        "lostpointercapture",
        () => {
            if (activePointerId === null) {
                return;
            }

            removeDragGhost();

            draggedData = null;
            activeDragSource = null;
            activePointerId = null;
        }
    );

    source.addEventListener("click", () => {
        if (
            source.dataset.action === "undo"
        ) {
            undoPlan();
            return;
        }

        if (
            source.dataset.action === "reset"
        ) {
            resetPlan();
        }
    });
}

    function setupDropSlot(slot) {
        slot.addEventListener("dragover", (event) => {
            event.preventDefault();
            slot.classList.add("drag-over");
        });
        slot.addEventListener("dragleave", () => slot.classList.remove("drag-over"));
        slot.addEventListener("drop", (event) => {
            event.preventDefault();
            slot.classList.remove("drag-over");
            let data = draggedData;
            try {
                const raw = event.dataTransfer.getData("text/plain");
                if (raw) data = JSON.parse(raw);
            } catch (error) {
                data = draggedData;
            }
            if (!data) return;
            const slotType = slot.dataset.slotType;
            const index = Number(slot.dataset.index);
            if (
    slotType === "block" &&
    data.pieceType === "block"
) {
    placeBlock(index, data.command);
}

if (
    slotType === "connector" &&
    data.pieceType === "connector"
) {
    placeConnector(index, data.connector);
}

slot.classList.add("puzzle-piece-landed");

window.setTimeout(() => {
    slot.classList.remove(
        "puzzle-piece-landed"
    );
}, 550);

removeDragGhost();

draggedData = null;
activeDragSource = null;
        });
    }

    commandPickers.forEach(setupDragSource);
    connectorPickers.forEach(setupDragSource);

/*
 * Pointer Events now handle placement for mouse,
 * touch and interactive-whiteboard input.
 *
 * Do not register the previous native HTML drop listeners.
 */
// dropSlots.forEach(setupDropSlot);

    if (undoBtn) undoBtn.addEventListener("click", undoPlan);

    if (resetBtn) {
    resetBtn.addEventListener("click", () => {

        if (missionAnalytics) {
    missionAnalytics.resets += 1;
}

        resetVisionSequenceOnPageLoad();
        resetPlan();
    });
}


    if (runPlanBtn) runPlanBtn.addEventListener("click", runPlan);
    function useMissionHint() {
    if (missionAnalytics) {
        missionAnalytics.hintsUsed += 1;
    }

    setBillyMessage(messages.hint);
}

if (hintBtn) {
    hintBtn.addEventListener(
        "click",
        useMissionHint
    );
}

if (floatingHintBtn) {
    floatingHintBtn.addEventListener(
        "click",
        useMissionHint
    );
}

    if (paletteExpandBtn) {
        paletteExpandBtn.addEventListener("click", () => {
            primaryBlocks?.classList.toggle("hidden");
            secondaryBlocks?.classList.toggle("hidden");
        });
    }

    const worldScrollWindow = document.getElementById("worldScrollWindow");


if (worldScrollUp) {
    worldScrollUp.addEventListener("click", () => {
        worldScrollWindow?.scrollBy({ top: -280, behavior: "smooth" });
    });
}

if (worldScrollDown) {
    worldScrollDown.addEventListener("click", () => {
        worldScrollWindow?.scrollBy({ top: 280, behavior: "smooth" });
    });
}

    /* =========================================================
   FIND HOME — MASTER AUDIO CONTROLS
   ========================================================= */

/* =========================================================
   BILLY VOICE — ELEVENLABS
   Dynamic speech generated through the protected
   Find Home Django endpoint.
   ========================================================= */

let billyVoiceAudio = null;
let billyVoiceController = null;
let billyVoiceObjectUrl = null;

function stopBillyVoice() {
    if (billyVoiceController) {
        billyVoiceController.abort();
        billyVoiceController = null;
    }

    if (billyVoiceAudio) {
        billyVoiceAudio.pause();
        billyVoiceAudio.currentTime = 0;
        billyVoiceAudio = null;
    }

    if (billyVoiceObjectUrl) {
        URL.revokeObjectURL(
            billyVoiceObjectUrl
        );

        billyVoiceObjectUrl = null;
    }
}


function setBillyMusicDuck(ducked) {
    if (!stageAmbiance) {
        return;
    }

    const masterVolume =
        soundSlider
            ? Number(soundSlider.value) / 100
            : 0.25;

    stageAmbiance.volume =
        masterVolume *
        (ducked ? 0.08 : 0.25);
}


async function speakBilly(text) {
    const cleanText =
        String(text || "").trim();

    if (
        !cleanText ||
        !findHomeSoundEnabled
    ) {
        return;
    }

    stopBillyVoice();

    billyVoiceController =
        new AbortController();

    try {

        console.log(
            "BILLY CSRF TOKEN PRESENT:",
            Boolean(getFindHomeCsrfToken())
        );

        const response = await fetch(
            "/api/billy/voice/",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                    "application/json",
                    "X-CSRFToken":
                getFindHomeCsrfToken()
            },

                body: JSON.stringify({
                    text: cleanText
                }),

                signal:
                    billyVoiceController.signal
            }
        );

        if (!response.ok) {
            console.warn(
                "Billy Voice unavailable:",
                response.status
            );

            return;
        }

        const audioBlob =
            await response.blob();

        billyVoiceObjectUrl =
            URL.createObjectURL(
                audioBlob
            );

        billyVoiceAudio =
            new Audio(
                billyVoiceObjectUrl
            );

        const masterVolume =
            soundSlider
                ? Number(soundSlider.value) / 100
                : 1;

        billyVoiceAudio.volume =
            masterVolume * 0.90;

        billyVoiceAudio.addEventListener(
            "play",
            () => {
                setBillyMusicDuck(true);
            },
            {
                once: true
            }
        );

        billyVoiceAudio.addEventListener(
            "ended",
            () => {
                setBillyMusicDuck(false);
                stopBillyVoice();
            },
            {
                once: true
            }
        );

        billyVoiceAudio.addEventListener(
            "error",
            () => {
                setBillyMusicDuck(false);
                stopBillyVoice();
            },
            {
                once: true
            }
        );

        await billyVoiceAudio.play();

await new Promise((resolve) => {
    if (!billyVoiceAudio) {
        resolve();
        return;
    }

    const finishSpeech = () => {
        resolve();
    };

    billyVoiceAudio.addEventListener(
        "ended",
        finishSpeech,
        {
            once: true
        }
    );

    billyVoiceAudio.addEventListener(
        "error",
        finishSpeech,
        {
            once: true
        }
    );
});

    } catch (error) {
        setBillyMusicDuck(false);

        if (error.name === "AbortError") {
            return;
        }

        console.warn(
            "Billy Voice playback unavailable:",
            error
        );
    }
}



function playFindHomeSound(audio) {
    if (
        !audio ||
        !findHomeSoundEnabled
    ) {
        return;
    }

    audio.currentTime = 0;

    audio.play().catch(() => {
        // Sound effects must never interrupt gameplay.
    });
}


function startStageAmbiance() {
    if (!stageAmbiance || !findHomeSoundEnabled) {
        return;
    }

    stageAmbiance.play().catch(() => {
        // Browsers may require the learner's first interaction
        // before allowing audio playback.
    });
}


function stopStageAmbiance() {
    if (!stageAmbiance) {
        return;
    }

    stageAmbiance.pause();
}


if (soundToggle) {
    soundToggle.addEventListener("click", () => {

        findHomeSoundEnabled = !findHomeSoundEnabled;

        if (findHomeSoundEnabled) {
            soundToggle.textContent = "🔊";
            startStageAmbiance();
        } else {
            soundToggle.textContent = "🔇";

            stopStageAmbiance();
            stopBillyVoice();
        }
    });
}


if (soundSlider) {
    soundSlider.value = "25";

    soundSlider.addEventListener("input", () => {

        const volume =
            Number(soundSlider.value) / 100;

        if (stageAmbiance) {
            stageAmbiance.volume =
            volume * 0.25;
        }

        if (moveJingle) {
            moveJingle.volume =
            volume * 0.35;
        }

        if (turnLeftSound) {
            turnLeftSound.volume =
            volume * 0.35;
        }

        if (turnRightSound) {
            turnRightSound.volume =
            volume * 0.35;
        }

        if (blockPickupSound) {
            blockPickupSound.volume =
            volume * 0.25;
        }

        if (blockSnapSound) {
            blockSnapSound.volume =
            volume * 0.20;
        }

        if (victorySound) {
            victorySound.volume =
            volume * 0.55;
        }

        if (volume === 0) {
            soundToggle.textContent = "🔇";
        } else if (findHomeSoundEnabled) {
            soundToggle.textContent = "🔊";
        }
    });
}


/*
 First learner interaction unlocks browser audio.
 This handles Chrome's autoplay restrictions without
 forcing audio before the learner interacts with Find Home.
*/
document.addEventListener(
    "pointerdown",
    () => {
        startStageAmbiance();
    },
    { once: true }
);
    if (replayMissionBtn) {
    replayMissionBtn.addEventListener("click", replayCurrentMission);
}

if (continueMissionBtn) {
    continueMissionBtn.addEventListener("click", continueToNextMission);
}
    if (closeSuccess) {
        closeSuccess.addEventListener("click", () => {
            if (successPop) successPop.classList.add("hidden");
        });
    }





window.findHomeAddVisionCommand = function (command) {
    const index = firstEmptyBlockSlotIndex();

    if (index === -1) {
        return false;
    }

    placeBlock(index, command);
    return true;
};


/* =========================================================
   VISION CODING — LIVE PLAN FEEDBACK
   ========================================================= */

let lastVisionSignature = "";
let visionSequenceRequestInProgress = false;
let visionRunTriggered = false;


function getVisionSignature(commands) {
    return Array.isArray(commands) ? commands.join("|") : "";
}


function clearVisionPlanData() {
    plan.forEach((item) => {
        item.command = null;
        item.connector = null;
    });
}


function syncVisionPlan(commands) {
    const safeCommands = commands.slice(0, MAX_COMMANDS);

    clearVisionPlanData();

    safeCommands.forEach((command, index) => {
        plan[index].command = command;
        plan[index].connector = null;
    });

    renderPlanner();
    updateProgressHud();
}


function animateVisionBlockToPlanner(command, targetIndex) {
    const sourceButton = document.querySelector(
        `.floating-block-pick[data-command="${command}"]`
    );

    const sourceImage = sourceButton?.querySelector("img");
    const targetSlot = blockSlots[targetIndex];

    if (!sourceImage || !targetSlot) {
        return;
    }

    const sourceRect = sourceImage.getBoundingClientRect();
    const targetRect = targetSlot.getBoundingClientRect();

    const flyingBlock = sourceImage.cloneNode(true);

    flyingBlock.classList.add("vision-flying-block");

    flyingBlock.style.left = `${sourceRect.left}px`;
    flyingBlock.style.top = `${sourceRect.top}px`;
    flyingBlock.style.width = `${sourceRect.width}px`;
    flyingBlock.style.height = `${sourceRect.height}px`;

    document.body.appendChild(flyingBlock);

    const destinationX =
        targetRect.left +
        targetRect.width / 2 -
        sourceRect.left -
        sourceRect.width / 2;

    const destinationY =
        targetRect.top +
        targetRect.height / 2 -
        sourceRect.top -
        sourceRect.height / 2;

    requestAnimationFrame(() => {
        flyingBlock.style.transform =
            `translate(${destinationX}px, ${destinationY}px) scale(0.72)`;

        flyingBlock.style.opacity = "0.15";
    });

    window.setTimeout(() => {
        flyingBlock.remove();
        targetSlot.classList.add("vision-card-arrived");

        window.setTimeout(() => {
            targetSlot.classList.remove("vision-card-arrived");
        }, 550);
    }, 520);
}


function showVisionCardFeedback(command, commandNumber) {
    const readableName = commandNames[command] || command;

    setBillyMessage({
        title: `${readableName} card read!`,
        text: `I added command ${commandNumber} to your puzzle plan.`
    });

    showBillyPopup(`${readableName} added to your plan!`);
}


async function handleVisionDraft(commands) {
    const previousCommands = lastVisionSignature
        ? lastVisionSignature.split("|")
        : [];

    const previousLength = previousCommands.length;

    syncVisionPlan(commands);

    for (
        let index = previousLength;
        index < commands.length;
        index += 1
    ) {
        const command = commands[index];

        animateVisionBlockToPlanner(command, index);
        showVisionCardFeedback(command, index + 1);

        /*
         * Three-second acknowledgement rule:
         * gives the child time to notice, process and remember
         * each recognised coding card.
         */
        await wait(3000);
    }

    lastVisionSignature = getVisionSignature(commands);
}


async function handleVisionRun(commands) {
    if (visionRunTriggered || isRunning) {
        return;
    }

    visionRunTriggered = true;
    billyMemory.usedVisionCoding = true;

    const currentSignature = getVisionSignature(commands);

    if (currentSignature !== lastVisionSignature) {
        syncVisionPlan(commands);
        lastVisionSignature = currentSignature;
    }

    setBillyMessage({
        title: "PLAY card read!",
        text: "Your puzzle plan is ready. Let’s run and see what happens!"
    });

    showBillyPopup(
        "PLAY detected! Let’s test your coding plan.",
        3000
    );

    /*
     * Give the learner time to see the completed planner
     * before normal execution begins.
     */
    await wait(3000);

    await runPlan();

    lastVisionSignature = "";
    visionRunTriggered = false;
}

async function resetVisionSequenceOnPageLoad() {
    try {
        await fetch(
            "/api/vision-blocks/sequence/?reset=1",
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            }
        );
    } catch (error) {
        console.warn(
            "Vision Coding reset was unavailable:",
            error
        );
    }

    lastVisionSignature = "";
    visionRunTriggered = false;

    plan.forEach((item) => {
        item.command = null;
        item.connector = null;
    });

    renderPlanner();
    updateProgressHud();
}

function updateVisionStatus(state, message) {
    if (
        !visionStatus ||
        !visionStatusTitle ||
        !visionStatusText
    ) {
        return;
    }

    visionStatus.classList.remove(
        "vision-status-ready",
        "vision-status-connecting",
        "vision-status-offline",
        "vision-status-reading",
        "vision-status-play"
    );

    visionStatus.classList.add(
        `vision-status-${state}`
    );

    visionStatusTitle.textContent = "Vision Coding";
    visionStatusText.textContent = message;
}

async function checkForVisionSequence() {
    if (
        visionSequenceRequestInProgress ||
        isRunning ||
        visionRunTriggered
    ) {
        return;
    }

    visionSequenceRequestInProgress = true;

    try {
        const response = await fetch(
            "/api/vision-blocks/sequence/",
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            return;
        }

        const data = await response.json();

        if (data.camera_connected === true) {
    updateVisionStatus(
        "ready",
        "Camera ready"
    );
} else {
    updateVisionStatus(
        "offline",
        "Camera not available"
    );
}

        if (!Array.isArray(data.commands)) {
            return;
        }

        const incomingSignature = getVisionSignature(data.commands);

        /*
         * Command cards only update the planner.
         * They must never start player movement.
         */
        if (
            data.run === false &&
            data.commands.length > 0 &&
            incomingSignature !== lastVisionSignature
        ) {

            updateVisionStatus(
              "reading",
              "Coding card recognised"
            );

            await handleVisionDraft(data.commands);
            return;
        }

        /*
         * The explorer may run only when the API confirms
         * that the physical PLAY marker was detected.
         */
        if (
            data.run === true &&
            data.commands.length > 0
        ) {

            updateVisionStatus(
                "play",
                "PLAY recognised — running plan"
            );

            await handleVisionRun(data.commands);
        }
    } catch (error) {

        updateVisionStatus(
              "connecting",
              "Connecting to camera…"
        );

        console.warn(
            "Vision Coding connection is unavailable:",
            error
        );
    } finally {
        visionSequenceRequestInProgress = false;
    }
}

    renderPlanner();

    initialiseLivingLandmarks();
    applyMission(getCurrentMission());

    resetVisionSequenceOnPageLoad().then(() => {
        window.setTimeout(() => {
            window.setInterval(checkForVisionSequence, 450);
        }, 6000);
    });
});
