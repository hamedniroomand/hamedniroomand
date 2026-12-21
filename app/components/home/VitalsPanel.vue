<script setup lang="ts">
  import type { Vitals } from '~/composables/useVitals';
  import { COPY } from '~/data/copy';

  /**
   * The Core Web Vitals of this visit. The limits are the public ones: a value below the
   * first limit is good, and a value above the second limit is poor.
   */
  interface Gauge {
    id: Exclude<keyof Vitals, 'supported' | 'bytes' | 'hydrated'>;
    label: string;
    name: string;
    good: number;
    poor: number;
    format: (value: number) => string;
    /** What the card says before the browser has a value. */
    pending: string;
  }

  const GAUGES: Gauge[] = [
    {
      id: 'ttfb',
      label: 'TTFB',
      name: 'Time to first byte',
      good: 800,
      poor: 1800,
      format: formatMs,
      pending: 'measuring',
    },
    {
      id: 'fcp',
      label: 'FCP',
      name: 'First paint of content',
      good: 1800,
      poor: 3000,
      format: formatMs,
      pending: 'measuring',
    },
    {
      id: 'lcp',
      label: 'LCP',
      name: 'Largest paint of content',
      good: 2500,
      poor: 4000,
      format: formatMs,
      pending: 'measuring',
    },
    {
      id: 'cls',
      label: 'CLS',
      name: 'Layout shift',
      good: 0.1,
      poor: 0.25,
      format: value => value.toFixed(3),
      pending: 'measuring',
    },
    {
      id: 'inp',
      label: 'INP',
      name: 'Response to input',
      good: 200,
      poor: 500,
      format: formatMs,
      pending: 'click something',
    },
  ];

  const vitals = useVitals();

  function rating(gauge: Gauge, value: number): 'good' | 'fair' | 'poor' {
    if (value <= gauge.good) return 'good';
    return value <= gauge.poor ? 'fair' : 'poor';
  }

  const WORDS = { good: 'good', fair: 'needs work', poor: 'poor' } as const;

  /** The scale ends a little above the second limit, so a poor value still has a place. */
  function position(gauge: Gauge, value: number): string {
    return `${Math.min(value / (gauge.poor * 1.25), 1) * 100}%`;
  }

  interface Request {
    name: string;
    kind: string;
    size: string;
    start: number;
    end: number;
  }

  const WATERFALL_ROWS = 12;
  const requests = ref<Request[]>([]);
  const hidden = ref(0);
  const waterfallEnd = computed(() => Math.max(...requests.value.map(request => request.end), 1));

  function fileName(url: string): string {
    const { pathname } = new URL(url, location.href);
    const last = pathname.split('/').findLast(Boolean) ?? '/';
    // A build puts a hash in a file name. The first part is enough to know the file.
    return last.length > 26 ? `${last.slice(0, 12)}…${last.slice(-10)}` : last;
  }

  function readRequests(): void {
    const [navigation] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const all: Request[] = [
      ...(navigation
        ? [
            {
              name: 'document',
              kind: 'html',
              size: formatKb(navigation.transferSize),
              start: 0,
              end: navigation.responseEnd,
            },
          ]
        : []),
      ...resources.map(entry => ({
        name: fileName(entry.name),
        kind: entry.initiatorType,
        size: entry.transferSize > 0 ? formatKb(entry.transferSize) : 'cache',
        start: entry.startTime,
        end: entry.responseEnd,
      })),
    ].sort((a, b) => a.start - b.start);
    requests.value = all.slice(0, WATERFALL_ROWS);
    hidden.value = all.length - requests.value.length;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  onMounted(() => {
    // Late files, such as fonts, arrive after the app starts.
    timer = setTimeout(readRequests, 1200);
  });
  onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div
    class="vitals"
    data-src="browser:PerformanceObserver"
  >
    <div class="vitals__head">
      <p class="label">
        <span
          class="status-dot vitals__live"
          aria-hidden="true"
        />
        {{ COPY.proof.live.title }}
      </p>
      <p class="vitals__note">{{ COPY.proof.live.note }}</p>
    </div>

    <p
      v-if="!vitals.supported"
      class="vitals__note"
    >
      {{ COPY.proof.live.unavailable }}
    </p>

    <dl
      v-else
      class="vitals__grid"
    >
      <div
        v-for="gauge in GAUGES"
        :key="gauge.id"
        class="gauge"
        :class="
          vitals[gauge.id] === null
            ? 'gauge--pending'
            : `gauge--${rating(gauge, vitals[gauge.id]!)}`
        "
      >
        <dt>
          <abbr :title="gauge.name">{{ gauge.label }}</abbr>
        </dt>
        <dd>
          <span class="gauge__value">
            <template v-if="vitals[gauge.id] !== null">{{
              gauge.format(vitals[gauge.id]!)
            }}</template>
            <template v-else>–</template>
          </span>
          <span class="gauge__word">
            <template v-if="vitals[gauge.id] !== null">{{
              WORDS[rating(gauge, vitals[gauge.id]!)]
            }}</template>
            <template v-else>{{ gauge.pending }}</template>
          </span>
          <span
            class="gauge__scale"
            aria-hidden="true"
          >
            <i
              v-if="vitals[gauge.id] !== null"
              :style="{ left: position(gauge, vitals[gauge.id]!) }"
            />
          </span>
        </dd>
      </div>
      <div class="gauge gauge--bytes">
        <dt>Transfer</dt>
        <dd>
          <span class="gauge__value">
            <template v-if="vitals.bytes !== null">{{ formatKb(vitals.bytes) }}</template>
            <template v-else>–</template>
          </span>
          <span class="gauge__word">over the wire</span>
        </dd>
      </div>
    </dl>

    <div
      v-if="requests.length > 0"
      class="waterfall"
      data-tier="v"
    >
      <p class="label">The requests behind this page, in order</p>
      <ol>
        <li
          v-for="(request, index) in requests"
          :key="index"
        >
          <span class="waterfall__name">{{ request.name }}</span>
          <span class="waterfall__kind">{{ request.kind }}</span>
          <span class="waterfall__track">
            <i
              :style="{
                left: `${(request.start / waterfallEnd) * 100}%`,
                width: `${Math.max(((request.end - request.start) / waterfallEnd) * 100, 0.5)}%`,
                '--heat': 1 - request.start / waterfallEnd,
              }"
              data-heat
            />
          </span>
          <span class="waterfall__size">{{ request.size }}</span>
        </li>
      </ol>
      <p
        v-if="hidden > 0"
        class="vitals__note"
      >
        + {{ hidden }} more. The footer has the total.
      </p>
    </div>
  </div>
