/** What the browser measured on this visit. A value is null until the browser reports it. */
export interface Vitals {
  /** Time to the first byte of the page, in milliseconds. */
  ttfb: number | null;
  /** First Contentful Paint, in milliseconds. */
  fcp: number | null;
  /** Largest Contentful Paint, in milliseconds. */
  lcp: number | null;
  /** Cumulative Layout Shift, a score without a unit. */
  cls: number | null;
  /** Interaction to Next Paint, in milliseconds. It needs one interaction. */
  inp: number | null;
  /** The time at which the page became interactive, in milliseconds. */
  hydrated: number | null;
  /** Bytes that crossed the network for this page. A cached file costs nothing. */
  bytes: number | null;
  /** False in a browser without the Performance APIs. */
  supported: boolean;
}

const EMPTY: Vitals = {
  ttfb: null,
  fcp: null,
  lcp: null,
  cls: null,
  inp: null,
  hydrated: null,
  bytes: null,
  supported: true,
};

let started = false;

function observe(type: string, onEntry: (entry: PerformanceEntry) => void): void {
  try {
    const observer = new PerformanceObserver(list => list.getEntries().forEach(onEntry));
    observer.observe({ type, buffered: true });
  } catch {
    // The browser does not report this entry type. The value stays empty.
  }
}

/** Reads the real numbers of this page load. Every caller shares one set of observers. */
export function useVitals() {
  const vitals = useState<Vitals>('vitals', () => ({ ...EMPTY }));

  function start(): void {
    if (started) return;
    started = true;
    const state = vitals.value;
    if (typeof PerformanceObserver === 'undefined') {
      state.supported = false;
      return;
    }
    state.hydrated = performance.now();
    const [navigation] = performance.getEntriesByType('navigation');
    if (navigation) state.ttfb = navigation.responseStart;

    observe('paint', entry => {
      if (entry.name === 'first-contentful-paint') state.fcp = entry.startTime;
    });
    observe('largest-contentful-paint', entry => {
      state.lcp = entry.startTime;
    });

    let bytes = navigation ? navigation.transferSize : 0;
    state.bytes = bytes;
    observe('resource', entry => {
      bytes += (entry as PerformanceResourceTiming).transferSize;
      state.bytes = bytes;
    });

    // The library applies the rules for layout shift windows and for slow interactions.
    const load = async (): Promise<void> => {
      const { onCLS, onINP, onLCP } = await import('web-vitals');
      const all = { reportAllChanges: true };
      onCLS(metric => (state.cls = metric.value), all);
      onINP(metric => (state.inp = metric.value), all);
      onLCP(metric => (state.lcp = metric.value), all);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(() => void load());
    else setTimeout(() => void load(), 200);
  }

  onMounted(start);
  return vitals;
}

/** Milliseconds as text: `380 ms` under one second, `1.24 s` above it. */
export function formatMs(value: number): string {
  return value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(2)} s`;
}

/** Bytes as text in kilobytes, for example `184 kB`. */
export function formatKb(bytes: number): string {
  const kb = bytes / 1000;
  return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} kB`;
}
