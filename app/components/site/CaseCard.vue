<script setup lang="ts">
  import { projectPath } from '#shared/cv/panel-target';
  import { projectStory } from '#shared/public-site';
  import type { Project } from '#shared/schemas/project';

  /** A client build: its picture, what it is, and one line that says why it matters. */
  const props = withDefaults(defineProps<{ project: Project; heading?: 'h2' | 'h3' | 'h4' }>(), {
    heading: 'h3',
  });

  const path = computed(() => projectPath(props.project.slug));
  const story = computed(() => projectStory(props.project));
</script>

<template>
  <article
    :id="`project-${project.slug}`"
    class="case"
    :data-src="`content/projects/${project.slug}.md`"
    :data-cmd="`bat ~/projects/${project.slug}/README.md`"
  >
    <NuxtLink
      :to="path"
      class="case__visual"
      :style="projectViewStyle(project.slug)"
      :aria-label="`Explore ${project.name}`"
      tabindex="-1"
      ><ProjectVisual :slug="project.slug"
    /></NuxtLink>
    <p class="case__kind">
      <span>{{ story.kind }}</span>
      <span>{{ project.client ?? project.repo }}</span>
    </p>
    <component
      :is="heading"
      class="case__title"
    >
      <NuxtLink :to="path">{{ project.name }} <span aria-hidden="true">→</span></NuxtLink>
    </component>
    <p class="case__line">{{ story.headline }}</p>
  </article>
</template>

<style scoped>
  .case {
    display: grid;
    align-content: start;
  }

  .case__visual {
    display: block;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    color: inherit;
    text-decoration: none;
    transition:
      border-color var(--dur) var(--ease),
      translate var(--dur-enter) var(--ease-out);
  }

  .case:hover .case__visual {
    border-color: var(--border-interactive);
    translate: 0 -4px;
  }

  .case__kind {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    margin: var(--space-4) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .case__title {
    margin-top: var(--space-2);
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .case__title a {
    color: inherit;
    text-decoration: none;
  }

  .case__title a span {
    display: inline-block;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: 0.6em;
    transition:
      translate var(--dur) var(--ease-out),
      color var(--dur) var(--ease);
  }

  .case:hover .case__title a span {
    color: var(--accent);
    translate: 4px 0;
  }

  .case__line {
    margin: var(--space-2) 0 0;
    color: var(--fg-dim);
    font-size: var(--text-base);
    line-height: 1.45;
  }
</style>
