// Art for the "Why Genie OS?" slider. One canvas per slide, drawn in the same
// language as the Genie orb: soft light added on dark. Only the slide that is
// on screen animates. Each scene sits centred on its slide's .slide-art box.

const TAU = Math.PI * 2;
const C = {
  teal: [34, 211, 238],
  sky: [56, 189, 248],
  indigo: [129, 140, 248],
  violet: [168, 85, 247],
  gold: [239, 183, 67],
  white: [242, 246, 255],
  dust: [150, 165, 225],
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp01(a).toFixed(3)})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ease = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));

function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-rendered soft dots, one per (rounded) colour.
const sprites = new Map();
function sprite(c) {
  const q = [c[0] >> 3 << 3, c[1] >> 3 << 3, c[2] >> 3 << 3];
  const key = q.join();
  let s = sprites.get(key);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(q, 1));
    gr.addColorStop(0.2, rgba(q, 0.5));
    gr.addColorStop(0.5, rgba(q, 0.12));
    gr.addColorStop(1, rgba(q, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    sprites.set(key, s);
  }
  return s;
}

function glow(ctx, c, x, y, d, a) {
  if (a <= 0.004 || d <= 0.5) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(sprite(c), x - d / 2, y - d / 2, d, d);
  ctx.globalAlpha = 1;
}

// Smooth closed curve through points, via midpoints.
function closedPath(ctx, xs, ys, n) {
  ctx.beginPath();
  ctx.moveTo((xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2);
  for (let j = 1; j <= n; j++) {
    const k = j % n, m = (j + 1) % n;
    ctx.quadraticCurveTo(xs[k], ys[k], (xs[k] + xs[m]) / 2, (ys[k] + ys[m]) / 2);
  }
  ctx.closePath();
}

// The Genie orb, as on the device: three wobbling blobs, a halo and a bright core.
const OP = 64;
const ox = new Float32Array(OP), oy = new Float32Array(OP);
function orb(ctx, cx, cy, r, t, energy, level, cols) {
  glow(ctx, cols[0], cx, cy, r * 6, 0.3);
  for (let i = 0; i < 3; i++) {
    const bx = cx + Math.sin(t * 0.7 + i * 2.1) * r * 0.09;
    const by = cy + Math.cos(t * 0.55 + i * 1.7) * r * 0.09;
    const br = r * (1 - i * 0.06);
    for (let j = 0; j < OP; j++) {
      const a = (j / OP) * TAU;
      const n = Math.sin(3 * a + t * 1.3 + i * 2.1) * 0.5
        + Math.sin(5 * a - t * 1.9 + i * 1.3) * 0.3
        + Math.sin(2 * a + t * 0.7 + i * 3.7) * 0.35
        + Math.sin(7 * a + t * 4 + i) * level * 0.5;
      const rr = br * (1 + energy * n);
      ox[j] = bx + Math.cos(a) * rr;
      oy[j] = by + Math.sin(a) * rr;
    }
    closedPath(ctx, ox, oy, OP);
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 1.25);
    g.addColorStop(0, rgba(cols[i], 0.65));
    g.addColorStop(0.6, rgba(cols[i], 0.39));
    g.addColorStop(1, rgba(cols[i], 0));
    ctx.fillStyle = g;
    ctx.fill();
  }
  const a = Math.min(1, 0.32 + 0.35 * level);
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.5);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(0.4, `rgba(224,231,255,${0.4 * a})`);
  g.addColorStop(1, 'rgba(224,231,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.5, 0, TAU);
  ctx.fill();
}

/* ---------- 1. Curiosity loop ----------
   A tilted disc of dim points (things Genie doesn't know yet) turns around the
   orb. A spark leaves the orb (a question), lights a point (it learns), and a
   gold spark returns (the answer). What it learns joins a constellation; the
   oldest memories slowly fade so the loop never ends. */
