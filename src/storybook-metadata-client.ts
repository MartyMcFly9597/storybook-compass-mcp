import { createErrorEnvelope, type ErrorEnvelope } from './error-contract.js';
import {
  createCanonicalStorybookCatalog,
  normalizeStorybookEntry,
  type CanonicalStorybookCatalog,
  type StorybookSourceEndpoint,
} from './compass-schema.js';
import { parseStorybookIndexV1, type StorybookIndexV1 } from './storybook-compat.js';
import { isRecord } from './utils/is-record.js';

interface StorybookStoryV1 {
  id?: string;
  title?: string;
  name?: string;
  type?: string;
  importPath?: string;
  tags?: string[];
  args?: Record<string, unknown>;
  argTypes?: Record<string, unknown>;
  parameters?: {
    docsOnly?: boolean;
    fileName?: string;
    [key: string]: unknown;
  };
}

interface StorybookStoriesV1 {
  v?: number;
  stories: Record<string, StorybookStoryV1>;
}

interface NetworkErrorCause {
  code?: string;
  message?: string;
}

type LoadResult =
  | { ok: true; value: CanonicalStorybookCatalog }
  | { ok: false; error: ErrorEnvelope };

type EndpointLoadResult =
  | { ok: true; endpoint: StorybookSourceEndpoint; payload: unknown }
  | { ok: false; endpoint: StorybookSourceEndpoint; error: ErrorEnvelope };

const DEFAULT_STORYBOOK_FETCH_TIMEOUT_MS = 10_000;
const STORYBOOK_FETCH_TIMEOUT_MS_ENV_VAR = 'STORYBOOK_FETCH_TIMEOUT_MS';
export const STORYBOOK_BASE_URL_ENV_VAR = 'STORYBOOK_BASE_URL';

export interface StorybookMetadataClientOptions {
  storybookBaseUrl?: string;
  auditTimestamp?: string;
  fetchImpl?: typeof fetch;
  fetchTimeoutMs?: number;
}

function createInvalidInputResult(message: string, details?: Record<string, unknown>): LoadResult {
  return {
    ok: false,
    error: createErrorEnvelope('INVALID_INPUT', message, details),
  };
}

function resolveStorybookBaseUrl(options: StorybookMetadataClientOptions): LoadResult | string {
  const storybookBaseUrl = options.storybookBaseUrl ?? process.env[STORYBOOK_BASE_URL_ENV_VAR];

  if (!storybookBaseUrl) {
    return createInvalidInputResult(
      `${STORYBOOK_BASE_URL_ENV_VAR} is required. Set it to the base URL of a published Storybook (for example: https://your-storybook.example.com).`,
      { storybookBaseUrl: null },
    );
  }

  if (!isHttpUrl(storybookBaseUrl)) {
    return createInvalidInputResult('STORYBOOK_BASE_URL must be an absolute HTTP(S) URL.', {
      storybookBaseUrl,
    });
  }

  return storybookBaseUrl;
}

async function fetchStorybookMetadataEndpoints(
  fetchImpl: typeof fetch,
  storybookBaseUrl: string,
  fetchTimeoutMs: number,
): Promise<{ indexFetch: EndpointLoadResult; storiesFetch: EndpointLoadResult }> {
  const [indexFetch, storiesFetch] = await Promise.all([
    fetchEndpointPayload(fetchImpl, storybookBaseUrl, 'index.json', fetchTimeoutMs),
    fetchEndpointPayload(fetchImpl, storybookBaseUrl, 'stories.json', fetchTimeoutMs),
  ]);

  return { indexFetch, storiesFetch };
}

function isRecoverableEndpointError(code: ErrorEnvelope['code']): boolean {
  return code === 'NETWORK_ERROR' || code === 'ENDPOINT_UNAVAILABLE';
}

function parseLoadedEndpointPayload<T>(
  endpointFetch: EndpointLoadResult,
  parsePayload: (payload: unknown) => { ok: true; value: T } | { ok: false; error: ErrorEnvelope },
): { ok: true; payload: T | null } | { ok: false; error: ErrorEnvelope } {
  if (endpointFetch.ok) {
    const parsed = parsePayload(endpointFetch.payload);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    return { ok: true, payload: parsed.value };
  }

  if (!isRecoverableEndpointError(endpointFetch.error.code)) {
    return { ok: false, error: endpointFetch.error };
  }

  return { ok: true, payload: null };
}

