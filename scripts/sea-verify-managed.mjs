import process from 'node:process';
import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['scripts/sea-verify.mjs'], {
  stdio: 'inherit',
  shell: false,
  env: {
    ...process.env,
    SEA_ALLOW_MANAGED_BLOCK: '1',
  },
});

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  process.exitCode = result.status;
}
