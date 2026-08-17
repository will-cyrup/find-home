document.addEventListener("DOMContentLoaded", () => {
  const AUDIO_BASE = "/static/find_home/audio/";

  const tracks = {
    theme: `${AUDIO_BASE}theme_song.mp3`,
    move: `${AUDIO_BASE}move_jingle.mp3`,
    stage1Ambiance: `${AUDIO_BASE}stage1_ambiance.mp3`,
    stage1Victory: `${AUDIO_BASE}stage1_victory.mp3`
  };

  let soundEnabled = localStorage.getItem("findHomeSound") !== "off";
  let backgroundAudio = null;
  let themeLayerAudio = null;
  let unlocked = false;
  let victoryPlayed = false;

  const path = window.location.pathname;

  function createAudio(src, loop = false, volume = 0.5) {
    const audio = new Audio(src);
    audio.loop = loop;
    audio.volume = volume;
    audio.preload = "auto";
    return audio;

  }
  function stopAllBackgroundAudio() {
  if (backgroundAudio) {
    backgroundAudio.pause();
    backgroundAudio.currentTime = 0;
  }

  if (themeLayerAudio) {
    themeLayerAudio.pause();
    themeLayerAudio.currentTime = 0;
  }
}

  function unlockAudio() {
    if (unlocked) {
      return;
    }

    unlocked = true;

    if (soundEnabled) {
      startBackgroundAudio();
    }
  }

  function startBackgroundAudio() {

  if (!soundEnabled) {
    return;
  }

  stopAllBackgroundAudio();

  if (
    path === "/" ||
    path === "/home/" ||
    path.includes("adventure")
  ) {

    backgroundAudio = createAudio(
      tracks.theme,
      true,
      0.32
    );

    backgroundAudio.play().catch(() => {});

    return;
  }

  if (path.includes("/game/")) {

    themeLayerAudio = createAudio(
      tracks.theme,
      true,
      0.05
    );

    backgroundAudio = createAudio(
      tracks.stage1Ambiance,
      true,
      0.18
    );

    themeLayerAudio.play().catch(() => {});
    backgroundAudio.play().catch(() => {});

    return;
  }
}

  function playSound(src, volume = 0.7) {
    if (!soundEnabled || !unlocked) {
      return;
    }

    const sound = createAudio(src, false, volume);

    sound.play().catch(() => {
      console.log("Sound could not play yet.");
    });
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem("findHomeSound", soundEnabled ? "on" : "off");

    updateSoundButton();

    if (!soundEnabled) {
      if (backgroundAudio) {
        backgroundAudio.pause();
      }
      return;
    }

    unlockAudio();
    startBackgroundAudio();
  }

  function updateSoundButton() {
    const button = document.getElementById("findHomeSoundToggle");

    if (!button) {
      return;
    }

    button.textContent = soundEnabled ? "🔊 Sound On" : "🔇 Sound Off";
    button.setAttribute("aria-label", soundEnabled ? "Sound on" : "Sound off");
  }

  function createSoundButton() {
    const button = document.createElement("button");

    button.id = "findHomeSoundToggle";
    button.type = "button";
    button.textContent = soundEnabled ? "🔊 Sound On" : "🔇 Sound Off";

    button.style.position = "fixed";
    button.style.right = "18px";
    button.style.bottom = "18px";
    button.style.zIndex = "9999";
    button.style.border = "1px solid rgba(255,255,255,0.35)";
    button.style.borderRadius = "999px";
    button.style.padding = "12px 16px";
    button.style.background = "rgba(12, 28, 58, 0.72)";
    button.style.color = "#ffffff";
    button.style.fontFamily = "Poppins, Arial, sans-serif";
    button.style.fontSize = "13px";
    button.style.fontWeight = "900";
    button.style.cursor = "pointer";
    button.style.backdropFilter = "blur(14px)";
    button.style.boxShadow = "0 14px 34px rgba(0,0,0,0.24)";

    button.addEventListener("click", toggleSound);

    document.body.appendChild(button);
  }

  function attachMovementSounds() {
    const movementButtons = [
      "btnForward",
      "btnLeft",
      "btnRight",
      "btnUndo",
      "btnReset",
      "btnRun"
    ];

    movementButtons.forEach((id) => {
      const button = document.getElementById(id);

      if (!button) {
        return;
      }

      button.addEventListener("click", () => {
        unlockAudio();

        if (id === "btnForward" || id === "btnLeft" || id === "btnRight") {
          playSound(tracks.move, 0.55);
        }
      });
    });
  }

  function watchVictoryModal() {
    const winModal = document.getElementById("winModal");

    if (!winModal) {
      return;
    }

    const observer = new MutationObserver(() => {
      const modalIsOpen = !winModal.classList.contains("hidden");

      if (modalIsOpen && !victoryPlayed && path === "/game/") {
        victoryPlayed = true;
        playSound(tracks.stage1Victory, 0.78);
      }

      if (!modalIsOpen) {
        victoryPlayed = false;
      }
    });

    observer.observe(winModal, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }

  ["click", "touchstart", "keydown"].forEach((eventName) => {
    document.addEventListener(eventName, unlockAudio, { once: true });
  });

  createSoundButton();
  attachMovementSounds();
  watchVictoryModal();
  startBackgroundAudio();
});
