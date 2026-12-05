import { ElevationInfo } from '@features/elevationChart/components/ElevationInfo.js';
import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import { AreaInfo } from '../components/AreaInfo.js';
import type { MeasurementMessages } from './MeasurementMessages.js';

const es: DeepPartialWithRequiredObjects<MeasurementMessages> = {
  elevationFetchError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener la altitud del punto', err),
  elevationInfo: (params) => (
    <ElevationInfo
      {...params}
      lang="es"
      tileMessage="Tesela"
      maslMessage="Altitud"
    />
  ),
  areaInfo: (props) => (
    <AreaInfo {...props} areaLabel="Superficie" perimeterLabel="Perímetro" />
  ),
};

export default es;
