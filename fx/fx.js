/*
  fx.js: the site's own motion layer (fx/fx.css says what each part looks like). A module, loaded
  after the kit's scripts: <script type="module" src="fx/fx.js"></script>.

  <body data-page="index|pos|..."> names the page (for the picture morphs between pages);
  <body data-fx-mode="lite"> keeps only the page-wide parts (page transitions, progress, buttons, footer),
  for a page that runs its own scroll scene (wpdev.html). Never data-fx: the kit's system.js reads it.

  Under prefers-reduced-motion html.fx-on is never set (and is taken off if the setting changes), so
  nothing waits to appear and nothing moves; the spotlight and the footer light, which only answer the
  pointer, stay. Each part runs in its own try, so one failing never stops the rest.
*/
const html = document.documentElement;
const body = document.body;
const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const page = body.dataset.page || 'index';
const lite = body.dataset.fxMode === 'lite';
const motion = !reducedQ.matches && html.dataset.motion !== 'off';
if (motion) html.classList.add('fx-on');
// the setting changed while the page is open: show everything as it is and stop what moves
reducedQ.addEventListener?.('change', e => {
  if (!e.matches) return;
  document.querySelectorAll('.fx-split, .fx-rise, .fx-curtain, .fx-wordmark').forEach(el => el.classList.add('is-in', 'fx-done'));
  html.classList.remove('fx-on');
  dispatchEvent(new Event('fx:still'));
});

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const run = (name, fn) => { try { fn(); } catch (e) { console.warn(`fx.js: ${name}`, e); } };
const fontsIn = () => Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise(r => setTimeout(r, 2500))]);

/* where an element is, read once per scroll or resize (never in the middle of a frame that writes):
   pointer handlers read this instead of a fresh getBoundingClientRect on every move */
let layoutGen = 0;
addEventListener('scroll', () => { layoutGen++; }, { passive: true });
addEventListener('resize', () => { layoutGen++; });
const cachedBox = read => {
  let gen = -1, box = null;
  const get = () => { if (gen !== layoutGen || !box) { box = read(); gen = layoutGen; } return box; };
  get.reset = () => { gen = -1; };
  return get;
};
// the layout box of a transformed element (its tilt or its pull must not feed back into the maths)
const layoutBox = el => () => {
  const p = el.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0 };
  return { left: p.left + el.offsetLeft, top: p.top + el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
};
const rectBox = el => () => el.getBoundingClientRect();

/* reveals: .is-in the first time an element is on screen. The observer can miss an element (a jump
   past it, the last strip of the page, a sliver that never reaches the threshold), so a sweep after
   scrolling stops, and once after load, lets in anything at or above the bottom of the screen */
const pending = new Set();
const letIn = el => { el.classList.add('is-in'); pending.delete(el); seen.unobserve(el); };
const seen = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) letIn(e.target); }), { threshold: 0.08 });
const reveal = el => { pending.add(el); seen.observe(el); };
const sweep = () => pending.forEach(el => {
  const r = el.getBoundingClientRect();
  if (r.top < innerHeight && (r.width || r.height)) letIn(el);
});
let sweepTimer = 0;
addEventListener('scroll', () => { clearTimeout(sweepTimer); sweepTimer = setTimeout(sweep, 160); }, { passive: true });
addEventListener('load', () => setTimeout(sweep, 1200));
addEventListener('fx:still', () => pending.forEach(letIn));
/* when an element's own entrance animation ends, drop it (and its clip) for good */
const settle = (el, name) => el.addEventListener('animationend', function end(e) {
  if (e.target !== el || e.animationName !== name) return;
  el.classList.add('fx-done');
  el.removeEventListener('animationend', end);
});

/* the words of a heading in masks. Whole words stay in the text, so a screen reader (and a page
   translator) reads the heading as before */
function splitWords(el) {
  const words = [];
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 1) { if (!n.matches('br, svg, img')) walk(n); return; }
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(part); return; }
      const w = document.createElement('span');
      const i = document.createElement('span');
      w.className = 'fx-w'; i.className = 'fx-w__in'; i.textContent = part;
      w.append(i); frag.append(w); words.push(i);
    });
    n.replaceWith(frag);
  });
  walk(el);
  return words;
}

