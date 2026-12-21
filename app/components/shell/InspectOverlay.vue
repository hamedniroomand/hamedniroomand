<script setup lang="ts">
  import { COPY } from '~/data/copy';

  /**
   * Inspect mode. The visitor points at a block and sees the content file it comes from
   * and the terminal command that prints the same data. A click pins the block.
   */
  interface Target {
    name: string;
    size: string;
    src: string;
    cmd: string | null;
    box: { top: string; left: string; width: string; height: string };
  }

  const inspect = useInspect();
  const bus = useTerminalBus();
  const { copy, copied } = useClipboard();
  const { site } = useAppConfig();

  const target = ref<Target | null>(null);
  const pinned = ref(false);
  let element: HTMLElement | null = null;
  let frame = 0;

  function describe(el: HTMLElement): Target {
    const rect = el.getBoundingClientRect();
    const id = el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : '';
    return {
      name: `${el.tagName.toLowerCase()}${id}`,
      size: `${Math.round(rect.width)} × ${Math.round(rect.height)}`,
      src: el.dataset.src ?? '',
      cmd: el.dataset.cmd ?? null,
      box: {
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      },
    };
  }

  function select(el: HTMLElement | null): void {
    element = el;
    target.value = el ? describe(el) : null;
  }

  function blockOf(node: EventTarget | null): HTMLElement | null {
    return node instanceof Element ? node.closest<HTMLElement>('[data-src]') : null;
  }

  /** The controls of the site keep their normal behavior while the mode is on. */
  function isChrome(node: EventTarget | null): boolean {
    return (
      node instanceof Element &&
      node.closest('.inspect-panel, .site-header, .terminal-dock') !== null
    );
  }

  function onPointerMove(event: PointerEvent): void {
    if (pinned.value || isChrome(event.target) || frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      select(blockOf(event.target));
    });
  }

  function onClick(event: MouseEvent): void {
    if (isChrome(event.target)) return;
    const block = blockOf(event.target);
    // A click in inspect mode selects. It does not follow a link or press a button.
    event.preventDefault();
    event.stopPropagation();
    pinned.value = block !== null;
    select(block);
  }

  function onFocusIn(event: FocusEvent): void {
    if (pinned.value || isChrome(event.target)) return;
    select(blockOf(event.target));
  }

  function refresh(): void {
    if (element) target.value = describe(element);
  }

  function isTyping(node: EventTarget | null): boolean {
    return (
      node instanceof HTMLElement &&
      (node.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(node.tagName))
    );
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
    if (event.key === 'i' || event.key === 'I') {
      event.preventDefault();
      inspect.toggle();
    } else if (event.key === 'Escape' && inspect.on.value) {
      event.preventDefault();
      inspect.set(false);
    }
  }

  const LISTENERS = [
    ['pointermove', onPointerMove],
    ['click', onClick],
    ['focusin', onFocusIn],
    ['scroll', refresh],
  ] as const;

  function listen(on: boolean): void {
    for (const [type, handler] of LISTENERS) {
      if (on) document.addEventListener(type, handler as EventListener, { capture: true });
      else document.removeEventListener(type, handler as EventListener, { capture: true });
    }
    if (on) window.addEventListener('resize', refresh);
    else window.removeEventListener('resize', refresh);
  }

  watch(
    () => inspect.on.value,
    on => {
      listen(on);
      if (on) return;
      pinned.value = false;
      select(null);
    },
  );

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown);
    listen(false);
    cancelAnimationFrame(frame);
    inspect.set(false);
  });

  /** Only a path in the repository has a page on GitHub. */
  const sourceUrl = computed(() => {
    const src = target.value?.src ?? '';
    return src.includes('/') && !src.includes(':') ? `${site.repo}/blob/main/${src}` : null;
  });

  function run(): void {
    const cmd = target.value?.cmd;
    if (!cmd) return;
    inspect.set(false);
    bus.run(cmd);
  }
</script>

