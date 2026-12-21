<script setup lang="ts">
  import { COPY } from '~/data/copy';

  /**
   * This page load as a trace: the server, the paint and the script, each as a span on
   * one time axis. The numbers come from the browser of the visitor.
   */
  interface Span {
    id: string;
    label: string;
    start: number;
    end: number;
    heat: number;
  }

  const vitals = useVitals();

  const spans = computed<Span[]>(() => {
    const { ttfb, fcp, lcp, hydrated } = vitals.value;
    const list: Span[] = [];
    if (ttfb !== null) list.push({ id: 'server', label: 'server', start: 0, end: ttfb, heat: 1 });
    const painted = lcp ?? fcp;
    if (painted !== null)
      list.push({ id: 'paint', label: 'paint', start: ttfb ?? 0, end: painted, heat: 0.5 });
    if (hydrated !== null)
      list.push({ id: 'script', label: 'script', start: fcp ?? ttfb ?? 0, end: hydrated, heat: 0 });
    return list;
  });

  /** The axis ends at a round number above the longest span. */
  const axis = computed(() => {
    const longest = Math.max(...spans.value.map(span => span.end), 1);
    const step =
      [50, 100, 200, 250, 500, 1000, 2000, 5000].find(size => longest / size <= 4) ?? 10000;
    const max = Math.ceil(longest / step) * step;
    const ticks = Array.from({ length: max / step + 1 }, (_, index) => index * step);
    return { max, ticks };
  });

  const ROWS = ['server', 'paint', 'script'];
  const byId = computed(() => new Map(spans.value.map(span => [span.id, span])));

  function barStyle(span: Span): Record<string, string | number> {
    const { max } = axis.value;
    return {
      left: `${(span.start / max) * 100}%`,
      width: `${Math.max(((span.end - span.start) / max) * 100, 0.6)}%`,
      '--heat': span.heat,
    };
  }
</script>

<template>
  <figure
    class="load-trace"
    data-src="browser:PerformanceObserver"
  >
    <figcaption class="label">{{ COPY.brief.rulerLabel }}</figcaption>
    <div class="load-trace__rows">
      <div
        v-for="row in ROWS"
        :key="row"
        class="load-trace__row"
      >
        <span class="load-trace__name">{{ row }}</span>
        <span class="load-trace__track">
          <template v-if="byId.get(row)">
            <span
              class="load-trace__bar"
              :style="barStyle(byId.get(row)!)"
              data-heat
            >
              <span class="load-trace__value">{{ formatMs(byId.get(row)!.end) }}</span>
            </span>
          </template>
        </span>
      </div>
    </div>
    <div
      class="load-trace__axis"
      aria-hidden="true"
    >
      <span />
      <span class="load-trace__ticks">
        <i
          v-for="tick in axis.ticks"
          :key="tick"
          :style="{ left: `${(tick / axis.max) * 100}%` }"
          >{{ spans.length > 0 ? tick : '' }}</i
        >
      </span>
    </div>
    <noscript class="load-trace__fallback">{{ COPY.brief.measuredNoJs }}</noscript>
  </figure>
</template>

<style scoped>
  .load-trace {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
  }

  .load-trace__rows {
    display: grid;
    gap: 5px;
    margin-top: var(--space-3);
  }

  .load-trace__row,
  .load-trace__axis {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    align-items: center;
  }

  .load-trace__name {
    color: var(--fg-dim);
  }

  .load-trace__track {
    position: relative;
    height: 14px;
    margin-right: 64px;
    background: repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 25%);
  }

  .load-trace__bar {
    position: absolute;
    inset-block: 2px;
    border-radius: 1px;
    background: var(--accent);
    transform-origin: left;
    animation: span-run var(--dur-enter) var(--ease-out) backwards;
  }

  .load-trace__value {
    position: absolute;
    left: calc(100% + 6px);
    top: 50%;
    color: var(--fg);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    white-space: nowrap;
    translate: 0 -50%;
  }

  .load-trace__axis {
    margin-top: 4px;
    border-top: 0;
  }

  .load-trace__ticks {
    position: relative;
    height: 14px;
    margin-right: 64px;
    border-top: 1px solid var(--border-strong);
    color: var(--fg-dim);
  }

  .load-trace__ticks i {
    position: absolute;
    top: 3px;
    font-style: normal;
    font-variant-numeric: tabular-nums;
    translate: -50% 0;
  }

  .load-trace__ticks i::before {
    content: '';
    position: absolute;
    left: 50%;
    top: -3px;
    width: 1px;
    height: 4px;
    background: var(--border-strong);
  }

  .load-trace__ticks i:first-child {
    translate: 0 0;
  }

  .load-trace__ticks i:first-child::before {
    left: 0;
  }

  .load-trace__fallback {
    display: block;
    margin: var(--space-3) 0 0;
    color: var(--fg-dim);
  }

  @keyframes span-run {
    from {
      transform: scaleX(0);
    }
  }
</style>
