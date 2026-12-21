<script setup lang="ts">
  definePageMeta({ layout: 'tty' });
  const cv = useCv();
  useResumeSeo(cv);
</script>

<template>
  <ResumePanel />
</template>
