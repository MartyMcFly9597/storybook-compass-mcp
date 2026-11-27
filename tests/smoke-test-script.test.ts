import { describe, expect, it } from 'vitest';
import { resolveSmokeTestOptions, resolveSmokeTestTarget } from '../scripts/smoke-test-config.mjs';

describe('smoke-test target resolution', () => {
  it('uses node dist entrypoint by default', () => {
    const target = resolveSmokeTestTarget([], {});

    expect(target).toEqual({
      command: 'node',
      args: ['dist/index.js'],
    });
  });

  it('accepts explicit command and args from CLI flags', () => {
    const target = resolveSmokeTestTarget(
      [
        '--command',
        'dist/sea/storybook-compass-mcp-v0.1.0-win-x64.exe',
        '--args',
        '["--trace-warnings"]',
      ],
      {},
    );

    expect(target).toEqual({
      command: 'dist/sea/storybook-compass-mcp-v0.1.0-win-x64.exe',
      args: ['--trace-warnings'],
    });
  });

  it('falls back to MCP_COMMAND and MCP_ARGS environment variables', () => {
    const target = resolveSmokeTestTarget([], {
      MCP_COMMAND: 'dist/sea/storybook-compass-mcp-v0.1.0-linux-x64',
      MCP_ARGS: '["--no-warnings"]',
    });

    expect(target).toEqual({
      command: 'dist/sea/storybook-compass-mcp-v0.1.0-linux-x64',
      args: ['--no-warnings'],
    });
  });

  it('rejects invalid JSON in args input', () => {
    expect(() => resolveSmokeTestTarget(['--args', '{invalid'], {})).toThrow(
      'MCP args must be a JSON array of strings.',
    );
  });

  it('rejects missing CLI values for --command and --args', () => {
    expect(() => resolveSmokeTestTarget(['--command'], {})).toThrow('--command requires a value.');
    expect(() => resolveSmokeTestTarget(['--args'], {})).toThrow(
      '--args requires a JSON array value.',
    );
  });

  it('keeps node launcher behavior by appending dist/index.js when args omit a script', () => {
    const target = resolveSmokeTestTarget(['--args', '["--trace-warnings"]'], {});

    expect(target).toEqual({
      command: 'node',
      args: ['--trace-warnings', 'dist/index.js'],
    });
  });

  it('does not inject dist/index.js when node args already include an explicit script', () => {
    const target = resolveSmokeTestTarget(['--args', '["scripts/smoke-test.mjs"]'], {});

    expect(target).toEqual({
      command: 'node',
      args: ['scripts/smoke-test.mjs'],
    });
  });

  it('does not inject dist/index.js when node args include script without extension', () => {
    const target = resolveSmokeTestTarget(['--args', '["my-script"]'], {});

    expect(target).toEqual({
      command: 'node',
      args: ['my-script'],
    });
  });

  it('preserves node maintainer behavior for node.exe and absolute node command paths', () => {
    const nodeExeTarget = resolveSmokeTestTarget(
      ['--command', 'node.exe', '--args', '["--trace-warnings"]'],
      {},
    );
    const absoluteNodeTarget = resolveSmokeTestTarget(
      ['--command', 'C:/Program Files/nodejs/node.exe', '--args', '["--trace-warnings"]'],
      {},
    );

    expect(nodeExeTarget).toEqual({
      command: 'node.exe',
      args: ['--trace-warnings', 'dist/index.js'],
    });

    expect(absoluteNodeTarget).toEqual({
      command: 'C:/Program Files/nodejs/node.exe',
      args: ['--trace-warnings', 'dist/index.js'],
    });
  });
});

describe('smoke-test option resolution', () => {
  it('keeps refresh checks disabled by default', () => {
    const options = resolveSmokeTestOptions([]);

    expect(options).toEqual({
      exerciseRefresh: false,
      requireRefreshSuccess: false,
    });
  });

  it('enables refresh exercise and strict mode flags', () => {
    const options = resolveSmokeTestOptions(['--exercise-refresh', '--require-refresh-success']);

    expect(options).toEqual({
      exerciseRefresh: true,
      requireRefreshSuccess: true,
    });
  });

  it('rejects require-refresh-success when refresh exercise is disabled', () => {
    expect(() => resolveSmokeTestOptions(['--require-refresh-success'])).toThrow(
      '--require-refresh-success requires --exercise-refresh.',
    );
  });
});
