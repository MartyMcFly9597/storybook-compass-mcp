import { describe, expect, it } from 'vitest';
import supportedFixture from './fixtures/storybook-index-v1.json';
import missingVFixture from './fixtures/storybook-index-missing-v.json';
import unsupportedFixture from './fixtures/storybook-index-unsupported.json';
import malformedFixture from './fixtures/storybook-index-malformed.json';
import { parseStorybookIndexV1 } from '../src/storybook-compat.js';

describe('storybook compatibility policy', () => {
  it('accepts the supported metadata fixture shape', () => {
    const result = parseStorybookIndexV1(supportedFixture);
    expect(result.ok).toBe(true);
  });

  it('accepts metadata shape when v marker is missing', () => {
    const result = parseStorybookIndexV1(missingVFixture);
    expect(result.ok).toBe(true);
  });

  it('returns a typed unsupported version error for unknown version marker', () => {
    const result = parseStorybookIndexV1(unsupportedFixture);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNSUPPORTED_STORYBOOK_VERSION');
    }
  });

  it('returns malformed response error for invalid entries shape', () => {
    const result = parseStorybookIndexV1(malformedFixture);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('MALFORMED_RESPONSE');
    }
  });
});
