// Grab a Glimmer page: entrances, the hero's light, the live event
// countdowns, a pocket rain to try, and copy buttons for the codes.
// Everything reads fine without it.
document.documentElement.classList.add("js");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Entrances: each section's parts rise in turn as it comes in.
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduce) {
  document.querySelectorAll("section").forEach((s) => {
    s.querySelectorAll(".reveal").forEach((el, i) => el.style.setProperty("--d", `${Math.min(i, 6) * 80}ms`));
  });
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("in"));
}

// ---------------------------------------------------------------------------
// Hero: motes of light rise over the town; the Glimmers drift with the pointer
// and the scroll. Paused off screen; off for reduced motion.
const hero = document.querySelector(".hero");
const canvas = document.querySelector(".sparks");
const ctx = canvas && canvas.getContext && canvas.getContext("2d");
const floaters = [...document.querySelectorAll(".fl")].map((el) => ({ el, depth: Number(el.dataset.depth) || 0.5 }));
let heroOn = true;
let motes = [];
let cw = 0, ch = 0;
function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = hero.clientWidth; ch = hero.clientHeight;
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  motes = Array.from({ length: Math.min(90, Math.round((cw * ch) / 16000)) }, () => mote(true));
}
function mote(anywhere) {
  return { x: Math.random() * cw, y: anywhere ? Math.random() * ch : ch + 10, r: 0.8 + Math.random() * 2.2,
    vy: 12 + Math.random() * 30, sway: 8 + Math.random() * 18, ph: Math.random() * Math.PI * 2, gold: Math.random() < 0.6 };
}
let px = 0, py = 0, tx = 0, ty = 0, last = 0;
hero.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const r = hero.getBoundingClientRect();
  tx = (e.clientX - r.left) / r.width - 0.5;
  ty = (e.clientY - r.top) / r.height - 0.5;
});
hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
function frame(now) {
  if (!heroOn || document.hidden) { last = 0; return; }
  const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
  last = now;
  px += (tx - px) * 0.06; py += (ty - py) * 0.06;
  const sy = window.scrollY;
  for (const f of floaters) {
    f.el.style.setProperty("--px", `${(-px * 46 * f.depth).toFixed(1)}px`);
    f.el.style.setProperty("--py", `${(-py * 30 * f.depth - sy * 0.35 * f.depth).toFixed(1)}px`);
  }
  ctx.clearRect(0, 0, cw, ch);
  ctx.globalCompositeOperation = "lighter";
  const t = now / 1000;
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    m.y -= m.vy * dt;
    if (m.y < -10) motes[i] = mote(false);
    const x = m.x + Math.sin(t * 0.6 + m.ph) * m.sway;
    const a = 0.35 + 0.45 * Math.sin(t * 2 + m.ph * 3) ** 2;
    const g = ctx.createRadialGradient(x, m.y, 0, x, m.y, m.r * 4);
    g.addColorStop(0, m.gold ? `rgba(255,214,110,${a})` : `rgba(255,250,235,${a})`);
    g.addColorStop(1, "rgba(255,214,110,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, m.y, m.r * 4, 0, Math.PI * 2); ctx.fill();
  }
  requestAnimationFrame(frame);
}
if (!reduce && ctx) {
  sizeCanvas();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(sizeCanvas, 150); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) requestAnimationFrame(frame); }).observe(hero);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && heroOn) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// The live countdowns: when the next event starts, in the visitor's time.
