import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { OfflineMapExportMessages } from './OfflineMapExportMessages.js';

const es: DeepPartialWithRequiredObjects<OfflineMapExportMessages> = {
  format: 'Formato',
  map: 'Mapa',
  unknownMapType: 'Mapa desconocido',
  downloadArea: 'Exportar',
  name: 'Nombre',
  zoomRange: 'Rango de zoom',
  scale: 'Escala',
  email: 'Su dirección de correo electrónico',
  emailInfo:
    'Usaremos su correo electrónico para enviarle el enlace de descarga.',
  noVerifiedEmail:
    'El enlace de descarga se envía a su dirección de correo electrónico confirmada, y su cuenta aún no tiene ninguna.',
  addVerifiedEmail: 'Añadir una en su cuenta',
  success:
    'El mapa se está preparando. Cuando esté listo, se enviará un enlace de descarga a su correo electrónico.',
  summaryTiles: 'Teselas',
  summarySize: 'Tamaño est.',
  summaryPrice: (amount) => <>Precio total: {amount} créditos</>,
  usageIntro: 'Dónde se pueden usar los mapas MBTiles descargados:',
  usageDesktop: 'Escritorio:',
  usageAndroid: 'Android:',
  usageIos: 'iOS:',
  usageWeb: 'Web:',
  usageWebLead:
    'Leaflet, MapLibre GL JS u OpenLayers (mediante un servidor de teselas como',
  usageWebMid: 'o',
  usageWebTrail: ')',
  formatMbtiles: 'MBTiles',
  formatSqlitedb: 'SQLiteDB',
  formatMbtilesTooltip: 'Locus Map, Guru Maps, OruxMaps',
  formatSqlitedbTooltip: 'OsmAnd, Locus Map',
  outsideCoverage: (countries) =>
    `Este mapa solo se exporta para ${countries}; el resto del área quedará vacío.`,
};

export default es;
