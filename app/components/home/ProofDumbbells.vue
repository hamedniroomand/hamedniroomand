<script setup lang="ts">
  import type { ProofMetric } from '~/data/home';
  import { PROOF_METRICS } from '~/data/home';

  /** Where a value sits between the worst and the best end of its scale, from 0 to 1. */
  function place(metric: ProofMetric, value: number): number {
    const share = value / metric.max;
    return metric.higherIsBetter ? share : 1 - share;
  }

  function show(metric: ProofMetric, value: number): string {
    const number = metric.unit === ' s' ? value.toFixed(1) : value.toLocaleString('en-US');
    return `${number}${metric.unit}`;
  }
</script>

<template>
  <div class="dumbbells">
    <p
      class="dumbbells__axis label"
      aria-hidden="true"
    >
      <span>worse</span><span>better →</span>
    </p>
    <dl>
      <div
        v-for="metric in PROOF_METRICS"
        :key="metric.id"
        class="dumbbell"
      >
        <dt>
          {{ metric.label }}
          <small>{{ metric.gloss }}</small>
        </dt>
        <dd>
          <span
            class="dumbbell__plot"
            aria-hidden="true"
            :style="{
              '--from': place(metric, metric.before),
              '--to': place(metric, metric.after),
            }"
            ><i class="dumbbell__line" /><i class="dumbbell__dot dumbbell__dot--before" /><i
              class="dumbbell__dot dumbbell__dot--after"
          /></span>
          <span class="dumbbell__values">
            <span class="hot">{{ show(metric, metric.before) }}</span>
            <span aria-hidden="true">→</span>
            <span class="visually-hidden">to</span>
            <span class="cold">{{ show(metric, metric.after) }}</span>
          </span>
        </dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
  .dumbbells__axis {
    display: flex;
    justify-content: space-between;
    margin: 0 calc(10.5rem + var(--space-4)) var(--space-2) 0;
    padding-left: calc(42% + var(--space-6));
  }

  dl {
    margin: 0;
    border-top: 1px solid var(--border-strong);
  }

  .dumbbell {
    display: grid;
    grid-template-columns: 42% minmax(0, 1fr);
    gap: var(--space-6);
    align-items: center;
    padding-block: var(--space-4);
    border-bottom: 1px solid var(--border);
  }

  dt {
    font-family: var(--font-display);
    font-size: var(--display-sm);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    letter-spacing: var(--tracking-title);
    line-height: 1.05;
  }

  dt small {
    display: block;
    margin-top: 6px;
    color: var(--fg-dim);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-stretch: normal;
    font-weight: 400;
    letter-spacing: 0;
    line-height: 1.45;
  }

  dd {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 10.5rem;
    gap: var(--space-4);
    align-items: center;
    margin: 0;
  }

  .dumbbell__plot {
    position: relative;
    height: 22px;
    background:
      linear-gradient(var(--border-strong), var(--border-strong)) center / 100% 1px no-repeat,
      repeating-linear-gradient(90deg, var(--border-strong) 0 1px, transparent 1px 10%) center /
        100% 7px no-repeat;
  }

  .dumbbell__line {
    position: absolute;
    top: calc(50% - 2px);
    left: calc(var(--from) * 100%);
    width: calc((var(--to) - var(--from)) * 100%);
    height: 4px;
    background: linear-gradient(90deg, var(--hot), var(--cold));
    transform-origin: left;
  }

  .dumbbell__dot {
    position: absolute;
    top: 50%;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    translate: -50% -50%;
  }

  .dumbbell__dot--before {
    left: calc(var(--from) * 100%);
    border: 2px solid var(--hot);
    background: var(--bg);
  }

  .dumbbell__dot--after {
    left: calc(var(--to) * 100%);
    background: var(--cold);
  }

  .dumbbell__values {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    white-space: nowrap;
  }

  /* The line grows from the old value to the new one while the row enters the screen. */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .dumbbell__line {
        animation: dumbbell-grow linear both;
        animation-timeline: view();
        animation-range: entry 20% cover 40%;
      }
    }
  }

  @keyframes dumbbell-grow {
    from {
      transform: scaleX(0);
    }
  }

  @media (max-width: 820px) {
    .dumbbells__axis {
      margin-right: 0;
      padding-left: 0;
    }

    .dumbbell {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    dd {
      grid-template-columns: minmax(0, 1fr) auto;
    }
  }
</style>
