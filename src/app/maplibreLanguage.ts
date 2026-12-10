import { localizedTextField } from '@shared/localizedLabels.js';
import { Map as LeafletMap } from 'maplibre-gl';

(
  LeafletMap.prototype as LeafletMap & {
    setLanguage: (language: string) => void;
  }
).setLanguage = function (language: string) {
  const setLanguage = () => {
    for (const { id, layout } of this.getStyle().layers) {
      if (!layout || !('text-field' in layout)) {
        continue;
      }

      const localized = localizedTextField(
        this.getLayoutProperty(id, 'text-field'),
        language,
      );

      if (localized) {
        this.setLayoutProperty(id, 'text-field', localized);
      }
    }
  };

  if (this.isStyleLoaded()) {
    setLanguage();
  } else {
    this.once('styledata', () => {
      setLanguage();
    });
  }
};
