<script setup lang="ts">
  import { concurrentCompany } from '#shared/cv/concurrent';
  import { formatRange } from '#shared/cv/format';
  import { githubUrl, mailtoUrl, stripScheme } from '#shared/cv/links';
  import { projectPath } from '#shared/cv/panel-target';
  import { publicExperience } from '#shared/cv/public-experience';
  import { leadSentences } from '#shared/cv/sentences';
  import { projectGroups } from '#shared/public-site';
  import { siteHost } from '#shared/site-host';
  import { COPY, fill } from '~/data/copy';
  import { RESUME_FORMATS } from '~/data/formats';

  /** The open source tools a short résumé names. The deepest tier names all of them. */
  const SHORT_PROJECT_LIST = 5;
  /** The skill groups of the one-page résumé. The other tiers show every group. */
  const SHORT_SKILL_LIST = 2;
  /** The sentences of the summary that the one-page résumé keeps. */
  const SHORT_SUMMARY_SENTENCES = 2;

  const cv = useCv();
  const { profile, experience, education, skills, projects } = cv;
  const host = siteHost(useRuntimeConfig().public.siteUrl);
  const { links, location } = profile;

  const summaries = new Map(publicExperience(experience).map(entry => [entry.slug, entry]));
  const jobs = experience.map(entry => ({
    entry,
    range: summaries.get(entry.slug)!.range,
    summary: summaries.get(entry.slug)!.summary,
    roles: [...entry.roles].sort((a, b) => b.start.localeCompare(a.start)),
    beside: concurrentCompany(entry, experience),
  }));
  const shortSummary = leadSentences(profile.summary, SHORT_SUMMARY_SENTENCES);
  const tools = projectGroups(projects).openSource;
  const otherFormats = RESUME_FORMATS.filter(format => format.id !== 'html');

  const contacts = [
    { label: links.email, href: mailtoUrl(links.email) },
    { label: stripScheme(links.linkedin), href: links.linkedin },
    { label: `github.com/${links.github}`, href: githubUrl(links.github) },
    { label: host, href: '/' },
  ];

  function print(): void {
    window.print();
  }

  useCvSeo(cv, COPY.cv.title, COPY.cv.description);
</script>

