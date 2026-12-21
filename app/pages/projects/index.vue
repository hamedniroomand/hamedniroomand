<script setup lang="ts">
  import { PROJECTS_INDEX } from '#shared/cv/panel-target';
  import { projectKinds } from '#shared/cv/project-kinds';
  import { projectStory } from '#shared/public-site';
  import { COPY, fill } from '~/data/copy';

  const ALL = 'all';

  const { projects } = useCv();
  const rows = projects.map(project => ({ project, story: projectStory(project) }));
  const kinds = projectKinds(rows.map(row => row.story.kind));
  const filters = [{ id: ALL, label: 'All', count: rows.length }, ...kinds];

  const filter = ref(ALL);
  const shown = computed(() =>
    filter.value === ALL
      ? rows
      : rows.filter(row => projectKinds([row.story.kind])[0]?.id === filter.value),
  );

  function setFilter(next: string): void {
    if (next === filter.value) return;
    moveView(async () => {
      filter.value = next;
      await nextTick();
    });
  }

  usePublicSeo(COPY.projects.title, COPY.projects.description, PROJECTS_INDEX);
</script>

<template>
  <div class="page wrap projects">
    <header
      class="page-head"
      data-heat
    >
      <p class="page-head__path">
        <NuxtLink to="/">~</NuxtLink><span aria-hidden="true">/</span
        ><span aria-current="page">projects</span>
      </p>
      <h1 id="projects-title">{{ fill(COPY.projects.h1, { n: rows.length }) }}</h1>
      <p class="page-head__intro">{{ COPY.projects.intro }}</p>
    </header>

    <div
      class="filter-bar projects__filters"
      role="group"
      aria-label="Kind of project"
    >
      <span class="label">Show</span>
      <button
        v-for="item in filters"
        :key="item.id"
        type="button"
        class="filter-chip"
        :aria-pressed="filter === item.id"
        @click="setFilter(item.id)"
      >
        {{ item.label }} <small>{{ item.count }}</small>
      </button>
    </div>

    <ul
      class="projects__grid"
      aria-labelledby="projects-title"
    >
      <li
        v-for="{ project } in shown"
        :key="project.slug"
        :style="{ viewTransitionName: `card-${project.slug}` }"
      >
        <CaseCard
          :project="project"
          heading="h2"
        />
      </li>
    </ul>
    <p
      class="projects__count"
      aria-live="polite"
    >
      {{ shown.length }} of {{ rows.length }} shown
    </p>
  </div>
</template>

<style scoped>
  .projects__filters {
    border-block: 1px solid var(--border-strong);
  }

  .projects__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(2rem, 1rem + 3vw, 3.5rem) clamp(1rem, 2.4vw, 2rem);
    margin: clamp(2rem, 1rem + 3vw, 3.5rem) 0 0;
    padding: 0;
    list-style: none;
  }

  .projects__count {
    margin: clamp(2rem, 1rem + 3vw, 3.5rem) 0 0;
    padding-bottom: clamp(3rem, 2rem + 4vw, 6rem);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  @media (max-width: 1000px) {
    .projects__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 620px) {
    .projects__grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
