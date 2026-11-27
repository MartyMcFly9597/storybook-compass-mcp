import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile, chmod } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import {
  SEA_BLOB_ASSET_KEY,
  SEA_BUNDLE_FORMAT,
  SEA_SENTINEL_FUSE,
  resolveSeaArtifactMetadata,
} from './sea-build-config.mjs';

function runCommand(command, args) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(' ')}`);
  }
}

async function readPackageVersion() {
  const packageJsonPath = path.resolve('package.json');
  const packageJsonRaw = await readFile(packageJsonPath, 'utf8');
  const packageJson = JSON.parse(packageJsonRaw);

  if (!packageJson.version || typeof packageJson.version !== 'string') {
    throw new Error('package.json version is required for SEA artifact naming.');
  }

  return packageJson.version;
}

function resolvePostjectCliPath() {
  return path.resolve('node_modules', 'postject', 'dist', 'cli.js');
}

async function main() {
  const version = await readPackageVersion();
  const metadata = resolveSeaArtifactMetadata({
    version,
    platform: process.platform,
    arch: process.arch,
  });

  const seaDir = path.resolve('dist', 'sea');
  await mkdir(seaDir, { recursive: true });

  const seaBundlePath = path.join(seaDir, 'sea-entry.cjs');
  const seaBlobPath = path.join(seaDir, `${metadata.artifactName}.blob`);
  const seaConfigPath = path.join(seaDir, 'sea-config.json');
  const artifactPath = path.join(seaDir, metadata.artifactName);

  await build({
    entryPoints: ['dist/index.js'],
    outfile: seaBundlePath,
    bundle: true,
    platform: 'node',
    format: SEA_BUNDLE_FORMAT,
    target: 'node20',
    sourcemap: false,
  });

  const seaConfig = {
    main: seaBundlePath,
    output: seaBlobPath,
    disableExperimentalSEAWarning: true,
  };

  await writeFile(seaConfigPath, `${JSON.stringify(seaConfig, null, 2)}\n`, 'utf8');

  runCommand(process.execPath, ['--experimental-sea-config', seaConfigPath]);

  await cp(process.execPath, artifactPath);
  if (process.platform !== 'win32') {
    await chmod(artifactPath, 0o755);
  }

  runCommand(process.execPath, [
    resolvePostjectCliPath(),
    artifactPath,
    SEA_BLOB_ASSET_KEY,
    seaBlobPath,
    '--sentinel-fuse',
    SEA_SENTINEL_FUSE,
  ]);

  console.log(JSON.stringify({ artifactPath, target: metadata.targetLabel }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
