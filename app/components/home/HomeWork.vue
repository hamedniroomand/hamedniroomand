<script setup lang="ts">
  import { publicExperience } from '#shared/cv/public-experience';
  import { buildTracks } from '#shared/cv/tracks';
  import type { Lens } from '#shared/schemas/experience';
  import { LENSES } from '#shared/schemas/experience';
  import { COPY } from '~/data/copy';
  import { WORK_OVERLAP_CAPTION } from '~/data/home';

  defineProps<{ num: string; heat: number }>();

  type Filter = Lens | 'all';
  const FILTERS: Filter[] = ['all', ...LENSES];

  const { experience, education } = useCv();
  const tracks = buildTracks(experience, education);
  const summaries = new Map(publicExperience(experience).map(entry => [entry.slug, entry]));
  const bars = new Map(tracks.bars.map(bar => [bar.slug, bar]));

  const entries = experience.map(entry => ({
    entry,
    summary: summaries.get(entry.slug)!,
    roles: (bars.get(entry.slug)?.roles ?? []).toReversed(),
  }));

  const filter = ref<Filter>('all');
  const hovered = ref<string | null>(null);

  const counts = Object.fromEntries(
    FILTERS.map(id => [
      id,
      experience
        .flatMap(entry => entry.highlights)
        .filter(highlight => id === 'all' || highlight.lens === id).length,
    ]),
  ) as Record<Filter, number>;

  function setFilter(next: Filter): void {
    if (next === filter.value) return;
    swapView(async () => {
      filter.value = next;
      await nextTick();
    });
  }

  function matches(lens: Lens | undefined): boolean {
    return filter.value === 'all' || lens === filter.value;
  }

  /** A role with no highlight of the chosen kind steps back. */
  function isQuiet(slug: string): boolean {
    if (filter.value === 'all') return false;
    const entry = experience.find(item => item.slug === slug);
    return !entry?.highlights.some(highlight => highlight.lens === filter.value);
  }

  /** The length of a job in words: `4 yr 8 mo`. */
  function duration(months: number): string {
    const years = Math.floor(months / 12);
    const rest = months % 12;
    return [years > 0 ? `${years} yr` : '', rest > 0 ? `${rest} mo` : ''].filter(Boolean).join(' ');
  }
</script>

