import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createToolError } from '../error-contract.js';
import { isRecord } from '../utils/is-record.js';
import { DEFAULT_RECOMMEND_LIMIT, MAX_RECOMMEND_LIMIT } from './constants.js';

export type ParseRecommendComponentResult =
  | { ok: true; useCase: string; limit: number }
  | { ok: false; error: CallToolResult };

/**
 * Parses and validates args for `recommend_component`.
 */
export function parseRecommendComponentArgs(rawArgs: unknown): ParseRecommendComponentResult {
  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'useCase is required and must be a non-empty string.',
      ),
    };
  }

  const useCase = typeof rawArgs.useCase === 'string' ? rawArgs.useCase.trim() : '';
  if (useCase.length === 0) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'useCase is required and must be a non-empty string.',
      ),
    };
  }

  if (rawArgs.limit === undefined) {
    return {
      ok: true,
      useCase,
      limit: DEFAULT_RECOMMEND_LIMIT,
    };
  }

  if (typeof rawArgs.limit !== 'number' || !Number.isInteger(rawArgs.limit)) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'limit must be an integer between 1 and 10.'),
    };
  }

  if (rawArgs.limit < 1 || rawArgs.limit > MAX_RECOMMEND_LIMIT) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'limit must be an integer between 1 and 10.'),
    };
  }

  return {
    ok: true,
    useCase,
    limit: rawArgs.limit,
  };
}

export type ParseCreateComponentRecommendationMatrixResult =
  | { ok: true; title?: string; uiNeeds: string[]; originalUiNeeds: number; dedupedCount?: number }
  | { ok: false; error: CallToolResult };

/**
 * Parses and validates args for `create_component_recommendation_matrix`.
 */
export function parseCreateComponentRecommendationMatrixArgs(
  rawArgs: unknown,
): ParseCreateComponentRecommendationMatrixResult {
  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'uiNeeds is required and must be an array of at least 2 non-empty strings.',
      ),
    };
  }

  const allowedKeys = new Set(['title', 'uiNeeds']);
  const unknownKey = Object.keys(rawArgs).find((key) => !allowedKeys.has(key));
  if (unknownKey) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', `Unknown top-level property: ${unknownKey}.`),
    };
  }

  const title = typeof rawArgs.title === 'string' ? rawArgs.title.trim() : '';

  if (!Array.isArray(rawArgs.uiNeeds)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'uiNeeds is required and must be an array of at least 2 non-empty strings.',
      ),
    };
  }

  if (rawArgs.uiNeeds.length < 2) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'uiNeeds must contain at least 2 items.'),
    };
  }

  if (rawArgs.uiNeeds.length > 20) {
    return {
      ok: false,
      error: createToolError('INVALID_INPUT', 'uiNeeds must contain at most 20 items.'),
    };
  }

  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const item of rawArgs.uiNeeds) {
    if (typeof item !== 'string') {
      return {
        ok: false,
        error: createToolError('INVALID_INPUT', 'uiNeeds items must be strings.'),
      };
    }

    const value = item.trim();
    if (value.length === 0) {
      return {
        ok: false,
        error: createToolError('INVALID_INPUT', 'uiNeeds items must be non-empty strings.'),
      };
    }

    if (!seen.has(value)) {
      seen.add(value);
      normalized.push(value);
    }
  }

  const dedupedCount = rawArgs.uiNeeds.length - normalized.length;

  return {
    ok: true,
    ...(title.length > 0 ? { title } : {}),
    uiNeeds: normalized,
    originalUiNeeds: rawArgs.uiNeeds.length,
    ...(dedupedCount > 0 ? { dedupedCount } : {}),
  };
}
