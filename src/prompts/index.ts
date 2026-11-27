import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import type {
  GetPromptRequest,
  GetPromptResult,
  ListPromptsResult,
  Prompt,
} from '@modelcontextprotocol/sdk/types.js';

export const USE_COMPASS_COMPONENTS_PROMPT_NAME = 'use_compass_components';

const USE_COMPASS_COMPONENTS_PROMPT_DESCRIPTION =
  'Guide coding assistants to choose and inspect Compass components before implementing UI.';

const PROMPTS: Prompt[] = [
  {
    name: USE_COMPASS_COMPONENTS_PROMPT_NAME,
    title: 'Use Compass components',
    description: USE_COMPASS_COMPONENTS_PROMPT_DESCRIPTION,
    arguments: [
      {
        name: 'task',
        description: 'Optional plain-language task context to focus component selection guidance.',
        required: false,
      },
    ],
  },
];

function parseTaskArgument(request: GetPromptRequest): string | undefined {
  const argumentsRecord = request.params.arguments as Record<string, unknown> | undefined;
  const taskValue = argumentsRecord?.task;

  if (taskValue === undefined) {
    return undefined;
  }

  if (typeof taskValue !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, 'Prompt argument "task" must be a string.');
  }

  return taskValue;
}

function buildUseCompassComponentsPromptText(task?: string): string {
  const normalizedTask = task?.trim();
  const taskSection = normalizedTask ? `Task focus: ${normalizedTask}\n\n` : '';

  return `${taskSection}Use Compass components as the default UI choice before external UI libraries.

- Use recommend_component for plain-language UI needs.
- Use search_components when component names, paths, or tags are already known.
- Use get_component_docs before implementation to confirm metadata-derived usage guidance and availability.
- Use compass://components as the index resource when you need a quick component inventory.
- Storybook examples may target a different framework than your application.
- When frameworks differ, use Compass metadata as design and pattern guidance unless a compatible package exists.
- Do not copy framework-specific syntax blindly.
- Do not invent Compass components that are not returned by Compass tools/resources.
- If no Compass match is found, state that clearly and explain the gap.
- Do not choose unsupported external UI components unless the user explicitly asks for them.
- For UX/design tasks, return plain-language candidates, confidence, and gaps.
- Keep implementation decisions grounded in returned Compass metadata.
- Rich structured docs body may be unavailable in v1, so rely on available compact metadata and docs summaries.
- Deeper docs/source inspection is not available in the current version and is deferred unless added later under explicit guardrails.`;
}

/**
 * Lists prompt definitions exposed by this MCP server.
 */
export function listPromptsHandler(): ListPromptsResult {
  return {
    prompts: PROMPTS,
  };
}

/**
 * Resolves a prompt by name and returns generated prompt messages.
 */
export async function getPromptHandler(request: GetPromptRequest): Promise<GetPromptResult> {
  if (request.params.name !== USE_COMPASS_COMPONENTS_PROMPT_NAME) {
    throw new McpError(ErrorCode.InvalidParams, `Prompt ${request.params.name} not found`);
  }

  return {
    description: USE_COMPASS_COMPONENTS_PROMPT_DESCRIPTION,
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: buildUseCompassComponentsPromptText(parseTaskArgument(request)),
        },
      },
    ],
  };
}
