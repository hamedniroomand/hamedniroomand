<script setup lang="ts">
  import { COPY } from '~/data/copy';
  import { RACE } from '~/data/home';

  /**
   * The old page and the new page load side by side, in real time. The new one is on
   * screen after one second. The visitor then waits for the old one, as its users did.
   */
  type State = 'result' | 'running';

  const LANES = [
    { id: 'before', label: COPY.proof.race.before, ms: RACE.beforeMs },
    { id: 'after', label: COPY.proof.race.after, ms: RACE.afterMs },
  ] as const;
  const TICKS = Array.from({ length: 9 }, (_, second) => second);

  const root = ref<HTMLElement | null>(null);
  const state = ref<State>('result');
  const elapsed = ref<number>(RACE.beforeMs);
  const played = ref(false);
  const reduced = useReducedMotion();
  let frame = 0;
  let startedAt = 0;

  function setProgress(ms: number): void {
    // The bars read these numbers in CSS, so a frame costs no render.
    for (const lane of LANES)
      root.value?.style.setProperty(`--${lane.id}`, String(Math.min(ms / lane.ms, 1)));
  }

  function step(now: number): void {
    const ms = Math.min(now - startedAt, RACE.beforeMs);
    setProgress(ms);
    // The clock text changes ten times a second. That is enough to read.
    const shown = Math.floor(ms / 100) * 100;
    if (shown !== elapsed.value) elapsed.value = shown;
    if (ms >= RACE.beforeMs) finish();
    else frame = requestAnimationFrame(step);
  }

  function run(): void {
    cancelAnimationFrame(frame);
    played.value = true;
    state.value = 'running';
    elapsed.value = 0;
    setProgress(0);
    startedAt = performance.now();
    frame = requestAnimationFrame(step);
  }

  function finish(): void {
    cancelAnimationFrame(frame);
    state.value = 'result';
    elapsed.value = RACE.beforeMs;
    setProgress(RACE.beforeMs);
  }

  function seconds(ms: number): string {
    return `${(ms / 1000).toFixed(1)} s`;
  }

  function laneClock(ms: number): string {
    return seconds(Math.min(elapsed.value, ms));
  }

  function loaded(ms: number): boolean {
    return elapsed.value >= ms;
  }

  // The race starts by itself the first time it is on screen.
  let observer: IntersectionObserver | undefined;
  onMounted(() => {
    if (reduced.value || !('IntersectionObserver' in window) || !root.value) return;
    observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting) || played.value) return;
        observer?.disconnect();
        run();
      },
      { threshold: 0.6 },
    );
    observer.observe(root.value);
  });
  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(frame);
  });
</script>

<template>
  <figure
    ref="root"
    class="race"
    :class="`race--${state}`"
  >
    <figcaption class="race__head">
      <span class="label">{{ COPY.proof.race.title }}</span>
      <span class="race__controls">
        <button
          v-if="state === 'running'"
          type="button"
          class="race__button"
          @click="finish"
        >
          {{ COPY.proof.race.skip }} <span aria-hidden="true">⏭</span>
        </button>
        <button
          v-else
          type="button"
          class="race__button"
          @click="run"
        >
          {{ played ? COPY.proof.race.replay : COPY.proof.race.play }}
          <span aria-hidden="true">▶</span>
        </button>
      </span>
    </figcaption>

    <div
      v-for="lane in LANES"
      :key="lane.id"
      class="race__lane"
      :class="[`race__lane--${lane.id}`, { 'race__lane--loaded': loaded(lane.ms) }]"
    >
      <span class="race__name">{{ lane.label }}</span>
      <!-- A small page: grey blocks while it loads, content when it is on screen. -->
      <span
        class="race__page"
        aria-hidden="true"
        ><i /><i /><i /><i
      /></span>
      <span class="race__track">
        <span
          class="race__bar"
          :style="{ '--share': lane.ms / RACE.beforeMs }"
        />
      </span>
      <span class="race__clock"
        ><span aria-hidden="true">{{ laneClock(lane.ms) }}</span
        ><span class="visually-hidden">{{ seconds(lane.ms) }}</span></span
      >
    </div>

    <div
      class="race__axis"
      aria-hidden="true"
    >
      <span
        v-for="tick in TICKS"
        :key="tick"
        :style="{ left: `${(tick * 1000 * 100) / RACE.beforeMs}%` }"
        >{{ tick }}<template v-if="tick === 0"> s</template></span
      >
    </div>
    <p class="race__caption">{{ COPY.proof.race.caption }}</p>
  </figure>
