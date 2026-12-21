import type { AgentCv, AgentToolContext } from '#shared/agents/tools';
import { callAgentTool, listAgentTools } from '#shared/agents/tools';

/**
 * WebMCP: a page gives its tools to the agent of the browser. The tools here are the ones
 * that the MCP endpoint of the site serves, from the same registry. They only read.
 */
interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean };
  execute: (input: unknown) => Promise<{ content: { type: 'text'; text: string }[] }>;
}

interface ModelContext {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown;
}

export interface WebMcpState {
  /** Null until the page has looked for the API. */
  supported: boolean | null;
  /** The number of tools that the page registered. */
  tools: number;
}

/** The API moved from the navigator to the document between drafts. Both are checked. */
function modelContext(): ModelContext | undefined {
  const hosts = [document, navigator] as unknown as { modelContext?: ModelContext }[];
  return hosts.map(host => host.modelContext).find(context => context?.registerTool);
}

let controller: AbortController | undefined;

/** The public part of the résumé and the address of the site, as the tools read them. */
export function useAgentContext(): AgentToolContext {
  const { profile, about, experience, projects, skills, education } = useCv();
  const cv: AgentCv = { profile, about, experience, projects, skills, education };
  return { cv, siteUrl: useRuntimeConfig().public.siteUrl };
}

export function useWebMcpState() {
  return useState<WebMcpState>('webmcp', () => ({ supported: null, tools: 0 }));
}

/** Registers the tools one time for the life of the app. */
export function useWebMcp(): void {
  const state = useWebMcpState();
  const context = useAgentContext();

  onMounted(async () => {
    if (controller) return;
    const api = modelContext();
    if (!api) {
      state.value = { supported: false, tools: 0 };
      return;
    }
    controller = new AbortController();
    let tools = 0;
    for (const tool of listAgentTools()) {
      try {
        await api.registerTool(
          {
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema,
            annotations: { readOnlyHint: true },
            execute: async input => {
              const result = callAgentTool(tool.name, input, context);
              const text = result.ok ? JSON.stringify(result.data, null, 2) : result.error;
              return { content: [{ type: 'text', text }] };
            },
          },
          { signal: controller.signal },
        );
        tools++;
      } catch {
        // A browser can refuse a tool, for example a name that is taken. The others stay.
      }
    }
    state.value = { supported: true, tools };
  });
}
