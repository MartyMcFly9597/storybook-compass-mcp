import { describe, expect, it, expectTypeOf } from 'vitest';
import {
  type CatalogQualityReportPayload,
  type FoundationSignalSummary,
} from '../src/contracts/catalog-quality-report.js';
import * as catalogQualityContracts from '../src/contracts/catalog-quality-report.js';
import {
  FOUNDATION_CATEGORIES,
  type FoundationEntryResult,
  type FoundationSourceType,
  type GetComponentStyleDependenciesPayload,
  type StyleDependencyHint,
} from '../src/contracts/foundation-discovery.js';
import * as foundationContracts from '../src/contracts/foundation-discovery.js';
import {
  type ComponentDocsExamplesPayload,
  type ComponentDocsExample,
  type ComponentDocsMatchType,
} from '../src/contracts/component-docs.js';
import * as componentDocsContracts from '../src/contracts/component-docs.js';
import {
  type DiscoveryComponent,
  type DiscoveryMeta,
  type ListComponentsPayload,
  type SearchComponentsPayload,
} from '../src/contracts/component-discovery.js';
import * as componentDiscoveryContracts from '../src/contracts/component-discovery.js';
import {
  type ComponentRecommendationMatrixMeta,
  type ComponentRecommendationMatrixPayload,
  type ComponentRecommendationMatrixRow,
  type ComponentRecommendationMatrixSummary,
  type PublicComponentRecommendation,
  type RecommendationConfidence,
  type RecommendationMatchType,
} from '../src/contracts/recommendation.js';
import * as recommendationContracts from '../src/contracts/recommendation.js';
import {
  createErrorEnvelope,
  createToolError,
  type ErrorCode,
  type ErrorEnvelope,
} from '../src/contracts/errors.js';
import {
  type RecommendationEvidence,
  type RecommendationEvidenceItem,
  type StructuredEvidenceItem,
} from '../src/contracts/evidence.js';

describe('shared contracts', () => {
  it('re-exports public error contract helpers without changing behavior', () => {
    const envelope = createErrorEnvelope('INVALID_INPUT', 'bad input');

    expect(envelope).toEqual<ErrorEnvelope>({
      code: 'INVALID_INPUT',
      message: 'bad input',
      retryable: false,
    });

    expect(createToolError('INVALID_INPUT', 'bad input')).toMatchObject({
      isError: true,
      content: [{ type: 'text' }],
    });
  });

  it('exports structured evidence contract types for shared MCP payloads', () => {
    expectTypeOf<StructuredEvidenceItem>().toMatchTypeOf<{ kind: string; detail?: string }>();
    expectTypeOf<RecommendationEvidenceItem>().toMatchTypeOf<StructuredEvidenceItem>();
    expectTypeOf<RecommendationEvidence>().toEqualTypeOf<RecommendationEvidenceItem[]>();
    expectTypeOf<ErrorCode>().toMatchTypeOf<string>();
  });

  it('exports public component discovery and docs contract types', () => {
    expect(componentDiscoveryContracts).toBeTypeOf('object');
    expect(componentDocsContracts).toBeTypeOf('object');
    expectTypeOf<DiscoveryComponent>().toMatchTypeOf<{
      id: string;
      title: string;
      componentPath: string;
    }>();
    expectTypeOf<DiscoveryMeta>().toMatchTypeOf<{
      limit: number;
      total: number;
      returned: number;
      truncated: boolean;
      omitted: number;
    }>();
    expectTypeOf<ListComponentsPayload>().toMatchTypeOf<{
      components: DiscoveryComponent[];
      meta: DiscoveryMeta;
    }>();
    expectTypeOf<SearchComponentsPayload>().toMatchTypeOf<ListComponentsPayload>();
    expectTypeOf<ComponentDocsExample>().toMatchTypeOf<{
      id: string;
      name: string;
      type: 'story' | 'docs';
    }>();
    expectTypeOf<ComponentDocsExamplesPayload>().toMatchTypeOf<{
      component: { componentPath: string; title: string };
      docsAvailability: { hasDocsEntry: boolean; hasStructuredDocsBody: boolean };
      argsAvailability: { hasStructuredArgs: boolean; hasStructuredArgTypes: boolean };
      usageNotes: string[];
    }>();
    expectTypeOf<ComponentDocsMatchType>().toMatchTypeOf<string>();
  });

  it('exports recommendation contract types for stable MCP payloads', () => {
    expect(recommendationContracts).toBeTypeOf('object');
    expectTypeOf<RecommendationConfidence>().toMatchTypeOf<string>();
    expectTypeOf<RecommendationMatchType>().toMatchTypeOf<string>();
    expectTypeOf<PublicComponentRecommendation>().toMatchTypeOf<{
      id: string;
      componentPath: string;
      evidence: RecommendationEvidenceItem[];
      reasons: string[];
    }>();
    expectTypeOf<ComponentRecommendationMatrixRow>().toMatchTypeOf<{
      uiNeed: string;
      resultType: 'matches_found' | 'no_match';
    }>();
    expectTypeOf<ComponentRecommendationMatrixSummary>().toMatchTypeOf<{
      totalUiNeeds: number;
      noMatches: number;
    }>();
    expectTypeOf<ComponentRecommendationMatrixMeta>().toMatchTypeOf<{
      processedUiNeeds: number;
      originalUiNeeds: number;
    }>();
    expectTypeOf<ComponentRecommendationMatrixPayload>().toMatchTypeOf<{
      summary: ComponentRecommendationMatrixSummary;
      rows: ComponentRecommendationMatrixRow[];
      meta: ComponentRecommendationMatrixMeta;
    }>();
  });

  it('exports foundation and quality-report contract types', () => {
    expect(foundationContracts).toBeTypeOf('object');
    expect(catalogQualityContracts).toBeTypeOf('object');
    expect(FOUNDATION_CATEGORIES).toContain('tokens');
    expectTypeOf<FoundationSourceType>().toMatchTypeOf<string>();
    expectTypeOf<FoundationEntryResult>().toMatchTypeOf<{
      id: string;
      category: string;
      evidence: StructuredEvidenceItem[];
    }>();
    expectTypeOf<StyleDependencyHint>().toMatchTypeOf<{
      kind: string;
      name: string;
      evidence: StructuredEvidenceItem[];
    }>();
    expectTypeOf<GetComponentStyleDependenciesPayload>().toMatchTypeOf<{
      componentPath: string;
      dependencies: StyleDependencyHint[];
    }>();
    expectTypeOf<FoundationSignalSummary>().toMatchTypeOf<{
      totalFoundationEntries: number;
      byCategory: FoundationSignalSummary['byCategory'];
    }>();
    expectTypeOf<CatalogQualityReportPayload>().toMatchTypeOf<{
      resultType: 'quality_report';
      foundationSignals: FoundationSignalSummary;
    }>();
  });
});
