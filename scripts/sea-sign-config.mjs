export function resolveWindowsSigningConfig(env) {
  const certThumbprint = String(env.SEA_SIGN_CERT_THUMBPRINT || '').trim();
  if (!certThumbprint) {
    throw new Error('SEA_SIGN_CERT_THUMBPRINT is required to sign Windows SEA artifacts.');
  }

  return {
    signToolPath: String(env.SEA_SIGNTOOL_PATH || 'signtool').trim() || 'signtool',
    certThumbprint,
    fileDigestAlgorithm: String(env.SEA_SIGN_DIGEST_ALG || 'SHA256').trim() || 'SHA256',
    timestampDigestAlgorithm:
      String(env.SEA_SIGN_TIMESTAMP_DIGEST_ALG || 'SHA256').trim() || 'SHA256',
    timestampUrl:
      String(env.SEA_SIGN_TIMESTAMP_URL || 'http://timestamp.digicert.com').trim() ||
      'http://timestamp.digicert.com',
    fileDescription:
      String(env.SEA_SIGN_FILE_DESCRIPTION || 'Storybook Compass MCP SEA executable').trim() ||
      'Storybook Compass MCP SEA executable',
  };
}
