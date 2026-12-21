<script setup lang="ts">
  import type { NuxtError } from '#app';
  import { siteHost } from '#shared/site-host';
  import { COPY } from '~/data/copy';

  const props = defineProps<{ error: NuxtError }>();
  const route = useRoute();
  const host = siteHost(useRuntimeConfig().public.siteUrl);
  const missing = computed(() => props.error.status === 404);
  const copy = computed(() => (missing.value ? COPY.error.missing : COPY.error.failed));
  /** The request as a trace: the steps that worked, and the one that did not. */
  const spans = computed(() => [
    { label: 'dns', state: 'ok', start: 0, width: 14 },
    { label: 'connect', state: 'ok', start: 14, width: 22 },
    { label: missing.value ? 'route' : 'render', state: 'failed', start: 36, width: 50 },
  ]);
</script>

<template>
  <main class="error-page">
    <a
      class="error-page__brand"
      href="/"
      @click.prevent="clearError({ redirect: '/' })"
      ><BrandMark />Hamed Niroomand</a
    >
    <div class="error-page__content">
      <p class="eyebrow">{{ copy.eyebrow }}</p>
      <h1>{{ copy.title }}</h1>
      <p class="error-page__lede">{{ copy.body }}</p>
      <div
        class="error-page__trace"
        aria-hidden="true"
      >
        <p
          v-for="span in spans"
          :key="span.label"
          :data-state="span.state"
        >
          <span>{{ span.label }}</span>
          <span class="error-page__track">
            <i :style="{ marginLeft: `${span.start}%`, width: `${span.width}%` }" />
            <b v-if="span.state === 'failed'">{{ error.status }}</b>
          </span>
        </p>
      </div>
      <p class="error-page__prompt">hamed@{{ host }}:~$ open {{ route.fullPath }}</p>
      <a
        class="btn"
        href="/"
        @click.prevent="clearError({ redirect: '/' })"
        >{{ copy.action }}</a
      >
    </div>
    <span
      class="error-page__code"
      aria-hidden="true"
      >{{ error.status }}</span
    >
  </main>
</template>

<style scoped>
  .error-page {
    max-width: calc(var(--page-width) + 2 * var(--page-gutter));
    margin: auto;
    padding: var(--space-8) var(--page-gutter);
    overflow: hidden;
  }

  .error-page__brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    color: var(--fg);
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    text-decoration: none;
  }

  .error-page__brand .brand-mark {
    width: 26px;
    height: 26px;
  }

  .error-page__content {
    max-width: 640px;
    padding-block: clamp(4rem, 14vh, 10rem);
  }

  h1 {
    margin: var(--space-4) 0 var(--space-6);
    font-size: var(--display-lg);
    font-weight: 800;
    line-height: 0.92;
  }

  .error-page__lede {
    max-width: 46ch;
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-lg);
    line-height: 1.6;
  }

  .error-page__trace {
    display: grid;
    gap: 6px;
    max-width: 460px;
    margin: var(--space-8) 0 var(--space-4);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .error-page__trace p {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    align-items: center;
    gap: var(--space-3);
    margin: 0;
    color: var(--fg-dim);
  }

  .error-page__track {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .error-page__trace i {
    flex: none;
    height: 12px;
    border-radius: 2px;
    background: var(--cold);
  }

  /* The step that failed never closes: its bar is hatched and has no end cap. */
  .error-page__trace [data-state='failed'] i {
    background: repeating-linear-gradient(
      -45deg,
      var(--hot) 0 6px,
      color-mix(in srgb, var(--hot) 45%, transparent) 6px 12px
    );
    border-radius: 2px 0 0 2px;
  }

  .error-page__trace b {
    color: var(--hot);
    font-weight: 600;
  }

  .error-page__prompt {
    margin: 0 0 var(--space-8);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    overflow-wrap: anywhere;
  }

  .error-page__code {
    position: absolute;
    z-index: var(--z-decoration);
    right: -0.04em;
    bottom: -0.12em;
    color: var(--border);
    font-family: var(--font-display);
    font-size: clamp(9rem, 34vw, 30rem);
    font-stretch: var(--display-narrow);
    font-weight: 800;
    line-height: 0.8;
    opacity: 0.55;
  }
</style>
