export function classifyExecutableLaunchFailure({ platform, errorMessage }) {
  const normalizedMessage = String(errorMessage || '').toLowerCase();
  const isManagedPolicyBlock =
    platform === 'win32' && /(spawn|spawnsync).*eperm/.test(normalizedMessage);

  return {
    isManagedPolicyBlock,
    reason: isManagedPolicyBlock ? 'managed_windows_policy_block' : 'unknown_failure',
  };
}
