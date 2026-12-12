/*
  fx/swarm.js: the swarm on every page that loads it: the home page and the five case pages
  (ADR-0008 to ADR-0011). Five labelled cursors (Planner, Architect, Designer, Writer, and Roshni,
  who reviews) build the page in front of the visitor:

  - the intro: on every load (a reload too), the first screen starts empty. The Planner rules the
    columns, the builders drag out a frame for each piece (a wireframe of the page), then build each
    piece into its frame; the Writer types the headline, the Designer inks the main button and
    Roshni checks every piece (about ten seconds);
  - on scroll: each section, and the footer, is emptied just before it comes into view (while still
    off screen) and built the same way as it enters, the Writer typing its heading (once per page load).

  The page's head line (index.html, and scripts/build_case_pages.py for the case pages) decides
  whether the intro plays and sets html.swarm-intro before the first paint, so fx/swarm.css paints
  the first screen's pieces clipped away; it never plays under reduced motion, data-motion="off" or
  ?skip=1, and neither do the sections.
  Pieces are hidden by clip-path only: the layout never changes (no layout shift) and the text stays
  in the page for assistive technology. The cursors' layer lives in page coordinates, so they scroll
  with the content. While anything is being built, the button at the bottom left (or Escape) skips
  it and stops the swarm for the rest of the visit; afterwards the same button replays the intro.
  GSAP (fx/vendor/gsap.min.js) is fetched only when something plays.
*/
const html = document.documentElement;
const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
const phoneQ = matchMedia('(max-width: 47.99rem)');
const motionOK = () => !reducedQ.matches && html.dataset.motion !== 'off' && !/[?&]skip=1(&|$)/.test(location.search);

/* the first screen's pieces, top to bottom (fx/swarm.css hides the same list before the first paint;
   a piece a page does not have, or does not show, is skipped). On a case page the hero picture is
   where the home page's screenshot morphs to (fx.css view transitions), so it is already there. */
const HERO_PIECES = [
  ['.nav .nav__logo', 'logo'],
  ['.nav .nav__links', 'menu'],
  ['.nav .nav__actions', 'actions'],
  ['.nav .nav__toggle', 'menu'],
  ['.hero__kicker', 'kicker'],
  ['.hero h1', 'headline'],
  ['.hero__lead', 'lead'],
  ['.hero .btn-row', 'buttons'],
  ['.hero__facts', 'facts'],
  ['body[data-page="index"] .hero__media', 'photo'],
];
/* the parts the cursors build on scroll, and the pieces of each: its heading block, lists, cards,
   screenshot frames, questions, tool columns, the closing link, and the footer's button and columns.
   Sections that run one of the kit's own scroll moments (the statement, pinned chapters, the
   developing picture) are left to it. */
const SECTIONS = 'main > section.section:not(.statement):not([data-moment]), footer.closing';
const SECTION_PIECES = '.section-head, .rows, .card, .frame:not(.mo-pc__visuals), .stack-5 > p, .faq, .stack-4 > :is(h3, p), .closing__cta > .btn, .closing__links .grid, .footer__legal';
const NAMES = { 'section-head': 'heading', rows: 'list', card: 'card', frame: 'screen', faq: 'questions', btn: 'button', footer__legal: 'legal', grid: 'links' };

const CAST = [
  { id: 'planner', name: 'Planner', ink: '#0a6e9e' },
  { id: 'architect', name: 'Architect', ink: '#c2361f' },
  { id: 'designer', name: 'Designer', ink: '#a8246f' },
  { id: 'writer', name: 'Writer', ink: '#1c7343' },
  { id: 'reviewer', name: 'Roshni', ink: '#9a5b00' },
];
const PHONE_CAST = ['planner', 'architect', 'writer', 'reviewer'];

/* the feel, in ms and px: unhurried, so each frame and each build can be followed */
const T = {
  introBudget: 9500, sectionBudget: 7500, minPace: 0.6,
  swarm: 650, stagger: 60, flash: 1000, press: 180, frame: 820, release: 120, fill: 950, swatch: 800, parkMs: 520,
  review: 1300, reviewPer: 240, hold: 700,
  typeMin: 60, typeMax: 120, typeSkew: 1.6,
  fittsA: 220, fittsB: 170, minWidth: 24, travelMin: 140,
  caret: { x: 4, y: -6 }, check: { x: 40, y: 28 },
  parkPoint: { margin: 72, spacing: 30 }, spread: 30,
};
const PATH = { curvature: 0.18, jitter: 3, overshoot: 10, overshootMin: 0.5, settle: 0.18 };
const EASE = { swarm: 'power3.out', travel: 'power2.inOut', frame: 'power2.inOut', fill: 'power1.inOut', park: 'power1.in' };
/* a piece not built yet: clipped to nothing from its top-left corner (the layout is untouched) */
const EMPTY = 'inset(0 100% 100% 0)';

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
const params = new URLSearchParams(location.search);
const baseSeed = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) : Math.floor(Math.random() * 2 ** 31);
let runs = 0;

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/* Fitts's law: a + b·log2(1 + D/W) */
const fitts = (d, w) => T.fittsA + T.fittsB * Math.log2(1 + Math.max(0, d) / Math.max(w, T.minWidth));

