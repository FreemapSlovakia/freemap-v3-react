import { describe, expect, it } from 'vitest';
import { viewshedSettingsInitialState } from './model/settingsReducer.js';
import {
  parseViewshedSettings,
  serializeViewshedSettings,
} from './viewshedUrl.js';

describe('viewshed-settings', () => {
  it('writes nothing for the defaults', () => {
    expect(serializeViewshedSettings(viewshedSettingsInitialState)).toBe('');
  });

  it('reads back what it writes', () => {
    const settings = {
      ...viewshedSettingsInitialState,
      detail: 'detailed' as const,
      eye: 12,
      targetHeight: 2,
      color: '#ff8800',
      gamma: 3.5,
      alphaFloor: 0.25,
    };

    const param = serializeViewshedSettings(settings);

    expect(param).toBe('d:detailed/e:12/t:2/c:ff8800/g:3.5/a:0.25');

    expect(parseViewshedSettings(param)).toEqual({
      detail: 'detailed',
      eye: 12,
      targetHeight: 2,
      color: '#ff8800',
      gamma: 3.5,
      alphaFloor: 0.25,
    });
  });

  it('leaves out what is out of range or unknown', () => {
    expect(
      parseViewshedSettings('d:huge/e:5000/t:-1/c:red/g:0/a:2/x:1/e:'),
    ).toEqual({});
  });
});
