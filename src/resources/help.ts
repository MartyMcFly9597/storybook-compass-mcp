export const COMPASS_SERVER_HELP_RESOURCE_URI = 'compass://server/help';
export const COMPASS_SERVER_HELP_RESOURCE_NAME = 'server-help';

export const COMPASS_SERVER_HELP_MARKDOWN = `# Compass MCP Help

## Tools

- \`list_components\` - list normalized Compass components.
- \`search_components\` - search components by path, ids, tags, import paths, and entry names.
- \`get_component_docs\` - return compact metadata-derived component guidance, availability, ids, examples metadata, and usage caveats for a component, story id, or docs id.
- \`recommend_component\` - rank Compass components for a plain-language use case.
- \`discover_foundation_entries\` - return metadata-derived discovery guidance for foundation-related catalog entries only.
- \`get_design_tokens\` - return discovered token guidance with source confidence and evidence.
- \`get_color_palette\` - return discovered color guidance with explicit unavailable handling.
- \`get_typography_guidance\` - return discovered typography guidance with source confidence and evidence.
- \`get_spacing_guidance\` - return discovered spacing guidance with source confidence and evidence.
- \`get_base_style_guidance\` - return discovered base-style guidance with explicit unavailable handling.
- \`get_theme_usage_examples\` - return discovered theme usage guidance from metadata/docs signals.
- \`get_component_style_dependencies\` - return metadata-derived discovery guidance for style dependency hints on a known component path only.
- \`get_catalog_quality_report\` - report catalog coverage, foundation signal counts, and metadata limits.
- \`refresh_metadata_cache\` - refresh the in-memory Storybook metadata cache.

## Resources

- \`compass://components\` - compact JSON component index.
- \`compass://server/help\` - this help resource.

## Output compatibility

- \`recommend_component\`, \`get_component_docs\`, \`discover_foundation_entries\`, \`get_component_style_dependencies\`, and \`get_catalog_quality_report\` return additive \`structuredContent\` on successful calls.
- These stable tools also publish MCP \`outputSchema\` for client-side structured validation.
- Legacy \`content[0].text\` remains JSON text for backwards compatibility.
- Error responses remain \`isError: true\` plus JSON text only; they do not include \`structuredContent\`.

## v1 limitations

- Structured docs body is not available in v1.
- No design token resource is published in v1.
- Foundation tools return metadata hints only; they do not return authoritative token/color/spacing values or generated CSS.
- Verify authoritative foundation values and style dependencies in the design system docs/source.
- Raw Storybook iframe/rendered-doc inspection is deferred; any future version must follow \`docs/decisions/DR-0005-raw-storybook-inspection-guardrails.md\`.
- Resources are read-only and use the same in-memory metadata cache as the tools.

## How to interpret results

- Structured metadata is the primary source for this server.
- Inferred metadata/path signals are lower-confidence guidance.
- Deeper docs/source inspection is not available in the current version and is deferred unless added later under explicit guardrails.
`;