/* a curved path that overshoots a little along its direction, then settles */
function path(from, to, rng, overshoot = true) {
  const d = dist(from, to);
  const dir = d > 0 ? { x: (to.x - from.x) / d, y: (to.y - from.y) / d } : { x: 0, y: 0 };
  const n = { x: -dir.y, y: dir.x };
  const bend = d * PATH.curvature * (rng() * 2 - 1);
  const wob = Math.min(PATH.jitter, d * PATH.curvature);
  const c = (t) => { const b = lerp(from, to, t); return { x: b.x + n.x * bend + (rng() * 2 - 1) * wob, y: b.y + n.y * bend + (rng() * 2 - 1) * wob }; };
  const amount = overshoot ? Math.min(PATH.overshoot, d * PATH.curvature) * (PATH.overshootMin + (1 - PATH.overshootMin) * rng()) : 0;
  return { from, c1: c(1 / 3), c2: c(2 / 3), over: clampP({ x: to.x + dir.x * amount, y: to.y + dir.y * amount }), to, settle: overshoot ? PATH.settle : 0 };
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

/* ------------------------------------------------------------ the page, in page coordinates */
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const pageW = () => document.documentElement.clientWidth;
const pageH = () => document.documentElement.scrollHeight;
const clampP = (p) => ({ x: Math.min(Math.max(p.x, 0), pageW()), y: Math.min(Math.max(p.y, 0), pageH()) });
const checkAt = (r) => ({ x: r.x + r.w - Math.min(T.check.x, r.w / 2), y: r.y + Math.min(T.check.y, r.h / 2) });
/* the bottom-right corner of the screen, where the cursors wait */
const parkAt = (i) => ({ x: scrollX + innerWidth - T.parkPoint.margin - i * T.parkPoint.spacing, y: scrollY + innerHeight - T.parkPoint.margin });
/* empty a piece, and show it again; only what the swarm sets is touched (fx.js moves buttons by an
   inline translate) */
const hide = (el) => { el.classList.add('swarm-piece'); el.style.clipPath = EMPTY; };
const clearInline = (el) => { el.classList.remove('swarm-piece'); el.style.removeProperty('clip-path'); };
const unink = (el) => el?.style.removeProperty('filter');

/* ------------------------------------------------------------ the cursors' layer */
function makeLayer(cast) {
  const layer = document.createElement('div');
  layer.className = 'swarm';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.height = `${pageH()}px`;
  const add = (cls, parent = layer, tag = 'div') => { const el = document.createElement(tag); el.className = cls; parent.append(el); return el; };
  const guides = add('swarm-guides');
  for (let i = 0; i < 12; i += 1) guides.append(document.createElement('span'));
  const caret = add('swarm-caret');
  const swatch = add('swarm-swatch');
  add('swarm-chip', swatch, 'span');
  add('', swatch, 'span').textContent = 'accent';
  const actors = new Map();
  for (const c of cast) {
    const el = add('swarm-cursor');
    el.style.setProperty('--ink', c.ink);
    el.innerHTML = '<svg class="swarm-pointer" viewBox="0 0 18 24"><path d="M1 1 L1 20 L6 15 L10 23 L13 22 L9 14 L16 14 Z"/></svg>';
    const tag = add('swarm-tag', el, 'span');
    add('swarm-role', tag, 'span').textContent = c.name;
    const task = add('swarm-task', tag, 'span');
    actors.set(c.id, { el, tag, task, ink: c.ink, x: 0, tagW: 0, flipped: false, nudge: 0 });
  }
  /* a frame a builder drags out: dashed, named, with its size while it is drawn */
  const frame = (ink, name) => {
    const el = add('swarm-frame');
    el.style.setProperty('--ink', ink);
    add('swarm-frame-name', el, 'span').textContent = name;
    const size = add('swarm-frame-size', el, 'span');
    return { el, size };
  };
  const tick = (ink) => { const el = add('swarm-tick'); el.style.setProperty('--ink', ink); return el; };
  document.body.append(layer);
  return { layer, guides, caret, swatch, actors, frame, tick };
}

/* The Writer types a copy of a heading over the real one, which stays in place, unseen until the copy
   is done (and is what assistive technology reads). Computed styles are copied element by element,
   so the copy keeps the heading's font, italics and line breaks outside its section. */
const COPIED = ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'line-height', 'letter-spacing', 'word-spacing', 'color', 'text-transform', 'font-variation-settings', 'font-feature-settings', 'font-optical-sizing', 'text-wrap', 'white-space', 'display', 'vertical-align', 'text-align'];
function inkCopy(heading, layer) {
  const home = rectOf(heading);
  const copy = heading.cloneNode(true);
  copy.removeAttribute('id');
  copy.style.removeProperty('clip-path'); // the heading may be emptied already: the copy must not be
  const from = [heading, ...heading.querySelectorAll('*')];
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
  return { heading, copy, chars: chars.map((el) => { const r = rectOf(el); return { el, x: r.x + r.w, y: r.y, h: r.h }; }) };
}

