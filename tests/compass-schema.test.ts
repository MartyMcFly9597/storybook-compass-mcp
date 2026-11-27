import { describe, expect, it } from 'vitest';
import {
  createCanonicalStorybookCatalog,
  createCanonicalCatalogMetadata,
  normalizeStorybookEntry,
  summarizeCoverage,
  type CanonicalStorybookEntry,
} from '../src/compass-schema.js';

describe('canonical compass schema', () => {
  it('normalizes required fields from a story entry', () => {
    const entry = normalizeStorybookEntry(
      {
        id: 'core-button--primary',
        type: 'story',
        title: 'Core/Button',
        name: 'Primary',
      },
      {
        sourceEndpoints: ['index.json'],
      },
    );

    expect(entry).toMatchObject({
      id: 'core-button--primary',
      type: 'story',
      title: 'Core/Button',
      name: 'Primary',
      componentPath: 'Core/Button',
      importPath: null,
      tags: [],
      fileName: null,
      hasStructuredArgs: false,
      hasStructuredArgTypes: false,
      hasDocsEntry: false,
      hasStructuredDocsBody: false,
      sourceEndpoints: ['index.json'],
    });
  });

  it('preserves optional values and accepts nullable fields', () => {
    const entry = normalizeStorybookEntry(
      {
        id: 'ac-input--docs',
        type: 'docs',
        title: 'Core/Input',
        name: 'Docs',
        componentPath: null,
        importPath: '/src/input.stories.ts',
        tags: ['autodocs'],
        fileName: 'src/input.stories.ts',
        hasStructuredArgs: false,
        hasStructuredArgTypes: false,
        hasStructuredDocsBody: true,
        extractionNotes: ['body pulled from structured docs block'],
      },
      {
        sourceEndpoints: ['index.json', 'stories.json'],
        hasDocsEntry: true,
      },
    );

    expect(entry.componentPath).toBeNull();
    expect(entry.importPath).toBe('/src/input.stories.ts');
    expect(entry.tags).toEqual(['autodocs']);
    expect(entry.fileName).toBe('src/input.stories.ts');
    expect(entry.hasDocsEntry).toBe(true);
    expect(entry.hasStructuredDocsBody).toBe(true);
    expect(entry.extractionNotes).toContain('body pulled from structured docs block');
  });

  it('produces story-specific shape', () => {
    const entry = normalizeStorybookEntry(
      {
        id: 'ac-modal--default',
        type: 'story',
        title: 'Core/Modal',
        name: 'Default',
      },
      {
        sourceEndpoints: ['stories.json'],
      },
    );

    expect(entry.type).toBe('story');
    expect(entry.hasStructuredDocsBody).toBe(false);
    expect(entry.hasDocsEntry).toBe(false);
  });

  it('produces docs-specific shape', () => {
    const entry = normalizeStorybookEntry(
      {
        id: 'ac-modal--docs',
        type: 'docs',
        title: 'Core/Modal',
        name: 'Docs',
      },
      {
        sourceEndpoints: ['index.json', 'stories.json'],
        hasDocsEntry: true,
      },
    );

    expect(entry.type).toBe('docs');
    expect(entry.hasDocsEntry).toBe(true);
  });

  it('records extraction notes for malformed/minimal entries', () => {
    const entry = normalizeStorybookEntry(
      {
        type: 'story',
        title: '',
      },
      {
        sourceEndpoints: ['index.json'],
      },
    );

    expect(entry.id).toContain('unknown-entry-');
    expect(entry.name).toBe('Unknown story');
    expect(entry.extractionNotes.length).toBeGreaterThan(0);
    expect(entry.extractionNotes).toContain('Missing id; generated a deterministic fallback id.');
  });

  it('summarizes source/coverage metadata across entries', () => {
    const entries: CanonicalStorybookEntry[] = [
      normalizeStorybookEntry(
        {
          id: 'ac-card--default',
          type: 'story',
          title: 'Core/Card',
          name: 'Default',
          importPath: '/src/card.stories.ts',
          tags: ['autodocs'],
          hasStructuredArgs: true,
          hasStructuredArgTypes: true,
        },
        {
          sourceEndpoints: ['index.json', 'stories.json'],
          hasDocsEntry: true,
        },
      ),
      normalizeStorybookEntry(
        {
          id: 'ac-card--docs',
          type: 'docs',
          title: 'Core/Card',
          name: 'Docs',
        },
        {
          sourceEndpoints: ['index.json'],
          hasDocsEntry: true,
        },
      ),
    ];

    const coverage = summarizeCoverage(entries);
    expect(coverage.totalEntries).toBe(2);
    expect(coverage.withArgs).toBe(1);
    expect(coverage.withArgTypes).toBe(1);
    expect(coverage.docsEntries).toBe(1);
    expect(coverage.withTags).toBe(1);
    expect(coverage.withImportPath).toBe(1);

    const metadata = createCanonicalCatalogMetadata({
      auditTimestamp: '2026-05-21T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    });

    expect(metadata).toEqual({
      auditTimestamp: '2026-05-21T00:00:00.000Z',
      storybookBaseUrl: 'https://storybook.example.com',
      storybookVersionMarker: 5,
    });
  });

  it('groups component-level data in canonical catalog with deduped fields', () => {
    const entries: CanonicalStorybookEntry[] = [
      normalizeStorybookEntry(
        {
          id: 'ac-alert--default',
          type: 'story',
          title: 'Core/Alert',
          name: 'Default',
          importPath: '/src/alert.stories.ts',
          fileName: 'src/alert.stories.ts',
          tags: ['autodocs', 'status'],
        },
        {
          sourceEndpoints: ['index.json', 'stories.json'],
          hasDocsEntry: true,
        },
      ),
      normalizeStorybookEntry(
        {
          id: 'ac-alert--success',
          type: 'story',
          title: 'Core/Alert',
          name: 'Success',
          importPath: '/src/alert.stories.ts',
          fileName: 'src/alert.stories.ts',
          tags: ['autodocs', 'status'],
        },
        {
          sourceEndpoints: ['index.json'],
          hasDocsEntry: true,
        },
      ),
      normalizeStorybookEntry(
        {
          id: 'ac-alert--docs',
          type: 'docs',
          title: 'Core/Alert',
          name: 'Docs',
          importPath: '/src/alert.stories.ts',
          fileName: 'src/alert.stories.ts',
          tags: ['autodocs', 'status'],
        },
        {
          sourceEndpoints: ['stories.json'],
          hasDocsEntry: true,
        },
      ),
    ];

    const catalog = createCanonicalStorybookCatalog(
      {
        auditTimestamp: '2026-05-21T00:00:00.000Z',
        storybookBaseUrl: 'https://storybook.example.com',
        storybookVersionMarker: 5,
      },
      entries,
    );

    expect(catalog.components).toHaveLength(1);
    expect(catalog.components[0]).toMatchObject({
      componentPath: 'Core/Alert',
      title: 'Core/Alert',
      hasDocsEntry: true,
    });
    expect(catalog.components[0]?.storyIds).toEqual(['ac-alert--default', 'ac-alert--success']);
    expect(catalog.components[0]?.docsIds).toEqual(['ac-alert--docs']);
    expect(catalog.components[0]?.tags).toEqual(['autodocs', 'status']);
    expect(catalog.components[0]?.importPaths).toEqual(['/src/alert.stories.ts']);
    expect(catalog.components[0]?.fileNames).toEqual(['src/alert.stories.ts']);
  });
});
