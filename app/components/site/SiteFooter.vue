<script setup lang="ts">
  import { githubUrl, mailtoUrl } from '#shared/cv/links';
  import { DOTFILES_INDEX } from '#shared/cv/panel-target';
  import { COPY } from '~/data/copy';
  import { RESUME_FORMATS } from '~/data/formats';

  /** Yerevan has no daylight saving time, so its offset is always four hours. */
  const YEREVAN_ZONE = 'Asia/Yerevan';

  const { site } = useAppConfig();
  const { profile } = useCv();
  const vitals = useVitals();

  const elsewhere = [
    { to: mailtoUrl(profile.links.email), label: 'Email', external: false },
    { to: profile.links.linkedin, label: 'LinkedIn', external: true },
    { to: githubUrl(profile.links.github), label: 'GitHub', external: true },
  ];
  const pages = [
    { to: DOTFILES_INDEX, label: 'Workbench', external: false },
    { to: '/colophon', label: 'Colophon', external: false },
    { to: site.repo, label: 'Source', external: true },
  ];

  const clock = ref('');
  let timer: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone: YEREVAN_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const tick = (): void => {
      clock.value = format.format(new Date());
    };
    tick();
    timer = setInterval(tick, 1000);
  });
  onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <footer
    class="site-footer"
    data-heat
  >
    <div class="wrap">
      <div class="footer-top">
        <p class="footer-tagline">{{ COPY.footer.tagline }}</p>
        <p
          class="footer-ledger"
          data-src="browser:PerformanceResourceTiming"
        >
          <template v-if="vitals.bytes !== null">
            {{ COPY.footer.ledgerLead }}
            <b>{{ formatKb(vitals.bytes) }}</b>
            {{ COPY.footer.ledgerTail }}
          </template>
          <noscript>{{ COPY.footer.ledgerNoJs }}</noscript>
        </p>
      </div>

      <div class="footer-grid">
        <nav :aria-label="COPY.footer.formats">
          <p class="label">{{ COPY.footer.formats }}</p>
          <ul class="footer-formats">
            <li
              v-for="format in RESUME_FORMATS"
              :key="format.id"
            >
              <NuxtLink
                v-if="format.page"
                :to="format.to"
                >{{ format.label }}</NuxtLink
              >
              <a
                v-else
                :href="format.to"
                :download="format.download"
                >{{ format.label }}</a
              >
            </li>
          </ul>
        </nav>
        <nav aria-label="Elsewhere">
          <p class="label">Elsewhere</p>
          <ul>
            <li
              v-for="item in elsewhere"
              :key="item.label"
            >
              <a
                :href="item.to"
                :target="item.external ? '_blank' : undefined"
                :rel="item.external ? 'noopener' : undefined"
                >{{ item.label }}</a
              >
            </li>
          </ul>
        </nav>
        <nav aria-label="About this site">
          <p class="label">This site</p>
          <ul>
            <li
              v-for="item in pages"
              :key="item.label"
            >
              <NuxtLink
                :to="item.to"
                :target="item.external ? '_blank' : undefined"
                :rel="item.external ? 'noopener' : undefined"
                >{{ item.label }}</NuxtLink
              >
            </li>
          </ul>
        </nav>
        <div>
          <p class="label">{{ profile.location.city }} · {{ profile.location.tz }}</p>
          <p class="footer-clock">
            <span v-if="clock">{{ clock }}</span>
            <span
              v-else
              class="muted"
              >--:--:--</span
            >
          </p>
        </div>
      </div>

      <!-- The mark at full width: the long span is before, the short span is after. -->
      <div
        class="footer-bars"
        aria-hidden="true"
      >
        <span class="footer-bars__before"><i>before</i></span>
        <span class="footer-bars__after"><i>after</i></span>
      </div>

      <p class="footer-legal">
        <span>© {{ new Date().getFullYear() }} {{ profile.name }}</span>
        <span>Built, measured and kept small in {{ profile.location.city }}.</span>
      </p>
    </div>
  </footer>
</template>

<style scoped>
  .footer-top {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: var(--space-8);
    align-items: end;
    padding-block: clamp(2.5rem, 1.5rem + 4vw, 5rem) var(--space-12);
  }

  .footer-tagline {
    max-width: 14ch;
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--display-md);
    font-stretch: var(--display-narrow);
    font-weight: 800;
    letter-spacing: var(--tracking-display);
    line-height: 0.95;
  }

  .footer-ledger {
    max-width: 38ch;
    margin: 0;
    justify-self: end;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    line-height: 1.7;
  }

  .footer-ledger b {
    color: var(--cold);
    font-weight: 600;
  }

  .footer-grid {
    display: grid;
    grid-template-columns: 1.6fr 1fr 1fr 1fr;
    gap: var(--space-8);
    padding-block: var(--space-8);
    border-top: 1px solid var(--border);
  }

  ul {
    display: grid;
    gap: 6px;
    margin: var(--space-3) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-sm);
  }

  .footer-formats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .footer-formats a {
    display: block;
    padding: 4px 10px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .footer-formats a:hover {
    border-color: var(--cold);
    color: var(--cold);
  }

  a {
    color: var(--fg);
    text-decoration: none;
    transition: color var(--dur-fast) var(--ease);
  }

  a:hover {
    color: var(--cold);
  }

  .footer-clock {
    margin: var(--space-3) 0 0;
    font-family: var(--font-mono);
    font-size: var(--text-lg);
    font-variant-numeric: tabular-nums;
  }

  .footer-bars {
    display: grid;
    gap: clamp(6px, 1vw, 12px);
    padding-block: var(--space-8) var(--space-6);
  }

  .footer-bars span {
    display: flex;
    align-items: center;
    height: clamp(28px, 5vw, 64px);
    padding-inline: clamp(8px, 1.2vw, 16px);
    border-radius: var(--radius);
    color: var(--on-accent);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-weight: 600;
  }

  .footer-bars i {
    font-style: normal;
  }

  .footer-bars__before {
    background: var(--hot);
  }

  /* 1.0 s beside 8.5 s: the measured result, to scale. */
  .footer-bars__after {
    width: calc(100% * 1 / 8.5);
    min-width: 72px;
    background: var(--cold);
  }

  /*
   * The bars run while the footer enters the screen. The footer is the last thing on a
   * page, so its own entry is the only range that always ends: a bar is full when the
   * page is at its end.
   */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .site-footer {
        view-timeline: --footer block;
      }

      .footer-bars span {
        animation: bar-run linear both;
        animation-timeline: --footer;
        animation-range: entry 30% entry 100%;
      }
    }
  }

  @keyframes bar-run {
    from {
      clip-path: inset(0 60% 0 0);
    }
    to {
      clip-path: inset(0);
    }
  }

  .footer-legal {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px var(--space-6);
    margin: 0;
    padding-block: var(--space-4) var(--space-8);
    border-top: 1px solid var(--border);
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  @media (max-width: 820px) {
    .footer-top {
      grid-template-columns: minmax(0, 1fr);
    }

    .footer-ledger {
      justify-self: start;
    }

    .footer-grid {
      grid-template-columns: 1fr 1fr;
    }

    .footer-grid > :first-child {
      grid-column: 1 / -1;
    }
  }
</style>
