import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolveSeaArtifactMetadata } from './sea-build-config.mjs';
import { resolveWindowsSigningConfig } from './sea-sign-config.mjs';

async function readVersion() {
  const packageJsonRaw = await readFile(path.resolve('package.json'), 'utf8');
  const packageJson = JSON.parse(packageJsonRaw);
  if (!packageJson.version || typeof packageJson.version !== 'string') {
    throw new Error('package.json version is required.');
  }
  return packageJson.version;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    const reason = result.error instanceof Error ? result.error.message : String(result.error);
    throw new Error(`Command failed to start: ${command} ${args.join(' ')}\n${reason}`);
  }

  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(' ')}`);
  }
}

async function main() {
  if (process.platform !== 'win32') {
    throw new Error('Windows signing is only supported on win32 hosts.');
  }

  const version = await readVersion();
  const metadata = resolveSeaArtifactMetadata({
    version,
    platform: process.platform,
    arch: process.arch,
  });

  const artifactPath = path.resolve('dist', 'sea', metadata.artifactName);
  const signing = resolveWindowsSigningConfig(process.env);

  run(signing.signToolPath, [
    'sign',
    '/sha1',
    signing.certThumbprint,
    '/fd',
    signing.fileDigestAlgorithm,
    '/td',
    signing.timestampDigestAlgorithm,
    '/tr',
    signing.timestampUrl,
    '/d',
    signing.fileDescription,
    artifactPath,
  ]);

  run(signing.signToolPath, ['verify', '/pa', '/v', artifactPath]);

  console.log(
    JSON.stringify(
      {
        signedArtifact: artifactPath,
        signToolPath: signing.signToolPath,
        timestampUrl: signing.timestampUrl,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
