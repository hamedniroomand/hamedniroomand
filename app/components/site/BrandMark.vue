<template>
  <!-- Two spans on one time axis: the long one is before, the short one is after. -->
  <svg
    class="brand-mark"
    viewBox="0 0 32 32"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      class="brand-mark__before"
      x="3"
      y="7"
      width="26"
      height="7"
      rx="1"
    />
    <rect
      class="brand-mark__after"
      x="3"
      y="18"
      width="9"
      height="7"
      rx="1"
    />
  </svg>
</template>

<style scoped>
  .brand-mark {
    flex-shrink: 0;
  }

  .brand-mark__before {
    fill: var(--hot);
  }

  .brand-mark__after {
    fill: var(--cold);
  }

  /* The long span runs once when the page opens. */
  @media (prefers-reduced-motion: no-preference) {
    .brand-mark__before {
      transform-origin: 3px 0;
      animation: mark-run 900ms var(--ease-out) both;
    }

    .brand-mark__after {
      transform-origin: 3px 0;
      animation: mark-run 320ms var(--ease-out) 620ms both;
    }
  }

  @keyframes mark-run {
    from {
      transform: scaleX(0);
    }
  }
</style>
