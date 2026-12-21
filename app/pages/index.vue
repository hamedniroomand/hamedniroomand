<script setup lang="ts">
  import { COPY } from '~/data/copy';

  usePublicSeo(COPY.home.title, COPY.home.description);

  /** The page cools from the first section to the last. */
  const SECTIONS = ['proof', 'work', 'tools', 'agents', 'skills', 'principles', 'contact'] as const;
  const heat = (id: (typeof SECTIONS)[number]): number =>
    Number((1 - (SECTIONS.indexOf(id) + 1) / SECTIONS.length).toFixed(2));
  const num = (id: (typeof SECTIONS)[number]): string =>
    String(SECTIONS.indexOf(id) + 1).padStart(2, '0');
</script>

<template>
  <div class="home">
    <HomeBrief />
    <HomeProof
      :num="num('proof')"
      :heat="heat('proof')"
    />
    <HomeWork
      :num="num('work')"
      :heat="heat('work')"
    />
    <HomeTools
      :num="num('tools')"
      :heat="heat('tools')"
    />
    <HomeAgents
      :num="num('agents')"
      :heat="heat('agents')"
    />
    <HomeSkills
      :num="num('skills')"
      :heat="heat('skills')"
    />
    <HomePrinciples
      :num="num('principles')"
      :heat="heat('principles')"
    />
    <ContactSection
      :num="num('contact')"
      :heat="heat('contact')"
    />
  </div>
</template>
