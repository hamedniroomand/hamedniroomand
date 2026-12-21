<script setup lang="ts">
  import { CV_PATH, PROJECTS_INDEX } from '#shared/cv/panel-target';
  import { COPY } from '~/data/copy';

  defineProps<{ terminalOpen: boolean }>();
  defineEmits<{ toggleTerminal: [] }>();

  const route = useRoute();
  const inspect = useInspect();
  const isHome = computed(() => route.path === '/');
  /** The pages with reading tiers: the home page and the résumé document. */
  const hasDepth = computed(() => isHome.value || route.path === CV_PATH);

  /** A link to a page is current on the pages below it. A link to a section is current
      while that section is on screen. */
  const NAV = [
    { to: '/#work', label: 'Work', section: 'work' },
    { to: PROJECTS_INDEX, label: 'Projects', page: PROJECTS_INDEX },
    { to: '/#agents', label: 'Agents', section: 'agents' },
    { to: CV_PATH, label: 'CV', page: CV_PATH },
    { to: '/#contact', label: 'Contact', section: 'contact' },
  ];

  const visible = ref<string | null>(null);
  let observer: IntersectionObserver | undefined;

  function watchSections(): void {
    observer?.disconnect();
    visible.value = null;
    if (!isHome.value || !('IntersectionObserver' in window)) return;
    const onScreen = new Set<string>();
    observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target.id);
          else onScreen.delete(entry.target.id);
        }
        visible.value =
          NAV.find(item => item.section && onScreen.has(item.section))?.section ?? null;
      },
      // A section counts when it crosses the middle band of the screen.
      { rootMargin: '-40% 0px -55% 0px' },
    );
    for (const item of NAV) {
      const target = item.section && document.getElementById(item.section);
      if (target) observer.observe(target);
    }
  }

  onMounted(() => nextTick(watchSections));
  onBeforeUnmount(() => observer?.disconnect());
  watch(
    () => route.path,
    () => nextTick(watchSections),
  );

  function current(item: (typeof NAV)[number]): 'page' | 'location' | undefined {
    if (item.page) return route.path.startsWith(item.page) ? 'page' : undefined;
    return isHome.value && visible.value === item.section ? 'location' : undefined;
  }

  const launcher = ref<{ focus: () => void } | null>(null);
  defineExpose({ focusTerminalButton: () => launcher.value?.focus() });
</script>

<template>
  <header
    class="site-header"
    :class="{ 'site-header--depth': hasDepth }"
    data-heat
  >
    <div class="site-header__inner">
      <NuxtLink
        to="/"
        class="site-brand"
        aria-label="Hamed Niroomand, home"
      >
        <BrandMark />
        <span>Hamed Niroomand</span>
      </NuxtLink>
      <nav
        aria-label="Main navigation"
        class="site-nav"
      >
        <NuxtLink
          v-for="item in NAV"
          :key="item.to"
          :to="item.to"
          :aria-current="current(item)"
          >{{ item.label }}</NuxtLink
        >
      </nav>
      <div class="site-controls">
        <DepthSwitch v-if="hasDepth" />
        <button
          type="button"
          class="icon-button inspect-toggle"
          :aria-pressed="inspect.on.value"
          :aria-label="COPY.inspect.toggle"
          :title="COPY.inspect.hint"
          @click="inspect.toggle()"
        >
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M2.5 5V2.5H5M11 2.5h2.5V5M13.5 11v2.5H11M5 13.5H2.5V11" />
            <path d="M6.5 6.5l5 1.8-2.2.9-.9 2.2z" />
          </svg>
        </button>
        <ThemePicker />
        <TerminalLauncher
          ref="launcher"
          :expanded="terminalOpen"
          @activate="$emit('toggleTerminal')"
        />
      </div>
    </div>
    <ReadRuler />
  </header>
</template>

<style scoped>
  .inspect-toggle svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .inspect-toggle svg path:last-child {
    fill: currentcolor;
    stroke-width: 0.6;
  }
</style>
