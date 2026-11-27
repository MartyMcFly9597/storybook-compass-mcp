import { createErrorEnvelope, type ErrorEnvelope } from './error-contract.js';
import { isRecord } from './utils/is-record.js';

export interface StorybookEntryV1 {
  id?: string;
  title?: string;
  name?: string;
  type?: string;
  importPath?: string;
  tags?: string[];
}

export interface StorybookIndexV1 {
  v?: number;
  entries: Record<string, StorybookEntryV1>;
}

type ParseResult = { ok: true; value: StorybookIndexV1 } | { ok: false; error: ErrorEnvelope };

/**
 * Validates and parses the Storybook v1 `index.json` payload.
 */
export function parseStorybookIndexV1(raw: unknown): ParseResult {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: createErrorEnvelope('MALFORMED_RESPONSE', 'Storybook index must be an object.'),
    };
  }

  if ('v' in raw && typeof raw.v === 'number' && ![4, 5].includes(raw.v)) {
    return {
      ok: false,
      error: createErrorEnvelope(
        'UNSUPPORTED_STORYBOOK_VERSION',
        `Unsupported Storybook index version marker: ${raw.v}.`,
      ),
    };
  }

  if (!('entries' in raw) || !isRecord(raw.entries)) {
    return {
      ok: false,
      error: createErrorEnvelope(
        'MALFORMED_RESPONSE',
        'Storybook index is missing an entries object.',
      ),
    };
  }

  return {
    ok: true,
    value: {
      v: typeof raw.v === 'number' ? raw.v : undefined,
      entries: raw.entries as Record<string, StorybookEntryV1>,
    },
  };
}
