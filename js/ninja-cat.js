(() => {
  const canvas = document.getElementById("ninja-game");
  if (!canvas) return;

  const screen = canvas.getContext("2d");
  if (!screen) return;

  const W = canvas.width;
  const H = canvas.height;
  const WORLD_W = 3600;
  const GROUND = 360;
  const MAX_THROW_RANGE = 2200;
  const KUNAI_SPEED = 1500;
  const KUNAI_LIFETIME = 1.8;
  const TARGET_HIT_RADIUS = 44;
  const CAT_SCALE = 0.64;
  const PLAYER_HALF_WIDTH = 8;
  const PLAYER_HEIGHT = 68;
  const COURSE_START_X = 82;
  const COURSE_LENGTH_METERS = 300;
  const STORAGE_KEY = "farid-ninja-cat-facts-v2";
  screen.imageSmoothingEnabled = false;
  const pixelCanvas = document.createElement("canvas");
  pixelCanvas.width = W;
  pixelCanvas.height = H;
  const ctx = pixelCanvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const background = new Image();
  background.src = "assets/images/pixel-hills.svg";
  const facts = [
    {
      id: "background",
      title: "Education",
      text: "I am a graduate of Zengi (289 No) Lyceum who entered university with a 1510 SAT and a 125 Duolingo score, and I currently study Computer Engineering at ADA University, taking Principles of Information Systems 1 (SITE 1101), eager to explore how hardware, software, and people come together to solve real-world problems."
    },
    {
      id: "studies",
      title: "Studies & skills",
      text: "Through my coursework, I’m building a strong foundation across computing fundamentals, mathematics and logic, binary systems, breadboard electronics, robotics, C and Python programming, and web development—learning by actually wiring, coding, and testing things myself."
    },
    {
      id: "robotics",
      title: "Curiosity & Goals",
      text: "In the future, I want to develop my skills in nanotechnology, AI engineering, and cybersecurity, combining my Computer Engineering foundation with emerging technologies that make systems smarter and safer."
    },
    {
      id: "strengths",
      title: "How I work",
      text: "I always approach my work in a planned and organized way, breaking goals down step by step so nothing gets missed—and I love bringing my own skills and personal touch into everything I build."
    },
    {
      id: "activities",
      title: "Activities & interests",
      text: "I genuinely enjoy connecting with people and taking part in volunteering programs—including my experience as a Formula 1 volunteer—where I can collaborate and contribute. Alongside that, I make a constant effort to stay curious and learn about new developments in my field that will help me grow in the years ahead."
    }
  ];

  const platforms = [
    { x: 0, y: GROUND, w: 390, h: H - GROUND, ground: true },
    { x: 540, y: GROUND, w: 450, h: H - GROUND, ground: true },
    { x: 1140, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 1740, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 2340, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 2940, y: GROUND, w: WORLD_W - 2940, h: H - GROUND, ground: true },
    { x: 210, y: 315, w: 90, h: 18 },
    { x: 400, y: 250, w: 120, h: 18 },
    { x: 635, y: 300, w: 100, h: 18 },
    { x: 840, y: 245, w: 105, h: 18 },
    { x: 1215, y: 315, w: 100, h: 18 },
    { x: 1420, y: 255, w: 105, h: 18 },
    { x: 1810, y: 305, w: 105, h: 18 },
    { x: 2020, y: 245, w: 105, h: 18 },
    { x: 2410, y: 315, w: 105, h: 18 },
    { x: 2620, y: 250, w: 105, h: 18 },
    { x: 3090, y: 300, w: 120, h: 18 }
  ];

  const targets = facts.map((fact, index) => {
    const positions = [
      { x: 550, y: 145, perchIndex: 7 },
      { x: 1010, y: 125, perchIndex: 9 },
      { x: 1600, y: 145, perchIndex: 11 },
      { x: 2200, y: 120, perchIndex: 13 },
      { x: 2800, y: 135, perchIndex: 15 }
    ];
    return {
      ...fact,
      ...positions[index],
      requiredFeetY: 280,
      broken: false,
      wobble: 0
    };
  });
  const COURSE_END_X = targets[targets.length - 1].x;

  function canReachTarget(target) {
    if (!target || target.broken || !player.grounded) return false;
    const perch = platforms[target.perchIndex];
    if (!perch) return false;
    const standingOnPerch =
      player.feetY >= perch.y - 2 &&
      player.feetY <= perch.y + 2 &&
      player.x + PLAYER_HALF_WIDTH >= perch.x - 32 &&
      player.x - PLAYER_HALF_WIDTH <= perch.x + perch.w + 32;
    const nearbyPerch =
      player.feetY >= perch.y - 22 &&
      player.feetY <= perch.y + 12 &&
      player.x >= perch.x - 48 &&
      player.x <= perch.x + perch.w + 48;
    if (!standingOnPerch && !nearbyPerch) return false;
    return Math.abs(player.x - target.x) <= 210 &&
      Math.abs((player.feetY - PLAYER_HEIGHT * 0.45) - target.y) <= 180;
  }

  const checkpoints = [80, 600, 1200, 1800, 2400, 3000, 3470];
  const factCards = new Map(
    [...document.querySelectorAll("[data-fact-id]")].map(card => [card.dataset.factId, card])
  );
  const progress = document.getElementById("target-progress");
  const feedback = document.getElementById("game-feedback");
  const discoveryTitle = document.getElementById("discovery-title");
  const discoveryCopy = document.getElementById("discovery-copy");
  const discoveryPanel = document.getElementById("latest-discovery");
  const popup = document.getElementById("game-discovery-popup");
  const popupTitle = document.getElementById("game-discovery-title");
  const popupCopy = document.getElementById("game-discovery-copy");
  const stageLabel = document.getElementById("game-stage");
  const distanceLabel = document.getElementById("game-distance");
  const resetButton = document.getElementById("ninja-reset");
  const throwButton = document.getElementById("throw-kunai");
  const soundToggle = document.getElementById("sound-toggle");
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  const validIds = new Set(facts.map(fact => fact.id));
  let unlocked = new Set();
  let audioContext = null;
  let soundEnabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) unlocked = new Set(saved.filter(id => validIds.has(id)));
  } catch (error) {
    feedback.textContent = "Saved progress could not be loaded; starting a fresh game.";
  }

  targets.forEach(target => { target.broken = unlocked.has(target.id); });
  const player = {
    x: 82,
    feetY: GROUND,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    jumps: 0,
    throwTimer: 0,
    currentPlatform: platforms.find(platform => platform.ground) || null
  };
  let respawnPoint = { x: player.x, feetY: player.feetY };
  let cameraX = 0;
  let keys = Object.create(null);
  let projectiles = [];
  let particles = [];
  let aim = null;
  let pointerAiming = false;
  let cooldown = 0;
  let discoveryPlatform = null;
  let popupDismissDelay = 0;
  let popupExitTimer = 0;
  let previousTime = 0;
  let fallSoundTriggered = false;
  const birds = [
    { x: 160, y: 76, frame: 0, speedX: 0.95, speedY: 3.5, flapTimer: 0, wingFrameIndex: 0, phase: 0.2 },
    { x: 350, y: 118, frame: 0, speedX: 1.25, speedY: 4.5, flapTimer: 0, wingFrameIndex: 1, phase: 1.4 },
    { x: 540, y: 92, frame: 0, speedX: 1.05, speedY: 3.2, flapTimer: 0, wingFrameIndex: 2, phase: 2.6 },
    { x: 720, y: 145, frame: 0, speedX: 1.45, speedY: 5.0, flapTimer: 0, wingFrameIndex: 3, phase: 3.8 },
    { x: 880, y: 108, frame: 0, speedX: 1.15, speedY: 3.8, flapTimer: 0, wingFrameIndex: 4, phase: 5.0 }
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function showAudioUnavailable() {
    soundToggle.disabled = true;
    soundToggle.textContent = "Sound unavailable";
    soundToggle.setAttribute("aria-label", "Game audio unavailable in this browser");
    soundToggle.setAttribute("aria-pressed", "false");
  }

  function unlockAudio() {
    if (!AudioContextConstructor) {
      showAudioUnavailable();
      return;
    }

    if (!audioContext) {
      try {
        audioContext = new AudioContextConstructor();
      } catch (error) {
        showAudioUnavailable();
        return;
      }
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(showAudioUnavailable);
    }
  }

  function scheduleTone(startFrequency, endFrequency, duration, waveform, volume, delay = 0) {
    if (!soundEnabled) return;
    if (!audioContext) unlockAudio();
    if (!audioContext) return;

    const context = audioContext;
    const play = () => {
      if (!soundEnabled || context.state !== "running") return;

      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(startFrequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(volume, start + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.01);
    };

    if (context.state === "running") {
      play();
    } else {
      context.resume().then(play).catch(showAudioUnavailable);
    }
  }

  function playJumpSound(isDoubleJump) {
    scheduleTone(isDoubleJump ? 440 : 280, isDoubleJump ? 1050 : 760, 0.13, "square", 0.035);
  }

  function playTargetSound() {
    scheduleTone(190, 75, 0.11, "square", 0.045);
    scheduleTone(720, 1280, 0.17, "square", 0.035, 0.07);
    scheduleTone(980, 1480, 0.12, "triangle", 0.025, 0.2);
  }

  function playThrowSound() {
    scheduleTone(520, 160, 0.055, "sawtooth", 0.009);
  }

  function playFallSound() {
    scheduleTone(210, 72, 0.28, "sawtooth", 0.035);
    scheduleTone(86, 48, 0.16, "square", 0.025, 0.12);
  }

  document.addEventListener("pointerdown", unlockAudio, { capture: true, once: true });
  document.addEventListener("keydown", unlockAudio, { capture: true, once: true });

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute("aria-label", soundEnabled ? "Mute game sounds" : "Unmute game sounds");
    if (soundEnabled) unlockAudio();
  });

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
    } catch (error) {
      feedback.textContent = "Progress will last for this visit only because browser storage is unavailable.";
    }
  }

  function updateProgress() {
    const found = targets.filter(target => target.broken).length;
    progress.textContent = `${found} / ${targets.length} targets`;
    targets.forEach(target => {
      const card = factCards.get(target.id);
      if (card) card.classList.toggle("fact-found", target.broken);
    });
  }

  function activeTarget() {
    return targets.find(target => !target.broken);
  }

  function nextTargetAim() {
    const target = activeTarget();
    return target ? { x: target.x, y: target.y } : { x: player.x + player.facing * 180, y: player.feetY - 55 };
  }

  function pixelRect(x, y, width, height, color) {
    ctx.fillStyle = color;
    const left = Math.round(x);
    const top = Math.round(y);
    const right = Math.round(x + width);
    const bottom = Math.round(y + height);
    ctx.fillRect(left, top, right - left, bottom - top);
  }

  function drawBackground(time) {
    if (background.complete && background.naturalWidth > 0) {
      const offset = Math.round(-((cameraX * 0.18) % W));
      ctx.drawImage(background, offset, 0, W, H);
      ctx.drawImage(background, offset + W, 0, W, H);
    } else {
      ctx.fillStyle = "#77bdc2";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#4d895d";
      ctx.fillRect(0, 220, W, H - 220);
    }
    const shimmer = Math.floor((time / 90) % 8);
    pixelRect(76 + shimmer * 24, 188, 5, 5, "#fff0bc");
    pixelRect(690 - shimmer * 17, 214, 4, 4, "#ffe7a0");
    pixelRect(0, 0, W, 4, "rgba(10,32,28,.2)");
  }

  function wrapAmbient(value, width) {
    return ((value % width) + width) % width;
  }

  function updateBirds(dt) {
    birds.forEach((bird, index) => {
      bird.x -= bird.speedX * dt * 60;
      bird.flapTimer += dt;
      if (bird.flapTimer >= 0.09 + index * 0.008) {
        bird.flapTimer = 0;
        bird.wingFrameIndex = (bird.wingFrameIndex + 1) % 6;
      }

      if (bird.x < -18) {
        bird.x = W + 14 + index * 22;
        bird.y = 48 + ((index * 31 + Math.floor(Math.random() * 70)) % 144);
        bird.speedX = 0.8 + Math.random() * 0.7;
      }
    });
  }

  function drawBirds(time) {
    const wingFrames = [
      { left: [[-5, -6, 4, 3], [-9, -9, 4, 3]], right: [[3, -7, 4, 3], [7, -10, 4, 3]] },
      { left: [[-5, -4, 4, 3], [-9, -7, 4, 3]], right: [[3, -5, 4, 3], [7, -8, 4, 3]] },
      { left: [[-5, -2, 5, 3], [-9, -4, 5, 3]], right: [[3, -3, 5, 3], [7, -5, 5, 3]] },
      { left: [[-5, 0, 5, 3], [-9, -1, 5, 3]], right: [[3, -1, 5, 3], [7, -2, 5, 3]] },
      { left: [[-5, 2, 5, 3], [-9, 3, 5, 3]], right: [[3, 1, 5, 3], [7, 2, 5, 3]] },
      { left: [[-5, 4, 5, 3], [-9, 6, 5, 3]], right: [[3, 3, 5, 3], [7, 5, 5, 3]] }
    ];

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#111111";

    birds.forEach(bird => {
      const x = Math.round(bird.x);
      const y = Math.round(clamp(
        bird.y + Math.sin(time * 0.0025 + bird.phase) * 2.5,
        48,
        192
      ));

      ctx.fillRect(x - 3, y - 2, 8, 5);
      ctx.fillRect(x + 5, y - 3, 5, 4);
      ctx.fillRect(x + 10, y - 2, 3, 2);
      ctx.fillRect(x + 13, y - 1, 2, 1);
      ctx.fillRect(x - 6, y - 1, 3, 3);
      ctx.fillRect(x - 9, y - 3, 3, 2);
      ctx.fillRect(x - 10, y - 1, 2, 2);

      const wings = wingFrames[bird.wingFrameIndex];
      wings.left.forEach(([dx, dy, width, height]) => ctx.fillRect(x + dx, y + dy, width, height));
      wings.right.forEach(([dx, dy, width, height]) => ctx.fillRect(x + dx, y + dy, width, height));
    });

    ctx.restore();
  }

  function drawAmbientDetails(time) {
    const seconds = time * 0.001;

    const cloudLayers = [
      { baseX: 110, y: 58, speed: 4, parallax: 0.04, color: "#b9d7d0" },
      { baseX: 530, y: 92, speed: 6, parallax: 0.08, color: "#c7ded5" },
      { baseX: 760, y: 48, speed: 9, parallax: 0.12, color: "#aacbc4" }
    ];

    cloudLayers.forEach((cloud, layerIndex) => {
      const span = W + 220;
      const x = Math.round(wrapAmbient(
        cloud.baseX + seconds * cloud.speed - cameraX * cloud.parallax,
        span
      ) - 110);
      const y = cloud.y + (layerIndex === 1 ? Math.round(Math.sin(seconds * 0.25) * 2) : 0);
      const scale = layerIndex === 0 ? 1 : layerIndex === 1 ? 0.82 : 0.68;
      const roundedTop = color => pixelRect(x, y + 9, 68 * scale, 12 * scale, color);
      roundedTop(cloud.color);
      pixelRect(x + 8 * scale, y + 5, 20 * scale, 16 * scale, cloud.color);
      pixelRect(x + 25 * scale, y, 24 * scale, 21 * scale, cloud.color);
      pixelRect(x + 46 * scale, y + 5, 18 * scale, 16 * scale, cloud.color);
      pixelRect(x + 59 * scale, y + 10, 13 * scale, 11 * scale, cloud.color);
      pixelRect(x + 5 * scale, y + 20, 48 * scale, 4 * scale, "#92b4ac");
      pixelRect(x + 22 * scale, y + 14, 24 * scale, 6 * scale, "#d0dfd8");
      pixelRect(x + 29 * scale, y + 12, 11 * scale, 3 * scale, "#e1eadf");
    });

    for (let index = 0; index < 8; index += 1) {
      const leafSpan = W + 180;
      const x = Math.round(wrapAmbient(
        50 + index * 137 + seconds * (7 + index % 3) - cameraX * 0.16,
        leafSpan
      ) - 90);
      const y = 185 + (index * 23) % 145 +
        Math.round(Math.sin(seconds * 1.1 + index * 1.7) * 7);
      const leafColor = index % 3 === 0 ? "#7ba85a" : index % 3 === 1 ? "#a89e56" : "#5f8e58";
      pixelRect(x, y, 5, 3, leafColor);
      pixelRect(x + 3, y + 3, 3, 3, "#3f7548");
    }

    for (let index = 0; index < 6; index += 1) {
      const glowSpan = W + 100;
      const x = Math.round(wrapAmbient(
        118 + index * 159 - cameraX * 0.08 + seconds * (2 + index % 2),
        glowSpan
      ) - 50);
      const y = 150 + (index * 31) % 170 +
        Math.round(Math.sin(seconds * 0.7 + index * 2.1) * 5);
      const pulse = Math.round((Math.sin(seconds * 1.3 + index) + 1) * 1.5);
      if (pulse > 0) {
        pixelRect(x, y, 3, 3, pulse === 2 ? "#ffe7a0" : "#d9bb6d");
      }
    }

  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const screenX = platform.x - cameraX;
      if (screenX + platform.w < -12 || screenX > W + 12) continue;

      if (platform.ground) {
        pixelRect(screenX, platform.y, platform.w, H - platform.y, "#75492f");
        pixelRect(screenX, platform.y, platform.w, 13, "#2c7449");
        pixelRect(screenX, platform.y + 13, platform.w, 7, "#b88143");

        const cavityStart = platform.x;
        const cavityEnd = platform.x + platform.w;
        platforms.forEach(floatingPlatform => {
          if (floatingPlatform.ground) return;
          const overlapStart = Math.max(cavityStart, floatingPlatform.x);
          const overlapEnd = Math.min(cavityEnd, floatingPlatform.x + floatingPlatform.w);
          if (overlapEnd <= overlapStart) return;

          const cavityScreenX = overlapStart - cameraX;
          const cavityWidth = overlapEnd - overlapStart;
          const cavityY = platform.y;
          const cavityDepth = floatingPlatform.h + 7;
          const taper = Math.max(4, Math.floor(cavityWidth * 0.08));

          pixelRect(cavityScreenX, cavityY - 3, cavityWidth, 3, "#365f3c");
          pixelRect(cavityScreenX + 3, cavityY, cavityWidth - 6, 5, "#4a342b");
          pixelRect(cavityScreenX + taper, cavityY + 5, cavityWidth - taper * 2, 5, "#352923");
          pixelRect(cavityScreenX + taper * 2, cavityY + 10, cavityWidth - taper * 4, 5, "#2f2823");
          pixelRect(cavityScreenX + taper * 3, cavityY + 15, cavityWidth - taper * 6, 5, "#25211e");

          const remainingDepth = Math.max(5, cavityDepth - 20);
          pixelRect(
            cavityScreenX + taper * 3,
            cavityY + 20,
            Math.max(5, cavityWidth - taper * 6),
            remainingDepth,
            "#25211e"
          );

          pixelRect(cavityScreenX + 2, cavityY + 2, 5, 9, "#603f31");
          pixelRect(cavityScreenX + cavityWidth - 7, cavityY + 2, 5, 9, "#603f31");
          pixelRect(cavityScreenX + taper, cavityY + 7, 4, 7, "#704b37");
          pixelRect(cavityScreenX + cavityWidth - taper - 4, cavityY + 7, 4, 7, "#704b37");
          pixelRect(cavityScreenX + 7, cavityY + 2, 8, 3, "#b17b4d");
          pixelRect(cavityScreenX + cavityWidth - 15, cavityY + 2, 8, 3, "#b17b4d");

          const floorY = cavityY + cavityDepth;
          pixelRect(cavityScreenX + taper * 2, floorY - 4, Math.max(6, cavityWidth - taper * 4), 4, "#49362e");
          pixelRect(cavityScreenX + taper * 3, floorY - 2, Math.max(4, cavityWidth - taper * 6), 3, "#5e4434");
        });

        for (let x = 0; x < platform.w; x += 32) {
          for (let y = platform.y + 22; y < H; y += 24) {
            const shade = ((Math.floor((platform.x + x) / 32) + Math.floor(y / 24)) % 2) === 0
              ? "#825436"
              : "#6b432e";
            pixelRect(screenX + x, y, Math.min(31, platform.w - x), 23, shade);
            pixelRect(screenX + x + 5, y + 6, 3, 3, "#a06b41");
            pixelRect(screenX + x + 22, y + 15, 4, 3, "#553c30");
          }
          pixelRect(screenX + x, platform.y + 13, Math.min(30, platform.w - x), 2, "#c49251");
        }
      } else {
        pixelRect(screenX + 5, platform.y + platform.h, platform.w - 10, 7, "rgba(38,34,32,.35)");

        pixelRect(screenX + 4, platform.y + 3, platform.w - 8, 6, "#443a30");
        pixelRect(screenX, platform.y, platform.w, 6, "#3f5e37");
        pixelRect(screenX + 2, platform.y - 3, platform.w - 4, 5, "#65a83f");
        pixelRect(screenX + 8, platform.y - 5, Math.max(0, platform.w - 16), 3, "#91c64b");
        pixelRect(screenX + 14, platform.y - 7, Math.max(0, platform.w - 28), 2, "#b5d95e");

        pixelRect(screenX + 3, platform.y + 6, platform.w - 6, 5, "#9a6942");
        pixelRect(screenX + 7, platform.y + 11, platform.w - 14, 5, "#815236");
        pixelRect(screenX + 11, platform.y + 16, platform.w - 22, Math.max(0, platform.h - 10), "#6b4735");

        const taper = Math.max(4, Math.floor(platform.w * 0.08));
        pixelRect(screenX + taper, platform.y + platform.h - 4, platform.w - taper * 2, 6, "#5a3d31");
        pixelRect(screenX + taper * 2, platform.y + platform.h + 2, platform.w - taper * 4, 5, "#49362e");
        pixelRect(screenX + taper * 3, platform.y + platform.h + 7, platform.w - taper * 6, 4, "#3f3029");

        for (let x = 12; x < platform.w - 8; x += 24) {
          const chip = ((Math.floor(platform.x + x) + Math.floor(platform.y)) % 3);
          pixelRect(screenX + x, platform.y + 12 + (chip * 2), 5, 3, chip === 0 ? "#a87548" : "#604232");
          if (x + 13 < platform.w) {
            pixelRect(screenX + x + 13, platform.y + 16 + ((chip + 1) % 3) * 3, 3, 2, "#b17b4d");
          }
        }
      }
    }
  }

  function drawCheckpoints() {
    for (const x of checkpoints) {
      const screenX = x - cameraX;
      if (screenX < -24 || screenX > W + 24) continue;
      const active = Math.abs(respawnPoint.x - x) < 70;
      pixelRect(screenX, GROUND - 43, 4, 43, "#4a3529");
      pixelRect(screenX + 4, GROUND - 42, 23, 12, active ? "#f3c45f" : "#df7651");
      pixelRect(screenX + 4, GROUND - 30, 16, 5, "#2c7449");
    }
  }

  function drawKunai(x, y, angle, scale, showTrail, trailPhase) {
    const alongX = Math.cos(angle);
    const alongY = Math.sin(angle);
    const acrossX = -alongY;
    const acrossY = alongX;
    const block = (along, across, width, height, color) => {
      const centerX = x + (alongX * along + acrossX * across) * scale;
      const centerY = y + (alongY * along + acrossY * across) * scale;
      const blockWidth = Math.max(1, Math.round(width * scale));
      const blockHeight = Math.max(1, Math.round(height * scale));
      pixelRect(
        Math.round(centerX - blockWidth / 2),
        Math.round(centerY - blockHeight / 2),
        blockWidth,
        blockHeight,
        color
      );
    };

    if (showTrail && trailPhase % 2 === 0) {
      block(-18, -3, 6, 2, "#c8d6c6");
      block(-23, 3, 4, 2, "#d4bd7b");
    }

    block(-12, 0, 5, 5, "#20232b");
    block(-12, 0, 2, 2, "#bdc8cc");
    block(-9, 0, 4, 4, "#292b34");
    block(-7, 0, 2, 4, "#a94243");
    block(-5, 0, 4, 4, "#292b34");
    block(-2, 0, 3, 8, "#20232b");
    block(-2, -3, 2, 2, "#9fa9ae");
    block(-2, 3, 2, 2, "#9fa9ae");

    const blade = [
      { along: 1, width: 7 },
      { along: 3, width: 6 },
      { along: 5, width: 5 },
      { along: 7, width: 4 },
      { along: 9, width: 3 },
      { along: 11, width: 2 }
    ];
    blade.forEach(section => {
      block(section.along, 0, section.width + 2, section.width + 2, "#252a32");
      block(section.along, 0, section.width, section.width, "#8998a2");
      block(section.along, -1, Math.max(1, section.width - 2), 2, "#e1e7e5");
    });
    block(13, 0, 2, 2, "#f5f2df");
  }

  function drawCat(time) {
    const x = player.x - cameraX;
    const foot = player.feetY;
    const throwing = player.throwTimer > 0;
    const running = player.grounded && Math.abs(player.vx) > 25 && !throwing;
    const jumping = !player.grounded;
    const runPhase = time * 0.025;
    const stride = running ? Math.round(Math.sin(runPhase) * 5) : 0;
    const tailWave = Math.round(Math.sin(time * 0.012) * 5 +
      (running ? Math.sin(runPhase) * 3 : 0) +
      (jumping ? Math.sin(time * 0.02) * 3 : 0));
    const bob = running ? Math.round(Math.abs(Math.sin(runPhase)) * 2) : 0;
    const rearArmLift = running ? Math.round(Math.sin(runPhase + Math.PI) * 4) : 0;
    const frontArmLift = running ? Math.round(Math.sin(runPhase) * 4) : 0;
    const rearLegOffset = running ? -stride : jumping ? -5 : throwing ? -8 : -2;
    const frontLegOffset = running ? stride : jumping ? 7 : throwing ? 10 : 3;
    const rearLegY = jumping ? -29 : throwing ? -17 : -21;
    const frontLegY = jumping ? -22 : throwing ? -23 : -21;
    const lean = throwing ? 4 : running ? 2 : jumping ? 1 : 0;

    ctx.fillStyle = "rgba(21,42,37,.34)";
    ctx.fillRect(Math.round(x - 13), Math.round(foot + 4), 26, 5);
    ctx.save();
    ctx.translate(Math.round(x + lean), Math.round(foot - bob - (jumping ? 2 : 0)));
    ctx.scale(player.facing * CAT_SCALE, CAT_SCALE);

    pixelRect(-20, -39 + tailWave, 15, 11, "#171820");
    pixelRect(-30, -47 + tailWave, 15, 11, "#171820");
    pixelRect(-40, -54 + tailWave, 14, 11, "#171820");
    pixelRect(-48, -61 + tailWave, 12, 10, "#171820");
    pixelRect(-18, -37 + tailWave, 10, 7, "#d87935");
    pixelRect(-28, -45 + tailWave, 10, 7, "#f29b48");
    pixelRect(-38, -52 + tailWave, 9, 7, "#ce6b31");
    pixelRect(-46, -59 + tailWave, 7, 6, "#f29b48");
    pixelRect(-31, -45 + tailWave, 4, 7, "#823d2b");
    pixelRect(-42, -53 + tailWave, 4, 7, "#823d2b");

    pixelRect(-23, -91 + tailWave, 16, 5, "#171820");
    pixelRect(-30, -88 + tailWave, 12, 4, "#292b34");
    pixelRect(-32, -86 + tailWave, 5, 3, "#ad3d42");

    pixelRect(-14 + rearLegOffset, rearLegY, 14, 17, "#171820");
    pixelRect(-12 + rearLegOffset, rearLegY + 2, 10, 12, "#292b34");
    pixelRect(-15 + rearLegOffset, -9, 14, 5, "#a8323c");
    pixelRect(-17 + rearLegOffset, -5, 18, 5, "#171820");
    pixelRect(-15 + rearLegOffset, -4, 14, 3, "#d8dce2");
    pixelRect(-4 + frontLegOffset, frontLegY, 14, 17, "#171820");
    pixelRect(-2 + frontLegOffset, frontLegY + 2, 10, 12, "#292b34");
    pixelRect(-5 + frontLegOffset, -9, 14, 5, "#a8323c");
    pixelRect(-7 + frontLegOffset, -5, 18, 5, "#171820");
    pixelRect(-5 + frontLegOffset, -4, 14, 3, "#e7e9e7");
    pixelRect(-13 + rearLegOffset, -14, 12, 3, "#c6504b");
    pixelRect(-4 + frontLegOffset, -14, 12, 3, "#c6504b");

    pixelRect(-20, -60, 40, 39, "#11141a");
    pixelRect(-17, -58, 34, 33, "#292b34");
    pixelRect(-13, -55, 26, 25, "#20232b");
    pixelRect(-13, -55, 4, 20, "#383a42");
    pixelRect(9, -53, 4, 19, "#171820");
    pixelRect(-9, -52, 18, 2, "#444650");
    pixelRect(3, -48, 5, 3, "#e4e6df");
    pixelRect(5, -50, 2, 7, "#e4e6df");

    const sashShift = throwing ? -2 : running ? Math.round(Math.sin(runPhase) * 2) : 0;
    pixelRect(-20, -35, 40, 9, "#171820");
    pixelRect(-18, -34, 36, 6, "#a8323c");
    pixelRect(-16, -33, 31, 2, "#e35a50");
    pixelRect(-25 + sashShift, -32, 12, 5, "#a8323c");
    pixelRect(-29 + sashShift, -30, 8, 4, "#c94a45");
    pixelRect(5, -35, 8, 8, "#7f2934");
    pixelRect(7, -34, 4, 6, "#e1b550");

    const armY = jumping ? -51 : -47;
    pixelRect(-21, armY + rearArmLift, 12, 9, "#171820");
    pixelRect(-27, armY + rearArmLift + 5, 10, 8, "#292b34");
    pixelRect(-29, armY + rearArmLift + 11, 8, 4, "#a8323c");
    pixelRect(13, armY + frontArmLift, 13, 8, "#171820");
    pixelRect(21, armY + frontArmLift + 2, 10, 7, "#292b34");
    pixelRect(27, armY + frontArmLift + 5, 8, 4, "#a8323c");
    pixelRect(32, armY + frontArmLift + 4, 8, 7, "#d77b3b");

    if (throwing) {
      pixelRect(12, -54, 17, 8, "#171820");
      pixelRect(25, -57, 14, 7, "#292b34");
      pixelRect(34, -56, 9, 5, "#a8323c");
      pixelRect(40, -56, 7, 6, "#d77b3b");
    } else {
      drawKunai(38, armY + frontArmLift + 7, 0, 0.7, false, 0);
    }

    pixelRect(-22, -91, 44, 37, "#171820");
    pixelRect(-18, -101, 15, 18, "#171820");
    pixelRect(-15, -106, 9, 9, "#171820");
    pixelRect(-14, -98, 8, 11, "#d87935");
    pixelRect(-11, -103, 4, 7, "#f29b48");
    pixelRect(3, -101, 15, 18, "#171820");
    pixelRect(6, -106, 9, 9, "#171820");
    pixelRect(7, -98, 8, 11, "#d87935");
    pixelRect(9, -103, 4, 7, "#f29b48");
    pixelRect(-16, -87, 32, 29, "#c96b32");
    pixelRect(-12, -83, 24, 22, "#f29b48");
    pixelRect(-9, -79, 6, 3, "#823d2b");
    pixelRect(3, -79, 6, 3, "#823d2b");
    pixelRect(-10, -75, 6, 6, "#fff0c8");
    pixelRect(4, -75, 6, 6, "#fff0c8");
    pixelRect(-8, -74, 3, 4, "#20232b");
    pixelRect(5, -74, 3, 4, "#20232b");
    pixelRect(-20, -89, 40, 7, "#252831");
    pixelRect(-16, -84, 32, 2, "#a8323c");
    pixelRect(-18, -72, 36, 10, "#20232b");
    pixelRect(-5, -69, 10, 5, "#c96b32");
    pixelRect(-2, -71, 4, 3, "#f3d9b2");
    pixelRect(-17, -68, 7, 1, "#e8d9bd");
    pixelRect(-19, -64, 9, 1, "#e8d9bd");
    pixelRect(10, -68, 7, 1, "#e8d9bd");
    pixelRect(10, -64, 9, 1, "#e8d9bd");
    pixelRect(-24, -88 + tailWave, 13, 3, "#252831");
    pixelRect(-31, -86 + tailWave, 10, 3, "#a8323c");

    ctx.restore();
  }

  function drawTarget(target, time) {
    if (target.broken) return;
    const x = Math.round(target.x - cameraX + (target.wobble > 0 ? Math.sin(time * 0.08) * target.wobble * 5 : 0));
    const y = target.y;
    pixelRect(x - 6, y + 21, 12, 11, "#604330");
    pixelRect(x - 30, y - 27, 60, 55, "#352c2c");
    pixelRect(x - 25, y - 23, 50, 47, "#c18a4d");
    pixelRect(x - 19, y - 18, 38, 37, "#d9ab66");
    pixelRect(x - 14, y - 13, 28, 27, "#a94c43");
    pixelRect(x - 8, y - 8, 16, 17, "#f0d071");
    pixelRect(x - 3, y - 3, 6, 7, "#a94c43");
    pixelRect(x - 33, y - 28, 66, 7, "#433232");
    pixelRect(x - 28, y - 24, 56, 4, "#e5bd77");
    pixelRect(x - 13, y + 27, 26, 6, "#3a302a");
  }

  function drawAim() {
    if (!aim || !pointerAiming) return;
    const x = aim.x - cameraX;
    if (x < 0 || x > W || aim.y < 0 || aim.y > H) return;
    ctx.strokeStyle = "rgba(255,244,183,.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 9, aim.y);
    ctx.lineTo(x + 9, aim.y);
    ctx.moveTo(x, aim.y - 9);
    ctx.lineTo(x, aim.y + 9);
    ctx.stroke();
  }

  function makeBurst(x, y, count) {
    const colors = ["#f3bb5a", "#f06b4d", "#73c47c", "#e7e5c4", "#9d7042"];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 360;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.55,
        color: colors[i % colors.length],
        size: 3 + Math.floor(Math.random() * 5)
      });
    }
  }

  function announceDiscovery(target) {
    window.clearTimeout(popupDismissDelay);
    window.clearTimeout(popupExitTimer);
    popup.classList.remove("is-exiting");
    popupTitle.textContent = target.title;
    popupCopy.textContent = target.text;
    discoveryPlatform = player.currentPlatform;
    popup.setAttribute("aria-hidden", "false");
    popup.classList.remove("is-visible");
    requestAnimationFrame(() => popup.classList.add("is-visible"));

    discoveryTitle.textContent = target.title;
    discoveryCopy.textContent = target.text;
    discoveryPanel.classList.add("is-revealed");
    discoveryPanel.classList.remove("discovery-pulse");
    void discoveryPanel.offsetWidth;
    discoveryPanel.classList.add("discovery-pulse");
    window.setTimeout(() => discoveryPanel.classList.remove("discovery-pulse"), 700);
  }

  function dismissDiscoveryPopup() {
    if (!popup.classList.contains("is-visible") && popup.getAttribute("aria-hidden") === "true") return;
    window.clearTimeout(popupDismissDelay);
    window.clearTimeout(popupExitTimer);
    discoveryPlatform = null;
    popupDismissDelay = window.setTimeout(() => {
      popup.classList.remove("is-visible");
      popup.classList.add("is-exiting");
      popupExitTimer = window.setTimeout(() => {
        popup.classList.remove("is-exiting");
        popup.setAttribute("aria-hidden", "true");
      }, 320);
    }, 1000);
  }

  function revealFact(target) {
    unlocked.add(target.id);
    target.broken = true;
    playTargetSound();
    saveProgress();
    updateProgress();
    feedback.textContent = `Target broken! New discovery: ${target.title}`;
    announceDiscovery(target);
    makeBurst(target.x, target.y, 30);
  }

  function fireKunai(point) {
    if (cooldown > 0 || !point) return;
    const facing = point.x >= player.x ? 1 : -1;
    const start = { x: player.x + facing * 27, y: player.feetY - 32 };
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    player.facing = facing;
    player.throwTimer = 0.24;
    playThrowSound();
    projectiles.push({
      x: start.x,
      y: start.y,
      vx: dx / distance * KUNAI_SPEED,
      vy: dy / distance * KUNAI_SPEED,
      rotation: Math.atan2(dy, dx),
      travelled: 0,
      life: KUNAI_LIFETIME
    });
    cooldown = 0.16;
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * W / rect.width + cameraX,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  function landOn(platform) {
    player.feetY = platform.y;
    player.vy = 0;
    player.grounded = true;
    player.jumps = 0;
    player.currentPlatform = platform;
    fallSoundTriggered = false;
    const checkpointX = platform.ground
      ? clamp(player.x, platform.x + 34, platform.x + platform.w - 34)
      : clamp(player.x, platform.x + 24, platform.x + platform.w - 24);
    respawnPoint = { x: checkpointX, feetY: platform.y };
  }

  function jump() {
    if (player.jumps >= 2) return;
    dismissDiscoveryPopup();
    playJumpSound(player.jumps === 1);
    player.vy = player.jumps === 0 ? -610 : -550;
    player.grounded = false;
    player.jumps += 1;
  }

  function platformBottom(platform) {
    return platform.y + platform.h;
  }

  function platformSideBottom(platform) {
    return platform.ground ? H + 100 + PLAYER_HEIGHT : platformBottom(platform);
  }

  function overlapsPlayerHorizontally(platform) {
    return player.x + PLAYER_HALF_WIDTH > platform.x &&
      player.x - PLAYER_HALF_WIDTH < platform.x + platform.w;
  }

  function resolveHorizontalMovement(deltaX, previousX) {
    const candidateX = clamp(previousX + deltaX, 28, WORLD_W - 28);
    let resolvedX = candidateX;

    if (deltaX > 0) {
      for (const platform of platforms) {
        const overlapsVertically = player.feetY > platform.y &&
          player.feetY - PLAYER_HEIGHT < platformSideBottom(platform);
        const crossedLeftWall = previousX + PLAYER_HALF_WIDTH <= platform.x &&
          candidateX + PLAYER_HALF_WIDTH > platform.x;
        if (overlapsVertically && crossedLeftWall) {
          resolvedX = Math.min(resolvedX, platform.x - PLAYER_HALF_WIDTH);
        }
      }
    } else if (deltaX < 0) {
      for (const platform of platforms) {
        const overlapsVertically = player.feetY > platform.y &&
          player.feetY - PLAYER_HEIGHT < platformSideBottom(platform);
        const rightWall = platform.x + platform.w;
        const crossedRightWall = previousX - PLAYER_HALF_WIDTH >= rightWall &&
          candidateX - PLAYER_HALF_WIDTH < rightWall;
        if (overlapsVertically && crossedRightWall) {
          resolvedX = Math.max(resolvedX, rightWall + PLAYER_HALF_WIDTH);
        }
      }
    }

    player.x = resolvedX;
    if (resolvedX !== candidateX) player.vx = 0;
  }

  function resolveVerticalMovement(previousFeet, verticalDelta) {
    const nextFeet = previousFeet + verticalDelta;
    player.grounded = false;

    if (verticalDelta >= 0) {
      let landing = null;
      for (const platform of platforms) {
        const crossedSurface = previousFeet <= platform.y + 1 && nextFeet >= platform.y;
        if (overlapsPlayerHorizontally(platform) && crossedSurface &&
            (!landing || platform.y < landing.y)) {
          landing = platform;
        }
      }
      if (landing) {
        landOn(landing);
      } else {
        player.feetY = nextFeet;
      }
      return;
    }

    const previousTop = previousFeet - PLAYER_HEIGHT;
    const nextTop = nextFeet - PLAYER_HEIGHT;
    let ceiling = null;
    for (const platform of platforms) {
      const bottom = platformBottom(platform);
      const crossedUnderside = previousTop >= bottom && nextTop <= bottom;
      if (overlapsPlayerHorizontally(platform) && crossedUnderside &&
          (!ceiling || bottom > platformBottom(ceiling))) {
        ceiling = platform;
      }
    }
    if (ceiling) {
      player.feetY = platformBottom(ceiling) + PLAYER_HEIGHT;
      player.vy = 0;
    } else {
      player.feetY = nextFeet;
    }
  }

  function update(dt) {
    cooldown = Math.max(0, cooldown - dt);
    player.throwTimer = Math.max(0, player.throwTimer - dt);
    const left = keys.a || keys.ArrowLeft;
    const right = keys.d || keys.ArrowRight;
    const direction = (right ? 1 : 0) - (left ? 1 : 0);
    if (direction) {
      player.vx += direction * 2200 * dt;
      player.facing = direction;
    } else {
      player.vx *= Math.pow(0.00025, dt);
    }
    player.vx = clamp(player.vx, -390, 390);
    const previousX = player.x;
    const previousFeet = player.feetY;
    resolveHorizontalMovement(player.vx * dt, previousX);
    if (keys.s || keys.ArrowDown) {
      if (!player.grounded) player.vy += 1200 * dt;
    }
    const verticalDelta = player.vy * dt;
    player.vy += 1450 * dt;
    resolveVerticalMovement(previousFeet, verticalDelta);
    if (!player.grounded && discoveryPlatform) {
      dismissDiscoveryPopup();
    }

    if (player.feetY > H + 100) {
      if (!fallSoundTriggered) {
        playFallSound();
        fallSoundTriggered = true;
      }
      makeBurst(player.x, player.feetY, 12);
      player.x = respawnPoint.x;
      player.feetY = respawnPoint.feetY;
      player.vx = 0;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
      player.throwTimer = 0;
      player.currentPlatform = platforms.find(platform =>
        platform.ground &&
        player.x >= platform.x &&
        player.x <= platform.x + platform.w
      ) || null;
      fallSoundTriggered = false;
      projectiles = [];
      feedback.textContent = "Missed a ledge — safely respawned at your last platform.";
    }

    const cameraTarget = clamp(player.x - W * 0.36, 0, WORLD_W - W);
    cameraX += (cameraTarget - cameraX) * Math.min(1, dt * 10);
    cameraX = clamp(cameraX, 0, WORLD_W - W);
    if (player.x < cameraX + 20) player.x = cameraX + 20;
    if (player.x > cameraX + W - 20) player.x = cameraX + W - 20;

    projectiles = projectiles.filter(projectile => projectile.life > 0);
    projectiles.forEach(projectile => {
      const oldX = projectile.x;
      const oldY = projectile.y;
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      projectile.life -= dt;
      projectile.travelled += Math.hypot(projectile.vx, projectile.vy) * dt;
      if (projectile.travelled > MAX_THROW_RANGE) {
        projectile.life = 0;
        return;
      }

      const target = targets.find(item =>
        !item.broken &&
        Math.abs(projectile.x - item.x) <= TARGET_HIT_RADIUS &&
        Math.abs(projectile.y - item.y) <= TARGET_HIT_RADIUS
      );
      if (target) {
        projectile.life = 0;
        if (!canReachTarget(target)) {
          target.wobble = 1;
          feedback.textContent = "Target reached! Parkour onto its nearby platform first.";
          makeBurst(target.x, target.y, 8);
          return;
        }
        revealFact(target);
        return;
      }

      const blocked = platforms.some(platform =>
        projectile.x >= platform.x &&
        projectile.x <= platform.x + platform.w &&
        projectile.y >= platform.y &&
        projectile.y <= platform.y + platform.h
      );
      if (blocked || oldX < 0 || projectile.x > WORLD_W) projectile.life = 0;
      if (oldY < -20 || projectile.y > H + 40) projectile.life = 0;
    });

    particles = particles.filter(particle => particle.life > 0);
    particles.forEach(particle => {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 380 * dt;
      particle.life -= dt;
    });
    targets.forEach(target => { target.wobble = Math.max(0, target.wobble - dt * 3); });
    if (previousX !== player.x && player.grounded && !direction) player.vx = 0;
  }

  let lastHudStage = "";
  let lastHudDistance = "";

  function updateHud() {
    const found = targets.filter(target => target.broken).length;
    const stageText = `PERCH ${Math.min(5, found + 1)} / 5`;
    const progressRatio = clamp(
      (player.x - COURSE_START_X) / (COURSE_END_X - COURSE_START_X),
      0,
      1
    );
    const distanceText = `${Math.round(progressRatio * COURSE_LENGTH_METERS)}m`;
    if (stageText !== lastHudStage) {
      stageLabel.textContent = stageText;
      lastHudStage = stageText;
    }
    if (distanceText !== lastHudDistance) {
      distanceLabel.textContent = distanceText;
      lastHudDistance = distanceText;
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawBackground(time);
    drawAmbientDetails(time);
    drawBirds(time);
    drawPlatforms();
    drawCheckpoints();
    targets.forEach(target => drawTarget(target, time));
    projectiles.forEach(projectile =>
      drawKunai(
        projectile.x - cameraX,
        projectile.y,
        projectile.rotation,
        CAT_SCALE,
        true,
        Math.floor(projectile.travelled / 12)
      )
    );
    particles.forEach(particle => {
      const x = particle.x - cameraX;
      if (x >= -10 && x <= W + 10) pixelRect(x, particle.y, particle.size, particle.size, particle.color);
    });
    drawCat(time);
    drawAim();
    screen.clearRect(0, 0, W, H);
    screen.drawImage(pixelCanvas, 0, 0, W, H);
  }

  function loop(time) {
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.035) : 0;
    previousTime = time;
    updateBirds(dt);
    update(dt);
    updateHud();
    draw(time);
    requestAnimationFrame(loop);
  }

  canvas.addEventListener("pointermove", event => {
    aim = pointerPosition(event);
    pointerAiming = true;
  });
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== undefined && event.button !== 0) return;
    aim = pointerPosition(event);
    pointerAiming = true;
    canvas.focus({ preventScroll: true });
    fireKunai(aim);
  });
  throwButton.addEventListener("click", () => fireKunai(nextTargetAim()));
  resetButton.addEventListener("click", () => {
    unlocked.clear();
    targets.forEach(target => { target.broken = false; });
    projectiles = [];
    particles = [];
    player.x = 82;
    player.feetY = GROUND;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.jumps = 0;
    player.throwTimer = 0;
    player.currentPlatform = platforms.find(platform =>
      platform.ground &&
      player.x >= platform.x &&
      player.x <= platform.x + platform.w
    ) || null;
    fallSoundTriggered = false;
    respawnPoint = { x: player.x, feetY: player.feetY };
    cameraX = 0;
    discoveryTitle.textContent = "Meet the maker";
    discoveryCopy.textContent = "Reach a high perch and break a target to reveal a new fact. All background and study details are also listed below.";
    discoveryPanel.classList.remove("is-revealed", "discovery-pulse");
    window.clearTimeout(popupDismissDelay);
    window.clearTimeout(popupExitTimer);
    popup.classList.remove("is-visible", "is-exiting");
    popup.setAttribute("aria-hidden", "true");
    discoveryPlatform = null;
    feedback.textContent = "Move with A/D or arrows, jump with W/Up/Space, then click or tap a target.";
    saveProgress();
    updateProgress();
  });

  window.addEventListener("keydown", event => {
    if (event.target instanceof HTMLElement && event.target.closest("button, a, input, textarea, select")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const controls = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "w", "s", " "];
    if (controls.includes(key)) event.preventDefault();
    if (event.repeat) return;
    if (key === "w" || key === "ArrowUp" || key === " ") jump();
    keys[key] = true;
  });
  window.addEventListener("keyup", event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys[key] = false;
  });
  window.addEventListener("blur", () => { keys = Object.create(null); });

  updateProgress();
  const lastUnlockedId = [...unlocked].pop();
  const lastUnlockedFact = facts.find(fact => fact.id === lastUnlockedId);
  if (lastUnlockedFact) {
    discoveryTitle.textContent = lastUnlockedFact.title;
    discoveryCopy.textContent = lastUnlockedFact.text;
    discoveryPanel.classList.add("is-revealed");
    feedback.textContent = unlocked.size === facts.length
      ? "All facts discovered! Replay to play again."
      : `${unlocked.size} fact${unlocked.size === 1 ? "" : "s"} restored from your last visit.`;
  }
  requestAnimationFrame(loop);
})();