/* ------------------------------------------------------------ the schedule */
/* Who does what, and when, at a given pace (1 = the full feel; lower is quicker). Greedy: first the
   wireframe, each frame dragged out by the builder who would finish it first; then the build, each
   piece swept into its frame the same way (never before its frame is drawn); the Writer types the
   heading once its frame is there; the Designer inks the main button once it is built; Roshni
   checks every piece, last; each cursor parks when it is done. */
function plan(job, cast, pace, rng) {
  const s = [];
  const dur = (ms) => ms * pace;
  const o = job.origin;
  const cur = cast.map((c, i) => ({ ...c, i, pos: clampP({ x: o.x + Math.cos((i / cast.length) * 2 * Math.PI) * T.spread, y: o.y + Math.sin((i / cast.length) * 2 * Math.PI) * T.spread }), free: T.swarm }));
  const late = cur.length > 1 ? cur.find((c) => c.id === 'reviewer') : null; // Roshni comes in only to review
  cur.forEach((c, i) => {
    if (c === late) { c.pos = parkAt(i); return; }
    const t0 = Math.min(i * T.stagger, T.swarm / 2);
    s.push({ c: c.id, k: 'swarm', t: t0, d: T.swarm - t0, to: c.pos });
  });
  const reach = (c, to, w) => Math.max(T.travelMin, fitts(dist(c.pos, to), w) * pace);
  const travel = (c, to, w) => {
    const d = reach(c, to, w);
    s.push({ c: c.id, k: 'travel', t: c.free, d, p: path(c.pos, to, rng) });
    c.free += d;
    c.pos = to;
  };
  const say = (c, words) => s.push({ c: c.id, k: 'say', t: c.free, words });
  const who = (id) => cur.find((c) => c.id === id);
  const soonest = (list, finish) => list.reduce((best, m) => (finish(m) < finish(best) ? m : best));

  /* the grid */
  const planner = who('planner') || cur[0];
  say(planner, 'ruling columns');
  s.push({ c: planner.id, k: 'flash', t: planner.free, d: dur(T.flash) });
  planner.free += dur(T.flash);

  const writer = who('writer');
  const reviewer = who('reviewer') || cur[cur.length - 1];
  const builders = cur.filter((c) => c !== writer && c !== reviewer);
  if (builders.length === 0) builders.push(cur[0]);
  const heading = job.ink?.heading;
  const framed = new Map();
  const built = new Map();
  const frames = [];

  /* 1. the wireframe: a frame for every piece, dragged out corner to corner */
  for (const piece of job.pieces) {
    const r = piece.home;
    const from = clampP({ x: r.x, y: r.y });
    const to = clampP({ x: r.x + r.w, y: r.y + r.h });
    const w = Math.min(r.w, r.h);
    const work = dur(T.press) + dur(T.frame) + dur(T.release);
    const c = soonest(builders, (m) => m.free + reach(m, from, w) + work);
    say(c, `framing ${piece.tag}`);
    travel(c, from, w);
    s.push({ c: c.id, k: 'press', t: c.free, d: dur(T.press) });
    c.free += dur(T.press);
    const step = { c: c.id, k: 'frame', t: c.free, d: dur(T.frame), piece, from, to, open: piece.el === heading };
    s.push(step);
    frames.push(step);
    c.free += dur(T.frame);
    c.pos = to;
    c.free += dur(T.release);
    framed.set(piece, c.free);
  }

  /* 2. the build: each piece swept into its frame, across a wide one, down a tall one (a piece that
     is the heading itself is typed instead) */
  for (const piece of job.pieces) {
    if (piece.el === heading) continue;
    const r = piece.home;
    const wide = r.w > r.h * 1.5;
    const from = clampP(wide ? { x: r.x, y: r.y + r.h / 2 } : { x: r.x + r.w / 2, y: r.y });
    const to = clampP(wide ? { x: r.x + r.w, y: r.y + r.h / 2 } : { x: r.x + r.w / 2, y: r.y + r.h });
    const w = Math.min(r.w, r.h);
    const c = soonest(builders, (m) => Math.max(m.free + reach(m, from, w), framed.get(piece)) + dur(T.fill));
    say(c, `building ${piece.tag}`);
    travel(c, from, w);
    c.free = Math.max(c.free, framed.get(piece));
    s.push({ c: c.id, k: 'fill', t: c.free, d: dur(T.fill), piece, from, to, wide });
    c.free += dur(T.fill);
    c.pos = to;
    built.set(piece, c.free);
  }

  /* the Writer types the heading into its frame */
  if (writer && job.ink) {
    const hp = job.pieces.find((p) => p.el.contains(heading));
    writer.free = Math.max(writer.free, framed.get(hp) ?? 0);
    const first = job.ink.chars[0];
    say(writer, `typing ${job.inkName}`);
    if (first) travel(writer, clampP({ x: first.x - 8, y: first.y + first.h - 4 }), T.minWidth);
    const offsets = [];
    let t = 0;
    for (let i = 0; i < job.ink.chars.length; i += 1) {
      t += (T.typeMin + (T.typeMax - T.typeMin) * rng() ** T.typeSkew) * pace;
      offsets.push(t);
    }
    s.push({ c: writer.id, k: 'type', t: writer.free, d: t, offsets });
    writer.free += t;
    if (hp) built.set(hp, Math.max(built.get(hp) ?? 0, writer.free));
  }
  for (const f of frames) f.until = built.get(f.piece) ?? framed.get(f.piece);

  /* the Designer inks the main button, once it is built */
  const designer = who('designer');
  const bp = job.button ? job.pieces.find((p) => p.el.contains(job.button)) : null;
  if (designer && bp) {
    designer.free = Math.max(designer.free, built.get(bp) ?? 0);
    say(designer, 'inking accent');
    const r = rectOf(job.button);
    travel(designer, clampP({ x: r.x + r.w / 2, y: r.y + r.h / 2 }), Math.min(r.w, r.h));
    s.push({ c: designer.id, k: 'swatch', t: designer.free, d: dur(T.swatch), at: designer.pos });
    designer.free += dur(T.swatch);
  }

  /* Roshni checks every piece, last */
  reviewer.free = Math.max(...cur.filter((c) => c !== late).map((c) => c.free));
  if (reviewer === late) s.push({ c: reviewer.id, k: 'arrive', t: reviewer.free });
  say(reviewer, 'reviewing');
  const order = [...job.pieces].sort((a, b) => a.home.y - b.home.y || a.home.x - b.home.x);
  const marks = order.map((p) => clampP(checkAt(p.home)));
  if (marks[0]) travel(reviewer, marks[0], T.minWidth);
  const legs = marks.slice(1).map((m, i) => dist(marks[i], m));
  const total = legs.reduce((a, b) => a + b, 0);
  const review = dur(Math.max(T.review, T.reviewPer * legs.length)); // more pieces, a longer look
  order.forEach((p, i) => {
    if (i > 0) {
      const d = total > 0 ? (review * legs[i - 1]) / total : review / legs.length;
      s.push({ c: reviewer.id, k: 'travel', t: reviewer.free, d, p: path(reviewer.pos, marks[i], rng, false) });
      reviewer.free += d;
      reviewer.pos = marks[i];
    }
    s.push({ c: reviewer.id, k: 'tick', t: reviewer.free, at: reviewer.pos });
  });
  // she rests on the last piece, so its tick shows too before the ticks fade
  reviewer.free += T.hold;
  const reviewed = reviewer.free;

  /* everyone parks */
  let end = 0;
  for (const c of cur) {
    s.push({ c: c.id, k: 'park', t: c.free, d: T.parkMs, to: parkAt(c.i) });
    end = Math.max(end, c.free + T.parkMs);
  }
  return { steps: s, total: end, reviewed, inks: Boolean(designer && bp) };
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

/** The running build, so a newer one (or Skip) can end it first: { end() }. */
let current = null;
let button = null;
let introPlaying = false;
const busy = () => introPlaying || current !== null;
const syncButton = () => { if (button) button.textContent = busy() ? 'Skip animation' : 'Replay intro'; };

/**
 * Plays one build. `job.pieces` hold { el, tag }, already emptied (by CSS or inline); the rest is
 * measured here. Resolves when it has ended. Throws only before anything moves.
 */
function assemble(gsap, job) {
  current?.end();
  const pieces = [];
  for (const p of job.pieces) {
    const home = rectOf(p.el);
    if (home.w === 0 || home.h === 0) { clearInline(p.el); continue; }
    hide(p.el);
    pieces.push({ ...p, home });
  }
  if (pieces.length === 0) return Promise.resolve();

  const cast = phoneQ.matches ? CAST.filter((c) => PHONE_CAST.includes(c.id)) : CAST;
  const ui = makeLayer(cast);
  const heading = job.heading && pieces.some((p) => p.el.contains(job.heading)) ? job.heading : null;
  const mainButton = job.button && pieces.some((p) => p.el.contains(job.button)) ? job.button : null;
  const ink = heading ? inkCopy(heading, ui.layer) : null;
  const run = { pieces, ink, inkName: job.inkName, button: mainButton, origin: job.origin(pieces) };
  const seed = baseSeed + runs;
  runs += 1;
  let built = plan(run, cast, 1, rngFrom(seed));
  if (built.total > job.budget) built = plan(run, cast, Math.max(T.minPace, (job.budget / built.total) * 0.97), rngFrom(seed));

  heading?.classList.add('swarm-unset');
  if (built.inks) gsap.set(mainButton, { filter: 'grayscale(1)' });
  if (job.grid) { const r = rectOf(job.grid); gsap.set(ui.guides, { x: r.x, y: r.y, width: r.w, height: Math.min(r.h, innerHeight) }); }

  return new Promise((resolve) => {
    let tl = null;
    let done = false;
    let guard = 0;
    const width = innerWidth;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      for (const p of pieces) clearInline(p.el);
      heading?.classList.remove('swarm-unset');
      unink(mainButton);
      ui.layer.remove();
      if (current === handle) current = null;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onHidden);
      syncButton();
      // nothing moves afterwards: stop GSAP's frame loop unless something else is animating
      if (!gsap.globalTimeline.getChildren().some((x) => x !== tl && x.isActive())) gsap.ticker.sleep();
      resolve();
    };
    // end the build now: run it to its last frame and, whatever happens there, show the page
    const handle = {
      end: () => {
        try { tl?.progress(1); } catch (e) { console.warn('fx/swarm.js: a build failed', e); } finally { tl?.kill(); finish(); }
      },
    };
    // a width change re-lays the page out, and a hidden tab should not leave pieces half-built: end at once
    const onResize = () => { if (innerWidth !== width) handle.end(); };
    const onHidden = () => { if (document.visibilityState === 'hidden') handle.end(); };
    // built paused, and played only once every step is in: a step that throws leaves nothing running
    tl = gsap.timeline({ paused: true, onComplete: finish });
    try {
      const sec = (ms) => ms / 1000;
      const fade = (ms) => sec(ms * 0.3);
      // a name tag that would run past the page's right edge goes on the cursor's left (when that side
      // has more room), and on a screen too narrow for either side it slides just enough to stay on
      // it: never cut off. Its width is measured when its words change, never while it moves.
      const right = pageW() - 8;
      const flip = (a, x) => {
        a.x = x;
        if (!a.tagW) a.tagW = a.tag.offsetWidth;
        const f = x + 14 + a.tagW > right && 2 * x > right - 14;
        if (a.flipped !== f) { a.flipped = f; a.el.classList.toggle('swarm-cursor--flip', f); }
        const left = f ? x + 8 - a.tagW : x + 14;
        const nudge = Math.round(left < 8 ? 8 - left : Math.min(0, right - (left + a.tagW)));
        if (a.nudge !== nudge) { a.nudge = nudge; a.tag.style.translate = nudge ? `${nudge}px 0` : ''; }
      };
      const follow = (a) => {
        const setX = gsap.quickSetter(a.el, 'x', 'px');
        return { x: (x) => { setX(x); flip(a, x); }, y: gsap.quickSetter(a.el, 'y', 'px') };
      };
      // each cursor waits at its park point (its tag placed for there, so Roshni's fits when she arrives)
      cast.forEach((c, i) => { const p = parkAt(i), a = ui.actors.get(c.id); gsap.set(a.el, { x: p.x, y: p.y, opacity: 0 }); flip(a, p.x); });
      gsap.set([ui.guides, ui.swatch, ui.caret], { opacity: 0 });

      for (const st of built.steps) {
        const a = ui.actors.get(st.c);
        const t = sec(st.t);
        switch (st.k) {
          case 'swarm':
            tl.set(a.el, { opacity: 1 }, t);
            tl.to(a.el, { x: st.to.x, y: st.to.y, duration: sec(st.d), ease: EASE.swarm, onUpdate: () => flip(a, gsap.getProperty(a.el, 'x')) }, t);
            break;
          case 'arrive':
            tl.set(a.el, { opacity: 1 }, t);
            break;
          case 'say':
            tl.call(() => { a.task.textContent = st.words; a.tagW = a.tag.offsetWidth; flip(a, a.x); }, [], t);
            break;
          case 'travel': {
            const proxy = { t: 0 };
            const set = follow(a);
            tl.to(proxy, { t: 1, duration: sec(st.d), ease: EASE.travel, onUpdate: () => { const q = at(st.p, proxy.t); set.x(q.x); set.y(q.y); } }, t);
            break;
          }
          case 'flash':
            tl.to(ui.guides, { opacity: 1, duration: fade(st.d) }, t);
            tl.to(ui.guides, { opacity: 0, duration: fade(st.d) }, t + sec(st.d) - fade(st.d));
            break;
          case 'press':
            tl.to(a.el, { scaleX: 1.12, scaleY: 0.86, duration: sec(st.d) / 2, yoyo: true, repeat: 1 }, t);
            break;
          case 'frame': {
            const r = st.piece.home;
            const f = ui.frame(a.ink, st.piece.tag);
            f.el.classList.toggle('swarm-frame--top', r.y < 24); // no room above it: its name goes inside
            gsap.set(f.el, { x: r.x, y: r.y, width: 0, height: 0, opacity: 0 });
            const proxy = { t: 0 };
            const set = follow(a);
            tl.set(f.el, { opacity: 1 }, t);
            tl.to(proxy, {
              t: 1, duration: sec(st.d), ease: EASE.frame,
              onUpdate: () => {
                const q = lerp(st.from, st.to, proxy.t);
                set.x(q.x); set.y(q.y);
                const w = r.w * proxy.t, h = r.h * proxy.t;
                f.el.style.width = `${w}px`;
                f.el.style.height = `${h}px`;
                f.size.textContent = `${Math.round(w)} × ${Math.round(h)}`;
              },
            }, t);
            tl.to(f.size, { opacity: 0, duration: fade(st.d) }, t + sec(st.d) + 0.15);
            // the heading's own frame opens at once: the Writer types into it
            if (st.open) tl.call(() => st.piece.el.style.removeProperty('clip-path'), [], t + sec(st.d));
            tl.to(f.el, { opacity: 0, duration: sec(T.parkMs) }, sec(st.until));
            break;
          }
          case 'fill': {
            const el = st.piece.el;
            const proxy = { t: 0 };
            const set = follow(a);
            tl.to(proxy, {
              t: 1, duration: sec(st.d), ease: EASE.fill,
              onUpdate: () => {
                const q = lerp(st.from, st.to, proxy.t);
                set.x(q.x); set.y(q.y);
                const rest = ((1 - proxy.t) * 100).toFixed(2);
                el.style.clipPath = st.wide ? `inset(0 ${rest}% 0 0)` : `inset(0 0 ${rest}% 0)`;
              },
            }, t);
            tl.call(() => el.style.removeProperty('clip-path'), [], t + sec(st.d));
            break;
          }
          case 'type':
            if (!ink) break;
            st.offsets.forEach((off, i) => {
              const ch = ink.chars[i];
              if (!ch) return;
              tl.set(ch.el, { visibility: 'visible' }, t + sec(off));
              tl.set(ui.caret, { x: ch.x, y: ch.y, height: ch.h, opacity: 1 }, t + sec(off));
              tl.set(a.el, { x: ch.x + T.caret.x, y: ch.y + ch.h + T.caret.y, onComplete: () => flip(a, ch.x) }, t + sec(off));
            });
            tl.set(ui.caret, { opacity: 0 }, t + sec(st.d));
            tl.call(() => ink.heading.classList.remove('swarm-unset'), [], t + sec(st.d));
            tl.to(ink.copy, { opacity: 0, duration: fade(T.parkMs) }, t + sec(st.d));
            break;
          case 'swatch':
            tl.set(ui.swatch, { x: st.at.x, y: st.at.y }, t);
            tl.to(ui.swatch, { opacity: 1, duration: fade(st.d) }, t);
            tl.to(mainButton, { filter: 'grayscale(0)', duration: sec(st.d) / 2 }, t + sec(st.d) / 4);
            tl.to(ui.swatch, { opacity: 0, duration: fade(st.d) }, t + sec(st.d) - fade(st.d));
            break;
          case 'tick': {
            const tick = ui.tick(a.ink);
            gsap.set(tick, { x: st.at.x, y: st.at.y, opacity: 0 });
            tl.to(tick, { opacity: 1, duration: fade(T.review) }, t);
            tl.to(tick, { opacity: 0, duration: sec(T.parkMs) }, sec(built.reviewed));
            break;
          }
          case 'park':
            tl.to(a.el, { x: st.to.x, y: st.to.y, opacity: 0, duration: sec(st.d), ease: EASE.park, onUpdate: () => flip(a, gsap.getProperty(a.el, 'x')) }, t);
            break;
        }
      }
    } catch (e) {
      tl.kill();
      ui.layer.remove();
      throw e; // play() shows the pieces
    }
    current = handle;
    syncButton();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onHidden);
    // a watchdog: if the build has not ended well after its last step (a callback threw), show the page
    guard = setTimeout(handle.end, built.total + 4000);
    tl.play();
    document.dispatchEvent(new CustomEvent('swarm:start', { detail: { name: job.name, seed, totalMs: built.total, pieces: pieces.length } }));
  });
}

