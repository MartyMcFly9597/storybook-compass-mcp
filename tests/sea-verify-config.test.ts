import { describe, expect, it } from 'vitest';
import { classifyExecutableLaunchFailure } from '../scripts/sea-verify-config.mjs';

describe('SEA verify config', () => {
  it('classifies managed Windows EPERM blocks', () => {
    const failure = classifyExecutableLaunchFailure({
      platform: 'win32',
      errorMessage: 'Error: spawn EPERM',
    });

    expect(failure).toEqual({
      isManagedPolicyBlock: true,
      reason: 'managed_windows_policy_block',
    });
  });

  it('does not classify non-EPERM failures as managed policy blocks', () => {
    const failure = classifyExecutableLaunchFailure({
      platform: 'win32',
      errorMessage: 'Error: spawn ENOENT',
    });

    expect(failure).toEqual({
      isManagedPolicyBlock: false,
      reason: 'unknown_failure',
    });
  });

  it('classifies spawnSync EPERM messages as managed policy blocks', () => {
    const failure = classifyExecutableLaunchFailure({
      platform: 'win32',
      errorMessage: 'Error: spawnSync C:/dist/sea/server.exe EPERM',
    });

    expect(failure).toEqual({
      isManagedPolicyBlock: true,
      reason: 'managed_windows_policy_block',
    });
  });

  it('does not classify Linux EPERM as managed Windows policy block', () => {
    const failure = classifyExecutableLaunchFailure({
      platform: 'linux',
      errorMessage: 'Error: spawn EPERM',
    });

    expect(failure).toEqual({
      isManagedPolicyBlock: false,
      reason: 'unknown_failure',
    });
  });
});
