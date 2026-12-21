<script setup lang="ts">
  import { formatClock, readSeconds, wordCount } from '#shared/cv/reading';

  /**
   * The ruler on the bottom edge of the header. Its length is the time to read the page
   * at the current depth, and the flag shows the time at the scroll position.
   */
  const { depth } = useDepth();
  const route = useRoute();
  const root = ref<HTMLElement | null>(null);
  const label = ref('');
  let total = 0;
  let frame = 0;
  /** A browser with scroll timelines moves the playhead in CSS. The others get a number. */
  let needsProgress = false;

  function progress(): number {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    return range > 0 ? Math.min(Math.max(window.scrollY / range, 0), 1) : 0;
  }

  function update(): void {
    frame = 0;
    const at = progress();
    label.value = total > 0 ? `${formatClock(at * total)} / ${formatClock(total)}` : '';
    if (needsProgress) root.value?.style.setProperty('--read', String(at));
  }

  function schedule(): void {
    if (frame === 0) frame = requestAnimationFrame(update);
  }

  /** `innerText` leaves out hidden blocks, so the total follows the reading depth. */
  function measure(): void {
    const main = document.getElementById('main-content');
    total = main ? readSeconds(wordCount(main.innerText)) : 0;
    schedule();
  }

  let observer: ResizeObserver | undefined;
  onMounted(() => {
    needsProgress = !CSS.supports('animation-timeline: scroll()');
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    // The page gets a new height when its content, the depth or the window changes.
    const main = document.getElementById('main-content');
    if (main && 'ResizeObserver' in window) {
      observer = new ResizeObserver(measure);
      observer.observe(main);
    }
  });
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule);
    observer?.disconnect();
    cancelAnimationFrame(frame);
  });
  watch([depth, () => route.path], () => nextTick(measure));
</script>

<template>
  <div
    ref="root"
    class="read-ruler"
    aria-hidden="true"
  >
    <span class="read-ruler__ticks" />
    <span class="read-ruler__fill" />
    <span class="read-ruler__track">
      <span class="read-ruler__flag">{{ label }}</span>
    </span>
  </div>
</template>