/* ------------------------------------------------------------------ 1. page to page */
// fx.css names the case-study pictures. Here, on the page being left, a name is dropped unless the
// page being opened is its partner and the partner picture will be on screen there:
// - from the home page, the picture itself must be on screen now;
// - from a case page back to the home page, only a return (back/forward, which restores the scroll)
//   or a link to the picture's own section (index.html#clients) lands with the partner in view.
// A picture without a partner arrives with the page (fx.css), so nothing flies in from off screen.
const PARTNER = { 'fx-vt-pos': 'pos', 'fx-vt-bots': 'automation', 'fx-vt-ai': 'ai-dev', 'fx-vt-shop': 'ecommerce' };
const SECTION = { 'fx-vt-pos': 'clients', 'fx-vt-bots': 'automation', 'fx-vt-ai': 'projects', 'fx-vt-shop': 'projects' };
const pageOf = url => new URL(url, location.href).pathname.split('/').pop().replace(/\.html$/, '') || 'index';
const VT_SEL = '#clients .frame--split, #automation .frame--split, #projects .card .panel, .hero__media';
addEventListener('pageswap', e => {
  if (!e.viewTransition) return;
  const to = e.activation?.entry?.url;
  const dest = to ? pageOf(to) : null;
  const hash = to ? new URL(to).hash.slice(1) : '';
  const traverse = e.activation?.navigationType === 'traverse';
  document.querySelectorAll(VT_SEL).forEach(el => {
    const name = getComputedStyle(el).viewTransitionName;
    if (!name || !name.startsWith('fx-vt-')) return;
    let keep;
    if (page === 'index') {
      const r = el.getBoundingClientRect();
      keep = dest === PARTNER[name] && r.bottom > 0 && r.top < innerHeight;
    } else {
      keep = dest === 'index' && (traverse || hash === SECTION[name]);
    }
    if (!keep) el.style.viewTransitionName = 'none';
  });
});
// back to this page from the bfcache: the names come back
addEventListener('pageshow', e => {
  if (e.persisted) document.querySelectorAll(VT_SEL).forEach(el => { el.style.viewTransitionName = ''; });
});

/* ------------------------------------------------------------------ 2. scroll progress */
run('progress', () => {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const bar = document.createElement('div');
  bar.className = 'fx-progress';
  bar.setAttribute('aria-hidden', 'true');
  nav.append(bar);
  if (CSS.supports('animation-timeline: scroll()')) return;
  let queued = false;
  const set = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--fx-p', max > 0 ? clamp(scrollY / max, 0, 1).toFixed(4) : 0);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(set); } }, { passive: true });
  addEventListener('resize', set);
  set();
});

/* ------------------------------------------------------------------ 3 + 4. reveals */
const IN_MAIN = el => !el.closest('.hero, .nav, [data-moment], .fx-pipe, .fx-cycle');
if (motion && !lite) {
  run('headings', () => {
    document.querySelectorAll('main h2, footer.closing h2').forEach(h => {
      if (!IN_MAIN(h)) return;
      const words = splitWords(h);
      if (!words.length) return;
      words.forEach((w, i) => w.style.setProperty('--i', i));
      h.classList.add('fx-split');
      reveal(h);
      // the last word's animation ends the heading's
      words[words.length - 1].addEventListener('animationend', () => h.classList.add('fx-done'), { once: true });
    });
  });

  run('rise', () => {
    const groups = [
      'main .section-head > p',
      'main .rows > li',
      'main .grid > .card',
      'main p:has(> .link:only-child)',
      'footer.closing .closing__cta > .btn',
      'footer.closing .closing__links .grid > *',
    ];
    const els = [...document.querySelectorAll(groups.join(','))].filter(IN_MAIN);
    els.forEach(el => {
      // the order among its own siblings sets the delay (a lead after its heading, rows one by one)
      const sibs = [...el.parentElement.children].filter(c => els.includes(c));
      const i = el.matches('.section-head > p') ? 2 : sibs.indexOf(el);
      el.style.setProperty('--i', Math.min(i, 7));
      el.classList.add('fx-rise');
      settle(el, 'fx-rise');
      reveal(el);
    });
  });

  run('curtains', () => {
    document.querySelectorAll('main .frame, main .card > .panel:not(.panel--plain)').forEach(el => {
      if (!IN_MAIN(el) || el.matches('.hero__media')) return;
      el.classList.add('fx-curtain');
      settle(el, 'fx-curtain');
      reveal(el);
    });
  });
}

/* ------------------------------------------------------------------ 5. spotlight */
if (finePointer && !lite) run('spotlight', () => {
  document.querySelectorAll('main .card, main .frame:not(.hero__media)').forEach(el => {
    if (el.closest('.hero')) return;
    const glow = document.createElement('span');
    glow.className = 'fx-glow';
    glow.setAttribute('aria-hidden', 'true');
    el.append(glow);
    el.classList.add('fx-spot');
    const box = cachedBox(rectBox(el));
    let raf = 0, x = 0, y = 0;
    const paint = () => { raf = 0; glow.style.setProperty('--gx', `${x}px`); glow.style.setProperty('--gy', `${y}px`); };
    el.addEventListener('pointermove', e => {
      const r = box();
      x = e.clientX - r.left; y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
    });
    el.addEventListener('pointerenter', e => { box.reset(); if (e.pointerType !== 'touch') el.classList.add('is-lit'); });
    el.addEventListener('pointerleave', () => el.classList.remove('is-lit'));
  });
});

