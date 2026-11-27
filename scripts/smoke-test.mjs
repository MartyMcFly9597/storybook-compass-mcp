import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { resolveSmokeTestOptions, resolveSmokeTestTarget } from './smoke-test-config.mjs';

const cliArgs = process.argv.slice(2);
const client = new Client({ name: 'smoke-test', version: '0.0.0' }, { capabilities: {} });
const target = resolveSmokeTestTarget(cliArgs, process.env);
const options = resolveSmokeTestOptions(cliArgs);
const transport = new StdioClientTransport({ command: target.command, args: target.args });

try {
  await client.connect(transport);
  console.log(await client.listTools());
  const smokeTestResult = await client.callTool({ name: 'smoke_test', arguments: {} });
  console.log(smokeTestResult);

  if (smokeTestResult.isError) {
    throw new Error(`smoke_test failed: ${JSON.stringify(smokeTestResult)}`);
  }

  if (options.exerciseRefresh) {
    const refreshResult = await client.callTool({ name: 'refresh_metadata_cache', arguments: {} });
    console.log(refreshResult);
    if (options.requireRefreshSuccess && refreshResult.isError) {
      throw new Error(`refresh_metadata_cache failed: ${JSON.stringify(refreshResult)}`);
    }
  }
} finally {
  await client.close().catch(() => undefined);
}
