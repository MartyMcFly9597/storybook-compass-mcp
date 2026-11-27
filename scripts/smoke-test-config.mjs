import path from 'node:path';

function parseArgsArray(rawArgs) {
  if (!rawArgs) {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(rawArgs);
  } catch {
    throw new Error('MCP args must be a JSON array of strings.');
  }

  if (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== 'string')) {
    throw new Error('MCP args must be a JSON array of strings.');
  }

  return parsed;
}

function hasNodeInlineExecutionArg(args) {
  return (
    args.includes('-e') ||
    args.includes('--eval') ||
    args.includes('-p') ||
    args.includes('--print')
  );
}

function hasExplicitNodeScriptArg(args) {
  for (const token of args) {
    if (token === '-') {
      return true;
    }

    if (token === '--') {
      return true;
    }

    if (token.startsWith('-')) {
      continue;
    }

    return true;
  }

  return false;
}

function ensureNodeEntrypoint(args) {
  if (hasNodeInlineExecutionArg(args) || hasExplicitNodeScriptArg(args)) {
    return args;
  }

  return [...args, 'dist/index.js'];
}

function isNodeCommand(command) {
  const stripped = String(command)
    .trim()
    .replace(/^['"]|['"]$/g, '');
  const normalized = path.basename(stripped).toLowerCase();
  return normalized === 'node' || normalized === 'node.exe';
}

export function resolveSmokeTestTarget(argv, env) {
  let cliCommand;
  let cliArgs;

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--command') {
      if (index + 1 >= argv.length) {
        throw new Error('--command requires a value.');
      }
      cliCommand = argv[index + 1];
      index += 1;
      continue;
    }

    if (token === '--args') {
      if (index + 1 >= argv.length) {
        throw new Error('--args requires a JSON array value.');
      }
      cliArgs = argv[index + 1];
      index += 1;
    }
  }

  const command = cliCommand ?? env.MCP_COMMAND ?? 'node';

  const rawArgs = cliArgs ?? env.MCP_ARGS;
  const args = rawArgs ? parseArgsArray(rawArgs) : [];

  if (!rawArgs && isNodeCommand(command)) {
    return {
      command,
      args: ['dist/index.js'],
    };
  }

  if (isNodeCommand(command)) {
    return {
      command,
      args: ensureNodeEntrypoint(args),
    };
  }

  return {
    command,
    args,
  };
}

export function resolveSmokeTestOptions(argv) {
  const exerciseRefresh = argv.includes('--exercise-refresh');
  const requireRefreshSuccess = argv.includes('--require-refresh-success');

  if (requireRefreshSuccess && !exerciseRefresh) {
    throw new Error('--require-refresh-success requires --exercise-refresh.');
  }

  return {
    exerciseRefresh,
    requireRefreshSuccess,
  };
}
