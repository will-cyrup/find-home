from django.http import Http404
from django.shortcuts import render, redirect
from django.contrib.auth import login, logout
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone

import json
from pathlib import Path
from django.conf import settings
import time

from .models import (
    GameScore,
    GameSession,
    AIInsight,
    LearnerProfile,
    MissionAnalytics,
)

from find_home.services.teacher_dashboard_service import (
    build_individual_learner_context,
    build_teacher_analytics_context,
    build_teacher_dashboard_context,
)

from find_home.services.elevenlabs_voice import (
    BillyVoiceUnavailable,
    generate_billy_speech,
)


# ------------------- Public Pages -------------------

def welcome(request):
    return render(request, 'find_home/welcome.html')


def home(request):
    return render(request, 'find_home/home.html')


# ------------------- Authentication -------------------

def register_view(request):
    if request.method == 'POST':
        form = UserCreationForm(request.POST)

        if form.is_valid():
            user = form.save()

            LearnerProfile.objects.get_or_create(
                user=user
            )

            login(request, user)

            return redirect('onboarding')

    else:
        form = UserCreationForm()

    return render(
        request,
        'find_home/register.html',
        {
            'form': form
        }
    )


def login_view(request):
    if request.method == 'POST':
        form = AuthenticationForm(data=request.POST)

        if form.is_valid():
            user = form.get_user()

            login(request, user)

            profile, created = LearnerProfile.objects.get_or_create(
                user=user
            )

            if not profile.onboarding_completed:
                return redirect('onboarding')

            return redirect('adventure_map')

    else:
        form = AuthenticationForm()

    return render(
        request,
        'find_home/login.html',
        {
            'form': form
        }
    )


def logout_view(request):
    logout(request)
    return redirect('home')


# ------------------- Learner Onboarding -------------------

