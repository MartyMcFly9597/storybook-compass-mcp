import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type {
  DiscoveryComponent,
  DiscoveryMeta,
  ListComponentsPayload,
} from '../contracts/component-discovery.js';
import { createToolError } from '../error-contract.js';
import type { CanonicalComponentGroup, CanonicalStorybookEntry } from '../compass-schema.js';
import { isRecord } from '../utils/is-record.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { toText } from './json-response.js';
import type { ToolDefinition } from './types.js';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 50;
const MAX_RESPONSE_BYTES = 10 * 1024;

export const listComponentsToolDefinition: ToolDefinition = {
  name: 'list_components',
  description: 'Lists Compass components from normalized Storybook metadata.',
  inputSchema: {
    type: 'object',
    properties: {
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 50,
        description: `Maximum components to return. Defaults to ${DEFAULT_LIMIT} when omitted; capped at ${MAX_LIMIT}.`,
      },
    },
    additionalProperties: false,
  },
};

export const searchComponentsToolDefinition: ToolDefinition = {
  name: 'search_components',
  description: 'Searches Compass components by path, ids, tags, import paths, and entry names.',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description:
          'Free-text search query matched across component path/title, story/docs ids, tags, import paths, and entry names.',
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 50,
        description: `Maximum search results to return. Defaults to ${DEFAULT_LIMIT} when omitted; capped at ${MAX_LIMIT}.`,
      },
    },
    required: ['query'],
    additionalProperties: false,
  },
};

function parseLimit(
  rawArgs: unknown,
): { ok: true; value: number } | { ok: false; error: CallToolResult } {
  if (!isRecord(rawArgs) || rawArgs.limit === undefined) {
    return { ok: true, value: DEFAULT_LIMIT };
  }

  if (typeof rawArgs.limit !== 'number' || !Number.isInteger(rawArgs.limit)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'limit must be an integer between 1 and 50.'),
    };
  }

  if (rawArgs.limit < 1) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'limit must be at least 1.'),
    };
  }

  return { ok: true, value: Math.min(rawArgs.limit, MAX_LIMIT) };
}

function mapComponent(component: CanonicalComponentGroup): DiscoveryComponent {
  return {
    id: component.componentPath,
    title: component.title,
    componentPath: component.componentPath,
    storyIds: component.storyIds,
    docsIds: component.docsIds,
    tags: component.tags,
    importPaths: component.importPaths,
  };
}

function buildEntryNamesByComponent(entries: CanonicalStorybookEntry[]): Map<string, string[]> {
  const namesMap = new Map<string, Set<string>>();

  for (const entry of entries) {
    const key = entry.componentPath ?? entry.title;
    const existing = namesMap.get(key) ?? new Set<string>();
    if (entry.name.trim().length > 0) {
      existing.add(entry.name);
    }
    namesMap.set(key, existing);
  }

  return new Map([...namesMap.entries()].map(([key, names]) => [key, [...names]]));
}

function applyResponseLimits(
  components: DiscoveryComponent[],
  limit: number,
  total: number,
): ListComponentsPayload;
function applyResponseLimits<TExtra extends Record<string, unknown>>(
  components: DiscoveryComponent[],
  limit: number,
  total: number,
  extra: TExtra,
): ListComponentsPayload & TExtra;
function applyResponseLimits<TExtra extends Record<string, unknown>>(
  components: DiscoveryComponent[],
  limit: number,
  total: number,
  extra?: TExtra,
): ListComponentsPayload & TExtra {
  let selected = components.slice(0, limit);

  const makePayload = (current: DiscoveryComponent[]): ListComponentsPayload & TExtra => {
    const omitted = Math.max(0, total - current.length);
    const meta: DiscoveryMeta = {
      limit,
      total,
      returned: current.length,
      truncated: omitted > 0,
      omitted,
    };

    const base: ListComponentsPayload = {
      components: current,
      meta,
    };

    return {
      ...base,
      ...(extra ?? ({} as TExtra)),
    };
  };

  let payload = makePayload(selected);
  while (JSON.stringify(payload).length > MAX_RESPONSE_BYTES && selected.length > 0) {
    selected = selected.slice(0, -1);
    payload = makePayload(selected);
  }

  return payload;
}

function matchesQuery(
  component: CanonicalComponentGroup,
  query: string,
  entryNames: string[],
): boolean {
  const fields = [
    component.componentPath,
    component.title,
    ...component.storyIds,
    ...component.docsIds,
    ...component.tags,
    ...component.importPaths,
    ...entryNames,
  ];

  return fields.some((field) => field.toLowerCase().includes(query));
}

/**
 * Lists components from normalized catalog metadata with size limits.
 */
export async function listComponents(rawArgs: unknown): Promise<CallToolResult> {
  const limit = parseLimit(rawArgs);
  if (!limit.ok) {
    return limit.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const mapped = catalog.value.components.map(mapComponent);
  const payload = applyResponseLimits(mapped, limit.value, mapped.length);
  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toText(payload);
}

/**
 * Searches component metadata fields by free-text query.
 */
export async function searchComponents(rawArgs: unknown): Promise<CallToolResult> {
  if (!isRecord(rawArgs)) {
    return createToolError('INVALID_INPUT', 'search_components requires arguments.');
  }

  const query = typeof rawArgs.query === 'string' ? rawArgs.query.trim() : '';
  if (query.length === 0) {
    return createToolError('INVALID_INPUT', 'query is required and must be a non-empty string.');
  }

  const limit = parseLimit(rawArgs);
  if (!limit.ok) {
    return limit.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const queryLower = query.toLowerCase();
  const entryNamesByComponent = buildEntryNamesByComponent(catalog.value.entries);
  const matches = catalog.value.components.filter((component) =>
    matchesQuery(component, queryLower, entryNamesByComponent.get(component.componentPath) ?? []),
  );

  const mapped = matches.map(mapComponent);
  const payload = applyResponseLimits(mapped, limit.value, mapped.length, { query });
  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toText(payload);
}
