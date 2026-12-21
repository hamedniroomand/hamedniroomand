<script setup lang="ts">
  import { COPY } from '~/data/copy';

  /**
   * One run of the Cue pipeline as a trace. The agent works in spans. At each gate the
   * run stops, and it goes on only when the visitor approves.
   */
  type Phase = 'idle' | 'running' | 'waiting' | 'finished';

  const { pipeline } = COPY.agents;
  /** A gate has no length of its own. It gets room on the axis so that it can be seen. */
  const GATE_UNITS = 700;

  const stages = (() => {
    let offset = 0;
    return pipeline.stages.map(stage => {
      const units = stage.actor === 'gate' ? GATE_UNITS : stage.ms;
      const placed = { ...stage, start: offset, units };
      offset += units;
      return placed;
    });
  })();
  const total = stages.reduce((sum, stage) => sum + stage.units, 0);

  const phase = ref<Phase>('idle');
  /** The index of the stage that runs or waits. Stages before it are done. */
  const current = ref(-1);
  const reduced = useReducedMotion();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const status = computed(() => pipeline[phase.value]);
  const gate = computed(() => (phase.value === 'waiting' ? stages[current.value] : undefined));

  function enter(index: number): void {
    clearTimeout(timer);
    const stage = stages[index];
    if (!stage) {
      current.value = stages.length;
      phase.value = 'finished';
      return;
    }
    current.value = index;
    if (stage.actor === 'gate') {
      phase.value = 'waiting';
      return;
    }
    phase.value = 'running';
    timer = setTimeout(() => enter(index + 1), reduced.value ? 0 : stage.ms);
  }

  function start(): void {
    enter(0);
  }

  function approve(): void {
    if (phase.value === 'waiting') enter(current.value + 1);
  }

  function stateOf(index: number): 'done' | 'active' | 'pending' {
    if (index < current.value) return 'done';
    return index === current.value ? 'active' : 'pending';
  }

  onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <figure
    class="cue"
    :class="`cue--${phase}`"
    data-src="content/projects/cue.md"
    data-cmd="bat ~/projects/cue/README.md"
  >
    <figcaption class="cue__head">
      <span class="label">{{ pipeline.title }}</span>
      <span class="cue__legend">
        <span data-actor="human">human</span>
        <span data-actor="agent">agent</span>
        <span data-actor="gate">gate</span>
      </span>
    </figcaption>

    <ol class="cue__rows">
      <li
        v-for="(stage, index) in stages"
        :key="stage.id"
        class="cue__row"
        :data-actor="stage.actor"
        :data-state="stateOf(index)"
      >
        <span class="cue__label">{{ stage.label }}</span>
        <span class="cue__track">
          <span
            class="cue__span"
            :style="{
              left: `${(stage.start / total) * 100}%`,
              width: `${(stage.units / total) * 100}%`,
              '--ms': `${stage.ms}ms`,
            }"
            ><i
          /></span>
        </span>
      </li>
    </ol>

    <div class="cue__foot">
      <p
        class="cue__status"
        role="status"
      >
        {{ status }}
      </p>
      <button
        v-if="phase === 'idle'"
        type="button"
        class="btn"
        @click="start"
      >
        {{ pipeline.start }} <span aria-hidden="true">▶</span>
      </button>
      <button
        v-else-if="gate"
        type="button"
        class="btn cue__approve"
        @click="approve"
      >
        {{ gate.id === 'gate-plan' ? pipeline.approvePlan : pipeline.approveMerge }}
        <span aria-hidden="true">✓</span>
      </button>
      <button
        v-else-if="phase === 'finished'"
        type="button"
        class="btn btn-ghost"
        @click="start"
      >
        {{ pipeline.restart }} <span aria-hidden="true">↻</span>
      </button>
    </div>
    <p class="cue__caption">{{ pipeline.caption }}</p>
  </figure>
</template>

<style scoped>
  .cue {
    margin: 0;
    padding: clamp(1rem, 0.6rem + 1.6vw, 1.75rem);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .cue__head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
  }

  .cue__legend {
    display: flex;
    gap: var(--space-4);
    color: var(--fg-dim);
  }

  .cue__legend span::before {
    content: '';
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 6px;
    border-radius: 1px;
    background: var(--tone);
    vertical-align: -1px;
  }

  [data-actor='human'] {
    --tone: var(--fg);
  }

  [data-actor='agent'] {
    --tone: var(--cold);
  }

  [data-actor='gate'] {
    --tone: var(--hot);
  }

  .cue__rows {
    display: grid;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--border);
    list-style: none;
  }

  .cue__row {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: var(--space-4);
    align-items: center;
    min-height: 34px;
    border-bottom: 1px solid var(--border);
    color: var(--fg-dim);
    transition: color var(--dur) var(--ease);
  }

  .cue__row[data-state='done'],
  .cue__row[data-state='active'] {
    color: var(--fg);
  }

  .cue__row[data-state='active'][data-actor='gate'] {
    color: var(--hot);
  }

  .cue__label {
    padding-block: 6px;
    line-height: 1.4;
  }

  .cue__label::before {
    content: '○';
    display: inline-block;
    width: 1.6em;
    color: var(--fg-dim);
  }

  .cue__row[data-state='done'] .cue__label::before {
    content: '●';
    color: var(--tone);
  }

  .cue__row[data-state='active'] .cue__label::before {
    content: '◐';
    color: var(--tone);
  }

  .cue__track {
    position: relative;
    align-self: stretch;
    background: repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 12.5%);
  }

  .cue__span {
    position: absolute;
    inset-block: 9px;
    border: 1px dashed var(--border-strong);
    border-radius: 2px;
  }

  .cue__span i {
    position: absolute;
    inset: -1px;
    border-radius: 2px;
    background: var(--tone);
    transform: scaleX(0);
    transform-origin: left;
  }

  .cue__row[data-state='done'] .cue__span i {
    transform: scaleX(1);
  }

  .cue__row[data-state='active'] .cue__span i {
    transform: scaleX(1);
    transition: transform var(--ms) linear;
  }

  /* A gate does not fill. It waits, and it shows that it waits. */
  .cue__row[data-state='active'][data-actor='gate'] .cue__span i {
    background: repeating-linear-gradient(
      -45deg,
      var(--hot) 0 5px,
      color-mix(in srgb, var(--hot) 35%, transparent) 5px 10px
    );
    transition: none;
    animation: gate-wait 1.1s ease-in-out infinite alternate;
  }

  .cue__foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    min-height: 44px;
    margin-top: var(--space-4);
  }

  .cue__status {
    max-width: 60ch;
    margin: 0;
    color: var(--fg);
    font-size: var(--text-xs);
    line-height: 1.6;
  }

  .cue--waiting .cue__status {
    color: var(--hot);
  }

  .cue__approve {
    border-color: var(--hot);
    background: var(--hot);
  }

  .cue__caption {
    margin: var(--space-3) 0 0;
    color: var(--fg-dim);
    font-size: var(--text-3xs);
  }

  @keyframes gate-wait {
    to {
      opacity: 0.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cue__row[data-state='active'] .cue__span i {
      transition: none;
      animation: none;
    }
  }

  @media (max-width: 700px) {
    .cue__row {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }

    .cue__track {
      height: 22px;
    }

    .cue__span {
      inset-block: 5px;
    }
  }
</style>
