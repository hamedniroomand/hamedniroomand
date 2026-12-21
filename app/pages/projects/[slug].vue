<script setup lang="ts">
  import { PROJECTS_INDEX, projectPath } from '#shared/cv/panel-target';
  import { projectSourceLabel } from '#shared/cv/project-actions';
  import { projectStory } from '#shared/public-site';
  import { COPY } from '~/data/copy';

  const route = useRoute();
  const { projects, experience } = useCv();
  const position = projects.findIndex(entry => entry.slug === String(route.params.slug));
  const project = projects[position];
  if (!project) {
    throw createError({ status: 404, statusText: 'Project not found', fatal: true });
  }

  const story = projectStory(project);
  const path = `~/projects/${project.slug}`;
  const command = `bat ${path}/README.md`;
  /** A freelance client has no entry in the work history, so the project carries its name. */
  const client = project.client
    ? (experience.find(entry => entry.slug === project.client)?.company ?? project.name)
    : undefined;
  const previous = projects[position - 1];
  const next = projects[position + 1];
  const number = String(position + 1).padStart(2, '0');
  const total = String(projects.length).padStart(2, '0');

  usePublicSeo(
    `${project.name} · Hamed Niroomand`,
    project.tagline,
    projectPath(project.slug),
    project.slug,
    `${project.name}: ${project.tagline}`,
  );
</script>

<template>
  <article
    :id="`project-${project.slug}`"
    class="page wrap project"
    :data-src="`content/projects/${project.slug}.md`"
    :data-cmd="command"
  >
    <header
      class="page-head project__head"
      data-heat
    >
      <p class="page-head__path">
        <NuxtLink to="/">~</NuxtLink><span aria-hidden="true">/</span
        ><NuxtLink :to="PROJECTS_INDEX">projects</NuxtLink><span aria-hidden="true">/</span
        ><span aria-current="page">{{ project.slug }}</span>
        <span class="project__number">{{ number }} / {{ total }}</span>
      </p>
      <p class="eyebrow">{{ story.category }}</p>
      <h1>{{ project.name }}</h1>
      <p class="project__headline">{{ story.headline }}</p>
      <ProjectActions :project="project" />
    </header>

    <ProjectVisual
      v-if="!project.screenshots?.length"
      class="project__visual"
      :slug="project.slug"
      :style="projectViewStyle(project.slug)"
    />
    <ProjectScreenshots
      v-if="project.screenshots"
      :project="project"
    />
    <JsonWorkbench v-if="project.slug === 'kitdev'" />

    <div class="project__body">
      <aside class="project__spec">
        <dl>
          <div>
            <dt>{{ COPY.projects.spec.kind }}</dt>
            <dd>{{ story.kind }}</dd>
          </div>
          <div>
            <dt>{{ COPY.projects.spec.source }}</dt>
            <dd>{{ projectSourceLabel(project) }}</dd>
          </div>
          <div v-if="client">
            <dt>{{ COPY.projects.spec.client }}</dt>
            <dd>{{ client }}</dd>
          </div>
          <div>
            <dt>{{ COPY.projects.spec.stack }}</dt>
            <dd>
              <ul class="project__stack">
                <li
                  v-for="item in project.stack"
                  :key="item"
                  class="chip"
                >
                  {{ item }}
                </li>
              </ul>
            </dd>
          </div>
          <div>
            <dt>{{ COPY.projects.spec.file }}</dt>
            <dd>
              <PathLabel
                :path="path"
                :command="command"
              />
            </dd>
          </div>
        </dl>
      </aside>

      <div class="project__story">
        <p
          v-if="story.prevents"
          class="project__prevents"
        >
          <span class="label">{{ COPY.projects.prevents }}</span>
          {{ story.prevents }}
        </p>
        <p class="project__intro">{{ story.introduction }}</p>
        <section
          v-for="(section, index) in story.sections"
          :key="section.title"
          class="project__section"
          data-rise
        >
          <span
            class="project__section-number"
            aria-hidden="true"
            >{{ String(index + 1).padStart(2, '0') }}</span
          >
          <h2>{{ section.title }}</h2>
          <p>{{ section.body }}</p>
        </section>
      </div>
    </div>

    <ProjectScreenshots
      v-if="project.screenshots"
      :project="project"
      secondary
    />
    <ProjectToolCatalog
      v-if="project.tools && project.site"
      :catalog="project.tools"
      :site-url="project.site"
    />

    <nav
      class="project__pager"
      aria-label="More projects"
    >
      <NuxtLink
        v-if="previous"
        :to="projectPath(previous.slug)"
        class="project__step"
        rel="prev"
      >
        <span class="label"><span aria-hidden="true">← </span>{{ COPY.projects.previous }}</span>
        <strong>{{ previous.name }}</strong>
      </NuxtLink>
      <NuxtLink
        :to="PROJECTS_INDEX"
        class="project__step project__step--index"
      >
        <span class="label">{{ total }} projects</span>
        <strong>{{ COPY.projects.index }}</strong>
      </NuxtLink>
      <NuxtLink
        v-if="next"
        :to="projectPath(next.slug)"
        class="project__step project__step--next"
        rel="next"
      >
        <span class="label">{{ COPY.projects.next }}<span aria-hidden="true"> →</span></span>
        <strong>{{ next.name }}</strong>
      </NuxtLink>
    </nav>
  </article>
