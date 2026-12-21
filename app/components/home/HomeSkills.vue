<script setup lang="ts">
  import { projectPath } from '#shared/cv/panel-target';
  import type { SkillPlace } from '#shared/cv/skill-evidence';
  import { answerSkill, buildSkillIndex } from '#shared/cv/skill-evidence';
  import { COPY, fill } from '~/data/copy';

  defineProps<{ num: string; heat: number }>();

  /**
   * A compatibility table for one engineer. A skill counts as proven when a role or a
   * project in the content names it. The answer shows those places and nothing else.
   */
  const cv = useCv();
  const index = buildSkillIndex(cv);
  const categories = cv.skills.categories.map(category => ({
    ...category,
    skills: index.filter(skill => skill.category === category.id),
  }));
  const EXAMPLES = ['Nuxt', 'Stripe', 'MCP', 'Docker', 'Rust'];

  const query = ref('');
  const answer = computed(() => answerSkill(query.value, index, cv));
  const input = ref<HTMLInputElement | null>(null);

  function ask(term: string): void {
    query.value = term;
    input.value?.focus({ preventScroll: true });
  }

  const placeWord = (count: number): string =>
    count === 1 ? COPY.skills.place : COPY.skills.places;

  function placeLink(place: SkillPlace): string {
    return place.kind === 'project' ? projectPath(place.slug) : `/#exp-${place.slug}`;
  }
</script>