</template>

<style scoped>
  .race {
    --before: 1;
    --after: 1;
    margin: 0;
    padding: clamp(1rem, 0.6rem + 1.6vw, 1.75rem);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .race__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-6);
  }

  .race__button {
    min-height: 32px;
    padding: 4px 12px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background: transparent;
    cursor: pointer;
    transition:
      border-color var(--dur-fast) var(--ease),
      background-color var(--dur-fast) var(--ease);
  }

  .race__button:hover {
    border-color: var(--fg);
    background: var(--bg-hover);
  }

  .race__lane {
    display: grid;
    grid-template-columns: 9.5rem 44px minmax(0, 1fr) 4.5rem;
    align-items: center;
    gap: var(--space-4);
    padding-block: 10px;
  }

  .race__lane--before {
    --lane: var(--hot);
  }

  .race__lane--after {
    --lane: var(--cold);
  }

  .race__name {
    color: var(--fg);
  }

  .race__page {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3px;
    height: 32px;
    padding: 4px;
    border: 1px solid var(--border-strong);
    border-radius: 2px;
  }

  .race__page i {
    border-radius: 1px;
    background: var(--border);
    transition: background-color var(--dur) var(--ease);
  }

  .race__page i:first-child {
    grid-column: 1 / -1;
  }

  .race__lane--loaded .race__page i {
    background: var(--lane);
  }

  .race--running .race__lane:not(.race__lane--loaded) .race__page i {
    animation: race-wait 900ms ease-in-out infinite alternate;
  }

  .race__track {
    position: relative;
    height: clamp(26px, 3.4vw, 44px);
    background: repeating-linear-gradient(
      90deg,
      var(--border) 0 1px,
      transparent 1px calc(100% / 8.5)
    );
  }

  .race__bar {
    position: absolute;
    inset: 0 auto 0 0;
    width: calc(var(--share) * 100%);
    border-radius: 2px;
    background: var(--lane);
    transform-origin: left;
  }

  .race__lane--before .race__bar {
    transform: scaleX(var(--before));
  }

  .race__lane--after .race__bar {
    transform: scaleX(var(--after));
  }

  .race__clock {
    color: var(--lane);
    font-size: var(--text-lg);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    letter-spacing: -0.04em;
    text-align: right;
    white-space: nowrap;
  }

  .race__axis {
    position: relative;
    height: 18px;
    margin: 4px 4.5rem 0 calc(9.5rem + 44px + 2 * var(--space-4));
    margin-right: calc(4.5rem + var(--space-4));
    border-top: 1px solid var(--border-strong);
    color: var(--fg-dim);
    font-size: var(--text-3xs);
  }

  .race__axis span {
    position: absolute;
    top: 5px;
    translate: -50% 0;
  }

  .race__axis span:first-child {
    translate: 0 0;
  }

  .race__caption {
    margin: var(--space-4) 0 0;
    color: var(--fg-dim);
    font-size: var(--text-3xs);
    line-height: 1.6;
  }

  @keyframes race-wait {
    to {
      background: var(--border-strong);
    }
  }

  @media (max-width: 700px) {
    .race__lane {
      grid-template-columns: 44px minmax(0, 1fr) 3.6rem;
      gap: 6px var(--space-3);
    }

    .race__name {
      grid-column: 1 / -1;
    }

    .race__clock {
      font-size: var(--text-md);
    }

    .race__axis {
      margin-left: calc(44px + var(--space-3));
      margin-right: calc(3.6rem + var(--space-3));
    }

    .race__axis span:nth-child(even) {
      display: none;
    }
  }
</style>
