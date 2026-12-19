import { describe, expect, it } from 'vitest';
import {
  isReplacingEntry,
  isViewKept,
  noteMapMoved,
  ridingEntry,
  setEntry,
} from './urlUpdating.js';

function rides() {
  let replacing = false;

  ridingEntry(() => {
    replacing = isReplacingEntry();
  });

  return replacing;
}

describe('ridingEntry', () => {
  it('replaces the entry what is shown opened', () => {
    setEntry('opened');

    expect(isViewKept()).toBe(false);
    expect(rides()).toBe(true);
    expect(isReplacingEntry()).toBe(false);
  });

  it('is a step for what has no entry, moved since or not', () => {
    setEntry('unnamed');

    noteMapMoved();

    expect(isViewKept()).toBe(false);
    expect(rides()).toBe(false);
  });
});

describe('isViewKept', () => {
  it('keeps the view the user moved to', () => {
    setEntry('opened');

    noteMapMoved();

    expect(isViewKept()).toBe(true);
    expect(rides()).toBe(false);
  });

  it('keeps the view come back to, and Forward', () => {
    setEntry('restored');

    expect(isViewKept()).toBe(true);
    expect(rides()).toBe(true);
  });

  it('keeps the view moved to after Back, an entry of its own', () => {
    setEntry('restored');

    noteMapMoved();

    expect(isViewKept()).toBe(true);
    expect(rides()).toBe(false);
  });
});
