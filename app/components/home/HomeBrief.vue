<script setup lang="ts">
  import { PDF_FILE, PDF_PATH } from '#shared/pdf';
  import { COPY } from '~/data/copy';
  import { RESUME_FORMATS } from '~/data/formats';
  import { BRIEF_ROWS } from '~/data/home';

  const { profile } = useCv();
  const vitals = useVitals();
  const { set } = useDepth();

  /** The largest paint is the number a visitor feels. The first paint stands in until it arrives. */
  const painted = computed(() => vitals.value.lcp ?? vitals.value.fcp);
  const otherFormats = RESUME_FORMATS.filter(format => format.id !== 'pdf');
</script>

<template>
  <section
    id="brief"
    class="brief wrap"
    aria-labelledby="brief-title"
    data-src="content/profile.json"
    data-cmd="whoami"
    data-heat
  >
    <p class="brief__meta">
      <span><span class="accent">§ 00</span> · the brief</span>
      <span>{{ COPY.brief.eyebrow }}</span>
    </p>

    <HeroName
      id="brief-title"
      :name="profile.name"
    />

    <div class="brief__lead">
      <div class="brief__pitch">
        <p class="brief__measured">
          {{ COPY.brief.measuredLead }}
          <span class="brief__ms"
            ><template v-if="painted !== null">{{ formatMs(painted) }}</template
            ><template v-else>… ms</template></span
          >. {{ COPY.brief.measuredTail }}
        </p>
        <div class="brief__actions">
          <a
            class="btn"
            :href="PDF_PATH"
            :download="PDF_FILE"
            >{{ COPY.brief.ctaPrimary }} <span aria-hidden="true">↓</span></a
          >
          <NuxtLink
            class="btn btn-ghost"
            to="/#contact"
            :aria-current="undefined"
            >{{ COPY.brief.ctaSecondary }}</NuxtLink
          >
        </div>
        <p class="brief__formats">
          <span class="muted">or read it as</span>
          <template
            v-for="format in otherFormats"
            :key="format.id"
          >
            <NuxtLink
              v-if="format.page"
              :to="format.to"
              >{{ format.label }}</NuxtLink
            >
            <a
              v-else
              :href="format.to"
              >{{ format.label }}</a
            >
          </template>
        </p>
      </div>
      <LoadTrace class="brief__trace" />
    </div>

    <dl class="brief__sheet">
      <div
        v-for="row in BRIEF_ROWS"
        :key="row.label"
        class="brief__row"
        :data-src="row.src"
        :data-cmd="row.cmd"
      >
        <dt>{{ row.label }}</dt>
        <dd>
          <span
            v-for="line in row.lines"
            :key="line"
            >{{ line }}</span
          >
        </dd>
      </div>
    </dl>

    <p class="brief__budget">
      <b>00:30</b>
      <span>{{ COPY.brief.budgetLine }}</span>
    </p>

    <p
      class="brief__notice"
      data-only="q"
    >
      {{ COPY.depth.briefNotice }}
      <button
        type="button"
        class="btn btn-ghost"
        @click="set('d')"
      >
        {{ COPY.depth.briefMore }} <span aria-hidden="true">→</span>
      </button>
    </p>
  </section>
</template>

<style scoped>
  .brief {
    --heat: 1;
    padding-top: clamp(1.25rem, 0.6rem + 2vw, 2.25rem);
  }

  .brief__meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px var(--space-6);
    margin: 0 0 clamp(1rem, 0.6rem + 1.4vw, 1.75rem);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    letter-spacing: 0.02em;
  }

  .brief__lead {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: var(--space-8) clamp(2rem, 5vw, 5rem);
    align-items: start;
    margin-top: clamp(1.5rem, 1rem + 2vw, 2.5rem);
  }

  .brief__measured {
    max-width: 26ch;
    margin: 0;
    font-size: clamp(1.375rem, 1rem + 1.5vw, 2.125rem);
    font-weight: 500;
    letter-spacing: -0.02em;
    line-height: 1.18;
    text-wrap: balance;
  }

  .brief__ms {
    display: inline-block;
    min-width: 4.2ch;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 0.86em;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    letter-spacing: -0.04em;
    white-space: nowrap;
  }

  .brief__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: var(--space-6);
  }

  .brief__formats {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin: var(--space-4) 0 0;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .brief__formats a {
    color: var(--fg);
    text-decoration-color: var(--border-strong);
  }

  .brief__formats a:hover {
    color: var(--cold);
    text-decoration-color: currentcolor;
  }

  .brief__trace {
    padding: var(--space-4);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: color-mix(in srgb, var(--bg-elev) 70%, transparent);
  }

  /* The datasheet: two columns of rows. A reader finds a fact by its label. */
  .brief__sheet {
    columns: 2;
    column-gap: clamp(2rem, 5vw, 5rem);
    margin: clamp(1.75rem, 1rem + 2.5vw, 3rem) 0 0;
    border-top: 1px solid var(--border-strong);
  }

  .brief__row {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: 0.7rem;
    border-bottom: 1px solid var(--border);
    break-inside: avoid;
  }

  .brief__row dt {
    padding-top: 0.2em;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-stretch: var(--mono-label);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .brief__row dd {
    display: grid;
    gap: 2px;
    margin: 0;
    font-size: var(--text-base);
    line-height: 1.45;
  }

  /* The line where a 30-second reader may stop. */
  .brief__budget {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin: clamp(1.75rem, 1rem + 2vw, 2.75rem) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .brief__budget b {
    padding: 2px 8px 3px;
    border-radius: var(--radius);
    background: var(--hot);
    color: var(--on-accent);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  .brief__budget::after {
    content: '';
    flex: 1;
    min-width: 24px;
    height: 7px;
    border-bottom: 1px solid var(--hot);
    background: repeating-linear-gradient(90deg, var(--hot) 0 1px, transparent 1px 12px) bottom /
      100% 5px no-repeat;
    opacity: 0.7;
  }

  .brief__notice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
    margin: var(--space-8) 0 0;
    color: var(--fg-dim);
  }

  @media (max-width: 900px) {
    .brief__lead {
      grid-template-columns: minmax(0, 1fr);
    }

    .brief__sheet {
      columns: 1;
    }
  }

  @media (max-width: 520px) {
    .brief__row {
      grid-template-columns: 5.6rem minmax(0, 1fr);
      gap: var(--space-3);
    }

    .brief__actions .btn {
      flex: 1 1 100%;
    }

    .brief__budget {
      align-items: flex-start;
    }

    .brief__budget::after {
      content: none;
    }
  }

  /* A finger needs a larger target than a mouse pointer does. */
  @media (pointer: coarse) {
    .brief__formats {
      align-items: center;
      gap: 0 14px;
    }

    .brief__formats a {
      padding-block: 10px;
    }
  }
</style>
