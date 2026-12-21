<script setup lang="ts">
  import { PROJECTS_INDEX } from '#shared/cv/panel-target';
  import { projectGroups } from '#shared/public-site';
  import { COPY, fill } from '~/data/copy';

  defineProps<{ num: string; heat: number }>();

  const { projects } = useCv();
  const { client, openSource } = projectGroups(projects);
</script>

<template>
  <section
    id="tools"
    class="sec wrap"
    aria-labelledby="tools-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
  >
    <SectionHead
      :num="num"
      kicker="tools"
      title-id="tools-title"
      :title="COPY.tools.title"
      :intro="COPY.tools.intro"
    />

    <h3 class="tools__group label">{{ COPY.tools.ossTitle }} · {{ openSource.length }}</h3>
    <ProjectRegistry
      :projects="openSource"
      heading="h4"
    />

    <h3 class="tools__group tools__group--next label">
      {{ COPY.tools.clientTitle }} · {{ client.length }}
    </h3>
    <div class="tools__cases">
      <CaseCard
        v-for="project in client"
        :key="project.slug"
        :project="project"
        heading="h4"
      />
    </div>

    <p class="tools__all">
      <NuxtLink
        class="btn btn-ghost"
        :to="PROJECTS_INDEX"
        >{{ fill(COPY.tools.all, { n: projects.length }) }}
        <span aria-hidden="true">→</span></NuxtLink
      >
    </p>
  </section>
</template>

<style scoped>
  .tools__group {
    margin-bottom: var(--space-4);
    font-weight: 400;
  }

  .tools__group--next {
    margin-top: clamp(2.5rem, 1.5rem + 3vw, 4.5rem);
  }

  .tools__cases {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(1rem, 2.4vw, 2rem);
  }

  .tools__all {
    margin: clamp(2rem, 1rem + 3vw, 3.5rem) 0 0;
  }

  @media (max-width: 900px) {
    .tools__cases {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