function parseStorybookEndpointPayloads(
  indexFetch: EndpointLoadResult,
  storiesFetch: EndpointLoadResult,
):
  | {
      ok: true;
      indexPayload: StorybookIndexV1 | null;
      storiesPayload: StorybookStoriesV1 | null;
    }
  | { ok: false; error: ErrorEnvelope } {
  let indexPayload: StorybookIndexV1 | null = null;
  let storiesPayload: StorybookStoriesV1 | null = null;

  const parsedIndex = parseLoadedEndpointPayload(indexFetch, parseStorybookIndexV1);
  if (!parsedIndex.ok) {
    return { ok: false, error: parsedIndex.error };
  }
  indexPayload = parsedIndex.payload;

  const parsedStories = parseLoadedEndpointPayload(storiesFetch, parseStorybookStoriesV1);
  if (!parsedStories.ok) {
    return { ok: false, error: parsedStories.error };
  }
  storiesPayload = parsedStories.payload;

  if (!indexPayload && !storiesPayload) {
    if (!indexFetch.ok && indexFetch.error.code === 'NETWORK_ERROR') {
      return { ok: false, error: indexFetch.error };
    }
    if (!storiesFetch.ok && storiesFetch.error.code === 'NETWORK_ERROR') {
      return { ok: false, error: storiesFetch.error };
    }

    return {
      ok: false,
      error: createErrorEnvelope(
        'ENDPOINT_UNAVAILABLE',
        'Storybook metadata endpoints are unavailable.',
        {
          attemptedEndpoints: ['index.json', 'stories.json'],
        },
      ),
    };
  }

  return {
    ok: true,
    indexPayload,
    storiesPayload,
  };
}

function buildEndpointNotes(
  indexFetch: EndpointLoadResult,
  storiesFetch: EndpointLoadResult,
): string[] {
  const endpointNotes: string[] = [];
  if (!indexFetch.ok && indexFetch.error.code === 'ENDPOINT_UNAVAILABLE') {
    endpointNotes.push('index.json unavailable; normalized from remaining endpoint.');
  }
  if (!storiesFetch.ok && storiesFetch.error.code === 'ENDPOINT_UNAVAILABLE') {
    endpointNotes.push('stories.json unavailable; normalized from remaining endpoint.');
  }
  if (!indexFetch.ok && indexFetch.error.code === 'NETWORK_ERROR') {
    endpointNotes.push('index.json had network failures; normalized from remaining endpoint.');
  }
  if (!storiesFetch.ok && storiesFetch.error.code === 'NETWORK_ERROR') {
    endpointNotes.push('stories.json had network failures; normalized from remaining endpoint.');
  }

  return endpointNotes;
}

function buildNormalizedEntries(
  indexPayload: StorybookIndexV1 | null,
  storiesPayload: StorybookStoriesV1 | null,
  endpointNotes: string[],
): CanonicalStorybookCatalog['entries'] {
  const indexEntries = indexPayload?.entries ?? {};
  const storiesEntries = storiesPayload?.stories ?? {};
  const ids = dedupe([...Object.keys(indexEntries), ...Object.keys(storiesEntries)]);

  const docsTitles = new Set<string>();
  for (const entry of Object.values(indexEntries)) {
    if (entry?.type === 'docs') {
      const title = asNonEmptyString(entry.title);
      if (title) {
        docsTitles.add(title);
      }
    }
  }
  for (const story of Object.values(storiesEntries)) {
    if (story?.parameters?.docsOnly === true) {
      const title = asNonEmptyString(story.title);
      if (title) {
        docsTitles.add(title);
      }
    }
  }

  return ids.map((id) => {
    const indexEntry = indexEntries[id];
    const storiesEntry = storiesEntries[id];

    const inferredType =
      indexEntry?.type === 'docs' || storiesEntry?.parameters?.docsOnly === true ? 'docs' : 'story';
    const title =
      asNonEmptyString(indexEntry?.title) ?? asNonEmptyString(storiesEntry?.title) ?? null;

    const tags = dedupe([...asStringArray(indexEntry?.tags), ...asStringArray(storiesEntry?.tags)]);

    const sourceEndpoints: StorybookSourceEndpoint[] = [];
    if (indexEntry) {
      sourceEndpoints.push('index.json');
    }
    if (storiesEntry) {
      sourceEndpoints.push('stories.json');
    }

    const hasStructuredArgs =
      isRecord(storiesEntry?.args) && Object.keys(storiesEntry.args).length > 0;
    const hasStructuredArgTypes =
      isRecord(storiesEntry?.argTypes) && Object.keys(storiesEntry.argTypes).length > 0;

    return normalizeStorybookEntry(
      {
        id,
        type: inferredType,
        title,
        name: asNonEmptyString(indexEntry?.name) ?? asNonEmptyString(storiesEntry?.name) ?? null,
        componentPath: title,
        importPath:
          asNonEmptyString(indexEntry?.importPath) ??
          asNonEmptyString(storiesEntry?.importPath) ??
          null,
        tags,
        fileName: asNonEmptyString(storiesEntry?.parameters?.fileName) ?? null,
        hasStructuredArgs,
        hasStructuredArgTypes,
        hasStructuredDocsBody: false,
        extractionNotes: endpointNotes,
      },
      {
        sourceEndpoints,
        hasDocsEntry: (title ? docsTitles.has(title) : false) || inferredType === 'docs',
      },
    );
  });
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}