/* ------------------------------------------------------------------ 6. the hero */
const hero = document.querySelector('.hero');
// the kit's entrance (motion.js) rebuilds the h1 while it runs, and the swarm intro (fx/swarm.js,
// ADR-0008, ADR-0011) builds it: wait for whichever runs to finish before measuring the headline's letters
const heroSettled = new Promise(resolve => {
  if (html.classList.contains('swarm-intro')) {
    document.addEventListener('swarm:done', (e) => { if (e.detail?.name === 'intro') resolve(); });
    // the swarm has not taken over by the CSS safety mark (2.5 s): the intro will not play, the page shows
    setTimeout(() => { if (!html.classList.contains('swarm-playing')) resolve(); }, 2600);
    setTimeout(resolve, 14000);
    return;
  }
  if (!hero || !hero.matches('[data-enter]') || hero.classList.contains('is-entered') || !motion) return resolve();
  const mo = new MutationObserver(() => { if (hero.classList.contains('is-entered')) { mo.disconnect(); resolve(); } });
  mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
  setTimeout(() => { mo.disconnect(); resolve(); }, 3200);
});
const heroEntering = new Promise(resolve => {
  if (!hero || !motion) return resolve();
  if (hero.matches('.is-entering, .is-entered')) return resolve();
  const mo = new MutationObserver(() => { if (hero.matches('.is-entering, .is-entered')) { mo.disconnect(); resolve(); } });
  mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
  setTimeout(() => { mo.disconnect(); resolve(); }, 900);
});

