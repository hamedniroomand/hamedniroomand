<script setup lang="ts">
  /**
   * The name as kinetic type. Each letter sits in a box with the width of its heaviest
   * form, so a change of weight moves no other letter and shifts no layout.
   */
  const props = defineProps<{ name: string }>();

  /** The distance at which the pointer stops changing a letter, in letter heights. */
  const REACH = 1.6;

  const words = computed(() => {
    let index = 0;
    return props.name.split(' ').map(word => [...word].map(char => ({ char, index: index++ })));
  });

  const root = ref<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  let letters: { el: HTMLElement; x: number; y: number }[] = [];
  let reach = 0;
  let frame = 0;
  let pointer: { x: number; y: number } | null = null;

  /** Letter boxes keep their place, so one measurement serves a whole pass of the pointer. */
  function measure(): void {
    const nodes = root.value?.querySelectorAll<HTMLElement>('.hero-name__letter') ?? [];
    letters = [...nodes].map(el => {
      const rect = el.getBoundingClientRect();
      reach = rect.height * REACH;
      return { el, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
  }

  function paint(): void {
    frame = 0;
    for (const letter of letters) {
      const distance = pointer
        ? Math.hypot(pointer.x - letter.x, pointer.y - letter.y)
        : Number.POSITIVE_INFINITY;
      const force = Math.max(0, 1 - distance / reach) ** 2;
      letter.el.style.setProperty('--f', force.toFixed(3));
    }
  }

  function schedule(): void {
    if (frame === 0) frame = requestAnimationFrame(paint);
  }

  function onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && !reduced.value) measure();
  }

  function onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || reduced.value) return;
    if (letters.length === 0) measure();
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }

  function onPointerLeave(): void {
    pointer = null;
    schedule();
  }

  onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <h1
    ref="root"
    class="hero-name"
    @pointerenter="onPointerEnter"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <span class="visually-hidden">{{ name }}</span>
    <span
      class="hero-name__line"
      aria-hidden="true"
    >
      <span
        v-for="(word, wordIndex) in words"
        :key="wordIndex"
        class="hero-name__word"
      >
        <span
          v-for="letter in word"
          :key="letter.index"
          class="hero-name__letter"
          :style="{ '--i': letter.index }"
          ><i>{{ letter.char }}</i><b>{{ letter.char }}</b></span
        >
      </span>
    </span>
  </h1>
</template>

<style scoped>
  .hero-name {
    container-type: inline-size;
    margin: 0;
    user-select: none;
  }

  .hero-name__line {
    display: flex;
    justify-content: space-between;

    /* One line fills the width of the page. */
    font-family: var(--font-display);
    font-size: 15.7cqi;
    font-stretch: 75%;
    font-weight: 800;

    /* The letters keep their display cut at every size, so their width stays in proportion
       to the font size and the name fits the page on every screen. */
    font-variation-settings: 'opsz' 96;
    letter-spacing: 0.006em;
    line-height: 0.8;
    text-transform: uppercase;
  }

  .hero-name__word {
    display: flex;
    white-space: nowrap;
  }

  .hero-name__letter {
    --f: 0;
    display: inline-grid;
    justify-items: center;
  }

  .hero-name__letter > * {
    grid-area: 1 / 1;
    font-style: normal;
  }

  /* The heaviest form gives the box its width. It is never painted. */
  .hero-name__letter > i {
    visibility: hidden;
    font-weight: 800;
  }

  .hero-name__letter > b {
    color: color-mix(in oklab, var(--hot) calc(var(--f) * 100%), var(--fg));
    font-weight: calc(800 - var(--f) * 580);
    transition:
      font-weight 180ms linear,
      color 180ms linear;
  }

  /* On load the name gets its weight from left to right, like a page that paints. */
  @media (prefers-reduced-motion: no-preference) {
    .hero-name__letter > b {
      animation: name-paint 720ms var(--ease-out) calc(var(--i) * 34ms) backwards;
    }
  }

  @keyframes name-paint {
    from {
      color: var(--hot);
      font-weight: 200;
    }
  }

  /* Two lines on a narrow screen, each as wide as the page. */
  @media (max-width: 700px) {
    .hero-name__line {
      display: grid;
      justify-content: start;
      row-gap: 0.03em;
      font-size: 24.6cqi;
      line-height: 0.82;
    }
  }
</style>
