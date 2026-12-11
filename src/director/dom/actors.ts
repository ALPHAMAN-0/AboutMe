// The Swarm Rebuild's actors (DESIGN.md §2.2): one fixed, aria-hidden overlay holding a cursor and a
// set of crop marks per cast member, the Planner's guides, the Designer's swatch, the Writer's caret
// and typing layer, and the Reviewer's ticks. Styles in src/styles/director.css.
import type { CastMember, Role } from '../core/types';

export interface CastEntry extends CastMember {
  name: string;
  /** A token name without dashes, e.g. `cursor-architect`. */
  color: string;
}

export interface CursorActor {
  el: HTMLElement;
  task: HTMLElement;
  crops: HTMLElement[];
  role: Role;
  name: string;
}

export interface Actors {
  overlay: HTMLElement;
  cursors: Map<string, CursorActor>;
  guides: HTMLElement;
  swatch: HTMLElement;
  swatchChip: HTMLElement;
  swatchName: HTMLElement;
  typeLayer: HTMLElement;
  caret: HTMLElement;
  /** Adds a proof tick; all ticks are removed by `clearTicks`. */
  tick(): HTMLElement;
  clearTicks(): void;
  remove(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const POINTER = 'M1 1 L1 20 L6 15 L10 23 L13 22 L9 14 L16 14 Z';
const POINTER_BOX = '0 0 18 24';
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;

const make = (tag: string, className: string, parent: HTMLElement): HTMLElement => {
  const el = document.createElement(tag);
  el.className = className;
  parent.append(el);
  return el;
};

export function createActors(cast: readonly CastEntry[], guideColumns: number): Actors {
  const overlay = document.createElement('div');
  overlay.className = 'swarm';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);

  const guides = make('div', 'swarm-guides', overlay);
  for (let i = 0; i < guideColumns; i += 1) guides.append(document.createElement('span'));
  const typeLayer = make('div', 'swarm-type', overlay);
  const caret = make('div', 'swarm-caret', overlay);
  const swatch = make('div', 'swarm-swatch', overlay);
  const swatchChip = make('span', 'swarm-chip', swatch);
  const swatchName = make('span', '', swatch);
  const ticks: HTMLElement[] = [];

  const cursors = new Map<string, CursorActor>();
  for (const member of cast) {
    const ink = `var(--${member.color})`;
    const crops = CORNERS.map((corner) => {
      const crop = make('span', 'swarm-crop', overlay);
      crop.dataset.corner = corner;
      crop.style.setProperty('--ink', ink);
      return crop;
    });
    const el = make('div', 'swarm-cursor', overlay);
    el.style.setProperty('--ink', ink);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'swarm-pointer');
    svg.setAttribute('viewBox', POINTER_BOX);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', POINTER);
    svg.append(path);
    el.append(svg);
    const tag = make('span', 'swarm-tag', el);
    make('span', 'swarm-role', tag).textContent = member.name;
    const task = make('span', 'swarm-task', tag);
    cursors.set(member.id, { el, task, crops, role: member.role, name: member.name });
  }

  return {
    overlay,
    cursors,
    guides,
    swatch,
    swatchChip,
    swatchName,
    typeLayer,
    caret,
    tick() {
      const tick = make('span', 'swarm-tick', overlay);
      ticks.push(tick);
      return tick;
    },
    clearTicks() {
      for (const tick of ticks.splice(0)) tick.remove();
    },
    remove() {
      overlay.remove();
    },
  };
}
