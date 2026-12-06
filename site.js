// Genie OS site: sticky header, mobile menu, the hero listening screen and the feature slider.

import { mountOrb } from './orb.js';
import { mountSlides } from './slides.js';

const orbCanvas = document.querySelector('.orb-canvas');
if (orbCanvas) mountOrb(orbCanvas);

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

/* ---------- Feature slider: one full-width slide at a time ---------- */

const track = document.getElementById('feature-track');
if (track) {
  mountSlides(track);
  const slides = track.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.slider-dots .dot');
  const prev = document.querySelector('.slider-btn[data-dir="-1"]');
  const next = document.querySelector('.slider-btn[data-dir="1"]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let shown = 0;
  let target = null; // the slide a smooth scroll is heading to
  const current = () => Math.round(track.scrollLeft / track.clientWidth);

  const go = (i) => {
    const n = Math.max(0, Math.min(slides.length - 1, i));
    target = n;
    track.scrollTo({ left: n * track.clientWidth, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };

  // Slideshow: moves on every few seconds and loops. It waits while the slider
  // is off screen, the tab is hidden or a control has keyboard focus, restarts
  // its timer after any manual change and can be paused with the button.
  const INTERVAL = 8000;
  const section = document.getElementById('features');
  const playBtn = document.querySelector('.slider-play');
  let elapsed = 0, lastTick = 0, userPaused = false, onScreen = false;

  const isPaused = () => userPaused || document.hidden || !onScreen
    || !!section.querySelector(':focus-visible');

  const paintProgress = () => {
    dots.forEach((d, k) => {
      const fill = d.firstElementChild;
      if (!fill) return;
      const p = k !== shown ? 0 : userPaused ? 1 : Math.min(1, elapsed / INTERVAL);
      fill.style.transform = `scaleX(${p.toFixed(3)})`;
    });
  };

  setInterval(() => {
    const now = performance.now();
    const dt = lastTick ? now - lastTick : 0;
    lastTick = now;
    if (!isPaused()) {
      elapsed += dt;
      if (elapsed >= INTERVAL) {
        elapsed = 0;
        if (shown >= slides.length - 1) wrapToStart();
        else go(shown + 1);
      }
    }
    paintProgress();
  }, 100);

  // From the last slide, fade to dark and come back on the first, rather than
  // scrolling backwards through every slide.
  const wrapToStart = () => {
    track.classList.add('is-wrapping');
    setTimeout(() => {
      target = 0;
      track.scrollTo({ left: 0, behavior: 'instant' });
      update();
      requestAnimationFrame(() => track.classList.remove('is-wrapping'));
    }, 400);
  };

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }, { threshold: 0.5 }).observe(track);
  playBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    elapsed = 0;
    playBtn.classList.toggle('is-paused', userPaused);
    playBtn.setAttribute('aria-label', userPaused ? 'Play the slideshow' : 'Pause the slideshow');
    paintProgress();
  });

  const update = () => {
    const i = current();
    if (i !== shown) elapsed = 0;
    shown = i;
    if (i === target) target = null;
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    slides.forEach((s, k) => s.toggleAttribute('inert', k !== i));
    prev.disabled = i <= 0;
    next.disabled = i >= slides.length - 1;
  };

  prev.addEventListener('click', () => go(current() - 1));
  next.addEventListener('click', () => go(current() + 1));
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(current() + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });

  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('scrollend', () => { target = null; update(); });
  // Keep the same slide in view when the window is resized.
  window.addEventListener('resize', () => {
    track.scrollLeft = (target ?? shown) * track.clientWidth;
    update();
  });
  update();
}
