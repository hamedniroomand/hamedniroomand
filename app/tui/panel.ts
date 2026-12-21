import type { PanelTarget } from '#shared/cv/panel-target';

import type { AppContext } from './types';

/**
 * Shows a section beside the terminal and tells the visitor how to read the raw text in
 * the shell. The résumé shell shows it in the panel, and the public site on the page.
 */
export function openInPanel(
  ctx: AppContext,
  label: string,
  target: PanelTarget,
  rawCommand: string,
): void {
  ctx.view.print(`Opened ${label}.`);
  ctx.view.print(`Raw text: ${rawCommand}`, 'dim');
  ctx.panel.reveal();
  ctx.panel.navigate(target);
}
