/*
  fx/swarm.js: the swarm intro on the home page (ADR-0008). Five labelled cursors assemble the first
  screen once per visit: they gather, the Planner flashes the column grid, the others drag each
  scattered piece home, the Writer inks the headline, the Designer inks the main button, the
  Reviewer ticks each piece, and they all fade. About 2.5 s, then nothing moves.

  The head line in index.html decides whether it plays (once per tab session, never under reduced
  motion, with ?skip=1 or with data-motion="off") and then sets html.swarm-intro before the first
  paint, so fx/swarm.css paints the pieces slightly scattered (by transform only: no layout shift,
  no hidden text). This module takes over with html.swarm-playing; if it never does, the CSS safety
  mark brings the pieces home on its own. A Replay button plays the intro again.

  GSAP (fx/vendor/gsap.min.js) is fetched only when the intro plays. Every position is worked out
  before anything moves, so a resize or a hidden tab can fast-forward to the end at once.
*/
const html = document.documentElement;
const SEEN = 'swarm-intro';
const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
const phoneQ = matchMedia('(max-width: 47.99rem)');

/* the first screen's pieces, in reading order (fx/swarm.css gives each its scattered start) */
const PIECES = [
  ['.hero__kicker', 'kicker'],
  ['.hero h1', 'headline'],
  ['.hero__lead', 'lead'],
  ['.hero .btn-row', 'buttons'],
  ['.hero__media', 'photo'],
  ['.nav__logo', 'logo'],
  ['.nav__links', 'menu'],
  ['.nav__actions', 'actions'],
];
const CAST = [
  { id: 'planner', name: 'Planner', ink: '#0a6e9e' },
  { id: 'architect', name: 'Architect', ink: '#c2361f' },
  { id: 'designer', name: 'Designer', ink: '#a8246f' },
  { id: 'writer', name: 'Writer', ink: '#1c7343' },
  { id: 'reviewer', name: 'Reviewer', ink: '#15171b' },
];
const PHONE_CAST = ['architect', 'writer', 'reviewer'];

/* the feel, in ms and px (the same values as the Swarm Rebuild's default preset) */
const T = {
  budget: 2800, minPace: 0.45,
  swarm: 280, stagger: 20, flash: 420, press: 80, drag: 380, release: 40, swatch: 320, review: 480, parkMs: 240,
  typeMin: 24, typeMax: 52, typeSkew: 2.2,
  fittsA: 110, fittsB: 95, minWidth: 24, travelMin: 60,
  grab: { x: 40, y: 28 }, caret: { x: 4, y: -6 },
  parkPoint: { margin: 72, spacing: 30 }, spread: 26,
};
const PATH = { curvature: 0.18, jitter: 3, overshoot: 10, overshootMin: 0.5, settle: 0.18 };
const EASE = { swarm: 'power3.out', travel: 'power2.inOut', drag: 'power2.inOut', park: 'power1.in' };

/* ------------------------------------------------------------ seeded randomness and motion */
function rngFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/* Fitts's law: a + b·log2(1 + D/W) */
const fitts = (d, w) => T.fittsA + T.fittsB * Math.log2(1 + Math.max(0, d) / Math.max(w, T.minWidth));

/* a curved path that overshoots a little along its direction, then settles (ADR-0009's motion) */
function path(from, to, rng, overshoot = true) {
  const d = dist(from, to);
  const dir = d > 0 ? { x: (to.x - from.x) / d, y: (to.y - from.y) / d } : { x: 0, y: 0 };
  const n = { x: -dir.y, y: dir.x };
  const bend = d * PATH.curvature * (rng() * 2 - 1);
  const wob = Math.min(PATH.jitter, d * PATH.curvature);
  const c = (t) => { const b = lerp(from, to, t); return { x: b.x + n.x * bend + (rng() * 2 - 1) * wob, y: b.y + n.y * bend + (rng() * 2 - 1) * wob }; };
  const amount = overshoot ? Math.min(PATH.overshoot, d * PATH.curvature) * (PATH.overshootMin + (1 - PATH.overshootMin) * rng()) : 0;
  return { from, c1: c(1 / 3), c2: c(2 / 3), over: { x: to.x + dir.x * amount, y: to.y + dir.y * amount }, to, settle: overshoot ? PATH.settle : 0 };
}
function at(p, t) {
  if (t <= 0) return p.from;
  if (t >= 1) return p.to;
  const split = 1 - p.settle;
  if (t < split) {
    const u = t / split, v = 1 - u;
    const a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u;
    return { x: a * p.from.x + b * p.c1.x + c * p.c2.x + e * p.over.x, y: a * p.from.y + b * p.c1.y + c * p.c2.y + e * p.over.y };
  }
  const u = (t - split) / p.settle;
  return lerp(p.over, p.to, 1 - (1 - u) * (1 - u));
}