if (hero && !lite) {
  // the dot grid, lit by the pointer
  run('grid', () => {
    const grid = document.createElement('div');
    grid.className = 'fx-grid';
    grid.setAttribute('aria-hidden', 'true');
    hero.prepend(grid);
    if (!finePointer) return;
    const box = cachedBox(rectBox(hero));
    let raf = 0, x = 0, y = 0;
    const paint = () => { raf = 0; grid.style.setProperty('--mx', `${x}px`); grid.style.setProperty('--my', `${y}px`); };
    hero.addEventListener('pointermove', e => {
      const r = box();
      x = e.clientX - r.left; y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
    });
    hero.addEventListener('pointerenter', () => { box.reset(); grid.style.setProperty('--fx-lit', 1); });
    hero.addEventListener('pointerleave', () => grid.style.setProperty('--fx-lit', 0));
  });

  // the kicker decodes once: an .sr-only copy carries the words, the scramble is only for the eye
  if (motion) run('decode', () => {
    const p = hero.querySelector('.hero__kicker');
    const node = p && [...p.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const text = node.textContent;
    const sr = document.createElement('span');
    sr.className = 'sr-only'; sr.textContent = text;
    const vis = document.createElement('span');
    vis.className = 'fx-scr'; vis.setAttribute('aria-hidden', 'true');
    const done = document.createElement('span');
    const noise = document.createElement('span');
    noise.className = 'fx-scr__c';
    vis.append(done, noise);
    node.replaceWith(sr, vis);
    const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/<>_+=';
    const STEP = 24, LEAD = 140;
    noise.textContent = text.replace(/\S/g, '·');
    const finish = () => { done.textContent = text; noise.textContent = ''; };
    addEventListener('fx:still', finish);
    heroEntering.then(() => {
      const t0 = performance.now();
      const tick = now => {
        if (!html.classList.contains('fx-on')) return finish();
        const n = clamp(Math.floor((now - t0 - LEAD) / STEP), 0, text.length);
        done.textContent = text.slice(0, n);
        noise.textContent = [...text.slice(n)].map((c, k) => (c === ' ' ? ' ' : k < 12 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : '·')).join('');
        if (n < text.length) requestAnimationFrame(tick); else finish();
      };
      requestAnimationFrame(tick);
    });
  });

  // the headline's letters gain weight near the pointer
  if (motion && finePointer) run('proximity', () => {
    const h1 = hero.querySelector('h1');
    // an h1 the layout kit reworks (a live word, letters, a picture in the line) is left alone
    if (!h1 || h1.matches('[data-ly-letters], [data-enter-whole]') || h1.querySelector('img, svg, .ly-word, .ly-pic, .ly-mark')) return;
    heroSettled.then(fontsIn).then(() => {
      const before = h1.getBoundingClientRect().height;
      const own = document.createDocumentFragment();
      own.append(...[...h1.childNodes].map(n => n.cloneNode(true)));
      const label = h1.getAttribute('aria-label');
      const letters = [];
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span');
          w.className = 'fx-pw'; w.setAttribute('aria-hidden', 'true');
          for (const ch of part) {
            const l = document.createElement('span');
            l.className = 'fx-pl'; l.textContent = ch;
            w.append(l); letters.push(l);
          }
          frag.append(w);
        });
        n.replaceWith(frag);
      });
      walk(h1);
      // letters set one by one lose their kerning; if that wraps the headline differently, give up
      if (!letters.length || Math.abs(h1.getBoundingClientRect().height - before) > 2) { h1.replaceChildren(own); return; }
      // single letters read badly in some screen readers: the h1 is named by its whole text, as the kit does
      if (!label) h1.setAttribute('aria-label', own.textContent.replace(/\s+/g, ' ').trim());

      const BASE = parseFloat(getComputedStyle(letters[0]).fontWeight) || 400;
      const PEAK = 680, RADIUS = 190;
      let boxes = [];
      let px = -1e4, py = -1e4, raf = 0, measuring = false;
      // each letter keeps its resting width (a heavier letter never moves the line); its centre is
      // kept in page coordinates, so scrolling needs no new measure
      const measure = () => {
        measuring = true;
        letters.forEach(l => { l.style.width = ''; l.style.fontWeight = ''; });
        boxes = letters.map(l => {
          const r = l.getBoundingClientRect();
          return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, width: r.width, w: BASE, to: BASE };
        });
        letters.forEach((l, i) => { l.style.width = `${boxes[i].width}px`; });
        measuring = false;
        kick();
      };
      const frame = () => {
        raf = 0;
        let moving = false;
        boxes.forEach((b, i) => {
          const d = Math.hypot(px - (b.x - scrollX), py - (b.y - scrollY));
          const t = clamp(1 - d / RADIUS, 0, 1);
          b.to = BASE + (PEAK - BASE) * t * t * (3 - 2 * t);
          const next = lerp(b.w, b.to, 0.2);
          if (Math.abs(next - b.to) > 0.5) moving = true;
          const w = Math.abs(next - b.to) <= 0.5 ? b.to : next;
          if (Math.round(w) !== Math.round(b.w)) letters[i].style.fontWeight = w.toFixed(0);
          b.w = w;
        });
        if (moving) raf = requestAnimationFrame(frame);
      };
      function kick() { if (!raf && !measuring) raf = requestAnimationFrame(frame); }
      measure();
      hero.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; kick(); });
      hero.addEventListener('pointerleave', () => { px = py = -1e4; kick(); });
      addEventListener('scroll', kick, { passive: true });   // the letters move under a still pointer
      addEventListener('fx:still', () => { px = py = -1e4; kick(); });
      // a new size of the headline (resize, a late web font, a text-spacing override) measures again
      let rt = 0, lastW = h1.offsetWidth, lastH = h1.offsetHeight;
      new ResizeObserver(() => {
        if (h1.offsetWidth === lastW && h1.offsetHeight === lastH) return;
        lastW = h1.offsetWidth; lastH = h1.offsetHeight;
        clearTimeout(rt); rt = setTimeout(measure, 120);
      }).observe(h1);
      document.fonts?.addEventListener?.('loadingdone', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
    });
  });

  // the picture tilts toward the pointer; a card on it moves less, so it reads as nearer
  if (motion && finePointer) run('tilt', () => {
    const media = hero.querySelector('.hero__media');
    if (!media) return;
    const float = media.querySelector('.ly-float');
    const box = cachedBox(layoutBox(media));
    const MAX = 3.2;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const frame = () => {
      raf = 0;
      cx = lerp(cx, tx, 0.12); cy = lerp(cy, ty, 0.12);
      const settled = Math.abs(cx - tx) < 0.001 && Math.abs(cy - ty) < 0.001;
      if (settled) { cx = tx; cy = ty; }
      const a = -cy * MAX, b = cx * MAX;   // degrees about x and y, as one rotation about (a, b, 0)
      const ang = Math.hypot(a, b);
      media.style.rotate = ang > 0.01 ? `${a.toFixed(3)} ${b.toFixed(3)} 0 ${ang.toFixed(3)}deg` : '';
      if (float) float.style.translate = ang > 0.01 ? `${(-cx * 14).toFixed(1)}px ${(-cy * 10).toFixed(1)}px` : '';
      if (!settled) raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    media.addEventListener('pointerenter', () => box.reset());
    media.addEventListener('pointermove', e => {
      const r = box();
      tx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      ty = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      go();
    });
    media.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
    addEventListener('fx:still', () => { tx = ty = 0; go(); });
  });
}

/* the facts card on the home hero: one fact at a time, a pause button (WCAG 2.2.2), two rounds.
   The card shows its first fact until this runs (fx.css hides the rest only under .is-ready); a
   screen reader reads all four facts from the card's .sr-only list, never the rotating deck */
