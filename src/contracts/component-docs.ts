import type { StorybookSourceEndpoint } from '../compass-schema.js';

export type ComponentDocsMatchType = 'componentPath' | 'title' | 'storyId' | 'docsId';

export interface ComponentDocsExample {
  id: string;
  name: string;
  type: 'story' | 'docs';
  tags: string[];
  importPath: string | null;
  fileName: string | null;
  hasStructuredArgs: boolean;
  hasStructuredArgTypes: boolean;
  sourceEndpoints: StorybookSourceEndpoint[];
}

export interface ComponentDocsPayload extends Record<string, unknown> {
  query: {
    id: string;
  };
  matched: {
    id: string;
    matchType: ComponentDocsMatchType;
  };
  component: {
    componentPath: string;
    title: string;
    storyIds: string[];
    docsIds: string[];
    tags: string[];
    importPaths: string[];
    fileNames: string[];
  };
  docsAvailability: {
    hasDocsEntry: boolean;
    hasStructuredDocsBody: boolean;
  };
  argsAvailability: {
    hasStructuredArgs: boolean;
    hasStructuredArgTypes: boolean;
  };
  usageNotes: string[];
  sourceMetadata: {
    fromIndexJson: boolean;
    fromStoriesJson: boolean;
    sourceEndpoints: StorybookSourceEndpoint[];
  };
  examples?: ComponentDocsExample[];
}

export type ComponentDocsExamplesPayload = ComponentDocsPayload;