/* ------------------------------------------------------------ the page */
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const shown = (r) => r.w > 0 && r.h > 0 && r.y < innerHeight && r.y + r.h > 0;
const grabAt = (r) => ({ x: r.x + Math.min(T.grab.x, r.w / 2), y: r.y + Math.min(T.grab.y, r.h / 2) });
const checkAt = (r) => ({ x: r.x + r.w - Math.min(T.grab.x, r.w / 2), y: r.y + Math.min(T.grab.y, r.h / 2) });
const clampV = (p) => ({ x: Math.min(Math.max(p.x, 0), innerWidth), y: Math.min(Math.max(p.y, 0), innerHeight) });
const parkAt = (i) => ({ x: innerWidth - T.parkPoint.margin - i * T.parkPoint.spacing, y: innerHeight - T.parkPoint.margin });

function readScatter(el) {
  const cs = getComputedStyle(el);
  return { x: parseFloat(cs.getPropertyValue('--sw-x')) || 0, y: parseFloat(cs.getPropertyValue('--sw-y')) || 0, r: parseFloat(cs.getPropertyValue('--sw-r')) || 0 };
}

/* ------------------------------------------------------------ the cursors' layer */
function makeLayer(cast) {
  const layer = document.createElement('div');
  layer.className = 'swarm';
  layer.setAttribute('aria-hidden', 'true');
  const add = (cls, parent = layer, tag = 'div') => { const el = document.createElement(tag); el.className = cls; parent.append(el); return el; };
  const guides = add('swarm-guides');
  for (let i = 0; i < 12; i += 1) guides.append(document.createElement('span'));
  const caret = add('swarm-caret');
  const swatch = add('swarm-swatch');
  add('swarm-chip', swatch, 'span');
  add('', swatch, 'span').textContent = 'accent';
  const actors = new Map();
  for (const c of cast) {
    const crops = ['tl', 'tr', 'bl', 'br'].map((k) => { const el = add('swarm-crop'); el.dataset.c = k; el.style.setProperty('--ink', c.ink); return el; });
    const el = add('swarm-cursor');
    el.style.setProperty('--ink', c.ink);
    el.innerHTML = '<svg class="swarm-pointer" viewBox="0 0 18 24"><path d="M1 1 L1 20 L6 15 L10 23 L13 22 L9 14 L16 14 Z"/></svg>';
    const tag = add('swarm-tag', el, 'span');
    add('swarm-role', tag, 'span').textContent = c.name;
    const task = add('swarm-task', tag, 'span');
    actors.set(c.id, { el, task, crops });
  }
  document.body.append(layer);
  return { layer, guides, caret, swatch, actors, tick: () => add('swarm-tick') };
}

/* The Writer inks a copy of the headline over the real one, which stays in place (and is what
   assistive technology reads). Computed styles are copied element by element, so the copy keeps the
   headline's font, italics and line breaks outside the hero. */
const COPIED = ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'line-height', 'letter-spacing', 'word-spacing', 'color', 'text-transform', 'font-variation-settings', 'font-feature-settings', 'font-optical-sizing', 'text-wrap', 'white-space', 'display', 'vertical-align', 'text-align'];
function inkCopy(h1, home, layer) {
  const copy = h1.cloneNode(true);
  copy.removeAttribute('id');
  const from = [h1, ...h1.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    for (const p of COPIED) to[i]?.style.setProperty(p, cs.getPropertyValue(p));
  });
  copy.className = 'swarm-type';
  Object.assign(copy.style, { width: `${home.w}px`, margin: '0', transform: `translate(${home.x}px, ${home.y}px)` });
  const texts = [];
  const walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode);
  const chars = [];
  for (const t of texts) {
    const frag = document.createDocumentFragment();
    for (const ch of t.data) {
      const s = document.createElement('span');
      s.className = 'swarm-ch';
      s.textContent = ch;
      frag.append(s);
      chars.push(s);
    }
    t.replaceWith(frag);
  }
  layer.append(copy);
  return { copy, chars: chars.map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.right, y: r.top, h: r.height }; }) };
}

