# Using Compass with ChatGPT in the Browser

This guide is for UX and UI teams who prefer ChatGPT in a web browser.

## The Short Version

ChatGPT in the browser can only use this MCP server if the ChatGPT workspace
supports an MCP connector, remote tool connection, or another approved bridge.
If it does not, the browser itself cannot launch the MCP server process.

That means there are two real setups:

1. **Browser ChatGPT with MCP support**: connect ChatGPT to this server once,
   then ask normal design questions in the browser.
2. **Browser ChatGPT without MCP support**: use an MCP-capable client or helper
   app to run the Compass request, then paste the results back into ChatGPT for
   discussion.

## Recommended UX/UI Flow

Use ChatGPT for the design conversation, and use Compass for grounded evidence.

1. Ask ChatGPT the UX question you are trying to solve.
2. Run the same question through an MCP-capable client that is connected to this
   server.
3. Use the returned Compass results to refine the layout, component choice,
   or content model.
4. Paste the result back into ChatGPT if you want help comparing options or
   drafting the UI copy.

Example prompt:

```md
I need a component recommendation for a pricing summary card that shows price,
line items, totals, and a primary action.
```

That request works well because the MCP server can return real Compass component
matches and confidence notes instead of guesses.

## What UX/UI Teams Usually Need

Most UX and UI teams want one of these outcomes:

- A component recommendation for a specific screen or pattern.
- A recommendation matrix for several UI needs at once.
- A way to compare candidate components against live Compass metadata.

The MCP server is built for those workflows. The browser is only the surface
you use to ask the question.

## If You Need Zero Setup

If your ChatGPT workspace cannot connect to MCP tools directly, the easiest path
is to hand the request to a small MCP-capable helper first.

Typical flow:

1. Build the SEA executable once.
2. Open it through an MCP-capable client.
3. Ask for the Compass recommendation.
4. Copy the result into ChatGPT for review, editing, or comparison.

That keeps the UX/UI user experience simple while still using live Compass data.
