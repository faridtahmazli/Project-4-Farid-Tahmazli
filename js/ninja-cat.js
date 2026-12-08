(() => {
  const canvas = document.getElementById("ninja-game");
  if (!canvas) return;

  const screen = canvas.getContext("2d");
  if (!screen) return;

  const W = canvas.width;
  const H = canvas.height;
  const WORLD_W = 3600;
  const GROUND = 360;
  const MAX_THROW_RANGE = 520;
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
      title: "Education at ADA University",
      text: "I study at ADA University, taking Principles of Information Systems 1 (SITE 1101) and exploring how information systems connect people, software, and technology."
    },
    {
      id: "studies",
      title: "Studies & skills",
      text: "My coursework covers computing fundamentals, mathematics and logic, binary systems, breadboard electronics, C and Python programming, and web development."
    },
    {
      id: "robotics",
      title: "Robotics & sensors",
      text: "Line-following robot work includes color-sensor calibration, threshold calculation, proportional (KP) control, maximum turn limits, and an emergency stop."
    },
    {
      id: "strengths",
      title: "How I work",
      text: "I enjoy breaking a challenge into clear steps, testing solutions carefully, learning from evidence, and communicating technical ideas with a team."
    },
    {
      id: "activities",
      title: "Activities & interests",
      text: "Alongside coursework, I take part in practical engineering projects and technology outreach, including Hour of Code and Hour of AI at Ağdam District Secondary School No. 102."
    }
  ];

  const platforms = [
    { x: 0, y: GROUND, w: 390, h: H - GROUND, ground: true },
    { x: 540, y: GROUND, w: 450, h: H - GROUND, ground: true },
    { x: 1140, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 1740, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 2340, y: GROUND, w: 440, h: H - GROUND, ground: true },
    { x: 2940, y: GROUND, w: WORLD_W - 2940, h: H - GROUND, ground: true },
    { x: 270, y: 305, w: 135, h: 18 },
    { x: 395, y: 265, w: 130, h: 18 },
    { x: 650, y: 300, w: 140, h: 18 },
    { x: 830, y: 250, w: 140, h: 18 },
    { x: 1260, y: 300, w: 140, h: 18 },
    { x: 1430, y: 250, w: 140, h: 18 },
    { x: 1900, y: 300, w: 140, h: 18 },
    { x: 2070, y: 250, w: 140, h: 18 },
    { x: 2500, y: 300, w: 140, h: 18 },
    { x: 2670, y: 250, w: 140, h: 18 },
    { x: 3180, y: 300, w: 150, h: 18 }
  ];

  const targets = facts.map((fact, index) => {
    const positions = [
      { x: 490, y: 215 },
      { x: 955, y: 200 },
      { x: 1555, y: 200 },
      { x: 2195, y: 200 },
      { x: 2795, y: 200 }
    ];
    return {
      ...fact,
      ...positions[index],
      requiredFeetY: 280,
      broken: false,
      wobble: 0
    };
  });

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
  const throwButton = document.getElementById("throw-star");
  const validIds = new Set(facts.map(fact => fact.id));
  let unlocked = new Set();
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
    jumps: 0
  };
  let respawnPoint = { x: player.x, feetY: player.feetY };
  let cameraX = 0;
  let keys = Object.create(null);
  let projectiles = [];
  let particles = [];
  let aim = null;
  let pointerAiming = false;
  let cooldown = 0;
  let popupTimeout = 0;
  let previousTime = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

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

  function drawPlatforms() {
    for (const platform of platforms) {
      const screenX = platform.x - cameraX;
      if (screenX + platform.w < -12 || screenX > W + 12) continue;

      if (platform.ground) {
        pixelRect(screenX, platform.y, platform.w, H - platform.y, "#75492f");
        pixelRect(screenX, platform.y, platform.w, 13, "#2c7449");
        pixelRect(screenX, platform.y + 13, platform.w, 7, "#b88143");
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
        pixelRect(screenX + 5, platform.y + platform.h, platform.w, 7, "rgba(38,34,32,.35)");
        pixelRect(screenX, platform.y, platform.w, platform.h, "#68452f");
        pixelRect(screenX, platform.y, platform.w, 5, "#443a30");
        pixelRect(screenX + 3, platform.y + 2, platform.w - 6, 3, "#e0aa5b");
        pixelRect(screenX + 7, platform.y + 8, Math.max(0, platform.w - 14), 3, "#976540");
        for (let x = 20; x < platform.w; x += 36) {
          pixelRect(screenX + x, platform.y + 7, 3, 3, "#3d332d");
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

  function drawShuriken(x, y, rotation, size) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(rotation);
    ctx.fillStyle = "#20202b";
    ctx.beginPath();
    ctx.moveTo(0, -size - 3);
    ctx.lineTo(4, -4);
    ctx.lineTo(size + 3, 0);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, size + 3);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-size - 3, 0);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e5e9d2";
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(3, -3);
    ctx.lineTo(size, 0);
    ctx.lineTo(3, 3);
    ctx.lineTo(0, size);
    ctx.lineTo(-3, 3);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-3, -3);
    ctx.closePath();
    ctx.fill();
    pixelRect(-2, -2, 4, 4, "#ef9f4d");
    ctx.restore();
  }

  function drawCat(time) {
    const x = player.x - cameraX;
    const foot = player.feetY;
    const running = player.grounded && Math.abs(player.vx) > 25;
    const stride = running ? Math.sin(time * 0.025) * 4 : 0;
    const tailWave = Math.sin(time * 0.012) * 6 + (running ? Math.sin(time * 0.025) * 3 : 0);
    const bob = running ? Math.abs(Math.sin(time * 0.025)) * 2 : 0;

    ctx.fillStyle = "rgba(21,42,37,.34)";
    ctx.fillRect(x - 20, foot + 4, 40, 5);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(foot - bob));
    ctx.scale(player.facing, 1);

    pixelRect(-15, -27 + tailWave, 12, 9, "#211f2a");
    pixelRect(-23, -35 + tailWave, 12, 10, "#df7838");
    pixelRect(-33, -41 + tailWave * 1.15, 13, 9, "#f29b48");
    pixelRect(-43, -47 + tailWave * 1.25, 12, 9, "#df7838");
    pixelRect(-49, -53 + tailWave * 1.3, 9, 9, "#27212d");
    pixelRect(-46, -50 + tailWave * 1.3, 5, 5, "#f29b48");

    pixelRect(-12 + stride, -18, 9, 15, "#211f2a");
    pixelRect(4 - stride, -18, 9, 15, "#211f2a");
    pixelRect(-15 + stride, -5, 15, 5, "#15171e");
    pixelRect(1 - stride, -5, 15, 5, "#15171e");
    pixelRect(-17, -45, 34, 31, "#171820");
    pixelRect(-13, -43, 26, 4, "#34313d");
    pixelRect(-18, -30, 10, 9, "#211f2a");
    pixelRect(8, -31, 12, 8, "#211f2a");
    pixelRect(14, -34, 7, 7, "#15171e");
    pixelRect(-18, -18, 36, 5, "#c84643");
    pixelRect(-19, -16, 38, 3, "#f2b94f");

    pixelRect(-20, -74, 40, 33, "#171820");
    pixelRect(-18, -78, 13, 12, "#171820");
    pixelRect(-16, -84, 9, 8, "#171820");
    pixelRect(-14, -89, 5, 7, "#171820");
    pixelRect(-12, -93, 2, 5, "#171820");
    pixelRect(-14, -77, 7, 9, "#df7838");
    pixelRect(-12, -83, 3, 7, "#f29b48");
    pixelRect(5, -78, 13, 12, "#171820");
    pixelRect(7, -84, 9, 8, "#171820");
    pixelRect(10, -89, 5, 7, "#171820");
    pixelRect(12, -93, 2, 5, "#171820");
    pixelRect(8, -77, 7, 9, "#f29b48");
    pixelRect(10, -83, 3, 7, "#df7838");
    pixelRect(-14, -72, 28, 22, "#f29b48");
    pixelRect(-12, -70, 24, 17, "#df7838");
    pixelRect(-9, -66, 6, 5, "#fff0b8");
    pixelRect(4, -66, 6, 5, "#fff0b8");
    pixelRect(-7, -65, 3, 4, "#252b3b");
    pixelRect(6, -65, 3, 4, "#252b3b");
    pixelRect(-12, -59, 24, 6, "#171820");
    pixelRect(-4, -55, 8, 4, "#df7838");
    pixelRect(-19, -76, 38, 5, "#c84643");
    pixelRect(-14, -78, 20, 3, "#f3c45f");
    pixelRect(13, -59, 8, 2, "#f5d9ae");
    pixelRect(17, -63, 9, 2, "#f5d9ae");
    pixelRect(17, -55, 9, 2, "#f5d9ae");
    pixelRect(22, -64, 3, 3, "#211f2a");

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
    popupTitle.textContent = target.title;
    popupCopy.textContent = target.text;
    popup.setAttribute("aria-hidden", "false");
    popup.classList.remove("is-visible");
    requestAnimationFrame(() => popup.classList.add("is-visible"));
    window.clearTimeout(popupTimeout);
    popupTimeout = window.setTimeout(() => {
      popup.classList.remove("is-visible");
      popup.setAttribute("aria-hidden", "true");
    }, 4200);

    discoveryTitle.textContent = target.title;
    discoveryCopy.textContent = target.text;
    discoveryPanel.classList.add("is-revealed");
    discoveryPanel.classList.remove("discovery-pulse");
    void discoveryPanel.offsetWidth;
    discoveryPanel.classList.add("discovery-pulse");
    window.setTimeout(() => discoveryPanel.classList.remove("discovery-pulse"), 700);
  }

  function revealFact(target) {
    unlocked.add(target.id);
    target.broken = true;
    saveProgress();
    updateProgress();
    feedback.textContent = `Target broken! New discovery: ${target.title}`;
    announceDiscovery(target);
    makeBurst(target.x, target.y, 30);
  }

  function fireShuriken(point) {
    if (cooldown > 0 || !point) return;
    const start = { x: player.x + player.facing * 24, y: player.feetY - 50 };
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    if (distance > MAX_THROW_RANGE) {
      feedback.textContent = "That target is too far away. Parkour closer before throwing.";
      return;
    }
    player.facing = dx >= 0 ? 1 : -1;
    projectiles.push({
      x: start.x,
      y: start.y,
      vx: dx / distance * 1000,
      vy: dy / distance * 1000,
      rotation: 0,
      travelled: 0,
      life: 0.8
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
    const checkpointX = platform.ground
      ? clamp(player.x, platform.x + 34, platform.x + platform.w - 34)
      : clamp(player.x, platform.x + 24, platform.x + platform.w - 24);
    respawnPoint = { x: checkpointX, feetY: platform.y };
  }

  function jump() {
    if (player.jumps >= 2) return;
    player.vy = player.jumps === 0 ? -610 : -550;
    player.grounded = false;
    player.jumps += 1;
  }

  function update(dt) {
    cooldown = Math.max(0, cooldown - dt);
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
    player.x = clamp(player.x + player.vx * dt, 28, WORLD_W - 28);
    if (keys.s || keys.ArrowDown) {
      if (!player.grounded) player.vy += 1200 * dt;
    }
    player.feetY += player.vy * dt;
    player.vy += 1450 * dt;
    player.grounded = false;

    if (player.vy >= 0) {
      const leftEdge = player.x - 12;
      const rightEdge = player.x + 12;
      for (const platform of platforms) {
        const overlaps = rightEdge > platform.x && leftEdge < platform.x + platform.w;
        const crossedSurface = previousFeet <= platform.y + 1 && player.feetY >= platform.y;
        if (overlaps && crossedSurface) {
          landOn(platform);
          break;
        }
      }
    }

    if (player.feetY > H + 100) {
      makeBurst(player.x, player.feetY, 12);
      player.x = respawnPoint.x;
      player.feetY = respawnPoint.feetY;
      player.vx = 0;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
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
      projectile.rotation += dt * 22;
      projectile.life -= dt;
      projectile.travelled += Math.hypot(projectile.vx, projectile.vy) * dt;
      if (projectile.travelled > MAX_THROW_RANGE) {
        projectile.life = 0;
        return;
      }

      const target = targets.find(item =>
        !item.broken &&
        Math.abs(projectile.x - item.x) < 24 &&
        Math.abs(projectile.y - item.y) < 23
      );
      if (target) {
        projectile.life = 0;
        if (player.feetY > target.requiredFeetY) {
          target.wobble = 1;
          feedback.textContent = "That perch is too high from here. Jump onto a raised platform first.";
        } else {
          revealFact(target);
        }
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
    const distanceText = `${Math.round(player.x)}m`;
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
    drawPlatforms();
    drawCheckpoints();
    targets.forEach(target => drawTarget(target, time));
    projectiles.forEach(projectile => drawShuriken(projectile.x - cameraX, projectile.y, projectile.rotation, 9));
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
    fireShuriken(aim);
  });
  throwButton.addEventListener("click", () => fireShuriken(nextTargetAim()));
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
    respawnPoint = { x: player.x, feetY: player.feetY };
    cameraX = 0;
    discoveryTitle.textContent = "Meet the maker";
    discoveryCopy.textContent = "Reach a high perch and break a target to reveal a new fact. All background and study details are also listed below.";
    discoveryPanel.classList.remove("is-revealed", "discovery-pulse");
    popup.classList.remove("is-visible");
    popup.setAttribute("aria-hidden", "true");
    window.clearTimeout(popupTimeout);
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