/* ------------------------------------------------------------ the schedule */
/* Who does what, and when, at a given pace (1 = the full feel; lower is faster). Greedy: each piece
   goes to the mover who would finish it first; the Writer inks the headline once it is home; the
   Designer inks the main button after its moves; the Reviewer proofs last; each cursor parks when
   it is done. */
function plan(pieces, cast, origin, pace, rng, h) {
  const s = [];
  const dur = (ms) => ms * pace;
  const cur = cast.map((c, i) => ({ ...c, i, pos: clampV({ x: origin.x + Math.cos((i / cast.length) * 2 * Math.PI) * T.spread, y: origin.y + Math.sin((i / cast.length) * 2 * Math.PI) * T.spread }), free: T.swarm }));
  cur.forEach((c, i) => { const t0 = Math.min(i * T.stagger, T.swarm / 2); s.push({ c: c.id, k: 'swarm', t: t0, d: T.swarm - t0, to: c.pos }); });
  const travel = (c, to, w) => {
    const d = Math.max(T.travelMin, fitts(dist(c.pos, to), w) * pace);
    s.push({ c: c.id, k: 'travel', t: c.free, d, p: path(c.pos, to, rng) });
    c.free += d;
    c.pos = to;
  };
  const say = (c, words) => s.push({ c: c.id, k: 'say', t: c.free, words });
  const who = (id) => cur.find((c) => c.id === id);

  /* the grid flash */
  const planner = who('planner') || cur[0];
  say(planner, 'ruling columns');
  s.push({ c: planner.id, k: 'flash', t: planner.free, d: dur(T.flash) });
  planner.free += dur(T.flash);

  /* the moves */
  const writer = who('writer');
  const movers = cur.filter((c) => c !== writer || cur.length === 1);
  let headlineHome = 0;
  for (const piece of pieces) {
    const grab = clampV(grabAt(piece.scattered));
    const drop = clampV(grabAt(piece.home));
    const work = dur(T.press) + dur(T.drag) + dur(T.release);
    const c = movers.reduce((best, m) => {
      const f = m.free + Math.max(T.travelMin, fitts(dist(m.pos, grab), Math.min(piece.home.w, piece.home.h)) * pace) + work;
      const bf = best.free + Math.max(T.travelMin, fitts(dist(best.pos, grab), Math.min(piece.home.w, piece.home.h)) * pace) + work;
      return f < bf ? m : best;
    });
    say(c, `moving ${piece.tag}`);
    travel(c, grab, Math.min(piece.home.w, piece.home.h));
    s.push({ c: c.id, k: 'press', t: c.free, d: dur(T.press), piece });
    c.free += dur(T.press);
    s.push({ c: c.id, k: 'drag', t: c.free, d: dur(T.drag), piece, from: grab, to: drop });
    c.free += dur(T.drag);
    c.pos = drop;
    c.free += dur(T.release);
    if (piece.tag === 'headline') headlineHome = c.free;
  }

  /* the Writer inks the headline once it is home */
  if (writer && h) {
    writer.free = Math.max(writer.free, headlineHome);
    const first = h.chars[0];
    say(writer, 'setting headline');
    if (first) travel(writer, clampV({ x: first.x - 8, y: first.y + first.h - 4 }), T.minWidth);
    const offsets = [];
    let t = 0;
    for (let i = 0; i < h.chars.length; i += 1) {
      t += T.typeMin + (T.typeMax - T.typeMin) * rng() ** T.typeSkew * pace;
      offsets.push(t);
    }
    s.push({ c: writer.id, k: 'type', t: writer.free, d: t, offsets });
    writer.free += t;
  }

  /* the Designer inks the main button */
  const designer = who('designer');
  const button = document.querySelector('.hero .btn-row .btn, .hero .btn-row a');
  if (designer && button) {
    say(designer, 'inking accent');
    const r = rectOf(button);
    travel(designer, clampV({ x: r.x + r.w / 2, y: r.y + r.h / 2 }), Math.min(r.w, r.h));
    s.push({ c: designer.id, k: 'swatch', t: designer.free, d: dur(T.swatch), at: designer.pos });
    designer.free += dur(T.swatch);
  }

  /* the Reviewer proofs every piece, last */
  const reviewer = who('reviewer') || cur[cur.length - 1];
  reviewer.free = Math.max(...cur.map((c) => c.free));
  say(reviewer, 'proofing');
  const order = [...pieces].sort((a, b) => a.home.y - b.home.y || a.home.x - b.home.x);
  const marks = order.map((p) => clampV(checkAt(p.home)));
  if (marks[0]) travel(reviewer, marks[0], T.minWidth);
  const legs = marks.slice(1).map((m, i) => dist(marks[i], m));
  const total = legs.reduce((a, b) => a + b, 0);
  order.forEach((p, i) => {
    if (i > 0) {
      const d = total > 0 ? (dur(T.review) * legs[i - 1]) / total : dur(T.review) / legs.length;
      s.push({ c: reviewer.id, k: 'travel', t: reviewer.free, d, p: path(reviewer.pos, marks[i], rng, false) });
      reviewer.free += d;
      reviewer.pos = marks[i];
    }
    s.push({ c: reviewer.id, k: 'tick', t: reviewer.free, at: reviewer.pos });
  });

  /* everyone parks */
  let end = 0;
  for (const c of cur) {
    s.push({ c: c.id, k: 'park', t: c.free, d: T.parkMs, to: parkAt(c.i) });
    end = Math.max(end, c.free + T.parkMs);
  }
  return { steps: s, total: end };
}

