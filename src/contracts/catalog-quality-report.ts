import type { FoundationCategory, FoundationSourceType } from './foundation-discovery.js';

export interface CatalogQualityReportSummary {
  totalEntries: number;
  totalComponents: number;
  storyEntries: number;
  docsEntries: number;
}

export interface CatalogQualityCoverageSummary {
  tagsCoverage: number;
  importPathCoverage: number;
  docsCoverage: number;
  argsCoverage: number;
  argTypesCoverage: number;
}

export interface FoundationSignalSummary {
  totalFoundationEntries: number;
  byCategory: Record<FoundationCategory, number>;
  sourceTypeCounts: Record<FoundationSourceType, number>;
}

export interface CatalogQualityReportPayload extends Record<string, unknown> {
  resultType: 'quality_report';
  summary: CatalogQualityReportSummary;
  coverage: CatalogQualityCoverageSummary;
  foundationSignals: FoundationSignalSummary;
  limitations: string[];
  guidance: string;
  meta: {
    storybookBaseUrl: string;
    storybookVersionMarker: number | null;
    auditTimestamp: string;
  };
}