function parsePositiveInteger(value: string | undefined): number | null {
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

function getNetworkErrorCause(error: unknown): NetworkErrorCause | null {
  if (!(error instanceof Error) || !('cause' in error)) {
    return null;
  }

  const cause = error.cause;
  if (!isRecord(cause)) {
    return null;
  }

  return {
    code: typeof cause.code === 'string' ? cause.code : undefined,
    message: typeof cause.message === 'string' ? cause.message : undefined,
  };
}

function buildNetworkErrorDetails(
  endpoint: StorybookSourceEndpoint,
  fetchTimeoutMs: number,
  error: unknown,
): Record<string, unknown> {
  const timedOut = error instanceof Error && error.name === 'AbortError';
  const errorCause = getNetworkErrorCause(error);
  const causeCode = errorCause?.code;
  const nestedCauseMessage = errorCause?.message;
  const directCauseMessage = error instanceof Error ? error.message : null;
  const cause = timedOut
    ? `Request timed out after ${fetchTimeoutMs}ms.`
    : (nestedCauseMessage ?? directCauseMessage ?? 'Unknown network failure.');

  const details: Record<string, unknown> = {
    endpoint,
    cause,
  };

  if (causeCode) {
    details.causeCode = causeCode;
  }

  if (timedOut) {
    details.networkHint = 'timeout';
    details.recommendedActions = [
      'Retry the request in case the Storybook host is slow to respond.',
      'Increase STORYBOOK_FETCH_TIMEOUT_MS if this host is consistently slow but reachable.',
    ];
    return details;
  }

  const lowerCause = cause.toLowerCase();
  const isCertificateTrustFailure =
    causeCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
    causeCode === 'SELF_SIGNED_CERT_IN_CHAIN' ||
    causeCode === 'DEPTH_ZERO_SELF_SIGNED_CERT' ||
    causeCode === 'CERT_HAS_EXPIRED' ||
    /certificate|self[- ]signed|unable to verify|tls|ssl|schannel/.test(lowerCause);

  if (isCertificateTrustFailure) {
    details.networkHint = 'certificate_trust';
    details.recommendedActions = [
      'Check whether VPN changes the certificate chain or proxy path for this host.',
      'Make sure the Node.js process trusts the required certificate chain, for example via NODE_EXTRA_CA_CERTS in managed environments.',
      'Confirm the Storybook endpoint opens cleanly from the same machine outside the MCP process.',
    ];
    return details;
  }

  const isConnectivityFailure =
    causeCode === 'ECONNREFUSED' ||
    causeCode === 'ENOTFOUND' ||
    causeCode === 'EAI_AGAIN' ||
    causeCode === 'ECONNRESET' ||
    causeCode === 'ETIMEDOUT' ||
    /econnrefused|enotfound|eai_again|econnreset|timed out|proxy|socket/.test(lowerCause);

  if (isConnectivityFailure) {
    details.networkHint = 'connectivity';
    details.recommendedActions = [
      'Verify that this machine can reach the Storybook host on the current network path.',
      'Check whether VPN, proxy, or firewall settings are blocking the request.',
      'Retry after confirming DNS resolution and outbound HTTPS access for the Storybook host.',
    ];
  }

  return details;
}

function resolveFetchTimeoutMs(optionsTimeoutMs: number | undefined): number {
  if (
    typeof optionsTimeoutMs === 'number' &&
    Number.isInteger(optionsTimeoutMs) &&
    optionsTimeoutMs > 0
  ) {
    return optionsTimeoutMs;
  }

  const envTimeoutRaw = process.env[STORYBOOK_FETCH_TIMEOUT_MS_ENV_VAR];
  const envTimeoutMs = parsePositiveInteger(envTimeoutRaw);
  if (envTimeoutRaw && envTimeoutMs === null) {
    console.warn(
      `[storybook-compass-mcp] Invalid ${STORYBOOK_FETCH_TIMEOUT_MS_ENV_VAR} value: ${envTimeoutRaw}. Using default ${DEFAULT_STORYBOOK_FETCH_TIMEOUT_MS}ms.`,
    );
  }

  return envTimeoutMs ?? DEFAULT_STORYBOOK_FETCH_TIMEOUT_MS;
}

function parseStorybookStoriesV1(
  raw: unknown,
): { ok: true; value: StorybookStoriesV1 } | { ok: false; error: ErrorEnvelope } {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: createErrorEnvelope(
        'MALFORMED_RESPONSE',
        'Storybook stories payload must be an object.',
      ),
    };
  }

  if ('v' in raw && typeof raw.v === 'number' && ![3, 4, 5].includes(raw.v)) {
    return {
      ok: false,
      error: createErrorEnvelope(
        'UNSUPPORTED_STORYBOOK_VERSION',
        `Unsupported Storybook stories version marker: ${raw.v}.`,
      ),
    };
  }

  if (!('stories' in raw) || !isRecord(raw.stories)) {
    return {
      ok: false,
      error: createErrorEnvelope(
        'MALFORMED_RESPONSE',
        'Storybook stories payload is missing a stories object.',
      ),
    };
  }

  return {
    ok: true,
    value: {
      v: typeof raw.v === 'number' ? raw.v : undefined,
      stories: raw.stories as Record<string, StorybookStoryV1>,
    },
  };
}

