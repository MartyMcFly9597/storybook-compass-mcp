# 🧭 Using Compass MCP with Vue and UX

## 🎯 Purpose

- Storybook content is often written for a single framework (for example Angular or React).
- This guide prioritizes Vue implementation guidance.
- The same pattern recommendations can be adapted to other frameworks.
- This MCP server is still useful for catalog-aligned component, pattern, and example discovery.
- Treat MCP output as guidance for design and implementation direction, not as automatic cross-framework conversion.

## 🟢 For Vue Developers

- Use MCP tools to choose the right Compass component or pattern before implementation.
- Use `get_component_docs` to inspect stories, examples, and metadata availability.
- Translate the selected pattern into Vue 3 component structure, props, and events.
- Do not copy framework-specific syntax unless a component package is explicitly framework-compatible or Web Component-based.
- If no Vue-compatible Compass component exists, implement semantic Vue/HTML that follows Compass intent.

Sample prompt:

```md
Use the storybook-compass-mcp server.

I am building a Vue 3 form component.
Find the best Compass component or pattern for a date range selector.
Inspect the docs/examples.
Then suggest a Vue-friendly implementation approach.
Do not copy framework-specific syntax directly unless the component is Vue-compatible or framework-agnostic.
```

## 🎨 For UI Designers

- Use MCP to find component candidates, states, variants, and example stories.
- Use MCP output to detect when a requirement likely needs composition instead of a single component.
- Use Compass-first discovery before selecting external UI libraries.

## 🧰 For Code Developers (Non-Vue Too)

- Start with the same Compass discovery flow and evidence fields.
- Translate selected patterns into your framework's component model and state/event conventions.
- Treat framework-specific snippets in Storybook as behavior references, not direct implementation code.

Sample prompts:

```md
Use the storybook-compass-mcp server.

I need the best Compass pattern for a primary CTA section.
Recommend candidates and show key story examples.
```

```md
Use the storybook-compass-mcp server.

For a search results page, suggest Compass patterns for a filters sidebar and sorting controls.
Call out likely composition needs.
```

```md
Use the storybook-compass-mcp server.

Identify Compass candidates for a result card pattern.
Include likely states/variants and confidence.
```

```md
Use the storybook-compass-mcp server.

Find the right Compass validation alert pattern for form errors.
Include examples and confidence.
```

```md
Use the storybook-compass-mcp server.

Recommend Compass drawer or modal confirmation patterns for summary actions.
Include when each candidate is a better fit.
```

## 🧪 For UX Team

- Ask MCP in plain language whether Compass has a pattern for a screen or interaction.
- Use recommended candidates to compare options during design discussion.
- Build a simple recommendation matrix for workflow steps.
- Identify gaps where Compass has no direct match and track fallback decisions.

Sample prompt:

```md
Use the storybook-compass-mcp server.

For a listing page, identify the best Compass patterns for:

- result cards
- filters
- sorting
- alerts
- package details drawer

Return a simple matrix with:

- UI need
- recommended Compass component/pattern
- confidence
- notes for UX discussion
```

## ⚠️ Important Limitation

- The MCP server reads structured Storybook metadata endpoints.
- It does not scrape rendered iframe HTML.
- Rich docs body may be unavailable in v1 structured metadata.
- Raw Storybook inspection (#12) remains deferred until there is a concrete debugging need and should stay opt-in and lower-trust than structured metadata.
