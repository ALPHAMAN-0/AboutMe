/*
  fx/swarm.js: the swarm on every page that loads it: the home page and the five case pages
  (ADR-0008, ADR-0009, ADR-0010). Five labelled cursors (Planner, Architect, Designer, Writer,
  Reviewer) assemble the page in front of the visitor:

  - the intro: on every load (a reload too), the first screen's pieces paint slightly scattered and
    the cursors gather, flash the column grid, drag each piece home, ink the headline, ink the main
    button and tick each piece (about five seconds);
  - on scroll: each section's pieces scatter just before it comes into view (while still off screen)
    and the cursors assemble it as it enters, the Writer inking its heading (once per page load).

  The page's head line (index.html, and scripts/build_case_pages.py for the case pages) decides
  whether the intro plays and sets html.swarm-intro before the first paint, so fx/swarm.css paints
  the first screen scattered; it never plays under reduced motion, data-motion="off" or ?skip=1,
  and neither do the sections.
  Pieces only ever move by transform: no layout shift, no hidden text. The cursors' layer lives in
  page coordinates, so they scroll with the content. A "Replay intro" button plays the intro again.
  GSAP (fx/vendor/gsap.min.js) is fetched only when something plays.
*/
const html = document.documentElement;
const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
const phoneQ = matchMedia('(max-width: 47.99rem)');
const motionOK = () => !reducedQ.matches && html.dataset.motion !== 'off' && !/[?&]skip=1(&|$)/.test(location.search);

/* the first screen's pieces, in reading order (fx/swarm.css gives each its scattered start; a piece
   a page does not have is skipped, and one whose scatter is zero is left still) */
const HERO_PIECES = [
  ['.hero__kicker', 'kicker'],
  ['.hero h1', 'headline'],
  ['.hero__lead', 'lead'],
  ['.hero .btn-row', 'buttons'],
  ['.hero__facts', 'facts'],
  ['.hero__media', 'photo'],
  ['.nav .nav__logo', 'logo'],
  ['.nav .nav__links', 'menu'],
  ['.nav .nav__actions', 'actions'],
];
/* the sections the cursors assemble on scroll, and the pieces of each: its heading block, lists,
   cards, screenshot frames, questions, tool columns and the closing link. Sections that run one of
   the kit's own scroll moments (the statement, pinned chapters, the developing picture) are left to it. */
const SECTIONS = 'main > section.section:not(.statement):not([data-moment])';
const SECTION_PIECES = '.section-head, .rows, .card, .frame:not(.mo-pc__visuals), .stack-5 > p, .faq, .stack-4 > :is(h3, p)';
const NAMES = { 'section-head': 'heading', rows: 'list', card: 'card', frame: 'screen', faq: 'questions' };

const CAST = [
  { id: 'planner', name: 'Planner', ink: '#0a6e9e' },
  { id: 'architect', name: 'Architect', ink: '#c2361f' },
  { id: 'designer', name: 'Designer', ink: '#a8246f' },
  { id: 'writer', name: 'Writer', ink: '#1c7343' },
  { id: 'reviewer', name: 'Reviewer', ink: '#15171b' },
];
const PHONE_CAST = ['architect', 'writer', 'reviewer'];

