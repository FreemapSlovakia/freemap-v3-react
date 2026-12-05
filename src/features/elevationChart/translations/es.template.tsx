import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { ElevationSourcesList } from '../components/ElevationSources.js';
import type { ElevationChartMessages } from './ElevationChartMessages.js';

const es: DeepPartialWithRequiredObjects<ElevationChartMessages> = {
  uphill: 'Ascenso total',
  downhill: 'Descenso total',
  downloadAsSvg: 'Descargar como SVG',
  showWaypoints: 'Mostrar puntos de ruta',
  elevationSource: 'Datos de altitud',
  showAllSources: 'Mostrar todo',
  elevationSourceList: (props) => <ElevationSourcesList {...props} />,
  fetchError: 'No se ha podido leer la altitud',
  rangeHint: () => (
    <>
      Desplace la rueda para ampliar el gráfico; una vez ampliado, arrástrelo
      para moverse por él. Para medir una parte de la línea, mantenga pulsada la
      tecla <kbd>Mayús</kbd> y arrastre.
    </>
  ),
  rangeHintTouch:
    'Pellizque para ampliar el gráfico; una vez ampliado, arrástrelo para moverse por él. Para medir una parte de la línea, mantenga pulsado y luego arrastre.',
};

export default es;
