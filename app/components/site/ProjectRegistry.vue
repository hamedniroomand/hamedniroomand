<script setup lang="ts">
  import { projectPath } from '#shared/cv/panel-target';
  import { projectStory } from '#shared/public-site';
  import type { Project } from '#shared/schemas/project';

  /**
   * The open source tools as a registry: one row for each tool, with what it is and the
   * mistake it removes. The picture of the row under the pointer stays beside the list.
   */
  const props = withDefaults(defineProps<{ projects: Project[]; heading?: 'h3' | 'h4' }>(), {
    heading: 'h3',
  });

  const rows = computed(() =>
    props.projects.map(project => ({ project, story: projectStory(project) })),
  );
  const current = ref(props.projects[0]?.slug ?? '');
  const shown = computed(
    () => rows.value.find(row => row.project.slug === current.value) ?? rows.value[0],
  );
</script>

<template>
  <div class="registry">
    <ol class="registry__list">
      <li
        v-for="({ project, story }, index) in rows"
        :key="project.slug"
        class="registry__row"
        :class="{ 'registry__row--current': current === project.slug }"
        :data-src="`content/projects/${project.slug}.md`"
        :data-cmd="`bat ~/projects/${project.slug}/README.md`"
        @pointerenter="current = project.slug"
        @focusin="current = project.slug"
      >
        <span
          class="registry__index"
          aria-hidden="true"
          >{{ String(index + 1).padStart(2, '0') }}</span
        >
        <component
          :is="heading"
          class="registry__name"
        >
          <NuxtLink :to="projectPath(project.slug)">{{ project.name }}</NuxtLink>
        </component>
        <span class="registry__kind">{{ story.kind }}</span>
        <p class="registry__line">{{ story.prevents ?? story.headline }}</p>
        <span
          class="registry__arrow"
          aria-hidden="true"
          >→</span
        >
      </li>
    </ol>

    <aside
      v-if="shown"
      class="registry__preview"
      aria-hidden="true"
    >
      <Transition
        name="registry-swap"
        mode="out-in"
      >
        <div :key="shown.project.slug">
          <div
            class="registry__visual"
            :style="projectViewStyle(shown.project.slug)"
          >
            <ProjectVisual :slug="shown.project.slug" />
          </div>
          <p class="registry__headline">{{ shown.story.headline }}</p>
          <p class="registry__stack">{{ shown.project.stack.slice(0, 5).join(' · ') }}</p>
        </div>
      </Transition>
    </aside>
  </div>
</template>

<style scoped>
  .registry {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: clamp(1.5rem, 4vw, 4rem);
    align-items: start;
  }

  .registry__list {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--border-strong);
    list-style: none;
  }

  .registry__row {
    position: relative;
    display: grid;
    grid-template-columns: 2rem minmax(0, 1fr) auto 1.25rem;
    grid-template-areas:
      'index name kind arrow'
      '. line line line';
    gap: 2px var(--space-3);
    align-items: baseline;
    padding-block: var(--space-4);
    border-bottom: 1px solid var(--border);
    transition: background-color var(--dur) var(--ease);
  }

  /* The span of the current row: a bar that grows on its left edge. */
  .registry__row::before {
    content: '';
    position: absolute;
    inset: -1px auto -1px 0;
    width: 3px;
    background: var(--accent);
    transform: scaleY(0);
    transform-origin: top;
    transition: transform var(--dur) var(--ease-out);
  }

  .registry__row--current {
    background: color-mix(in srgb, var(--bg-elev) 80%, transparent);
  }

  .registry__row--current::before {
    transform: scaleY(1);
  }

  .registry__index {
    grid-area: index;
    padding-left: var(--space-3);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
  }

  .registry__name {
    grid-area: name;
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .registry__name a {
    color: inherit;
    text-decoration: none;
  }

  /* The whole row is the target of its link. */
  .registry__name a::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  .registry__kind {
    grid-area: kind;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .registry__line {
    grid-area: line;
    max-width: 58ch;
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-base);
    line-height: 1.45;
  }

  .registry__arrow {
    grid-area: arrow;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    transition:
      translate var(--dur) var(--ease-out),
      color var(--dur) var(--ease);
  }

  .registry__row--current .registry__arrow {
    color: var(--accent);
    translate: 4px 0;
  }

  .registry__preview {
    position: sticky;
    top: calc(var(--header-height) + var(--space-6));
  }

  .registry__visual {
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
  }

  .registry__headline {
    margin: var(--space-4) 0 0;
    font-family: var(--font-display);
    font-size: var(--display-sm);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    letter-spacing: var(--tracking-title);
    line-height: 1.05;
  }

  .registry__stack {
    margin: var(--space-2) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .registry-swap-enter-active,
  .registry-swap-leave-active {
    transition:
      opacity var(--dur-fast) var(--ease),
      transform var(--dur-fast) var(--ease);
  }

  .registry-swap-enter-from {
    opacity: 0;
    transform: translateY(6px);
  }

  .registry-swap-leave-to {
    opacity: 0;
  }

  /* A narrow screen has no place for a picture beside the list. */
  @media (max-width: 900px) {
    .registry {
      grid-template-columns: minmax(0, 1fr);
    }

    .registry__preview {
      display: none;
    }
  }

  @media (max-width: 520px) {
    .registry__row {
      grid-template-columns: 2rem minmax(0, 1fr) 1.25rem;
      grid-template-areas:
        'index name arrow'
        '. kind kind'
        '. line line';
    }
  }
</style>
