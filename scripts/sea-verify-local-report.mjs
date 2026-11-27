import path from 'node:path';
import process from 'node:process';
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';

function runNodeScriptWithLog(scriptPath, logStream) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      env: process.env,
    });

    child.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      logStream.write(chunk);
    });

    child.stderr.on('data', (chunk) => {
      process.stderr.write(chunk);
      logStream.write(chunk);
    });

    child.on('error', (error) => {
      reject(error);
    });

    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });
}

function runNodeScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      stdio: 'inherit',
      shell: false,
      env: process.env,
    });

    child.on('error', (error) => {
      reject(error);
    });

    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });
}

async function main() {
  const seaDir = path.resolve('dist', 'sea');
  await mkdir(seaDir, { recursive: true });

  const verifyLogPath = path.join(seaDir, 'verify.log');
  const verifyLogStream = createWriteStream(verifyLogPath, { flags: 'w' });

  let verifyExitCode = 1;
  try {
    verifyExitCode = await runNodeScriptWithLog('scripts/sea-verify.mjs', verifyLogStream);
  } finally {
    await new Promise((resolve) => verifyLogStream.end(resolve));
  }

  const reportExitCode = await runNodeScript('scripts/sea-report.mjs');

  if (reportExitCode !== 0) {
    process.exitCode = reportExitCode;
    return;
  }

  process.exitCode = verifyExitCode;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
