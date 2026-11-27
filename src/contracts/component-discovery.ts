export interface DiscoveryComponent {
  id: string;
  title: string;
  componentPath: string;
  storyIds: string[];
  docsIds: string[];
  tags: string[];
  importPaths: string[];
}

export interface DiscoveryMeta {
  limit: number;
  total: number;
  returned: number;
  truncated: boolean;
  omitted: number;
}

export interface ListComponentsPayload extends Record<string, unknown> {
  components: DiscoveryComponent[];
  meta: DiscoveryMeta;
}

export interface SearchComponentsPayload extends ListComponentsPayload {
  query: string;
}
