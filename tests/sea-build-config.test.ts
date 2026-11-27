import { describe, expect, it } from 'vitest';
import {
  SEA_BLOB_ASSET_KEY,
  SEA_BUNDLE_FORMAT,
  resolveSeaArtifactMetadata,
  resolveSeaTarget,
} from '../scripts/sea-build-config.mjs';

describe('SEA build config', () => {
  it('uses canonical SEA blob asset key', () => {
    expect(SEA_BLOB_ASSET_KEY).toBe('NODE_SEA_BLOB');
  });

  it('uses CommonJS bundle format for Node 22 SEA compatibility', () => {
    expect(SEA_BUNDLE_FORMAT).toBe('cjs');
  });

  it('formats Windows artifact naming convention', () => {
    const metadata = resolveSeaArtifactMetadata({
      version: '0.1.0',
      platform: 'win32',
      arch: 'x64',
    });

    expect(metadata).toEqual({
      platformTag: 'win',
      archTag: 'x64',
      extension: '.exe',
      artifactName: 'storybook-compass-mcp-v0.1.0-win-x64.exe',
      targetLabel: 'win-x64',
    });
  });

  it('formats Linux artifact naming convention', () => {
    const metadata = resolveSeaArtifactMetadata({
      version: '0.1.0',
      platform: 'linux',
      arch: 'x64',
    });

    expect(metadata).toEqual({
      platformTag: 'linux',
      archTag: 'x64',
      extension: '',
      artifactName: 'storybook-compass-mcp-v0.1.0-linux-x64',
      targetLabel: 'linux-x64',
    });
  });

  it('formats macOS arm64 artifact naming convention', () => {
    const metadata = resolveSeaArtifactMetadata({
      version: '0.1.0',
      platform: 'darwin',
      arch: 'arm64',
    });

    expect(metadata).toEqual({
      platformTag: 'macos',
      archTag: 'arm64',
      extension: '',
      artifactName: 'storybook-compass-mcp-v0.1.0-macos-arm64',
      targetLabel: 'macos-arm64',
    });
  });

  it('supports spike targets (win-x64, linux-x64, and macOS)', () => {
    expect(resolveSeaTarget('win32', 'x64')).toEqual({ platformTag: 'win', archTag: 'x64' });
    expect(resolveSeaTarget('linux', 'x64')).toEqual({ platformTag: 'linux', archTag: 'x64' });
    expect(resolveSeaTarget('darwin', 'x64')).toEqual({ platformTag: 'macos', archTag: 'x64' });
    expect(resolveSeaTarget('darwin', 'arm64')).toEqual({
      platformTag: 'macos',
      archTag: 'arm64',
    });

    expect(() => resolveSeaTarget('linux', 'arm64')).toThrow(
      'SEA spike currently supports only win32-x64, linux-x64, darwin-x64, and darwin-arm64 hosts.',
    );
  });
});