/* ------------------------------------------------------------ playing it */
let gsapReady;
const loadGsap = () =>
  (gsapReady ??= window.gsap
    ? Promise.resolve(window.gsap)
    : new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = new URL('./vendor/gsap.min.js', import.meta.url).href;
        s.onload = () => (window.gsap ? resolve(window.gsap) : reject(new Error('GSAP did not load')));
        s.onerror = () => reject(new Error('GSAP did not load'));
        document.head.append(s);
      }).catch((e) => { gsapReady = undefined; throw e; }));

let playing = null;
let replayButton = null;

/** Removes every inline transform the intro may have left on a piece. */
const clearInline = (el) => {
  for (const prop of ['transform', 'translate', 'rotate', 'scale']) el.style.removeProperty(prop);
};

/** Sends every scattered piece home at once and clears the intro's classes (the plain page). */
function settle() {
  for (const [sel] of PIECES) {
    const el = document.querySelector(sel);
    if (el) clearInline(el);
  }
  html.classList.remove('swarm-intro', 'swarm-safe');
  html.classList.add('swarm-playing');
  document.dispatchEvent(new CustomEvent('swarm:done'));
}

async function play() {
  if (playing) return;
  playing = 'loading';
  if (replayButton) replayButton.disabled = true;
  try { sessionStorage.setItem(SEEN, '1'); } catch { /* storage blocked: the intro may play again next load */ }
  let gsap;
  try {
    gsap = await loadGsap();
  } catch {
    settle();
    playing = null;
    if (replayButton) replayButton.disabled = false;
    return;
  }

  // the headline's letters are measured for the Writer: wait for the web fonts, but not for long
  await Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]);
  // too slow: the CSS safety mark has already brought the page home, so it stays home
  if (html.classList.contains('swarm-safe') && !html.classList.contains('swarm-playing')) {
    settle();
    playing = null;
    if (replayButton) replayButton.disabled = false;
    return;
  }
  try {
    run(gsap);
  } catch (e) {
    console.warn('fx/swarm.js: the intro could not play', e);
    document.querySelector('.swarm')?.remove();
    settle();
    playing = null;
    if (replayButton) replayButton.disabled = false;
  }
}

