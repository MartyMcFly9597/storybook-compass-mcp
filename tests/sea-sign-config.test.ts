import { describe, expect, it } from 'vitest';
import { resolveWindowsSigningConfig } from '../scripts/sea-sign-config.mjs';

describe('SEA sign config', () => {
  it('requires cert thumbprint', () => {
    expect(() => resolveWindowsSigningConfig({})).toThrow(
      'SEA_SIGN_CERT_THUMBPRINT is required to sign Windows SEA artifacts.',
    );
  });

  it('uses expected defaults', () => {
    const config = resolveWindowsSigningConfig({
      SEA_SIGN_CERT_THUMBPRINT: 'ABCDEF0123456789',
    });

    expect(config).toEqual({
      signToolPath: 'signtool',
      certThumbprint: 'ABCDEF0123456789',
      fileDigestAlgorithm: 'SHA256',
      timestampDigestAlgorithm: 'SHA256',
      timestampUrl: 'http://timestamp.digicert.com',
      fileDescription: 'Storybook Compass MCP SEA executable',
    });
  });

  it('allows overriding all settings', () => {
    const config = resolveWindowsSigningConfig({
      SEA_SIGNTOOL_PATH: 'C:/Program Files (x86)/Windows Kits/10/bin/signtool.exe',
      SEA_SIGN_CERT_THUMBPRINT: '001122334455',
      SEA_SIGN_DIGEST_ALG: 'SHA384',
      SEA_SIGN_TIMESTAMP_DIGEST_ALG: 'SHA384',
      SEA_SIGN_TIMESTAMP_URL: 'http://timestamp.sectigo.com',
      SEA_SIGN_FILE_DESCRIPTION: 'Custom Desc',
    });

    expect(config).toEqual({
      signToolPath: 'C:/Program Files (x86)/Windows Kits/10/bin/signtool.exe',
      certThumbprint: '001122334455',
      fileDigestAlgorithm: 'SHA384',
      timestampDigestAlgorithm: 'SHA384',
      timestampUrl: 'http://timestamp.sectigo.com',
      fileDescription: 'Custom Desc',
    });
  });
});