document.querySelectorAll('[data-fx-cycle]').forEach(card => run('cycle', () => {
  const items = [...card.querySelectorAll('.fx-cycle__item')];
  const btn = card.querySelector('.fx-cycle__toggle');
  const bar = card.querySelector('.fx-cycle__bar');
  if (!motion || items.length < 2 || !btn) return;
  const PERIOD = 4600, ROUNDS = 2;
  let at = 0, shown = 0, elapsed = 0, last = 0, paused = false, held = false, offscreen = false, raf = 0;
  const live = () => !paused && !held && !offscreen && document.visibilityState === 'visible' && html.classList.contains('fx-on');
  const setBar = () => bar?.style.setProperty('--fx-t', (elapsed / PERIOD).toFixed(4));
  const show = i => {
    const old = items[at];
    old.classList.remove('is-on'); old.classList.add('is-off');
    setTimeout(() => old.classList.remove('is-off'), 700);
    at = i;
    items[at].classList.add('is-on');
  };
  // the frame loop runs only while the card can move; anything that holds it stops the loop
  const tick = now => {
    raf = 0;
    if (!live()) return;
    elapsed += Math.min(now - last, 100);   // never a jump after the tab was hidden
    last = now;
    if (elapsed >= PERIOD) {
      elapsed = 0; shown++;
      show((at + 1) % items.length);
      if (shown >= items.length * ROUNDS) { setBar(); setPaused(true); return; }
    }
    setBar();
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function setPaused(p) {
    paused = p;
    card.classList.toggle('is-paused', p);
    btn.setAttribute('aria-label', p ? 'Play rotating facts' : 'Pause rotating facts');
    wake();
  }
  card.classList.add('is-ready');
  items[0].classList.add('is-on');
  items.forEach(it => { it.inert = true; });   // the deck is for the eye; the .sr-only list is read
  btn.addEventListener('click', () => {
    if (paused && shown >= items.length * ROUNDS) shown = 0;   // play again after it rested
    setPaused(!paused);
  });
  card.addEventListener('pointerenter', () => { held = true; });
  card.addEventListener('pointerleave', () => { held = false; wake(); });
  new IntersectionObserver(([e]) => { offscreen = !e.isIntersecting; wake(); }).observe(card);
  document.addEventListener('visibilitychange', wake);
  addEventListener('fx:still', () => setPaused(true));
  heroEntering.then(wake);
}));

/* the notice bot's run, step by step (home page): the real schedule gives the next run */
document.querySelectorAll('[data-fx-pipe]').forEach(pipe => run('pipe', () => {
  const steps = [...pipe.querySelectorAll('.fx-pipe__steps li')];
  const pulse = pipe.querySelector('.fx-pipe__pulse');
  const next = pipe.querySelector('[data-fx-next]');
  // check-notices.yml: cron 0 3, 0 7, 0 11, 0 15 (UTC) = 09:00, 13:00, 17:00, 21:00 in Dhaka (UTC+6)
  const SLOTS = [3, 7, 11, 15];
  const when = () => {
    if (document.visibilityState !== 'visible') return;
    const now = new Date();
    const mins = now.getUTCHours() * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60;
    let slot = SLOTS.find(h => h * 60 > mins);
    let wait = slot !== undefined ? slot * 60 - mins : (24 + SLOTS[0]) * 60 - mins;
    if (slot === undefined) slot = SLOTS[0];
    wait = Math.ceil(wait);
    const h = Math.floor(wait / 60), m = wait % 60;
    const dhaka = String((slot + 6) % 24).padStart(2, '0');
    next.textContent = `next run ${dhaka}:00 Dhaka, in ${h ? `${h} h ` : ''}${m} min`;
  };
  if (next) { when(); setInterval(when, 30000); document.addEventListener('visibilitychange', when); }
  if (!motion) return;
  // the steps rest on "passed" (the markup) and only go back to waiting when a run starts
  let running = false;
  const timers = [];
  const go = () => {
    if (running || !html.classList.contains('fx-on')) return;
    running = true;
    timers.splice(0).forEach(clearTimeout);
    steps.forEach(s => s.classList.remove('is-ok', 'is-run'));
    const centre = s => s.offsetLeft + s.offsetWidth / 2;
    const STEP = 720;
    steps.forEach((s, k) => {
      timers.push(setTimeout(() => {
        s.classList.add('is-run');
        if (pulse) { pulse.style.opacity = 1; pulse.style.translate = `${centre(s) - pulse.offsetWidth / 2}px 0`; }
      }, 250 + k * STEP));
      timers.push(setTimeout(() => { s.classList.remove('is-run'); s.classList.add('is-ok'); }, 250 + k * STEP + STEP - 140));
    });
    timers.push(setTimeout(() => { if (pulse) pulse.style.opacity = 0; running = false; }, 250 + steps.length * STEP + 200));
  };
  addEventListener('fx:still', () => {
    timers.splice(0).forEach(clearTimeout);
    steps.forEach(s => { s.classList.remove('is-run'); s.classList.add('is-ok'); });
    if (pulse) pulse.style.opacity = 0;
    running = false;
  });
  if (pulse) pulse.style.transition = 'translate .6s cubic-bezier(.16,1,.3,1), opacity .3s';
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { go(); io.disconnect(); } }, { threshold: 0.3 });
  io.observe(pipe);
  pipe.closest('a, .frame')?.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') go(); });
}));