@login_required
def onboarding(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if request.method == "POST":
        display_name = request.POST.get("display_name", "").strip()
        avatar_type = request.POST.get("avatar_type", "").strip()
        skin_tone = request.POST.get("skin_tone", "").strip()

        if display_name:
            profile.display_name = display_name

        if avatar_type:
            profile.avatar_type = avatar_type

        if skin_tone:
            profile.skin_tone = skin_tone

        profile.onboarding_completed = True
        profile.save()

        return redirect('welcome_player')

    return render(
        request,
        'find_home/onboarding.html',
        {
            "profile": profile
        }
    )


@login_required
def welcome_player(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    return render(
        request,
        'find_home/welcome_player.html',
        {
            "profile": profile
        }
    )


@login_required
def learner_profile(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    return render(
        request,
        'find_home/profile.html',
        {
            "profile": profile
        }
    )


# ------------------- AI Feedback Helper -------------------

def generate_ai_insight(session):
    """
    Lightweight rule-based AI insight generator.
    """

    moves = session.moves_sequence.split(",") if session.moves_sequence else []
    moves = [move.strip().upper() for move in moves if move.strip()]

    forward_count = moves.count("F")
    left_count = moves.count("L")
    right_count = moves.count("R")
    turn_count = left_count + right_count

    if session.success and session.moves_count <= 5:
        insight_type = "sequencing"
        summary = (
            "The learner completed the stage efficiently, showing strong sequencing "
            "and accurate command planning."
        )
        recommendation = (
            "Progress the learner to a more challenging stage involving longer paths, "
            "obstacles, or more complex command sequences."
        )
        confidence = 0.90

    elif session.success and session.moves_count > 5:
        insight_type = "efficiency"
        summary = (
            "The learner successfully reached home but used several commands. This suggests "
            "that sequencing is developing, although route efficiency can still improve."
        )
        recommendation = (
            "Encourage the learner to plan the route before execution and compare shorter "
            "command sequences."
        )
        confidence = 0.82

    elif not session.success and session.moves_count == 0:
        insight_type = "support"
        summary = (
            "The learner did not submit a movement sequence, suggesting that additional "
            "guidance may be required before attempting the activity independently."
        )
        recommendation = (
            "Demonstrate one simple command sequence and allow the learner to repeat it "
            "before attempting a new path."
        )
        confidence = 0.75

    elif not session.success and turn_count > forward_count:
        insight_type = "debugging"
        summary = (
            "The learner used several turning commands but did not successfully reach home. "
            "This may indicate difficulty connecting direction changes to forward movement."
        )
        recommendation = (
            "Support the learner with direction practice by asking them to predict where "
            "the avatar will face after each turn."
        )
        confidence = 0.84

    elif not session.success and session.moves_count >= 5:
        insight_type = "debugging"
        summary = (
            "The learner attempted a meaningful command sequence but did not reach home, "
            "indicating an opportunity to strengthen debugging and error correction."
        )
        recommendation = (
            "Encourage the learner to identify the first incorrect step, remove it, and "
            "rerun the corrected sequence."
        )
        confidence = 0.86

    else:
        insight_type = "progress"
        summary = (
            "The learner engaged with the task and is developing early computational "
            "thinking through movement planning and command sequencing."
        )
        recommendation = (
            "Continue with guided practice and repeated attempts to strengthen confidence, "
            "sequencing accuracy, and debugging behaviour."
        )
        confidence = 0.70

    AIInsight.objects.create(
        session=session,
        user=session.user,
        insight_type=insight_type,
        summary=summary,
        recommendation=recommendation,
        confidence_score=confidence
    )


# ------------------- Game Pages -------------------

# ------------------- Billy Voice -------------------


@login_required
def billy_voice(request):
    """
    Generate Billy's spoken narration through the server-side
    ElevenLabs voice service.

    The ElevenLabs API key never reaches the browser.
    """

    if request.method != "POST":
        return JsonResponse(
            {
                "status": "error",
                "message": "Invalid request method.",
            },
            status=405,
        )

    try:
        data = json.loads(
            request.body.decode("utf-8")
        )

        text = str(
            data.get("text", "")
        ).strip()

        if not text:
            return JsonResponse(
                {
                    "status": "error",
                    "message": "Billy voice text is required.",
                },
                status=400,
            )

        # Prevent unexpectedly large TTS requests from the browser.
        if len(text) > 500:
            return JsonResponse(
                {
                    "status": "error",
                    "message": "Billy voice text is too long.",
                },
                status=400,
            )

        audio = generate_billy_speech(
            text
        )

        response = HttpResponse(
            audio.getvalue(),
            content_type="audio/mpeg",
        )

        response["Content-Disposition"] = (
            'inline; filename="billy.mp3"'
        )

        return response

    except json.JSONDecodeError:
        return JsonResponse(
            {
                "status": "error",
                "message": "Invalid JSON data.",
            },
            status=400,
        )

    except BillyVoiceUnavailable as error:
        print(
            "Billy Voice unavailable:",
            error,
        )

        return JsonResponse(
            {
                "status": "unavailable",
                "message": (
                    "Billy's voice is temporarily unavailable."
                ),
            },
            status=503,
        )


@login_required
def adventure_map(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if not profile.onboarding_completed:
        return redirect('onboarding')

    return render(
        request,
        'find_home/adventure_map.html',
        {
            "profile": profile
        }
    )


@login_required
def game(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if not profile.onboarding_completed:
        return redirect('onboarding')

    return render(
        request,
        'find_home/game.html',
        {
            "profile": profile
        }
    )


@login_required
def game2(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if not profile.onboarding_completed:
        return redirect('onboarding')

    return render(
        request,
        'find_home/game2.html',
        {
            "profile": profile
        }
    )


@login_required
def game_stage3(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if not profile.onboarding_completed:
        return redirect('onboarding')

    return render(
        request,
        'find_home/game3.html',
        {
            "profile": profile
        }
    )


@login_required
def ar_mode(request):
    profile, created = LearnerProfile.objects.get_or_create(
        user=request.user
    )

    if not profile.onboarding_completed:
        return redirect('onboarding')

    return render(
        request,
        'find_home/ar_mode.html',
        {
            "profile": profile
        }
    )


# ------------------- Leaderboard -------------------

@login_required
def leaderboard(request):
    scores = GameScore.objects.order_by('-score')[:10]

    return render(
        request,
        'find_home/leaderboard.html',
        {
            'scores': scores
        }
    )


@login_required
def save_score(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            score = int(data.get('score', 0))
            moves = int(data.get('moves', 0))
            level = int(data.get('level', 1))

            GameScore.objects.create(
                user=request.user,
                score=score,
                moves_used=moves,
                level=level
            )

            profile, created = LearnerProfile.objects.get_or_create(
                user=request.user
            )

            if level > profile.current_level:
                profile.current_level = level

            stars_to_add = max(1, min(3, score // 10)) if score > 0 else 0
            profile.total_stars += stars_to_add
            profile.save()

            return JsonResponse(
                {
                    'status': 'success',
                    'message': 'Score saved successfully'
                }
            )

        except (ValueError, json.JSONDecodeError):
            return JsonResponse(
                {
                    'status': 'fail',
                    'message': 'Invalid score data'
                },
                status=400
            )

    return JsonResponse(
        {
            'status': 'fail',
            'message': 'Invalid request method'
        },
        status=400
    )


# ------------------- Game Sessions -------------------

@login_required
@csrf_exempt
def save_game_session(request):
    """
    Save both the lightweight gameplay session and the richer
    Cyrup learning-evidence record used by CLIP.
    """

    if request.method != "POST":
        return JsonResponse(
            {
                "status": "error",
                "message": "Invalid request method",
            },
            status=400,
        )

    try:
        data = json.loads(
            request.body.decode("utf-8")
        )

        stage = int(
            data.get("stage", 1)
        )

        success = bool(
            data.get("success", False)
        )

        profile, created = (
            LearnerProfile.objects.get_or_create(
                user=request.user
            )
        )

        session = GameSession.objects.create(
            user=request.user,
            stage=stage,
            moves_sequence=data.get(
                "moves_sequence",
                "",
            ),
            moves_count=int(
                data.get(
                    "moves_count",
                    0,
                )
            ),
            completed=success,
            success=success,
            time_taken_seconds=float(
                data.get(
                    "time_taken_seconds",
                    0,
                )
            ),
            date_played=timezone.now(),
        )

        mission_started_at_raw = data.get(
            "mission_started_at"
        )

        mission_completed_at_raw = data.get(
            "mission_completed_at"
        )

        mission_started_at = timezone.now()

        if mission_started_at_raw:
            try:
                mission_started_at = (
                    timezone.datetime.fromisoformat(
                        mission_started_at_raw.replace(
                            "Z",
                            "+00:00",
                        )
                    )
                )
            except (
                    ValueError,
                    TypeError,
            ):
                mission_started_at = timezone.now()

        mission_completed_at = None

        if mission_completed_at_raw:
            try:
                mission_completed_at = (
                    timezone.datetime.fromisoformat(
                        mission_completed_at_raw.replace(
                            "Z",
                            "+00:00",
                        )
                    )
                )
            except (
                    ValueError,
                    TypeError,
            ):
                mission_completed_at = None

        MissionAnalytics.objects.create(
            user=request.user,

            learner_name=(
                    profile.display_name
                    or request.user.username
            ),

            learner_avatar=(
                    profile.avatar_type
                    or ""
            ),

            stage=stage,

            level=int(
                data.get(
                    "level",
                    stage,
                )
            ),

            mission_id=data.get(
                "mission_id",
                f"stage_{stage}",
            ),

            mission_title=data.get(
                "mission_title",
                f"Stage {stage}",
            ),

            destination_name=data.get(
                "destination_name",
                "",
            ),

            mission_type=data.get(
                "mission_type",
                "learning",
            ),

            starting_location=data.get(
                "starting_location",
                {},
            ),

            starting_orientation=data.get(
                "starting_orientation",
                "",
            ),

            route_constraints=data.get(
                "route_constraints",
                {},
            ),

            available_commands=data.get(
                "available_commands",
                [],
            ),

            transfer_probe=bool(
                data.get(
                    "transfer_probe",
                    False,
                )
            ),

            assessment_skill=data.get(
                "assessment_skill",
                "",
            ),

            teacher_focus=data.get(
                "teacher_focus",
                "",
            ),

            mission_started_at=(
                mission_started_at
            ),

            mission_completed_at=(
                mission_completed_at
            ),

            total_time_seconds=max(
                0,
                int(
                    float(
                        data.get(
                            "time_taken_seconds",
                            0,
                        )
                    )
                ),
            ),

            planning_time_seconds=(
                int(
                    data[
                        "planning_time_seconds"
                    ]
                )
                if data.get(
                    "planning_time_seconds"
                ) is not None
                else None
            ),

            attempts=max(
                0,
                int(
                    data.get(
                        "attempts",
                        0,
                    )
                ),
            ),

            successful_runs=max(
                0,
                int(
                    data.get(
                        "successful_runs",
                        0,
                    )
                ),
            ),

            blocked_runs=max(
                0,
                int(
                    data.get(
                        "blocked_runs",
                        0,
                    )
                ),
            ),

            incomplete_runs=max(
                0,
                int(
                    data.get(
                        "incomplete_runs",
                        0,
                    )
                ),
            ),

            hints_used=max(
                0,
                int(
                    data.get(
                        "hints_used",
                        0,
                    )
                ),
            ),

            replays=max(
                0,
                int(
                    data.get(
                        "replay_count",
                        0,
                    )
                ),
            ),

            resets=max(
                0,
                int(
                    data.get(
                        "resets_used",
                        0,
                    )
                ),
            ),

            undos=max(
                0,
                int(
                    data.get(
                        "undos",
                        0,
                    )
                ),
            ),

            commands_used=max(
                0,
                int(
                    data.get(
                        "moves_count",
                        0,
                    )
                ),
            ),

            shortest_known_solution=(
                int(
                    data[
                        "shortest_known_solution"
                    ]
                )
                if data.get(
                    "shortest_known_solution"
                ) is not None
                else None
            ),

            efficiency_percent=(
                data.get(
                    "efficiency_percent"
                )
            ),

            coins_collected=max(
                0,
                int(
                    data.get(
                        "coins_collected",
                        0,
                    )
                ),
            ),

            input_method=data.get(
                "input_method",
                "screen",
            ),

            used_vision_coding=bool(
                data.get(
                    "used_vision_coding",
                    False,
                )
            ),

            completed=success,

            direction_choices=data.get(
                "direction_choices",
                [],
            ),

            command_plans=data.get(
                "command_plans",
                [],
            ),

            final_commands=data.get(
                "final_commands",
                [],
            ),
        )

        if success:

            if stage >= profile.current_level:
                profile.current_level = min(
                    stage + 1,
                    5,
                )

            profile.total_stars += 1
            profile.save()

        generate_ai_insight(
            session
        )

        return JsonResponse(
            {
                "status": "ok",
                "message": (
                    "Game session and CLIP "
                    "learning evidence saved successfully"
                ),
                "session_id": session.id,
            }
        )

    except (
            ValueError,
            TypeError,
            json.JSONDecodeError,
    ) as error:

        print(
            "Unable to save game evidence:",
            error,
        )

        return JsonResponse(
            {
                "status": "error",
                "message": "Invalid session data",
            },
            status=400,
        )


# ------------------- Teacher Dashboard -------------------

@login_required
def teacher_dashboard(request):
    dashboard_context = (
        build_teacher_dashboard_context(
            stage=1
        )
    )

    return render(
        request,
        "find_home/teacher_dashboard.html",
        dashboard_context,
    )


@login_required
def teacher_analytics(request):
    """
    Display class-level learning evidence and analytics.
    """

    analytics_context = build_teacher_analytics_context()

    return render(
        request,
        "find_home/teacher_analytics.html",
        analytics_context,
    )


def teacher_learner_profile(request, user_id):
    """
    Display one learner's consolidated teacher-facing profile.
    """

    learner_context = build_individual_learner_context(
        user_id=user_id,
    )

    if learner_context is None:
        raise Http404(
            "The requested learner profile could not be found."
        )

    return render(
        request,
        "find_home/teacher_learner_profile.html",
        learner_context,
    )


@login_required
def teacher_learner_live_data(request, user_id):
    """
    Return the newest teacher-facing learner information.

    The learner-profile page polls this endpoint so recent gameplay
    evidence can appear without requiring a manual browser refresh.
    """

    learner_context = build_individual_learner_context(
        user_id=user_id,
    )

    if learner_context is None:
        return JsonResponse(
            {
                "status": "error",
                "message": "Learner profile not found.",
            },
            status=404,
        )

    learner = learner_context["learner"]
    summary = learner_context["billy_learner_summary"]
    snapshot = learner_context["learning_snapshot"]

    recent_attempts = []

    for attempt in learner_context["recent_attempts"]:
        recent_attempts.append(
            {
                "stage": attempt.stage,
                "success": attempt.success,
                "moves_count": attempt.moves_count,
                "time_taken_seconds": attempt.time_taken_seconds,
                "date_played": attempt.date_played.isoformat(),
                "date_label": attempt.date_played.strftime(
                    "%d %b %Y, %H:%M"
                ),
            }
        )

    return JsonResponse(
        {
            "status": "ok",
            "learner": {
                "display_name": learner["display_name"],
                "progress_status": learner["progress_status"],
                "status_code": learner["status_code"],
                "total_attempts": learner["total_attempts"],
                "successful_attempts": learner[
                    "successful_attempts"
                ],
                "completion_rate": learner["completion_rate"],
                "last_active": (
                    learner["last_active"].isoformat()
                    if learner["last_active"]
                    else None
                ),
            },
            "summary": summary,
            "snapshot": snapshot,
            "recent_attempts": recent_attempts,
        }
    )


def vision_blocks_sequence(request):
    """
    Return the current Vision Blocks plan while it is being built.

    Command cards are returned immediately so the browser can display
    each block in the puzzle planner.

    When PLAY is detected, run becomes True. The completed sequence is
    then consumed once so it cannot run repeatedly.
    """

    sequence_file = (
            Path(settings.BASE_DIR)
            / "vision_blocks"
            / "vision_blocks"
            / "sequence.json"
    )

    empty_response = {
        "ready": False,
        "commands": [],
        "run": False,
        "timestamp": None,
        "camera_connected": False,
    }

    if request.GET.get("reset") == "1":
        reset_data = {
            "sequence": [],
            "run": False,
            "timestamp": time.time(),
            "reset_requested": True,
        }

        try:
            temporary_file = sequence_file.with_suffix(".tmp")

            temporary_file.write_text(
                json.dumps(reset_data, indent=4),
                encoding="utf-8",
            )

            temporary_file.replace(sequence_file)

        except OSError:
            return JsonResponse({
                **empty_response,
                "error": "Vision sequence could not be reset.",
            })

        return JsonResponse({
            **empty_response,
            "reset": True,
        })

    if not sequence_file.exists():
        return JsonResponse(empty_response)

    try:
        data = json.loads(sequence_file.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return JsonResponse({
            **empty_response,
            "error": "Vision sequence could not be read.",
        })

    raw_sequence = data.get("sequence", [])
    should_run = data.get("run") is True
    timestamp = data.get("timestamp")
    heartbeat = data.get("heartbeat")
    camera_flag = data.get("camera_active") is True

    camera_connected = False

    if isinstance(heartbeat, (int, float)):
        camera_connected = (
                camera_flag and
                time.time() - heartbeat <= 3.5
        )

    command_map = {
        "F": "forward",
        "L": "left",
        "R": "right",
    }

    commands = [
        command_map[command]
        for command in raw_sequence
        if command in command_map
    ]

    response_data = {
        "ready": len(commands) > 0,
        "commands": commands,
        "run": should_run,
        "timestamp": timestamp,
        "camera_connected": camera_connected,
    }

    # Only consume the plan after PLAY has been detected.
    if should_run and commands:
        consumed_data = {
            "sequence": [],
            "run": False,
            "timestamp": timestamp,
        }

        temporary_file = sequence_file.with_suffix(".tmp")

        try:
            temporary_file.write_text(
                json.dumps(consumed_data, indent=4),
                encoding="utf-8",
            )
            temporary_file.replace(sequence_file)
        except OSError:
            return JsonResponse({
                **empty_response,
                "error": "Vision sequence could not be consumed.",
            })

    return JsonResponse(response_data)
