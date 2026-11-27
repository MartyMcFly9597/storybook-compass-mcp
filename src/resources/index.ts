import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import type {
  ListResourcesResult,
  ReadResourceRequest,
  ReadResourceResult,
  Resource,
} from '@modelcontextprotocol/sdk/types.js';
import {
  COMPASS_COMPONENTS_MIME_TYPE,
  COMPASS_COMPONENTS_RESOURCE_NAME,
  COMPASS_COMPONENTS_RESOURCE_URI,
  readCompassComponentsResource,
} from './components.js';
import {
  COMPASS_SERVER_HELP_MARKDOWN,
  COMPASS_SERVER_HELP_RESOURCE_NAME,
  COMPASS_SERVER_HELP_RESOURCE_URI,
} from './help.js';

export { COMPASS_COMPONENTS_RESOURCE_URI, COMPASS_SERVER_HELP_RESOURCE_URI };

const RESOURCES: Resource[] = [
  {
    uri: COMPASS_COMPONENTS_RESOURCE_URI,
    name: COMPASS_COMPONENTS_RESOURCE_NAME,
    title: 'Compass components',
    description: 'Compact normalized Compass component index from cached Storybook metadata.',
    mimeType: COMPASS_COMPONENTS_MIME_TYPE,
  },
  {
    uri: COMPASS_SERVER_HELP_RESOURCE_URI,
    name: COMPASS_SERVER_HELP_RESOURCE_NAME,
    title: 'Compass server help',
    description: 'Compact help for Compass MCP tools, resources, and v1 limitations.',
    mimeType: 'text/markdown',
  },
];

function buildTextResourceResult(uri: string, mimeType: string, text: string): ReadResourceResult {
  return {
    contents: [
      {
        uri,
        mimeType,
        text,
      },
    ],
  };
}

/**
 * Lists static MCP resources exposed by the Compass server.
 */
export function listResourcesHandler(): ListResourcesResult {
  return {
    resources: RESOURCES,
  };
}

/**
 * Reads resource content for known resource URIs.
 */
export async function readResourceHandler(
  request: ReadResourceRequest,
): Promise<ReadResourceResult> {
  let uri: URL;
  try {
    uri = new URL(request.params.uri);
  } catch {
    throw new McpError(ErrorCode.InvalidParams, `Resource ${request.params.uri} not found`);
  }

  const resourceUri = uri.toString();
  if (resourceUri === COMPASS_COMPONENTS_RESOURCE_URI) {
    const content = await readCompassComponentsResource(resourceUri);
    return buildTextResourceResult(content.uri, content.mimeType, content.text);
  }

  if (resourceUri === COMPASS_SERVER_HELP_RESOURCE_URI) {
    return buildTextResourceResult(
      COMPASS_SERVER_HELP_RESOURCE_URI,
      'text/markdown',
      COMPASS_SERVER_HELP_MARKDOWN,
    );
  }

  throw new McpError(ErrorCode.InvalidParams, `Resource ${resourceUri} not found`);
}
