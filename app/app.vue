<script setup lang="ts">
  import displayFont from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2?url';
  import sansFont from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';
  import monoFont from '@fontsource-variable/martian-mono/files/martian-mono-latin-wdth-normal.woff2?url';

  useHead({
    link: [displayFont, sansFont, monoFont].map(href => ({
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      href,
      crossorigin: '',
    })),
  });
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
