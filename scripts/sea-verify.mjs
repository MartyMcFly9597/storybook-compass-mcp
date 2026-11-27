import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolveSeaArtifactMetadata } from './sea-build-config.mjs';
import { classifyExecutableLaunchFailure } from './sea-verify-config.mjs';

async function readVersion() {
  const packageJsonRaw = await readFile(path.resolve('package.json'), 'utf8');
  const packageJson = JSON.parse(packageJsonRaw);
  if (!packageJson.version || typeof packageJson.version !== 'string') {
    throw new Error('package.json version is required.');
  }
  return packageJson.version;
}

function run(command, args, envOverrides = {}) {
  const result = spawnSync(command, args, {
    stdio: 'pipe',
    encoding: 'utf8',
    shell: false,
    env: {
      ...process.env,
      ...envOverrides,
    },
  });

  if (result.error) {
    const details = [result.error.message, result.stderr, result.stdout]
      .filter(Boolean)
      .join('\n')
      .trim();
    const wrappedError = new Error(`Command failed: ${command} ${args.join(' ')}\n${details}`);
    wrappedError.cause = result.error;
    throw wrappedError;
  }

  if (result.status !== 0) {
    const details = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
    const suffix = details ? `\n${details}` : '';
    throw new Error(`Command failed: ${command} ${args.join(' ')}${suffix}`);
  }

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }

  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
}

function isManagedWindowsBlock(error) {
  const classification = classifyExecutableLaunchFailure({
    platform: process.platform,
    errorMessage: error instanceof Error ? error.message : String(error),
  });

  return classification.isManagedPolicyBlock;
}

async function main() {
  const version = await readVersion();
  const metadata = resolveSeaArtifactMetadata({
    version,
    platform: process.platform,
    arch: process.arch,
  });

  const artifactPath = path.resolve('dist', 'sea', metadata.artifactName);

  try {
    run(process.execPath, ['scripts/smoke-test.mjs', '--command', artifactPath]);

    // Exercise refresh path with intentionally invalid timeout envs.
    // Success means warnings did not corrupt the MCP stdout protocol.
    run(
      process.execPath,
      ['scripts/smoke-test.mjs', '--command', artifactPath, '--exercise-refresh'],
      {
        STORYBOOK_FETCH_TIMEOUT_MS: 'invalid-timeout',
        STORYBOOK_METADATA_CACHE_TTL_MS: 'invalid-ttl',
      },
    );
  } catch (error) {
    if (isManagedWindowsBlock(error)) {
      const allowManagedBlock = process.env.SEA_ALLOW_MANAGED_BLOCK === '1';
      const result = {
        verifiedArtifact: artifactPath,
        blocked: true,
        reason: 'managed_windows_policy_block',
        allowManagedBlock,
        hint: 'Set SEA_ALLOW_MANAGED_BLOCK=1 to continue local verification while tracking signing as a release gate.',
      };
      console.warn(JSON.stringify(result, null, 2));
      if (allowManagedBlock) {
        return;
      }
    }

    throw error;
  }

  console.log(JSON.stringify({ verifiedArtifact: artifactPath }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