async function fetchEndpointPayload(
  fetchImpl: typeof fetch,
  storybookBaseUrl: string,
  endpoint: StorybookSourceEndpoint,
  fetchTimeoutMs: number,
): Promise<EndpointLoadResult> {
  const endpointUrl = new URL(endpoint, `${storybookBaseUrl.replace(/\/$/, '')}/`).toString();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), fetchTimeoutMs);
  try {
    const response = await fetchImpl(endpointUrl, { signal: controller.signal });

    if (!response.ok) {
      return {
        ok: false,
        endpoint,
        error: createErrorEnvelope('ENDPOINT_UNAVAILABLE', `${endpoint} is unavailable.`, {
          endpoint,
          status: response.status,
        }),
      };
    }

    const contentType = response.headers.get('content-type');
    if (contentType && !/application\/json|\+json/i.test(contentType)) {
      return {
        ok: false,
        endpoint,
        error: createErrorEnvelope(
          'MALFORMED_RESPONSE',
          `${endpoint} did not return JSON metadata.`,
          {
            endpoint,
            contentType,
          },
        ),
      };
    }

    try {
      const payload = (await response.json()) as unknown;
      return {
        ok: true,
        endpoint,
        payload,
      };
    } catch (error: unknown) {
      const timedOut = error instanceof Error && error.name === 'AbortError';
      if (timedOut) {
        return {
          ok: false,
          endpoint,
          error: createErrorEnvelope('NETWORK_ERROR', `Failed to reach ${endpoint}.`, {
            endpoint,
            cause: `Request timed out after ${fetchTimeoutMs}ms.`,
          }),
        };
      }

      return {
        ok: false,
        endpoint,
        error: createErrorEnvelope('MALFORMED_RESPONSE', `${endpoint} returned invalid JSON.`, {
          endpoint,
          cause: error instanceof Error ? error.message : 'Unknown JSON parse failure.',
        }),
      };
    }
  } catch (error: unknown) {
    return {
      ok: false,
      endpoint,
      error: createErrorEnvelope(
        'NETWORK_ERROR',
        `Failed to reach ${endpoint}.`,
        buildNetworkErrorDetails(endpoint, fetchTimeoutMs, error),
      ),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Loads and normalizes Storybook metadata from index/stories endpoints.
 */
export async function loadStorybookMetadataCatalog(
  options: StorybookMetadataClientOptions = {},
): Promise<LoadResult> {
  const storybookBaseUrl = resolveStorybookBaseUrl(options);
  if (typeof storybookBaseUrl !== 'string') {
    return storybookBaseUrl;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const fetchTimeoutMs = resolveFetchTimeoutMs(options.fetchTimeoutMs);
  const { indexFetch, storiesFetch } = await fetchStorybookMetadataEndpoints(
    fetchImpl,
    storybookBaseUrl,
    fetchTimeoutMs,
  );

  const parsedPayloads = parseStorybookEndpointPayloads(indexFetch, storiesFetch);
  if (!parsedPayloads.ok) {
    return { ok: false, error: parsedPayloads.error };
  }

  const endpointNotes = buildEndpointNotes(indexFetch, storiesFetch);
  const normalizedEntries = buildNormalizedEntries(
    parsedPayloads.indexPayload,
    parsedPayloads.storiesPayload,
    endpointNotes,
  );
  const storybookVersionMarker =
    parsedPayloads.indexPayload?.v ?? parsedPayloads.storiesPayload?.v ?? null;
  return {
    ok: true,
    value: createCanonicalStorybookCatalog(
      {
        auditTimestamp: options.auditTimestamp ?? new Date().toISOString(),
        storybookBaseUrl,
        storybookVersionMarker,
      },
      normalizedEntries,
    ),
  };
}
