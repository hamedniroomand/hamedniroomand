<script setup lang="ts">
  import { COPY } from '~/data/copy';

  const { depth, set } = useDepth();
</script>

<template>
  <fieldset
    class="depth"
    :title="COPY.depth.caption"
  >
    <legend class="visually-hidden">{{ COPY.depth.legend }}</legend>
    <label
      v-for="option in COPY.depth.options"
      :key="option.id"
      :data-depth-option="option.id"
      :title="option.hint"
    >
      <input
        class="visually-hidden"
        type="radio"
        name="depth"
        :value="option.id"
        :checked="depth === option.id"
        :aria-describedby="`depth-hint-${option.id}`"
        @change="set(option.id)"
      />
      <span>{{ option.label }}</span>
      <!-- The hint describes the option. `aria-hidden` keeps it out of the name of the option. -->
      <span
        :id="`depth-hint-${option.id}`"
        class="visually-hidden"
        aria-hidden="true"
        >{{ option.hint }}</span
      >
    </label>
  </fieldset>
</template>

<style scoped>
  .depth {
    display: flex;
    min-width: 0;
    margin: 0;
    padding: 2px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--bg-elev);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  label {
    position: relative;
    cursor: pointer;
  }

  label > span:not(.visually-hidden) {
    display: grid;
    place-items: center;
    min-width: 44px;
    height: 30px;
    padding: 0 9px;
    border-radius: 2px;
    color: var(--fg-dim);
    white-space: nowrap;
    transition:
      background-color var(--dur) var(--ease),
      color var(--dur) var(--ease);
  }

  label:hover > span:not(.visually-hidden) {
    color: var(--fg);
  }

  input:focus-visible + span {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  /*
   * The pressed segment follows the root attribute, which is right before the app loads.
   * Without the attribute, the checked radio decides.
   */
  :global(:root:not([data-depth]) .depth label:has(input:checked) > span:not(.visually-hidden)),
  :global(:root[data-depth='q'] .depth [data-depth-option='q'] > span:not(.visually-hidden)),
  :global(:root[data-depth='d'] .depth [data-depth-option='d'] > span:not(.visually-hidden)),
  :global(:root[data-depth='v'] .depth [data-depth-option='v'] > span:not(.visually-hidden)) {
    background: var(--fg);
    color: var(--bg);
  }

  @media (max-width: 820px) {
    label > span:not(.visually-hidden) {
      min-width: 42px;
      height: 38px;
      padding: 0 8px;
    }
  }
</style>
