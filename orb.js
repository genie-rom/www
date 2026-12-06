// The Genie listening screen, drawn on a canvas in the hero phone.
// A port of GenieOrbView from the OS (LISTENING phase), centred with no assist
// panel, as the launcher is moving to: three wobbling blobs
// blended additively, a halo, ripple rings and a bright core, swelling with a
// simulated mic level. Every value eases toward its target, as on the device.

const LAYERS = 3;
const POINTS = 72;
const RING_LIFE = 1.4;

const IDLE = [0x5B6CFF, 0xA855F7, 0x22D3EE];
const LISTENING = [0x38BDF8, 0x22D3EE, 0x818CF8];

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const ease = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

export function mountOrb(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  const color = IDLE.map(rgb);
  const px = new Float32Array(POINTS), py = new Float32Array(POINTS);
  const rings = [];

  let listening = false;
  let time = 0, breath = 0, clock = 0;
  let energy = 0.045, scale = 1, lift = 0.5, speed = 0.6, glow = 0.8, level = 0;
  let bounceY = 0, bounceV = 0;

  const listen = () => { listening = true; bounceV -= 2.8; rings.push([0, 1]); };

  // A stand-in for the mic: short syllable bursts grouped into phrases.
  const micLevel = (t) => {
    const phrase = Math.max(0, Math.sin(t * 0.9) + 0.35);
    const syllable = Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.3 + 1));
    return Math.min(1, phrase * syllable * 0.9);
  };

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function update(dt) {
    clock += dt;
    level = ease(level, listening ? micLevel(clock) : 0, dt, 14);

    const t = listening
      ? { energy: 0.10 + level * 0.22, scale: 1.12 + level * 0.2, lift: 0.5, speed: 1.6, glow: 1 }
      : { energy: 0.045, scale: 1, lift: 0.5, speed: 0.6, glow: 0.8 };
    energy = ease(energy, t.energy, dt, 4);
    scale = ease(scale, t.scale, dt, 5);
    lift = ease(lift, t.lift, dt, 3.5);
    speed = ease(speed, t.speed, dt, 3);
    glow = ease(glow, t.glow, dt, 3);

    const palette = listening ? LISTENING : IDLE;
    for (let i = 0; i < LAYERS; i++) {
      const target = rgb(palette[i]);
      for (let k = 0; k < 3; k++) color[i][k] = ease(color[i][k], target[k], dt, 3);
    }

    bounceV += (-60 * bounceY - 9 * bounceV) * dt;
    bounceY += bounceV * dt;

    time += dt * speed;
    breath += dt;

    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i][0] += dt;
      if (rings[i][0] >= RING_LIFE) rings.splice(i, 1);
    }
  }

  function gradient(cx, cy, radius, c, a) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(0.6, rgba(c, a * 0.6));
    g.addColorStop(1, rgba(c, 0));
    return g;
  }

  function blob(cx, cy, r, i) {
    for (let j = 0; j < POINTS; j++) {
      const a = (j * 2 * Math.PI) / POINTS;
      const n = Math.sin(3 * a + time * 1.3 + i * 2.1) * 0.5
        + Math.sin(5 * a - time * 1.9 + i * 1.3) * 0.3
        + Math.sin(2 * a + time * 0.7 + i * 3.7) * 0.35
        + Math.sin(7 * a + time * 4.0 + i) * level * 0.5;
      const rr = r * (1 + energy * n);
      px[j] = cx + Math.cos(a) * rr;
      py[j] = cy + Math.sin(a) * rr;
    }
    ctx.beginPath();
    ctx.moveTo((px[0] + px[1]) / 2, (py[0] + py[1]) / 2);
    for (let j = 1; j <= POINTS; j++) {
      const k = j % POINTS, n = (j + 1) % POINTS;
      ctx.quadraticCurveTo(px[k], py[k], (px[k] + px[n]) / 2, (py[k] + py[n]) / 2);
    }
    ctx.closePath();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#06070F');
    bg.addColorStop(1, '#0F0B22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const base = Math.min(w, h) * 0.22;
    const r = base * scale * (1 + 0.035 * Math.sin(breath * 1.3));
    const cx = w / 2;
    const cy = h * lift + bounceY * base;

    ctx.globalCompositeOperation = 'lighter';

    ctx.fillStyle = gradient(cx, cy, r * 2.9, color[0], 0.30 * glow);
    ctx.beginPath(); ctx.arc(cx, cy, r * 2.9, 0, Math.PI * 2); ctx.fill();

    for (const [age, strength] of rings) {
      const p = age / RING_LIFE;
      const e = 1 - (1 - p) ** 3;
      const fade = (1 - p) ** 2;
      ctx.strokeStyle = rgba(color[2], Math.min(1, 0.7 * strength * fade));
      ctx.lineWidth = Math.max(1, base * 0.03 * (1 - p));
      ctx.beginPath(); ctx.arc(cx, cy, r * (1.05 + 1.9 * e), 0, Math.PI * 2); ctx.stroke();
    }

    const layerAlpha = Math.min(1, 0.55 * glow + 0.1);
    for (let i = 0; i < LAYERS; i++) {
      const ox = Math.sin(time * 0.7 + i * 2.1) * r * 0.09;
      const oy = Math.cos(time * 0.55 + i * 1.7) * r * 0.09;
      blob(cx + ox, cy + oy, r * (1 - i * 0.06), i);
      ctx.fillStyle = gradient(cx + ox, cy + oy, r * 1.25, color[i], layerAlpha);
      ctx.fill();
    }

    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.5);
    const coreAlpha = Math.min(1, 0.3 * glow + 0.35 * level);
    core.addColorStop(0, `rgba(255,255,255,${coreAlpha})`);
    core.addColorStop(0.4, `rgba(224,231,255,${0.4 * coreAlpha})`);
    core.addColorStop(1, 'rgba(224,231,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.fill();

  }

  let raf = 0, last = 0, visible = false;

  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (raf || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  resize();
  draw();
  setTimeout(listen, 700);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? play() : pause();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  window.addEventListener('resize', () => {
    resize();
    if (!raf) draw();
  });
}
