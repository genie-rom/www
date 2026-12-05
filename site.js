// Genie OS site: header state, mobile menu and the hero phone demo.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Header ---------- */

const header = document.querySelector('.top');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('site-nav');

function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}

menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menuBtn.focus();
  }
});

/* ---------- Boot animation (click to play, so it never loops unasked) ---------- */

const boot = document.querySelector('.boot');
if (boot) {
  const img = boot.querySelector('img');
  const btn = boot.querySelector('.boot-toggle');
  const still = img.getAttribute('src');
  btn.hidden = false;
  btn.addEventListener('click', () => {
    const on = img.getAttribute('src') === still;
    img.setAttribute('src', on ? img.dataset.anim : still);
    btn.textContent = on ? 'Stop boot animation' : 'Play boot animation';
  });
}

/* ---------- Phone demo ---------- */

const demo = document.getElementById('demo');
if (demo) initDemo(demo);

function initDemo(root) {
  const screen = root.querySelector('.screen');
  const send = root.querySelector('.send');
  const toggle = root.querySelector('.demo-toggle');
  const bind = Object.fromEntries(
    [...root.querySelectorAll('[data-bind]')].map((el) => [el.dataset.bind, el])
  );

  const base = {
    screen: 'home', panel: 'off', label: '', who: '', line: '', step: '',
    to: '', body: '', hot: 'off', gate: 'off', sent: 'off',
  };

  const MSG = 'Running ten minutes late.';
  const frames = [
    // Scene 1: a search
    { at: 0, reset: true, step: 'Long-press power' },
    { at: 700, panel: 'listening', label: 'Listening', who: 'you', line: 'Search YouTube for lo-fi.' },
    { at: 2600, panel: 'thinking', label: 'Thinking', step: 'Working out the steps' },
    { at: 3500, screen: 'video', panel: 'speaking', label: 'Done', step: 'youtube_search("lo-fi")' },
    { at: 4300, who: 'genie', line: 'Here are lo-fi results on YouTube.' },
    { at: 7000, panel: 'off' },

    // Scene 2: a message, stopped at the gate
    { at: 7600, reset: true, step: 'Long-press power' },
    { at: 8200, panel: 'listening', label: 'Listening', who: 'you', line: 'Text Sam that I’m running ten minutes late.' },
    { at: 10600, panel: 'thinking', label: 'Thinking', step: 'Working out the steps' },
    { at: 11400, screen: 'msg', label: 'Working', step: 'open_app("Messages")' },
    { at: 12400, step: 'read_screen() · found "Start chat"' },
    { at: 13200, step: 'type(to, "Sam")', to: 'Sam' },
    { at: 14200, step: 'type(message, "' + MSG + '")', body: MSG },
    { at: 15800, step: 'tap("Send")', hot: 'on' },
    { at: 16500, gate: 'on', panel: 'speaking', label: 'Waiting for you', step: 'tap("Send") · paused for confirmation',
      who: 'genie', line: 'Send to Sam: “' + MSG + '” Should I send it?' },
    { at: 19600, panel: 'listening', label: 'Listening', who: 'you', line: 'Yes.' },
    { at: 20600, gate: 'off', hot: 'off', sent: 'on', body: '', panel: 'speaking', label: 'Done',
      step: 'tap("Send") · confirmed', who: 'genie', line: 'Sent.' },
    { at: 23400, panel: 'off' },
  ];
  const LOOP_AT = 24200;

  let state = { ...base };
  let index = -1;
  let timer = 0;
  let playing = false;
  let userPaused = false;
  let visible = true;
  const typers = new Map();

  function typeInto(el, text) {
    cancelAnimationFrame(typers.get(el));
    if (reduceMotion.matches || !text) { el.textContent = text; return; }
    const start = performance.now();
    const dur = Math.min(1100, 28 * text.length);
    const tick = (now) => {
      const n = Math.ceil(text.length * Math.min(1, (now - start) / dur));
      el.textContent = text.slice(0, n);
      if (n < text.length) typers.set(el, requestAnimationFrame(tick));
    };
    typers.set(el, requestAnimationFrame(tick));
  }

  function render(prev, next) {
    screen.dataset.screen = next.screen;
    screen.dataset.panel = next.panel;
    screen.dataset.gate = next.gate;
    screen.dataset.sent = next.sent;
    send.dataset.hot = next.hot;
    bind.panel.textContent = next.label;
    bind.to.textContent = next.to;
    bind.step.textContent = next.step;
    bind.who.textContent = next.who === 'you' ? 'You' : next.who === 'genie' ? 'Genie' : '';
    bind.who.dataset.who = next.who;
    if (next.line !== prev.line) {
      if (next.who === 'you') typeInto(bind.line, next.line);
      else { cancelAnimationFrame(typers.get(bind.line)); bind.line.textContent = next.line; }
    }
    if (next.body !== prev.body) typeInto(bind.body, next.body);
  }

  function apply(i) {
    const f = frames[i];
    const { at, reset, ...props } = f;
    const next = { ...(reset ? base : state), ...props };
    render(state, next);
    state = next;
    index = i;
  }

  function scheduleNext() {
    clearTimeout(timer);
    const nextIndex = index + 1;
    if (nextIndex >= frames.length) {
      timer = setTimeout(() => { index = -1; apply(0); scheduleNext(); }, LOOP_AT - frames[index].at);
      return;
    }
    const delay = index < 0 ? 0 : frames[nextIndex].at - frames[index].at;
    timer = setTimeout(() => { apply(nextIndex); scheduleNext(); }, delay);
  }

  function play() {
    if (playing) return;
    playing = true;
    if (index < 0 || index >= frames.length - 1) { index = -1; }
    scheduleNext();
    updateToggle();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    updateToggle();
  }

  function updateToggle() {
    toggle.textContent = playing ? 'Pause demo' : 'Play demo';
  }

  function sync() {
    if (!userPaused && visible && !document.hidden) play();
    else pause();
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    userPaused = playing;
    if (playing) pause(); else { userPaused = false; play(); }
  });

  // Reduced motion: keep the static gate frame until the visitor presses play.
  if (reduceMotion.matches) userPaused = true;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.25 }).observe(root);
  }
  document.addEventListener('visibilitychange', sync);
  sync();
}