<template>
  <div class="page wrap cv">
    <header
      class="cv__bar"
      data-heat
    >
      <p class="page-head__path">
        <NuxtLink to="/">~</NuxtLink><span aria-hidden="true">/</span
        ><span aria-current="page">cv</span>
      </p>
      <p class="cv__intro">{{ COPY.cv.intro }}</p>
      <div class="cv__tools">
        <ul
          class="cv__formats"
          aria-label="Other formats"
        >
          <li
            v-for="format in otherFormats"
            :key="format.id"
          >
            <NuxtLink
              v-if="format.page"
              :to="format.to"
              class="chip"
              >{{ format.label }}</NuxtLink
            >
            <a
              v-else
              :href="format.to"
              :download="format.download"
              class="chip"
              >{{ format.label }}</a
            >
          </li>
        </ul>
        <button
          type="button"
          class="btn btn-ghost cv__print"
          @click="print"
        >
          {{ COPY.cv.print }}
        </button>
      </div>
      <p class="cv__hint">{{ COPY.cv.printHint }}</p>
    </header>

    <article
      class="sheet"
      data-src="content/"
      data-cmd="cv"
    >
      <span
        v-for="corner in ['tl', 'tr', 'bl', 'br']"
        :key="corner"
        class="sheet__crop"
        :class="`sheet__crop--${corner}`"
        aria-hidden="true"
      />

      <header class="sheet__head">
        <h1>{{ profile.name }}</h1>
        <p class="sheet__title">{{ profile.title }}</p>
        <ul class="sheet__contacts">
          <li
            v-for="contact in contacts"
            :key="contact.href"
          >
            <a :href="contact.href">{{ contact.label }}</a>
          </li>
          <li>
            {{ location.city }}, {{ location.country }} ({{ location.tz }}){{
              profile.remote ? ' · Remote' : ''
            }}
          </li>
        </ul>
      </header>

      <section
        class="sheet__section"
        aria-labelledby="cv-summary"
      >
        <h2 id="cv-summary">{{ COPY.cv.sections.summary }}</h2>
        <p
          class="sheet__summary"
          data-only="q"
        >
          {{ shortSummary }}
        </p>
        <p
          class="sheet__summary"
          data-tier="d"
        >
          {{ profile.summary }}
        </p>
      </section>

      <section
        class="sheet__section"
        aria-labelledby="cv-experience"
      >
        <h2 id="cv-experience">{{ COPY.cv.sections.experience }}</h2>
        <div class="sheet__jobs">
          <article
            v-for="{ entry, range, summary, roles, beside } in jobs"
            :key="entry.slug"
            class="job"
          >
            <header class="job__head">
              <h3>{{ entry.company }}</h3>
              <p class="job__where">
                {{ entry.location }} · {{ entry.type
                }}<template v-if="beside"
                  >, {{ fill(COPY.cv.concurrent, { company: beside }) }}</template
                >
              </p>
              <p class="job__range">{{ range }}</p>
            </header>
            <ul class="job__roles">
              <li
                v-for="role in roles"
                :key="role.title"
              >
                <strong>{{ role.title }}</strong>
                <span v-if="roles.length > 1">{{ formatRange(role.start, role.end) }}</span>
              </li>
            </ul>
            <p class="job__summary">{{ summary }}</p>
            <ul
              v-if="entry.highlights.length"
              class="job__points"
              data-tier="d"
            >
              <li
                v-for="highlight in entry.highlights"
                :key="highlight.slug"
              >
                <strong>{{ highlight.title }}.</strong>
                <span data-tier="v"> {{ highlight.body }}</span>
              </li>
            </ul>
            <p
              class="job__stack"
              data-tier="d"
            >
              <span>{{ COPY.cv.stack }}</span> {{ entry.stack.join(', ') }}
            </p>
          </article>
        </div>
      </section>

      <section
        class="sheet__section"
        aria-labelledby="cv-projects"
        data-tier="d"
      >
        <h2 id="cv-projects">{{ COPY.cv.sections.projects }}</h2>
        <ul class="sheet__projects">
          <li
            v-for="(project, index) in tools"
            :key="project.slug"
            :data-tier="index >= SHORT_PROJECT_LIST ? 'v' : undefined"
          >
            <NuxtLink :to="projectPath(project.slug)">{{ project.name }}</NuxtLink>
            <span>{{ project.tagline }}</span>
          </li>
        </ul>
      </section>

      <section
        class="sheet__section"
        aria-labelledby="cv-skills"
      >
        <h2 id="cv-skills">{{ COPY.cv.sections.skills }}</h2>
        <dl class="sheet__skills">
          <div
            v-for="(category, index) in skills.categories"
            :key="category.id"
            :data-tier="index >= SHORT_SKILL_LIST ? 'd' : undefined"
          >
            <dt>{{ category.label }}</dt>
            <dd>
              {{
                category.items
                  .map(item => (item.note ? `${item.name} (${item.note})` : item.name))
                  .join(', ')
              }}
            </dd>
          </div>
        </dl>
      </section>

      <section
        id="education"
        class="sheet__section"
        aria-labelledby="cv-education"
      >
        <h2 id="cv-education">{{ COPY.cv.sections.education }}</h2>
        <div class="job">
          <header class="job__head">
            <h3>{{ education.degree }} {{ education.field }}</h3>
            <p class="job__where">{{ education.institution }} · {{ education.location }}</p>
            <p class="job__range">{{ formatRange(education.start, education.end) }}</p>
          </header>
        </div>
      </section>

      <section
        class="sheet__section"
        aria-labelledby="cv-languages"
      >
        <h2 id="cv-languages">{{ COPY.cv.sections.languages }}</h2>
        <p class="sheet__languages">
          <template
            v-for="(language, index) in profile.languages"
            :key="language.name"
            ><template v-if="index > 0"> · </template>{{ language.name }} ({{
              language.level
            }})</template
          >
        </p>
      </section>

      <p class="sheet__foot">{{ fill(COPY.cv.colophon, { host }) }}</p>
    </article>
  </div>
</template>

