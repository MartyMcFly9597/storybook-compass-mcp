import { describe, expect, it } from 'vitest';
import { createErrorEnvelope, createToolError } from '../src/error-contract.js';

describe('error contract', () => {
  it('marks network failures as retryable', () => {
    const envelope = createErrorEnvelope('NETWORK_ERROR', 'Network request failed.');
    expect(envelope).toEqual({
      code: 'NETWORK_ERROR',
      message: 'Network request failed.',
      retryable: true,
    });
  });

  it('marks endpoint unavailable as retryable', () => {
    const envelope = createErrorEnvelope('ENDPOINT_UNAVAILABLE', 'Endpoint is unavailable.');
    expect(envelope.retryable).toBe(true);
  });

  it('marks malformed response as non-retryable', () => {
    const envelope = createErrorEnvelope('MALFORMED_RESPONSE', 'Unexpected payload format.');
    expect(envelope.retryable).toBe(false);
  });

  it('marks unsupported version as non-retryable', () => {
    const envelope = createErrorEnvelope(
      'UNSUPPORTED_STORYBOOK_VERSION',
      'Unsupported Storybook version.',
    );
    expect(envelope.retryable).toBe(false);
  });

  it('marks invalid input as non-retryable', () => {
    const envelope = createErrorEnvelope('INVALID_INPUT', 'Invalid input.');
    expect(envelope.retryable).toBe(false);
  });

  it('creates MCP tool error payload with JSON envelope text', () => {
    const result = createToolError('NO_RESULTS', 'No matching component found.');
    expect(result.isError).toBe(true);
    const firstItem = result.content[0];
    expect(firstItem?.type).toBe('text');

    if (firstItem?.type !== 'text') {
      throw new Error('Expected text content item in CallToolResult.');
    }

    const parsed = JSON.parse(firstItem.text) as {
      code: string;
      message: string;
      retryable: boolean;
    };

    expect(parsed).toEqual({
      code: 'NO_RESULTS',
      message: 'No matching component found.',
      retryable: false,
    });
  });
});
