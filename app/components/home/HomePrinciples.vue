<script setup lang="ts">
  import { COPY } from '~/data/copy';

  defineProps<{ num: string; heat: number }>();
</script>

<template>
  <section
    id="principles"
    class="sec wrap"
    aria-labelledby="principles-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
    data-src="content/about.md"
    data-cmd="bat ~/about.md"
  >
    <SectionHead
      :num="num"
      kicker="principles"
      title-id="principles-title"
      :title="COPY.principles.title"
    />
    <ol class="clauses">
      <li
        v-for="(item, index) in COPY.principles.items"
        :key="item.title"
        class="clause"
      >
        <span
          class="clause__num"
          aria-hidden="true"
          >{{ num }}.{{ index + 1 }}</span
        >
        <h3>{{ item.title }}</h3>
        <p>{{ item.body }}</p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
  .clauses {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--border-strong);
    list-style: none;
  }

  .clause {
    display: grid;
    grid-template-columns: 4rem minmax(0, 1fr);
    gap: var(--space-2) var(--space-4);
    padding: clamp(1.5rem, 1rem + 2vw, 2.5rem) clamp(1rem, 3vw, 3rem)
      clamp(1.5rem, 1rem + 2vw, 2.5rem) 0;
    border-bottom: 1px solid var(--border);
  }

  .clause:nth-child(even) {
    padding-left: clamp(1rem, 3vw, 3rem);
    padding-right: 0;
    border-left: 1px solid var(--border);
  }

  .clause__num {
    grid-row: span 2;
    padding-top: 0.5em;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }

  .clause h3 {
    font-size: var(--display-md);
    font-weight: 800;
    line-height: 0.95;
  }

  .clause p {
    max-width: 46ch;
    margin: var(--space-2) 0 0;
    color: var(--fg-dim);
    font-size: var(--text-md);
    line-height: 1.6;
  }

  @media (max-width: 820px) {
    .clauses {
      grid-template-columns: minmax(0, 1fr);
    }

    .clause,
    .clause:nth-child(even) {
      grid-template-columns: 3rem minmax(0, 1fr);
      padding-inline: 0;
      border-left: 0;
    }
  }
</style>
