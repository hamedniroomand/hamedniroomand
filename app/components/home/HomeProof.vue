<script setup lang="ts">
  import { COPY } from '~/data/copy';
  import { PROOF_SOURCE } from '~/data/home';

  defineProps<{ num: string; heat: number }>();
</script>

<template>
  <section
    id="proof"
    class="sec wrap"
    aria-labelledby="proof-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
  >
    <SectionHead
      :num="num"
      kicker="proof"
      title-id="proof-title"
      :title="COPY.proof.title"
      :intro="COPY.proof.intro"
    />
    <div
      class="proof"
      :data-src="PROOF_SOURCE.src"
      :data-cmd="PROOF_SOURCE.cmd"
    >
      <RaceTrack />
      <ProofDumbbells class="proof__metrics" />
    </div>
    <VitalsPanel class="proof__live" />
  </section>
</template>

<style scoped>
  .proof {
    display: grid;
    gap: clamp(2rem, 1rem + 3vw, 3.5rem);
  }

  .proof__live {
    margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
  }
</style>