/** Runs a build; on any error before it plays, the pieces are simply shown. */
async function play(job) {
  const reset = () => {
    job.pieces.forEach((p) => clearInline(p.el));
    job.heading?.classList.remove('swarm-unset');
    unink(job.button);
  };
  let gsap;
  try {
    gsap = await loadGsap();
  } catch {
    reset();
    return;
  }
  // skipped while GSAP was loading: build nothing (the intro clears this flag before it plays)
  if (skipped) { reset(); return; }
  try {
    await assemble(gsap, job);
  } catch (e) {
    console.warn('fx/swarm.js: the swarm could not play', e);
    document.querySelectorAll('.swarm').forEach((el) => el.remove());
    reset();
    current = null;
    syncButton();
  }
}

/* ------------------------------------------------------------ the intro */
/* where the cursors gather for a build below the first screen: over its first piece */
const overFirst = (ps) => {
  const r = ps[0]?.home;
  return r ? { x: r.x + Math.min(r.w, innerWidth) / 2, y: r.y + 40 } : { x: scrollX + innerWidth / 2, y: scrollY + innerHeight / 2 };
};
const heroJob = () => ({
  name: 'intro',
  pieces: HERO_PIECES.map(([sel, tag]) => ({ el: document.querySelector(sel), tag })).filter((p) => p.el),
  heading: document.querySelector('.hero h1'),
  inkName: 'headline',
  button: document.querySelector('.hero .btn-row .btn, .hero .btn-row a'),
  grid: document.querySelector('.hero .wrap'),
  budget: T.introBudget,
  origin: (pieces) => {
    const h = pieces.find((p) => p.tag === 'headline')?.home;
    return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2 } : { x: scrollX + innerWidth / 2, y: scrollY + innerHeight / 2 };
  },
});

