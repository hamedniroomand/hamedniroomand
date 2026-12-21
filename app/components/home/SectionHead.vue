<script setup lang="ts">
  import { readCost, wordCount } from '#shared/cv/reading';

  /**
   * The head of a home section: a clause number, a title and the cost to read the section.
   * The cost comes from the text on screen, so it follows the reading depth.
   */
  defineProps<{ num: string; kicker: string; title: string; titleId: string; intro?: string }>();

  const { depth } = useDepth();
  const root = ref<HTMLElement | null>(null);
  const cost = ref('');

  function measure(): void {
    const section = root.value?.closest('section');
    if (section) cost.value = readCost(wordCount(section.innerText));
  }

  onMounted(measure);
  watch(depth, () => nextTick(measure));
</script>

<template>
  <header
    ref="root"
    class="sec-head"
  >
    <p class="sec-head__meta">
      <span><span class="sec-head__num">§ {{ num }}</span> · {{ kicker }}</span>
      <span aria-hidden="true">{{ cost }}</span>
    </p>
    <h2 :id="titleId">{{ title }}</h2>
    <p
      v-if="intro"
      class="sec-head__intro"
    >
      {{ intro }}
    </p>
  </header>
</template>
