// Turns a Schedule into one GSAP timeline (ADR-0009). Every position is worked out here, before
// anything plays: block rects come from the measurement taken before the switch, and each cursor's
// position is followed through its steps. Nothing measures the page mid-animation, so progress(1)
// (interruption, ?skip=1) lands exactly on the end state.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import type { Preset } from '../../config/choreo';
import { pointOnPath } from '../core/motion';
import type { Point, Rect, Schedule, Verb } from '../core/types';
import type { Actors, CursorActor } from './actors';
import type { Typing } from './typing';

export interface TimelineInput {
  schedule: Schedule;
  preset: Preset;
  actors: Actors;
  blocks: ReadonlyMap<string, HTMLElement>;
  /** Block rects before the switch: where a block still sits when its cursor presses it. */
  oldRects: ReadonlyMap<string, Rect>;
  state: Flip.FlipState;
  typing: Typing | undefined;
  /** The page grid's content box, for the Planner's guides. */
  grid: Rect;
  /** Where each cursor waits before the swarm. */
  start: ReadonlyMap<string, Point>;
  /** The words on a cursor's tag for a task, e.g. "moving 01". */
  describe(verb: Verb, block: string | undefined): string;
  onComplete(): void;
}

const MS_PER_S = 1000;
const sec = (ms: number): number => ms / MS_PER_S;

/** Keeps a block's content at its true size while Flip scales the block (SPIKE.md S3). */
function counterScale(block: HTMLElement, inner: HTMLElement | null): void {
  if (!inner) return;
  const sx = Number(gsap.getProperty(block, 'scaleX')) || 1;
  const sy = Number(gsap.getProperty(block, 'scaleY')) || 1;
  gsap.set(inner, { scaleX: 1 / sx, scaleY: 1 / sy });
}

function placeCrops(actor: CursorActor, r: Rect): void {
  const corners: Point[] = [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x, y: r.y + r.h },
    { x: r.x + r.w, y: r.y + r.h },
  ];
  actor.crops.forEach((crop, i) => gsap.set(crop, { x: corners[i]?.x ?? r.x, y: corners[i]?.y ?? r.y }));
}