/* Skip: end what is being built and build nothing more on this visit (the intro can still be replayed) */
let skipped = false;
const stoppers = new Set();
function skip() {
  skipped = true;
  current?.end();
  for (const stop of stoppers) stop();
  stoppers.clear();
}

async function intro() {
  if (introPlaying) return;
  introPlaying = true;
  skipped = false;
  syncButton();
  const job = heroJob();
  await loadGsap().catch(() => { /* play() shows the pieces */ });
  // the headline's letters are measured for the Writer: wait for the web fonts, but not for long
  await Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]);
  // too slow (the CSS safety mark has already shown the page) or skipped: it stays as it is
  const tooLate = skipped || (html.classList.contains('swarm-safe') && !html.classList.contains('swarm-playing'));
  if (!tooLate) job.pieces.forEach((p) => hide(p.el)); // the same clip inline, so nothing flashes at the handover
  html.classList.add('swarm-playing');
  html.classList.remove('swarm-intro', 'swarm-safe');
  if (tooLate) job.pieces.forEach((p) => clearInline(p.el));
  else {
    // a first-screen piece that is mostly below the screen (a small phone's hero picture) is not built
    // out of sight: it is built like a section's, when it scrolls into view
    const below = job.pieces.filter((p) => { const r = p.el.getBoundingClientRect(); return r.top + r.height / 2 > innerHeight; });
    if (below.length > 0) {
      job.pieces = job.pieces.filter((p) => !below.includes(p));
      const later = {
        name: 'hero', pieces: below, inkName: job.inkName, grid: null, budget: T.sectionBudget, origin: overFirst,
        heading: below.some((p) => p.el.contains(job.heading)) ? job.heading : null,
        button: below.some((p) => p.el.contains(job.button)) ? job.button : null,
      };
      if (queueBuild) queueBuild(later);
      else below.forEach((p) => clearInline(p.el));
    }
    await play(job);
  }
  introPlaying = false;
  syncButton();
  document.dispatchEvent(new CustomEvent('swarm:done', { detail: { name: 'intro' } }));
}

