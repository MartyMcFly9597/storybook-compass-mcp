import path from 'node:path';
import process from 'node:process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { classifyVerifyLogStatus } from './sea-report-config.mjs';

async function readTextOrFallback(filePath, fallback) {
  try {
    return await readFile(filePath, 'utf8');
  } catch {
    return fallback;
  }
}

async function main() {
  const seaDir = path.resolve('dist', 'sea');
  await mkdir(seaDir, { recursive: true });
  const metadataPath = path.join(seaDir, 'artifact-metadata.json');
  const verifyLogPath = path.join(seaDir, 'verify.log');
  const reportPath = path.join(seaDir, 'spike-verification-report.md');

  const metadataRaw = await readTextOrFallback(metadataPath, '{"artifacts":[]}\n');
  const verifyLog = await readTextOrFallback(verifyLogPath, 'verify.log not found\n');

  let metadata;
  try {
    metadata = JSON.parse(metadataRaw);
  } catch {
    metadata = { artifacts: [] };
  }

  const status = classifyVerifyLogStatus(verifyLog);
  const artifacts = Array.isArray(metadata.artifacts) ? metadata.artifacts : [];

  const lines = [
    '# SEA Spike Verification Report',
    '',
    `- Generated: ${new Date().toISOString()}`,
    `- Host platform: ${process.platform}-${process.arch}`,
    `- Verification status: ${status}`,
    '',
    '## Artifact Metadata',
    '',
  ];

  if (artifacts.length === 0) {
    lines.push('- No artifact metadata available.');
  } else {
    for (const artifact of artifacts) {
      lines.push(`- ${artifact.fileName} (${artifact.bytes} bytes, sha256 ${artifact.sha256})`);
    }
  }

  lines.push('', '## Verification Log', '', '```text', verifyLog.trim(), '```', '');

  await writeFile(reportPath, `${lines.join('\n')}\n`, 'utf8');
  console.log(JSON.stringify({ reportPath, status }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