<style scoped>
  .cv {
    padding-bottom: clamp(3rem, 2rem + 4vw, 6rem);
  }

  .cv__bar {
    --heat: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-3) var(--space-6);
    align-items: end;
    max-width: 920px;
    margin-inline: auto;
    padding-bottom: var(--space-6);
  }

  .cv__bar .page-head__path {
    grid-column: 1 / -1;
  }

  .cv__intro {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--display-sm);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    letter-spacing: var(--tracking-title);
    line-height: 1.1;
    text-wrap: balance;
  }

  .cv__tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-3);
  }

  .cv__formats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .cv__formats .chip {
    min-height: 32px;
    padding-inline: 10px;
    color: var(--fg);
    text-decoration: none;
    transition:
      border-color var(--dur-fast) var(--ease),
      color var(--dur-fast) var(--ease);
  }

  .cv__formats .chip:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .cv__print {
    min-height: 36px;
    padding-block: 0.3rem;
  }

  .cv__hint {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    line-height: 1.6;
  }

  /* The sheet: the document a reader prints. It keeps the proportions of a page on screen. */
  .sheet {
    --sheet-pad: clamp(1.25rem, 0.4rem + 5vw, 4.5rem);
    --gutter: 9.5rem;
    position: relative;
    max-width: 920px;
    margin-inline: auto;
    padding: var(--sheet-pad);
    border: 1px solid var(--border);
    background: var(--bg-elev);
    box-shadow: var(--shadow-lg);
  }

  /* Crop marks, as on a proof from a print shop. */
  .sheet__crop {
    position: absolute;
    width: 18px;
    height: 18px;
    color: var(--fg-dim);
    pointer-events: none;
  }

  .sheet__crop::before,
  .sheet__crop::after {
    content: '';
    position: absolute;
    background: currentcolor;
  }

  .sheet__crop::before {
    width: 100%;
    height: 1px;
  }

  .sheet__crop::after {
    width: 1px;
    height: 100%;
  }

  .sheet__crop--tl {
    top: -28px;
    left: -28px;
  }

  .sheet__crop--tl::before,
  .sheet__crop--tr::before {
    bottom: 0;
  }

  .sheet__crop--tl::after,
  .sheet__crop--bl::after {
    right: 0;
  }

  .sheet__crop--tr {
    top: -28px;
    right: -28px;
  }

  .sheet__crop--bl {
    bottom: -28px;
    left: -28px;
  }

  .sheet__crop--br {
    right: -28px;
    bottom: -28px;
  }

  .sheet__head {
    padding-bottom: var(--space-6);
    border-bottom: 2px solid var(--fg);
  }

  .sheet__head h1 {
    font-size: clamp(2.5rem, 1.4rem + 5vw, 4.75rem);
    font-weight: 800;
    line-height: 0.9;
  }

  .sheet__title {
    margin: var(--space-3) 0 0;
    font-size: var(--text-lg);
  }

  .sheet__contacts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px var(--space-4);
    margin: var(--space-4) 0 0;
    padding: 0;
    list-style: none;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .sheet__contacts a {
    color: var(--fg);
    text-decoration: underline;
    text-decoration-color: var(--border-strong);
    text-underline-offset: 3px;
  }

  .sheet__contacts a:hover {
    text-decoration-color: var(--accent);
  }

  /* A section: its name in the gutter, its content beside it. */
  .sheet__section {
    display: grid;
    grid-template-columns: var(--gutter) minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: var(--space-6);
    border-bottom: 1px solid var(--border);
  }

  .sheet__section > h2 {
    padding-top: 0.2em;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-stretch: 100%;
    font-weight: 500;
    letter-spacing: var(--tracking-label);
    line-height: 1.5;
    text-transform: uppercase;
  }

  .sheet__summary,
  .sheet__languages {
    max-width: 68ch;
    margin: 0;
    font-size: var(--text-md);
    line-height: 1.65;
  }

  .sheet__jobs {
    display: grid;
    gap: var(--space-8);
  }

  .job__head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px var(--space-4);
    align-items: baseline;
  }

  .job__head h3 {
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .job__range {
    grid-column: 2;
    grid-row: 1;
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .job__where {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-sm);
  }

  .job__roles {
    display: grid;
    gap: 2px;
    margin: var(--space-3) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-base);
  }

  .job__roles li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--space-4);
  }

  .job__roles span {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-variant-numeric: tabular-nums;
  }

  .job__summary {
    max-width: 68ch;
    margin: var(--space-3) 0 0;
    font-size: var(--text-base);
    line-height: 1.6;
  }

  /* Short points sit in two columns. With their full text they need the whole width. */
  .job__points {
    columns: 2;
    column-gap: var(--space-8);
    margin: var(--space-3) 0 0;
    padding: 0 0 0 1.1rem;
    font-size: var(--text-base);
    line-height: 1.5;
  }

  .job__points li {
    padding-block: 3px;
    break-inside: avoid;
  }

  :root[data-depth='v'] .job__points,
  :root:not([data-depth]):has(.depth input[value='v']:checked) .job__points {
    columns: 1;
    max-width: 72ch;
  }

  .job__points li::marker {
    color: var(--accent);
    content: '▪  ';
    font-size: 0.8em;
  }

  .job__points strong {
    font-weight: 600;
  }

  .job__points span {
    color: var(--fg-dim);
  }

  /* The space between a point and its text. A template would collapse it. */
  .job__points span::before {
    content: ' ';
  }

  .job__stack {
    margin: var(--space-3) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    line-height: 1.6;
  }

  .job__stack span {
    margin-right: var(--space-2);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .sheet__projects {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-base);
    line-height: 1.5;
  }

  .sheet__projects li {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: var(--space-3);
  }

  .sheet__projects a {
    color: var(--fg);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--border-strong);
    text-underline-offset: 3px;
  }

  .sheet__projects a:hover {
    text-decoration-color: var(--accent);
  }

  .sheet__projects span {
    color: var(--fg-dim);
  }

  .sheet__skills {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    font-size: var(--text-base);
    line-height: 1.55;
  }

  .sheet__skills > div {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: var(--space-3);
  }

  .sheet__skills dt {
    font-weight: 600;
  }

  .sheet__skills dd {
    margin: 0;
    color: var(--fg-dim);
  }

  .sheet__foot {
    margin: var(--space-6) 0 0;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
  }

  @media (max-width: 760px) {
    .cv__bar {
      grid-template-columns: minmax(0, 1fr);
    }

    .cv__tools {
      justify-content: flex-start;
    }

    .sheet__section {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    .sheet__crop {
      display: none;
    }

    .job__head {
      grid-template-columns: minmax(0, 1fr);
    }

    .job__range {
      grid-column: 1;
      grid-row: auto;
    }

    .sheet__projects li,
    .sheet__skills > div {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }

    .job__points {
      columns: 1;
    }
  }

  /* On paper only the sheet is left, at the size of the page. */
  @media print {
    .cv {
      max-width: none;
      padding: 0;
    }

    .cv__bar,
    .sheet__crop {
      display: none;
    }

    .sheet {
      --gutter: 6.5rem;
      max-width: none;
      padding: 0;
      border: 0;
      background: none;
      box-shadow: none;
    }

    .sheet__head h1 {
      font-size: 2.6rem;
    }

    .sheet__section {
      padding-block: 0.9rem;
    }

    .sheet__section:last-of-type {
      border-bottom: 0;
    }

    /* The short résumé is one page: it drops the note and closes the gaps. */
    :root[data-depth='q'] .sheet__foot {
      display: none;
    }

    :root[data-depth='q'] .sheet__head {
      padding-bottom: 0.8rem;
    }

    :root[data-depth='q'] .sheet__section {
      padding-block: 0.55rem;
    }

    :root[data-depth='q'] .sheet__jobs {
      gap: 0.7rem;
    }

    :root[data-depth='q'] .job__roles,
    :root[data-depth='q'] .job__summary {
      margin-top: 0.3rem;
    }

    .sheet__jobs {
      gap: 1.1rem;
    }

    .sheet__projects li,
    .sheet__skills > div,
    .sheet__section:has(> .job) {
      break-inside: avoid;
    }

    .job__points {
      max-width: none !important;
    }

    .sheet__summary,
    .job__summary {
      max-width: none;
    }

    .sheet__section > h2,
    .job__head {
      break-after: avoid;
    }
  }

  /* A finger needs a larger target than a mouse pointer does. */
  @media (pointer: coarse) {
    .cv__print {
      min-height: 44px;
    }
  }
</style>