/* the feel, in ms and px: unhurried, so each move can be followed */
const T = {
  introBudget: 5200, sectionBudget: 4200, minPace: 0.6,
  swarm: 480, stagger: 40, flash: 700, press: 150, drag: 700, release: 90, swatch: 560, review: 900, parkMs: 420,
  typeMin: 45, typeMax: 95, typeSkew: 1.6,
  fittsA: 180, fittsB: 140, minWidth: 24, travelMin: 120,
  grab: { x: 40, y: 28 }, caret: { x: 4, y: -6 },
  parkPoint: { margin: 72, spacing: 30 }, spread: 30,
  scatter: { x: 60, y: [24, 70], r: 4 },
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

/* ------------------------------------------------------------ the page, in page coordinates */
const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const pageW = () => document.documentElement.clientWidth;
const pageH = () => document.documentElement.scrollHeight;
const clampP = (p) => ({ x: Math.min(Math.max(p.x, 0), pageW()), y: Math.min(Math.max(p.y, 0), pageH()) });
const grabAt = (r) => ({ x: r.x + Math.min(T.grab.x, r.w / 2), y: r.y + Math.min(T.grab.y, r.h / 2) });
const checkAt = (r) => ({ x: r.x + r.w - Math.min(T.grab.x, r.w / 2), y: r.y + Math.min(T.grab.y, r.h / 2) });
/* the bottom-right corner of the screen, where the cursors wait */
const parkAt = (i) => ({ x: scrollX + innerWidth - T.parkPoint.margin - i * T.parkPoint.spacing, y: scrollY + innerHeight - T.parkPoint.margin });
const clearInline = (el) => { for (const prop of ['transform', 'translate', 'rotate', 'scale']) el.style.removeProperty(prop); };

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

/* The Writer inks a copy of a heading over the real one, which stays in place (and is what
   assistive technology reads). Computed styles are copied element by element, so the copy keeps the
   heading's font, italics and line breaks outside its section. */
const COPIED = ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'line-height', 'letter-spacing', 'word-spacing', 'color', 'text-transform', 'font-variation-settings', 'font-feature-settings', 'font-optical-sizing', 'text-wrap', 'white-space', 'display', 'vertical-align', 'text-align'];
function inkCopy(heading, layer) {
  const home = rectOf(heading);
  const copy = heading.cloneNode(true);
  copy.removeAttribute('id');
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
/* Who does what, and when, at a given pace (1 = the full feel; lower is quicker). Greedy: each
   piece goes to the mover who would finish it first; the Writer inks the heading once its piece is
   home; the Designer inks the main button (the intro only); the Reviewer proofs last; each cursor
   parks when it is done. */
function plan(job, cast, pace, rng) {
  const s = [];
  const dur = (ms) => ms * pace;
  const o = job.origin;
  const cur = cast.map((c, i) => ({ ...c, i, pos: clampP({ x: o.x + Math.cos((i / cast.length) * 2 * Math.PI) * T.spread, y: o.y + Math.sin((i / cast.length) * 2 * Math.PI) * T.spread }), free: T.swarm }));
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
  let headingHome = 0;
  for (const piece of job.pieces) {
    const grab = clampP(grabAt(piece.scattered));
    const drop = clampP(grabAt(piece.home));
    const w = Math.min(piece.home.w, piece.home.h);
    const work = dur(T.press) + dur(T.drag) + dur(T.release);
    const finish = (m) => m.free + Math.max(T.travelMin, fitts(dist(m.pos, grab), w) * pace) + work;
    const c = movers.reduce((best, m) => (finish(m) < finish(best) ? m : best));
    say(c, `moving ${piece.tag}`);
    travel(c, grab, w);
    s.push({ c: c.id, k: 'press', t: c.free, d: dur(T.press), piece });
    c.free += dur(T.press);
    s.push({ c: c.id, k: 'drag', t: c.free, d: dur(T.drag), piece, from: grab, to: drop });
    c.free += dur(T.drag);
    c.pos = drop;
    c.free += dur(T.release);
    if (job.ink && piece.el.contains(job.ink.heading)) headingHome = c.free;
  }

  /* the Writer inks the heading once it is home */
  if (writer && job.ink) {
    writer.free = Math.max(writer.free, headingHome);
    const first = job.ink.chars[0];
    say(writer, `setting ${job.inkName}`);
    if (first) travel(writer, clampP({ x: first.x - 8, y: first.y + first.h - 4 }), T.minWidth);
    const offsets = [];
    let t = 0;
    for (let i = 0; i < job.ink.chars.length; i += 1) {
      t += T.typeMin + (T.typeMax - T.typeMin) * rng() ** T.typeSkew * pace;
      offsets.push(t);
    }
    s.push({ c: writer.id, k: 'type', t: writer.free, d: t, offsets });
    writer.free += t;
  }

  /* the Designer inks the main button (the intro only) */
  const designer = who('designer');
  if (designer && job.button) {
    say(designer, 'inking accent');
    const r = rectOf(job.button);
    travel(designer, clampP({ x: r.x + r.w / 2, y: r.y + r.h / 2 }), Math.min(r.w, r.h));
    s.push({ c: designer.id, k: 'swatch', t: designer.free, d: dur(T.swatch), at: designer.pos });
    designer.free += dur(T.swatch);
  }

  /* the Reviewer proofs every piece, last */
  const reviewer = who('reviewer') || cur[cur.length - 1];
  reviewer.free = Math.max(...cur.map((c) => c.free));
  say(reviewer, 'proofing');
  const order = [...job.pieces].sort((a, b) => a.home.y - b.home.y || a.home.x - b.home.x);
  const marks = order.map((p) => clampP(checkAt(p.home)));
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

/** The running assembly's timeline, so a newer one can finish it first. */
let current = null;
let replayButton = null;

/**
 * Plays one assembly. `job.pieces` hold { el, tag, sc } (sc: the scatter, already applied by CSS or
 * inline); the rest is measured here. Resolves when it has ended. Throws only before anything moves.
 */
function assemble(gsap, job) {
  current?.progress(1);
  const pieces = [];
  for (const p of job.pieces) {
    gsap.set(p.el, { clearProps: 'transform' });
    clearInline(p.el);
    const home = rectOf(p.el);
    if (home.w === 0 || home.h === 0) continue;
    pieces.push({ ...p, home, scattered: { ...home, x: home.x + p.sc.x, y: home.y + p.sc.y } });
  }
  if (pieces.length === 0) return Promise.resolve();

  const cast = phoneQ.matches ? CAST.filter((c) => PHONE_CAST.includes(c.id)) : CAST;
  const ui = makeLayer(cast);
  const ink = job.heading ? inkCopy(job.heading, ui.layer) : null;
  const run = { pieces, ink, inkName: job.inkName, button: job.button, origin: job.origin(pieces) };
  const seed = baseSeed + runs;
  runs += 1;
  let built = plan(run, cast, 1, rngFrom(seed));
  if (built.total > job.budget) built = plan(run, cast, Math.max(T.minPace, (job.budget / built.total) * 0.97), rngFrom(seed));

  for (const p of pieces) gsap.set(p.el, { x: p.sc.x, y: p.sc.y, rotation: p.sc.r });
  if (job.grid) { const r = rectOf(job.grid); gsap.set(ui.guides, { x: r.x, y: r.y, width: r.w, height: Math.min(r.h, innerHeight) }); }

  return new Promise((resolve) => {
    let tl = null;
    const width = innerWidth;
    // a width change re-lays the page out, and a hidden tab should not leave pieces half-way: end at once
    const onResize = () => { if (innerWidth !== width) tl?.progress(1); };
    const onHidden = () => { if (document.visibilityState === 'hidden') tl?.progress(1); };
    const finish = () => {
      for (const p of pieces) { gsap.set(p.el, { clearProps: 'transform' }); clearInline(p.el); }
      ink?.heading.classList.remove('swarm-ghost');
      ui.layer.remove();
      if (current === tl) current = null;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onHidden);
      // nothing moves afterwards: stop GSAP's frame loop unless something else is animating
      if (!gsap.globalTimeline.getChildren().some((x) => x !== tl && x.isActive())) gsap.ticker.sleep();
      resolve();
    };
    tl = gsap.timeline({ onComplete: finish });
    const sec = (ms) => ms / 1000;
    const fade = (ms) => sec(ms * 0.3);
    cast.forEach((c, i) => { const p = parkAt(i); gsap.set(ui.actors.get(c.id).el, { x: p.x, y: p.y, opacity: 0 }); });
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
          if (!ink) break;
          tl.call(() => ink.heading.classList.add('swarm-ghost'), [], t);
          st.offsets.forEach((off, i) => {
            const ch = ink.chars[i];
            if (!ch) return;
            tl.set(ch.el, { visibility: 'visible' }, t + sec(off));
            tl.set(ui.caret, { x: ch.x, y: ch.y, height: ch.h, opacity: 1 }, t + sec(off));
            tl.set(a.el, { x: ch.x + T.caret.x, y: ch.y + ch.h + T.caret.y }, t + sec(off));
          });
          tl.set(ui.caret, { opacity: 0 }, t + sec(st.d));
          tl.call(() => ink.heading.classList.remove('swarm-ghost'), [], t + sec(st.d));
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
    current = tl;
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onHidden);
    document.dispatchEvent(new CustomEvent('swarm:start', { detail: { name: job.name, seed, totalMs: built.total, pieces: pieces.length } }));
    if (params.get('skip') === '1') tl.progress(1);
  });
}

