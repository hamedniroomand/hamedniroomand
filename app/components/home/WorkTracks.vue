<script setup lang="ts">
  import type { TrackBar, TrackLane, Tracks } from '#shared/cv/tracks';
  import { DEGREE_SLUG } from '#shared/cv/tracks';
  import { COPY } from '~/data/copy';

  /**
   * The work history on one time axis. A bar is a job, drawn to scale. Two bars in
   * different lanes can cover the same months, because two jobs did.
   */
  const props = defineProps<{ tracks: Tracks; active: string | null }>();
  defineEmits<{ hover: [slug: string | null] }>();

  const LANES: TrackLane[] = ['main', 'parallel', 'degree'];

  const lanes = computed(() =>
    LANES.map(lane => ({
      id: lane,
      label: COPY.work.lanes[lane],
      bars: props.tracks.bars.filter(bar => bar.lane === lane),
    })).filter(lane => lane.bars.length > 0),
  );

  function share(months: number): string {
    return `${(months / props.tracks.months) * 100}%`;
  }

  /** Old work is hot and recent work is cold, like the rest of the page. */
  function heat(bar: TrackBar): number {
    return 1 - (bar.offset + bar.months / 2) / props.tracks.months;
  }

  /** The points inside a bar where the role changed. */
  function roleChanges(bar: TrackBar): string[] {
    return bar.roles.slice(1).map(role => `${((role.offset - bar.offset) / bar.months) * 100}%`);
  }
</script>

<template>
  <div class="tracks">
    <div
      class="tracks__years"
      aria-hidden="true"
    >
      <span
        v-for="(year, index) in tracks.years"
        :key="year"
        :style="{ left: `${(index / tracks.years.length) * 100}%` }"
        >{{ year }}</span
      >
    </div>
    <div
      v-for="lane in lanes"
      :key="lane.id"
      class="tracks__lane"
      :class="`tracks__lane--${lane.id}`"
    >
      <span class="tracks__label label">{{ lane.label }}</span>
      <div
        class="tracks__row"
        :style="{ '--years': tracks.years.length }"
      >
        <component
          :is="bar.slug === DEGREE_SLUG ? 'span' : 'a'"
          v-for="bar in lane.bars"
          :key="bar.slug"
          class="tracks__bar"
          :class="{ 'tracks__bar--active': active === bar.slug }"
          :href="bar.slug === DEGREE_SLUG ? undefined : `#exp-${bar.slug}`"
          :title="`${bar.label} · ${bar.range}`"
          :style="{ left: share(bar.offset), width: share(bar.months), '--heat': heat(bar) }"
          data-heat
          @pointerenter="$emit('hover', bar.slug)"
          @pointerleave="$emit('hover', null)"
          @focus="$emit('hover', bar.slug)"
          @blur="$emit('hover', null)"
        >
          <span class="tracks__name">{{ bar.label }}</span>
          <span class="visually-hidden">, {{ bar.range }}</span>
          <i
            v-for="at in roleChanges(bar)"
            :key="at"
            class="tracks__change"
            :style="{ left: at }"
            aria-hidden="true"
          />
        </component>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .tracks {
    --label: 6.5rem;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .tracks__years {
    position: relative;
    height: 22px;
    margin-left: var(--label);
    border-bottom: 1px solid var(--border-strong);
    color: var(--fg-dim);
  }

  .tracks__years span {
    position: absolute;
    bottom: 5px;
    padding-left: 5px;
    font-variant-numeric: tabular-nums;
  }

  .tracks__years span::before {
    content: '';
    position: absolute;
    left: 0;
    bottom: -5px;
    width: 1px;
    height: 9px;
    background: var(--border-strong);
  }

  .tracks__lane {
    display: grid;
    grid-template-columns: var(--label) minmax(0, 1fr);
    align-items: center;
    border-bottom: 1px solid var(--border);
  }

  .tracks__row {
    position: relative;
    height: clamp(40px, 4.6vw, 56px);

    /* One column for each year. */
    background: repeating-linear-gradient(
      90deg,
      var(--border) 0 1px,
      transparent 1px calc(100% / var(--years))
    );
  }

  .tracks__bar {
    position: absolute;
    inset-block: 7px;
    display: flex;
    align-items: center;
    min-width: 6px;
    padding-inline: 8px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    transition:
      filter var(--dur-fast) var(--ease),
      inset-block var(--dur) var(--ease-out);
  }

  a.tracks__bar:hover,
  .tracks__bar--active {
    inset-block: 3px;
    color: var(--on-accent);
    filter: brightness(1.12);
  }

  .tracks__name {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* The degree ran under the jobs. It is context, not a job. */
  .tracks__lane--degree .tracks__bar {
    border: 1px dashed var(--border-strong);
    background: repeating-linear-gradient(
      -45deg,
      transparent 0 6px,
      color-mix(in srgb, var(--fg-dim) 14%, transparent) 6px 7px
    );
    color: var(--fg-dim);
    font-weight: 400;
  }

  .tracks__change {
    position: absolute;
    inset-block: 0;
    width: 2px;
    background: var(--bg);
    opacity: 0.6;
  }

  /* The bars run from left to right while the chart enters the screen. */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .tracks__row {
        animation: tracks-run linear both;
        animation-timeline: view();
        animation-range: entry 10% cover 35%;
      }
    }
  }

  /* The bars stay readable at every point of the motion. */
  @keyframes tracks-run {
    from {
      clip-path: inset(0 30% 0 0);
    }
    to {
      clip-path: inset(0 0 0 0);
    }
  }

  @media (max-width: 700px) {
    .tracks {
      --label: 0px;
    }

    .tracks__lane {
      grid-template-columns: minmax(0, 1fr);
      padding-top: 4px;
    }

    .tracks__years span:nth-child(even) {
      display: none;
    }

    .tracks__bar {
      padding-inline: 4px;
    }
  }
</style>
