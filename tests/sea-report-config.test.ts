import { describe, expect, it } from 'vitest';
import { classifyVerifyLogStatus } from '../scripts/sea-report-config.mjs';

describe('SEA report config', () => {
  it('classifies successful verification logs', () => {
    const status = classifyVerifyLogStatus(
      '{"verifiedArtifact":"dist/sea/storybook-compass-mcp-v0.1.0-win-x64.exe"}',
    );
    expect(status).toBe('success');
  });

  it('classifies managed policy block logs', () => {
    const status = classifyVerifyLogStatus('{"reason":"managed_windows_policy_block"}');
    expect(status).toBe('managed_policy_block');
  });

  it('classifies unknown logs when no success or managed markers are present', () => {
    const status = classifyVerifyLogStatus('random failure output');
    expect(status).toBe('unknown');
  });
});