/** Runs an assembly; on any error before it plays, the pieces simply go home. */
async function play(job) {
  let gsap;
  try {
    gsap = await loadGsap();
  } catch {
    for (const p of job.pieces) clearInline(p.el);
    return;
  }
  try {
    await assemble(gsap, job);
  } catch (e) {
    console.warn('fx/swarm.js: the swarm could not play', e);
    document.querySelectorAll('.swarm').forEach((el) => el.remove());
    for (const p of job.pieces) clearInline(p.el);
  }
}

/* ------------------------------------------------------------ the intro */
const readScatter = (el) => {
  const cs = getComputedStyle(el);
  return { x: parseFloat(cs.getPropertyValue('--sw-x')) || 0, y: parseFloat(cs.getPropertyValue('--sw-y')) || 0, r: parseFloat(cs.getPropertyValue('--sw-r')) || 0 };
};
const heroJob = () => ({
  name: 'intro',
  pieces: HERO_PIECES.map(([sel, tag]) => ({ el: document.querySelector(sel), tag }))
    .filter((p) => p.el)
    .map((p) => ({ ...p, sc: readScatter(p.el) }))
    .filter((p) => p.sc.x || p.sc.y || p.sc.r),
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
const scatterInline = (p) => { p.el.style.transform = `translate(${p.sc.x}px, ${p.sc.y}px) rotate(${p.sc.r}deg)`; };

let introPlaying = false;
async function intro() {
  if (introPlaying) return;
  introPlaying = true;
  if (replayButton) replayButton.disabled = true;
  const job = heroJob();
  await loadGsap().catch(() => { /* play() sends the pieces home */ });
  // the headline's letters are measured for the Writer: wait for the web fonts, but not for long
  await Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]);
  // too slow: the CSS safety mark has already brought the page home, so it stays home
  const tooLate = html.classList.contains('swarm-safe') && !html.classList.contains('swarm-playing');
  if (!tooLate) job.pieces.forEach(scatterInline); // the same offsets inline, so nothing moves at the handover
  html.classList.add('swarm-playing');
  html.classList.remove('swarm-intro', 'swarm-safe');
  if (tooLate) job.pieces.forEach((p) => clearInline(p.el));
  else await play(job);
  introPlaying = false;
  if (replayButton) replayButton.disabled = false;
  document.dispatchEvent(new CustomEvent('swarm:done', { detail: { name: 'intro' } }));
}

