<script setup lang="ts">
  import type { AgentToolDescriptor } from '#shared/agents/tools';
  import { listAgentTools } from '#shared/agents/tools';
  import { COPY } from '~/data/copy';
  import { AGENT_ENDPOINTS } from '~/data/formats';

  /**
   * The tools of the MCP endpoint, for a person to try. A call here is the request that
   * an agent sends: one JSON-RPC message to `/mcp`.
   */
  interface Field {
    name: string;
    required: boolean;
    options?: string[];
    hint: string;
  }

  const { experience, projects, skills } = useCv();
  const siteUrl = useRuntimeConfig().public.siteUrl;
  const tools = listAgentTools();

  /** Values a visitor can pick, so a first call needs no typing. */
  const SUGGESTIONS: Record<string, string[]> = {
    company: experience.map(entry => entry.slug),
    slug: projects.map(project => project.slug),
    category: skills.categories.map(category => category.id),
    query: ['Nuxt', 'team lead', 'MCP', 'performance'],
  };

  const selected = ref<AgentToolDescriptor>(tools[0]!);
  const values = reactive<Record<string, string>>({});
  const state = ref<'idle' | 'calling' | 'done' | 'failed'>('idle');
  const output = ref('');
  const meta = ref('');
  let calls = 0;

  function fieldsOf(tool: AgentToolDescriptor): Field[] {
    const schema = tool.inputSchema as {
      properties?: Record<string, { enum?: string[]; description?: string; type?: string }>;
      required?: string[];
    };
    return Object.entries(schema.properties ?? {})
      .filter(([, property]) => property.type !== 'number' && property.type !== 'integer')
      .map(([name, property]) => ({
        name,
        required: schema.required?.includes(name) ?? false,
        options: property.enum ?? SUGGESTIONS[name],
        hint: property.description ?? name,
      }));
  }

  const fields = computed(() => fieldsOf(selected.value));

  function select(tool: AgentToolDescriptor): void {
    selected.value = tool;
    for (const key of Object.keys(values)) delete values[key];
    // A required field starts with its first suggestion, so the call can run at once.
    for (const field of fieldsOf(tool))
      if (field.required && field.options?.[0]) values[field.name] = field.options[0];
    state.value = 'idle';
  }

  const message = computed(() => ({
    jsonrpc: '2.0',
    id: calls + 1,
    method: 'tools/call',
    params: {
      name: selected.value.name,
      arguments: Object.fromEntries(Object.entries(values).filter(([, value]) => value !== '')),
    },
  }));

  const curl = computed(
    () =>
      `curl -s ${siteUrl}${AGENT_ENDPOINTS.mcp} -H 'content-type: application/json' -d '${JSON.stringify(message.value)}'`,
  );

  /** The answer of a tool is JSON inside a text block. It reads better unwrapped. */
  function readable(payload: unknown): string {
    const result = (
      payload as { result?: { structuredContent?: unknown; content?: { text?: string }[] } }
    ).result;
    const text = result?.content?.[0]?.text;
    if (result?.structuredContent !== undefined)
      return JSON.stringify(result.structuredContent, null, 2);
    if (text === undefined) return JSON.stringify(payload, null, 2);
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  }

  async function call(): Promise<void> {
    state.value = 'calling';
    const body = JSON.stringify(message.value);
    const startedAt = performance.now();
    try {
      const response = await fetch(AGENT_ENDPOINTS.mcp, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body,
      });
      const text = await response.text();
      calls++;
      output.value = readable(JSON.parse(text));
      meta.value = `${response.status} · ${formatMs(performance.now() - startedAt)} · ${formatKb(text.length)}`;
      state.value = response.ok ? 'done' : 'failed';
    } catch {
      output.value = COPY.agents.console.failed;
      meta.value = '';
      state.value = 'failed';
    }
  }

  const { copy, copied } = useClipboard();
</script>

