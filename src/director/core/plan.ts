// plan(before, after): the tasks that turn one layout into the other (ADR-0009). Pure.
import type { Preset } from '../../config/choreo';
import type { BlockState, LayoutState, Rect, Size, Task } from './types';

export type PlanOptions = Pick<Preset, 'moveThresholdPx' | 'offscreenMarginPx'>;

const change = (a: Rect, b: Rect): number =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h);

const visible = (r: Rect, viewport: Size, margin: number): boolean =>
  r.x < viewport.w + margin && r.x + r.w > -margin && r.y < viewport.h + margin && r.y + r.h > -margin;

/** Top to bottom, then left to right: the order a sweep passes over blocks. */
const byPosition = (a: BlockState, b: BlockState): number => a.rect.y - b.rect.y || a.rect.x - b.rect.x;

const finite = (r: Rect): boolean => [r.x, r.y, r.w, r.h].every(Number.isFinite);

/**
 * Diffs two layout states into tasks: `guide` first, a `move` for each block whose rect changed and
 * that is on screen before or after, one `restyle` sweep if the paint changed, a `type` for each
 * changed copy slot whose block is on screen, and `review` last. Off-screen blocks get no task:
 * they simply take their new place, paint and copy. Identical states give no tasks.
 */
export function plan(before: LayoutState, after: LayoutState, options: PlanOptions): Task[] {
  const ids = (state: LayoutState) => state.blocks.map((block) => block.id).join('\n');
  if (ids(before) !== ids(after)) {
    throw new Error('plan: both states must hold the same blocks in the same order');
  }
  for (const block of [...before.blocks, ...after.blocks]) {
    if (!finite(block.rect)) throw new Error(`plan: block "${block.id}" has a rect that is not finite`);
  }
  const margin = options.offscreenMarginPx;
  const onScreen = after.blocks.filter((block) => visible(block.rect, after.viewport, margin));
  const shown = new Set(onScreen.map((block) => block.id));

  const typed = Object.entries(after.copy)
    .filter(([key, slot]) => before.copy[key]?.text !== slot.text && shown.has(slot.block))
    .map(([key, slot]) => ({ key, ...slot }));
  const copyBlocks = new Set(typed.map((slot) => slot.block));

  const moves: Array<Extract<Task, { kind: 'move' }>> = [];
  after.blocks.forEach((block, index) => {
    const from = before.blocks[index]?.rect;
    if (!from || change(from, block.rect) <= options.moveThresholdPx) return;
    if (!visible(from, before.viewport, margin) && !visible(block.rect, after.viewport, margin)) return;
    moves.push({ kind: 'move', id: `move:${block.id}`, block: block.id, from, to: block.rect });
  });
  // Blocks that hold changed copy move first, so the Writer can start typing early.
  moves.sort((a, b) => Number(copyBlocks.has(b.block)) - Number(copyBlocks.has(a.block)));

  const restyle: Task[] =
    before.paint === after.paint || onScreen.length === 0
      ? []
      : [{ kind: 'restyle', id: 'restyle', swatch: after.swatch, blocks: [...onScreen].sort(byPosition) }];

  const types: Task[] = typed.map((slot) => {
    const move = moves.find((m) => m.block === slot.block);
    const task: Task = { kind: 'type', id: `type:${slot.key}`, block: slot.block, key: slot.key, text: slot.text, start: slot.start };
    return move ? { ...task, after: move.id } : task;
  });

  if (moves.length === 0 && restyle.length === 0 && types.length === 0) return [];
  return [
    { kind: 'guide', id: 'guide' },
    ...moves,
    ...restyle,
    ...types,
    { kind: 'review', id: 'review', blocks: [...onScreen].sort(byPosition) },
  ];
}