/* ------------------------------------------------------------ the sections, on scroll */
function sectionJob(section, rng) {
  const all = [...section.querySelectorAll(SECTION_PIECES)];
  const pieces = all
    .filter((el) => !all.some((other) => other !== el && other.contains(el)))
    .map((el) => {
      const kind = Object.keys(NAMES).find((k) => el.classList.contains(k));
      const sign = rng() < 0.5 ? -1 : 1;
      const [y0, y1] = T.scatter.y;
      const tag = kind ? NAMES[kind] : el.matches('h3') ? 'title' : el.querySelector('a') ? 'link' : 'text';
      return { el, tag, sc: { x: sign * (0.4 + 0.6 * rng()) * T.scatter.x, y: y0 + (y1 - y0) * rng(), r: (rng() * 2 - 1) * T.scatter.r } };
    });
  return {
    name: section.id || 'section',
    pieces,
    heading: section.querySelector('.section-head h2'),
    inkName: 'heading',
    grid: section.querySelector(':scope > .wrap'),
    budget: T.sectionBudget,
    origin: (ps) => {
      const r = ps[0]?.home;
      return r ? { x: r.x + Math.min(r.w, innerWidth) / 2, y: r.y + 40 } : { x: scrollX + innerWidth / 2, y: scrollY + innerHeight / 2 };
    },
  };
}

function watchSections() {
  const rng = rngFrom(baseSeed ^ 0x5eed);
  const jobs = new WeakMap(); // the element whose arrival starts an assembly -> that assembly
  // a section wholly on screen when the page opens is left as it is
  const fresh = [...document.querySelectorAll(SECTIONS)]
    .filter((s) => !s.querySelector('[data-moment]')) // a section holding a kit moment is left to it
    .filter((s) => s.getBoundingClientRect().bottom > innerHeight); // some of it is still below the screen

  /* in view: the topmost scattered piece has come a quarter of the way up the screen, so assemble */
  const enter = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const job = jobs.get(e.target);
      if (!e.isIntersecting || !job) continue;
      jobs.delete(e.target);
      enter.unobserve(e.target);
      play(job).then(() => document.dispatchEvent(new CustomEvent('swarm:done', { detail: { name: job.name } })));
    }
  }, { rootMargin: '0px 0px -25% 0px' });

  /* coming close: scatter the pieces still wholly below the screen (never one the visitor can see)
     and show fx's reveals in them as done. A section straddling the fold at load (a phone's address
     bar moves the fold) gets only its hidden pieces assembled, when they arrive. */
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      const job = sectionJob(e.target, rng);
      job.pieces = job.pieces.filter((p) => p.el.getBoundingClientRect().top >= innerHeight);
      if (job.pieces.length === 0) continue;
      if (!job.pieces.some((p) => p.el.contains(job.heading))) job.heading = null;
      for (const p of job.pieces) {
        if (p.el.matches('.fx-split, .fx-rise, .fx-curtain')) p.el.classList.add('is-in', 'fx-done');
        p.el.querySelectorAll('.fx-split, .fx-rise, .fx-curtain').forEach((el) => el.classList.add('is-in', 'fx-done'));
        scatterInline(p);
      }
      const first = job.pieces.reduce((a, b) => (b.el.getBoundingClientRect().top < a.el.getBoundingClientRect().top ? b : a));
      jobs.set(first.el, job);
      enter.observe(first.el);
      loadGsap().catch(() => job.pieces.forEach((p) => clearInline(p.el)));
    }
  }, { rootMargin: '0px 0px 60% 0px' });

  for (const s of fresh) near.observe(s);
}

/* ------------------------------------------------------------ start */
function replay() {
  if (introPlaying || reducedQ.matches) return;
  if (scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  heroJob().pieces.forEach(scatterInline);
  intro();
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
  current?.progress(1);
  document.querySelectorAll('.swarm').forEach((el) => el.remove());
  replayButton?.remove();
  replayButton = null;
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
