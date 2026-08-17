import json
import time
from pathlib import Path

import cv2
from cv2 import aruco


# Set to True only while testing marker recognition.
# Keep False during normal Find Home gameplay and exhibitions.
SHOW_CAMERA_PREVIEW = False
SEQUENCE_FILE = Path(__file__).resolve().parent / "vision_blocks" / "sequence.json"



# =========================================================
# CYRUP VISION BLOCKS — PROTOTYPE SEQUENCE READER
# Marker 1 = Forward
# Marker 2 = Left
# Marker 3 = Right
# Marker 4 = Play
# =========================================================

SEQUENCE_FILE = Path(__file__).resolve().parent / "vision_blocks" / "sequence.json"
SEQUENCE_FILE.parent.mkdir(parents=True, exist_ok=True)

BLOCKS = {
    1: "F",
    2: "L",
    3: "R",
    4: "PLAY",
}

BLOCK_NAMES = {
    "F": "FORWARD",
    "L": "TURN LEFT",
    "R": "TURN RIGHT",
    "PLAY": "PLAY",
}

sequence: list[str] = []

last_marker_id: int | None = None
last_detection_time = 0.0
cooldown_seconds = 1.2
heartbeat_interval_seconds = 1.0
last_heartbeat_time = 0.0


def save_sequence(
    sequence_to_save: list[str],
    should_run: bool,
    camera_active: bool = True,
) -> None:
    """Save the current physical plan and camera heartbeat."""

    data = {
        "sequence": sequence_to_save,
        "run": should_run,
        "timestamp": time.time(),
        "reset_requested": False,
        "camera_active": camera_active,
        "heartbeat": time.time(),
    }

    temporary_file = SEQUENCE_FILE.with_suffix(".tmp")

    temporary_file.write_text(
        json.dumps(data, indent=4),
        encoding="utf-8",
    )

    temporary_file.replace(SEQUENCE_FILE)

def consume_external_reset_request() -> bool:
    """
    Clear the camera process's in-memory coding plan when Find Home
    sends a Replay, Reset, or page-load reset request.
    """

    global sequence
    global last_marker_id
    global last_detection_time

    if not SEQUENCE_FILE.exists():
        return False

    try:
        data = json.loads(
            SEQUENCE_FILE.read_text(encoding="utf-8")
        )
    except (json.JSONDecodeError, OSError):
        return False

    if data.get("reset_requested") is not True:
        return False

    sequence.clear()
    last_marker_id = None
    last_detection_time = 0.0

    save_sequence([], False)

    print("\nVision Coding plan reset by Find Home.")
    print("Ready for a new physical coding plan.\n")

    return True


def reset_detection_when_no_marker() -> None:
    """Allow the same card to be shown again after it leaves the camera."""

    global last_marker_id

    last_marker_id = None


cap = cv2.VideoCapture(0)

if not cap.isOpened():
    raise RuntimeError("The camera could not be opened.")

aruco_dictionary = aruco.getPredefinedDictionary(aruco.DICT_4X4_50)
detector_parameters = aruco.DetectorParameters()
detector = aruco.ArucoDetector(aruco_dictionary, detector_parameters)

save_sequence([], False)

print("\nCyrup Vision Blocks started.")
print("Show FORWARD, LEFT, or RIGHT cards one at a time.")
print("Show PLAY when the plan is complete.")
print("Press Q to close the camera.\n")

try:
    last_heartbeat_time = 0.0

    while True:
        consume_external_reset_request()

        now = time.time()

        if now - last_heartbeat_time >= heartbeat_interval_seconds:
            try:
                existing_data = json.loads(
                    SEQUENCE_FILE.read_text(encoding="utf-8")
                )
            except (json.JSONDecodeError, OSError):
                existing_data = {}

            if existing_data.get("run") is not True:
                save_sequence(
                    sequence.copy(),
                    False,
                    camera_active=True,
                )

            last_heartbeat_time = now

        success, frame = cap.read()

        if not success:
            print("Could not read the camera frame.")
            break

        corners, ids, _ = detector.detectMarkers(frame)

        if ids is None:
            reset_detection_when_no_marker()
        else:
            aruco.drawDetectedMarkers(frame, corners, ids)

            marker_id = int(ids.flatten()[0])
            command = BLOCKS.get(marker_id)
            now = time.time()

            is_new_detection = (
                marker_id != last_marker_id
                or now - last_detection_time >= cooldown_seconds
            )

            if command and is_new_detection:
                last_marker_id = marker_id
                last_detection_time = now

                if command == "PLAY":
                    if sequence:
                        save_sequence(sequence.copy(), True)

                        print("\nPLAY detected.")
                        print("Plan sent to Find Home:", sequence)
                        print("Waiting for the game to consume the plan.\n")

                        sequence.clear()
                    else:
                        save_sequence([], False)
                        print("PLAY detected, but no commands were added.")
                else:
                    sequence.append(command)
                    save_sequence(sequence.copy(), False)

                    print(f"Added: {BLOCK_NAMES[command]}")
                    print("Current plan:", sequence)

        if SHOW_CAMERA_PREVIEW:
            cv2.imshow("Cyrup Vision Blocks", frame)

        if SHOW_CAMERA_PREVIEW:
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break
        else:
            # OpenCV still needs a very small event delay,
            # but no camera window is shown.
            time.sleep(0.01)

finally:
    save_sequence(
        sequence.copy(),
        False,
        camera_active=False,
    )

    cap.release()
    cv2.destroyAllWindows()

    print("\nVision Coding camera stopped.\n")
