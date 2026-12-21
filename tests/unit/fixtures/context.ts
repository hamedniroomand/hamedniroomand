import type { NavigateIntent, PanelTarget } from '#shared/cv/panel-target';
import { buildTree, HOME } from '~/terminal/fs/build-tree';
import { Vfs } from '~/terminal/fs/vfs';
import type { ShellDeps } from '~/terminal/shell/executor';
import { Shell } from '~/terminal/shell/executor';
import { createRegistry } from '~/terminal/shell/registry';
import type { Command, CompletionContext, OutputLine } from '~/terminal/types';

import { fixtureCv } from './cv';
import { joinLines } from './output';

export interface ShellCalls {
  navigate: PanelTarget[];
  /** The intent of each navigation, in the same order. A command that names none reads. */
  intents: NavigateIntent[];
  toggled: number;
  revealed: number;
  apps: number;
  opened: string[];
  downloads: string[];
  modals: string[];
  cleared: number;
  themes: string[];
}

function emptyCalls(): ShellCalls {
  return {
    navigate: [],
    intents: [],
    toggled: 0,
    revealed: 0,
    apps: 0,
    opened: [],
    downloads: [],
    modals: [],
    cleared: 0,
    themes: [],
  };
}

export function makeShell(commands: Command[], overrides: Partial<ShellDeps> = {}) {
  const lines: OutputLine[] = [];
  const calls = emptyCalls();
  const history: string[] = [];
  let id = 0;

  const deps: ShellDeps = {
    fs: new Vfs(buildTree(fixtureCv), { home: HOME }),
    registry: createRegistry(commands),
    cv: fixtureCv,
    env: {
      user: 'hamed',
      host: 'hamed.sh',
      lang: 'en',
      theme: 'dark',
      siteUrl: 'https://hamed.test',
    },
    sink: line => lines.push(line),
    nextId: () => ++id,
    panel: {
      navigate: (target, intent = 'read') => {
        calls.navigate.push(target);
        calls.intents.push(intent);
      },
      toggle: () => calls.toggled++,
      reveal: () => calls.revealed++,
    },
    theme: { set: name => calls.themes.push(name) },
    ui: {
      clear: () => calls.cleared++,
      openApp: async () => {
        calls.apps++;
      },
      openModal: async kind => {
        calls.modals.push(kind);
      },
      openUrl: url => calls.opened.push(url),
      download: url => calls.downloads.push(url),
    },
    history,
    ...overrides,
  };
  const shell = new Shell(deps);
  const completion: CompletionContext = { fs: deps.fs, registry: deps.registry, cv: deps.cv };

  return {
    shell,
    exec: (line: string) => shell.exec(line),
    lines,
    text: () => joinLines(lines),
    calls,
    history,
    deps,
    completion,
  };
}
