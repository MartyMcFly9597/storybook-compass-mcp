import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type {
  CatalogQualityReportPayload,
  FoundationSignalSummary,
} from '../contracts/catalog-quality-report.js';
import {
  FOUNDATION_CATEGORIES,
  type FoundationCategory,
  type FoundationSourceType,
} from '../contracts/foundation-discovery.js';
import { createToolError } from '../error-contract.js';
import { isRecord } from '../utils/is-record.js';
import { toTextAndStructured } from './json-response.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from './metadata-cache.js';
import { classifyFoundationCategory } from './foundation-discovery.js';
import { getCatalogQualityReportOutputSchema } from './output-schema.js';
import type { ToolDefinition } from './types.js';

export const getCatalogQualityReportToolDefinition: ToolDefinition = {
  name: 'get_catalog_quality_report',
  description:
    'Returns a compact metadata quality report for current catalog coverage and known limitations.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  outputSchema: getCatalogQualityReportOutputSchema,
};

function parseCatalogQualityArgs(
  rawArgs: unknown,
): { ok: true } | { ok: false; error: CallToolResult } {
  if (rawArgs === undefined) {
    return { ok: true };
  }

  if (!isRecord(rawArgs)) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'get_catalog_quality_report does not accept arguments.',
      ),
    };
  }

  if (Object.keys(rawArgs).length > 0) {
    return {
      ok: false,
      error: createToolError(
        'INVALID_INPUT',
        'get_catalog_quality_report does not accept arguments.',
      ),
    };
  }

  return { ok: true };
}

function buildCategoryCounts(): Record<FoundationCategory, number> {
  return FOUNDATION_CATEGORIES.reduce(
    (counts, category) => {
      counts[category] = 0;
      return counts;
    },
    {} as Record<FoundationCategory, number>,
  );
}

function buildSourceCounts(): Record<FoundationSourceType, number> {
  return {
    explicit_metadata: 0,
    structured_docs: 0,
    inferred_metadata: 0,
    unavailable: 0,
  };
}

/**
 * Returns a compact metadata quality report across catalog coverage and foundation signals.
 */
export async function getCatalogQualityReport(rawArgs: unknown): Promise<CallToolResult> {
  const parsedArgs = parseCatalogQualityArgs(rawArgs);
  if (!parsedArgs.ok) {
    return parsedArgs.error;
  }

  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    return createToolError(catalog.error.code, catalog.error.message, catalog.error.details);
  }

  const byCategory = buildCategoryCounts();
  const sourceTypeCounts = buildSourceCounts();

  let totalFoundationEntries = 0;
  for (const entry of catalog.value.entries) {
    const classified = classifyFoundationCategory(entry);
    const isPositiveFoundationSignal =
      classified.category !== 'unknown' && classified.sourceType !== 'unavailable';

    if (!isPositiveFoundationSignal) {
      continue;
    }

    byCategory[classified.category] += 1;
    sourceTypeCounts[classified.sourceType] += 1;
    totalFoundationEntries += 1;
  }

  const storyEntries = catalog.value.entries.filter((entry) => entry.type === 'story').length;
  const docsEntries = catalog.value.entries.filter((entry) => entry.type === 'docs').length;

  const limitations = [
    'Structured metadata does not include full rendered docs body in v1.',
    'Structured metadata may have low coverage for args and argTypes on some entries.',
    'Authoritative token/color/spacing/typography values are not published by this tool.',
    'Runtime iframe/rendered-doc inspection is out of scope for this report.',
  ];

  const foundationSignals: FoundationSignalSummary = {
    totalFoundationEntries,
    byCategory,
    sourceTypeCounts,
  };

  const payload: CatalogQualityReportPayload = {
    resultType: 'quality_report',
    summary: {
      totalEntries: catalog.value.entries.length,
      totalComponents: catalog.value.components.length,
      storyEntries,
      docsEntries,
    },
    coverage: {
      tagsCoverage: catalog.value.coverage.tagCoverage,
      importPathCoverage: catalog.value.coverage.importPathCoverage,
      docsCoverage: catalog.value.coverage.docsCoverage,
      argsCoverage: catalog.value.coverage.argsCoverage,
      argTypesCoverage: catalog.value.coverage.argTypesCoverage,
    },
    foundationSignals,
    limitations,
    guidance:
      'Use this report to calibrate confidence before recommendations. Prefer structured metadata and verify authoritative design values in the design system docs/source.',
    meta: {
      storybookBaseUrl: catalog.value.metadata.storybookBaseUrl,
      storybookVersionMarker: catalog.value.metadata.storybookVersionMarker,
      auditTimestamp: catalog.value.metadata.auditTimestamp,
    },
  };

  addStaleMetadataToPayload(payload, catalog.cacheInfo);
  return toTextAndStructured(payload);
}