</template>

<style scoped>
  .project {
    padding-bottom: clamp(3rem, 2rem + 4vw, 6rem);
  }

  .project__head h1 {
    font-size: var(--display-xl);
    overflow-wrap: anywhere;
  }

  .project__number {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
  }

  .project__headline {
    max-width: 30ch;
    margin: 0;
    font-size: var(--text-2xl);
    line-height: 1.25;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }

  .project__visual {
    height: clamp(260px, 30vw, 380px);
    padding: 24px 30px;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
  }

  .project__body {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
    gap: clamp(2rem, 5vw, 5rem);
    align-items: start;
    margin-top: clamp(3rem, 2rem + 4vw, 6rem);
  }

  /* The fact sheet stays in view while the story scrolls past it. */
  .project__spec {
    position: sticky;
    top: calc(var(--header-height) + var(--space-6));
  }

  .project__spec dl {
    margin: 0;
    border-top: 1px solid var(--border-strong);
  }

  .project__spec dl > div {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: var(--space-3);
    align-items: baseline;
    padding-block: var(--space-3);
    border-bottom: 1px solid var(--border);
  }

  .project__spec dt {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .project__spec dd {
    margin: 0;
    font-size: var(--text-base);
  }

  .project__stack {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .project__prevents {
    display: grid;
    gap: var(--space-2);
    margin: 0 0 var(--space-8);
    padding: var(--space-4) var(--space-6);
    border: 1px solid var(--border);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius-md);
    background: var(--bg-elev);
    font-size: var(--text-lg);
    line-height: 1.45;
  }

  .project__intro {
    max-width: 62ch;
    margin: 0;
    font-size: var(--text-xl);
    line-height: 1.5;
  }

  .project__section {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr);
    gap: var(--space-2) var(--space-4);
    margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
    padding-top: var(--space-6);
    border-top: 1px solid var(--border);
  }

  .project__section-number {
    grid-row: span 2;
    padding-top: 0.5em;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .project__section h2 {
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .project__section p {
    max-width: 62ch;
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-md);
    line-height: 1.7;
  }

  .project__pager {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: clamp(3rem, 2rem + 4vw, 6rem);
    border-block: 1px solid var(--border-strong);
  }

  .project__step {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-6) var(--space-4);
    color: inherit;
    text-decoration: none;
    transition: background-color var(--dur) var(--ease);
  }

  .project__step:hover {
    background: var(--bg-elev);
  }

  .project__step strong {
    font-family: var(--font-display);
    font-size: var(--display-sm);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    letter-spacing: var(--tracking-title);
    line-height: 1.05;
  }

  .project__step--index {
    grid-column: 2;
    border-inline: 1px solid var(--border);
    text-align: center;
  }

  .project__step--next {
    grid-column: 3;
    text-align: right;
  }

  @media (max-width: 900px) {
    .project__body {
      grid-template-columns: minmax(0, 1fr);
    }

    .project__spec {
      position: static;
    }
  }

  @media (max-width: 620px) {
    .project__pager {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .project__step--index {
      grid-column: 1 / -1;
      grid-row: 2;
      border-inline: 0;
      border-top: 1px solid var(--border);
    }

    .project__step--next {
      grid-column: 2;
    }
  }
</style>