<template>
  <section
    id="work"
    class="sec wrap"
    aria-labelledby="work-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
  >
    <SectionHead
      :num="num"
      kicker="work"
      title-id="work-title"
      :title="COPY.work.title"
      :intro="COPY.work.intro"
    />

    <WorkTracks
      :tracks="tracks"
      :active="hovered"
      data-src="content/experience"
      data-cmd="ls experience"
      @hover="hovered = $event"
    />
    <p class="work__caption">{{ WORK_OVERLAP_CAPTION }}</p>

    <div
      class="filter-bar work__lenses"
      role="group"
      aria-label="Kind of work"
    >
      <span class="label">Show</span>
      <button
        v-for="id in FILTERS"
        :key="id"
        type="button"
        class="filter-chip"
        :aria-pressed="filter === id"
        @click="setFilter(id)"
      >
        {{ COPY.work.lenses[id] }} <small>{{ counts[id] }}</small>
      </button>
    </div>

    <ol class="work__list">
      <li
        v-for="{ entry, summary, roles } in entries"
        :id="`exp-${entry.slug}`"
        :key="entry.slug"
        class="job"
        :class="{ 'job--active': hovered === entry.slug, 'job--quiet': isQuiet(entry.slug) }"
        :data-src="`content/experience/${entry.slug}/index.md`"
        :data-cmd="`bat ~/experience/${entry.slug}/README.md`"
        @pointerenter="hovered = entry.slug"
        @pointerleave="hovered = null"
      >
        <div class="job__when">
          <p class="job__range">{{ summary.range }}</p>
          <p class="job__length">
            {{ duration(bars.get(entry.slug)?.months ?? 0) }} · {{ entry.type }}
          </p>
        </div>
        <div class="job__what">
          <h3>
            <a
              v-if="entry.url"
              :href="entry.url"
              target="_blank"
              rel="noopener"
              >{{ entry.company }} <span aria-hidden="true">↗</span></a
            >
            <template v-else>{{ entry.company }}</template>
          </h3>
          <ul class="job__roles">
            <li
              v-for="role in roles"
              :key="role.title"
            >
              {{ role.title }} <span class="muted">· {{ role.range }}</span>
            </li>
          </ul>
          <p class="job__where">{{ entry.location }}</p>
          <p class="job__summary">{{ summary.summary }}</p>

          <ul
            v-if="entry.highlights.length > 0"
            class="job__highlights"
          >
            <li
              v-for="highlight in entry.highlights"
              v-show="matches(highlight.lens)"
              :key="highlight.slug"
              :data-src="`content/experience/${entry.slug}/highlights/${highlight.slug}.md`"
              :data-cmd="`bat ~/experience/${entry.slug}/highlights/${highlight.slug}.md`"
            >
              <details data-deep>
                <summary>
                  <span
                    v-if="highlight.lens"
                    class="job__lens"
                    :data-lens="highlight.lens"
                    >{{ COPY.work.lenses[highlight.lens] }}</span
                  >
                  <span class="job__gloss">{{ highlight.gloss ?? highlight.title }}</span>
                  <span
                    class="job__more"
                    aria-hidden="true"
                    >+</span
                  >
                </summary>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div
                  class="job__body"
                  v-html="highlight.html"
                />
              </details>
            </li>
          </ul>
          <details
            v-else
            class="job__detail"
            data-deep
            data-tier="v"
          >
            <summary>
              The longer version
              <span
                class="job__more"
                aria-hidden="true"
                >+</span
              >
            </summary>
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div
              class="job__body"
              v-html="entry.html"
            />
          </details>

          <ul
            class="job__stack"
            aria-label="Stack"
          >
            <li
              v-for="item in entry.stack"
              :key="item"
              class="chip"
            >
              {{ item }}
            </li>
          </ul>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
  .work__caption {
    max-width: 78ch;
    margin: var(--space-4) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    line-height: 1.7;
  }

  .work__lenses {
    position: sticky;
    z-index: 2;
    top: var(--header-height);
    margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
    border-bottom: 1px solid var(--border-strong);
    background: color-mix(in srgb, var(--bg) 92%, transparent);
    backdrop-filter: blur(10px);
  }

  .work__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .job {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
    gap: var(--space-6) clamp(1.5rem, 4vw, 4rem);
    padding-block: clamp(1.75rem, 1rem + 2.4vw, 3rem);
    border-bottom: 1px solid var(--border);
    scroll-margin-top: calc(var(--header-height) + 72px);
    transition: opacity var(--dur) var(--ease);
  }

  .job--quiet {
    opacity: 0.4;
  }

  .job__when {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
  }

  .job__range {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }

  .job__length {
    margin: 4px 0 0;
    color: var(--fg-dim);
    font-size: var(--text-2xs);
  }

  .job h3 {
    font-size: var(--display-md);
    font-weight: 800;
    line-height: 0.95;
  }

  .job h3 a {
    color: inherit;
    text-decoration: none;
  }

  .job h3 a span {
    display: inline-block;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: 0.4em;
    font-stretch: var(--mono-narrow);
    font-weight: 400;
    vertical-align: 0.6em;
    transition:
      translate var(--dur) var(--ease-out),
      color var(--dur) var(--ease);
  }

  .job h3 a:hover span {
    color: var(--accent);
    translate: 3px -3px;
  }

  .job__roles {
    display: grid;
    gap: 2px;
    margin: var(--space-4) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-base);
    font-weight: 500;
  }

  .job__roles .muted {
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-weight: 400;
  }

  .job__where {
    margin: 4px 0 0;
    color: var(--fg-dim);
    font-size: var(--text-sm);
  }

  .job__summary {
    max-width: 62ch;
    margin: var(--space-4) 0 0;
    font-size: var(--text-lg);
    line-height: 1.5;
  }

  .job__highlights {
    margin: var(--space-6) 0 0;
    padding: 0;
    border-top: 1px solid var(--border);
    list-style: none;
  }

  .job__highlights > li {
    border-bottom: 1px solid var(--border);
  }

  summary {
    display: grid;
    grid-template-columns: 4.6rem minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: baseline;
    padding-block: 0.65rem;
    list-style: none;
    cursor: pointer;
    transition: background-color var(--dur-fast) var(--ease);
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary:hover {
    background: color-mix(in srgb, var(--bg-hover) 60%, transparent);
  }

  .job__lens {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    font-stretch: var(--mono-label);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .job__lens[data-lens='ai'] {
    color: var(--cold);
  }

  .job__gloss {
    font-size: var(--text-base);
    line-height: 1.45;
  }

  .job__more {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    transition: rotate var(--dur) var(--ease-out);
  }

  details[open] > summary .job__more {
    rotate: 45deg;
  }

  .job__body {
    max-width: 68ch;
    padding: 0 0 var(--space-4) calc(4.6rem + var(--space-3));
    color: var(--fg-dim);
    font-size: var(--text-sm);
    line-height: 1.7;
  }

  .job__body :deep(p) {
    margin: 0 0 var(--space-3);
  }

  .job__detail {
    margin-top: var(--space-4);
    border-block: 1px solid var(--border);
  }

  .job__detail summary {
    grid-template-columns: minmax(0, 1fr) auto;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .job__detail .job__body {
    padding-left: 0;
  }

  .job__stack {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: var(--space-6) 0 0;
    padding: 0;
    list-style: none;
  }

  @media (max-width: 820px) {
    .job {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    .job__when {
      display: flex;
      flex-wrap: wrap;
      gap: 4px var(--space-4);
    }

    .job__length {
      margin: 0;
    }

    summary {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .job__lens {
      grid-column: 1 / -1;
    }

    .job__body {
      padding-left: 0;
    }

    .work__lenses .label {
      display: none;
    }
  }
</style>
