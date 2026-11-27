import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import type { CanonicalStorybookCatalog } from '../compass-schema.js';
import { addStaleMetadataToPayload, loadCatalogWithCache } from '../tools/metadata-cache.js';

export const COMPASS_COMPONENTS_RESOURCE_URI = 'compass://components';
export const COMPASS_COMPONENTS_RESOURCE_NAME = 'components';
export const COMPASS_COMPONENTS_MIME_TYPE = 'application/json';

interface ComponentIndexEntry {
  componentPath: string;
  title: string;
  storyIds: string[];
  docsIds: string[];
  tags: string[];
  importPaths: string[];
  hasDocsEntry: boolean;
  fileNames: string[];
}

function buildComponentIndexEntry(
  component: CanonicalStorybookCatalog['components'][number],
): ComponentIndexEntry {
  return {
    componentPath: component.componentPath,
    title: component.title,
    storyIds: component.storyIds,
    docsIds: component.docsIds,
    tags: component.tags,
    importPaths: component.importPaths,
    hasDocsEntry: component.hasDocsEntry,
    fileNames: component.fileNames,
  };
}

function buildCatalogPayload(catalog: CanonicalStorybookCatalog): Record<string, unknown> {
  return {
    metadata: {
      auditTimestamp: catalog.metadata.auditTimestamp,
      storybookBaseUrl: catalog.metadata.storybookBaseUrl,
      storybookVersionMarker: catalog.metadata.storybookVersionMarker,
    },
    components: catalog.components.map(buildComponentIndexEntry),
  };
}

/**
 * Resolves the `compass://components` resource payload from cached metadata.
 */
export async function readCompassComponentsResource(uri: string): Promise<{
  uri: string;
  mimeType: string;
  text: string;
}> {
  const catalog = await loadCatalogWithCache();
  if (!catalog.ok) {
    throw new McpError(ErrorCode.InternalError, catalog.error.message, catalog.error);
  }

  const payload = buildCatalogPayload(catalog.value);
  addStaleMetadataToPayload(payload, catalog.cacheInfo);

  return {
    uri,
    mimeType: COMPASS_COMPONENTS_MIME_TYPE,
    text: JSON.stringify(payload),
  };
}