function curiosity() {
  const rand = rng(11);
  const N = 460, MAX_KNOWN = 34, TILT = 0.6, F = 3.2, LINK = 0.42;
  const sinT = Math.sin(TILT), cosT = Math.cos(TILT);
  const palette = [C.teal, C.sky, C.indigo, C.gold, C.teal, C.violet, C.sky];

  const P = [];
  for (let i = 0; i < N; i++) {
    const r = 0.22 + 0.78 * Math.pow(rand(), 0.8);
    const g = (rand() + rand() + rand() - 1.5) / 1.5;
    P.push({
      r, th: rand() * TAU,
      y: g * 0.2 * (1.2 - r),
      size: 0.6 + rand() * rand() * 2.4,
      col: palette[(rand() * palette.length) | 0],
      tw: rand() * TAU,
      k: 0, target: 0, busy: false,
      x: 0, sy: 0, z: 0, s: 1,
    });
  }
  const known = [], links = [], sparks = [], rings = [];
  let t = 0, nextAsk = 0.4, kick = 0, R = 1, cx = 0, cy = 0;

  function project(view) {
    R = view.size * 0.5;
    cx = view.cx;
    cy = view.cy;
    for (const p of P) {
      const x3 = p.r * Math.cos(p.th), z3 = p.r * Math.sin(p.th);
      const z = z3 * cosT + p.y * sinT;
      const s = F / (F + z);
      p.x = cx + x3 * R * s;
      p.sy = cy + (p.y * cosT - z3 * sinT) * R * s;
      p.z = z;
      p.s = s;
    }
  }

  function dist(a, b) {
    const dx = a.r * Math.cos(a.th) - b.r * Math.cos(b.th);
    const dz = a.r * Math.sin(a.th) - b.r * Math.sin(b.th);
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  const coreR = () => R * 0.1 * (1 + 0.16 * kick + 0.03 * Math.sin(t * 1.3));
  const end = (i) => (i < 0 ? [cx, cy] : [P[i].x, P[i].sy]);

  function bez(sp, u) {
    const [x0, y0] = end(sp.from), [x2, y2] = end(sp.to);
    const dx = x2 - x0, dy = y2 - y0;
    const qx = (x0 + x2) / 2 - dy * 0.3 * sp.bend, qy = (y0 + y2) / 2 + dx * 0.3 * sp.bend;
    const v = 1 - u;
    return [v * v * x0 + 2 * v * u * qx + u * u * x2, v * v * y0 + 2 * v * u * qy + u * u * y2];
  }

  function ask() {
    const pool = [];
    for (let i = 0; i < N; i++) {
      const p = P[i];
      if (!p.busy && p.target === 0 && p.k < 0.05 && p.z < 0.25 && p.r > 0.34) pool.push(i);
    }
    if (!pool.length) return;
    // Mostly ask about things close to what it already knows, so clusters grow.
    let choices = pool;
    if (known.length && rand() < 0.7) {
      const seed = P[known[(rand() * known.length) | 0]];
      const close = pool.filter((i) => dist(P[i], seed) < LINK * 0.8);
      if (close.length) choices = close;
    }
    const i = choices[(rand() * choices.length) | 0];
    P[i].busy = true;
    sparks.push({ from: -1, to: i, u: 0, dur: 1.05, col: C.sky, bend: rand() < 0.5 ? -1 : 1, back: false });
  }

  function learn(i) {
    const p = P[i];
    p.target = 1;
    p.busy = false;
    rings.push({ at: i, age: 0, life: 1.1, col: p.col });
    known
      .map((j) => [dist(p, P[j]), j])
      .filter(([d]) => d < LINK)
      .sort((a, b) => a[0] - b[0])
      .slice(0, 2)
      .forEach(([, j]) => links.push({ a: i, b: j, grow: 0 }));
    known.push(i);
    if (known.length > MAX_KNOWN) P[known.shift()].target = 0;
  }

  function update(dt, view) {
    t += dt;
    for (const p of P) {
      p.th += 0.05 * dt;
      p.k = ease(p.k, p.target, dt, p.target ? 2.4 : 0.45);
    }
    project(view);

    nextAsk -= dt;
    if (nextAsk <= 0) {
      if (sparks.length < 3) ask();
      nextAsk = 0.85 + rand() * 0.9;
    }
    for (let n = sparks.length - 1; n >= 0; n--) {
      const sp = sparks[n];
      sp.u += dt / sp.dur;
      if (sp.u < 1) continue;
      sparks.splice(n, 1);
      if (!sp.back) {
        learn(sp.to);
        sparks.push({ from: sp.to, to: -1, u: 0, dur: 0.9, col: C.gold, bend: -sp.bend, back: true });
      } else {
        kick = 1;
        rings.push({ at: -1, age: 0, life: 1.4, col: C.sky });
      }
    }
    for (let n = rings.length - 1; n >= 0; n--) {
      rings[n].age += dt;
      if (rings[n].age >= rings[n].life) rings.splice(n, 1);
    }
    for (let n = links.length - 1; n >= 0; n--) {
      const l = links[n];
      l.grow = Math.min(1, l.grow + dt * 1.5);
      const a = P[l.a], b = P[l.b];
      if ((a.target === 0 && a.k < 0.03) || (b.target === 0 && b.k < 0.03)) links.splice(n, 1);
    }
    kick = ease(kick, 0, dt, 2.2);
  }

  function drawPoints(ctx, back) {
    for (const p of P) {
      if ((p.z > 0) !== back) continue;
      const near = clamp01(0.5 - p.z * 0.6);
      const sz = p.size * p.s;
      const tw = 0.75 + 0.25 * Math.sin(t * 1.7 + p.tw);
      glow(ctx, C.dust, p.x, p.sy, sz * 6.5, (0.3 + 0.6 * near) * (1 - p.k) * tw);
      if (p.k > 0.01) {
        glow(ctx, p.col, p.x, p.sy, (26 + 18 * p.k) * p.s, 0.9 * p.k * tw);
        glow(ctx, C.white, p.x, p.sy, 6 * p.s, p.k);
      }
    }
  }

  function draw(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, C.indigo, cx, cy, R * 2.6, 0.24);
    glow(ctx, C.violet, cx, cy - R * 0.1, R * 1.6, 0.08);

    // Faint orbit guides.
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(160,175,255,0.06)';
    for (const gr of [0.5, 0.95]) {
      ctx.beginPath();
      for (let j = 0; j <= 120; j++) {
        const a = (j / 120) * TAU;
        const x3 = gr * Math.cos(a), z3 = gr * Math.sin(a);
        const s = F / (F + z3 * cosT);
        const x = cx + x3 * R * s, y = cy - z3 * sinT * R * s;
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // Constellation threads.
    for (const l of links) {
      const a = P[l.a], b = P[l.b];
      const k = Math.min(a.k, b.k);
      if (k < 0.02) continue;
      ctx.strokeStyle = rgba(mix(a.col, b.col, 0.5), 0.38 * k);
      ctx.beginPath();
      ctx.moveTo(a.x, a.sy);
      ctx.lineTo(a.x + (b.x - a.x) * l.grow, a.sy + (b.sy - a.sy) * l.grow);
      ctx.stroke();
    }

    drawPoints(ctx, true);
    orb(ctx, cx, cy, coreR(), t * 1.1, 0.06 + kick * 0.1, kick * 0.7, [C.sky, C.teal, C.indigo]);
    drawPoints(ctx, false);

    // Sparks with tails.
    for (const sp of sparks) {
      for (let k = 16; k >= 1; k--) {
        const u = sp.u - k * 0.013;
        if (u < 0) continue;
        const [x, y] = bez(sp, u);
        const f = 1 - k / 17;
        glow(ctx, sp.col, x, y, 4 + 14 * f, 0.5 * f);
      }
      const [hx, hy] = bez(sp, sp.u);
      glow(ctx, sp.col, hx, hy, 26, 0.7);
      glow(ctx, C.white, hx, hy, 9, 1);
    }

    // Rings: a point lighting up, or the orb taking in an answer.
    ctx.lineWidth = 1.4;
    for (const g of rings) {
      const p = g.age / g.life, e = 1 - (1 - p) ** 3, a = (1 - p) ** 2;
      let x, y, r;
      if (g.at < 0) { x = cx; y = cy; r = coreR() * (1.1 + 2.4 * e); }
      else { x = P[g.at].x; y = P[g.at].sy; r = 2 + 26 * e * P[g.at].s; }
      ctx.strokeStyle = rgba(g.col, 0.75 * a);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Start with a few memories already in place.
  function warm(view) {
    for (let i = 0; i < 660; i++) update(1 / 30, view);
  }

  return { update, draw, warm };
}

/* ---------- 2. Voice and gestures ----------
   The orb inside rings of sound. It cycles through three ways to talk to Genie:
   speech (the rings ripple with the voice), a nod (two dips, then a gold
   confirmation) and a back tap (two shockwaves, then a gold confirmation). */
function voiceGesture(slide) {
  const MODES = [['voice', 4.6], ['nod', 3.0], ['tap', 2.8]];
  const chips = slide.querySelectorAll('[data-mode]');
  const RING_COLS = [C.sky, C.teal, C.indigo, C.violet];
  const N = 120;
  const xs = new Float32Array(N), ys = new Float32Array(N);
  const trail = [];
  const shocks = [];

  let mi = 0, mt = 0, t = 0, clock = 0;
  let level = 0, jolt = 0, gold = 0, dip = 0, taps = 0, confirmed = false;

  const mic = (u) => {
    const phrase = Math.max(0, Math.sin(u * 0.9) + 0.45);
    const syllable = Math.abs(Math.sin(u * 7.3) * Math.sin(u * 2.3 + 1));
    return Math.min(1, phrase * syllable);
  };

  function setMode(i) {
    mi = i;
    mt = 0;
    taps = 0;
    confirmed = false;
    chips.forEach((c) => c.classList.toggle('is-on', c.dataset.mode === MODES[i][0]));
  }
  setMode(0);

  function update(dt, view) {
    t += dt;
    mt += dt;
    clock += dt;
    if (mt >= MODES[mi][1]) setMode((mi + 1) % MODES.length);
    const mode = MODES[mi][0];
    const S = view.size;

    const speaking = mode === 'voice' && mt > 0.25 && mt < MODES[0][1] - 0.5;
    level = ease(level, speaking ? mic(clock) : 0, dt, 12);

    let targetDip = 0;
    if (mode === 'nod' && mt < 1.6) {
      const u = (mt % 0.8) / 0.8;
      targetDip = Math.sin(u * Math.PI) ** 2 * S * 0.08;
    }
    dip = ease(dip, targetDip, dt, 18);

    if (mode === 'tap') {
      const at = [0.35, 0.6];
      while (taps < 2 && mt >= at[taps]) {
        taps++;
        jolt = 1;
        shocks.push({ age: 0, life: 0.85, col: C.white, to: 4.6, w: 2 });
      }
    }

    const confirmAt = mode === 'nod' ? 1.75 : mode === 'tap' ? 1.15 : Infinity;
    if (!confirmed && mt >= confirmAt) {
      confirmed = true;
      shocks.push({ age: 0, life: 1.4, col: C.gold, to: 3.8, w: 2.6 });
    }
    gold = ease(gold, confirmed && mt < confirmAt + 0.9 ? 1 : 0, dt, 5);
    jolt = ease(jolt, 0, dt, 4);

    trail.unshift(dip);
    if (trail.length > 14) trail.pop();
    for (let n = shocks.length - 1; n >= 0; n--) {
      shocks[n].age += dt;
      if (shocks[n].age >= shocks[n].life) shocks.splice(n, 1);
    }
  }

  function draw(ctx, view) {
    const S = view.size, cx = view.cx, cy = view.cy + dip;
    const ro = S * 0.115 * (1 + 0.18 * level + 0.06 * jolt);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, mix(C.indigo, C.gold, gold * 0.6), view.cx, view.cy, S * 1.5, 0.22 + 0.06 * gold);

    // Echoes of the orb while it nods.
    for (let k = 3; k < trail.length; k += 2) {
      const off = Math.abs(trail[k] - dip);
      glow(ctx, C.sky, cx, view.cy + trail[k], ro * 3, 0.12 * Math.min(1, off / (S * 0.02)) * (1 - k / trail.length));
    }

    // Rings of sound: organic loops with sweeps of light that turn around them.
    for (let k = 0; k < 4; k++) {
      const base = S * (0.2 + k * 0.052) * (1 + 0.04 * level);
      const amp = 0.03 + level * (0.12 - k * 0.015) + jolt * 0.05;
      for (let j = 0; j < N; j++) {
        const a = (j / N) * TAU;
        const n = Math.sin(3 * a + t * (1.1 + k * 0.3) + k * 1.7) * 0.5
          + Math.sin(2 * a - t * (0.7 + k * 0.15) + k * 2.9) * 0.45
          + Math.sin(5 * a - t * (1.7 - k * 0.2) + k) * 0.3
          + Math.sin(9 * a + t * 3.1 + k * 2.3) * 0.4 * level
          + Math.sin(16 * a - t * 7) * jolt * 0.6;
        const rr = base * (1 + amp * n);
        xs[j] = cx + Math.cos(a) * rr;
        ys[j] = cy + Math.sin(a) * rr;
      }
      closedPath(ctx, xs, ys, N);
      const col = mix(RING_COLS[k], C.gold, gold);
      const peak = 1 - k * 0.1;
      let stroke = rgba(col, peak * 0.6);
      if (ctx.createConicGradient) {
        const rot = t * (0.35 + k * 0.12) * (k % 2 ? -1 : 1) + k * 1.3;
        const g = ctx.createConicGradient(rot, cx, cy);
        g.addColorStop(0, rgba(col, peak * 0.12));
        g.addColorStop(0.22, rgba(col, peak));
        g.addColorStop(0.5, rgba(col, peak * 0.1));
        g.addColorStop(0.74, rgba(col, peak * 0.7));
        g.addColorStop(1, rgba(col, peak * 0.12));
        stroke = g;
      }
      ctx.strokeStyle = stroke;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    glow(ctx, C.gold, cx, cy, ro * 8, 0.32 * gold);
    orb(ctx, cx, cy, ro, t * 1.4, 0.06 + level * 0.09 + jolt * 0.08, level * 0.45,
      [mix(C.sky, C.gold, gold * 0.5), C.teal, C.indigo]);

    // Shockwaves from a tap, and the gold confirmation.
    for (const sh of shocks) {
      const p = sh.age / sh.life, e = 1 - (1 - p) ** 3, a = (1 - p) ** 2;
      ctx.strokeStyle = rgba(sh.col, 0.85 * a);
      ctx.lineWidth = sh.w * (1 - p) + 0.6;
      ctx.beginPath();
      ctx.arc(cx, cy, ro * (1.05 + (sh.to - 1.05) * e), 0, TAU);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  return { update, draw };
}

/* ---------- 3. Replies for you ----------
   Messages from different people drift in and are drawn into the orb. Replies
   grow out of it, type, and stack into a thread. Every third reply is one Genie
   isn't cleared to send on its own: it waits, outlined in gold, for your OK. */

function bubblePath(ctx, x, y, w, h, tail) {
  const r = h / 2, s = Math.min(r, h * 0.16);
  const br = tail === 'br' ? s : r, bl = tail === 'bl' ? s : r;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function bars(ctx, x, y, w, h, two, reveal, fill) {
  const pad = h * 0.36, bh = Math.max(1.5, h * 0.12), inner = (w - pad * 2) * reveal;
  ctx.fillStyle = fill;
  if (two) {
    ctx.fillRect(x + pad, y + h * 0.32 - bh / 2, inner * 0.92, bh);
    ctx.fillRect(x + pad, y + h * 0.66 - bh / 2, inner * 0.55, bh);
  } else {
    ctx.fillRect(x + pad, y + h / 2 - bh / 2, inner * 0.8, bh);
  }
}

function autoReply() {
  const rand = rng(5);
  const PEOPLE = [C.indigo, C.violet, C.gold, C.sky];
  const incoming = [], thread = [], rings = [];
  let t = 0, next = 0.2, kick = 0, count = 0, typing = 0;
  const X_SLOT = 0.16, BH = 0.088;

  function update(dt) {
    t += dt;
    next -= dt;
    if (next <= 0) {
      const ang = Math.PI * (0.72 + rand() * 0.56);
      incoming.push({
        age: 0, life: 2.6,
        x0: Math.cos(ang) * 0.34 - 0.04, y0: Math.sin(ang) * 0.42, bend: (rand() - 0.5) * 0.3,
        w: 0.17 + rand() * 0.08, two: rand() < 0.6, who: PEOPLE[(rand() * PEOPLE.length) | 0],
      });
      next = 2.2 + rand() * 0.8;
    }
    for (let n = incoming.length - 1; n >= 0; n--) {
      const m = incoming[n];
      m.age += dt;
      if (m.age < m.life) continue;
      incoming.splice(n, 1);
      kick = 1;
      rings.push({ age: 0, life: 1.1 });
      count++;
      thread.unshift({ age: -0.35, w: 0.17 + rand() * 0.1, two: rand() < 0.5, held: count % 3 === 0, y: 0.17 });
      if (thread.length > 5) thread.pop();
    }
    typing = 0;
    thread.forEach((r, i) => {
      r.age += dt;
      r.y = ease(r.y, 0.17 - i * 0.125, dt, 6);
      if (r.age > 0.6 && r.age < 1.6) typing = 1;
    });
    for (let n = rings.length - 1; n >= 0; n--) {
      rings[n].age += dt;
      if (rings[n].age >= rings[n].life) rings.splice(n, 1);
    }
    kick = ease(kick, 0, dt, 2.5);
  }

  function draw(ctx, view) {
    const S = view.size, cx = view.cx, cy = view.cy;
    const h0 = BH * S;
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, C.indigo, cx, cy, S * 1.5, 0.2);

    // Incoming messages, drifting and then drawn in.
    for (const m of incoming) {
      const p = m.age / m.life;
      const e = p < 0.6 ? 0.35 * (p / 0.6) : 0.35 + 0.65 * ((p - 0.6) / 0.4) ** 2;
      const qx = m.x0 * 0.45, qy = m.y0 + m.bend * 0.3, v = 1 - e;
      const bx = cx + (v * v * m.x0 + 2 * v * e * qx) * S;
      const by = cy + (v * v * m.y0 + 2 * v * e * qy) * S;
      const sc = 1 - 0.85 * Math.max(0, (p - 0.55) / 0.45) ** 1.4;
      const a = Math.min(1, p / 0.12) * (1 - Math.max(0, (p - 0.86) / 0.14));
      const w = m.w * S * sc, h = h0 * sc, x = bx - w / 2, y = by - h / 2;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, m.who, bx, by, w * 1.6, 0.28 * a);
      ctx.globalCompositeOperation = 'source-over';
      bubblePath(ctx, x, y, w, h, 'bl');
      ctx.fillStyle = `rgba(200,210,255,${0.14 * a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.4 * a})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      bars(ctx, x, y, w, h, m.two, 1, `rgba(255,255,255,${0.62 * a})`);
      ctx.fillStyle = rgba(m.who, 0.95 * a);
      ctx.beginPath();
      ctx.arc(x - h * 0.62, y + h * 0.62, h * 0.32, 0, TAU);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    const ro = S * 0.1 * (1 + 0.14 * kick + 0.03 * Math.sin(t * 1.3));
    orb(ctx, cx, cy, ro, t * 1.3, 0.06 + kick * 0.08, typing * (0.3 + 0.2 * Math.sin(t * 9)), [C.sky, C.teal, C.indigo]);
    ctx.lineWidth = 1.4;
    for (const g of rings) {
      const p = g.age / g.life, e = 1 - (1 - p) ** 3;
      ctx.strokeStyle = rgba(C.sky, 0.7 * (1 - p) ** 2);
      ctx.beginPath();
      ctx.arc(cx, cy, ro * (1.1 + 2.2 * e), 0, TAU);
      ctx.stroke();
    }

    // Replies: grow out of the orb, type, then settle into the thread.
    thread.forEach((r, i) => {
      if (r.age < 0) return;
      const g = clamp01(r.age / 0.6);
      const eg = 1 + 2.2 * (g - 1) ** 3 + 1.2 * (g - 1) ** 2;
      const a = clamp01(1 - (i - 2.6) * 0.7) * clamp01(g * 3);
      const sc = 0.25 + 0.75 * eg;
      const w = r.w * S * sc, h = h0 * sc;
      const x = cx + (-w / 2) * (1 - eg) + X_SLOT * S * eg;
      const y = cy + (-h / 2) * (1 - eg) + r.y * S * eg;
      const waiting = r.held && r.age < 3.5;
      const reveal = clamp01((r.age - 1.6) / 0.5);

      if (waiting) {
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, C.gold, x + w / 2, y + h / 2, w * 1.4, 0.14 * a);
        ctx.globalCompositeOperation = 'source-over';
        bubblePath(ctx, x, y, w, h, 'br');
        ctx.fillStyle = `rgba(239,183,67,${0.1 * a})`;
        ctx.fill();
        ctx.strokeStyle = rgba(C.gold, 0.85 * a);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        const pulse = 0.55 + 0.45 * Math.sin(t * 5);
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, C.gold, x + w + h * 0.55, y + h / 2, h * 0.9, 0.9 * pulse * a * clamp01(r.age - 1.8));
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, C.teal, x + w / 2, y + h / 2, w * 1.4, 0.22 * a);
        if (r.held) glow(ctx, C.gold, x + w / 2, y + h / 2, w * 1.6, 0.6 * a * clamp01(1 - (r.age - 3.5) / 0.6));
        ctx.globalCompositeOperation = 'source-over';
        bubblePath(ctx, x, y, w, h, 'br');
        const fill = ctx.createLinearGradient(x, y, x + w, y + h);
        fill.addColorStop(0, `rgba(45,212,235,${0.95 * a})`);
        fill.addColorStop(1, `rgba(56,170,248,${0.9 * a})`);
        ctx.fillStyle = fill;
        ctx.fill();
      }

      const ink = waiting ? `rgba(255,255,255,${0.55 * a})` : `rgba(0,3,27,${0.6 * a})`;
      if (r.age > 0.6 && r.age < 1.6) {
        ctx.fillStyle = ink;
        for (let d = 0; d < 3; d++) {
          const bob = 0.5 + 0.5 * Math.sin(t * 8 - d * 0.9);
          ctx.globalAlpha = 0.4 + 0.6 * bob;
          ctx.beginPath();
          ctx.arc(x + h * 0.5 + d * h * 0.3, y + h / 2 - bob * h * 0.06, h * 0.085, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (reveal > 0) {
        bars(ctx, x, y, w, h, r.two, reveal, ink);
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function warm(view) {
    for (let i = 0; i < 420; i++) update(1 / 30, view);
  }

  return { update, draw, warm };
}

/* ---------- 4. Guarded against prompt injection ----------
   The orb inside a honeycomb shield. Hostile instructions (warm shards) strike
   it; the shield ripples, the shard loses its colour and drifts in as harmless
   information. Now and then a gold ring: Genie pausing to ask before acting. */
function guard() {
  const rand = rng(23);
  const SR = 0.34, HEX = 0.04, R3 = Math.sqrt(3);
  const WARM = [[244, 63, 94], [249, 115, 22], [251, 146, 60]];
  const hexes = [];
  for (let q = -14; q <= 14; q++) {
    for (let r = -14; r <= 14; r++) {
      const x = HEX * R3 * (q + r / 2), y = HEX * 1.5 * r, d = Math.hypot(x, y);
      if (d < SR - HEX * 0.5) hexes.push({ x, y, d });
    }
  }
  const shards = [], dust = [], hits = [];
  let t = 0, next = 0.4, gateIn = 3, gate = -1, kick = 0;

  function update(dt) {
    t += dt;
    next -= dt;
    if (next <= 0) {
      shards.push({ a: rand() * TAU, rad: 0.6, v: 0.3 + rand() * 0.12, spin: (rand() - 0.5) * 0.5, col: WARM[(rand() * WARM.length) | 0], trail: [] });
      next = 0.45 + rand() * 0.55;
    }
    for (let n = shards.length - 1; n >= 0; n--) {
      const s = shards[n];
      s.rad -= s.v * dt;
      s.a += s.spin * dt;
      s.trail.unshift([Math.cos(s.a) * s.rad, Math.sin(s.a) * s.rad]);
      if (s.trail.length > 12) s.trail.pop();
      if (s.rad > SR) continue;
      shards.splice(n, 1);
      const hx = Math.cos(s.a) * SR, hy = Math.sin(s.a) * SR;
      hits.push({ x: hx, y: hy, age: 0, life: 1.3, col: s.col });
      for (let k = 0; k < 9; k++) {
        const tang = (rand() - 0.5) * 0.5, out = 0.02 + rand() * 0.06;
        dust.push({
          x: hx, y: hy,
          vx: Math.cos(s.a) * out - Math.sin(s.a) * tang,
          vy: Math.sin(s.a) * out + Math.cos(s.a) * tang,
          age: 0, col: s.col, size: 0.6 + rand() * 0.9,
        });
      }
    }
    for (let n = dust.length - 1; n >= 0; n--) {
      const d = dust[n];
      d.age += dt;
      if (d.age > 0.5) { d.vx -= d.x * 0.9 * dt; d.vy -= d.y * 0.9 * dt; }
      const damp = Math.exp(-1.6 * dt);
      d.vx *= damp; d.vy *= damp;
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (Math.hypot(d.x, d.y) < 0.09 || d.age > 6) {
        dust.splice(n, 1);
        kick = Math.min(1, kick + 0.12);
      }
    }
    for (let n = hits.length - 1; n >= 0; n--) {
      hits[n].age += dt;
      if (hits[n].age >= hits[n].life) hits.splice(n, 1);
    }
    gateIn -= dt;
    if (gateIn <= 0) { gate = 0; gateIn = 7; }
    if (gate >= 0) { gate += dt; if (gate > 2.4) gate = -1; }
    kick = ease(kick, 0, dt, 2);
  }

  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function draw(ctx, view) {
    const S = view.size, cx = view.cx, cy = view.cy, sr = SR * S;
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, C.indigo, cx, cy, S * 1.5, 0.2);

    // Shield body and rim.
    const body = ctx.createRadialGradient(cx, cy, sr * 0.5, cx, cy, sr);
    body.addColorStop(0, 'rgba(34,211,238,0)');
    body.addColorStop(0.8, 'rgba(34,211,238,0.04)');
    body.addColorStop(1, 'rgba(56,189,248,0.16)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, sr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,220,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Honeycomb, lit by ripples where something struck.
    ctx.lineWidth = 1;
    for (const hx of hexes) {
      let a = 0.06 + 0.16 * (hx.d / SR) ** 3;
      for (const h of hits) {
        const dd = Math.hypot(hx.x - h.x, hx.y - h.y), p = h.age / h.life;
        a += 0.8 * Math.exp(-(((dd - p * 0.42) / 0.045) ** 2)) * (1 - p) ** 1.5;
        a += 0.6 * Math.exp(-((dd / 0.07) ** 2)) * (1 - p) ** 3;
      }
      if (a < 0.02) continue;
      hexPath(ctx, cx + hx.x * S, cy + hx.y * S, HEX * S * 0.88);
      ctx.strokeStyle = rgba(C.teal, Math.min(0.9, a));
      ctx.stroke();
    }

    // Neutralised fragments: warm at first, then cool, drifting in to be read.
    for (const d of dust) {
      const m = clamp01(d.age / 0.7);
      const col = mix(d.col, C.dust, m);
      glow(ctx, col, cx + d.x * S, cy + d.y * S, (8 + 8 * (1 - m)) * d.size, 0.9 * clamp01(1 - (d.age - 4.5) / 1.5));
    }

    // Incoming shards with tails.
    for (const s of shards) {
      s.trail.forEach(([x, y], k) => {
        const f = 1 - k / s.trail.length;
        glow(ctx, s.col, cx + x * S, cy + y * S, 5 + 16 * f, 0.5 * f);
      });
      const hx = cx + Math.cos(s.a) * s.rad * S, hy = cy + Math.sin(s.a) * s.rad * S;
      const dir = Math.atan2(cy - hy, cx - hx), len = S * 0.045, wid = S * 0.012;
      glow(ctx, s.col, hx, hy, S * 0.11, 0.7);
      ctx.fillStyle = rgba(mix(s.col, C.white, 0.3), 0.95);
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(dir) * len, hy + Math.sin(dir) * len);
      ctx.lineTo(hx + Math.cos(dir + Math.PI / 2) * wid, hy + Math.sin(dir + Math.PI / 2) * wid);
      ctx.lineTo(hx - Math.cos(dir) * len * 0.6, hy - Math.sin(dir) * len * 0.6);
      ctx.lineTo(hx - Math.cos(dir + Math.PI / 2) * wid, hy - Math.sin(dir + Math.PI / 2) * wid);
      ctx.closePath();
      ctx.fill();
    }

    // Impact flashes on the rim.
    for (const h of hits) {
      const p = h.age / h.life;
      glow(ctx, mix(h.col, C.white, 0.4), cx + h.x * S, cy + h.y * S, S * 0.14, 0.8 * (1 - p) ** 3);
    }

    const ro = S * 0.1 * (1 + 0.06 * kick + 0.03 * Math.sin(t * 1.3));
    orb(ctx, cx, cy, ro, t * 1.1, 0.05 + kick * 0.04, kick * 0.3, [C.sky, C.teal, C.indigo]);

    // Asking first: a gold ring that waits around the orb.
    if (gate >= 0) {
      const a = Math.sin(Math.PI * clamp01(gate / 2.4));
      glow(ctx, C.gold, cx, cy, ro * 6, 0.3 * a);
      ctx.strokeStyle = rgba(C.gold, 0.9 * a);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -t * 18;
      ctx.beginPath();
      ctx.arc(cx, cy, ro * 1.9, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function warm(view) {
    for (let i = 0; i < 150; i++) update(1 / 30, view);
  }

  return { update, draw, warm };
}

/* ---------- Stage: sizing, the frame loop, play only when on screen ---------- */

function stage(slide, scene) {
  const canvas = slide.querySelector('.slide-canvas');
  const art = slide.querySelector('.slide-art');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx || !art) return;
  const view = { w: 0, h: 0, cx: 0, cy: 0, size: 0, dpr: 1 };

  function resize() {
    const s = slide.getBoundingClientRect(), a = art.getBoundingClientRect();
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = s.width;
    view.h = s.height;
    view.cx = a.left - s.left + a.width / 2;
    view.cy = a.top - s.top + a.height / 2;
    view.size = Math.min(a.width, a.height);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
  }

  function paint(dt) {
    scene.update(dt, view);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    scene.draw(ctx, view);
  }

  let raf = 0, last = 0, visible = false;
  const frame = (now) => {
    paint(last ? Math.min(0.05, (now - last) / 1000) : 0);
    last = now;
    raf = requestAnimationFrame(frame);
  };
  const play = () => {
    if (raf || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  resize();
  if (scene.warm) scene.warm(view);
  paint(0);

  new ResizeObserver(() => {
    resize();
    paint(0);
  }).observe(slide);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play(); else pause();
  }, { threshold: 0.15 }).observe(slide);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
}

export function mountSlides(track) {
  const scenes = {
    's-loop': () => curiosity(),
    's-voice': (slide) => voiceGesture(slide),
    's-reply': () => autoReply(),
    's-guard': () => guard(),
  };
  track.querySelectorAll('.slide').forEach((slide) => {
    const key = Object.keys(scenes).find((k) => slide.classList.contains(k));
    if (key) stage(slide, scenes[key](slide));
  });
}
