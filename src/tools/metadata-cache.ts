import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createToolError, type ErrorEnvelope } from '../error-contract.js';
import { loadStorybookMetadataCatalog } from '../storybook-metadata-client.js';
import type { CanonicalStorybookCatalog } from '../compass-schema.js';
import { isRecord } from '../utils/is-record.js';
import { toText } from './json-response.js';
import type { ToolDefinition } from './types.js';

const DEFAULT_METADATA_CACHE_TTL_MS = 60_000;
const METADATA_CACHE_TTL_ENV_VAR = 'STORYBOOK_METADATA_CACHE_TTL_MS';

interface MetadataCatalogCacheState {
  catalog: CanonicalStorybookCatalog;
  fetchedAtMs: number;
}

export interface MetadataCacheInfo {
  stale: boolean;
  staleReason?: {
    code: string;
    message: string;
  };
  refreshed: boolean;
  ttlMs: number;
  ageMs: number;
  cacheScope: 'process';
}

type CachedCatalogResult =
  | {
      ok: true;
      value: CanonicalStorybookCatalog;
      cacheInfo: MetadataCacheInfo;
    }
  | {
      ok: false;
      error: ErrorEnvelope;
    };

let metadataCatalogCache: MetadataCatalogCacheState | null = null;
// Cache is intentionally process-local and in-memory only.
// Separate MCP server processes do not share metadata cache state.

export const refreshMetadataCacheToolDefinition: ToolDefinition = {
  name: 'refresh_metadata_cache',
  description:
    'Forces an in-memory refresh of normalized Storybook metadata and reports stale fallback details when refresh fails.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
};

function parseMetadataCacheTtlMs(rawValue: string | undefined): number {
  if (!rawValue) {
    return DEFAULT_METADATA_CACHE_TTL_MS;
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    // Emit a one-line warning so misconfigured cache TTL values are visible in logs.
    console.warn(
      `[storybook-compass-mcp] Invalid ${METADATA_CACHE_TTL_ENV_VAR} value: ${rawValue}. Using default ${DEFAULT_METADATA_CACHE_TTL_MS}ms.`,
    );
    return DEFAULT_METADATA_CACHE_TTL_MS;
  }

  return parsed;
}

function resolveMetadataCacheTtlMs(): number {
  return parseMetadataCacheTtlMs(process.env[METADATA_CACHE_TTL_ENV_VAR]);
}

function buildMetadataCacheInfo(
  fetchedAtMs: number,
  ttlMs: number,
  stale: boolean,
  refreshed: boolean,
  staleReason?: { code: string; message: string },
): MetadataCacheInfo {
  return {
    stale,
    staleReason,
    refreshed,
    ttlMs,
    ageMs: Math.max(0, Date.now() - fetchedAtMs),
    cacheScope: 'process',
  };
}

/**
 * Loads catalog metadata with process-local stale-while-revalidate cache behavior.
 */
export async function loadCatalogWithCache(
  options: { forceRefresh?: boolean } = {},
): Promise<CachedCatalogResult> {
  const ttlMs = resolveMetadataCacheTtlMs();
  const nowMs = Date.now();

  if (!options.forceRefresh && metadataCatalogCache) {
    const ageMs = nowMs - metadataCatalogCache.fetchedAtMs;
    if (ageMs < ttlMs) {
      return {
        ok: true,
        value: metadataCatalogCache.catalog,
        cacheInfo: buildMetadataCacheInfo(metadataCatalogCache.fetchedAtMs, ttlMs, false, false),
      };
    }
  }

  const loaded = await loadStorybookMetadataCatalog();
  if (loaded.ok) {
    metadataCatalogCache = {
      catalog: loaded.value,
      fetchedAtMs: nowMs,
    };

    return {
      ok: true,
      value: loaded.value,
      cacheInfo: buildMetadataCacheInfo(nowMs, ttlMs, false, true),
    };
  }

  if (metadataCatalogCache) {
    return {
      ok: true,
      value: metadataCatalogCache.catalog,
      cacheInfo: buildMetadataCacheInfo(metadataCatalogCache.fetchedAtMs, ttlMs, true, false, {
        code: loaded.error.code,
        message: loaded.error.message,
      }),
    };
  }

  return {
    ok: false,
    error: loaded.error,
  };
}

/**
 * Adds stale-cache diagnostics onto a response payload when cache fallback is active.
 */
export function addStaleMetadataToPayload(
  payload: Record<string, unknown>,
  cacheInfo: MetadataCacheInfo,
): void {
  if (!cacheInfo.stale) {
    return;
  }

  const metadataCache: Record<string, unknown> = {
    stale: true,
    ttlMs: cacheInfo.ttlMs,
    ageMs: cacheInfo.ageMs,
    cacheScope: cacheInfo.cacheScope,
  };

  if (cacheInfo.staleReason) {
    metadataCache.staleReason = cacheInfo.staleReason;
  }

  // Intentionally mutates payload in-place so callers can enrich an existing response object.
  if (isRecord(payload.meta)) {
    payload.meta.metadataCache = metadataCache;
    return;
  }

  payload.metadataCache = metadataCache;
}

/**
 * Clears in-memory metadata cache state for isolated tests.
 */
export function __resetMetadataCatalogCacheForTests(): void {
  metadataCatalogCache = null;
}

/**
 * Forces metadata refresh and reports cache freshness details.
 */
export async function refreshMetadataCache(rawArgs: unknown): Promise<CallToolResult> {
  if (rawArgs !== undefined && (!isRecord(rawArgs) || Object.keys(rawArgs).length > 0)) {
    return createToolError('INVALID_INPUT', 'refresh_metadata_cache does not accept arguments.');
  }

  const catalog = await loadCatalogWithCache({ forceRefresh: true });
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const payload: Record<string, unknown> = {
    refreshed: !catalog.cacheInfo.stale,
    stale: catalog.cacheInfo.stale,
    componentCount: catalog.value.components.length,
    entryCount: catalog.value.entries.length,
    metadataCache: {
      stale: catalog.cacheInfo.stale,
      ttlMs: catalog.cacheInfo.ttlMs,
      ageMs: catalog.cacheInfo.ageMs,
      cacheScope: catalog.cacheInfo.cacheScope,
    },
  };

  if (catalog.cacheInfo.staleReason) {
    payload.reason = catalog.cacheInfo.staleReason;
    (payload.metadataCache as Record<string, unknown>).staleReason = catalog.cacheInfo.staleReason;
  }

  return toText(payload);
}
