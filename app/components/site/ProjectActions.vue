<script setup lang="ts">
  import { projectActions } from '#shared/cv/project-actions';
  import type { LinkableProject } from '#shared/cv/project-actions';

  const props = defineProps<{ project: LinkableProject }>();
  const actions = computed(() => projectActions(props.project));
</script>

<template>
  <div class="actions">
    <a
      v-for="(action, index) in actions"
      :key="`${action.kind}-${index}`"
      :href="action.href"
      class="btn"
      :class="{ 'btn-ghost': action.variant === 'secondary' }"
      target="_blank"
      rel="noopener"
    >
      <GithubIcon v-if="action.kind === 'repo'" />
      {{ action.label }}
    </a>
  </div>
</template>

<style scoped>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
</style>