<template>
  <div
    v-if="inspect.on.value"
    class="inspect"
  >
    <div
      v-if="target"
      class="inspect-box"
      :class="{ 'inspect-box--pinned': pinned }"
      :style="target.box"
      aria-hidden="true"
    >
      <span class="inspect-box__tag"><b>{{ target.name }}</b> {{ target.size }}</span>
    </div>
    <aside
      class="inspect-panel"
      aria-label="Inspector"
    >
      <div class="inspect-panel__bar">
        <span class="label"
          ><span
            class="status-dot"
            aria-hidden="true"
          />
          {{ pinned ? 'Inspect · pinned' : 'Inspect' }}</span
        >
        <button
          type="button"
          class="inspect-panel__close"
          @click="inspect.set(false)"
        >
          <kbd>Esc</kbd><span class="visually-hidden"> Leave inspect mode</span>
        </button>
      </div>
      <dl v-if="target">
        <div>
          <dt>element</dt>
          <dd>{{ target.name }} · {{ target.size }}</dd>
        </div>
        <div>
          <dt>source</dt>
          <dd>
            <a
              v-if="sourceUrl"
              :href="sourceUrl"
              target="_blank"
              rel="noopener"
              :aria-label="`${COPY.inspect.source}: ${target.src}`"
              >{{ target.src }} ↗</a
            >
            <template v-else>{{ target.src }}</template>
          </dd>
        </div>
        <div v-if="target.cmd">
          <dt>command</dt>
          <dd>
            <code>$ {{ target.cmd }}</code>
          </dd>
        </div>
      </dl>
      <p
        v-else
        class="inspect-panel__hint"
      >
        Point at a block to see its content file. Click to pin it.
      </p>
      <div
        v-if="target?.cmd"
        class="inspect-panel__actions"
      >
        <button
          type="button"
          class="btn"
          @click="run"
        >
          {{ COPY.inspect.run }}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          @click="copy(target.cmd)"
        >
          {{ copied ? 'Copied' : COPY.inspect.copy }}
        </button>
      </div>
    </aside>
  </div>
  <p
    class="visually-hidden"
    role="status"
  >
    {{ inspect.on.value ? COPY.inspect.on : '' }}
  </p>
</template>

<style scoped>
  .inspect-box {
    position: fixed;
    z-index: var(--z-inspect);
    border: 1px solid var(--cold);
    background: color-mix(in srgb, var(--cold) 12%, transparent);
    pointer-events: none;
    transition:
      top var(--dur-fast) var(--ease),
      left var(--dur-fast) var(--ease),
      width var(--dur-fast) var(--ease),
      height var(--dur-fast) var(--ease);
  }

  .inspect-box--pinned {
    border-width: 2px;
    transition: none;
  }

  .inspect-box__tag {
    position: absolute;
    left: -1px;
    bottom: 100%;
    padding: 3px 7px;
    background: var(--cold);
    color: var(--on-accent);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    line-height: 1.4;
    white-space: nowrap;
  }

  .inspect-box__tag b {
    font-weight: 700;
  }

  .inspect-panel {
    --heat: 0;
    position: fixed;
    z-index: calc(var(--z-inspect) + 1);
    left: 16px;
    bottom: 16px;
    width: min(400px, calc(100vw - 32px));
    padding: 12px 14px 14px;
    border: 1px solid var(--cold);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
    box-shadow: var(--shadow-lg);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    animation: inspect-in var(--dur) var(--ease-out);
  }

  .inspect-panel__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .inspect-panel__bar .label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--cold);
  }

  .inspect-panel__close {
    padding: 4px;
    border: 0;
    background: none;
    cursor: pointer;
  }

  dl {
    display: grid;
    gap: 6px;
    margin: 0;
  }

  dl > div {
    display: grid;
    grid-template-columns: 68px minmax(0, 1fr);
    gap: 10px;
  }

  dt {
    color: var(--fg-dim);
  }

  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  dd code {
    font-size: inherit;
  }

  .inspect-panel__hint {
    margin: 0;
    color: var(--fg-dim);
    line-height: 1.6;
  }

  .inspect-panel__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  .inspect-panel__actions .btn {
    min-height: 36px;
    padding: 0.4rem 0.8rem;
    font-size: var(--text-2xs);
  }

  @keyframes inspect-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .inspect-panel {
      animation: none;
    }

    .inspect-box {
      transition: none;
    }
  }
</style>
