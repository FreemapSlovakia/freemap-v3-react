import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { TerrainModelMessages } from './TerrainModelMessages.js';

const es: DeepPartialWithRequiredObjects<TerrainModelMessages> = {
  area: 'Área',
  texture: 'Mapa en la vista previa',
  texturePlain: 'Sin mapa',
  textureFailed: 'No se pudo cargar el mapa para esta área.',
  previewUnavailable: 'La vista previa 3D no está disponible aquí.',
  viewArea:
    'Una vista previa suavizada del área. Una vez creado, el modelo se muestra tal como lo contiene el archivo, simplificación incluida.',
  viewModel: 'Una vista previa fiel del modelo creado.',
  build: 'Crear modelo',
  sizeAndShape: 'Tamaño y forma',
  dimensions: 'Dimensiones del modelo',
  scale: 'Escala',
  detail: ({ detail }) => `Resolución horizontal: ${detail} m`,
  premiumFiner: (premiumLink, { detail, premiumDetail }) => (
    <>
      Con {premiumLink('acceso premium')}, la resolución horizontal baja hasta{' '}
      {premiumDetail} m donde los modelos nacionales del terreno son así de
      finos, en lugar de {detail} m.
    </>
  ),
  progressTiles: ({ done, total }) =>
    `Descargando datos de altitud (${done} / ${total})`,
  progressMesh: 'Construyendo el modelo',
  progressFile: 'Escribiendo el 3MF',
  exaggeration: 'Exageración vertical',
  exaggerationHint:
    'Las alturas se multiplican por este valor: por encima de 1, el relieve sale más empinado de lo que es.',
  base: 'Grosor de la base',
  simplification: 'Simplificación del modelo – desviación vertical máxima',
  simplificationOff: 'Desactivada',
  areaTooLarge:
    'El área es demasiado grande para un modelo. Acerque el mapa o seleccione un área más pequeña.',
  acrossAntimeridian:
    'El área cruza el meridiano 180. Seleccione un área a un solo lado de él.',
  download: 'Descargar STL',
  result: ({ height, triangles, size }) =>
    `Altura del modelo ${height} mm, ${triangles} triángulos, ${size}.`,
  colourFeatures: 'Elementos del mapa en color',
  colourFeaturesHint:
    'Los elementos elegidos se colorean en el modelo con sus colores del mapa, y el modelo se descarga como 3MF para una impresión multicolor: cada color, un filamento. Un área se rellena si su relleno en el mapa es al menos medio opaco; si no, solo se traza su contorno.',
  lineWidth: 'Grosor de línea',
  pointSize: 'Tamaño de los puntos',
  landcover: 'Cobertura del suelo',
  landcoverFailed: 'No se pudo cargar la cobertura del suelo.',
  landcoverDetail: 'Detalle mínimo de la cobertura del suelo',
  landcoverClasses: {
    farmland: 'Tierras de cultivo',
    meadow: 'Prados y hierba',
    builtUp: 'Zonas edificadas',
    forest: 'Bosque',
    rock: 'Roca y pedregal',
    glacier: 'Glaciares',
    water: 'Agua',
  },
  colours: 'Colores de los filamentos',
  ground: 'Terreno',
  download3mf: 'Descargar 3MF',
  premiumRefused: ({ m }) =>
    `Se rechazaron los datos de altitud premium, por lo que el modelo se construye con datos de ${m} m. Para más detalle, vuelva a iniciar sesión con una cuenta premium.`,
  partialData: ({ percent }) =>
    `El ${percent} del área no tiene datos de altitud; esa parte se aplana al punto más bajo.`,
  noData: 'No hay datos de altitud en esta área.',
  error: ({ err }) => `Error al generar el modelo: ${err}`,
  shareCredits:
    'Al publicar o compartir este modelo, acompáñelo de la siguiente atribución:',
  creditsNone: 'Los datos de altitud no indicaron de qué fuentes proceden.',
  unknownSources: 'Fuentes que no se pudieron identificar:',
  mentionFreemap: 'Si comparte el modelo, agradeceríamos una mención de:',
  discardModelTitle: 'Descartar el modelo',
  discardModelQuestion:
    'El modelo aún no se ha descargado. ¿Desea descartarlo?',
};

export default es;
