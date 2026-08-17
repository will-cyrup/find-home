import cv2
from cv2 import aruco
import time

cap = cv2.VideoCapture(0)

aruco_dict = aruco.getPredefinedDictionary(aruco.DICT_4X4_50)
detector = aruco.ArucoDetector(aruco_dict)

BLOCKS = {
    1: "FORWARD",
    2: "LEFT",
    3: "RIGHT",
    4: "PLAY"
}

last_seen = None
last_seen_time = 0
cooldown_seconds = 1.2

while True:
    ret, frame = cap.read()

    if not ret:
        break

    corners, ids, rejected = detector.detectMarkers(frame)

    if ids is not None:
        aruco.drawDetectedMarkers(frame, corners, ids)

        marker_id = int(ids.flatten()[0])
        command = BLOCKS.get(marker_id, "UNKNOWN")

        now = time.time()

        if command != last_seen or now - last_seen_time > cooldown_seconds:
            print(f"Detected once: {command}")
            last_seen = command
            last_seen_time = now

    cv2.imshow("Cryup Vision Blocks", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()