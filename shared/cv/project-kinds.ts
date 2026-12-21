export interface ProjectKind {
  id: string;
  label: string;
  count: number;
}

/** `Case study, freelance` is a case study: the part after the comma is a note. */
function baseKind(kind: string): string {
  return kind.split(',')[0]!.trim();
}

function kindId(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/**
 * The kinds of project in a list, each with how many projects have it.
 * The order is the order in which the kinds first appear.
 */
export function projectKinds(kinds: readonly string[]): ProjectKind[] {
  const found = new Map<string, ProjectKind>();
  for (const kind of kinds) {
    const label = baseKind(kind);
    const id = kindId(label);
    const entry = found.get(id);
    if (entry) entry.count += 1;
    else found.set(id, { id, label, count: 1 });
  }
  return [...found.values()];
}
