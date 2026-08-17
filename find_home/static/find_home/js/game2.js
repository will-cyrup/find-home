document.addEventListener("DOMContentLoaded", () => {
  const gridEl = document.getElementById("grid");
  const movesList = document.getElementById("movesList");
  const moveCountEl = document.getElementById("moveCount");
  const timerEl = document.getElementById("timer");
  const statusBadge = document.getElementById("statusBadge");
  const feedbackCard = document.getElementById("feedbackCard");
  const winModal = document.getElementById("winModal");
  const winMessage = document.getElementById("winMessage");
  const winDetails = document.getElementById("winDetails");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const btnNextStage = document.getElementById("btnNextStage");

  const billyStageIntro = document.getElementById("billyStageIntro");
  const introStartBtn = document.getElementById("introStartBtn");
  const billyGuideMessage = document.getElementById("billyGuideMessage");
  const billyGuidePointer = document.getElementById("billyGuidePointer");
  const pointerText = document.getElementById("pointerText");
  const billyGuideCard = document.getElementById("billyGuideCard");
  const billyGuideImg = document.getElementById("billyGuideImg");

  document.body.classList.add("playground-journey");
  document.body.style.backgroundImage =
    'linear-gradient(180deg, rgba(4, 18, 58, 0.22), rgba(4, 18, 58, 0.22)), url("/static/find_home/img/backgrounds/journey_playground_bg.png")';
  document.body.style.backgroundSize = "cover";
  document.body.style.backgroundPosition = "center center";
  document.body.style.backgroundRepeat = "no-repeat";
  document.body.style.backgroundAttachment = "fixed";

  const profile = window.FIND_HOME_PROFILE || {
    displayName: "Explorer",
    avatarType: "boy",
    currentLevel: 2,
    totalStars: 0,
    boyAvatar: "/static/find_home/img/characters/explorer_boy.png",
    girlAvatar: "/static/find_home/img/characters/explorer_girl.png",
    billyAvatar: "/static/find_home/img/characters/billy.png"
  };

  const size = 5;
  const start = { r: 4, c: 0 };
  const home = { r: 0, c: 4 };
  const playground = { r: 4, c: 0 };

  const obstacles = {
    "1,1": "🚧",
    "1,3": "🛴",
    "2,2": "🪑",
    "3,1": "🌳"
  };

  const playgroundTiles = {
    "4,0": "🛝",
    "0,2": "⚽",
    "2,0": "🌳",
    "3,4": "🎈"
  };

  const bonusTiles = {
    "4,2": "⭐",
    "2,4": "⭐"
  };

  let pos = { ...start };
  let dir = 1;
  let moves = [];
  let startedAt = Date.now();
  let timerInterval = null;
  let isRunning = false;
  let audioContext = null;
  let billyIdleTimer = null;
  let billyPointerTimer = null;
  let billySpeechTimer = null;
  let explorerMood = "idle";
  let explorerStep = "step-left";

  const COMMAND_SYMBOLS = {
    F: "⬆️",
    L: "⬅️",
    R: "➡️"
  };

  const DIRECTION_ARROWS = ["⬆️", "➡️", "⬇️", "⬅️"];
  const DIRECTION_CLASSES = ["face-up", "face-right", "face-down", "face-left"];

  function getAvatarImage() {
    return profile.avatarType === "girl" ? profile.girlAvatar : profile.boyAvatar;
  }

  function getDirectionClass() {
    return DIRECTION_CLASSES[dir] || "face-right";
  }

  function toggleExplorerStep() {
    explorerStep = explorerStep === "step-left" ? "step-right" : "step-left";
    return explorerStep;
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

  function playTone(frequency, duration, type = "sine", volume = 0.16) {
    try {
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
    } catch (error) {
      console.warn("Audio could not play.", error);
    }
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 1.25;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
  }

  function playClickSound() {
    playTone(620, 0.08, "sine", 0.14);
  }

  function playMoveSound() {
    playTone(740, 0.12, "triangle", 0.16);
  }

  function playTurnSound() {
    playTone(460, 0.11, "triangle", 0.15);
  }

  function playBillyHintSound() {
    playTone(660, 0.08, "sine", 0.09);
    setTimeout(() => playTone(820, 0.08, "sine", 0.08), 100);
  }

  function playErrorSound() {
    playTone(190, 0.2, "sawtooth", 0.14);
    setTimeout(() => playTone(140, 0.2, "sawtooth", 0.12), 130);
  }

  function playSuccessSound() {
    playTone(520, 0.12, "sine", 0.16);
    setTimeout(() => playTone(660, 0.12, "sine", 0.16), 120);
    setTimeout(() => playTone(820, 0.18, "sine", 0.18), 240);
    setTimeout(() => playTone(980, 0.2, "sine", 0.18), 400);
  }

  function playResetSound() {
    playTone(320, 0.1, "triangle", 0.14);
    setTimeout(() => playTone(260, 0.1, "triangle", 0.12), 90);
  }

  function playSoftReward() {
    playTone(600, 0.08, "sine", 0.12);
    setTimeout(() => playTone(780, 0.09, "sine", 0.12), 100);
  }

  function playObstacleSound() {
    playTone(220, 0.12, "sawtooth", 0.12);
    setTimeout(() => playTone(180, 0.14, "sawtooth", 0.1), 100);
  }

  function playBonusSound() {
    playTone(760, 0.08, "sine", 0.12);
    setTimeout(() => playTone(980, 0.1, "sine", 0.12), 90);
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

  function updateBilly(message, options = {}) {
    const shouldSpeak = options.speak === true;
    const mood = options.mood || "normal";
    const sound = options.sound === true;

    if (billyGuideMessage) {
      clearTimeout(billySpeechTimer);
      billyGuideMessage.classList.add("billy-message-changing");

      billySpeechTimer = setTimeout(() => {
        billyGuideMessage.textContent = message;
        billyGuideMessage.classList.remove("billy-message-changing");
      }, 140);
    }

    if (billyGuideCard) {
      billyGuideCard.classList.remove(
        "billy-normal",
        "billy-excited",
        "billy-thinking",
        "billy-warning",
        "billy-success"
      );

      billyGuideCard.classList.add(`billy-${mood}`);
    }

    if (billyGuideImg) {
      billyGuideImg.classList.remove("billy-wiggle", "billy-jump", "billy-think");

      if (mood === "success") {
        billyGuideImg.classList.add("billy-jump");
      } else if (mood === "thinking" || mood === "warning") {
        billyGuideImg.classList.add("billy-think");
      } else {
        billyGuideImg.classList.add("billy-wiggle");
      }
    }

    if (sound) {
      playBillyHintSound();
    }

    if (shouldSpeak) {
      speak(message);
    }
  }

  function clearBillyTargets() {
    document.querySelectorAll(".billy-pulse").forEach((item) => {
      item.classList.remove("billy-pulse");
    });

    document.querySelectorAll(".billy-soft-pulse").forEach((item) => {
      item.classList.remove("billy-soft-pulse");
    });
  }

  function hideBillyPointer() {
    clearTimeout(billyPointerTimer);

    if (billyGuidePointer) {
      billyGuidePointer.classList.add("hidden");
    }

    clearBillyTargets();
  }

  function pointBillyTo(elementId, label = "Tap here", options = {}) {
    const target = document.getElementById(elementId);

    if (!target || !billyGuidePointer || !pointerText) {
      return;
    }

    clearTimeout(billyPointerTimer);
    clearBillyTargets();

    const rect = target.getBoundingClientRect();
    const pointerWidth = 130;
    const left = rect.left + window.scrollX + rect.width / 2 - pointerWidth / 2;
    const top = rect.top + window.scrollY - 72;

    pointerText.textContent = label;

    billyGuidePointer.style.left = `${Math.max(12, left)}px`;
    billyGuidePointer.style.top = `${Math.max(12, top)}px`;

    billyGuidePointer.classList.remove("hidden");
    target.classList.add(options.soft ? "billy-soft-pulse" : "billy-pulse");

    billyPointerTimer = setTimeout(() => {
      hideBillyPointer();
    }, options.duration || 5200);
  }

  function pointBillyToCell(r, c, label = "Look here") {
    const cell = gridEl.children[idx(r, c)];

    if (!cell || !billyGuidePointer || !pointerText) {
      return;
    }

    clearTimeout(billyPointerTimer);
    clearBillyTargets();

    const rect = cell.getBoundingClientRect();
    const pointerWidth = 130;
    const left = rect.left + window.scrollX + rect.width / 2 - pointerWidth / 2;
    const top = rect.top + window.scrollY - 72;

    pointerText.textContent = label;

    billyGuidePointer.style.left = `${Math.max(12, left)}px`;
    billyGuidePointer.style.top = `${Math.max(12, top)}px`;

    billyGuidePointer.classList.remove("hidden");
    cell.classList.add("billy-pulse");

    billyPointerTimer = setTimeout(() => {
      hideBillyPointer();
    }, 4500);
  }

  function resetBillyIdleTimer() {
    clearTimeout(billyIdleTimer);

    if (isRunning) {
      return;
    }

    billyIdleTimer = setTimeout(() => {
      if (isRunning) {
        return;
      }

      if (moves.length === 0) {
        updateBilly("Playtime is done. Press Forward to start the way home.", {
          mood: "thinking",
          sound: true
        });

        pointBillyTo("btnForward", "Start Here");
      } else {
        updateBilly("Good plan! Now press Run My Plan to test it.", {
          mood: "excited",
          sound: true
        });

        pointBillyTo("btnRun", "Run Plan");
      }
    }, 8000);
  }

  function renderMoves() {
    if (moves.length === 0) {
      movesList.textContent = "No commands yet";
      movesList.classList.add("empty-sequence");
    } else {
      movesList.textContent = moves.map((move) => COMMAND_SYMBOLS[move]).join("  ");
      movesList.classList.remove("empty-sequence");
    }

    moveCountEl.textContent = moves.length;
  }

  function createGrid() {
    gridEl.innerHTML = "";

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement("div");
        cell.className = "cell" + ((r + c) % 2 ? " alt" : "");
        const cellKey = key(r, c);

        if (r === playground.r && c === playground.c) {
          cell.classList.add("playground-start");
          cell.innerHTML = `<span class="school-icon">🛝</span>`;
        }

        if (playgroundTiles[cellKey] && !(r === playground.r && c === playground.c)) {
          cell.classList.add("playground-tile");
          cell.innerHTML = `<span class="tile-symbol">${playgroundTiles[cellKey]}</span>`;
        }

        if (bonusTiles[cellKey]) {
          cell.classList.add("booster");
          cell.innerHTML = `<span class="tile-symbol">${bonusTiles[cellKey]}</span>`;
        }

        if (obstacles[cellKey]) {
          cell.classList.add("obstacle");
          cell.innerHTML = `<span class="tile-symbol">${obstacles[cellKey]}</span>`;
        }

        if (r === home.r && c === home.c) {
          cell.classList.add("home");
          cell.innerHTML = `<span class="home-icon">🏠</span>`;
        }

        gridEl.appendChild(cell);
      }
    }

    markCurrent("idle");
  }

  function clearStateClasses() {
    gridEl.querySelectorAll(".cell").forEach((cell) => {
      cell.classList.remove("lit", "current", "invalid", "home-celebration");

      const player = cell.querySelector(".player-avatar");
      if (player) {
        player.remove();
      }

      cell.querySelectorAll(".home-star-particle").forEach((particle) => {
        particle.remove();
      });
    });
  }

  function markCell(r, c, cls) {
    const cell = gridEl.children[idx(r, c)];

    if (cell) {
      cell.classList.add(cls);
    }
  }

  function createPlayerAvatar(mood = "idle") {
    const avatar = document.createElement("div");

    avatar.className = `player-avatar ${mood} ${getDirectionClass()} ${explorerStep}`;

    avatar.innerHTML = `
      <div class="avatar-body">
        <img src="${getAvatarImage()}" alt="${profile.displayName}" class="avatar-image">
        <span class="avatar-direction">${DIRECTION_ARROWS[dir]}</span>
      </div>
    `;

    return avatar;
  }

  function markCurrent(mood = explorerMood) {
    explorerMood = mood;

    markCell(pos.r, pos.c, "lit");

    gridEl.querySelectorAll(".cell.current").forEach((cell) => {
      cell.classList.remove("current");
    });

    gridEl.querySelectorAll(".player-avatar").forEach((avatar) => {
      avatar.remove();
    });

    const currentCell = gridEl.children[idx(pos.r, pos.c)];

    if (currentCell) {
      currentCell.classList.add("current");
      currentCell.appendChild(createPlayerAvatar(mood));
    }
  }

  function setExplorerMood(mood, stepClass = explorerStep) {
    explorerMood = mood;
    explorerStep = stepClass;

    const avatar = gridEl.querySelector(".player-avatar");

    if (!avatar) {
      markCurrent(mood);
      return;
    }

    avatar.classList.remove(
      "idle",
      "walking",
      "happy",
      "celebrating",
      "face-up",
      "face-right",
      "face-down",
      "face-left",
      "step-left",
      "step-right"
    );

    avatar.classList.add(mood, getDirectionClass(), explorerStep);

    const directionBadge = avatar.querySelector(".avatar-direction");
    if (directionBadge) {
      directionBadge.textContent = DIRECTION_ARROWS[dir];
    }
  }

  function getForwardPosition() {
    let newR = pos.r;
    let newC = pos.c;

    if (dir === 0) {
      newR--;
    } else if (dir === 1) {
      newC++;
    } else if (dir === 2) {
      newR++;
    } else if (dir === 3) {
      newC--;
    }

    return { r: newR, c: newC };
  }

  function isInsideGrid(target) {
    return target.r >= 0 && target.c >= 0 && target.r < size && target.c < size;
  }

  function animateExplorerStep(fromPosition, toPosition) {
    return new Promise((resolve) => {
      const fromCell = gridEl.children[idx(fromPosition.r, fromPosition.c)];
      const toCell = gridEl.children[idx(toPosition.r, toPosition.c)];
      const avatar = gridEl.querySelector(".player-avatar");
      const nextStep = toggleExplorerStep();

      if (!fromCell || !toCell || !avatar || !avatar.animate) {
        pos = { ...toPosition };
        markCurrent("walking");

        setTimeout(() => {
          setExplorerMood("idle", nextStep);
          resolve();
        }, 260);

        return;
      }

      const fromRect = fromCell.getBoundingClientRect();
      const toRect = toCell.getBoundingClientRect();

      const deltaX = toRect.left - fromRect.left;
      const deltaY = toRect.top - fromRect.top;

      setExplorerMood("walking", nextStep);

      const animation = avatar.animate(
        [
          {
            transform: "translateX(-50%) translate(0, 0) scale(1)",
            offset: 0
          },
          {
            transform: `translateX(-50%) translate(${deltaX * 0.25}px, ${deltaY * 0.25 - 12}px) scale(1.06) rotate(-2deg)`,
            offset: 0.25
          },
          {
            transform: `translateX(-50%) translate(${deltaX * 0.5}px, ${deltaY * 0.5 - 6}px) scale(1.02) rotate(2deg)`,
            offset: 0.5
          },
          {
            transform: `translateX(-50%) translate(${deltaX * 0.75}px, ${deltaY * 0.75 - 12}px) scale(1.06) rotate(-2deg)`,
            offset: 0.75
          },
          {
            transform: `translateX(-50%) translate(${deltaX}px, ${deltaY}px) scale(1)`,
            offset: 1
          }
        ],
        {
          duration: 620,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "forwards"
        }
      );

      animation.onfinish = () => {
        pos = { ...toPosition };
        playMoveSound();
        markCurrent("idle");

        if (bonusTiles[key(pos.r, pos.c)]) {
          playBonusSound();
          setFeedback("⭐", "Great! You found a playground star on the way home.");
          updateBilly("Nice exploring! You found a star, but keep going home.", {
            mood: "excited",
            sound: true
          });
        }

        resolve();
      };

      animation.oncancel = () => {
        pos = { ...toPosition };
        markCurrent("idle");
        resolve();
      };
    });
  }

  function addHomeCelebrationParticles() {
    const homeCell = gridEl.children[idx(home.r, home.c)];

    if (!homeCell) {
      return;
    }

    homeCell.classList.add("home-celebration");

    const particles = ["⭐", "✨", "🌟", "⭐", "✨"];

    particles.forEach((particle, index) => {
      const star = document.createElement("span");
      star.className = "home-star-particle";
      star.textContent = particle;
      star.style.left = `${18 + index * 13}%`;
      star.style.animationDelay = `${index * 0.12}s`;

      homeCell.appendChild(star);

      setTimeout(() => {
        star.remove();
      }, 1800);
    });

    setTimeout(() => {
      homeCell.classList.remove("home-celebration");
    }, 1800);
  }

  function showInvalidMove(message, voiceMessage = "Good try. Let's fix the plan and try again.") {
    playErrorSound();

    const cell = gridEl.children[idx(pos.r, pos.c)];

    if (cell) {
      cell.classList.add("invalid");

      setTimeout(() => {
        cell.classList.remove("invalid");
      }, 420);
    }

    setExplorerMood("happy");

    updateBilly(voiceMessage, {
      mood: "warning",
      speak: true,
      sound: true
    });

    setStatus("Try Again", "warning");
    setFeedback("🧩", message);

    setTimeout(() => {
      setExplorerMood("idle");
      pointBillyTo("btnUndo", "Fix Plan");
    }, 500);
  }

  function turnLeft() {
    dir = (dir + 3) % 4;
    playTurnSound();
  }

  function turnRight() {
    dir = (dir + 1) % 4;
    playTurnSound();
  }

  function animateExplorerTurn(turnType) {
    return new Promise((resolve) => {
      const avatar = gridEl.querySelector(".player-avatar");

      if (!avatar || !avatar.animate) {
        if (turnType === "left") {
          turnLeft();
        } else {
          turnRight();
        }

        markCurrent("happy");

        setTimeout(() => {
          setExplorerMood("idle");
          resolve();
        }, 260);

        return;
      }

      const rotation = turnType === "left" ? "-16deg" : "16deg";
      const movement = turnType === "left" ? "-7px" : "7px";

      const animation = avatar.animate(
        [
          {
            transform: "translateX(-50%) translateX(0) rotate(0deg) scale(1)",
            offset: 0
          },
          {
            transform: `translateX(-50%) translateX(${movement}) rotate(${rotation}) scale(1.08)`,
            offset: 0.45
          },
          {
            transform: "translateX(-50%) translateX(0) rotate(0deg) scale(1)",
            offset: 1
          }
        ],
        {
          duration: 360,
          easing: "ease-in-out"
        }
      );

      animation.onfinish = () => {
        if (turnType === "left") {
          turnLeft();
        } else {
          turnRight();
        }

        markCurrent("happy");

        setTimeout(() => {
          setExplorerMood("idle");
          resolve();
        }, 220);
      };

      animation.oncancel = () => {
        if (turnType === "left") {
          turnLeft();
        } else {
          turnRight();
        }

        markCurrent("idle");
        resolve();
      };
    });
  }

  function calculateScore() {
    const elapsed = getElapsedSeconds();
    const movePenalty = moves.length * 5;
    const timePenalty = Math.floor(elapsed / 3);
    const score = Math.max(10, 120 - movePenalty - timePenalty);

    return score;
  }

  function saveSession(success, score = 0) {
    fetch("/save-game-session/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        stage: 2,
        moves_sequence: moves.join(","),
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
          level: 2
        })
      }).catch(() => {
        console.warn("Score could not be saved.");
      });
    }
  }

  async function runSequence() {
    if (isRunning) {
      return;
    }

    playClickSound();
    hideBillyPointer();

    if (moves.length === 0) {
      playErrorSound();

      updateBilly("Let's add a command first. Press Forward to leave the playground.", {
        mood: "thinking",
        speak: true,
        sound: true
      });

      setStatus("Plan First", "warning");

      setFeedback(
        "💡",
        `${profile.displayName}, choose at least one command before pressing Run.`
      );

      setTimeout(() => {
        pointBillyTo("btnForward", "Start Here");
      }, 300);

      resetBillyIdleTimer();

      return;
    }

    isRunning = true;
    clearTimeout(billyIdleTimer);

    updateBilly("Watch carefully! Your explorer is following your playground path.", {
      mood: "excited",
      speak: true
    });

    setStatus("Running", "running");

    setFeedback(
      "🎮",
      `Watch carefully! ${profile.displayName}'s explorer is following your commands step by step.`
    );

    clearStateClasses();

    pos = {
      ...start
    };

    dir = 1;
    explorerStep = "step-left";
    markCurrent("idle");

    let failed = false;

    for (const move of moves) {
      if (move === "F") {
        const target = getForwardPosition();

        if (!isInsideGrid(target)) {
          showInvalidMove(
            "Good try! That step goes outside the playground path. Change your plan and try again.",
            "Good try. That step goes outside the playground path. Let's debug it."
          );
          failed = true;
          break;
        }

        if (obstacles[key(target.r, target.c)]) {
          playObstacleSound();

          showInvalidMove(
            "Almost! A playground object is blocking the way. Try turning before moving forward.",
            "Almost! There is something blocking the path. Try turning before moving forward."
          );

          pointBillyToCell(target.r, target.c, "Blocked");
          failed = true;
          break;
        }

        await animateExplorerStep(pos, target);
      } else if (move === "L") {
        await animateExplorerTurn("left");
      } else if (move === "R") {
        await animateExplorerTurn("right");
      }

      await new Promise((resolve) => setTimeout(resolve, 160));
    }

    isRunning = false;

    if (failed) {
      saveSession(false, 0);
      resetBillyIdleTimer();
      return;
    }

    if (pos.r === home.r && pos.c === home.c) {
      const score = calculateScore();

      playSuccessSound();
      markCurrent("celebrating");
      addHomeCelebrationParticles();

      updateBilly("Amazing! You avoided the blocked paths and found home!", {
        mood: "success",
        speak: true,
        sound: true
      });

      setStatus("Success", "success");

      setFeedback(
        "🏠",
        `Fantastic! ${profile.displayName}, you helped your explorer find home from the playground.`
      );

      pointBillyToCell(home.r, home.c, "Home");
      saveSession(true, score);

      setTimeout(() => {
        winMessage.textContent = "Amazing! You Found Home!";

        winDetails.textContent =
          `Great job ${profile.displayName}! You reached home from the playground in ${moves.length} moves. Score: ${score}. Time: ${timerEl.textContent}.`;

        winModal.classList.remove("hidden");
      }, 1100);
    } else {
      playErrorSound();
      markCurrent("happy");

      updateBilly("Good try! Your explorer did not reach home yet. Let's debug the playground path.", {
        mood: "thinking",
        speak: true,
        sound: true
      });

      setStatus("Try Again", "warning");

      setFeedback(
        "🧠",
        `Good try ${profile.displayName}! Your explorer did not reach home yet. Change your sequence and try again.`
      );

      saveSession(false, 0);

      setTimeout(() => {
        setExplorerMood("idle");
        pointBillyTo("btnUndo", "Fix Plan");
      }, 500);

      resetBillyIdleTimer();
    }
  }

  function resetGame(shouldSpeak = true) {
    playResetSound();
    hideBillyPointer();

    clearStateClasses();

    pos = {
      ...start
    };

    dir = 1;
    moves = [];
    isRunning = false;
    explorerMood = "idle";
    explorerStep = "step-left";

    renderMoves();
    createGrid();
    startTimer();

    setStatus("Ready");

    updateBilly("Playtime is finished. Press Forward to start finding the way home.", {
      mood: "normal",
      speak: shouldSpeak
    });

    setFeedback(
      "💡",
      `Help ${profile.displayName}'s explorer find home from the playground. Avoid blocked paths and debug your plan.`
    );

    setTimeout(() => {
      pointBillyTo("btnForward", "Start Here");
    }, 500);

    resetBillyIdleTimer();
  }

  function afterCommandAdded(message, targetId = "btnRun", targetLabel = "Run Plan") {
    hideBillyPointer();

    updateBilly(message, {
      mood: "excited"
    });

    setExplorerMood("happy");

    setTimeout(() => {
      setExplorerMood("idle");
    }, 500);

    if (moves.length >= 4) {
      setTimeout(() => {
        updateBilly("This looks like a playground route! Press Run My Plan to test it.", {
          mood: "excited",
          sound: true
        });

        pointBillyTo(targetId, targetLabel);
      }, 500);
    } else {
      resetBillyIdleTimer();
    }
  }

  document.getElementById("btnForward").addEventListener("click", () => {
    if (isRunning) {
      return;
    }

    playClickSound();
    speak("Forward");

    moves.push("F");
    renderMoves();
    playSoftReward();

    afterCommandAdded("Great! Forward moves your explorer one step through the playground.");
  });

  document.getElementById("btnLeft").addEventListener("click", () => {
    if (isRunning) {
      return;
    }

    playClickSound();
    speak("Turn left");

    moves.push("L");
    renderMoves();
    playSoftReward();

    afterCommandAdded("Nice! Turn Left can help you avoid blocked paths.");
  });

  document.getElementById("btnRight").addEventListener("click", () => {
    if (isRunning) {
      return;
    }

    playClickSound();
    speak("Turn right");

    moves.push("R");
    renderMoves();
    playSoftReward();

    afterCommandAdded("Great thinking! Turn Right can help you find another safe path.");
  });

  document.getElementById("btnUndo").addEventListener("click", () => {
    if (isRunning) {
      return;
    }

    playResetSound();
    speak("Undo");
    hideBillyPointer();

    moves.pop();
    renderMoves();

    setExplorerMood("happy");

    setTimeout(() => {
      setExplorerMood("idle");
    }, 500);

    if (moves.length === 0) {
      updateBilly("Your playground plan is empty again. Press Forward to start.", {
        mood: "thinking"
      });

      setTimeout(() => {
        pointBillyTo("btnForward", "Start Here");
      }, 350);
    } else {
      updateBilly("Good debugging! You removed the last command.", {
        mood: "thinking"
      });

      resetBillyIdleTimer();
    }
  });

  document.getElementById("btnRun").addEventListener("click", runSequence);

  document.getElementById("btnReset").addEventListener("click", () => {
    resetGame(true);
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      playClickSound();

      const color = chip.getAttribute("data-color");
      document.documentElement.style.setProperty("--player", color);

      document.querySelectorAll(".chip").forEach((item) => {
        item.classList.remove("active");
      });

      chip.classList.add("active");

      updateBilly("Nice trail colour! Now build your safe playground path.", {
        mood: "normal"
      });

      resetBillyIdleTimer();
    });
  });

  document.querySelectorAll(".voice-btn").forEach((button) => {
    button.addEventListener("mouseenter", () => {
      const text = button.getAttribute("data-say");

      if (text) {
        speak(text);
      }
    });
  });

  if (introStartBtn && billyStageIntro) {
    introStartBtn.addEventListener("click", () => {
      playClickSound();
      speak("Let's find home from the playground.");
      billyStageIntro.classList.add("hidden");

      setTimeout(() => {
        pointBillyTo("btnForward", "Start Here");
      }, 500);
    });
  }

  btnCloseModal.addEventListener("click", () => {
    playClickSound();
    winModal.classList.add("hidden");
    resetGame(true);
  });

  btnNextStage.addEventListener("click", () => {
    playSuccessSound();
    speak("Journey three.");
    window.location.href = "/game3/";
  });

  window.addEventListener("resize", () => {
    hideBillyPointer();
    resetBillyIdleTimer();
  });

  window.addEventListener("scroll", () => {
    hideBillyPointer();
  });

  createGrid();
  renderMoves();
  startTimer();

  setStatus("Ready");

  updateBilly(`Hi ${profile.displayName}! The playground is closing. Let's find home safely.`, {
    mood: "normal"
  });

  setFeedback(
    "💡",
    `Help ${profile.displayName}'s explorer find home from the playground. Avoid blocked paths and debug the path.`
  );

  setTimeout(() => {
    if (billyStageIntro && !billyStageIntro.classList.contains("hidden")) {
      speak("Playtime is finished. Help your explorer find home from the playground.");
      return;
    }

    updateBilly("Press Forward to start leaving the playground.", {
      mood: "excited",
      sound: true
    });

    pointBillyTo("btnForward", "Start Here");
  }, 1800);

  setTimeout(() => {
    if (!billyStageIntro || billyStageIntro.classList.contains("hidden")) {
      pointBillyToCell(home.r, home.c, "Home");
    }
  }, 3600);

  resetBillyIdleTimer();
});

