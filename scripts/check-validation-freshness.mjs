#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DEFAULT_MAX_AGE_DAYS = 90;
const maxAgeDaysRaw = process.env.VALIDATION_MAX_AGE_DAYS;
const maxAgeDays = Number.parseInt(maxAgeDaysRaw ?? `${DEFAULT_MAX_AGE_DAYS}`, 10);

if (!Number.isFinite(maxAgeDays) || maxAgeDays <= 0) {
  console.error(
    `VALIDATION_MAX_AGE_DAYS must be a positive integer. Received: ${maxAgeDaysRaw ?? '(unset)'}`,
  );
  process.exit(1);
}

const readmePath = resolve(process.cwd(), 'docs/validation/README.md');
let readmeText;

try {
  readmeText = readFileSync(readmePath, 'utf8');
} catch (error) {
  console.error(
    `Unable to read ${readmePath}: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}

const rowPattern =
  /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*$/gm;
const now = new Date();
const msPerDay = 24 * 60 * 60 * 1000;
const staleArtifacts = [];
let parsedCount = 0;

for (const match of readmeText.matchAll(rowPattern)) {
  const artifact = match[1].trim();
  const verifiedDateRaw = match[4].trim();

  // Skip markdown separator row defensively if formatting ever drifts.
  if (artifact.toLowerCase() === 'artifact') {
    continue;
  }

  parsedCount += 1;

  const verifiedDate = new Date(`${verifiedDateRaw}T00:00:00.000Z`);
  if (Number.isNaN(verifiedDate.getTime())) {
    console.error(
      `Invalid Last Verified date for artifact '${artifact}': '${verifiedDateRaw}'. Use YYYY-MM-DD.`,
    );
    process.exit(1);
  }

  const ageDays = Math.floor((now.getTime() - verifiedDate.getTime()) / msPerDay);
  if (ageDays > maxAgeDays) {
    staleArtifacts.push({ artifact, verifiedDateRaw, ageDays });
  }
}

if (parsedCount === 0) {
  console.error('No validation artifacts found in docs/validation/README.md table.');
  process.exit(1);
}

if (staleArtifacts.length > 0) {
  console.error(
    `Validation artifacts are stale (older than ${maxAgeDays} days). Update Last Verified or archive artifacts:`,
  );
  for (const stale of staleArtifacts) {
    console.error(
      `- ${stale.artifact}: last verified ${stale.verifiedDateRaw} (${stale.ageDays} days old)`,
    );
  }
  process.exit(1);
}

console.log(
  `Validation freshness check passed for ${parsedCount} artifact(s); max age ${maxAgeDays} days.`,
);
