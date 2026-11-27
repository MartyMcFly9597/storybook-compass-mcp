export const SEA_BLOB_ASSET_KEY = 'NODE_SEA_BLOB';
export const SEA_SENTINEL_FUSE = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';
export const SEA_BUNDLE_FORMAT = 'cjs';

export function resolveSeaTarget(platform, arch) {
  if (platform === 'win32' && arch === 'x64') {
    return { platformTag: 'win', archTag: 'x64' };
  }

  if (platform === 'linux' && arch === 'x64') {
    return { platformTag: 'linux', archTag: 'x64' };
  }

  if (platform === 'darwin' && arch === 'x64') {
    return { platformTag: 'macos', archTag: 'x64' };
  }

  if (platform === 'darwin' && arch === 'arm64') {
    return { platformTag: 'macos', archTag: 'arm64' };
  }

  throw new Error(
    'SEA spike currently supports only win32-x64, linux-x64, darwin-x64, and darwin-arm64 hosts.',
  );
}

export function resolveSeaArtifactMetadata({ version, platform, arch }) {
  const { platformTag, archTag } = resolveSeaTarget(platform, arch);
  const extension = platformTag === 'win' ? '.exe' : '';
  const artifactName = `storybook-compass-mcp-v${version}-${platformTag}-${archTag}${extension}`;

  return {
    platformTag,
    archTag,
    extension,
    artifactName,
    targetLabel: `${platformTag}-${archTag}`,
  };
}
