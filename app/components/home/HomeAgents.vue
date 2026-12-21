<script setup lang="ts">
  import { COPY, fill } from '~/data/copy';
  import { AGENT_ENDPOINTS } from '~/data/formats';

  defineProps<{ num: string; heat: number }>();

  const { agents } = COPY;
  const webmcp = useWebMcpState();
  const siteUrl = useRuntimeConfig().public.siteUrl;

  const ENDPOINTS = [
    { id: 'mcp', name: 'MCP', path: AGENT_ENDPOINTS.mcp, text: agents.site.rows.mcp, link: false },
    {
      id: 'llms',
      name: 'llms.txt',
      path: AGENT_ENDPOINTS.llms,
      text: agents.site.rows.llms,
      link: true,
    },
    {
      id: 'text',
      name: 'Text',
      path: AGENT_ENDPOINTS.text,
      text: agents.site.rows.text,
      link: true,
    },
    {
      id: 'json',
      name: 'JSON',
      path: AGENT_ENDPOINTS.json,
      text: agents.site.rows.json,
      link: true,
    },
  ];

  /** The entry an MCP client needs to reach the endpoint. */
  const clientConfig = JSON.stringify(
    {
      mcpServers: { 'hamed-niroomand': { type: 'http', url: `${siteUrl}${AGENT_ENDPOINTS.mcp}` } },
    },
    null,
    2,
  );
  const { copy, copied } = useClipboard();
</script>

<template>
  <section
    id="agents"
    class="sec wrap"
    aria-labelledby="agents-title"
    data-tier="d"
    data-heat
    :style="{ '--heat': heat }"
  >
    <SectionHead
      :num="num"
      kicker="agents"
      title-id="agents-title"
      :title="agents.title"
      :intro="agents.intro"
    />

    <ol class="pieces">
      <li
        v-for="(piece, index) in agents.pieces"
        :key="piece.title"
        class="piece"
      >
        <span
          class="piece__index"
          aria-hidden="true"
          >R{{ index + 1 }}</span
        >
        <h3>
          <NuxtLink
            :to="piece.to"
            :aria-current="undefined"
            >{{ piece.title }}</NuxtLink
          >
        </h3>
        <p>{{ piece.body }}</p>
      </li>
    </ol>

    <CueTrace class="agents__trace" />

    <div class="speaks">
      <div class="speaks__copy">
        <h3 class="speaks__title">{{ agents.site.title }}</h3>
        <p class="speaks__intro">{{ agents.site.intro }}</p>

        <dl class="speaks__rows">
          <div
            v-for="endpoint in ENDPOINTS"
            :key="endpoint.id"
          >
            <dt>
              <a
                v-if="endpoint.link"
                :href="endpoint.path"
                >{{ endpoint.path }}</a
              >
              <code v-else>{{ endpoint.path }}</code>
            </dt>
            <dd>{{ endpoint.text }}</dd>
          </div>
          <div>
            <dt><code>WebMCP</code></dt>
            <dd>
              {{ agents.site.rows.webmcp }}
              <span
                class="speaks__chip"
                :data-on="webmcp.supported === true"
              >
                <span
                  class="status-dot"
                  aria-hidden="true"
                />
                <template v-if="webmcp.supported === true">{{
                  fill(agents.site.webmcpOn, { n: webmcp.tools })
                }}</template>
                <template v-else-if="webmcp.supported === false">{{
                  agents.site.webmcpOff
                }}</template>
                <template v-else>Looking for WebMCP…</template>
              </span>
            </dd>
          </div>
        </dl>

        <div
          class="speaks__config"
          data-tier="v"
        >
          <p class="label">
            Add it to an MCP client
            <button
              type="button"
              @click="copy(clientConfig)"
            >
              {{ copied ? 'Copied' : 'Copy' }}
            </button>
          </p>
          <pre><code>{{ clientConfig }}</code></pre>
        </div>
      </div>
      <ToolConsole />
    </div>

    <p class="agents__principle">{{ agents.principle }}</p>
  </section>
</template>

<style scoped>
  .pieces {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1px;
    margin: 0;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    overflow: hidden;
    background: var(--border);
    list-style: none;
  }

  .piece {
    position: relative;
    padding: var(--space-6);
    background: var(--bg);
    transition: background-color var(--dur) var(--ease);
  }

  .piece:hover {
    background: var(--bg-elev);
  }

  .piece__index {
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
  }

  .piece h3 {
    margin-top: var(--space-3);
    font-size: var(--display-sm);
    font-weight: 700;
    line-height: 1.05;
  }

  .piece h3 a {
    color: inherit;
    text-decoration: none;
  }

  .piece h3 a::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  .piece p {
    margin: var(--space-3) 0 0;
    color: var(--fg-dim);
    font-size: var(--text-sm);
    line-height: 1.55;
  }

  .agents__trace {
    margin-top: clamp(2rem, 1rem + 3vw, 3.5rem);
  }

  .speaks {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: clamp(1.5rem, 4vw, 4rem);
    align-items: start;
    margin-top: clamp(2.5rem, 1.5rem + 3vw, 4.5rem);
  }

  .speaks__title {
    font-size: var(--display-md);
    font-weight: 800;
    line-height: 0.95;
  }

  .speaks__intro {
    margin: var(--space-4) 0 0;
    color: var(--fg-dim);
    line-height: 1.6;
  }

  .speaks__rows {
    margin: var(--space-6) 0 0;
    border-top: 1px solid var(--border-strong);
  }

  .speaks__rows > div {
    display: grid;
    grid-template-columns: 6.5rem minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: 0.7rem;
    border-bottom: 1px solid var(--border);
  }

  .speaks__rows dt {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
  }

  .speaks__rows dt code {
    font-size: inherit;
  }

  .speaks__rows dd {
    margin: 0;
    color: var(--fg-dim);
    font-size: var(--text-sm);
    line-height: 1.5;
  }

  .speaks__chip {
    display: flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    margin-top: 8px;
    padding: 4px 10px;
    border: 1px solid var(--border);
    border-radius: 999px;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
  }

  .speaks__chip .status-dot {
    background: var(--fg-dim);
  }

  .speaks__chip[data-on='true'] {
    border-color: var(--cold);
    color: var(--cold);
  }

  .speaks__chip[data-on='true'] .status-dot {
    background: var(--cold);
  }

  .speaks__config {
    margin-top: var(--space-6);
  }

  .speaks__config .label {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .speaks__config button {
    padding: 2px 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg-dim);
    font-size: var(--text-3xs);
    cursor: pointer;
  }

  .speaks__config button:hover {
    border-color: var(--fg-dim);
    color: var(--fg);
  }

  .speaks__config pre {
    margin: var(--space-2) 0 0;
    padding: var(--space-3);
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--bg-elev);
    font-size: var(--text-2xs);
    line-height: 1.6;
  }

  .agents__principle {
    max-width: 30ch;
    margin: clamp(2.5rem, 1.5rem + 3vw, 4.5rem) 0 0;
    font-family: var(--font-display);
    font-size: var(--display-md);
    font-stretch: var(--display-narrow);
    font-weight: 700;
    letter-spacing: var(--tracking-display);
    line-height: 1;
    text-wrap: balance;
  }

  @media (max-width: 1000px) {
    .pieces {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .speaks {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 520px) {
    .pieces {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
