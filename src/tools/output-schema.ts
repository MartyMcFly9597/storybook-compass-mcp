import type { InputSchema, JsonSchema } from './types.js';

const STRING_SCHEMA: JsonSchema = { type: 'string' };
const BOOLEAN_SCHEMA: JsonSchema = { type: 'boolean' };
const NUMBER_SCHEMA: JsonSchema = { type: 'number' };
const INTEGER_SCHEMA: JsonSchema = { type: 'integer' };

function nullable(schema: JsonSchema): JsonSchema {
  return {
    anyOf: [schema, { type: 'null' }],
  };
}

function arrayOf(items: JsonSchema): JsonSchema {
  return {
    type: 'array',
    items,
  };
}

function looseObject(properties: Record<string, JsonSchema>, required: string[] = []): InputSchema {
  return {
    type: 'object',
    properties,
    required,
    // Keep output schemas additive for forward compatibility across MCP clients.
    // Consumers should validate known fields and tolerate extra keys.
    additionalProperties: true,
  };
}

const evidenceItemSchema = looseObject(
  {
    kind: STRING_SCHEMA,
    detail: STRING_SCHEMA,
  },
  ['kind'],
);

const recommendationSchema = looseObject(
  {
    id: STRING_SCHEMA,
    componentPath: STRING_SCHEMA,
    title: STRING_SCHEMA,
    storyIds: arrayOf(STRING_SCHEMA),
    docsIds: arrayOf(STRING_SCHEMA),
    tags: arrayOf(STRING_SCHEMA),
    importPaths: arrayOf(STRING_SCHEMA),
    score: NUMBER_SCHEMA,
    confidence: STRING_SCHEMA,
    evidence: arrayOf(evidenceItemSchema),
    // Legacy prose field retained for recommendation consumer compatibility.
    reasons: arrayOf(STRING_SCHEMA),
    docsAvailable: BOOLEAN_SCHEMA,
    examplesAvailable: BOOLEAN_SCHEMA,
    matchType: STRING_SCHEMA,
    gapCandidate: BOOLEAN_SCHEMA,
    gapReviewGuidance: STRING_SCHEMA,
    rationale: STRING_SCHEMA,
    uxNotes: STRING_SCHEMA,
    compositionHints: arrayOf(STRING_SCHEMA),
    implementationNote: STRING_SCHEMA,
  },
  [
    'id',
    'componentPath',
    'title',
    'storyIds',
    'docsIds',
    'tags',
    'importPaths',
    'score',
    'confidence',
    'evidence',
    'reasons',
    'docsAvailable',
    'examplesAvailable',
    'matchType',
    'rationale',
    'uxNotes',
    'implementationNote',
  ],
);

const metadataCacheSchema = looseObject(
  {
    stale: BOOLEAN_SCHEMA,
    ttlMs: INTEGER_SCHEMA,
    ageMs: INTEGER_SCHEMA,
    cacheScope: STRING_SCHEMA,
    staleReason: looseObject(
      {
        code: STRING_SCHEMA,
        message: STRING_SCHEMA,
      },
      ['code', 'message'],
    ),
  },
  ['stale', 'ttlMs', 'ageMs', 'cacheScope'],
);

const recommendationMetaSchema = looseObject(
  {
    totalCandidates: INTEGER_SCHEMA,
    returned: INTEGER_SCHEMA,
    limit: INTEGER_SCHEMA,
    noMatch: BOOLEAN_SCHEMA,
    metadataCache: metadataCacheSchema,
  },
  ['totalCandidates', 'returned', 'limit', 'noMatch'],
);

const componentDocsExampleSchema = looseObject(
  {
    id: STRING_SCHEMA,
    name: STRING_SCHEMA,
    type: STRING_SCHEMA,
    tags: arrayOf(STRING_SCHEMA),
    importPath: nullable(STRING_SCHEMA),
    fileName: nullable(STRING_SCHEMA),
    hasStructuredArgs: BOOLEAN_SCHEMA,
    hasStructuredArgTypes: BOOLEAN_SCHEMA,
    sourceEndpoints: arrayOf(STRING_SCHEMA),
  },
  [
    'id',
    'name',
    'type',
    'tags',
    'importPath',
    'fileName',
    'hasStructuredArgs',
    'hasStructuredArgTypes',
    'sourceEndpoints',
  ],
);

const foundationEntrySchema = looseObject(
  {
    id: STRING_SCHEMA,
    title: STRING_SCHEMA,
    name: STRING_SCHEMA,
    type: STRING_SCHEMA,
    category: STRING_SCHEMA,
    tags: arrayOf(STRING_SCHEMA),
    importPath: nullable(STRING_SCHEMA),
    fileName: nullable(STRING_SCHEMA),
    sourceType: STRING_SCHEMA,
    evidence: arrayOf(evidenceItemSchema),
  },
  ['id', 'title', 'name', 'type', 'category', 'tags', 'sourceType', 'evidence'],
);

const styleDependencySchema = looseObject(
  {
    kind: STRING_SCHEMA,
    name: STRING_SCHEMA,
    sourceType: STRING_SCHEMA,
    evidence: arrayOf(evidenceItemSchema),
  },
  ['kind', 'name', 'sourceType', 'evidence'],
);

