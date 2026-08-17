document.addEventListener("DOMContentLoaded", () => {
  const gridEl = document.getElementById("grid");
  const movesList = document.getElementById("movesList");
  const moveCountEl = document.getElementById("moveCount");
  const timerEl = document.getElementById("timer");
  const statusBadge = document.getElementById("statusBadge");
  const feedbackCard = document.getElementById("feedbackCard");
  const moveLimitEl = document.getElementById("moveLimit");
  const homeLabel = document.getElementById("homeLabel");
  const challengeTitle = document.getElementById("challengeTitle");
  const winModal = document.getElementById("winModal");
  const winMessage = document.getElementById("winMessage");
  const winDetails = document.getElementById("winDetails");

  const size = 5;
  const exactMoveLimit = 6;

  const profile = window.FIND_HOME_PROFILE || {};
  const playerName = profile.name || gridEl.dataset.playerName || window.CYRUP_PLAYER || "Explorer";
  const avatarType = profile.avatarType || gridEl.dataset.avatarType || "boy";
  const skinToneKey = profile.skinTone || gridEl.dataset.skinTone || "tone_2";

  const skinToneMap = {
    tone_1: "#f6d7bd",
    tone_2: "#d9a066",
    tone_3: "#a86b3d",
    tone_4: "#6f3f25"
  };

  const avatarFace = avatarType === "girl" ? "👧" : "👦";
  const skinTone = skinToneMap[skinToneKey] || skinToneMap.tone_2;
  const directionSymbols = ["⬆️", "➡️", "⬇️", "⬅️"];

  const challenges = {
    purple: {
      label: "Purple Exact Path Challenge",
      homeLabel: "Purple Home",
      color: "#6c53d6",
      start: { r: 0, c: 0 },
      startDir: 1,
      home: { r: 2, c: 4 },
      say: "Purple exact path. Use exactly six commands."
    },
    blue: {
      label: "Blue Exact Path Challenge",
      homeLabel: "Blue Home",
      color: "#3a8dff",
      start: { r: 0, c: 4 },
      startDir: 2,
      home: { r: 4, c: 2 },
      say: "Blue exact path. Count your six commands carefully."
    },
    green: {
      label: "Green Exact Path Challenge",
      homeLabel: "Green Home",
      color: "#27ae60",
      start: { r: 4, c: 0 },
      startDir: 0,
      home: { r: 0, c: 2 },
      say: "Green exact path. Build, test, and debug."
    },
    pink: {
      label: "Pink Exact Path Challenge",
      homeLabel: "Pink Home",
      color: "#ff69b4",
      start: { r: 4, c: 4 },
      startDir: 3,
      home: { r: 2, c: 0 },
      say: "Pink exact path. You can solve this."
    }
  };

  const obstacles = new Set(["1,1", "1,3", "3,1", "3,3"]);
  const boosters = new Set(["2,2"]);

  let currentChallengeKey = "purple";
  let currentChallenge = challenges[currentChallengeKey];

  let pos = { ...currentChallenge.start };
  let dir = currentChallenge.startDir;
  let moves = [];
  let isRunning = false;
  let startedAt = Date.now();
  let timerInterval = null;

  const ARROW = {
    F: "⬆️",
    L: "↩️",
    R: "↪️"
  };

  let audioContext = null;
  let musicStarted = false;
  let musicInterval = null;

  function speak(text) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.8;
    utterance.pitch = 1.16;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
  }

  function speakSoftly(text) {
    if (!("speechSynthesis" in window)) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.78;
    utterance.pitch = 1.12;
    utterance.volume = 0.9;

    window.speechSynthesis.speak(utterance);
  }

  function getAudioContext() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    return audioContext;
  }

  function playTone(frequency, duration, type = "sine", volume = 0.08) {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function startBackgroundMusic() {
    if (musicStarted) return;

    musicStarted = true;

    const melody = [330, 392, 494, 392, 349, 440, 523, 440];
    let noteIndex = 0;

    musicInterval = setInterval(() => {
      playTone(melody[noteIndex], 0.16, "sine", 0.022);
      noteIndex = (noteIndex + 1) % melody.length;
    }, 720);
  }

  function playClickSound() {
    playTone(560, 0.08, "sine", 0.08);
  }

  function playMoveSound() {
    playTone(740, 0.1, "triangle", 0.09);
  }

  function playTurnSound() {
    playTone(460, 0.1, "triangle", 0.08);
  }

  function playBoosterSound() {
    playTone(720, 0.08, "sine", 0.09);
    setTimeout(() => playTone(940, 0.1, "sine", 0.1), 90);
  }

  function playExactWarningSound() {
    playTone(300, 0.12, "triangle", 0.08);
    setTimeout(() => playTone(380, 0.12, "triangle", 0.07), 150);
  }

  function playTryAgainSound() {
    playTone(260, 0.12, "triangle", 0.08);
    setTimeout(() => playTone(330, 0.12, "triangle", 0.07), 130);
  }

  function playSuccessSound() {
    playTone(523, 0.1, "sine", 0.11);
    setTimeout(() => playTone(659, 0.1, "sine", 0.11), 100);
    setTimeout(() => playTone(784, 0.12, "sine", 0.12), 210);
    setTimeout(() => playTone(1046, 0.25, "triangle", 0.1), 350);
    setTimeout(() => playTone(1318, 0.25, "triangle", 0.09), 520);
  }

  function playResetSound() {
    playTone(300, 0.1, "triangle", 0.08);
    setTimeout(() => playTone(240, 0.1, "triangle", 0.06), 90);
  }

  function key(r, c) {
    return `${r},${c}`;
  }

  function idx(r, c) {
    return r * size + c;
  }

  function setStatus(text, type = "") {
    statusBadge.textContent = text;
    statusBadge.className = `status-badge ${type}`;
  }

  function setFeedback(icon, message) {
    feedbackCard.innerHTML = `
      <span class="feedback-icon">${icon}</span>
      <p>${message}</p>
    `;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function startTimer() {
    clearInterval(timerInterval);
    startedAt = Date.now();

    timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      timerEl.textContent = formatTime(elapsed);
    }, 1000);
  }

  function getElapsedSeconds() {
    return Math.floor((Date.now() - startedAt) / 1000);
  }

  function renderMoves() {
    if (moves.length === 0) {
      movesList.textContent = "No commands yet";
      movesList.classList.add("empty-sequence");
    } else {
      movesList.textContent = moves.map((move) => ARROW[move]).join("  ");
      movesList.classList.remove("empty-sequence");
    }

    moveCountEl.textContent = moves.length;
  }

  function updateChallengeLabels() {
    challengeTitle.textContent = currentChallenge.label;
    homeLabel.textContent = currentChallenge.homeLabel;
    moveLimitEl.textContent = exactMoveLimit;
    document.documentElement.style.setProperty("--player", currentChallenge.color);
  }

  function createAvatarElement() {
    const avatar = document.createElement("div");
    avatar.className = "player-avatar";
    avatar.style.setProperty("--skin-tone", skinTone);

    avatar.innerHTML = `
      <div class="avatar-body">
        <span class="avatar-face">${avatarFace}</span>
        <span class="avatar-direction">${directionSymbols[dir]}</span>
      </div>
    `;

    return avatar;
  }

  function createGrid() {
    gridEl.innerHTML = "";

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement("div");
        cell.className = "cell" + ((r + c) % 2 ? " alt" : "");

        if (obstacles.has(key(r, c))) {
          cell.classList.add("obstacle");
          cell.innerHTML = `<span class="tile-symbol">🪨</span>`;
        }

        if (boosters.has(key(r, c))) {
          cell.classList.add("booster");
          cell.innerHTML = `<span class="tile-symbol">⚡</span>`;
        }

        if (r === currentChallenge.home.r && c === currentChallenge.home.c) {
          cell.classList.add("home");
          cell.classList.add(`home-${currentChallengeKey}`);
          cell.innerHTML = `<span class="home-icon">🏠</span>`;
        }

        gridEl.appendChild(cell);
      }
    }

    markCurrent();
  }

  function clearStateClasses() {
    gridEl.querySelectorAll(".cell").forEach((cell) => {
      cell.classList.remove("lit", "current", "invalid", "path", "exact-warning");
      const avatar = cell.querySelector(".player-avatar");

      if (avatar) {
        avatar.remove();
      }
    });
  }

  function markCurrent() {
    gridEl.querySelectorAll(".cell.current").forEach((cell) => {
      cell.classList.remove("current");
      const oldAvatar = cell.querySelector(".player-avatar");

      if (oldAvatar) {
        oldAvatar.remove();
      }
    });

    const currentCell = gridEl.children[idx(pos.r, pos.c)];

    if (currentCell) {
      currentCell.classList.add("lit", "path", "current");
      currentCell.appendChild(createAvatarElement());
    }
  }

  function showInvalidMove(message, voiceMessage = "Good try. Let's fix the exact plan and try again.") {
    playTryAgainSound();

    const cell = gridEl.children[idx(pos.r, pos.c)];

    if (cell) {
      cell.classList.add("invalid", "exact-warning");
      setTimeout(() => cell.classList.remove("invalid", "exact-warning"), 420);
    }

    setStatus("Try Again", "warning");
    setFeedback("🧩", message);
    speak(voiceMessage);
  }

  function stepForward() {
    let newR = pos.r;
    let newC = pos.c;

    if (dir === 0) newR--;
    else if (dir === 1) newC++;
    else if (dir === 2) newR++;
    else if (dir === 3) newC--;

    if (newR < 0 || newC < 0 || newR >= size || newC >= size) {
      showInvalidMove(
        "Good try! That step goes outside the path. Fix the exact plan and try again.",
        "Good try. That step goes outside the path. Fix the plan and try again."
      );
      return false;
    }

    if (obstacles.has(key(newR, newC))) {
      showInvalidMove(
        "Almost there! There is an obstacle ahead. Try a different turn before moving forward.",
        "Almost there. There is an obstacle ahead. Try a different turn."
      );
      return false;
    }

    pos = { r: newR, c: newC };
    playMoveSound();

    if (boosters.has(key(pos.r, pos.c))) {
      playBoosterSound();
      setFeedback("⚡", "Booster touched! Keep counting carefully because Stage 3 needs exactly six commands.");
      speakSoftly("Booster. Keep counting your six commands.");
    }

    return true;
  }

  function turnLeft() {
    dir = (dir + 3) % 4;
    playTurnSound();
  }

  function turnRight() {
    dir = (dir + 1) % 4;
    playTurnSound();
  }

  function calculateScore() {
    const elapsed = getElapsedSeconds();
    const timePenalty = Math.floor(elapsed / 2);
    const exactBonus = moves.length === exactMoveLimit ? 40 : 0;

    return Math.max(20, 150 + exactBonus - timePenalty);
  }

  function saveSession(success, score = 0) {
    fetch("/save-game-session/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        stage: 3,
        moves_sequence: `${currentChallengeKey.toUpperCase()}: ${moves.join(",")}`,
        moves_count: moves.length,
        success: success,
        time_taken_seconds: getElapsedSeconds()
      })
    }).catch(() => {
      console.warn("Game session could not be saved.");
    });

    if (success) {
      fetch("/save-score/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          score: score,
          moves: moves.length,
          level: 3
        })
      }).catch(() => {
        console.warn("Score could not be saved.");
      });
    }
  }

  function runSequence() {
    if (isRunning) return;

    playClickSound();
    startBackgroundMusic();

    if (moves.length === 0) {
      playExactWarningSound();
      setStatus("Plan First", "warning");
      setFeedback("💡", "Add exactly six commands first. Then tap Run My Plan.");
      speak("Add exactly six commands first. Then tap Run My Plan.");
      return;
    }

    if (moves.length !== exactMoveLimit) {
      playExactWarningSound();
      setStatus("Exact Moves", "warning");
      setFeedback("🎯", `Good thinking! Stage 3 needs exactly ${exactMoveLimit} commands. You have ${moves.length}.`);
      speak(`Good thinking. Stage 3 needs exactly ${exactMoveLimit} commands. You have ${moves.length}.`);
      return;
    }

    isRunning = true;
    setStatus("Running", "running");
    setFeedback("🎮", `Great! ${playerName}'s exact plan is running. Count each step carefully.`);
    speak(`Let's go ${playerName}. Count each step carefully.`);

    clearStateClasses();
    pos = { ...currentChallenge.start };
    dir = currentChallenge.startDir;
    markCurrent();

    let i = 0;
    let failed = false;

    const tick = () => {
      if (i < moves.length) {
        const move = moves[i++];

        if (move === "F") {
          const valid = stepForward();

          if (!valid) {
            failed = true;
            isRunning = false;
            saveSession(false, 0);
            return;
          }
        } else if (move === "L") {
          turnLeft();
        } else if (move === "R") {
          turnRight();
        }

        markCurrent();
        setTimeout(tick, 540);
      } else {
        isRunning = false;

        if (!failed && pos.r === currentChallenge.home.r && pos.c === currentChallenge.home.c) {
          const score = calculateScore();

          playSuccessSound();
          setStatus("Complete", "success");
          setFeedback("🏆", `Fantastic, ${playerName}! You completed the exact six-command challenge.`);
          speak(`Fantastic ${playerName}! You completed Stage 3.`);

          saveSession(true, score);

          setTimeout(() => {
            winMessage.textContent = "Fantastic! Stage 3 Complete!";
            winDetails.textContent = `You reached ${currentChallenge.homeLabel} in exactly ${exactMoveLimit} commands. Score: ${score}. Time: ${timerEl.textContent}.`;
            winModal.classList.remove("hidden");
          }, 250);
        } else {
          playTryAgainSound();
          setStatus("Try Again", "warning");
          setFeedback("🧠", "Good try! You used exactly six commands, but your explorer did not reach home yet. Debug the plan and try again.");
          speak("Good try. You used six commands. Now debug the plan and try again.");
          saveSession(false, 0);
        }
      }
    };

    tick();
  }

  function resetGame(shouldSpeak = false) {
    playResetSound();

    clearStateClasses();

    pos = { ...currentChallenge.start };
    dir = currentChallenge.startDir;
    moves = [];
    isRunning = false;

    updateChallengeLabels();
    renderMoves();
    createGrid();
    startTimer();

    setStatus("Ready");
    setFeedback("💡", "Stage 3 needs careful thinking. Build exactly six commands to help your explorer reach home.");

    if (shouldSpeak) {
      speak(currentChallenge.say);
    }
  }

  function addMove(move, spokenText) {
    if (isRunning) return;

    playClickSound();
    startBackgroundMusic();

    moves.push(move);
    renderMoves();
    speakSoftly(spokenText);
  }

  document.getElementById("btnForward").addEventListener("click", () => {
    addMove("F", "Forward");
  });

  document.getElementById("btnLeft").addEventListener("click", () => {
    addMove("L", "Turn left");
  });

  document.getElementById("btnRight").addEventListener("click", () => {
    addMove("R", "Turn right");
  });

  document.getElementById("btnUndo").addEventListener("click", () => {
    if (isRunning) return;

    playResetSound();
    moves.pop();
    renderMoves();
    speakSoftly("Undo");
  });

  document.getElementById("btnRun").addEventListener("click", runSequence);

  document.getElementById("btnReset").addEventListener("click", () => {
    resetGame(true);
    speakSoftly("Reset plan");
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (isRunning) return;

      playClickSound();
      startBackgroundMusic();

      currentChallengeKey = chip.getAttribute("data-challenge");
      currentChallenge = challenges[currentChallengeKey];

      document.querySelectorAll(".chip").forEach((item) => {
        item.classList.remove("active");
      });

      chip.classList.add("active");
      resetGame(true);
    });
  });

  resetGame(false);
});
