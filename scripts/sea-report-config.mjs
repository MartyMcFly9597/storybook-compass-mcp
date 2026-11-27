export function classifyVerifyLogStatus(logText) {
  const normalized = String(logText || '').toLowerCase();

  if (normalized.includes('managed_windows_policy_block')) {
    return 'managed_policy_block';
  }

  if (normalized.includes('"verifiedartifact"')) {
    return 'success';
  }

  return 'unknown';
}
