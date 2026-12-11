// The Swarm Rebuild director (ADR-0009): createDirector() measures the page, switches the variant
// in the click task, plans and schedules the cursors' work, and plays it as one GSAP timeline.
// Loaded lazily after first paint (src/scripts/enhance.ts); GSAP lives only in this chunk.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import type { Preset } from '../config/choreo';
import { plan } from './core/plan';
import { parkPoint, schedule } from './core/schedule';
import type { Point, Rect, Verb } from './core/types';
import { createActors, type CastEntry } from './dom/actors';
import { blocksOf, copyOf, measure, rectOf, type VariantInfo } from './dom/measure';
import { buildTimeline } from './dom/timeline';
import { prepareTyping, type Typing } from './dom/typing';

gsap.registerPlugin(Flip);

export type { CastEntry, VariantInfo };

export interface DirectorOptions {
  cast: readonly CastEntry[];
  variants: readonly VariantInfo[];
  preset: Preset;
  /** The first rebuild's seed; each later rebuild adds one (ADR-0009). */
  seed: number;
  /** Fast-forward every rebuild to its end at once (`?skip=1`). */
  instant: boolean;
}

export interface RebuildStart {
  from: string;
  to: string;
  seed: number;
  totalMs: number;
  tasks: number;
  overBudget: boolean;
}

export interface RebuildDone {
  to: string;
  interrupted: boolean;
}

export interface Director {
  /** Rebuilds into variant `to`, the cursors gathering at `origin` (viewport px) first. */
  rebuild(to: string, options: { origin: Point }): void;
  /** Fast-forwards a running rebuild to its end. */
  skip(): void;
  /** Ends any rebuild and removes the overlay and listeners. Safe to call twice. */
  dispose(): void;
  readonly running: boolean;
}

const WORDS: Record<Verb, string> = {
  ruling: 'ruling columns',
  moving: 'moving',
  inking: 'inking',
  setting: 'setting',
  proofing: 'proofing',
};

export function createDirector(options: DirectorOptions): Director {
  const root = document.documentElement;
  const columns = Number.parseInt(getComputedStyle(root).getPropertyValue('--grid-guide-columns'), 10);
  const actors = createActors(options.cast, Number.isInteger(columns) ? columns : 0);
  let context: gsap.Context | null = null;
  let current: gsap.core.Timeline | null = null;
  let interrupting = false;
  let startScroll = 0;
  let count = 0;
  let disposed = false;

  const variantOf = (id: string | undefined) => options.variants.find((v) => v.id === id);

  /** The cast for this viewport: the preset's mobile three when the CSS asks for fewer cursors. */
  const castFor = () => {
    const size = Number.parseInt(getComputedStyle(root).getPropertyValue('--cast-size'), 10);
    if (Number.isInteger(size) && size < options.cast.length) {
      const small = options.cast.filter((c) => options.preset.mobileCast.includes(c.role));
      if (small.length > 0) return small;
    }
    return options.cast;
  };

  /** Ends the running rebuild at its end state. `interrupted` says it did not play out. */
  const end = (interrupted: boolean) => {
    if (!current) return;
    interrupting = interrupted;
    current.progress(1);
    interrupting = false;
  };
  const skip = () => end(true);

  function rebuild(to: string, { origin }: { origin: Point }) {
    if (disposed) return;
    end(true);
    const from = root.dataset.variant;
    const source = variantOf(from);
    const target = variantOf(to);
    if (!source || !target || to === from) return;

    const blocks = blocksOf(document);
    const byId = new Map(blocks.map((el) => [el.dataset.block ?? '', el]));
    const before = measure(blocks, source);
    const state = Flip.getState(blocks);
    root.dataset.variant = to;
    for (const el of blocks) el.dataset.hold = source.id;
    // Read after the switch, so the browser's own scroll anchoring does not count as a scroll.
    // The page is never scrolled here: Flip holds blocks relative to their parent, so a scroll in
    // the click task would make every waiting block jump (SR-R-15, arc42 §11).
    const after = measure(blocks, target);
    startScroll = window.scrollY;

    let typing: Typing | undefined;
    const finish = () => {
      typing?.restore();
      for (const el of blocks) {
        el.removeAttribute('data-hold');
        el.classList.remove('swarm-waiting', 'swarm-held');
      }
      actors.clearTicks();
      for (const actor of actors.cursors.values()) gsap.set([actor.el, ...actor.crops], { opacity: 0 });
      gsap.set([actors.guides, actors.swatch, actors.caret], { opacity: 0 });
      const finished = current;
      current = null;
      context = null;
      // No idle motion afterwards (brief): stop GSAP's frame loop now rather than at its own
      // auto-sleep check, up to 120 frames later, unless something else is still animating.
      const busy = gsap.globalTimeline.getChildren().some((a) => a !== finished && a.isActive());
      if (!busy) gsap.ticker.sleep();
      document.dispatchEvent(new CustomEvent<RebuildDone>('rebuild:done', { detail: { to, interrupted: interrupting } }));
    };

    try {
      const tasks = plan(before, after, options.preset);
      const cast = castFor();
      const seed = options.seed + count;
      count += 1;
      const result = schedule(tasks, cast, seed, { origin, viewport: after.viewport, preset: options.preset });
      const copy = copyOf(target.id);
      if (copy?.parentElement && tasks.some((t) => t.kind === 'type')) {
        typing = prepareTyping(actors.typeLayer, copy.parentElement, copy);
      }
      const grid = document.querySelector('.page');
      const gridRect: Rect = grid ? rectOf(grid) : { x: 0, y: 0, w: after.viewport.w, h: after.viewport.h };
      const start = new Map(cast.map((c, i) => [c.id, parkPoint(i, after.viewport, options.preset.park)]));
      const tags = new Map(blocks.map((el) => [el.dataset.block ?? '', el.dataset.tag ?? el.dataset.block ?? '']));

      document.dispatchEvent(
        new CustomEvent<RebuildStart>('rebuild:start', {
          detail: { from: source.id, to, seed, totalMs: result.totalMs, tasks: tasks.length, overBudget: result.overBudget },
        }),
      );
      if (tasks.length === 0) {
        finish();
        return;
      }
      context = gsap.context(() => {
        current = buildTimeline({
          schedule: result,
          preset: options.preset,
          actors,
          blocks: byId,
          oldRects: new Map(before.blocks.map((b) => [b.id, b.rect])),
          state,
          typing,
          grid: gridRect,
          start,
          describe: (verb, block) => (block ? `${WORDS[verb]} ${tags.get(block) ?? block}` : WORDS[verb]),
          onComplete: finish,
        });
      });
      if (options.instant) end(false);
    } catch (error) {
      // The variant has switched; leave the page in its plain end state rather than half-held.
      current?.kill();
      finish();
      console.error('Swarm Rebuild: the rebuild could not play, so the layout switched without it.', error);
    }
  }

  // A resize, a hidden tab, or any scroll after the switch (wheel, keys, scrollbar, script) ends
  // the rebuild at once: the cursors were placed in viewport coordinates at the click.
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') skip();
  };
  const onScroll = () => {
    if (current && Math.abs(window.scrollY - startScroll) > 1) skip();
  };
  window.addEventListener('resize', skip);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  return {
    rebuild,
    skip,
    dispose() {
      if (disposed) return;
      disposed = true;
      skip();
      context?.revert();
      window.removeEventListener('resize', skip);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      actors.remove();
    },
    get running() {
      return current !== null;
    },
  };
}