/* ------------------------------------------------------------ the sections, on scroll */
/** Set while the sections are watched: hands them a build to play when its pieces scroll into view. */
let queueBuild = null;

function sectionJob(section) {
  const all = [...section.querySelectorAll(SECTION_PIECES)];
  const pieces = all
    .filter((el) => !all.some((other) => other !== el && other.contains(el)))
    .map((el) => {
      const kind = Object.keys(NAMES).find((k) => el.classList.contains(k));
      const tag = kind ? NAMES[kind] : el.matches('h3') ? 'title' : el.querySelector('a') ? 'link' : 'text';
      return { el, tag };
    });
  return {
    name: section.id || 'section',
    pieces,
    heading: section.querySelector('.section-head h2'),
    inkName: 'heading',
    button: section.querySelector('.btn--primary'),
    grid: section.querySelector(':scope > .wrap'),
    budget: T.sectionBudget,
    origin: overFirst,
  };
}

function watchSections() {
  const jobs = new WeakMap(); // an emptied piece -> the build it belongs to
  const waiting = new Set(); // builds whose pieces are emptied, not started yet
  const hero = document.querySelector('.hero');
  // a section wholly on screen when the page opens is left as it is
  const fresh = [...document.querySelectorAll(SECTIONS)]
    .filter((s) => !s.querySelector('[data-moment]')) // a section holding a kit moment is left to it
    .filter((s) => s.getBoundingClientRect().bottom > innerHeight); // some of it is still below the screen

  /* while the intro plays and the first screen still fills half the screen, a build waits for it (the
     team finishes the first screen first); scrolled further than that, the intro ends at once */
  const holding = () => introPlaying && hero !== null && hero.getBoundingClientRect().bottom > innerHeight / 2;
  /* in view: one of its emptied pieces has come a quarter of the way up the screen (going down that is
     the topmost; going back up, or landing mid-section from a link, whichever shows first), so build */
  const start = (job) => {
    if (!waiting.has(job)) return;
    if (holding()) { job.ready = true; return; }
    waiting.delete(job);
    for (const p of job.pieces) { jobs.delete(p.el); enter.unobserve(p.el); }
    play(job).then(() => document.dispatchEvent(new CustomEvent('swarm:done', { detail: { name: job.name } })));
  };
  const enter = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && jobs.has(e.target)) start(jobs.get(e.target));
  }, { rootMargin: '0px 0px -25% 0px' });
  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  const startHeld = () => { for (const job of [...waiting]) if (job.ready) start(job); };
  /* on scroll, a held build goes once the first screen has scrolled half away; and at the very end of
     the page a piece may never come a quarter of the way up: once the page can scroll no further,
     build whatever is waiting on screen */
  const onScroll = () => {
    if (waiting.size === 0) return;
    startHeld();
    if (scrollY + innerHeight < pageH() - 2) return;
    for (const job of [...waiting]) if (job.pieces.some((p) => onScreen(p.el))) start(job);
  };
  const onIntroDone = (e) => { if (e.detail?.name === 'intro') startHeld(); };
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('swarm:done', onIntroDone);

  /* coming close: empty the pieces still wholly below the screen (never one the visitor can see) and
     show fx's reveals in them as done. A section straddling the fold at load (a phone's address bar
     moves the fold) gets only its hidden pieces built, when they arrive. */
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      const job = sectionJob(e.target);
      job.pieces = job.pieces.filter((p) => p.el.getBoundingClientRect().top >= innerHeight);
      if (job.pieces.length === 0) continue;
      if (!job.pieces.some((p) => p.el.contains(job.heading))) job.heading = null;
      if (!job.pieces.some((p) => p.el.contains(job.button))) job.button = null;
      for (const p of job.pieces) {
        if (p.el.matches('.fx-split, .fx-rise, .fx-curtain')) p.el.classList.add('is-in', 'fx-done');
        p.el.querySelectorAll('.fx-split, .fx-rise, .fx-curtain').forEach((el) => el.classList.add('is-in', 'fx-done'));
        hide(p.el);
      }
      waiting.add(job);
      for (const p of job.pieces) { jobs.set(p.el, job); enter.observe(p.el); }
      loadGsap().catch(() => job.pieces.forEach((p) => clearInline(p.el)));
    }
  }, { rootMargin: '0px 0px 60% 0px' });

  for (const s of fresh) near.observe(s);
  queueBuild = (job) => {
    // a replayed intro's leftovers take the place of the last one's
    for (const old of [...waiting]) if (old.pieces.some((p) => job.pieces.some((q) => q.el === p.el))) waiting.delete(old);
    waiting.add(job);
    for (const p of job.pieces) { jobs.set(p.el, job); enter.observe(p.el); }
  };
  stoppers.add(() => {
    queueBuild = null;
    near.disconnect();
    enter.disconnect();
    removeEventListener('scroll', onScroll);
    document.removeEventListener('swarm:done', onIntroDone);
    for (const job of waiting) job.pieces.forEach((p) => clearInline(p.el));
    waiting.clear();
  });
}

