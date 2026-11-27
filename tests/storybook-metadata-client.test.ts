import { describe, expect, it, vi } from 'vitest';
import { loadStorybookMetadataCatalog } from '../src/storybook-metadata-client.js';
import validStoriesV3Fixture from './fixtures/storybook-stories-v3-valid.json';
import malformedStoriesV3Fixture from './fixtures/storybook-stories-v3-malformed.json';
import missingStoriesV3Fixture from './fixtures/storybook-stories-v3-missing-stories.json';

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
}

describe('storybook metadata client', () => {
  it('returns INVALID_INPUT when STORYBOOK_BASE_URL is missing', async () => {
    const previousBaseUrl = process.env.STORYBOOK_BASE_URL;
    delete process.env.STORYBOOK_BASE_URL;
    const requestedUrls: string[] = [];

    try {
      const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
        requestedUrls.push(String(input));
        return new Response('unavailable', { status: 503 });
      };

      const result = await loadStorybookMetadataCatalog({ fetchImpl });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('INVALID_INPUT');
        expect(result.error.message).toContain('STORYBOOK_BASE_URL is required');
      }
      expect(requestedUrls).toEqual([]);
    } finally {
      process.env.STORYBOOK_BASE_URL = previousBaseUrl;
    }
  });

  it('returns INVALID_INPUT when STORYBOOK_BASE_URL is invalid', async () => {
    const previousBaseUrl = process.env.STORYBOOK_BASE_URL;
    process.env.STORYBOOK_BASE_URL = 'storybook.local';

    try {
      const result = await loadStorybookMetadataCatalog();
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('INVALID_INPUT');
      }
    } finally {
      process.env.STORYBOOK_BASE_URL = previousBaseUrl;
    }
  });

  it('loads index/stories metadata and normalizes to canonical catalog', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return jsonResponse({
          v: 5,
          entries: {
            'core-button--primary': {
              id: 'core-button--primary',
              type: 'story',
              title: 'Core/Button',
              name: 'Primary',
              importPath: '/src/button.stories.ts',
              tags: ['autodocs'],
            },
            'core-button--docs': {
              id: 'core-button--docs',
              type: 'docs',
              title: 'Core/Button',
              name: 'Docs',
              importPath: '/src/button.stories.ts',
              tags: ['autodocs'],
            },
          },
        });
      }

      return jsonResponse({
        v: 5,
        stories: {
          'core-button--primary': {
            id: 'core-button--primary',
            title: 'Core/Button',
            name: 'Primary',
            importPath: '/src/button.stories.ts',
            tags: ['autodocs'],
            args: { size: 'md' },
            argTypes: { size: { control: 'select' } },
            parameters: { fileName: 'src/button.stories.ts' },
          },
          'core-button--docs': {
            id: 'core-button--docs',
            title: 'Core/Button',
            name: 'Docs',
            importPath: '/src/button.stories.ts',
            tags: ['autodocs'],
            parameters: { docsOnly: true, fileName: 'src/button.stories.ts' },
          },
        },
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.metadata.storybookBaseUrl).toBe('https://storybook.example.com');
    expect(result.value.entries.length).toBe(2);
    expect(result.value.components).toHaveLength(1);
    expect(result.value.components[0]?.storyIds).toEqual(['core-button--primary']);
    expect(result.value.components[0]?.docsIds).toEqual(['core-button--docs']);
    expect(result.value.entries[0]).toHaveProperty('id');
    expect(result.value.entries[0]).toHaveProperty('type');
  });

  it('supports partial fallback when one endpoint is unavailable', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/stories.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse({
        v: 5,
        entries: {
          'ac-badge--default': {
            id: 'ac-badge--default',
            type: 'story',
            title: 'Core/Badge',
            name: 'Default',
            tags: ['autodocs'],
          },
        },
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.entries).toHaveLength(1);
    expect(result.value.entries[0]?.sourceEndpoints).toEqual(['index.json']);
    expect(result.value.entries[0]?.extractionNotes.join(' ')).toContain(
      'stories.json unavailable',
    );
  });

  it('supports partial fallback when index endpoint is unavailable and stories succeeds', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse({
        v: 5,
        stories: {
          'ac-badge--default': {
            id: 'ac-badge--default',
            title: 'Core/Badge',
            name: 'Default',
            importPath: '/src/badge.stories.ts',
            tags: ['autodocs'],
            parameters: { fileName: 'src/badge.stories.ts' },
          },
        },
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.entries).toHaveLength(1);
    expect(result.value.entries[0]?.sourceEndpoints).toEqual(['stories.json']);
    expect(result.value.entries[0]?.extractionNotes.join(' ')).toContain('index.json unavailable');
  });

  it('accepts stories.json marker v3 when stories payload is structurally valid', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse(validStoriesV3Fixture);
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.value.metadata.storybookVersionMarker).toBe(3);
    expect(result.value.entries).toHaveLength(1);
    expect(result.value.components).toHaveLength(1);
    expect(result.value.entries[0]?.sourceEndpoints).toEqual(['stories.json']);
  });

  it('returns malformed response error for invalid metadata shape', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return jsonResponse({
          v: 5,
          entries: null,
        });
      }

      return jsonResponse({ v: 5, stories: {} });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('MALFORMED_RESPONSE');
    }
  });

  it('returns malformed response for stories.json marker v3 with invalid stories shape', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse(malformedStoriesV3Fixture);
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('MALFORMED_RESPONSE');
    }
  });

  it('returns malformed response for stories.json marker v3 when stories field is missing', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse(missingStoriesV3Fixture);
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('MALFORMED_RESPONSE');
    }
  });

  it('returns unsupported Storybook version error for unknown shape markers', async () => {
    const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
      return jsonResponse({ v: 9, entries: {} });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNSUPPORTED_STORYBOOK_VERSION');
    }
  });

  it('returns unsupported Storybook version for unknown stories.json marker', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return new Response('Not found', { status: 404 });
      }

      return jsonResponse({ v: 9, stories: {} });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNSUPPORTED_STORYBOOK_VERSION');
    }
  });

  it('returns unavailable endpoint error when no metadata endpoints can be loaded', async () => {
    const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
      return new Response('unavailable', { status: 503 });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('ENDPOINT_UNAVAILABLE');
    }
  });

  it('returns network error when metadata fetch fails', async () => {
    const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
      throw new Error('network down');
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
    }
  });

  it('adds actionable TLS guidance for certificate verification failures', async () => {
    const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
      const error = new TypeError('fetch failed') as TypeError & {
        cause?: { code?: string; message?: string };
      };
      error.cause = {
        code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
        message: 'unable to verify the first certificate',
      };
      throw error;
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
      expect(result.error.details).toMatchObject({
        cause: 'unable to verify the first certificate',
        networkHint: 'certificate_trust',
      });
      expect(result.error.details?.recommendedActions).toEqual(
        expect.arrayContaining([
          expect.stringContaining('VPN'),
          expect.stringContaining('certificate chain'),
        ]),
      );
    }
  });

  it('adds actionable connectivity guidance for generic network failures', async () => {
    const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
      throw new Error('connect ECONNREFUSED 127.0.0.1:443');
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
      expect(result.error.details).toMatchObject({
        cause: 'connect ECONNREFUSED 127.0.0.1:443',
        networkHint: 'connectivity',
      });
      expect(result.error.details?.recommendedActions).toEqual(
        expect.arrayContaining([
          expect.stringContaining('reach'),
          expect.stringContaining('proxy'),
        ]),
      );
    }
  });

  it('resolves endpoints correctly when STORYBOOK_BASE_URL includes a path suffix', async () => {
    const requestedUrls: string[] = [];
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      requestedUrls.push(url);

      if (url.endsWith('/index.json')) {
        return jsonResponse({
          v: 5,
          entries: {
            'ac-banner--default': {
              id: 'ac-banner--default',
              type: 'story',
              title: 'Core/Banner',
              name: 'Default',
            },
          },
        });
      }

      return jsonResponse({
        v: 5,
        stories: {
          'ac-banner--default': {
            id: 'ac-banner--default',
            title: 'Core/Banner',
            name: 'Default',
          },
        },
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com/compass',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    expect(requestedUrls).toEqual([
      'https://storybook.example.com/compass/index.json',
      'https://storybook.example.com/compass/stories.json',
    ]);
  });

  it('returns NETWORK_ERROR when endpoint fetch exceeds timeout', async () => {
    const fetchImpl = (_input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      return new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) {
          return;
        }

        signal.addEventListener('abort', () => {
          const abortedError = new Error('aborted');
          abortedError.name = 'AbortError';
          reject(abortedError);
        });
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl: fetchImpl as typeof fetch,
      fetchTimeoutMs: 5,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
      expect(result.error.details).toMatchObject({
        cause: 'Request timed out after 5ms.',
      });
    }
  });

  it('warns and falls back when STORYBOOK_FETCH_TIMEOUT_MS is invalid', async () => {
    const previousTimeout = process.env.STORYBOOK_FETCH_TIMEOUT_MS;
    process.env.STORYBOOK_FETCH_TIMEOUT_MS = 'abc';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const fetchImpl = async (_input: string | URL | Request): Promise<Response> => {
        throw new Error('network down');
      };

      const result = await loadStorybookMetadataCatalog({
        storybookBaseUrl: 'https://storybook.example.com',
        fetchImpl,
        auditTimestamp: '2026-05-21T00:00:00.000Z',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('NETWORK_ERROR');
      }
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid STORYBOOK_FETCH_TIMEOUT_MS value: abc'),
      );
    } finally {
      warnSpy.mockRestore();
      if (previousTimeout === undefined) {
        delete process.env.STORYBOOK_FETCH_TIMEOUT_MS;
      } else {
        process.env.STORYBOOK_FETCH_TIMEOUT_MS = previousTimeout;
      }
    }
  });

  it('returns NETWORK_ERROR when response JSON parsing hangs past timeout', async () => {
    const fetchImpl = (_input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const signal = init?.signal;

      return Promise.resolve({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () =>
          new Promise((_resolve, reject) => {
            signal?.addEventListener('abort', () => {
              const abortedError = new Error('aborted');
              abortedError.name = 'AbortError';
              reject(abortedError);
            });
          }),
      } as unknown as Response);
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl: fetchImpl as typeof fetch,
      fetchTimeoutMs: 5,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
      expect(result.error.details).toMatchObject({
        cause: 'Request timed out after 5ms.',
      });
    }
  });

  it('does not leak raw Storybook payloads from public client output', async () => {
    const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      if (url.endsWith('/index.json')) {
        return jsonResponse({
          v: 5,
          entries: {
            'ac-toast--default': {
              id: 'ac-toast--default',
              type: 'story',
              title: 'Core/Toast',
              name: 'Default',
            },
          },
        });
      }

      return jsonResponse({
        v: 5,
        stories: {
          'ac-toast--default': {
            id: 'ac-toast--default',
            title: 'Core/Toast',
            name: 'Default',
          },
        },
      });
    };

    const result = await loadStorybookMetadataCatalog({
      storybookBaseUrl: 'https://storybook.example.com',
      fetchImpl,
      auditTimestamp: '2026-05-21T00:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(Object.keys(result.value).sort()).toEqual([
      'components',
      'coverage',
      'entries',
      'metadata',
    ]);
    expect(JSON.stringify(result.value)).not.toContain('"stories":');
    expect(JSON.stringify(result.value)).not.toContain('"entries":{');
  });
});
