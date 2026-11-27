import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type {
  ComponentDocsExample,
  ComponentDocsMatchType,
  ComponentDocsPayload,
} from '../contracts/component-docs.js';
import { createToolError } from '../error-contract.js';
import type {
  CanonicalComponentGroup,
  CanonicalStorybookEntry,
  StorybookSourceEndpoint,
} from '../compass-schema.js';
import { isRecord } from '../utils/is-record.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { toTextAndStructured } from './json-response.js';
import { getComponentDocsOutputSchema } from './output-schema.js';
import type { ToolDefinition } from './types.js';

export const getComponentDocsToolDefinition: ToolDefinition = {
  name: 'get_component_docs',
  description:
    'Returns compact metadata-derived component guidance, availability, ids, examples metadata, and usage caveats for a component, story id, or docs id.',
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description:
          'Component identifier to resolve. Accepts normalized componentPath/title, story id, or docs id.',
      },
      includeExamples: {
        type: 'boolean',
        description:
          'When true (default), include available story/example metadata. Does not fetch rendered docs or source code.',
      },
    },
    required: ['id'],
    additionalProperties: false,
  },
  outputSchema: getComponentDocsOutputSchema,
};

function parseGetComponentDocsArgs(
  rawArgs: unknown,
): { ok: true; id: string; includeExamples: boolean } | { ok: false; error: CallToolResult } {
  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'id is required and must be a non-empty string.'),
    };
  }

  const id = typeof rawArgs.id === 'string' ? rawArgs.id.trim() : '';
  if (id.length === 0) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'id is required and must be a non-empty string.'),
    };
  }

  const includeExamplesRaw = rawArgs.includeExamples;
  if (includeExamplesRaw !== undefined && typeof includeExamplesRaw !== 'boolean') {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'includeExamples must be a boolean when provided.'),
    };
  }

  return {
    ok: true,
    id,
    includeExamples: includeExamplesRaw ?? true,
  };
}

function findComponentById(
  components: CanonicalComponentGroup[],
  inputId: string,
): {
  component: CanonicalComponentGroup;
  matchType: ComponentDocsMatchType;
  matchedId: string;
} | null {
  const query = inputId.toLowerCase();

  for (const component of components) {
    if (component.componentPath.toLowerCase() === query) {
      return {
        component,
        matchType: 'componentPath',
        matchedId: component.componentPath,
      };
    }
  }

  for (const component of components) {
    if (component.title.toLowerCase() === query) {
      return {
        component,
        matchType: 'title',
        matchedId: component.title,
      };
    }
  }

  for (const component of components) {
    const storyId = component.storyIds.find((id) => id.toLowerCase() === query);
    if (storyId) {
      return {
        component,
        matchType: 'storyId',
        matchedId: storyId,
      };
    }
  }

  for (const component of components) {
    const docsId = component.docsIds.find((id) => id.toLowerCase() === query);
    if (docsId) {
      return {
        component,
        matchType: 'docsId',
        matchedId: docsId,
      };
    }
  }

  return null;
}

function buildComponentExamples(entries: CanonicalStorybookEntry[]): ComponentDocsExample[] {
  return entries
    .filter((entry) => entry.type === 'story')
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      type: entry.type,
      tags: entry.tags,
      importPath: entry.importPath,
      fileName: entry.fileName,
      hasStructuredArgs: entry.hasStructuredArgs,
      hasStructuredArgTypes: entry.hasStructuredArgTypes,
      sourceEndpoints: entry.sourceEndpoints,
    }));
}

function summarizeSourceEndpoints(entries: CanonicalStorybookEntry[]): {
  sourceEndpoints: StorybookSourceEndpoint[];
  fromIndexJson: boolean;
  fromStoriesJson: boolean;
} {
  const sourceEndpoints = [...new Set(entries.flatMap((entry) => entry.sourceEndpoints))].sort(
    (a, b) => a.localeCompare(b),
  );
  const fromIndexJson = sourceEndpoints.includes('index.json');
  const fromStoriesJson = sourceEndpoints.includes('stories.json');

  return {
    sourceEndpoints,
    fromIndexJson,
    fromStoriesJson,
  };
}

function buildUsageNotes(
  hasDocsEntry: boolean,
  hasStructuredDocsBody: boolean,
  hasStructuredArgs: boolean,
  hasStructuredArgTypes: boolean,
  source: { fromIndexJson: boolean; fromStoriesJson: boolean },
): string[] {
  const notes: string[] = [];

  if (!hasDocsEntry) {
    notes.push('No docs entry found in structured metadata for this component.');
  } else if (!hasStructuredDocsBody) {
    notes.push('Structured docs body unavailable in Storybook v1 metadata endpoints.');
  }

  if (!hasStructuredArgs) {
    notes.push('Structured args are unavailable for this component.');
  }

  if (!hasStructuredArgTypes) {
    notes.push('Structured argTypes are unavailable for this component.');
  }

  if (!source.fromStoriesJson) {
    notes.push('stories.json data is unavailable; examples and controls may be partial.');
  }

  if (!source.fromIndexJson) {
    notes.push('index.json data is unavailable; docs and entry classification may be partial.');
  }

  return notes;
}

/**
 * Resolves compact docs and metadata availability for a component identifier.
 */
export async function getComponentDocs(rawArgs: unknown): Promise<CallToolResult> {
  const parsedArgs = parseGetComponentDocsArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const match = findComponentById(catalog.value.components, parsedArgs.id);
  if (!match) {
    return createToolError('NO_RESULTS', `No component metadata found for id: ${parsedArgs.id}`, {
      id: parsedArgs.id,
    });
  }

  const componentEntries = catalog.value.entries.filter(
    (entry) => (entry.componentPath ?? entry.title) === match.component.componentPath,
  );

  const hasStructuredDocsBody = componentEntries.some((entry) => entry.hasStructuredDocsBody);
  const hasStructuredArgs = componentEntries.some((entry) => entry.hasStructuredArgs);
  const hasStructuredArgTypes = componentEntries.some((entry) => entry.hasStructuredArgTypes);
  const source = summarizeSourceEndpoints(componentEntries);

  const payload: ComponentDocsPayload = {
    query: {
      id: parsedArgs.id,
    },
    matched: {
      id: match.matchedId,
      matchType: match.matchType,
    },
    component: {
      componentPath: match.component.componentPath,
      title: match.component.title,
      storyIds: match.component.storyIds,
      docsIds: match.component.docsIds,
      tags: match.component.tags,
      importPaths: match.component.importPaths,
      fileNames: match.component.fileNames,
    },
    docsAvailability: {
      hasDocsEntry: match.component.hasDocsEntry,
      hasStructuredDocsBody,
    },
    argsAvailability: {
      hasStructuredArgs,
      hasStructuredArgTypes,
    },
    usageNotes: buildUsageNotes(
      match.component.hasDocsEntry,
      hasStructuredDocsBody,
      hasStructuredArgs,
      hasStructuredArgTypes,
      source,
    ),
    sourceMetadata: {
      fromIndexJson: source.fromIndexJson,
      fromStoriesJson: source.fromStoriesJson,
      sourceEndpoints: source.sourceEndpoints,
    },
  };

  if (parsedArgs.includeExamples) {
    payload.examples = buildComponentExamples(componentEntries);
  }

  addStaleMetadataToPayload(payload, catalog.cacheInfo);

  return toTextAndStructured(payload);
}