// Glimmer Rain: Saturday and Sunday 18:00 UTC for 3 minutes. Bubble Bash:
// Wednesday 22:00 UTC for 10 minutes. Small rain: :30 past every hour for 1.
const EVENTS = {
  big: { days: [6, 0], hour: 18, len: 180 * 1000, when: "Saturday and Sunday, 18:00 UTC",
    what: "Three minutes of falling Glimmers. Catch up to five, and each one is Rainlit (×2.5)." },
  bash: { days: [3], hour: 22, len: 600 * 1000, when: "Wednesday, 22:00 UTC",
    what: "Ten minutes of glowing bubbles. Pop up to four: each makes a Glimmer at home Bubbly (×2)." },
  small: { len: 60 * 1000, when: "Half past every hour",
    what: "A one-minute shower in every server, every hour. Catch up to two." },
};
let kind = "big";
function nextWeekly(now, ev) {
  for (let d = 0; d < 8; d++) {
    const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d, ev.hour, 0, 0));
    if (ev.days.includes(t.getUTCDay()) && t.getTime() + ev.len > now.getTime()) return t;
  }
  return null;
}
function nextSmall(now) {
  const t = new Date(now);
  t.setUTCMinutes(30, 0, 0);
  if (t.getTime() + EVENTS.small.len <= now.getTime()) t.setUTCHours(t.getUTCHours() + 1);
  return t;
}
function span(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d > 0) return `in ${d}d ${h}h ${m}m`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m ${String(sec).padStart(2, "0")}s`;
}
const whenEl = document.getElementById("rain-when");
const countEl = document.getElementById("rain-count");
const whatEl = document.getElementById("rain-what");
const fmt = new Intl.DateTimeFormat(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" });
function tick() {
  const now = new Date();
  const ev = EVENTS[kind];
  const t = kind === "small" ? nextSmall(now) : nextWeekly(now, ev);
  if (!t) return;
  const on = now >= t && now < new Date(t.getTime() + ev.len);
  countEl.textContent = on ? (kind === "bash" ? "Bubbles now!" : "Falling now!") : span(t - now);
  whenEl.textContent = `${fmt.format(t)}, your time`;
}
document.querySelectorAll(".rain-seg button").forEach((b) => {
  b.addEventListener("click", () => {
    kind = b.dataset.kind;
    document.querySelectorAll(".rain-seg button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    whatEl.textContent = EVENTS[kind].what;
    tick();
  });
});
tick();
setInterval(tick, 1000);

// ---------------------------------------------------------------------------
// Codes: one tap copies the code.
document.querySelectorAll(".copy").forEach((b) => {
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.code);
      b.textContent = "Copied!";
      b.classList.add("done");
      setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, 1800);
    } catch {
      b.textContent = b.dataset.code;
    }
  });
});

// ---------------------------------------------------------------------------
// Make it rain: a pocket Glimmer Rain. Like the real one, you can catch five.
// Earnings are the game's own: what each Glimmer makes a second on a pedestal.
const KINDS = [
  { img: "kitten", name: "Ember Kitten", rate: 40, w: 34 },
  { img: "fox", name: "Sky Fox", rate: 120, w: 30 },
  { img: "stag", name: "Aurora Stag", rate: 25000, w: 18 },
  { img: "lion", name: "Starlion", rate: 500000, w: 10 },
  { img: "phoenix", name: "Dawn Phoenix", rate: 3000000, w: 5 },
  { img: "dragon", name: "Cloud Dragon", rate: 5000000, w: 3 },
];
const RAINLIT = 2.5;
const MAX_CATCH = 5;
const tryBtn = document.getElementById("rain-try");
const scoreEl = document.getElementById("rain-score");
function money(n) {
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${+(n / 1e3).toFixed(1)}K`;
  return `$${n}`;
}
function pickKind() {
  let r = Math.random() * KINDS.reduce((s, k) => s + k.w, 0);
  for (const k of KINDS) { if ((r -= k.w) < 0) return k; }
  return KINDS[0];
}
let raining = false;
function makeItRain() {
  if (raining) return;
  raining = true;
  tryBtn.disabled = true;
  let caught = 0, total = 0, best = null;
  scoreEl.textContent = "It's raining! Tap the Glimmers.";
  const layer = document.createElement("div");
  layer.className = "rain-layer";
  document.body.append(layer);
  const drops = new Set();
  const W = window.innerWidth, H = window.innerHeight;
  const size = W < 640 ? 84 : 112;
  const COUNT = W < 640 ? 14 : 20;
  const SPAN = 6000;
  let spawned = 0;
  const start = performance.now();
  let lastT = start;

  function spawn() {
    const k = pickKind();
    const lit = Math.random() < 0.15;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "drop" + (lit ? " rainlit" : "");
    el.style.setProperty("--w", `${size}px`);
    el.setAttribute("aria-label", `Catch the ${lit ? "Rainlit " : ""}${k.name}`);
    const img = new Image();
    img.src = `media/hero-${k.img}.webp`; img.alt = "";
    el.append(img);
    const d = {
      el, k, lit,
      x: size * 0.2 + ((spawned * 0.618 + Math.random() * 0.15) % 1) * (W - size * 1.4),
      y: reduce ? size + Math.random() * (H - size * 3) : -size * 1.6,
      vy: reduce ? 0 : 70 + Math.random() * 90,
      sway: 16 + Math.random() * 30, ph: Math.random() * 6.28,
      rot: (Math.random() - 0.5) * 24, born: performance.now(),
    };
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); catchIt(d); });
    el.addEventListener("click", () => catchIt(d));
    if (reduce) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" });
    layer.append(el);
    drops.add(d);
    place(d, performance.now());
  }
  function place(d, now) {
    const t = (now - d.born) / 1000;
    const x = d.x + (reduce ? 0 : Math.sin(t * 1.4 + d.ph) * d.sway);
    const r = reduce ? 0 : Math.sin(t * 1.1 + d.ph) * d.rot;
    d.cx = x + size / 2; d.cy = d.y + size / 2;
    d.el.style.transform = `translate(${x.toFixed(1)}px, ${d.y.toFixed(1)}px) rotate(${r.toFixed(1)}deg)`;
  }
  function burst(x, y, label) {
    const tag = document.createElement("span");
    tag.className = "pop nums"; tag.textContent = label;
    layer.append(tag);
    tag.animate(
      [{ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(0.6)`, opacity: 0 },
       { transform: `translate(${x}px, ${y - 30}px) translate(-50%, -50%) scale(1.1)`, opacity: 1, offset: 0.25 },
       { transform: `translate(${x}px, ${y - 90}px) translate(-50%, -50%) scale(1)`, opacity: 0 }],
      { duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ).onfinish = () => tag.remove();
    if (reduce) return;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      layer.append(s);
      const a = (i / 12) * Math.PI * 2, dist = 50 + Math.random() * 50;
      s.animate(
        [{ transform: `translate(${x - 5}px, ${y - 5}px) scale(1)`, opacity: 1 },
         { transform: `translate(${x - 5 + Math.cos(a) * dist}px, ${y - 5 + Math.sin(a) * dist}px) scale(0.2)`, opacity: 0 }],
        { duration: 600 + Math.random() * 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      ).onfinish = () => s.remove();
    }
  }
  function catchIt(d) {
    if (!drops.has(d) || caught >= MAX_CATCH) return;
    drops.delete(d);
    caught++;
    const rate = d.k.rate * (d.lit ? RAINLIT : 1);
    total += rate;
    if (!best || rate > best.rate) best = { name: (d.lit ? "Rainlit " : "") + d.k.name, rate };
    burst(d.cx, d.cy, `+${money(rate)}/s`);
    d.el.style.pointerEvents = "none";
    d.el.animate([{ opacity: 1, scale: "1" }, { opacity: 0, scale: "1.5" }], { duration: 260, easing: "ease-out", fill: "forwards" }).onfinish = () => d.el.remove();
    scoreEl.innerHTML = `Caught <b>${caught} of ${MAX_CATCH}</b>, earning <b>${money(total)}/s</b>`;
    if (caught >= MAX_CATCH) finish();
  }
  function finish() {
    for (const d of drops) {
      d.el.style.pointerEvents = "none";
      d.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
    }
    drops.clear();
    setTimeout(() => {
      layer.remove();
      raining = false;
      tryBtn.disabled = false;
      tryBtn.textContent = "Make it rain again";
      if (caught === MAX_CATCH) scoreEl.innerHTML = `Five caught, the most a rain allows! <b>${money(total)}/s</b>, best a ${best.name}.`;
      else if (caught) scoreEl.innerHTML = `You caught <b>${caught}</b>, earning <b>${money(total)}/s</b>. Best: ${best.name}.`;
      else scoreEl.textContent = "None caught this time. They're quick!";
    }, 450);
  }
  function step(now) {
    if (!raining) return;
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    while (spawned < COUNT && now - start >= (spawned / COUNT) * SPAN) { spawn(); spawned++; }
    for (const d of drops) {
      d.y += d.vy * dt;
      if (reduce ? now - d.born > 4500 : d.y > H + size) {
        drops.delete(d);
        if (reduce) d.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).onfinish = () => d.el.remove();
        else d.el.remove();
        continue;
      }
      place(d, now);
    }
    if (spawned >= COUNT && drops.size === 0 && caught < MAX_CATCH) { finish(); return; }
    if (caught < MAX_CATCH) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
if (tryBtn) tryBtn.addEventListener("click", makeItRain);
