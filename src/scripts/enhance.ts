// The home page's initial JavaScript (budget: SR-NFR-07). It wires the Rebuild button and loads the
// director lazily once the browser is idle, so GSAP never delays first paint (ADR-0009). A click
// that comes before the director has loaded switches the layout at once, without cursors.
import type { CastEntry, Director, VariantInfo } from '../director/index';
import { parseParams } from './params';

interface SwarmData {
  cast: CastEntry[];
  variants: VariantInfo[];
}

const SEED_RANGE = 2 ** 31;

const root = document.documentElement;
const dataEl = document.getElementById('swarm-data');
const button = document.querySelector<HTMLButtonElement>('[data-rebuild]');

if (dataEl && button) {
  const data = JSON.parse(dataEl.textContent ?? '{}') as SwarmData;
  const params = parseParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ids = data.variants.map((v) => v.id);
  let director: Director | undefined;
  let loading: Promise<void> | undefined;

  const load = (): Promise<void> =>
    (loading ??= Promise.all([import('../director/index'), import('../config/choreo')]).then(([module, choreo]) => {
      director = module.createDirector({
        cast: data.cast,
        variants: data.variants,
        preset: choreo.activePreset,
        seed: params.seed ?? Math.floor(Math.random() * SEED_RANGE),
        instant: params.skip,
      });
      root.dataset.swarm = 'ready';
    }).catch(() => {
      // Offline or a failed chunk: the layout still switches without cursors; try again next click.
      loading = undefined;
    }));

  const next = (): string | undefined => ids[(ids.indexOf(root.dataset.variant ?? '') + 1) % ids.length];

  button.addEventListener('click', () => {
    const to = next();
    if (!to) return;
    const r = button.getBoundingClientRect();
    const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (director && !reduced.matches) {
      director.rebuild(to, { origin });
      return;
    }
    root.dataset.variant = to;
    if (!reduced.matches) void load();
  });

  if (!reduced.matches) {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => void load());
    else setTimeout(() => void load());
  }
}
