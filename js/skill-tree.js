(() => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) return;

  const screenCtx = canvas.getContext("2d");
  if (!screenCtx) return;
  const PIXEL_SCALE = 3;
  const pixelCanvas = document.createElement("canvas");
  pixelCanvas.width = Math.ceil(canvas.width / PIXEL_SCALE);
  pixelCanvas.height = Math.ceil(canvas.height / PIXEL_SCALE);
  const ctx = pixelCanvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(1 / PIXEL_SCALE, 1 / PIXEL_SCALE);
  ctx.imageSmoothingEnabled = false;

  const arenaPanorama = new Image();
  arenaPanorama.src = "assets/images/roman-colosseum-panorama.svg";

  const W = canvas.width;
  const H = canvas.height;
  const GROUND = 432;
  const WORLD_WIDTH = 4380;
  const STORAGE_KEY = "farid-roman-arena-v1";
  const relics = window.portfolioRelics || [];
  const checkpoints = [
    { x: 40, name: "The Marble Approach" },
    { x: 1320, name: "Forum of Logic" },
    { x: 2600, name: "Temple of Systems" },
    { x: 3950, name: "Laurel Citadel" }
  ];
  const guardians = [
    { id: "profile", name: "Veteran Legionary", x: 455, tint: "#58616b", hp: 3, phase: 0.1 },
    { id: "hardware", name: "Praetorian Guard", x: 1080, tint: "#a82828", hp: 3, phase: 1.5 },
    { id: "coding", name: "Arena Champion", x: 1740, tint: "#7b5541", hp: 3, phase: 2.4 },
    { id: "algorithms", name: "Auxiliary Spearman", x: 2355, tint: "#a82828", hp: 3, phase: 3.2 },
    { id: "robotics", name: "Centurion Guardian", x: 3075, tint: "#58616b", hp: 3, phase: 4.1 },
    { id: "teamwork", name: "Laurel Gladiator", x: 3730, tint: "#7b5541", hp: 3, phase: 5.2 }
  ];
  const initialPosition = 72;
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch (error) {
    saved = {};
  }

  const ids = guardians.map(guardian => guardian.id);
  const validIds = values => Array.isArray(values) ? values.filter(id => ids.includes(id)) : [];
  const defeated = new Set(validIds(saved.defeated));
  const unlocked = new Set(validIds(saved.unlocked));
  const validNumber = (value, min, max, fallback) => Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const player = {
    x: validNumber(saved.player && saved.player.x, 30, WORLD_WIDTH - 30, initialPosition),
    vx: 0,
    z: 0,
    vz: 0,
    face: 1,
    crouching: false,
    health: validNumber(saved.health, 0, 100, 100),
    gold: validNumber(saved.gold, 0, 99999, 0),
    xp: validNumber(saved.xp, 0, 99999, 0),
    runTime: 0,
    attackTimer: 0,
    attackCooldown: 0,
    shieldTimer: 0,
    invulnerable: 0,
    hurtTimer: 0
  };
  let checkpointIndex = Number.isInteger(saved.checkpoint)
    ? Math.max(0, Math.min(checkpoints.length - 1, saved.checkpoint))
    : checkpoints.reduce((index, point, current) => player.x >= point.x ? current : index, 0);
  const cameraTarget = () => clamp(player.x - W * 0.36, 0, WORLD_WIDTH - W);
  let cameraX = cameraTarget();
  let soundEnabled = saved.sound !== false;
  let keys = Object.create(null);
  let enemies = [];
  let chests = [];
  let coins = [];
  let particles = [];
  let embers = [];
  let audioContext = null;
  let lastTime = 0;
  let messageTimer = 0;
  let hitFlash = 0;
  let saveTimer = 0;
  let lootToastTimer = 0;
  let newestUnlockedId = "";

  const healthFill = document.getElementById("health-fill");
  const healthValue = document.getElementById("health-value");
  const healthTrack = document.querySelector(".health-track");
  const goldValue = document.getElementById("gold-value");
  const xpValue = document.getElementById("xp-value");
  const relicCount = document.getElementById("relic-count");
  const stageValue = document.getElementById("stage-value");
  const gameMessage = document.getElementById("game-message");
  const codexList = document.getElementById("codex-list");
  const codexCounter = document.getElementById("codex-counter");
  const soundToggle = document.getElementById("sound-toggle");
  const respawnButton = document.getElementById("respawn-button");
  const lootToast = document.getElementById("loot-toast");
  const codexSection = document.getElementById("codex-section");

  function makeStoneTexture() {
    const texture = document.createElement("canvas");
    texture.width = 128;
    texture.height = 96;
    const stone = texture.getContext("2d");
    const gradient = stone.createLinearGradient(0, 0, 128, 96);
    gradient.addColorStop(0, "#806246");
    gradient.addColorStop(0.5, "#574130");
    gradient.addColorStop(1, "#382a23");
    stone.fillStyle = gradient;
    stone.fillRect(0, 0, 128, 96);
    for (let i = 0; i < 420; i += 1) {
      const shade = Math.random() > 0.5 ? "rgba(255,215,145,.13)" : "rgba(18,23,36,.14)";
      stone.fillStyle = shade;
      stone.fillRect(Math.random() * 128, Math.random() * 96, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
    stone.strokeStyle = "rgba(13,11,9,.56)";
    stone.lineWidth = 2;
    stone.beginPath();
    stone.moveTo(0, 1);
    stone.lineTo(128, 1);
    stone.moveTo(1, 0);
    stone.lineTo(1, 96);
    stone.moveTo(64, 2);
    stone.lineTo(64, 46);
    stone.moveTo(64, 49);
    stone.lineTo(64, 94);
    stone.moveTo(2, 48);
    stone.lineTo(126, 48);
    stone.stroke();
    return ctx.createPattern(texture, "repeat");
  }

  const stonePattern = makeStoneTexture();
  for (let i = 0; i < 56; i += 1) {
    embers.push({
      x: Math.random() * W,
      y: Math.random() * (GROUND + 25),
      vx: -5 - Math.random() * 13,
      vy: -4 - Math.random() * 13,
      life: Math.random(),
      size: 0.8 + Math.random() * 2,
      color: ["#ffd166", "#f28f55", "#87a85b"][Math.floor(Math.random() * 3)]
    });
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        defeated: Array.from(defeated),
        unlocked: Array.from(unlocked),
        player: { x: player.x, y: 0 },
        health: player.health,
        gold: player.gold,
        xp: player.xp,
        checkpoint: checkpointIndex,
        sound: soundEnabled
      }));
    } catch (error) {
      gameMessage.textContent = "Progress is temporary: local storage is unavailable.";
    }
  }

  function setMessage(message, duration) {
    gameMessage.textContent = message;
    messageTimer = duration || 0;
  }

  function showLootToast(message, duration) {
    lootToast.textContent = message;
    lootToast.hidden = false;
    lootToast.classList.add("is-visible");
    lootToastTimer = duration || 5;
  }

  function updateHud() {
    healthValue.textContent = String(Math.ceil(player.health));
    healthFill.style.width = `${player.health}%`;
    healthTrack.setAttribute("aria-valuenow", String(Math.ceil(player.health)));
    goldValue.textContent = String(player.gold);
    xpValue.textContent = String(player.xp);
    relicCount.textContent = `${unlocked.size} / ${relics.length}`;
    stageValue.textContent = checkpoints[checkpointIndex].name;
    codexCounter.textContent = `${unlocked.size} scroll${unlocked.size === 1 ? "" : "s"} revealed`;
    soundToggle.textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    respawnButton.hidden = player.health > 0;
    renderCodex();
  }

  function renderCodex() {
    codexList.replaceChildren();
    relics.forEach(relic => {
      const isUnlocked = unlocked.has(relic.id);
      const hasPendingChest = chests.some(chest => chest.id === relic.id);
      const article = document.createElement("article");
      article.className = `codex-scroll${isUnlocked ? " unlocked" : hasPendingChest ? " treasure-pending" : ""}${relic.id === newestUnlockedId ? " recently-unlocked" : ""}`;
      const seal = document.createElement("span");
      seal.className = "scroll-seal";
      seal.textContent = isUnlocked ? "✦" : "✧";
      const body = document.createElement("div");
      const category = document.createElement("p");
      category.className = "scroll-category";
      category.textContent = isUnlocked ? relic.category : hasPendingChest ? "Treasure chest dropped" : "Sealed by a guardian";
      const title = document.createElement("h3");
      title.textContent = isUnlocked || hasPendingChest ? relic.title : "Unknown scroll";
      const text = document.createElement("p");
      text.className = "scroll-copy";
      text.textContent = isUnlocked
        ? relic.text
        : hasPendingChest
          ? "Collect the glowing chest on the arena path to unlock this scroll."
          : "Defeat its guardian and collect the golden chest to reveal this knowledge.";
      body.append(category, title, text);
      article.append(seal, body);
      if (isUnlocked && relic.project && relic.video) {
        const videoButton = document.createElement("button");
        videoButton.className = "scroll-video";
        videoButton.type = "button";
        videoButton.textContent = `▶ ${relic.project}`;
        videoButton.addEventListener("click", () => {
          window.openProjectVideo(relic.video, relic.fallback, relic.project);
        });
        article.append(videoButton);
      }
      codexList.append(article);
    });
  }

  function tone(frequency, length, kind) {
    if (!soundEnabled) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audioContext = audioContext || new Audio();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = kind || "triangle";
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, frequency * 1.45), audioContext.currentTime + length);
      gain.gain.setValueAtTime(0.055, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + length);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + length);
    } catch (error) {
      setMessage("Audio is unavailable in this browser; the arena remains playable.", 3);
    }
  }

  function burst(x, y, color, count, force) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.25 + Math.random());
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - force * 0.35,
        life: 0.45 + Math.random() * 0.75,
        maxLife: 1.2,
        color,
        size: 1.5 + Math.random() * 3
      });
    }
  }

  function hitEnemies(range, damage) {
    let hits = 0;
    enemies.forEach(enemy => {
      if (enemy.dead || Math.abs(enemy.x - player.x) > range || Math.abs(player.z) > 65) return;
      const direction = Math.sign(enemy.x - player.x);
      if (direction * player.face < -0.3) return;
      enemy.hp -= damage;
      enemy.hurtTimer = 0.24;
      enemy.vx = player.face * 95;
      hits += 1;
      burst(enemy.x, GROUND - 54, "#f2cd72", 8, 125);
      tone(280, 0.1, "triangle");
      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.deathTimer = 0.7;
        enemy.attackTimer = 0;
        defeated.add(enemy.id);
        for (let i = 0; i < 4; i += 1) {
          coins.push({
            x: enemy.x,
            y: GROUND - 48,
            vx: (Math.random() - 0.5) * 260,
            vy: 150 + Math.random() * 150,
            spin: Math.random() * Math.PI,
            value: 5
          });
        }
        chests.push({ id: enemy.id, x: enemy.x, y: GROUND - 58, vx: (Math.random() - 0.5) * 100, vy: 150, phase: Math.random() * 4 });
        burst(enemy.x, GROUND - 48, "#d4af37", 34, 190);
        const relic = relics.find(item => item.id === enemy.id);
        const treasureName = relic ? relic.title : "Skill Treasure";
        setMessage(`${enemy.name} defeated — ${treasureName} dropped!`, 5);
        showLootToast(`${treasureName} dropped! Collect the glowing chest to unlock its scroll.`, 5);
        if (relic) tone(640, 0.2, "sine");
        updateHud();
        persist();
      }
    });
    if (!hits) setMessage("Move close to a guardian and face it to strike.", 1.7);
    return hits;
  }

  function startAttack() {
    if (player.health <= 0 || player.attackCooldown > 0) return;
    player.attackTimer = 0.32;
    player.attackCooldown = 0.42;
    tone(180, 0.13, "sawtooth");
    hitEnemies(100, 1);
    persist();
  }

  function startShield() {
    if (player.health <= 0) return;
    player.shieldTimer = Math.max(player.shieldTimer, 0.12);
    tone(120, 0.12, "square");
  }

  function jump() {
    if (player.health <= 0 || player.z > 0) return;
    player.vz = 490;
    tone(300, 0.08, "sine");
  }

  function update(dt, time) {
    if (messageTimer > 0) {
      messageTimer -= dt;
      if (messageTimer <= 0 && player.health > 0) setMessage(`${unlocked.size} of ${relics.length} relics recovered.`, 0);
    }
    player.attackTimer = Math.max(0, player.attackTimer - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.shieldTimer = Math.max(0, player.shieldTimer - dt);
    if (keys.e && player.health > 0) player.shieldTimer = Math.max(player.shieldTimer, 0.12);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    hitFlash = Math.max(0, hitFlash - dt);
    if (lootToastTimer > 0) {
      lootToastTimer -= dt;
      if (lootToastTimer <= 0) {
        lootToast.hidden = true;
        lootToast.classList.remove("is-visible");
      }
    }

    if (player.health > 0) {
      player.crouching = keys.c === true && player.z === 0;
      let move = 0;
      if (keys.ArrowLeft || keys.a) move -= 1;
      if (keys.ArrowRight || keys.d) move += 1;
      const maxSpeed = player.crouching ? 95 : 255;
      if (move) {
        player.vx += move * (player.crouching ? 650 : 1250) * dt;
        player.face = move;
      } else {
        player.vx *= Math.pow(0.0008, dt);
      }
      player.vx = clamp(player.vx, -maxSpeed, maxSpeed);
      player.x = clamp(player.x + player.vx * dt, 30, WORLD_WIDTH - 35);
      if ((player.x === 30 && player.vx < 0) || (player.x === WORLD_WIDTH - 35 && player.vx > 0)) player.vx = 0;
      player.runTime += Math.abs(player.vx) * dt;
      if (player.z > 0 || player.vz > 0) {
        player.z += player.vz * dt;
        player.vz -= 1120 * dt;
        if (player.z <= 0) {
          player.z = 0;
          player.vz = 0;
          burst(player.x, GROUND - 2, "#cbbba0", 5, 28);
        }
      }
    } else {
      player.vx = 0;
      player.crouching = false;
      keys = Object.create(null);
    }

    enemies.forEach(enemy => {
      if (enemy.dead) {
        enemy.deathTimer = Math.max(0, enemy.deathTimer - dt);
        return;
      }
      enemy.hurtTimer = Math.max(0, enemy.hurtTimer - dt);
      enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
      enemy.vx *= Math.pow(0.01, dt);
      const distance = player.x - enemy.x;
      if (player.health > 0 && Math.abs(distance) < 245 && Math.abs(player.z) < 60 && enemy.hurtTimer <= 0) {
        enemy.vx += Math.sign(distance) * 70 * dt;
      } else if (Math.abs(distance) > 275) {
        enemy.x = enemy.homeX + Math.sin(time * 0.001 + enemy.phase) * 36;
      } else if (Math.abs(enemy.vx) < 15) {
        enemy.x = enemy.homeX + Math.sin(time * 0.0012 + enemy.phase) * 36;
      }
      enemy.vx = Math.max(-78, Math.min(78, enemy.vx));
      enemy.x = Math.max(enemy.homeX - 100, Math.min(enemy.homeX + 100, enemy.x + enemy.vx * dt));
      if (player.health > 0 && Math.abs(distance) < 40 && player.z < 24 && enemy.attackCooldown <= 0 && player.invulnerable <= 0) {
        const highStrike = enemy.attackCount % 2 === 0;
        enemy.attackCount += 1;
        if (player.crouching && highStrike) {
          burst(player.x, GROUND - 24, "#d4af37", 6, 65);
          setMessage(`${enemy.name}'s high strike passed overhead.`, 1.5);
          tone(240, 0.08, "triangle");
        } else if (player.shieldTimer > 0) {
          enemy.vx = -Math.sign(distance || player.face) * 175;
          enemy.hurtTimer = 0.2;
          burst(player.x + player.face * 26, GROUND - 54, "#d4af37", 7, 100);
        } else {
          player.health = Math.max(0, player.health - 9);
          player.invulnerable = 0.9;
          player.hurtTimer = 0.35;
          hitFlash = 0.2;
          setMessage(player.health === 0 ? "You have fallen. Return to the checkpoint to continue." : `${enemy.name} struck you. C crouches under high strikes; E blocks.`, 3);
          tone(105, 0.18, "square");
          updateHud();
          persist();
        }
        enemy.attackCooldown = 1.1;
      }
    });

    for (let i = coins.length - 1; i >= 0; i -= 1) {
      const coin = coins[i];
      coin.vy -= 900 * dt;
      coin.x += coin.vx * dt;
      coin.y -= coin.vy * dt;
      coin.vx *= Math.pow(0.35, dt);
      coin.spin += dt * 13;
      if (coin.y > GROUND - 8) {
        coin.y = GROUND - 8;
        coin.vy = Math.abs(coin.vy) * 0.38;
      }
      if (player.health > 0 && Math.abs(coin.x - player.x) < 34 && Math.abs((GROUND - player.z) - coin.y) < 55) {
        coins.splice(i, 1);
        player.gold += coin.value;
        tone(720, 0.07, "sine");
        updateHud();
        persist();
      }
    }

    for (let i = chests.length - 1; i >= 0; i -= 1) {
      const chest = chests[i];
      chest.vy -= 950 * dt;
      chest.x += chest.vx * dt;
      chest.y -= chest.vy * dt;
      chest.vx *= Math.pow(0.28, dt);
      if (chest.y > GROUND - 20) {
        chest.y = GROUND - 20;
        chest.vy = Math.abs(chest.vy) * 0.35;
        if (chest.vy < 24) chest.vy = 0;
      }
      if (player.health > 0 && Math.abs(chest.x - player.x) < 42 && player.z < 55) {
        const relic = relics.find(item => item.id === chest.id);
        if (relic) {
          unlocked.add(relic.id);
          defeated.add(relic.id);
          newestUnlockedId = relic.id;
          player.gold += 50;
          player.xp += relic.reward;
          chests.splice(i, 1);
          burst(chest.x, GROUND - 38, "#f5d875", 38, 210);
          tone(760, 0.28, "sine");
          setMessage(
            unlocked.size === relics.length
              ? `All relics recovered! ${relic.title} · +50 gold · +${relic.reward} XP`
              : `${relic.title} recovered · +50 gold · +${relic.reward} XP`,
            5
          );
          showLootToast(`${relic.title} unlocked — added to the Scroll Drawer.`, 5);
          codexSection.classList.add("has-new-scroll");
          updateHud();
          codexSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
          persist();
        }
      }
    }

    particles = particles.filter(particle => particle.life > 0);
    particles.forEach(particle => {
      particle.x += particle.vx * dt;
      particle.y -= particle.vy * dt;
      particle.vy -= 200 * dt;
      particle.life -= dt;
    });
    embers.forEach(ember => {
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      ember.life -= dt * 0.2;
      if (ember.y < 15 || ember.x < -5 || ember.life <= 0) {
        ember.x = Math.random() * W;
        ember.y = GROUND + Math.random() * 85;
        ember.life = 1;
      }
    });

    for (let i = checkpointIndex + 1; i < checkpoints.length; i += 1) {
      if (player.x >= checkpoints[i].x) {
        checkpointIndex = i;
        player.health = Math.min(100, player.health + 20);
        burst(checkpoints[i].x, GROUND - 110, "#d4af37", 30, 150);
        setMessage(`Checkpoint reached: ${checkpoints[i].name}. Health restored.`, 4);
        updateHud();
        persist();
        break;
      }
    }

    const cameraMin = Math.max(0, player.x - W);
    const cameraMax = Math.min(WORLD_WIDTH - W, player.x);
    const cameraGoal = clamp(cameraTarget(), cameraMin, cameraMax);
    cameraX = clamp(cameraX + (cameraGoal - cameraX) * Math.min(1, dt * 12), cameraMin, cameraMax);
    saveTimer += dt;
    if (saveTimer >= 1) {
      saveTimer = 0;
      persist();
    }
  }

  function drawMountains(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, "#23365f");
    sky.addColorStop(0.5, "#75445f");
    sky.addColorStop(1, "#e8784e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND + 1);
    const sun = ctx.createRadialGradient(W * 0.73, 190, 8, W * 0.73, 190, 205);
    sun.addColorStop(0, "rgba(255,222,137,.62)");
    sun.addColorStop(0.5, "rgba(255,171,91,.25)");
    sun.addColorStop(1, "rgba(222,112,70,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, GROUND);

    if (arenaPanorama.complete && arenaPanorama.naturalWidth > 0) {
      const panoramaWidth = GROUND * arenaPanorama.naturalWidth / arenaPanorama.naturalHeight;
      const offset = (cameraX * 0.07) % panoramaWidth;
      for (let x = -offset - panoramaWidth; x < W + panoramaWidth; x += panoramaWidth) {
        ctx.drawImage(arenaPanorama, x, 0, panoramaWidth, GROUND);
      }
      const haze = ctx.createLinearGradient(0, GROUND * 0.55, 0, GROUND);
      haze.addColorStop(0, "rgba(255,194,112,0)");
      haze.addColorStop(1, "rgba(234,136,75,.22)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, W, GROUND);
    }

    for (let layer = 0; layer < 3; layer += 1) {
      const parallax = 0.11 + layer * 0.1;
      const shift = (cameraX * parallax) % 740;
      ctx.fillStyle = [
        "rgba(39,58,86,.3)",
        "rgba(58,72,71,.33)",
        "rgba(85,80,60,.38)"
      ][layer];
      ctx.beginPath();
      ctx.moveTo(-760 - shift, GROUND);
      for (let x = -760 - shift; x <= W + 760; x += 185) {
        const ridge = 250 + Math.sin((x + layer * 210) * 0.012) * 30 + layer * 26;
        ctx.quadraticCurveTo(x + 48, ridge - 35, x + 92, ridge);
        ctx.quadraticCurveTo(x + 136, ridge + 28, x + 185, GROUND);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ["rgba(113,151,170,.45)", "rgba(159,157,119,.42)", "rgba(211,162,100,.42)"][layer];
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (let i = -1; i < 9; i += 1) {
      const templeX = i * 285 - (cameraX * 0.37) % 285;
      drawDistantTemple(templeX, 267 + (i % 2) * 13, 0.72);
    }
    ctx.fillStyle = "rgba(255,213,135,.34)";
    for (let i = 0; i < 36; i += 1) {
      const x = (i * 127 + time * (i % 2 ? 0.006 : -0.003)) % W;
      const y = 55 + (i * 71) % 300;
      ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, 1);
    }
  }

  function drawDistantTemple(x, base, scale) {
    ctx.save();
    ctx.translate(x, base);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(172,145,111,.2)";
    ctx.fillRect(12, -84, 150, 88);
    ctx.beginPath();
    ctx.moveTo(0, -84);
    ctx.lineTo(87, -132);
    ctx.lineTo(174, -84);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(3, -88, 168, 8);
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 ? "rgba(205,179,143,.2)" : "rgba(110,97,82,.25)";
      ctx.fillRect(20 + i * 25, -78, 13, 76);
      ctx.fillStyle = "rgba(220,194,156,.22)";
      ctx.fillRect(16 + i * 25, -81, 21, 5);
      ctx.fillRect(16 + i * 25, -5, 21, 5);
    }
    ctx.restore();
  }

  function drawColumn(x, height) {
    const top = GROUND - height;
    const stone = ctx.createLinearGradient(x - 20, 0, x + 20, 0);
    stone.addColorStop(0, "#3e342a");
    stone.addColorStop(0.28, "#b39a70");
    stone.addColorStop(0.55, "#76634a");
    stone.addColorStop(0.82, "#c0a57a");
    stone.addColorStop(1, "#493d30");
    ctx.fillStyle = "#33251f";
    ctx.fillRect(x - 30, GROUND - 20, 60, 20);
    ctx.fillStyle = stone;
    ctx.fillRect(x - 19, top + 8, 38, height - 23);
    ctx.fillStyle = "rgba(20,15,12,.45)";
    for (let stripe = -11; stripe <= 11; stripe += 11) ctx.fillRect(x + stripe, top + 12, 2, height - 34);
    ctx.fillStyle = "#a58b5e";
    ctx.fillRect(x - 27, top, 54, 10);
    ctx.fillRect(x - 24, GROUND - 25, 48, 7);
    ctx.strokeStyle = "rgba(255,222,161,.62)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 18, top + 9, 36, height - 35);
  }

  function drawCheckpoint(checkpoint, index) {
    const x = checkpoint.x;
    if (index === 0) return;
    const height = 153;
    drawColumn(x - 40, height);
    drawColumn(x + 40, height);
    ctx.strokeStyle = "#b79550";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(x - 48, GROUND - height);
    ctx.quadraticCurveTo(x, GROUND - height - 54, x + 48, GROUND - height);
    ctx.stroke();
    ctx.strokeStyle = "#e0bd68";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 38, GROUND - height + 4);
    ctx.quadraticCurveTo(x, GROUND - height - 38, x + 38, GROUND - height + 4);
    ctx.stroke();
    ctx.fillStyle = "#8b1e1e";
    ctx.fillRect(x - 25, GROUND - height + 17, 50, 27);
    ctx.strokeStyle = "#d4af37";
    ctx.strokeRect(x - 25, GROUND - height + 17, 50, 27);
    ctx.fillStyle = "#f3ead8";
    ctx.font = "bold 13px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(["I", "II", "III", "IV"][index], x, GROUND - height + 36);
    ctx.textAlign = "left";
  }

  function drawTorch(x, time) {
    ctx.fillStyle = "#46392a";
    ctx.fillRect(x - 4, GROUND - 86, 8, 70);
    ctx.fillStyle = "#96743b";
    ctx.fillRect(x - 10, GROUND - 88, 20, 8);
    const flicker = 0.8 + Math.sin(time * 0.025 + x) * 0.15;
    const glow = ctx.createRadialGradient(x, GROUND - 106, 2, x, GROUND - 106, 42);
    glow.addColorStop(0, `rgba(255,177,71,${0.38 * flicker})`);
    glow.addColorStop(1, "rgba(214,87,27,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, GROUND - 150, 88, 88);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(x, GROUND - 91);
    ctx.quadraticCurveTo(x - 11, GROUND - 111 - flicker * 5, x + 1, GROUND - 124);
    ctx.quadraticCurveTo(x + 14, GROUND - 107, x, GROUND - 91);
    ctx.fill();
  }

  function drawWorld(time) {
    drawMountains(time);
    ctx.save();
    ctx.translate(-cameraX, 0);

    ctx.fillStyle = stonePattern;
    ctx.fillRect(cameraX - 10, GROUND - 8, W + 20, H - GROUND + 8);
    const startTile = Math.floor(cameraX / 128) * 128;
    for (let x = startTile; x < cameraX + W + 130; x += 128) {
      ctx.strokeStyle = "rgba(255,221,157,.34)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, GROUND);
      ctx.lineTo(x, H);
      ctx.moveTo(x + 64, GROUND + 48);
      ctx.lineTo(x + 64, H);
      ctx.stroke();
      ctx.strokeStyle = "rgba(14,11,9,.7)";
      ctx.beginPath();
      ctx.moveTo(x + 26, GROUND + 45);
      ctx.lineTo(x + 35, GROUND + 54);
      ctx.lineTo(x + 30, GROUND + 64);
      ctx.moveTo(x + 92, GROUND + 85);
      ctx.lineTo(x + 103, GROUND + 93);
      ctx.stroke();
    }
    const horizon = ctx.createLinearGradient(0, GROUND - 25, 0, GROUND + 28);
    horizon.addColorStop(0, "rgba(255,199,112,.42)");
    horizon.addColorStop(1, "rgba(22,16,12,0)");
    ctx.fillStyle = horizon;
    ctx.fillRect(cameraX, GROUND - 25, W, 53);
    ctx.fillStyle = "#453127";
    ctx.fillRect(cameraX, GROUND - 4, W, 5);
    ctx.fillStyle = "#f4bd62";
    ctx.fillRect(cameraX, GROUND - 5, W, 2);

    for (let x = 170; x < WORLD_WIDTH; x += 475) {
      drawTorch(x, time);
      if (x % 950 < 5) drawColumn(x + 135, 174);
    }
    checkpoints.forEach((checkpoint, index) => drawCheckpoint(checkpoint, index));
    enemies.forEach(enemy => {
      if (!enemy.dead || enemy.deathTimer > 0) drawEnemy(enemy, time);
    });
    coins.forEach(coin => drawCoin(coin));
    chests.forEach(chest => drawChest(chest, time));
    if (player.health > 0) drawWarrior(time);

    ctx.restore();
    drawEmbers();
    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(139,30,30,${hitFlash * 0.25})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawEmbers() {
    embers.forEach(ember => {
      ctx.globalAlpha = 0.2 + Math.max(0, ember.life) * 0.55;
      ctx.fillStyle = ember.color;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    });
    particles.forEach(particle => {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x - cameraX, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function roundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawWarrior(time) {
    const screenX = player.x;
    const footY = GROUND - player.z;
    const run = Math.min(1, Math.abs(player.vx) / 180);
    const runSquash = Math.sin(player.runTime * 0.055) * 0.025 * run;
    const airStretch = Math.min(0.09, player.z * 0.00045);
    const stride = Math.sin(player.runTime * 0.045) * 14 * run;
    const clothWave = Math.sin(time * 0.012 + player.x * 0.018) * (4 + run * 7);
    const bladeSwing = player.attackTimer > 0 ? (1 - player.attackTimer / 0.32) * 2.1 : 0;
    const flicker = player.invulnerable > 0 && Math.floor(time / 65) % 2 === 0;

    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath();
    ctx.ellipse(screenX, GROUND + 4, Math.max(12, 28 - player.z * 0.09), 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(screenX, footY);
    ctx.scale(
      player.face * 1.12 * (1 - runSquash),
      player.crouching ? 0.68 : 1 + airStretch + runSquash
    );
    ctx.globalAlpha = flicker ? 0.55 : 1;

    const cape = ctx.createLinearGradient(-40, -100, 24, -23);
    cape.addColorStop(0, "#d04a35");
    cape.addColorStop(0.55, "#8b1e1e");
    cape.addColorStop(1, "#421613");
    ctx.fillStyle = cape;
    ctx.beginPath();
    ctx.moveTo(-8, -82);
    ctx.quadraticCurveTo(-31, -71 + clothWave * 0.25, -34 - clothWave, -47);
    ctx.lineTo(-54 - clothWave, -13 + clothWave * 0.25);
    ctx.quadraticCurveTo(-24, -19, -5, -34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(238,143,94,.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-24, -66);
    ctx.quadraticCurveTo(-31, -43, -43 - clothWave * 0.4, -19);
    ctx.stroke();

    const legSwing = stride + (player.z > 0 ? -8 : 0);
    const bronzeShade = ctx.createLinearGradient(-18, -38, 22, -5);
    bronzeShade.addColorStop(0, "#715022");
    bronzeShade.addColorStop(0.45, "#d4af37");
    bronzeShade.addColorStop(0.72, "#8a6625");
    bronzeShade.addColorStop(1, "#e5c76d");

    ctx.strokeStyle = "#3b2820";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -29);
    ctx.lineTo(-11 + legSwing * 0.55, -12);
    ctx.lineTo(-12 + legSwing, -4);
    ctx.moveTo(7, -29);
    ctx.lineTo(9 - legSwing * 0.55, -12);
    ctx.lineTo(10 - legSwing, -4);
    ctx.stroke();
    ctx.strokeStyle = "#a98237";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-11 + legSwing * 0.55, -13);
    ctx.lineTo(-12 + legSwing, -5);
    ctx.moveTo(9 - legSwing * 0.55, -13);
    ctx.lineTo(10 - legSwing, -5);
    ctx.stroke();
    ctx.fillStyle = "#39251a";
    roundedRect(-21 + legSwing - 3, -7, 19, 8, 3);
    ctx.fill();
    roundedRect(3 - legSwing - 3, -7, 19, 8, 3);
    ctx.fill();
    ctx.strokeStyle = "#d2ae58";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20 + legSwing, -6);
    ctx.lineTo(-5 + legSwing, -6);
    ctx.moveTo(4 - legSwing, -6);
    ctx.lineTo(19 - legSwing, -6);
    ctx.stroke();

    ctx.fillStyle = "#61231c";
    ctx.beginPath();
    ctx.moveTo(-16, -43);
    ctx.lineTo(16, -43);
    ctx.lineTo(20, -23);
    ctx.lineTo(-19, -23);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 7; i += 1) {
      const x = -15 + i * 5;
      ctx.fillStyle = i % 2 ? "#9b2b22" : "#b63a2b";
      ctx.beginPath();
      ctx.moveTo(x, -42);
      ctx.lineTo(x + 5, -42);
      ctx.lineTo(x + 4 + Math.sin(time * 0.01 + i) * 2, -24);
      ctx.lineTo(x - 1, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#c59b27";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    const torso = ctx.createLinearGradient(-18, -91, 20, -35);
    torso.addColorStop(0, "#f0d477");
    torso.addColorStop(0.23, "#a97825");
    torso.addColorStop(0.48, "#efd071");
    torso.addColorStop(0.76, "#79551e");
    torso.addColorStop(1, "#dab553");
    ctx.fillStyle = torso;
    ctx.beginPath();
    ctx.moveTo(-12, -91);
    ctx.quadraticCurveTo(-21, -85, -20, -74);
    ctx.lineTo(-17, -45);
    ctx.quadraticCurveTo(0, -38, 18, -45);
    ctx.lineTo(19, -76);
    ctx.quadraticCurveTo(17, -87, 10, -91);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#392820";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffe396";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "rgba(91,53,18,.5)";
    ctx.beginPath();
    ctx.ellipse(-7, -72, 7, 6, -0.1, 0, Math.PI * 2);
    ctx.ellipse(7, -72, 7, 6, 0.1, 0, Math.PI * 2);
    ctx.ellipse(-7, -60, 7, 5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(7, -60, 7, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f4d77a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -85);
    ctx.lineTo(0, -47);
    ctx.stroke();
    ctx.fillStyle = "#8b1e1e";
    ctx.beginPath();
    ctx.moveTo(-2, -89);
    ctx.lineTo(4, -89);
    ctx.lineTo(2, -48);
    ctx.lineTo(-3, -48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,229,157,.8)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-13, -82);
    ctx.quadraticCurveTo(-20, -76, -14, -66);
    ctx.moveTo(13, -82);
    ctx.quadraticCurveTo(20, -76, 14, -66);
    ctx.stroke();

    ctx.strokeStyle = bronzeShade;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-14, -84);
    ctx.lineTo(-22, -65);
    ctx.lineTo(-18, -53);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(13, -84);
    ctx.lineTo(22, -70);
    ctx.lineTo(20, -54);
    ctx.stroke();
    ctx.fillStyle = "#b98c36";
    ctx.beginPath();
    ctx.arc(-18, -54, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -54, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#c49b43";
    for (const x of [-15, 15]) {
      for (const y of [-82, -69, -55]) {
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const shieldX = -28;
    const shieldY = -73;
    ctx.save();
    ctx.translate(shieldX, shieldY);
    ctx.rotate(player.shieldTimer > 0 ? -0.18 : Math.sin(time * 0.003) * 0.035);
    const shield = ctx.createLinearGradient(-14, 0, 15, 0);
    shield.addColorStop(0, "#633d22");
    shield.addColorStop(0.5, "#a47137");
    shield.addColorStop(1, "#4e321e");
    ctx.fillStyle = shield;
    ctx.beginPath();
    ctx.moveTo(-13, -20);
    ctx.quadraticCurveTo(0, -25, 14, -20);
    ctx.lineTo(12, 17);
    ctx.quadraticCurveTo(0, 26, -12, 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#39251e";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(35,20,13,.75)";
    ctx.lineWidth = 1.3;
    for (let x = -7; x <= 7; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, -19);
      ctx.lineTo(x, 19);
      ctx.stroke();
    }
    ctx.fillStyle = "#98291f";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2d579";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#f4d577";
    for (const point of [[-8, -15], [8, -15], [-7, 14], [7, 14]]) {
      ctx.beginPath();
      ctx.arc(point[0], point[1], 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const swordAngle = player.crouching
      ? player.attackTimer > 0 ? -0.4 + bladeSwing * 0.6 : 0.08
      : player.attackTimer > 0 ? -1.05 + bladeSwing : -0.22;
    ctx.save();
    ctx.translate(22, player.crouching ? -45 : -55);
    ctx.rotate(swordAngle);
    ctx.fillStyle = "#5b351e";
    roundedRect(-3, -9, 7, 13, 2);
    ctx.fill();
    ctx.strokeStyle = "#d6b14f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.lineTo(8, 3);
    ctx.stroke();
    const blade = ctx.createLinearGradient(-4, 0, 5, 0);
    blade.addColorStop(0, "#77736a");
    blade.addColorStop(0.4, "#fff3c9");
    blade.addColorStop(0.67, "#b3b8b2");
    blade.addColorStop(1, "#555d60");
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-2, 3);
    ctx.lineTo(5, 3);
    ctx.lineTo(4, -31);
    ctx.lineTo(1, -43);
    ctx.lineTo(-2, -31);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(1, -34);
    ctx.stroke();
    if (player.attackTimer > 0) {
      ctx.strokeStyle = "rgba(255,237,182,.8)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 51, -1.25, 0.18);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = "#db9a62";
    ctx.beginPath();
    ctx.ellipse(0, -91, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#39251e";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#fff2d6";
    ctx.beginPath();
    ctx.ellipse(-4, -93, 2.4, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(4, -93, 2.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#292229";
    ctx.beginPath();
    ctx.arc(-3.5, -92, 1.1, 0, Math.PI * 2);
    ctx.arc(4.5, -92, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5f2d24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -98);
    ctx.lineTo(-2, -97);
    ctx.moveTo(2, -97);
    ctx.lineTo(7, -99);
    ctx.moveTo(-3, -85);
    ctx.quadraticCurveTo(0, -82, 4, -85);
    ctx.stroke();

    const helmet = ctx.createLinearGradient(-14, -119, 14, -87);
    helmet.addColorStop(0, "#72501c");
    helmet.addColorStop(0.35, "#e0bb58");
    helmet.addColorStop(0.68, "#9c7127");
    helmet.addColorStop(1, "#f0d57c");
    ctx.fillStyle = helmet;
    ctx.beginPath();
    ctx.moveTo(-14, -99);
    ctx.quadraticCurveTo(-15, -119, 0, -121);
    ctx.quadraticCurveTo(15, -119, 14, -99);
    ctx.lineTo(8, -94);
    ctx.lineTo(-9, -94);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#39251e";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffe397";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#55211a";
    ctx.fillRect(-14, -103, 29, 5);
    ctx.fillStyle = "#f3ead8";
    ctx.fillRect(4, -102, 5, 2);
    ctx.fillStyle = "#8c641f";
    ctx.beginPath();
    ctx.moveTo(-12, -100);
    ctx.lineTo(-17, -84);
    ctx.lineTo(-10, -87);
    ctx.lineTo(-7, -99);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -100);
    ctx.lineTo(17, -84);
    ctx.lineTo(10, -87);
    ctx.lineTo(7, -99);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#8b1e1e";
    ctx.beginPath();
    ctx.moveTo(-8, -118);
    ctx.quadraticCurveTo(-18, -140, -6, -155);
    ctx.quadraticCurveTo(-1, -137, 1, -121);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, -119);
    ctx.quadraticCurveTo(5, -144, 18, -150);
    ctx.quadraticCurveTo(14, -132, 7, -118);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(232,106,76,.78)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -123);
    ctx.quadraticCurveTo(-5, -139, -8, -147);
    ctx.moveTo(4, -123);
    ctx.quadraticCurveTo(11, -139, 14, -144);
    ctx.stroke();
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(-2, -124, 5, 6);

    if (player.shieldTimer > 0) {
      ctx.strokeStyle = `rgba(212,175,55,${player.shieldTimer})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-28, -73, 26, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemy(enemy, time) {
    const x = enemy.x;
    const y = GROUND;
    const face = player.x < x ? -1 : 1;
    const stride = enemy.dead ? 0 : Math.sin(time * 0.014 + enemy.phase) * Math.min(6, Math.abs(enemy.vx) * 0.1);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face, 1);
    if (enemy.dead) {
      ctx.rotate((0.7 - enemy.deathTimer) * 1.15);
    }
    if (enemy.dead) {
      ctx.globalAlpha = Math.max(0, enemy.deathTimer / 0.7);
    } else {
      ctx.globalAlpha = enemy.hurtTimer > 0 && Math.floor(time / 30) % 2 === 0 ? 0.45 : 1;
    }

    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 27, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#241b17";
    ctx.strokeStyle = "#906f39";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -31);
    ctx.lineTo(-15 + stride, -11);
    ctx.lineTo(-17 + stride, -4);
    ctx.lineTo(-1 + stride, -4);
    ctx.lineTo(0, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -31);
    ctx.lineTo(5 - stride, -11);
    ctx.lineTo(6 - stride, -4);
    ctx.lineTo(21 - stride, -4);
    ctx.lineTo(17, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#67261f";
    ctx.beginPath();
    ctx.moveTo(-17, -49);
    ctx.lineTo(17, -49);
    ctx.lineTo(19, -28);
    ctx.lineTo(-17, -28);
    ctx.closePath();
    ctx.fill();
    const armor = ctx.createLinearGradient(-19, -92, 18, -39);
    armor.addColorStop(0, "#c19a50");
    armor.addColorStop(0.4, enemy.tint);
    armor.addColorStop(0.72, "#514236");
    armor.addColorStop(1, "#a78245");
    ctx.fillStyle = armor;
    ctx.beginPath();
    ctx.moveTo(-12, -93);
    ctx.lineTo(12, -93);
    ctx.lineTo(19, -77);
    ctx.lineTo(15, -47);
    ctx.quadraticCurveTo(0, -39, -17, -48);
    ctx.lineTo(-18, -78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#35241d";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#f4d276";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(31,21,15,.8)";
    ctx.lineWidth = 1;
    for (let yLine = -77; yLine < -48; yLine += 8) {
      ctx.beginPath();
      ctx.moveTo(-15, yLine);
      ctx.lineTo(15, yLine);
      ctx.stroke();
    }
    ctx.fillStyle = "#dbb95f";
    for (const xx of [-12, 12]) {
      for (const yy of [-83, -67, -51]) {
        ctx.beginPath();
        ctx.arc(xx, yy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "#8f6c36";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-15, -83);
    ctx.lineTo(-23, -64);
    ctx.lineTo(-20, -49);
    ctx.moveTo(15, -83);
    ctx.lineTo(24, -65);
    ctx.lineTo(22, -52);
    ctx.stroke();
    ctx.fillStyle = "#37271d";
    roundedRect(-29, -70, 13, 22, 4);
    ctx.fill();
    ctx.strokeStyle = "#bd9549";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#e4bd5e";
    ctx.beginPath();
    ctx.arc(0, -99, 13, Math.PI, 0);
    ctx.lineTo(13, -92);
    ctx.lineTo(-13, -92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a82828";
    ctx.fillRect(-13, -96, 27, 5);
    ctx.fillStyle = "#ffca62";
    ctx.fillRect(3, -96, 5, 3);
    ctx.fillStyle = "#8b1e1e";
    ctx.beginPath();
    ctx.moveTo(-5, -111);
    ctx.quadraticCurveTo(-4, -126, 4, -132);
    ctx.quadraticCurveTo(9, -119, 5, -109);
    ctx.closePath();
    ctx.fill();

    if (!enemy.dead) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = "#17120f";
      ctx.fillRect(-22, -121, 44, 5);
      ctx.fillStyle = "#a82828";
      ctx.fillRect(-22, -121, 44 * Math.max(0, enemy.hp / 3), 5);
      ctx.globalAlpha = 1;
      const attackWarning = Math.abs(player.x - enemy.x) < 160 && enemy.attackCooldown > 0 && enemy.attackCooldown < 0.7;
      if (attackWarning) {
        ctx.fillStyle = "#d4af37";
        ctx.strokeStyle = "#35241d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -151, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8b1e1e";
        ctx.font = "bold 12px Georgia";
        ctx.textAlign = "center";
        ctx.fillText("!", 0, -147);
      }
      ctx.save();
      ctx.scale(face, 1);
      ctx.textAlign = "center";
      ctx.fillStyle = "#f3ead8";
      ctx.font = "bold 12px Georgia";
      ctx.fillText(enemy.name, 0, -139);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChest(chest, time) {
    const pulse = 0.8 + Math.sin(time * 0.009 + chest.phase) * 0.2;
    const glow = ctx.createRadialGradient(chest.x, chest.y, 2, chest.x, chest.y, 37);
    glow.addColorStop(0, `rgba(255,217,113,${0.34 * pulse})`);
    glow.addColorStop(1, "rgba(212,175,55,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(chest.x - 40, chest.y - 40, 80, 80);
    ctx.save();
    ctx.translate(chest.x, chest.y);
    ctx.rotate(Math.max(-0.15, Math.min(0.15, chest.vx * 0.002)));
    const wood = ctx.createLinearGradient(-17, 0, 18, 0);
    wood.addColorStop(0, "#4d2d18");
    wood.addColorStop(0.5, "#9b642a");
    wood.addColorStop(1, "#4c2b16");
    ctx.fillStyle = wood;
    roundedRect(-18, -12, 36, 24, 4);
    ctx.fill();
    ctx.strokeStyle = "#332019";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = "#ffe28a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(-19, -15, 38, 8);
    ctx.fillRect(-3, -15, 6, 27);
    ctx.fillStyle = "#fff0a8";
    ctx.beginPath();
    ctx.arc(0, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f4d375";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -28, 4 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCoin(coin) {
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.scale(Math.max(0.15, Math.abs(Math.cos(coin.spin))), 1);
    const gold = ctx.createRadialGradient(-2, -3, 1, 0, 0, 9);
    gold.addColorStop(0, "#fff0a4");
    gold.addColorStop(0.4, "#dfb63e");
    gold.addColorStop(1, "#8c5c17");
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff0a4";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = "#8e5e1b";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function loop(time) {
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.035) : 0;
    lastTime = time;
    update(dt, time);
    drawWorld(time);
    screenCtx.imageSmoothingEnabled = false;
    screenCtx.clearRect(0, 0, W, H);
    screenCtx.drawImage(pixelCanvas, 0, 0, W, H);
    requestAnimationFrame(loop);
  }

  function addEnemyState() {
    enemies = guardians.filter(guardian => !defeated.has(guardian.id)).map(guardian => ({
      ...guardian,
      homeX: guardian.x,
      vx: 0,
      hp: 3,
      hurtTimer: 0,
      attackCooldown: 0.8,
      attackCount: 0,
      dead: false
    }));
    chests = guardians.filter(guardian => defeated.has(guardian.id) && !unlocked.has(guardian.id))
      .map(guardian => ({ id: guardian.id, x: guardian.x, y: GROUND - 20, vx: 0, vy: 0, phase: 0 }));
  }

  function clearControlKeys() {
    keys = Object.create(null);
    document.querySelectorAll("[data-key].is-held").forEach(button => button.classList.remove("is-held"));
  }

  function pressMovement(button) {
    const key = button.dataset.key;
    const release = () => {
      keys[key] = false;
      button.classList.remove("is-held");
    };
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      keys[key] = true;
      button.classList.add("is-held");
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  }

  document.querySelectorAll("[data-key]").forEach(pressMovement);
  document.getElementById("jump-button").addEventListener("click", jump);
  document.getElementById("attack-button").addEventListener("click", startAttack);
  document.getElementById("shield-button").addEventListener("click", startShield);
  respawnButton.addEventListener("click", () => {
    const checkpoint = checkpoints[checkpointIndex];
    player.x = Math.min(WORLD_WIDTH - 40, checkpoint.x + 70);
    player.vx = 0;
    player.z = 0;
    player.vz = 0;
    player.crouching = false;
    player.health = 100;
    player.invulnerable = 1.2;
    clearControlKeys();
    cameraX = cameraTarget();
    setMessage(`Returned to ${checkpoint.name}. Continue your quest.`, 4);
    updateHud();
    persist();
  });
  document.getElementById("reset-progress").addEventListener("click", () => {
    defeated.clear();
    unlocked.clear();
    coins = [];
    chests = [];
    particles = [];
    clearControlKeys();
    player.x = initialPosition;
    player.vx = 0;
    player.z = 0;
    player.vz = 0;
    player.crouching = false;
    player.health = 100;
    player.gold = 0;
    player.xp = 0;
    player.invulnerable = 0;
    player.attackTimer = 0;
    player.attackCooldown = 0;
    player.shieldTimer = 0;
    newestUnlockedId = "";
    lootToastTimer = 0;
    lootToast.hidden = true;
    lootToast.classList.remove("is-visible");
    codexSection.classList.remove("has-new-scroll");
    checkpointIndex = 0;
    cameraX = 0;
    addEnemyState();
    setMessage("The arena is reset. Your quest begins again.", 4);
    updateHud();
    persist();
  });
  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    updateHud();
    persist();
  });
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== undefined && event.button !== 0) return;
    startAttack();
    canvas.focus({ preventScroll: true });
  });
  window.addEventListener("keydown", event => {
    if (event.target instanceof HTMLElement && event.target.closest("button, a, input, textarea, select")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const controls = ["ArrowLeft", "ArrowRight", "ArrowUp", "a", "d", "w", "c", "e", " "];
    if (controls.includes(key)) event.preventDefault();
    if (event.repeat) return;
    if (key === "ArrowUp" || key === "w") jump();
    if (key === " ") startAttack();
    if (key === "e") startShield();
    keys[key] = true;
  });
  window.addEventListener("keyup", event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys[key] = false;
  });
  window.addEventListener("blur", () => {
    clearControlKeys();
  });

  addEnemyState();
  updateHud();
  if (unlocked.size === relics.length) setMessage("Victory! All portfolio relics are in your scroll drawer.", 0);
  else setMessage("Run right, defeat the guardians, then collect each glowing relic chest.", 0);
  requestAnimationFrame(loop);
})();
