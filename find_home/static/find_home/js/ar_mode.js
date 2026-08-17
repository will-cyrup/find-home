document.addEventListener("DOMContentLoaded", () => {
  const cameraFeed = document.getElementById("cameraFeed");
  const permissionCard = document.getElementById("permissionCard");
  const startCameraBtn = document.getElementById("startCameraBtn");

  const arGrid = document.getElementById("arGrid");
  const stageOneBtn = document.getElementById("stageOneBtn");
  const stageTwoBtn = document.getElementById("stageTwoBtn");
  const lockSurfaceBtn = document.getElementById("lockSurfaceBtn");
  const surfaceGuide = document.getElementById("surfaceGuide");

  const stageLabel = document.getElementById("stageLabel");
  const challengeTitle = document.getElementById("challengeTitle");
  const challengeText = document.getElementById("challengeText");

  const movesList = document.getElementById("movesList");

  const btnForward = document.getElementById("btnForward");
  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const btnUndo = document.getElementById("btnUndo");
  const btnRun = document.getElementById("btnRun");
  const btnReset = document.getElementById("btnReset");

  const size = 5;

  const stages = {
    1: {
      label: "AR Stage 1",
      title: "Projected Grid Challenge",
      text: "Guide the arrow home using a command sequence on the projected AR grid.",
      start: { r: 0, c: 0 },
      startDir: 1,
      home: { r: 2, c: 2 },
      obstacles: [],
      boosters: []
    },
    2: {
      label: "AR Stage 2",
      title: "AR Obstacle Challenge",
      text: "Avoid obstacles and use planning to guide the arrow to the AR home tile.",
      start: { r: 0, c: 0 },
      startDir: 1,
      home: { r: 3, c: 2 },
      obstacles: ["1,1", "2,3", "3,3"],
      boosters: ["2,0"]
    }
  };

  let currentStage = 1;
  let pos = { ...stages[currentStage].start };
  let dir = stages[currentStage].startDir;
  let moves = [];
  let path = [];
  let surfaceLocked = false;

  const ARROW = { F: "↑", L: "↺", R: "↻" };

  function key(r, c) {
    return `${r},${c}`;
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      cameraFeed.srcObject = stream;
      permissionCard.classList.add("hidden");
    } catch (error) {
      alert("Camera access failed. Please allow camera permissions and use Chrome on your phone.");
      console.error(error);
    }
  }

  function buttonFlash(button) {
    button.classList.add("clicked");
    setTimeout(() => {
      button.classList.remove("clicked");
    }, 160);
  }

  function renderMoves() {
    if (moves.length === 0) {
      movesList.textContent = "No commands yet";
    } else {
      movesList.textContent = moves.map((m) => ARROW[m]).join(" ");
    }
  }

  function renderGrid() {
    const stage = stages[currentStage];

    arGrid.innerHTML = "";

    stageLabel.textContent = stage.label;
    challengeTitle.textContent = stage.title;
    challengeText.textContent = stage.text;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement("div");
        const cellKey = key(r, c);

        cell.className = "ar-cell";

        if (path.includes(cellKey)) {
          cell.classList.add("path");
        }

        if (stage.obstacles.includes(cellKey)) {
          cell.classList.add("obstacle");
        }

        if (stage.boosters.includes(cellKey)) {
          cell.classList.add("booster");
        }

        if (stage.home.r === r && stage.home.c === c) {
          cell.classList.add("home");
        }

        if (pos.r === r && pos.c === c) {
          cell.classList.add("player");
          cell.style.setProperty("--arrow-rot", `${dir * 90}deg`);
        }

        arGrid.appendChild(cell);
      }
    }
  }

  function resetStage() {
    const stage = stages[currentStage];

    pos = { ...stage.start };
    dir = stage.startDir;
    moves = [];
    path = [key(pos.r, pos.c)];

    renderMoves();
    renderGrid();
  }

  function switchStage(stageNumber) {
    currentStage = stageNumber;

    stageOneBtn.classList.toggle("active", currentStage === 1);
    stageTwoBtn.classList.toggle("active", currentStage === 2);

    resetStage();
  }

  function turnLeft() {
    dir = (dir + 3) % 4;
  }

  function turnRight() {
    dir = (dir + 1) % 4;
  }

  function stepForward() {
    const stage = stages[currentStage];

    let newR = pos.r;
    let newC = pos.c;

    if (dir === 0) newR--;
    else if (dir === 1) newC++;
    else if (dir === 2) newR++;
    else if (dir === 3) newC--;

    if (newR < 0 || newC < 0 || newR >= size || newC >= size) {
      return false;
    }

    if (stage.obstacles.includes(key(newR, newC))) {
      return false;
    }

    pos = { r: newR, c: newC };
    path.push(key(pos.r, pos.c));

    return true;
  }

  function addMove(move, button) {
    buttonFlash(button);
    moves.push(move);
    renderMoves();
  }

  function runSequence() {
    buttonFlash(btnRun);

    if (!surfaceLocked) {
      surfaceGuide.textContent = "📱 First point at a flat surface and tap Lock Surface.";
      surfaceGuide.classList.remove("locked");
      arGrid.classList.add("error");
      setTimeout(() => arGrid.classList.remove("error"), 500);
      return;
    }

    const stage = stages[currentStage];

    pos = { ...stage.start };
    dir = stage.startDir;
    path = [key(pos.r, pos.c)];

    let i = 0;

    const tick = () => {
      if (i < moves.length) {
        const move = moves[i];

        if (move === "F") {
          const valid = stepForward();

          if (!valid) {
            arGrid.classList.add("error");
            challengeText.textContent = "That path is blocked or outside the grid. Debug and try again.";
            setTimeout(() => arGrid.classList.remove("error"), 500);
            renderGrid();
            return;
          }
        } else if (move === "L") {
          turnLeft();
        } else if (move === "R") {
          turnRight();
        }

        i++;
        renderGrid();
        setTimeout(tick, 520);
      } else {
        if (pos.r === stage.home.r && pos.c === stage.home.c) {
          arGrid.classList.add("success");
          setTimeout(() => arGrid.classList.remove("success"), 900);
          challengeText.textContent = "Excellent. The AR arrow reached home successfully.";
        } else {
          arGrid.classList.add("error");
          setTimeout(() => arGrid.classList.remove("error"), 500);
          challengeText.textContent = "The sequence finished, but the arrow did not reach home. Debug and try again.";
        }
      }
    };

    tick();
  }

  startCameraBtn.addEventListener("click", startCamera);

  stageOneBtn.addEventListener("click", () => switchStage(1));
  stageTwoBtn.addEventListener("click", () => switchStage(2));

  btnForward.addEventListener("click", () => addMove("F", btnForward));
  btnLeft.addEventListener("click", () => addMove("L", btnLeft));
  btnRight.addEventListener("click", () => addMove("R", btnRight));

  btnUndo.addEventListener("click", () => {
    buttonFlash(btnUndo);
    moves.pop();
    renderMoves();
  });

  btnRun.addEventListener("click", runSequence);

  btnReset.addEventListener("click", () => {
    buttonFlash(btnReset);
    resetStage();
  });

  lockSurfaceBtn.addEventListener("click", () => {
    surfaceLocked = true;
    surfaceGuide.textContent = "✅ Surface locked. Build your sequence and run.";
    surfaceGuide.classList.add("locked");
    arGrid.classList.add("locked", "success");
    setTimeout(() => arGrid.classList.remove("success"), 700);
  });

  resetStage();
});
