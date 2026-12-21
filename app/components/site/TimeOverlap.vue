<script setup lang="ts">
  import type { WorkOverlap } from '#shared/cv/overlap';
  import { WORKDAY, workOverlap } from '#shared/cv/overlap';
  import { COPY } from '~/data/copy';

  /** Yerevan has no daylight saving time, so its offset is always four hours. */
  const MY_OFFSET_MINUTES = 4 * 60;
  const AXIS_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

  const { location } = useCv().profile;
  const overlap = ref<WorkOverlap | null>(null);
  const zone = ref('');
  /** The time of the visitor as a share of the day, for the mark on the axis. */
  const now = ref(0);

  onMounted(() => {
    const date = new Date();
    overlap.value = workOverlap(MY_OFFSET_MINUTES, -date.getTimezoneOffset());
    zone.value = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    now.value = (date.getHours() * 60 + date.getMinutes()) / (24 * 60);
  });

  const day = `${String(WORKDAY.start).padStart(2, '0')}:00 to ${WORKDAY.end}:00`;

  const sentence = computed(() => {
    const value = overlap.value;
    if (!value) return '';
    if (value.ahead === 0) return COPY.contact.overlapSame;
    const gap = `${location.city} is ${Math.abs(value.ahead)} h ${value.ahead > 0 ? 'ahead of' : 'behind'} you.`;
    if (value.hours === 0)
      return `${gap} Two ${day} days do not meet. Email reaches me at any hour.`;
    return `${gap} If we both work ${day}, we share ${value.hours} h a day: ${value.ranges.join(' and ')} on your clock.`;
  });
</script>

<template>
  <figure class="overlap">
    <figcaption class="label">
      {{ COPY.contact.overlapTitle }}
      <span v-if="zone">your clock · {{ zone }}</span>
    </figcaption>
    <template v-if="overlap">
      <div
        class="overlap__rows"
        aria-hidden="true"
      >
        <span class="overlap__name">Hamed</span>
        <span class="overlap__strip">
          <i
            v-for="(cell, index) in overlap.cells"
            :key="index"
            :class="{ 'is-on': cell.mine, 'is-shared': cell.mine && cell.yours }"
          />
        </span>
        <span class="overlap__name">You</span>
        <span class="overlap__strip overlap__strip--yours">
          <i
            v-for="(cell, index) in overlap.cells"
            :key="index"
            :class="{ 'is-on': cell.yours, 'is-shared': cell.mine && cell.yours }"
          />
          <b :style="{ left: `${now * 100}%` }" />
        </span>
        <span />
        <span class="overlap__axis">
          <span
            v-for="hour in AXIS_HOURS"
            :key="hour"
            :style="{ left: `${(hour / 24) * 100}%` }"
            >{{ String(hour).padStart(2, '0') }}</span
          >
        </span>
      </div>
      <p class="overlap__text">{{ sentence }}</p>
    </template>
    <p
      v-else
      class="overlap__text"
    >
      {{ COPY.contact.overlapMine }}: {{ day }}.
    </p>
  </figure>
</template>

<style scoped>
  .overlap {
    min-height: 9.5rem;
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .overlap figcaption {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px var(--space-4);
  }

  .overlap figcaption span {
    letter-spacing: 0;
    text-transform: none;
  }

  .overlap__rows {
    display: grid;
    grid-template-columns: 3.5rem minmax(0, 1fr);
    gap: 4px var(--space-3);
    align-items: center;
    margin-top: var(--space-3);
  }

  .overlap__name {
    color: var(--fg-dim);
  }

  .overlap__strip {
    position: relative;
    display: grid;
    grid-template-columns: repeat(48, minmax(0, 1fr));
    height: 18px;
    background: color-mix(in srgb, var(--border) 45%, transparent);
  }

  .overlap__strip i.is-on {
    background: color-mix(in srgb, var(--cold) 38%, transparent);
  }

  .overlap__strip--yours i.is-on {
    background: color-mix(in srgb, var(--fg) 26%, transparent);
  }

  .overlap__strip i.is-shared {
    background: var(--cold);
  }

  .overlap__strip b {
    position: absolute;
    inset-block: -22px -3px;
    width: 1px;
    background: var(--hot);
  }

  .overlap__axis {
    position: relative;
    height: 14px;
    color: var(--fg-dim);
    font-size: var(--text-3xs);
    font-variant-numeric: tabular-nums;
  }

  .overlap__axis span {
    position: absolute;
    top: 2px;
  }

  .overlap__text {
    max-width: 52ch;
    margin: var(--space-3) 0 0;
    color: var(--fg);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    line-height: 1.55;
  }
</style>
