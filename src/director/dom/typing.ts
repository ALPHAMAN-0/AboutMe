// The Writer's typing (ADR-0010): the real headline already holds the new text at the click, so
// assistive technology reads it at once. A hidden copy in the overlay is revealed character by
// character over it while the real one is transparent. Measured in the click task, so the typing is
// plain `set` steps that fast-forward cleanly (SPIKE.md decision 3).
import type { Point } from '../core/types';

export interface TypedChar {
  el: HTMLElement;
  at: Point;
  height: number;
}

export interface Typing {
  chars: TypedChar[];
  /** Puts the real headline back and clears the copy. */
  restore(): void;
}

/**
 * Computed properties copied so the overlay text breaks and spaces exactly like the headline.
 * Longhands only: browsers may report the computed `font` shorthand as an empty string.
 */
const COPIED = [
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-stretch',
  'line-height',
  'font-variation-settings',
  'font-feature-settings',
  'font-kerning',
  'font-optical-sizing',
  'letter-spacing',
  'word-spacing',
  'text-wrap',
  'text-transform',
];

export function prepareTyping(layer: HTMLElement, heading: HTMLElement, copy: HTMLElement): Typing {
  const box = heading.getBoundingClientRect();
  const style = getComputedStyle(heading);
  layer.replaceChildren();
  for (const name of COPIED) layer.style.setProperty(name, style.getPropertyValue(name));
  layer.style.setProperty('width', `${box.width}px`);
  layer.style.setProperty('transform', `translate(${box.left}px, ${box.top}px)`);
  const chars = [...(copy.textContent ?? '')].map((ch) => {
    const span = document.createElement('span');
    span.textContent = ch;
    layer.append(span);
    return span;
  });
  const measured = chars.map((el) => {
    const r = el.getBoundingClientRect();
    return { el, at: { x: r.right, y: r.top }, height: r.height };
  });
  heading.style.setProperty('color', 'transparent');
  return {
    chars: measured,
    restore() {
      heading.style.removeProperty('color');
      layer.replaceChildren();
    },
  };
}
