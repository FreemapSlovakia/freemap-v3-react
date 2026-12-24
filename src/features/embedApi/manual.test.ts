import { readFileSync } from 'node:fs';
import { webMcpTools } from '@features/webMcp/tools/index.js';
import { describe, expect, it } from 'vitest';
import { EXCLUDED } from './attachEmbedApi.js';

const manual = readFileSync('src/manual/embed.en.md', 'utf8');

describe('embed manual', () => {
  it('documents every command the embed API offers', () => {
    const commands = [
      ...webMcpTools
        .map((tool) => tool.name)
        .filter((name) => !EXCLUDED.has(name)),
      'pick-location',
      'list-commands',
    ];

    expect(commands.filter((name) => !manual.includes(`\`${name}\``))).toEqual(
      [],
    );
  });

  it('lists none of the agent tools an embed leaves out', () => {
    expect(
      [...EXCLUDED].filter((name) => manual.includes(`\`${name}\``)),
    ).toEqual([]);
  });
});
