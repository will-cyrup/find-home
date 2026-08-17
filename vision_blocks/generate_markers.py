import cv2
from cv2 import aruco
from pathlib import Path

output_dir = Path("vision_blocks/markers")
output_dir.mkdir(parents=True, exist_ok=True)

aruco_dict = aruco.getPredefinedDictionary(
    aruco.DICT_4X4_50
)

for marker_id in range(1, 5):

    marker_img = aruco.generateImageMarker(
        aruco_dict,
        marker_id,
        400
    )

    filename = output_dir / f"marker_{marker_id}.png"

    cv2.imwrite(str(filename), marker_img)

    print(f"Saved {filename}")