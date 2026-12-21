/**
 * Inspect mode. Each block of the site names the content file it is rendered from.
 * With the mode on, a visitor points at a block and sees that file, the terminal
 * command that prints it, and its size on screen.
 */
export function useInspect() {
  const on = useState('inspect', () => false);

  function set(value: boolean): void {
    on.value = value;
    if (!import.meta.client) return;
    if (value) document.documentElement.dataset.inspect = '';
    else delete document.documentElement.dataset.inspect;
  }

  return { on: readonly(on), set, toggle: () => set(!on.value) };
}