/* Sleep Loop's agents at work on its README (home and AI tools pages), drawn as multiplayer cursors
   on a design canvas. The story is the README's own run: the maker patches slugify(), the checker's
   gate (parse, lint, tests) fails it, each failure becomes a rule in RULES.md, attempt 4 passes, and
   the loop pings Siam, who approves the merge. The scene is for the eye (aria-hidden); the link's name
   says where it goes. A pause button sits beside the link (WCAG 2.2.2); two rounds, then it rests on
   the approved merge. Under reduced motion it is drawn once, already at rest. */
document.querySelectorAll('[data-fx-agents]').forEach(link => run('agents', () => {
  const corner = link.querySelector('.at-corner');
  const img = corner?.querySelector('img');
  const stage = corner?.parentElement;
  if (!img || !stage) return;
  const W = 900;                        // the screenshot's width: every point below is in its pixels
  const CHIP = [390, 168, 477, 190];    // the slugify() code chip in the README's first line
  const AGENTS = {
    maker:   { name: 'Maker', role: 'agent', c: '#8b95ff', at: [470, 400], hand: 1 },
    checker: { name: 'Checker', role: 'agent', c: '#f0b35a', at: [560, 330], hand: -1 },
    siam:    { name: 'Siam', role: 'human', c: '#6fdcb3', at: [40, 380], hand: 1 },
  };
  // [ms into the round, who, what]: on = show, to = move there, say = the line under the name tag,
  // tone = its colour, sel = the selection round slugify(), click = a ripple at the tip
  const GATE = 'gate: parse · lint · tests';
  const SCRIPT = [
    [0, 'maker', { on: 1, to: [404, 186] }],
    [200, 'checker', { on: 1, to: [452, 290] }],
    [500, 'siam', { on: 1, to: [70, 330] }],
    [1000, 'maker', { say: 'attempt 1: patch slugify()', sel: 'work', click: 1 }],
    [1700, 'checker', { to: [446, 262] }],   // below the chip, so the two name tags never meet
    [2400, 'checker', { say: GATE }],
    [3200, 'checker', { say: '✗ 2 tests fail', tone: 'fail', sel: 'fail', click: 1 }],
    [3800, 'maker', { to: [204, 188], say: '' }],
    [4500, 'maker', { say: 'rule 1 → RULES.md', tone: 'memo', sel: 'off' }],
    [5300, 'maker', { to: [404, 186], say: '' }],
    [6000, 'maker', { say: 'attempt 2', sel: 'work', click: 1 }],
    [6000, 'checker', { say: GATE }],
    [6600, 'checker', { say: '✗ tests fail', tone: 'fail', sel: 'fail', click: 1 }],
    [7000, 'maker', { say: 'rule 2 → RULES.md', tone: 'memo' }],
    [7600, 'maker', { say: 'attempt 3', sel: 'work', click: 1 }],
    [7600, 'checker', { say: GATE }],
    [8200, 'checker', { say: '✗ tests fail', tone: 'fail', sel: 'fail', click: 1 }],
    [8600, 'maker', { say: 'rule 3 → RULES.md', tone: 'memo' }],
    [9200, 'maker', { say: 'attempt 4', sel: 'work', click: 1 }],
    [9200, 'checker', { say: GATE }],
    [10000, 'checker', { say: '✓ parse · lint · tests', tone: 'pass', sel: 'pass', click: 1 }],
    [10700, 'maker', { say: 'pinged Siam to merge' }],
    [11300, 'checker', { to: [480, 335], say: '' }],
    [11500, 'siam', { to: [112, 210] }],
    [12200, 'maker', { to: [215, 335], say: '' }],   // left of the checker, so their tags never overlap
    [12600, 'siam', { say: 'reviewing the fix' }],
    [13500, 'siam', { say: '✓ merge approved', tone: 'pass', click: 1 }],
    [16300, 'checker', { to: [452, 290] }],
    [16300, 'siam', { to: [70, 330], say: '', sel: 'off' }],
  ];
  const REST = 14100, ROUND = 17800, ROUNDS = 2;

  const layer = document.createElement('div');
  layer.className = 'fx-ag';
  layer.setAttribute('aria-hidden', 'true');
  const sel = document.createElement('div');
  sel.className = 'fx-ag__sel';
  sel.innerHTML = '<i></i><i></i><i></i><i></i>';
  layer.append(sel);
  const cast = {};
  for (const [id, a] of Object.entries(AGENTS)) {
    const el = document.createElement('div');
    el.className = 'fx-ag__cur';
    el.style.setProperty('--c', a.c);
    el.innerHTML = '<svg class="fx-ag__ptr" viewBox="0 0 18 18"><path d="M2 2 16.2 8 9.8 9.8 8 16.2z"/></svg>'
      + '<span class="fx-ag__ring"></span><span class="fx-ag__tag"><span class="fx-ag__name"></span><span class="fx-ag__say"></span></span>';
    el.querySelector('.fx-ag__name').append(`${a.name} `, Object.assign(document.createElement('small'), { textContent: `· ${a.role}` }));
    layer.append(el);
    cast[id] = { ...a, el, tag: el.querySelector('.fx-ag__tag'), say: el.querySelector('.fx-ag__say'), ring: el.querySelector('.fx-ag__ring'),
      x: a.at[0], y: a.at[1], from: a.at, to: a.at, ctrl: a.at, t0: -1e9, dur: 1, tagW: 0, left: null, ph: Math.random() * 6 };
  }
  const all = Object.values(cast);
  corner.append(layer);

  // screenshot pixels to the corner's pixels, and how far right a name tag may reach before it flips
  let k = 1, ox = 0, oy = 0, visR = 1e4;
  const measure = () => {
    k = img.offsetWidth / W || 1;
    layer.classList.toggle('is-small', k < .85);   // a small panel gets smaller tags
    ox = img.offsetLeft; oy = img.offsetTop;
    visR = stage.clientWidth - corner.offsetLeft - 60;   // short of the stage's faded right edge
    all.forEach(a => { a.tagW = a.tag.offsetWidth; });
    Object.assign(sel.style, {
      left: `${ox + CHIP[0] * k - 3}px`, top: `${oy + CHIP[1] * k - 2}px`,
      width: `${(CHIP[2] - CHIP[0]) * k + 6}px`, height: `${(CHIP[3] - CHIP[1]) * k + 4}px`,
    });
  };
  // a hand moves fast, then lands softly, on a slight curve (a quadratic bezier bent to one side)
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const moveTo = (a, to, t) => {
    const dx = to[0] - a.x, dy = to[1] - a.y, d = Math.hypot(dx, dy) || 1;
    const bend = Math.min(36, d * .16) * a.hand;
    a.from = [a.x, a.y]; a.to = to; a.t0 = t; a.dur = 380 + d * 1.5;
    a.ctrl = [(a.x + to[0]) / 2 - dy / d * bend, (a.y + to[1]) / 2 + dx / d * bend];
  };
  const render = t => {
    for (const a of all) {
      const u = ease(clamp((t - a.t0) / a.dur, 0, 1)), v = 1 - u;
      a.x = v * v * a.from[0] + 2 * v * u * a.ctrl[0] + u * u * a.to[0];
      a.y = v * v * a.from[1] + 2 * v * u * a.ctrl[1] + u * u * a.to[1];
      const idle = motion ? clamp((t - a.t0 - a.dur) / 600, 0, 1) : 0;   // a resting hand still drifts a little
      const px = ox + (a.x + Math.sin(t / 640 + a.ph) * 1.4 * idle) * k;
      const py = oy + (a.y + Math.cos(t / 810 + a.ph * 1.7) * idle) * k;
      a.el.style.translate = `${px.toFixed(1)}px ${py.toFixed(1)}px`;
      const left = px + 14 + a.tagW > visR;
      if (left !== a.left) { a.left = left; a.el.classList.toggle('is-left', left); }
    }
  };
  const say = (a, text, tone = '') => {
    a.say.textContent = text;
    a.say.dataset.tone = tone;
    a.tagW = a.tag.offsetWidth;   // read once per new line, never in a frame
    if (text && motion) a.say.animate([{ opacity: 0, translate: '0 3px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  const setSel = s => {
    sel.classList.toggle('is-on', s !== 'off');
    if (s !== 'off') sel.dataset.state = s;
  };
  const apply = ([t, who, e], live) => {
    const a = cast[who];
    if (e.on) a.el.classList.add('is-on');
    if (e.to) moveTo(a, e.to, t);
    if ('say' in e) say(a, e.say, e.tone);
    if (e.sel) setSel(e.sel);
    if (e.click && live) a.ring.animate([{ opacity: .9, scale: .3 }, { opacity: 0, scale: 1.7 }], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  // the scene as it stands at time T of a round, with nothing in motion
  const drawAt = T => {
    all.forEach(a => { say(a, ''); });
    setSel('off');
    SCRIPT.forEach(ev => { if (ev[0] <= T) apply(ev, false); });
    all.forEach(a => { a.x = a.to[0]; a.y = a.to[1]; a.from = a.ctrl = a.to; a.t0 = -1e9; });
    render(T);
  };

  measure();
  fontsIn().then(() => { measure(); render(clock); });
  let clock = 0, next = 0, round = 0, last = 0, raf = 0;
  let started = false, paused = false, done = false, offscreen = true;
  if (!motion) { drawAt(REST); return; }

  const host = link.parentElement;
  if (getComputedStyle(host).position === 'static') host.classList.add('fx-ag-host');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fx-ag-toggle';
  btn.hidden = true;
  btn.innerHTML = '<svg class="i-pause" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.5v7M7.5 1.5v7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    + '<svg class="i-play" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.3v7.4L8.6 5z" fill="currentColor"/></svg>';
  link.after(btn);
  const place = () => {
    btn.style.left = `${link.offsetLeft + link.offsetWidth - 42}px`;
    btn.style.top = `${link.offsetTop + link.offsetHeight - 42}px`;
  };

  const live = () => started && !paused && !done && !offscreen && document.visibilityState === 'visible' && html.classList.contains('fx-on');
  const tick = now => {
    raf = 0;
    if (!live()) return;
    clock += Math.min(now - last, 100);   // never a jump after the tab was hidden
    last = now;
    while (next < SCRIPT.length && SCRIPT[next][0] <= clock) apply(SCRIPT[next++], true);
    if (round === ROUNDS - 1 && clock >= REST) { render(clock); setPaused(true, true); return; }
    if (clock >= ROUND) {   // the next round starts from wherever the hands are
      clock -= ROUND; next = 0; round++;
      all.forEach(a => { a.t0 -= ROUND; });
    }
    render(clock);
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function setPaused(p, rest = false) {
    paused = p; done = rest;
    btn.classList.toggle('is-paused', p);
    btn.setAttribute('aria-label', p ? 'Play the Sleep Loop agents' : 'Pause the Sleep Loop agents');
    wake();
  }
  btn.addEventListener('click', () => {
    if (done) {   // play again: clear the last round's lines, keep the hands where they are
      all.forEach(a => { say(a, ''); a.from = a.ctrl = a.to = [a.x, a.y]; a.t0 = -1e9; });
      setSel('off');
      clock = 0; next = 0; round = 0;
    }
    setPaused(!paused);
  });
  setPaused(false);
  const start = () => { started = true; btn.hidden = false; place(); wake(); };
  new IntersectionObserver(([e]) => {
    offscreen = !e.isIntersecting;
    if (!started && e.intersectionRatio >= .35) start();
    wake();
  }, { threshold: [0, .35] }).observe(link);
  new ResizeObserver(() => { measure(); place(); render(clock); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  addEventListener('fx:still', () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; done = true; btn.hidden = true;
    drawAt(REST);
  });
}));

/* ------------------------------------------------------------------ 7. magnetic buttons */
if (motion && finePointer) run('magnet', () => {
  document.querySelectorAll('.btn--primary:not(.btn--wide), .btn--secondary').forEach(btn => {
    btn.classList.add('fx-magnet');
    const box = cachedBox(layoutBox(btn));   // its layout box, so its own pull never moves the target
    const PULL = 0.28, MAX = 9;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const frame = () => {
      raf = 0;
      cx = lerp(cx, tx, 0.18); cy = lerp(cy, ty, 0.18);
      const settled = Math.abs(cx - tx) < 0.05 && Math.abs(cy - ty) < 0.05;
      if (settled) { cx = tx; cy = ty; }
      btn.style.translate = !cx && !cy ? '' : `${cx.toFixed(2)}px ${cy.toFixed(2)}px`;
      if (!settled) raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    btn.addEventListener('pointerenter', () => box.reset());
    btn.addEventListener('pointermove', e => {
      const r = box();
      tx = clamp((e.clientX - (r.left + r.width / 2)) * PULL, -MAX, MAX);
      ty = clamp((e.clientY - (r.top + r.height / 2)) * PULL, -MAX * 0.6, MAX * 0.6);
      go();
    });
    btn.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
    addEventListener('fx:still', () => { tx = ty = 0; go(); });
  });
});

/* ------------------------------------------------------------------ 8. the footer's name */
run('wordmark', () => {
  const foot = document.querySelector('footer.closing');
  if (!foot) return;
  const name = (foot.querySelector('.footer__mark')?.textContent || 'Siam Hossain').trim();
  const mark = document.createElement('div');
  mark.className = 'fx-wordmark';
  mark.setAttribute('aria-hidden', 'true');
  [...name].forEach((ch, i) => {
    const l = document.createElement('span');
    l.className = 'fx-wordmark__l';
    l.textContent = ch === ' ' ? ' ' : ch;
    l.style.setProperty('--i', i);
    mark.append(l);
  });
  const lit = document.createElement('span');
  lit.className = 'fx-wordmark__lit';
  lit.textContent = name;
  mark.append(lit);
  foot.prepend(mark);
  if (motion) reveal(mark);
  if (!finePointer) return;
  const box = cachedBox(rectBox(mark));
  let raf = 0, x = 0, y = 0;
  const paint = () => { raf = 0; mark.style.setProperty('--wx', `${x}px`); mark.style.setProperty('--wy', `${y}px`); };
  foot.addEventListener('pointermove', e => {
    const r = box();
    x = e.clientX - r.left; y = e.clientY - r.top;
    if (!raf) raf = requestAnimationFrame(paint);
  });
  foot.addEventListener('pointerenter', () => { box.reset(); mark.classList.add('is-lit'); });
  foot.addEventListener('pointerleave', () => mark.classList.remove('is-lit'));
});
