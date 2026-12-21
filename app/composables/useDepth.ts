import type { Depth } from '#shared/depth';
import { DEFAULT_DEPTH, DEPTH_QUERY, DEPTH_STORAGE_KEY, isDepth, parseDepth } from '#shared/depth';

function apply(value: Depth): void {
  document.documentElement.dataset.depth = value;
  // The deepest tier opens every disclosure, so nothing stays behind a click.
  if (value !== 'v') return;
  for (const details of document.querySelectorAll<HTMLDetailsElement>('details[data-deep]'))
    details.open = true;
}

/**
 * The reading depth of a page with tiers. A script in the document head puts the stored depth
 * on the root element before the first paint, and CSS hides the blocks of deeper tiers.
 */
export function useDepth() {
  const depth = useState<Depth>('depth', () => DEFAULT_DEPTH);
  const initialized = useState('depth-initialized', () => false);

  onMounted(() => {
    if (initialized.value) return;
    initialized.value = true;
    const current = document.documentElement.dataset.depth;
    if (isDepth(current)) depth.value = current;
    if (depth.value === 'v') void nextTick(() => apply('v'));
  });

  function set(value: Depth): void {
    if (!import.meta.client || value === depth.value) return;
    swapView(async () => {
      depth.value = value;
      apply(value);
      await nextTick();
    });
    writeStorage(DEPTH_STORAGE_KEY, value);
    // A shared link keeps the depth. The default depth needs no parameter.
    const url = new URL(location.href);
    if (value === DEFAULT_DEPTH) url.searchParams.delete(DEPTH_QUERY);
    else url.searchParams.set(DEPTH_QUERY, value);
    history.replaceState(history.state, '', url);
  }

  return { depth: readonly(depth), ready: readonly(initialized), set, parse: parseDepth };
}