export function buildTimeline(input: TimelineInput): gsap.core.Timeline {
  const { schedule, preset, actors, blocks, typing } = input;
  const look = preset.actors;
  const tl = gsap.timeline({ onComplete: input.onComplete });
  const position = new Map<string, Point>(input.start);
  const ticks: HTMLElement[] = [];
  const setters = new Map<string, { x: (v: number) => void; y: (v: number) => void }>();

  for (const [id, actor] of actors.cursors) {
    const at = input.start.get(id) ?? { x: 0, y: 0 };
    gsap.set(actor.el, { x: at.x, y: at.y, scaleX: 1, scaleY: 1, opacity: 0 });
    gsap.set(actor.crops, { opacity: 0 });
    // GSAP types quickSetter's result as `Function`; for a numeric property it takes one number.
    const setter = (prop: 'x' | 'y') => gsap.quickSetter(actor.el, prop, 'px') as (value: number) => void;
    setters.set(id, { x: setter('x'), y: setter('y') });
  }
  gsap.set([actors.guides, actors.swatch, actors.caret], { opacity: 0 });
  gsap.set(actors.guides, { x: input.grid.x, y: input.grid.y, width: input.grid.w, height: input.grid.h });

  const fade = (duration: number) => sec(duration * look.fadeShare);

  for (const step of schedule.steps) {
    const actor = actors.cursors.get(step.cursor);
    if (!actor) continue;
    const at = sec(step.at);
    switch (step.kind) {
      case 'swarm':
        tl.set(actor.el, { opacity: 1 }, at);
        tl.to(actor.el, { x: step.to.x, y: step.to.y, duration: sec(step.duration), ease: look.swarmEase }, at);
        position.set(step.cursor, step.to);
        break;
      case 'label': {
        const words = input.describe(step.verb, step.block);
        tl.call(() => {
          actor.task.textContent = words;
        }, [], at);
        break;
      }
      case 'travel': {
        const set = setters.get(step.cursor);
        const proxy = { t: 0 };
        tl.to(proxy, {
          t: 1,
          duration: sec(step.duration),
          ease: look.travelEase,
          onUpdate: () => {
            const p = pointOnPath(step.path, proxy.t);
            set?.x(p.x);
            set?.y(p.y);
          },
        }, at);
        position.set(step.cursor, step.path.to);
        break;
      }
      case 'flash':
        tl.to(actors.guides, { opacity: 1, duration: fade(step.duration) }, at);
        tl.to(actors.guides, { opacity: 0, duration: fade(step.duration) }, at + sec(step.duration) - fade(step.duration));
        break;
      case 'press': {
        const rect = input.oldRects.get(step.block);
        if (rect) tl.call(() => placeCrops(actor, rect), [], at);
        tl.to(actor.crops, { opacity: 1, duration: fade(step.duration) }, at);
        tl.to(actor.el, { scaleX: look.pressSquash.x, scaleY: look.pressSquash.y, duration: sec(step.duration) / 2, yoyo: true, repeat: 1, ease: look.dragEase }, at);
        break;
      }
      case 'drag': {
        const block = blocks.get(step.block);
        if (block) {
          const inner = block.firstElementChild instanceof HTMLElement ? block.firstElementChild : null;
          const flip = Flip.from(input.state, {
            targets: block,
            scale: true,
            duration: sec(step.duration),
            ease: look.dragEase,
            onStart: () => block.classList.add('swarm-held'),
            onUpdate: () => counterScale(block, inner),
            onComplete: () => {
              block.classList.remove('swarm-held', 'swarm-waiting');
              if (inner) gsap.set(inner, { clearProps: 'transform' });
            },
          });
          block.classList.add('swarm-waiting');
          counterScale(block, inner);
          tl.add(flip, at);
        }
        tl.to(actor.crops, { opacity: 0, duration: fade(step.duration) }, at);
        tl.to(actor.el, { x: step.to.x, y: step.to.y, duration: sec(step.duration), ease: look.dragEase }, at);
        position.set(step.cursor, step.to);
        break;
      }
      case 'release':
        break;
      case 'swatch': {
        const p = position.get(step.cursor) ?? { x: 0, y: 0 };
        tl.call(() => {
          actors.swatchChip.style.setProperty('--chip', `var(--${step.token})`);
          actors.swatchName.textContent = step.token.replace(/^color-/, '');
        }, [], at);
        tl.set(actors.swatch, { x: p.x, y: p.y }, at);
        tl.to(actors.swatch, { opacity: 1, duration: fade(step.duration) }, at);
        tl.to(actors.swatch, { opacity: 0, duration: fade(step.duration) }, at + sec(step.duration) - fade(step.duration));
        break;
      }
      case 'paint': {
        const block = blocks.get(step.block);
        tl.call(() => block?.removeAttribute('data-hold'), [], at);
        break;
      }
      case 'type': {
        if (!typing) break;
        step.offsets.forEach((offset, i) => {
          const ch = typing.chars[i];
          if (!ch) return;
          const t = at + sec(offset);
          tl.set(ch.el, { visibility: 'visible' }, t);
          tl.set(actors.caret, { x: ch.at.x, y: ch.at.y, height: ch.height, opacity: 1 }, t);
          tl.set(actor.el, { x: ch.at.x + look.caretOffset.x, y: ch.at.y + ch.height + look.caretOffset.y }, t);
        });
        tl.set(actors.caret, { opacity: 0 }, at + sec(step.duration));
        const last = typing.chars.at(-1);
        if (last) position.set(step.cursor, { x: last.at.x + look.caretOffset.x, y: last.at.y + last.height + look.caretOffset.y });
        break;
      }
      case 'check': {
        const p = position.get(step.cursor) ?? { x: 0, y: 0 };
        const tick = actors.tick();
        gsap.set(tick, { x: p.x, y: p.y, opacity: 0 });
        ticks.push(tick);
        tl.to(tick, { opacity: 1, duration: fade(preset.review.minMs) }, at);
        break;
      }
      case 'park':
        tl.to(actor.el, { x: step.to.x, y: step.to.y, opacity: 0, duration: sec(step.duration), ease: look.parkEase }, at);
        position.set(step.cursor, step.to);
        break;
    }
  }
  if (ticks.length > 0) tl.to(ticks, { opacity: 0, duration: sec(preset.parkMs) }, sec(schedule.totalMs - preset.parkMs));
  return tl;
}

