const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const gameArea = document.getElementById("game");
const startScreen = document.getElementById("startScreen");
const endScreen = document.getElementById("endScreen");
const scoreEl = document.getElementById("score");
const missedEl = document.getElementById("missed");

let width = 0, height = 0, running = false, lastTime = 0, spawnTimer = 0;
let score = 0, missed = 0;
let keys = {}, meteors = [], bullets = [], particles = [], stars = [];
const plane = { x: 0, y: 0, w: 58, h: 72, speed: 430 };

function resize() {
  const rect = gameArea.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  plane.y = height - 94;
  plane.x = Math.max(plane.w, Math.min(width - plane.w, plane.x || width / 2));
  if (!stars.length) createStars();
}

function createStars() {
  stars = Array.from({ length: 100 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 1.2 + .2,
    a: Math.random() * .55 + .15
  }));
}

function resetGame() {
  score = 0; missed = 0; meteors = []; bullets = []; particles = [];
  spawnTimer = 0; plane.x = width / 2; plane.y = height - 94;
  scoreEl.textContent = "0"; missedEl.textContent = "0";
  running = true; lastTime = performance.now();
  endScreen.classList.add("hidden");
  startScreen.classList.add("hidden");
  requestAnimationFrame(loop);
}

function spawnMeteor() {
  const r = 20 + Math.random() * 20;
  meteors.push({
    x: r + Math.random() * (width - r * 2),
    y: -r,
    r,
    vy: 75 + Math.random() * 85 + Math.min(score * 2, 100),
    vx: (Math.random() - .5) * 35,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - .5) * 1.6,
    hp: 1
  });
}

function shoot() {
  if (!running) return;
  bullets.push({ x: plane.x, y: plane.y - 38, vy: -620, r: 3 });
}

function burst(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 180;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .5, maxLife: 1, color, r: 1 + Math.random() * 3 });
  }
}

function endGame(won) {
  running = false;
  document.getElementById("endIcon").textContent = won ? "★" : "×";
  document.getElementById("endEyebrow").textContent = won ? "МИССИЯ ОРЫНДАЛДЫ" : "МИССИЯ СӘТСІЗ";
  document.getElementById("endTitle").textContent = won ? "Жеңіс!" : "Ойын аяқталды";
  document.getElementById("endText").innerHTML = won
    ? `Сіз 50 метеоритті атып түсіріп, ұшақты құтқардыңыз!<br>Ұпай: <strong>${score}</strong>`
    : `Жерге 10 метеорит жарылып түсті.<br>Ұпай: <strong>${score}</strong>`;
  endScreen.classList.remove("hidden");
}

function update(dt) {
  if (keys.ArrowLeft || keys.KeyA) plane.x -= plane.speed * dt;
  if (keys.ArrowRight || keys.KeyD) plane.x += plane.speed * dt;
  plane.x = Math.max(35, Math.min(width - 35, plane.x));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnMeteor();
    spawnTimer = Math.max(.28, 1.05 - score * .008);
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y += bullets[i].vy * dt;
    if (bullets[i].y < -20) bullets.splice(i, 1);
  }

  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += m.vx * dt; m.y += m.vy * dt; m.rotation += m.spin * dt;

    if (m.x < m.r || m.x > width - m.r) m.vx *= -1;

    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      const dx = m.x - b.x, dy = m.y - b.y;
      if (dx * dx + dy * dy < (m.r + b.r) ** 2) {
        bullets.splice(j, 1); meteors.splice(i, 1);
        score++; scoreEl.textContent = score;
        burst(m.x, m.y, "#ffad55", 22);
        if (score >= 50) endGame(true);
        break;
      }
    }

    if (m.y - m.r > height) {
      meteors.splice(i, 1);
      missed++; missedEl.textContent = missed;
      burst(m.x, height - 12, "#ff5f48", 28);
      if (missed >= 10) endGame(false);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= .98; p.vy *= .98;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawBackground() {
  ctx.fillStyle = "#071521";
  ctx.fillRect(0, 0, width, height);
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = "#bcecff";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const glow = ctx.createRadialGradient(width / 2, height + 20, 20, width / 2, height + 20, width * .55);
  glow.addColorStop(0, "rgba(73, 167, 190, .18)");
  glow.addColorStop(1, "rgba(73, 167, 190, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

function drawPlane() {
  ctx.save();
  ctx.translate(plane.x, plane.y);
  ctx.shadowColor = "#50e6ff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#c6edf5";
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(10, 8);
  ctx.lineTo(31, 25);
  ctx.lineTo(31, 32);
  ctx.lineTo(7, 23);
  ctx.lineTo(5, 35);
  ctx.lineTo(-5, 35);
  ctx.lineTo(-7, 23);
  ctx.lineTo(-31, 32);
  ctx.lineTo(-31, 25);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#50b9d1";
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(7, 12); ctx.lineTo(-7, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff9d52";
  ctx.beginPath(); ctx.moveTo(-5, 32); ctx.lineTo(0, 46); ctx.lineTo(5, 32); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawMeteor(m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rotation);
  ctx.shadowColor = "#ff8b48"; ctx.shadowBlur = 15;
  ctx.fillStyle = "#7d4a35";
  ctx.beginPath();
  const pts = 11;
  for (let i = 0; i < pts; i++) {
    const a = i / pts * Math.PI * 2;
    const rr = m.r * (.72 + Math.sin(i * 2.7) * .16);
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a86240";
  ctx.beginPath(); ctx.arc(-m.r*.22, -m.r*.12, m.r*.24, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#55382f";
  ctx.beginPath(); ctx.arc(m.r*.28, m.r*.18, m.r*.12, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}

function draw() {
  drawBackground();
  for (const b of bullets) {
    ctx.shadowColor = "#50e6ff"; ctx.shadowBlur = 12;
    ctx.fillStyle = "#d5fbff";
    ctx.fillRect(b.x - 2, b.y - 9, 4, 18);
  }
  ctx.shadowBlur = 0;
  for (const m of meteors) drawMeteor(m);
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (running) drawPlane();
}

function loop(now) {
  if (!running) { draw(); return; }
  const dt = Math.min((now - lastTime) / 1000, .033);
  lastTime = now;
  update(dt);
  draw();
  if (running) requestAnimationFrame(loop);
  else draw();
}

window.addEventListener("resize", resize);
window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Space") shoot();
});
window.addEventListener("keyup", e => { keys[e.code] = false; });
gameArea.addEventListener("mousemove", e => {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  plane.x = e.clientX - rect.left;
});
gameArea.addEventListener("touchmove", e => {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  plane.x = e.touches[0].clientX - rect.left;
  e.preventDefault();
}, { passive: false });
gameArea.addEventListener("pointerdown", e => {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  plane.x = e.clientX - rect.left;
  shoot();
});

document.getElementById("startButton").addEventListener("click", resetGame);
document.getElementById("restartButton").addEventListener("click", resetGame);

resize();
draw();