<template>
  <section
    id="skills"
    class="sec wrap"
    aria-labelledby="skills-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
    data-src="content/skills.json"
    data-cmd="skills"
  >
    <SectionHead
      :num="num"
      kicker="skills"
      title-id="skills-title"
      :title="COPY.skills.title"
      :intro="COPY.skills.intro"
    />

    <div class="caniuse">
      <label class="caniuse__ask">
        <span class="caniuse__prompt">Can I use Hamed for</span>
        <span class="caniuse__field">
          <input
            ref="input"
            v-model="query"
            type="search"
            :aria-label="COPY.skills.searchLabel"
            :placeholder="COPY.skills.placeholder"
            autocomplete="off"
            spellcheck="false"
            enterkeyhint="search"
          />
          <span aria-hidden="true">?</span>
        </span>
      </label>
      <p class="caniuse__examples">
        <span class="muted">Try</span>
        <button
          v-for="term in EXAMPLES"
          :key="term"
          type="button"
          @click="ask(term)"
        >
          {{ term }}
        </button>
      </p>

      <div
        class="caniuse__answer"
        :data-status="answer?.status ?? 'empty'"
        role="status"
      >
        <template v-if="!answer">
          <p class="caniuse__text">{{ fill(COPY.skills.empty, { count: index.length }) }}</p>
        </template>
        <template v-else-if="answer.status === 'used'">
          <p class="caniuse__verdict">{{ COPY.skills.used }}</p>
          <p class="caniuse__text">
            <b>{{ answer.term }}</b><template v-if="answer.note"> ({{ answer.note }})</template>,
            {{ COPY.skills.usedAt }}
          </p>
          <ul class="caniuse__places">
            <li
              v-for="place in answer.places"
              :key="`${place.kind}-${place.slug}`"
            >
              <NuxtLink :to="placeLink(place)"
                ><small>{{ place.kind === 'project' ? 'project' : 'role' }}</small>
                {{ place.label }}</NuxtLink
              >
            </li>
          </ul>
        </template>
        <template v-else-if="answer.status === 'listed'">
          <p class="caniuse__verdict">Listed.</p>
          <p class="caniuse__text"><b>{{ answer.term }}</b> {{ COPY.skills.listed }}</p>
        </template>
        <template v-else>
          <p class="caniuse__verdict">No.</p>
          <p class="caniuse__text">{{ fill(COPY.skills.unknown, { query: answer.term }) }}</p>
          <p
            v-if="answer.suggestions.length > 0"
            class="caniuse__examples"
          >
            <span class="muted">{{ COPY.skills.closest }}</span>
            <button
              v-for="term in answer.suggestions"
              :key="term"
              type="button"
              @click="ask(term)"
            >
              {{ term }}
            </button>
          </p>
        </template>
      </div>
    </div>

    <h3 class="skills__table-title label">
      {{ COPY.skills.tableTitle }}
      <span
        ><i class="skills__key skills__key--proven" /> proven in a role or a project
        <i class="skills__key" /> listed</span
      >
    </h3>
    <div class="skills__table">
      <div
        v-for="category in categories"
        :key="category.id"
        class="skills__group"
      >
        <h4>{{ category.label }}</h4>
        <ul>
          <li
            v-for="skill in category.skills"
            :key="skill.name"
          >
            <button
              type="button"
              class="skill"
              :class="{ 'skill--proven': skill.places.length > 0 }"
              :title="skill.places.map(place => place.label).join(', ') || 'Listed'"
              @click="ask(skill.name)"
            >
              <span>{{ skill.name }}</span>
              <small v-if="skill.places.length > 0"
                >{{ skill.places.length
                }}<span class="visually-hidden"> {{ placeWord(skill.places.length) }}</span></small
              >
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
  .caniuse {
    padding: clamp(1.25rem, 0.8rem + 2vw, 2.25rem);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
  }

  .caniuse__ask {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.2em 0.4em;
    font-family: var(--font-display);
    font-size: var(--display-md);
    font-stretch: var(--display-narrow);
    font-weight: 800;
    letter-spacing: var(--tracking-display);
    line-height: 1.05;
  }

  .caniuse__field {
    display: flex;
    flex: 1 1 12ch;
    align-items: baseline;
    min-width: 0;
  }

  .caniuse__field input {
    flex: 1;
    min-width: 0;
    padding: 0 0 0.05em;
    border: 0;
    border-bottom: 3px solid var(--accent);
    border-radius: 0;
    outline: 0;
    background: transparent;
    color: var(--accent);
    font: inherit;
    letter-spacing: inherit;
    appearance: none;
  }

  .caniuse__field input::placeholder {
    color: color-mix(in srgb, var(--fg-dim) 60%, transparent);
  }

  .caniuse__field input::-webkit-search-cancel-button {
    display: none;
  }

  .caniuse__field input:focus-visible {
    border-bottom-color: var(--fg);
  }

  .caniuse__examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: var(--space-4) 0 0;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .caniuse__examples button {
    min-height: 30px;
    padding: 3px 10px;
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    background: transparent;
    color: var(--fg);
    font-size: inherit;
    cursor: pointer;
    transition:
      border-color var(--dur-fast) var(--ease),
      background-color var(--dur-fast) var(--ease);
  }

  .caniuse__examples button:hover {
    border-color: var(--fg);
    background: var(--bg-hover);
  }

  .caniuse__answer {
    --tone: var(--fg-dim);
    display: grid;
    gap: var(--space-2);
    min-height: 7.5rem;
    margin-top: var(--space-6);
    padding: var(--space-4) 0 0 var(--space-4);
    border-top: 1px solid var(--border);
    border-left: 3px solid var(--tone);
    align-content: start;
  }

  .caniuse__answer[data-status='used'] {
    --tone: var(--cold);
  }

  .caniuse__answer[data-status='listed'] {
    --tone: var(--fg);
  }

  .caniuse__answer[data-status='unknown'] {
    --tone: var(--hot);
  }

  .caniuse__verdict {
    margin: 0;
    color: var(--tone);
    font-family: var(--font-display);
    font-size: var(--display-md);
    font-stretch: var(--display-narrow);
    font-weight: 800;
    line-height: 0.95;
  }

  .caniuse__text {
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-md);
  }

  .caniuse__text b {
    color: var(--fg);
  }

  .caniuse__places {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: var(--space-2) 0 0;
    padding: 0;
    list-style: none;
  }

  .caniuse__places a {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
    padding: 5px 11px;
    border: 1px solid var(--cold);
    border-radius: var(--radius-md);
    color: var(--fg);
    font-size: var(--text-sm);
    text-decoration: none;
    transition: background-color var(--dur-fast) var(--ease);
  }

  .caniuse__places a:hover {
    background: color-mix(in srgb, var(--cold) 16%, transparent);
  }

  .caniuse__places small {
    color: var(--cold);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    text-transform: uppercase;
  }

  .skills__table-title {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2) var(--space-6);
    margin: clamp(2rem, 1rem + 3vw, 3.5rem) 0 var(--space-4);
    font-weight: 400;
  }

  .skills__table-title span {
    letter-spacing: 0;
    text-transform: none;
  }

  .skills__key {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin: 0 4px 0 12px;
    border: 1px solid var(--border-strong);
    border-radius: 1px;
    vertical-align: -1px;
  }

  .skills__key--proven {
    margin-left: 0;
    border-color: var(--cold);
    background: color-mix(in srgb, var(--cold) 30%, transparent);
  }

  .skills__table {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: var(--space-6) clamp(1.5rem, 3vw, 3rem);
    padding-top: var(--space-6);
    border-top: 1px solid var(--border-strong);
  }

  .skills__group h4 {
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-stretch: var(--mono-label);
    font-weight: 400;
    letter-spacing: var(--tracking-label);
    line-height: 1.5;
    text-transform: uppercase;
  }

  .skills__group ul {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin: var(--space-3) 0 0;
    padding: 0;
    list-style: none;
  }

  .skill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 30px;
    padding: 3px 9px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    cursor: pointer;
    transition:
      border-color var(--dur-fast) var(--ease),
      color var(--dur-fast) var(--ease),
      background-color var(--dur-fast) var(--ease);
  }

  .skill--proven {
    border-color: color-mix(in srgb, var(--cold) 55%, var(--border));
    background: color-mix(in srgb, var(--cold) 9%, transparent);
    color: var(--fg);
  }

  .skill small {
    color: var(--cold);
    font-size: var(--text-3xs);
    font-variant-numeric: tabular-nums;
  }

  .skill:hover {
    border-color: var(--fg);
    color: var(--fg);
  }

  @media (max-width: 520px) {
    .caniuse__answer {
      min-height: 9rem;
    }
  }

  /* A finger needs a larger target than a mouse pointer does. */
  @media (pointer: coarse) {
    .skill,
    .caniuse__examples button {
      min-height: 36px;
    }
  }
</style>
