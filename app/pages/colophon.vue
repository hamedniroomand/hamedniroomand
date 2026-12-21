<script setup lang="ts">
  import { listAgentTools } from '#shared/agents/tools';
  import { COLOPHON_PATH } from '#shared/cv/panel-target';
  import { COPY } from '~/data/copy';
  import { RESUME_FORMATS } from '~/data/formats';

  const { experience, projects, skills, dotfiles, generatedAt } = useCv();
  const { site } = useAppConfig();

  const highlights = experience.reduce((sum, entry) => sum + entry.highlights.length, 0);
  const skillCount = skills.categories.reduce((sum, category) => sum + category.items.length, 0);
  const facts = [
    { label: COPY.colophon.facts.built, value: generatedAt.slice(0, 10), src: 'content/' },
    {
      label: COPY.colophon.facts.content,
      value: `${experience.length} jobs · ${highlights} highlights · ${projects.length} projects · ${skillCount} skills · ${dotfiles.length} dotfiles`,
      src: 'content/',
    },
    {
      label: COPY.colophon.facts.tools,
      value: `${listAgentTools().length}, read-only`,
      src: 'shared/agents/tools.ts',
    },
    {
      label: COPY.colophon.facts.formats,
      value: RESUME_FORMATS.map(format => format.label).join(' · '),
      src: 'app/data/formats.ts',
    },
    {
      label: COPY.colophon.facts.type,
      value: COPY.colophon.type,
      src: 'app/assets/css/tokens.css',
    },
    {
      label: COPY.colophon.facts.motion,
      value: COPY.colophon.motion,
      src: 'app/assets/css/site.css',
    },
  ];

  usePublicSeo(COPY.colophon.title, COPY.colophon.description, COLOPHON_PATH);
</script>

<template>
  <div class="page wrap colophon">
    <header
      class="page-head"
      data-heat
    >
      <p class="page-head__path">
        <NuxtLink to="/">~</NuxtLink><span aria-hidden="true">/</span
        ><span aria-current="page">colophon</span>
      </p>
      <h1>{{ COPY.colophon.h1 }}</h1>
      <p class="page-head__intro">{{ COPY.colophon.intro }}</p>
    </header>

    <div class="colophon__body">
      <ol class="colophon__list">
        <li
          v-for="(section, index) in COPY.colophon.sections"
          :key="section.title"
          data-rise
        >
          <span
            class="colophon__number"
            aria-hidden="true"
            >{{ String(index + 1).padStart(2, '0') }}</span
          >
          <h2>{{ section.title }}</h2>
          <p>{{ section.body }}</p>
        </li>
      </ol>

      <aside
        class="colophon__facts"
        aria-labelledby="colophon-facts"
      >
        <h2
          id="colophon-facts"
          class="label"
        >
          {{ COPY.colophon.factsTitle }}
        </h2>
        <dl>
          <div
            v-for="fact in facts"
            :key="fact.label"
            :data-src="fact.src"
          >
            <dt>{{ fact.label }}</dt>
            <dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <p class="colophon__links">
          <a
            class="btn btn-ghost"
            :href="site.repo"
            target="_blank"
            rel="noopener"
            >Read the source <span aria-hidden="true">↗</span></a
          >
          <NuxtLink
            class="btn btn-ghost"
            to="/dotfiles"
            >Open the workbench <span aria-hidden="true">→</span></NuxtLink
          >
        </p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
  .colophon {
    padding-bottom: clamp(3rem, 2rem + 4vw, 6rem);
  }

  .colophon__body {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: clamp(2rem, 5vw, 5rem);
    align-items: start;
  }

  .colophon__list {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--border-strong);
    list-style: none;
  }

  .colophon__list li {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr);
    gap: var(--space-2) var(--space-4);
    padding-block: var(--space-6);
    border-bottom: 1px solid var(--border);
  }

  .colophon__number {
    grid-row: span 2;
    padding-top: 0.5em;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .colophon__list h2 {
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .colophon__list p {
    max-width: 58ch;
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-md);
    line-height: 1.65;
  }

  .colophon__facts {
    position: sticky;
    top: calc(var(--header-height) + var(--space-6));
    padding: var(--space-6);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
  }

  .colophon__facts dl {
    margin: var(--space-4) 0 0;
    border-top: 1px solid var(--border);
  }

  .colophon__facts dl > div {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr);
    gap: var(--space-3);
    padding-block: var(--space-3);
    border-bottom: 1px solid var(--border);
  }

  .colophon__facts dt {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    letter-spacing: var(--tracking-label);
    line-height: 1.9;
    text-transform: uppercase;
  }

  .colophon__facts dd {
    margin: 0;
    font-size: var(--text-base);
    line-height: 1.5;
  }

  .colophon__links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin: var(--space-6) 0 0;
  }

  @media (max-width: 900px) {
    .colophon__body {
      grid-template-columns: minmax(0, 1fr);
    }

    .colophon__facts {
      position: static;
    }
  }
</style>
