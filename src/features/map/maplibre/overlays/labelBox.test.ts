import { describe, expect, it } from 'vitest';
import { truncateLabel } from './labelBox.js';

describe('truncateLabel', () => {
  it('keeps a short label as it is', () => {
    expect(truncateLabel('Kochova záhrada', 24)).toBe('Kochova záhrada');
  });

  it('cuts a long one with an ellipsis', () => {
    expect(truncateLabel('Bratislava – mestská časť Staré Mesto', 24)).toBe(
      'Bratislava – mestská ča…',
    );
  });

  it('puts it on one line', () => {
    expect(truncateLabel('"Closed"\n\nThe shop is gone', 40)).toBe(
      '"Closed" The shop is gone',
    );
  });
});