/* ------------------------------------------------------------ start */
function replay() {
  if (introPlaying || reducedQ.matches) return;
  if (scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  heroJob().pieces.forEach((p) => hide(p.el));
  intro();
}

if (!reducedQ.matches && html.dataset.motion !== 'off') {
  // first in the page, so it is the first stop for the keyboard while the intro plays
  button = document.createElement('button');
  button.type = 'button';
  button.className = 'swarm-replay';
  button.addEventListener('click', () => (busy() ? skip() : replay()));
  document.body.prepend(button);
  syncButton();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && busy()) skip(); });
/* the keyboard's focus on a piece not built yet could not be seen: show the page */
const keyboardFocus = (el) => { try { return el.matches(':focus-visible'); } catch { return true; } };
document.addEventListener('focusin', (e) => {
  const piece = e.target instanceof Element ? e.target.closest('.swarm-piece') : null;
  if (piece && piece.style.clipPath && keyboardFocus(e.target)) skip();
});
reducedQ.addEventListener?.('change', (e) => {
  if (!e.matches) return;
  skip();
  document.querySelectorAll('.swarm').forEach((el) => el.remove());
  button?.remove();
  button = null;
});

if (html.classList.contains('swarm-intro')) {
  // the page may open scrolled: a link to a section (the browser scrolls to it after this runs)
  let target = null;
  try { target = location.hash.length > 1 ? document.querySelector(decodeURIComponent(location.hash)) : null; } catch { /* not a selector */ }
  if (scrollY > innerHeight / 2 || (target && target.getBoundingClientRect().top > innerHeight / 2)) {
    html.classList.remove('swarm-intro', 'swarm-safe');
    html.classList.add('swarm-playing');
    document.dispatchEvent(new CustomEvent('swarm:done', { detail: { name: 'intro' } }));
  } else {
    intro();
  }
}
if (motionOK()) watchSections();
