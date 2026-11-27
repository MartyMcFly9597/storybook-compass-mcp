import { describe, expect, it } from 'vitest';
import { ErrorCode, McpError, type GetPromptRequest } from '@modelcontextprotocol/sdk/types.js';
import {
  USE_COMPASS_COMPONENTS_PROMPT_NAME,
  getPromptHandler,
  listPromptsHandler,
} from '../src/prompts/index.js';

function makeGetPromptRequest(args?: Record<string, string>): GetPromptRequest {
  return {
    method: 'prompts/get',
    params: {
      name: USE_COMPASS_COMPONENTS_PROMPT_NAME,
      ...(args ? { arguments: args } : {}),
    },
  };
}

describe('prompt handlers', () => {
  it('includes use_compass_components in prompt listing', () => {
    const result = listPromptsHandler();
    const promptNames = result.prompts.map((prompt) => prompt.name);

    expect(promptNames).toContain(USE_COMPASS_COMPONENTS_PROMPT_NAME);
  });

  it('returns useful prompt metadata with name and description', () => {
    const result = listPromptsHandler();
    const prompt = result.prompts.find(
      (entry) => entry.name === USE_COMPASS_COMPONENTS_PROMPT_NAME,
    );

    expect(prompt).toBeDefined();
    expect(prompt?.name).toBe(USE_COMPASS_COMPONENTS_PROMPT_NAME);
    expect(prompt?.description).toContain('Compass components');
  });

  it('returns prompt messages/content for retrieval', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());

    expect(result.description).toContain('Compass components');
    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]).toMatchObject({
      role: 'user',
      content: {
        type: 'text',
      },
    });
  });

  it('omits task section when task argument is missing', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).not.toContain('Task focus:');
  });

  it('references required tools and resource in prompt content', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).toContain('recommend_component');
    expect(text).toContain('search_components');
    expect(text).toContain('get_component_docs');
    expect(text).toContain('compass://components');
  });

  it('tells assistants not to invent Compass components', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).toContain('Do not invent Compass components');
    expect(text).toContain('If no Compass match is found, state that clearly');
  });

  it('includes framework adaptation guidance for non-Angular implementation work', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).toContain('Storybook examples may target a different framework');
    expect(text).toContain('When frameworks differ');
    expect(text).toContain('Do not copy framework-specific syntax blindly');
  });

  it('sets metadata-only expectations and deferred deep-inspection guidance', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    ).toLowerCase();

    expect(text).toContain('metadata-derived usage guidance');
    expect(text).toContain('deeper docs/source inspection is not available');
    expect(text).toContain('deferred unless added later under explicit guardrails');
  });

  it('avoids project background or private context references', async () => {
    const result = await getPromptHandler(makeGetPromptRequest());
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).not.toContain('storybook-compass-mcp');
    expect(text).not.toContain('issue #');
    expect(text).not.toContain('private context');
    expect(text).not.toContain('internal project background');
  });

  it('accepts an optional task argument', async () => {
    const result = await getPromptHandler(
      makeGetPromptRequest({ task: 'Build a booking form panel' }),
    );
    const text = String(
      result.messages[0]?.content.type === 'text' && result.messages[0]?.content.text,
    );

    expect(text).toContain('Task focus: Build a booking form panel');
  });

  it('returns InvalidParams for non-string task argument values', async () => {
    const invalidRequest = {
      method: 'prompts/get',
      params: {
        name: USE_COMPASS_COMPONENTS_PROMPT_NAME,
        arguments: {
          task: 123,
        },
      },
    } as unknown as GetPromptRequest;

    try {
      await getPromptHandler(invalidRequest);
      expect.fail('Expected getPromptHandler to throw for non-string task argument');
    } catch (error) {
      expect(error).toBeInstanceOf(McpError);
      expect(error).toHaveProperty('code', ErrorCode.InvalidParams);
    }
  });
});
