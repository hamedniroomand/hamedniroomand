<script setup lang="ts">
  import { CV_PATH } from '#shared/cv/panel-target';
  import { COPY } from '~/data/copy';
</script>

<template>
  <div class="tty-layout">
    <nav
      class="tty-nav"
      aria-label="Résumé navigation"
    >
      <NuxtLink
        to="/"
        class="tty-nav__back"
        ><BrandMark /> <span aria-hidden="true">←</span> {{ COPY.tty.back }}</NuxtLink
      >
      <span class="tty-nav__title"
        >hamed.sh <span aria-hidden="true">/</span> résumé as a shell</span
      >
      <NuxtLink :to="CV_PATH">Read it as a page</NuxtLink>
    </nav>
    <SiteShell panel-label="Resume"><slot /></SiteShell>
  </div>
</template>

<style scoped>
  .tty-nav {
    height: 48px;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid var(--border);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: 11px;
  }

  .tty-nav a {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--fg);
    text-decoration: none;
  }

  .tty-nav a:hover {
    color: var(--cold);
  }

  .tty-nav .brand-mark {
    width: 20px;
    height: 20px;
  }

  .tty-layout :deep(.shell) {
    height: calc(100dvh - 48px);
  }

  @media (max-width: 600px) {
    .tty-nav {
      padding: 0 16px;
    }

    .tty-nav__title {
      display: none;
    }
  }
</style>
