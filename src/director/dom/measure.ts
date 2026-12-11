// Reads the page into the core's LayoutState. Rects are viewport coordinates, like the overlay.
import type { BlockState, LayoutState, Point, Rect } from '../core/types';

export interface VariantInfo {
  id: string;
  label: string;
  /** The paint token the Designer's swatch shows, without dashes (layouts.json `tokens[0]`). */
  swatch: string;
}

export const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

export const blocksOf = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-block]')];

/** The headline copy shown for `variant`: one span per variant inside the hero's h1 (ADR-0010). */
export const copyOf = (variant: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#hero [data-copy="${CSS.escape(variant)}"]`);

/** The viewport position of the first character of `el`'s text, or its top-left corner. */
function firstCharAt(el: HTMLElement): Point {
  const text = el.firstChild;
  if (text && text.nodeType === Node.TEXT_NODE && (text.textContent ?? '').length > 0) {
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 1);
    const r = range.getBoundingClientRect();
    return { x: r.left, y: r.top };
  }
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top };
}

export function measure(blocks: readonly HTMLElement[], variant: VariantInfo): LayoutState {
  const states: BlockState[] = blocks.map((el) => ({ id: el.dataset.block ?? '', rect: rectOf(el) }));
  const copy = copyOf(variant.id);
  return {
    variant: variant.id,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    blocks: states,
    copy: copy ? { headline: { block: 'hero', text: copy.textContent ?? '', start: firstCharAt(copy) } } : {},
    paint: variant.id,
    swatch: variant.swatch,
  };
}