export const recommendComponentOutputSchema = looseObject(
  {
    query: looseObject({ useCase: STRING_SCHEMA }, ['useCase']),
    resultType: {
      type: 'string',
      enum: ['matches_found', 'no_match'],
    },
    recommendations: arrayOf(recommendationSchema),
    meta: recommendationMetaSchema,
    guidance: STRING_SCHEMA,
  },
  ['query', 'resultType', 'recommendations', 'meta'],
);

export const getComponentDocsOutputSchema = looseObject(
  {
    query: looseObject({ id: STRING_SCHEMA }, ['id']),
    matched: looseObject(
      {
        id: STRING_SCHEMA,
        matchType: STRING_SCHEMA,
      },
      ['id', 'matchType'],
    ),
    component: looseObject(
      {
        componentPath: STRING_SCHEMA,
        title: STRING_SCHEMA,
        storyIds: arrayOf(STRING_SCHEMA),
        docsIds: arrayOf(STRING_SCHEMA),
        tags: arrayOf(STRING_SCHEMA),
        importPaths: arrayOf(STRING_SCHEMA),
        fileNames: arrayOf(STRING_SCHEMA),
      },
      ['componentPath', 'title', 'storyIds', 'docsIds', 'tags', 'importPaths', 'fileNames'],
    ),
    docsAvailability: looseObject(
      {
        hasDocsEntry: BOOLEAN_SCHEMA,
        hasStructuredDocsBody: BOOLEAN_SCHEMA,
      },
      ['hasDocsEntry', 'hasStructuredDocsBody'],
    ),
    argsAvailability: looseObject(
      {
        hasStructuredArgs: BOOLEAN_SCHEMA,
        hasStructuredArgTypes: BOOLEAN_SCHEMA,
      },
      ['hasStructuredArgs', 'hasStructuredArgTypes'],
    ),
    usageNotes: arrayOf(STRING_SCHEMA),
    sourceMetadata: looseObject(
      {
        fromIndexJson: BOOLEAN_SCHEMA,
        fromStoriesJson: BOOLEAN_SCHEMA,
        sourceEndpoints: arrayOf(STRING_SCHEMA),
      },
      ['fromIndexJson', 'fromStoriesJson', 'sourceEndpoints'],
    ),
    examples: arrayOf(componentDocsExampleSchema),
  },
  [
    'query',
    'matched',
    'component',
    'docsAvailability',
    'argsAvailability',
    'usageNotes',
    'sourceMetadata',
  ],
);

export const discoverFoundationEntriesOutputSchema = looseObject(
  {
    resultType: {
      type: 'string',
      enum: ['foundations_found', 'not_found'],
    },
    entries: arrayOf(foundationEntrySchema),
    guidance: STRING_SCHEMA,
    meta: looseObject(
      {
        totalCandidates: INTEGER_SCHEMA,
        returned: INTEGER_SCHEMA,
        limit: INTEGER_SCHEMA,
        metadataCache: metadataCacheSchema,
      },
      ['totalCandidates', 'returned', 'limit'],
    ),
  },
  ['resultType', 'entries', 'guidance', 'meta'],
);

export const getComponentStyleDependenciesOutputSchema = looseObject(
  {
    componentPath: STRING_SCHEMA,
    resultType: {
      type: 'string',
      enum: ['dependency_hints_found', 'not_found'],
    },
    dependencies: arrayOf(styleDependencySchema),
    guidance: STRING_SCHEMA,
    meta: looseObject(
      {
        totalCandidates: INTEGER_SCHEMA,
        returned: INTEGER_SCHEMA,
        metadataCache: metadataCacheSchema,
      },
      ['totalCandidates', 'returned'],
    ),
  },
  ['componentPath', 'resultType', 'dependencies', 'guidance', 'meta'],
);

export const getCatalogQualityReportOutputSchema = looseObject(
  {
    resultType: {
      type: 'string',
      enum: ['quality_report'],
    },
    summary: looseObject(
      {
        totalEntries: INTEGER_SCHEMA,
        totalComponents: INTEGER_SCHEMA,
        storyEntries: INTEGER_SCHEMA,
        docsEntries: INTEGER_SCHEMA,
      },
      ['totalEntries', 'totalComponents', 'storyEntries', 'docsEntries'],
    ),
    coverage: looseObject(
      {
        tagsCoverage: NUMBER_SCHEMA,
        importPathCoverage: NUMBER_SCHEMA,
        docsCoverage: NUMBER_SCHEMA,
        argsCoverage: NUMBER_SCHEMA,
        argTypesCoverage: NUMBER_SCHEMA,
      },
      ['tagsCoverage', 'importPathCoverage', 'docsCoverage', 'argsCoverage', 'argTypesCoverage'],
    ),
    foundationSignals: looseObject(
      {
        totalFoundationEntries: INTEGER_SCHEMA,
        byCategory: looseObject({}, []),
        sourceTypeCounts: looseObject({}, []),
      },
      ['totalFoundationEntries', 'byCategory', 'sourceTypeCounts'],
    ),
    limitations: arrayOf(STRING_SCHEMA),
    guidance: STRING_SCHEMA,
    meta: looseObject(
      {
        storybookBaseUrl: STRING_SCHEMA,
        storybookVersionMarker: nullable(INTEGER_SCHEMA),
        auditTimestamp: STRING_SCHEMA,
        metadataCache: metadataCacheSchema,
      },
      ['storybookBaseUrl', 'storybookVersionMarker', 'auditTimestamp'],
    ),
  },
  ['resultType', 'summary', 'coverage', 'foundationSignals', 'limitations', 'guidance', 'meta'],
);