</template>

<style scoped>
  .vitals {
    padding: clamp(1rem, 0.6rem + 1.6vw, 1.75rem);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .vitals__head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2) var(--space-8);
  }

  .vitals__head .label {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .vitals__live {
    background: var(--cold);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--cold) 60%, transparent);
    animation: live 2s ease-out infinite;
  }

  .vitals__note {
    max-width: 52ch;
    margin: 0;
    color: var(--fg-dim);
    line-height: 1.6;
  }

  .vitals__grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1px;
    margin: var(--space-6) 0 0;
    border: 1px solid var(--border);
    background: var(--border);
  }

  .gauge {
    --tone: var(--fg-dim);
    padding: var(--space-4);
    background: var(--bg);
  }

  .gauge--good {
    --tone: var(--cold);
  }

  .gauge--fair {
    --tone: var(--fg);
  }

  .gauge--poor {
    --tone: var(--hot);
  }

  dt {
    color: var(--fg-dim);
    letter-spacing: var(--tracking-label);
  }

  abbr {
    text-decoration: none;
  }

  dd {
    display: grid;
    gap: 4px;
    margin: var(--space-2) 0 0;
  }

  .gauge__value {
    font-size: var(--text-lg);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    letter-spacing: -0.04em;
    white-space: nowrap;
  }

  .gauge__word {
    color: var(--tone);
  }

  /* Three zones: good, needs work, poor. The mark is the value of this visit. */
  .gauge__scale {
    position: relative;
    height: 4px;
    margin-top: 6px;
    background: linear-gradient(90deg, var(--cold) 0 32%, var(--fg-dim) 32% 80%, var(--hot) 80%);
    opacity: 0.85;
  }

  .gauge__scale i {
    position: absolute;
    top: -4px;
    width: 2px;
    height: 12px;
    background: var(--fg);
    transition: left var(--dur-enter) var(--ease-out);
  }

  .waterfall {
    margin-top: var(--space-6);
  }

  .waterfall ol {
    display: grid;
    gap: 3px;
    margin: var(--space-3) 0;
    padding: 0;
    list-style: none;
  }

  .waterfall li {
    display: grid;
    grid-template-columns: 13rem 3.5rem minmax(0, 1fr) 4rem;
    gap: var(--space-3);
    align-items: center;
  }

  .waterfall__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .waterfall__kind,
  .waterfall__size {
    color: var(--fg-dim);
  }

  .waterfall__size {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .waterfall__track {
    position: relative;
    height: 10px;
    background: color-mix(in srgb, var(--border) 50%, transparent);
  }

  .waterfall__track i {
    position: absolute;
    inset-block: 0;
    border-radius: 1px;
    background: var(--accent);
  }

  @keyframes live {
    to {
      box-shadow: 0 0 0 8px transparent;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .vitals__live {
      animation: none;
    }
  }

  @media (max-width: 900px) {
    .vitals__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .waterfall li {
      grid-template-columns: minmax(0, 9rem) minmax(0, 1fr) 3.6rem;
    }

    .waterfall__kind {
      display: none;
    }
  }

  @media (max-width: 480px) {
    .vitals__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