<template>
  <div class="console">
    <div class="console__bar">
      <span class="label">{{ COPY.agents.console.title }}</span>
      <code>POST {{ AGENT_ENDPOINTS.mcp }}</code>
    </div>
    <p class="console__hint">{{ COPY.agents.console.hint }}</p>

    <div
      class="console__tools"
      role="group"
      aria-label="Tools"
    >
      <button
        v-for="tool in tools"
        :key="tool.name"
        type="button"
        :aria-pressed="selected.name === tool.name"
        :title="tool.description"
        @click="select(tool)"
      >
        {{ tool.name }}
      </button>
    </div>

    <form
      class="console__form"
      @submit.prevent="call"
    >
      <p class="console__about">{{ selected.description }}</p>
      <label
        v-for="field in fields"
        :key="field.name"
        class="console__field"
      >
        <span
          >{{ field.name
          }}<span
            v-if="!field.required"
            class="muted"
          >
            (optional)</span
          ></span
        >
        <input
          v-model="values[field.name]"
          type="text"
          :list="field.options ? `console-${field.name}` : undefined"
          :required="field.required"
          :title="field.hint"
          autocomplete="off"
          spellcheck="false"
        />
        <datalist
          v-if="field.options"
          :id="`console-${field.name}`"
        >
          <option
            v-for="option in field.options"
            :key="option"
            :value="option"
          />
        </datalist>
      </label>
      <div class="console__actions">
        <button
          type="submit"
          class="btn"
          :disabled="state === 'calling'"
        >
          {{ COPY.agents.console.run }} {{ selected.name }}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          @click="copy(curl)"
        >
          {{ copied ? 'Copied' : 'Copy as curl' }}
        </button>
      </div>
    </form>

    <div
      class="console__output"
      :class="`console__output--${state}`"
      aria-live="polite"
    >
      <p class="console__meta">
        <span>response</span><span>{{ state === 'calling' ? 'calling…' : meta }}</span>
      </p>
      <pre
        v-if="state === 'done' || state === 'failed'"
        tabindex="0"
      ><code>{{ output }}</code></pre>
      <p
        v-else
        class="console__idle"
      >
        {{ COPY.agents.console.idle }}
      </p>
    </div>
  </div>
</template>

<style scoped>
  .console {
    overflow: hidden;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background: var(--bg);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .console__bar {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--bg-elev);
  }

  .console__bar code {
    color: var(--cold);
    font-size: inherit;
  }

  .console__hint {
    margin: 0;
    padding: 12px 14px 0;
    color: var(--fg-dim);
  }

  .console__tools {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 12px 14px;
  }

  .console__tools button {
    min-height: 30px;
    padding: 3px 9px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg-dim);
    font-size: inherit;
    cursor: pointer;
    transition:
      border-color var(--dur-fast) var(--ease),
      color var(--dur-fast) var(--ease);
  }

  .console__tools button:hover {
    border-color: var(--fg-dim);
    color: var(--fg);
  }

  .console__tools button[aria-pressed='true'] {
    border-color: var(--cold);
    background: color-mix(in srgb, var(--cold) 14%, transparent);
    color: var(--cold);
  }

  .console__form {
    display: grid;
    gap: 10px;
    padding: 0 14px 14px;
  }

  .console__about {
    margin: 0;
    color: var(--fg-dim);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    line-height: 1.5;
  }

  .console__field {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
  }

  .console__field input {
    min-height: 36px;
    padding: 6px 10px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background: var(--bg-elev);
    color: var(--fg);
    font: inherit;
  }

  .console__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .console__actions .btn {
    min-height: 38px;
    padding: 0.4rem 0.9rem;
    font-size: var(--text-2xs);
  }

  .console__output {
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg-elev) 50%, var(--bg));
  }

  .console__meta {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    margin: 0;
    padding: 8px 14px;
    border-bottom: 1px solid var(--border);
    color: var(--fg-dim);
    font-variant-numeric: tabular-nums;
  }

  .console__output--done .console__meta span:last-child {
    color: var(--cold);
  }

  .console__output--failed .console__meta span:last-child {
    color: var(--hot);
  }

  pre {
    max-height: 300px;
    margin: 0;
    padding: 12px 14px;
    overflow: auto;
    font-size: var(--text-2xs);
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  pre code {
    font-size: inherit;
  }

  .console__idle {
    margin: 0;
    padding: 18px 14px 22px;
    color: var(--fg-dim);
    line-height: 1.6;
  }

  @media (max-width: 520px) {
    .console__field {
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
    }
  }

  /* A finger needs a larger target than a mouse pointer does. */
  @media (pointer: coarse) {
    .console__tools button {
      min-height: 36px;
    }

    .console__actions .btn {
      min-height: 44px;
    }
  }
</style>
