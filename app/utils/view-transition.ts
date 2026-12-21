export interface Point {
  x: number;
  y: number;
}

export function canTransitionViews(): boolean {
  return (
    'startViewTransition' in document &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Applies a theme change as a circle that grows from the origin point. */
export function revealTheme(apply: () => void, origin?: Point): void {
  if (!canTransitionViews()) {
    apply();
    return;
  }
  const root = document.documentElement;
  root.style.setProperty('--reveal-x', origin ? `${origin.x}px` : '100%');
  root.style.setProperty('--reveal-y', origin ? `${origin.y}px` : '0px');
  root.dataset.transition = 'theme';
  const clear = (): void => {
    delete root.dataset.transition;
  };
  const transition = document.startViewTransition(apply);
  // The browser skips the animation when the tab is hidden. The theme still changes.
  void transition.ready.catch(clear);
  void transition.finished.then(clear, clear);
}

type ViewChange = () => void | Promise<void>;

/** Runs a change inside a view transition of one kind. Without view transitions it applies at once. */
function transitionView(kind: 'swap' | 'move', change: ViewChange): void {
  if (!canTransitionViews()) {
    void change();
    return;
  }
  const root = document.documentElement;
  root.dataset.transition = kind;
  const clear = (): void => {
    if (root.dataset.transition === kind) delete root.dataset.transition;
  };
  const transition = document.startViewTransition(change);
  void transition.ready.catch(clear);
  void transition.finished.then(clear, clear);
}

/**
 * Changes the page inside a cross-fade: a filter, a reading depth or a selected item.
 * The change may wait for the next render.
 */
export function swapView(change: ViewChange): void {
  transitionView('swap', change);
}

/**
 * Changes a list while each named item moves to its new place: a filter over a grid.
 * An item that leaves fades out, and the rest slide together.
 */
export function moveView(change: ViewChange): void {
  transitionView('move', change);
}

/** The shared name that moves a project picture from its card to its page. */
export function projectViewStyle(slug: string): { viewTransitionName: string } {
  return { viewTransitionName: `project-${slug}` };
}