/** Measures, schedules and plays the intro with GSAP; throws only before anything plays. */
function run(gsap) {
  /* where each piece belongs (no transform) and where it starts (its scatter) */
  html.classList.add('swarm-playing');
  const pieces = [];
  for (const [sel, tag] of PIECES) {
    const el = document.querySelector(sel);
    if (!el) continue;
    gsap.set(el, { clearProps: 'transform' });
    const home = rectOf(el);
    if (!shown(home)) continue;
    const sc = readScatter(el);
    pieces.push({ el, tag, home, sc, scattered: { ...home, x: home.x + sc.x, y: home.y + sc.y } });
  }
  if (pieces.length === 0) {
    settle();
    playing = null;
    if (replayButton) replayButton.disabled = false;
    return;
  }

  const params = new URLSearchParams(location.search);
  const seed = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) : Math.floor(Math.random() * 2 ** 31);
  const cast = phoneQ.matches ? CAST.filter((c) => PHONE_CAST.includes(c.id)) : CAST;
  const ui = makeLayer(cast);
  const h1piece = pieces.find((p) => p.tag === 'headline');
  const ink = h1piece ? inkCopy(h1piece.el, h1piece.home, ui.layer) : null;
  const origin = h1piece ? { x: h1piece.home.x + h1piece.home.w / 2, y: h1piece.home.y + h1piece.home.h / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };

  let built = plan(pieces, cast, origin, 1, rngFrom(seed), ink);
  if (built.total > T.budget) built = plan(pieces, cast, origin, Math.max(T.minPace, (T.budget / built.total) * 0.97), rngFrom(seed), ink);

  for (const p of pieces) gsap.set(p.el, { x: p.sc.x, y: p.sc.y, rotation: p.sc.r });
  const hero = document.querySelector('.hero .wrap');
  if (hero) { const r = rectOf(hero); gsap.set(ui.guides, { x: r.x, y: r.y, width: r.w, height: Math.min(r.h, innerHeight - r.y) }); }

  const tl = gsap.timeline({ onComplete: finish });
  const sec = (ms) => ms / 1000;
  const fade = (ms) => sec(ms * 0.3);
  const pos = new Map();
  cast.forEach((c, i) => { const p = parkAt(i); gsap.set(ui.actors.get(c.id).el, { x: p.x, y: p.y, opacity: 0 }); pos.set(c.id, p); });
  gsap.set([ui.guides, ui.swatch, ui.caret], { opacity: 0 });

  for (const st of built.steps) {
    const a = ui.actors.get(st.c);
    const t = sec(st.t);
    switch (st.k) {
      case 'swarm':
        tl.set(a.el, { opacity: 1 }, t);
        tl.to(a.el, { x: st.to.x, y: st.to.y, duration: sec(st.d), ease: EASE.swarm }, t);
        break;
      case 'say':
        tl.call(() => { a.task.textContent = st.words; }, [], t);
        break;
      case 'travel': {
        const proxy = { t: 0 };
        const setX = gsap.quickSetter(a.el, 'x', 'px');
        const setY = gsap.quickSetter(a.el, 'y', 'px');
        tl.to(proxy, { t: 1, duration: sec(st.d), ease: EASE.travel, onUpdate: () => { const q = at(st.p, proxy.t); setX(q.x); setY(q.y); } }, t);
        break;
      }
      case 'flash':
        tl.to(ui.guides, { opacity: 1, duration: fade(st.d) }, t);
        tl.to(ui.guides, { opacity: 0, duration: fade(st.d) }, t + sec(st.d) - fade(st.d));
        break;
      case 'press': {
        const r = st.piece.scattered;
        const corners = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
        tl.call(() => a.crops.forEach((el, i) => gsap.set(el, { x: corners[i][0], y: corners[i][1] })), [], t);
        tl.to(a.crops, { opacity: 1, duration: fade(st.d) }, t);
        tl.to(a.el, { scaleX: 1.12, scaleY: 0.86, duration: sec(st.d) / 2, yoyo: true, repeat: 1 }, t);
        break;
      }
      case 'drag':
        tl.to(st.piece.el, { x: 0, y: 0, rotation: 0, duration: sec(st.d), ease: EASE.drag }, t);
        tl.to(a.crops, { opacity: 0, duration: fade(st.d) }, t);
        tl.to(a.el, { x: st.to.x, y: st.to.y, duration: sec(st.d), ease: EASE.drag }, t);
        break;
      case 'type':
        if (!ink || !h1piece) break;
        tl.call(() => h1piece.el.classList.add('swarm-ghost'), [], t);
        st.offsets.forEach((off, i) => {
          const ch = ink.chars[i];
          if (!ch) return;
          tl.set(ch.el, { visibility: 'visible' }, t + sec(off));
          tl.set(ui.caret, { x: ch.x, y: ch.y, height: ch.h, opacity: 1 }, t + sec(off));
          tl.set(a.el, { x: ch.x + T.caret.x, y: ch.y + ch.h + T.caret.y }, t + sec(off));
        });
        tl.set(ui.caret, { opacity: 0 }, t + sec(st.d));
        tl.call(() => h1piece.el.classList.remove('swarm-ghost'), [], t + sec(st.d));
        tl.to(ink.copy, { opacity: 0, duration: fade(T.parkMs) }, t + sec(st.d));
        break;
      case 'swatch':
        tl.set(ui.swatch, { x: st.at.x, y: st.at.y }, t);
        tl.to(ui.swatch, { opacity: 1, duration: fade(st.d) }, t);
        tl.to(ui.swatch, { opacity: 0, duration: fade(st.d) }, t + sec(st.d) - fade(st.d));
        break;
      case 'tick': {
        const tick = ui.tick();
        gsap.set(tick, { x: st.at.x, y: st.at.y, opacity: 0 });
        tl.to(tick, { opacity: 1, duration: fade(T.review) }, t);
        tl.to(tick, { opacity: 0, duration: sec(T.parkMs) }, sec(built.total - T.parkMs));
        break;
      }
      case 'park':
        tl.to(a.el, { x: st.to.x, y: st.to.y, opacity: 0, duration: sec(st.d), ease: EASE.park }, t);
        break;
    }
  }
  playing = tl;

  function finish() {
    // GSAP's clearProps can leave an identity transform behind, so the inline styles go too
    for (const p of pieces) { gsap.set(p.el, { clearProps: 'transform' }); clearInline(p.el); }
    h1piece?.el.classList.remove('swarm-ghost');
    ui.layer.remove();
    html.classList.remove('swarm-intro', 'swarm-safe');
    playing = null;
    if (replayButton) replayButton.disabled = false;
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onHidden);
    // nothing moves afterwards: stop GSAP's frame loop unless something else is animating
    if (!gsap.globalTimeline.getChildren().some((x) => x !== tl && x.isActive())) gsap.ticker.sleep();
    document.dispatchEvent(new CustomEvent('swarm:done'));
  }
  const width = innerWidth;
  const onResize = () => { if (innerWidth !== width) skip(); };
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onHidden);
  document.dispatchEvent(new CustomEvent('swarm:start', { detail: { seed, totalMs: built.total, pieces: pieces.length } }));
  if (params.get('skip') === '1') tl.progress(1);
}

/** Ends the intro at once on its end state (a resize, a hidden tab). */
function skip() {
  if (playing && playing !== 'loading') playing.progress(1);
}
function onHidden() {
  if (document.visibilityState === 'hidden') skip();
}

/* ------------------------------------------------------------ start */
function replay() {
  if (playing || reducedQ.matches) return;
  if (scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  play();
}

if (!reducedQ.matches && html.dataset.motion !== 'off') {
  replayButton = document.createElement('button');
  replayButton.type = 'button';
  replayButton.className = 'swarm-replay';
  replayButton.textContent = 'Replay intro';
  replayButton.addEventListener('click', replay);
  document.body.append(replayButton);
}
reducedQ.addEventListener?.('change', (e) => {
  if (!e.matches) return;
  skip();
  settle();
  replayButton?.remove();
  replayButton = null;
});

if (html.classList.contains('swarm-intro')) {
  // the page may have opened scrolled (a link to a section, or back from a case study)
  if (scrollY > innerHeight / 2) {
    settle();
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* ignore */ }
  } else {
    play();
  }
}
