import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './es-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0s.\xa0n.\xa0m.';

const getErrorMarkup = (ticketId?: string) => `
<h1>¡Error de la aplicación!</h1>
<p>
  ${
    ticketId
      ? `El error se ha notificado automáticamente con el ID de ticket <b>${ticketId}</b>.`
      : ''
  }
  Puede informar del problema en <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  o bien enviarnos los detalles por correo electrónico a <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Gracias.
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    iso: 'es_ES',
    elevationProfile: 'Perfil de altitud',
    save: 'Guardar',
    cancel: 'Cancelar',
    modify: 'Modificar',
    delete: 'Eliminar',
    remove: 'Quitar',
    close: 'Cerrar',
    cancelAutoClose: 'Cancelar el cierre automático',
    collapse: 'Contraer',
    expand: 'Expandir',
    showMore: 'Mostrar más',
    apply: 'Aplicar',
    exitFullscreen: 'Salir de pantalla completa',
    fullscreen: 'Pantalla completa',
    yes: 'Sí',
    no: 'No',
    masl,
    viewpoint: 'Punto de observación',
    eyeHeight: 'Altura de los ojos',
    eyeHeightHint:
      'Altura sobre el suelo del punto de observación — una torre o un dron, no la altitud en sí.',
    maxVisibleDistance: 'Distancia visible máx.',
    info: 'Información',
    terrain: {
      bareEarth:
        'El modelo del terreno es suelo desnudo: los bosques y los edificios no aparecen, así que el terreno que un bosque ocultaría se considera despejado. Es, con diferencia, la mayor fuente de error.',
      coverage:
        'El detalle varía según el país. Donde existe un modelo nacional obtenido por escaneo láser, el primer plano es nítido; en el resto responde un modelo global de 30 m.',
    },
    copyCode: 'Copiar código',
    markdown: {
      write: 'Escribir',
      preview: 'Vista previa',
      hint: () => (
        <>
          El texto se puede formatear con{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdown
          </a>
          .
        </>
      ),
    },
    loading: 'Cargando…',
    placeAway: ({ name, distance }) => `${name}, a ${distance}`,
    ok: 'OK',
    preventShowingAgain: 'No volver a mostrar',
    closeWithoutSaving: '¿Cerrar la ventana sin guardar los cambios?',
    resetToDefaults: 'Restablecer valores predeterminados',
    back: 'Atrás',
    valueRange: ({ min, max }) => (
      <>
        Introduzca un valor entre {min} y {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Introduzca un valor superior a {min}.</>,
    invalidUrl: 'Introduzca una URL que empiece por http:// o https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) =>
      addError(messages, 'Error de la aplicación', err),
    seconds: 'segundos',
    minutes: 'minutos',
    meters: 'metros',
    createdAt: 'Creado el',
    modifiedAt: 'Modificado el',
    actions: 'Acciones',
    add: 'Añadir',
    clear: 'Borrar',
    convertToDrawing: 'Convertir en dibujo',
    toggleObjectType:
      'Haga clic para mostrar u ocultar los objetos de este tipo',
    copyToDrawing: 'Copiar al dibujo',
    copyTo: ({ tool }) => <>Copiar a {tool}</>,
    convertAllToDrawing: 'Convertir todo en dibujo',
    openIn: ({ what }) => <>Abrir en {what}</>,
    panoramaFromHere: 'Panorama desde aquí',
    viewshedFromHere: 'Cuenca visual desde aquí',
    toposcopeFromHere: 'Toposcopio desde aquí',
    lookAtInPanorama: 'Ver esto en el panorama',
    locationActions: 'Acciones del lugar',
    convert: {
      geometry: 'Geometría',
      pointOnly: 'Solo punto',
      fullGeometry: 'Geometría propia',
      label: 'Etiqueta',
      labelHint: 'Escriba {p:name} para mostrar una propiedad llamada name.',
      labelMode: 'Guardar la etiqueta como',
      preview: 'Vista previa',
      labelTemplate: 'Plantilla',
      labelResolved: 'Texto sin formato',
      properties: 'Propiedades que transferir',
      noProperties: 'No hay propiedades que transferir.',
      labelKeysKept: 'Una propiedad que usa la etiqueta se transfiere siempre.',
    },
    simplify: {
      title: 'Simplificar',
      deviation: 'Desviación máxima',
      none: 'ninguna',
      vertices: ({ from, to }) => (
        <>
          Puntos: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Copiar URL',
    copyPageUrl: 'Copiar la URL de la página',
    savingError: ({ err }) => addError(messages, 'Error al guardar', err),
    loadError: ({ err }) => addError(messages, 'Error al cargar', err),
    deleteError: ({ err }) => addError(messages, 'Error al eliminar', err),
    operationError: ({ err }) =>
      addError(messages, 'Error de la operación', err),
    deleted: 'Eliminado.',
    saved: 'Guardado.',
    visual: 'Visualización',
    drawingTool: 'Herramienta de dibujo',
    noDrawingTool: 'Seleccionar',
    copyOk: 'Copiado al portapapeles.',
    inAppBrowser:
      'Esta página está abierta en el navegador integrado de otra aplicación, sin su sesión ni su configuración de Freemap. Ábrala fuera de esa aplicación, o copie el enlace y péguelo en el cuadro de búsqueda de su Freemap instalado.',
    openInApp: 'Abrir en la aplicación',
    openInSafari: 'Abrir en Safari',
    copyLink: 'Copiar enlace',
    noCookies: () => (
      <>
        Esta función requiere aceptar el{' '}
        <CookiesConsentText>consentimiento de cookies</CookiesConsentText>.
      </>
    ),
    name: 'Nombre',
    icon: 'Icono',
    iconChoose: 'Elegir icono…',
    iconNone: 'Sin icono',
    iconSearch: 'Buscar iconos',
    load: 'Cargar',
    unknown: 'Desconocido',
    enablePopup:
      'Permita las ventanas emergentes para este sitio en su navegador.',
    broadcastChannelUnsupported:
      'Su navegador no admite esta acción (BroadcastChannel no está disponible, p. ej., en modo privado o en un navegador integrado en una aplicación). Utilice una ventana normal de un navegador moderno.',
    componentLoadingError:
      'Error al cargar el componente. Compruebe su conexión a Internet.',
    offline: 'No hay conexión a Internet.',
    offlineUnavailable: 'No disponible sin conexión a Internet.',
    offlineToolUnavailable:
      'Esta herramienta no puede cargar nada sin conexión a Internet.',
    offlineNotice:
      'No hay conexión a Internet, así que aquí no se puede cargar ni enviar nada.',
    connectionError: 'Error al conectar con el servidor.',
    experimentalFunction: 'Función experimental',
    externalService: 'Servicio de terceros, con restricciones de uso',
    attribution: () => (
      <Attribution unknown="La licencia del mapa no está especificada" />
    ),
    unauthenticatedError: 'Inicie sesión para acceder a esta función.',
    confirmation: 'Confirmación',
    export: 'Exportar',
    success: '¡Hecho!',
    expiration: 'Vencimiento',
    privacyPolicy: 'Política de privacidad',
    termsOfService: 'Condiciones del servicio',
    refundPolicy: 'Política de reembolso',
    infoAndLegal: 'Información del mapa y aviso legal',
    newOptionText: 'Añadir %value%',
    noOptionsText: 'No se ha encontrado nada para %value%',
    deleteButtonText: 'Quitar %value% de la lista',
    accept: 'Aceptar',
  },

  generic: {
    color: 'Color',
    size: 'Tamaño',
    weight: 'Grosor',
    width: 'Anchura',
  },

  theme: {
    light: 'Modo claro',
    dark: 'Modo oscuro',
    auto: 'Modo automático',
  },

  cardinals: {
    n: 'N',
    ne: 'NE',
    e: 'E',
    se: 'SE',
    s: 'S',
    sw: 'SO',
    w: 'O',
    nw: 'NO',
  },

  mailWatch: {
    unwatch: 'Notificaciones por correo activadas — desactivar',
    watch: 'Notificaciones por correo desactivadas — activar',
    disabled:
      'Estos correos están desactivados en la configuración de su cuenta',
    noEmail: 'Su cuenta no tiene ninguna dirección de correo confirmada',
    title: 'Notificaciones por correo electrónico',
    stopped: ({ kind, title }) =>
      `Ya no recibirá correos sobre ${{ event: 'el evento', picture: 'la foto' }[kind]}${title ? ` “${title}”` : ''}.`,
    resumed: ({ kind, title }) =>
      `Volverá a recibir correos sobre ${{ event: 'el evento', picture: 'la foto' }[kind]}${title ? ` “${title}”` : ''}.`,
    filterStopped: ({ title }) =>
      `Ya no recibirá correos sobre nuevos eventos del filtro guardado “${title}”.`,
    filterResumed: ({ title }) =>
      `Volverá a recibir correos sobre nuevos eventos del filtro guardado “${title}”.`,
    filterGone:
      'Este filtro guardado ya no existe, así que no llegarán más correos sobre él.',
    undo: 'Deshacer',
    stop: 'Dejar de recibir los correos',
    openEvent: 'Abrir el evento',
    openPhoto: 'Abrir la foto',
    settings: 'Configuración del correo',
    invalid: 'Este enlace no es válido.',
    gone: (kind) =>
      `${{ event: 'Este evento', picture: 'Esta foto' }[kind]} ya no existe, así que no llegarán más correos al respecto.`,
  },

  comments: {
    none: 'No hay comentarios',
    login: 'Inicie sesión para participar en la conversación.',
    placeholder: 'Nuevo comentario',
    add: 'Añadir',
    edited: 'editado',
    deleted: 'Comentario eliminado',
    removedByOwner: {
      event: 'Eliminado por el organizador',
      picture: 'Eliminado por el autor de la foto',
    },
    removedByModerator: 'Eliminado por un moderador',
    deleteTitle: 'Eliminar comentario',
    deleteMessage: '¿Eliminar este comentario? Su texto no se podrá recuperar.',
  },

  selections: {
    drawPoints: 'Punto',
    drawLines: 'Línea',
    drawPolygons: 'Polígono',
    drawPolygonHole: 'Hueco en el polígono',
    tracking: 'Seguimiento',
    linePoint: 'Punto de la línea',
    polygonPoint: 'Punto del polígono',
    objects: 'Objeto (PDI)',
    event: 'Evento',
  },

  tools: {
    none: 'Cerrar herramienta',
    routePlanner: 'Planificador de rutas',
    objects: 'Objetos (PDI)',
    photos: 'Fotos',
    drawPoints: 'Dibujo de puntos',
    drawLines: 'Dibujo de líneas',
    drawPolygons: 'Dibujo de polígonos',
    dataViewer: 'Dibujo y datos',
    changesets: 'Cambios en el mapa',
    mapDetails: 'Detalles del mapa',
    tracking: 'Seguimiento en directo',
    gpsRecorder: 'Grabador GPS',
    toposcope: 'Toposcopio',
    panorama: 'Panorama',
    myMaps: 'Mis mapas',
    myMap: 'Mi mapa',
  },

  mainMenu: {
    title: 'Menú principal',
    logOut: 'Cerrar sesión',
    logIn: 'Iniciar sesión',
    account: 'Cuenta',
    mapFeaturesExport: 'Exportación de datos del mapa',
    gpsDevicesMapExports: 'Mapas para dispositivos GPS',
    embedMap: 'Insertar el mapa',
    offlineMapExport: 'Exportación de mapas sin conexión',
    supportUs: 'Apoyar a Freemap',
    help: 'Información y ayuda',
    back: 'Atrás',
    mapLegend: 'Leyenda del mapa',
    contacts: 'Contactos',
    feedback: 'Comentarios y sugerencias',
    translationFeedback: 'Comentarios sobre la traducción',
    facebook: 'Freemap en Facebook',
    twitter: 'Freemap en Twitter',
    youtube: 'Freemap en YouTube',
    github: 'Freemap en GitHub',
    mastodon: 'Freemap en Mastodon',
    googlePlay: 'Freemap en Google Play',
    appStore: 'Freemap en App Store',
    automaticLanguage: 'Automático',
    mapToDocumentExport: 'Exportación del mapa a imagen/documento',
    terrainModel: 'Modelo 3D del terreno',
    osmWiki: 'Documentación de OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/ES:P%C3%A1gina_principal',
    status: 'Estado de los servicios',
    language: 'Idioma',
    manual: 'Manual',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Borrar los elementos del mapa',
    close: 'Cerrar',
    closeTool: 'Cerrar herramienta',
    locateMe: 'Mostrar mi ubicación',
    pickPlacePrompt: 'Haga clic en el mapa donde está el lugar',
    placeName: 'Nombre del lugar',
    addPlace: 'Añadir lugar',
    locationError: 'Error al obtener la ubicación.',
    locationNoSignal: 'Aún no hay señal GPS.',
    headingSource: 'Indicador de dirección',
    headingSources: {
      none: 'Oculto',
      gps: 'Dirección de desplazamiento',
      compass: 'Brújula del dispositivo',
    },
    headingSourceHelp:
      'La dirección de desplazamiento procede del GPS y solo se muestra en movimiento. La brújula del dispositivo funciona también en reposo, pero necesita permiso y puede ser imprecisa.',
    bearingLine: 'Distancia y rumbo',
    bearingLineHelp:
      'Durante la localización, traza una línea entre su posición y una cruz en el centro del mapa, con la distancia y el rumbo desde su posición hasta la cruz. Aparece en cuanto el mapa se desplaza fuera de su posición.',
    compassPermissionDenied: 'Se ha denegado el acceso a la brújula.',
    compassUnavailable:
      'No hay datos de brújula. Puede que el dispositivo no tenga brújula o que el acceso esté bloqueado.',
    resetNorth: 'Orientar al norte',
    layFlat: 'Quitar la inclinación',
    tilt: 'Inclinar el mapa',
    compassDrag: 'Arrastre para girar e inclinar el mapa',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    devInfo: () => (
      <div>
        Esta es una versión de prueba de Freemap Slovakia. Para la versión de
        producción, vaya a <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Derechos de autor',
    cookieConsent: () => (
      <CookieConsent
        prompt="Algunas funciones pueden requerir cookies."
        local="Cookies de configuración local y de inicio de sesión mediante redes sociales"
        analytics="Cookies analíticas"
      />
    ),
    infoBars: {},
  },

  search: {
    inProgress: 'Buscando…',
    noResults: 'No se han encontrado resultados',
    prompt: 'Introduzca el lugar',
    routeFrom: 'Ruta desde aquí',
    routeTo: 'Ruta hasta aquí',
    fetchingError: ({ err }) => addError(messages, 'Error de búsqueda', err),
    buttonTitle: 'Buscar',
    placeholder: 'Buscar lugares y funciones',
    findPlace: 'Buscar un lugar o una dirección',
    result: 'Resultado',
    showMore: 'Mostrar más',
    recent: 'Búsquedas recientes',
    places: 'Mis lugares',
    keepOnMap: 'Mantener en el mapa',
    offlineHint:
      'Sin conexión a Internet solo se pueden encontrar coordenadas, un recuadro delimitador, números de tesela (z/x/y) o GeoJSON pegado.',
    sources: {
      bbox: 'Recuadro delimitador',
      geojson: 'GeoJSON',
      tile: 'Tesela',
      coords: 'Coordenadas',
      place: 'Mi lugar',
      'overpass-nearby': 'Cerca',
      'overpass-surrounding': 'Elementos que lo contienen',
      'nominatim-forward': 'Geocodificación',
      'nominatim-reverse': 'Geocodificación inversa',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Nodo',
      way: 'Vía',
      relation: 'Relación',
    },
    commands: {
      caption: 'Funciones',
      keywords: {
        'tool-route-planner':
          'navegación, ruta, itinerario, cómo llegar, indicaciones, planificar, senderismo, bici',
        'tool-draw-points':
          'dibujo, dibujar, marcador, chincheta, pin, anotar, nota',
        'tool-draw-lines':
          'dibujo, dibujar, medir distancia, longitud, regla, trazado, camino',
        'tool-draw-polygons':
          'dibujo, dibujar, medir superficie, área, zona, región',
        'tool-import-file':
          'tracks, track, gpx, kml, kmz, tcx, geojson, importar, subir, abrir archivo, fichero',
        'tool-map-details': 'identificar, inspeccionar, qué hay aquí, wms',
        'tool-changesets':
          'ediciones osm, changesets, conjuntos de cambios, editores, contribuciones, mapeadores',
        'tool-tracking':
          'compartir ubicación, compartir posición, localizar dispositivo, tiempo real, tracking, localizador',
        'tool-toposcope':
          'cumbres, picos, montañas, horizonte, mesa de orientación, toposcope',
        'tool-panorama': '360, vista, picos, cumbres, horizonte, terreno',
        'tool-gps-recorder': 'grabar track, grabación, registrador, logger',
        'modal-account':
          'perfil, mi cuenta, configuración, ajustes, cerrar sesión, token de aplicación, clave api',
        'modal-login': 'iniciar sesión, entrar, acceder, login, cuenta',
        'modal-my-maps': 'mapas guardados, guardar mapa, compartir mapa',
        'modal-map-features-export':
          'exportar, gpx, geojson, descargar datos, guardar elementos',
        'modal-map-to-document-export':
          'exportar, imprimir, pdf, png, jpeg, webp, svg, imagen, póster, cartel',
        'modal-terrain-model':
          'impresión 3d, stl, impresora, relieve, maqueta, altitud, montañas',
        'modal-offline-map-export':
          'exportar, sin conexión, offline, descargar teselas, mbtiles, tarjeta sd',
        'modal-embed':
          'iframe, insertar, incrustar, embed, sitio web, página web, código html',
        'modal-support-us':
          'donar, donación, apoyar, contribuir, patrocinar, dinero',
        'modal-legend': 'símbolos, leyenda, simbología',
        'modal-manual':
          'ayuda, guía, documentación, cómo, tutorial, instrucciones',
        'manual-getting-started':
          'ayuda, manual, conceptos básicos, introducción, primeros pasos',
        'manual-shortcuts':
          'teclado, teclas, atajos, atajos de teclado, combinaciones',
        'manual-search':
          'ayuda, buscar, encontrar, geocodificación, coordenadas, dirección, lugar, mantener en el mapa',
        'manual-osm-notes':
          'ayuda, nota, informar, notificar, error, fallo, openstreetmap, josm, id',
        'manual-events':
          'ayuda, evento, excursión, salida, quedada, club, calendario, interesado, asistiré, organizador',
        'manual-terrain-model':
          'ayuda, impresión 3d, imprimir, impresora, stl, 3mf, relieve, maqueta, bambu',
        'manual-route-planner':
          'ayuda, navegación, cómo llegar, indicaciones, puntos de paso, planificar ruta, itinerario',
        'manual-maps':
          'ayuda, capas, mapa base, capa superpuesta, gestor de mapas, biblioteca, instalar, preajuste, leyenda, opacidad',
        'manual-custom-maps':
          'ayuda, mapa propio, mapa personalizado, wms, tms, url de teselas, añadir fuente',
        'manual-shading':
          'ayuda, sombreado, relieve, terreno, vista del cielo, apertura, lidar, mdt, mde, dem',
        'manual-weather-radar':
          'ayuda, lluvia, precipitación, tiempo, meteo, pronóstico, tormenta, animación',
        'manual-weather-forecast':
          'ayuda, meteo, tiempo, temperatura, nieve, viento, rachas, nubes, nubosidad, tormenta, por horas',
        'view-north':
          'brújula, girar, giro, rotación, orientación, rumbo, azimut, restablecer giro, rotate',
        'view-flat':
          'inclinar, 2d, vista cenital, desde arriba, enderezar, tilt',
        'view-tilt':
          'inclinación, perspectiva, relieve, terreno, montañas, altitud, exageración, modelo 3d, tilt',
        'view-globe':
          'tierra, esfera, mundo, globo terráqueo, proyección, mapa plano, globe',
        'manual-panorama':
          'ayuda, 360, vista, picos, cumbres, horizonte, renderizado del terreno',
        'manual-viewshed':
          'ayuda, visibilidad, cuenca visual, línea de visión, qué se ve, vista desde',
        'manual-toposcope':
          'ayuda, mesa de orientación, toposcopio, picos, cumbres, orientación, imprimir',
        'manual-map-export':
          'ayuda, imprimir, impresión, pdf, png, svg, jpeg, webp, imagen, póster, exportar mapa',
        'manual-objects':
          'ayuda, pdi, poi, puntos de interés, lugares, categorías, servicios, osm',
        'manual-map-details':
          'ayuda, identificar, qué hay aquí, elementos, elemento osm, historial, wms',
        'manual-changesets':
          'ayuda, ediciones osm, changesets, conjuntos de cambios, mapeadores, contribuciones, cambios recientes',
        'manual-my-maps':
          'ayuda, mapas guardados, guardar mapa, compartir mapa, cuenta, sin guardar',
        'manual-account':
          'ayuda, iniciar sesión, login, cerrar sesión, perfil, token de aplicación, clave api, eliminar cuenta, borrar cuenta',
        'manual-gps-recorder':
          'ayuda, grabar track, grabación, registrador, android, segundo plano',
        'manual-ai':
          'ayuda, ia, inteligencia artificial, llm, chatgpt, claude, gemini, asistente, agente, webmcp, llms.txt',
        'manual-drawing':
          'ayuda, medir, medición, distancia, área, superficie, línea, polígono, punto, dibujo',
        'manual-tracks':
          'ayuda, gpx, kml, track, importar, perfil de altitud, colorear, exportar',
        'manual-photos':
          'ayuda, galería, fotos, fotografías, imágenes, subir, cómo',
        'manual-tracking':
          'ayuda, seguimiento en directo, tracking, compartir ubicación, configurar dispositivo, locus, osmand',
        'manual-offline':
          'ayuda, descargar mapas, sin conexión, offline, caché',
        'manual-devices':
          'ayuda, garmin, locus, oruxmaps, geocaching, insertar, incrustar, abrir en aplicación',
        'manual-premium':
          'ayuda, suscripción, precio, pago, créditos, comprar, anuncios, publicidad, cancelar, reembolso, premium',
        'manual-about':
          'openstreetmap, osm, asociación, comunidad, contribuir, mapeo, cartografía, licencia, atribución, créditos, copyright, derechos de autor, uso comercial',
        'modal-about': 'contacto, correo, e-mail, email, aplicación móvil, app',
        'modal-feedback':
          'informar, notificar, reportar, error, fallo, problema, bug, opinión, captura de pantalla, captura, error en el mapa, falta, idea, propuesta, mejora, deseo, traducción, feedback',
        'modal-map-manager':
          'mapas instalados, mapas disponibles, biblioteca de mapas, catálogo, instalar, desinstalar, añadir mapas, más mapas, configuración de capas, capas, gestionar mapas, barra de herramientas, menú, opacidad, atajo, mapas personalizados, mapa propio, wms, tms, añadir fuente',
        'modal-offline-maps':
          'mapas descargados, almacenamiento, sin conexión, offline',
        'modal-browse-cache': 'caché, teselas en caché, almacenamiento',
        'modal-map-preferences':
          'configuración, ajustes, opciones, opacidad de capas, idioma de los nombres, topónimos, transliteración',
        'modal-elevation-settings':
          'altitud, elevación, perfil, configuración del gráfico',
        'clear-map-features':
          'borrar todo, eliminar, quitar, limpiar, restablecer mapa',
        'weather-forecast':
          'tiempo, meteo, pronóstico, temperatura, lluvia, nieve, viento, tormenta',
        'layer-X':
          'senderismo, excursionismo, ciclismo, bici, esquí, equitación, freemap, outdoor',
        'layer-XK': 'senderos, señalización, marcas, kst',
        'layer-O': 'osm, mapnik, estándar',
        'layer-S': 'satélite, ortofoto, imágenes aéreas',
        'layer-J1': 'satélite, ortofoto, imágenes aéreas',
        'layer-J2': 'satélite, ortofoto, imágenes aéreas',
        'layer-J3': 'satélite, ortofoto, imágenes aéreas',
        'layer-d': 'transporte público, autobuses, trenes, horarios',
        'layer-I': 'imágenes, galería, fotografías',
        'layer-A': 'excursiones, salidas, quedadas, encuentros, calendario',
        'layer-w': 'wiki, artículos',
        'layer-n':
          'openstreetmap, errores, fallos, incidencias, informes, mapeo',
        'layer-R': 'tiempo, meteo, lluvia, precipitación, tormenta, pronóstico',
        'layer-v':
          'visibilidad, línea de visión, visto desde, panorama, terreno',
        'layer-7': 'sombreado, relieve, terreno, altitud, lidar',
        'layer-h':
          'sombreado, relieve, terreno, altitud, pendiente, orientación, sombreado personalizado',
        'layer-c': 'color, en blanco, vacío, fondo, liso, tinte, relleno',
        'layer-l1': 'caminos forestales, pistas forestales, nlc',
        'layer-l2': 'caminos forestales, pistas forestales, nlc',
        'layer-FL': 'vectorial, openmaptiles, calles',
        'layer-FP': 'vectorial, openmaptiles, claro, gris, mapa base',
        'layer-FD': 'vectorial, openmaptiles, oscuro, noche, negro',
        'layer-UC': 'vectorial, shortbread, calles',
        'layer-UG': 'vectorial, shortbread, gris, claro, mapa base',
        'layer-UD': 'vectorial, shortbread, oscuro, noche',
        'layer-VO': 'vectorial',
        'layer-VS': 'vectorial',
        'layer-VD': 'vectorial',
        'layer-VT': 'vectorial',
        'layer-WDZ': 'árboles, bosque, especies',
        'layer-WLT': 'bosque, arbolado, monte',
        'layer-WGE': 'geología, rocas',
        'layer-WKA': 'parcelas, catastro, registro de la propiedad',
        'layer-wka': 'parcelas, catastro, registro de la propiedad',
        'layer-xs':
          'escala sac, dificultad, alpinismo, trepada, capa superpuesta',
        'layer-xq':
          'firme, superficie, estado de la carretera, baches, irregular, capa superpuesta',
        'layer-xm':
          'bicicleta de montaña, btt, mtb, singletrack, enduro, descenso, capa superpuesta',
        'layer-xh':
          'rutas, señalización, marcas, postes indicadores, balizas, capa superpuesta',
        'layer-xb':
          'ciclismo, bici, bicicleta, btt, mtb, rutas, carril bici, capa superpuesta',
        'layer-xl': 'esquí, esquí de fondo, rutas, pistas, capa superpuesta',
        'layer-xr': 'equitación, caballo, ecuestre, rutas, capa superpuesta',
        'layer-xa':
          'híbrido, aéreo, satélite, ortofoto, etiquetas, capa superpuesta',
        'layer-xc':
          'curvas de nivel, isolíneas, altitud, relieve, capa superpuesta',
        'layer-WHC': 'química del agua, hidrología',
      },
    },
  },

  mapLayers: {
    showMore: 'Mostrar más mapas',
    showAll: 'Mostrar todos los mapas',
    filterMaps: 'Filtrar mapas',
    noMapsFound: 'No se han encontrado mapas',
    settings: 'Gestionar mapas',
    layers: 'Mapas',
    switch: 'Mapas',
    photoFilterWarning: 'El filtrado de fotos está activo',
    eventFilterWarning: 'El filtrado de eventos está activo',
    interactiveLayerWarning: 'La capa de datos está oculta',
    hiddenLayersWarning: 'Algunas capas están ocultas',
    minZoomWarning: (minZoom) => `Disponible a partir del zoom ${minZoom}`,
    outsideViewWarning: 'La vista actual está fuera de este mapa',
    offlineWarning: 'Este mapa no está guardado para usarlo sin conexión',
    letters: {
      S: 'Aérea',
      J1: 'Aérea (2017-2019)',
      J2: 'Aérea (2020-2022)',
      J3: 'Aérea (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Transporte público (ÖPNV)',
      X: outdoorMap,
      XK: 'Senderos KST',
      I: 'Fotos',
      A: 'Eventos',
      l1: 'Pistas forestales NLC (2017)',
      l2: 'Pistas forestales NLC',
      w: 'Wikipedia',
      n: 'Notas de OSM',
      R: 'Radar meteorológico',
      v: 'Cuenca visual',
      M: 'Fotos de Wikimedia Commons',
      '7': 'Sombreado detallado del terreno',
      VO: 'OpenStreetMap vectorial',
      VS: 'Streets vectorial',
      VD: 'Dataviz vectorial',
      VT: 'Outdoor vectorial',
      h: 'Sombreado paramétrico del terreno',
      c: 'Color sólido',
      WDZ: 'Composición de especies arbóreas',
      WLT: 'Tipos de bosque',
      WGE: 'Geológico',
      WKA: 'Catastro',
      wka: 'Catastro',
      WHC: 'Hidroquímico',
      xs: 'Dificultad de senderismo',
      xq: 'Estado del firme',
      xm: 'Dificultad MTB',
      xh: 'Senderos',
      xb: 'Rutas ciclistas',
      xl: 'Pistas de esquí',
      xr: 'Rutas ecuestres',
      xa: 'Mapa Outdoor sin fondo',
      xc: 'Curvas de nivel',
    },
    customBase: 'Mapa personalizado',
    terrainModels: 'modelos del terreno',
    type: {
      map: 'mapa',
      data: 'datos',
      photos: 'fotos',
      routing: 'rutas',
    },
    attr: {
      osmData: '©\xa0colaboradores de OpenStreetMap',
      fixTheMap: 'informar de un error en el mapa',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Teselas vectoriales de"
          hostedBy="alojadas por"
        />
      ),
      photosCc: 'diversas licencias Creative Commons',
    },
    mapManager: 'Gestor de mapas',
    installedMaps: 'Mapas instalados',
    availableMaps: 'Mapas disponibles',
    allMatchesInManager: 'Todos los resultados en el gestor de mapas',
    newCustomMap: 'Nuevo mapa personalizado',
    activate: 'Activar',
    layersPanel: 'Capas del mapa',
    base: 'Capas base',
    overlay: 'Capas superpuestas',
    technology: 'Tipo',
    technologies: {
      tile: 'Teselas de imagen (TMS, XYZ)',
      maplibre: 'Vectorial (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Sombreado paramétrico',
      color: 'Color',
    },
    url: 'URL',
    minZoom: 'Zoom mín.',
    maxNativeZoom: 'Zoom nativo máx.',
    extraScales: 'Resoluciones adicionales',
    scaleWithDpi: 'Escalar con los DPI',
    tiled: 'Cargar en teselas',
    tiledHelp:
      'De forma predeterminada, a un WMS se le pide una sola imagen de toda la vista: una petición en lugar de decenas, y etiquetas que no se cortan en los bordes de las teselas. Active las teselas para un servidor que limita el tamaño de la imagen o que guarda las teselas en caché, a costa de una ráfaga de peticiones por vista.',
    layer: {
      layer: 'Capa',
      base: 'Base',
      overlay: 'Superpuesta',
    },
    preferences: 'Preferencias del mapa',
    brightness: 'Brillo del mapa',
    showFeatures: 'Mostrar la capa de datos',
    maxZoom: 'Zoom máx.',
    zoomSnap: 'Paso del zoom',
    zoomSnapFree: 'Libre',
    terrain3dExaggeration: 'Exageración vertical',
    terrain3dModel: 'Modelo 3D',
    terrain3dModelNone: 'Ninguno',
    terrain3dModelNoneHint: 'Sin relieve: el mapa inclinado queda plano.',
    terrain3dModelTerrain: 'Terreno',
    terrain3dModelTerrainHint: 'El suelo desnudo, en todas partes.',
    terrain3dModelSurface: 'Superficie',
    terrain3dModelSurfaceHint:
      'La superficie con bosques y edificios en Eslovaquia; en otros lugares, el suelo desnudo.',
    globe: 'Globo',
    zoomSnapWhen:
      'Solo para mapas ráster; los mapas vectoriales y el 3D hacen zoom libremente.',
    prefSections: {
      controls: 'Controles',
      display: 'Visualización',
      labels: 'Etiquetas de los mapas vectoriales',
      location: 'Ubicación',
    },
    dragRotation: 'Giro con el botón derecho del ratón',
    dragRotationHints: {
      linear:
        'Arrastrar a la derecha gira la vista a la derecha, esté donde esté el puntero.',
      circular:
        'El mapa sigue al puntero alrededor del centro de la pantalla, así que por encima del centro gira al revés.',
      pointer:
        'Arrastrar a la derecha gira la vista a la derecha, y el lugar donde empezó el arrastre no se mueve.',
    },
    dragRotations: {
      linear: 'Uniforme',
      circular: 'Como una rueda',
      pointer: 'Alrededor del puntero',
    },
    zoomSnapHelp:
      'El cambio de zoom más pequeño en el que pueden detenerse la rueda del ratón y el zoom de recuadro: 1 mantiene niveles enteros; Libre se detiene en cualquier punto. El gesto de pellizcar en una pantalla táctil se detiene donde lo dejan los dedos. + y – siempre van al siguiente nivel entero.',
    pixelExact: 'Teselas exactas al píxel',
    pixelExactHelp:
      'Coloca cada píxel de tesela exactamente sobre un píxel de la pantalla, para que las teselas se vean nítidas en una pantalla con una relación de píxeles fraccionaria, como 1,25 o 1,75. El mapa se ve entonces un poco más grande o más pequeño. Es exacto en los niveles de zoom en los que se detiene el paso del zoom.',
    featureScale: 'Tamaño de los elementos',
    featureScaleHelp:
      'Agranda las etiquetas y las líneas representadas. Los mapas ráster pueden perder nitidez. No afecta a las capas de satélite, de sombreado ni WMS. Con las teselas exactas al píxel, los mapas ráster solo admiten algunos de los tamaños.',
    featureScaleVector: 'Mapas vectoriales:',
    featureScaleRaster: 'Mapas ráster:',
    background: 'Fondo del mapa',
    backgroundHelp:
      'Se muestra donde ninguna capa dibuja: sin mapa base, junto a un mapa base que solo cubre parte del mundo o es transparente, y donde las teselas aún se están cargando.',
    backgroundCheckerboard: 'Tablero de ajedrez',
    labels: {
      language: 'Idioma',
      languageHelp:
        'Los nombres se mostrarán en el idioma elegido si están definidos en ese idioma en OpenStreetMap.',
      app: 'Idioma de la aplicación',
      local: 'Nombres locales',
      latin: 'Alfabeto latino en lugar de otras escrituras',
      latinHelp: (
        <>
          Mostrar los nombres en alfabeto latino si están definidos en
          OpenStreetMap, falta el nombre en el idioma elegido y el nombre local
          está en una escritura que el idioma elegido no usa. Por ejemplo:{' '}
          <i>Agrinio</i> en lugar de <i>Αγρίνιο</i>
        </>
      ),
      both: 'También los nombres locales',
      bothHelp: (
        <>
          Mostrar también el nombre local si es distinto. Por ejemplo:{' '}
          <i>Viena, Wien</i>
        </>
      ),
    },
    lookupStyle: 'Estilo del resultado',
    resetApp: 'Restablecer la aplicación',
    resetAppConfirm:
      '¿Restablecer todos los ajustes de la aplicación a sus valores predeterminados y recargar la página? Se cerrará la sesión.',
    loadWmsLayers: 'Cargar capas',
    serverNotResponding: ({ name }) => (
      <>
        El servidor del mapa <b>{name}</b> no responde.
      </>
    ),
    noWebGl:
      'No se puede mostrar el mapa porque WebGL2 no está disponible en este navegador. Active la aceleración gráfica (por hardware) en los ajustes del navegador o actualícelo y, después, vuelva a cargar la página.',
    offlineMaps: 'Mapas sin conexión',
    browseCache: 'Caché durante la navegación',
    legacy: 'obsoleto',
    legacyMapWarning: ({ from, to }) => (
      <>
        El mapa mostrado <b>{messages.mapLayers.letters[from]}</b> está
        obsoleto. ¿Cambiar al moderno <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
  },

  elevationChart: {
    distance: 'Distancia [km]',
    ele: `Altitud [${masl}]`,
    fetchError: ({ err }) =>
      addError(
        messages,
        'Error al obtener los datos del perfil de altitud',
        err,
      ),
    settings: 'Preferencias de altitud',
    settingsHelp:
      'Los dos primeros ajustes corrigen un modelo del terreno, así que se aplican dondequiera que la altitud se lea de uno: rutas planificadas, líneas dibujadas y mediciones, y tracks importados cuya altitud se ha sustituido por la del servidor. La altitud grabada — seguimiento en directo o un track conservado tal como se grabó — no se modifica. Los archivos exportados conservan siempre su propia altitud.',
    windowOff: 'desactivado',
    windowWholeLine: 'línea entera',
    despike: 'Eliminar picos',
    despikeHelp:
      'Donde un camino está dibujado a unos metros de la carretera que describe, el modelo del terreno responde con el talud o la pared rocosa de al lado. Los picos más estrechos que la mitad de este valor se eliminan y el perfil se suaviza ligeramente; los más anchos se conservan, porque son terreno real. Cero lo desactiva.',
    ditchFill: 'Rellenar zanjas del modelo del terreno',
    ditchFillHelp:
      'Los modelos nacionales detallados del terreno, disponibles en algunos países, suelen estar ajustados para la hidrología: excavan una zanja a través de la carretera en cada alcantarilla. Las depresiones más estrechas que este valor se rellenan; las más anchas se conservan, porque son terreno real. Cero lo desactiva, y no cambia nada donde se usa el modelo global.',
    gradeWindow: 'Ventana de pendiente',
    gradeWindowHelp:
      'Al señalar el perfil de altitud, el punto se marca en el mapa junto con la pendiente que hay allí. La pendiente se promedia en un tramo de esta longitud alrededor de ese punto, para que un par de metros de ruido del GPS no parezcan un muro. Cero la mide solo en el segmento en el que está el punto; el extremo de la escala la mide en toda la línea a la vez e indica su desnivel a lo largo de toda su longitud — en una línea de medición recta, el ángulo con el que se ve un extremo desde el otro.',
  },

  errorCatcher: {
    html: getErrorMarkup,
    reload: 'Recargar la página',
    loadInitialPage: 'Cargar la página inicial',
    resetLocalData: 'Borrar los datos locales y cargar la página inicial',
  },

  mapCtxMenu: {
    centerMap: 'Centrar el mapa aquí',
    measurePosition: 'Obtener coordenadas y altitud',
    addPoint: 'Añadir un punto aquí',
    startLine: 'Empezar aquí una línea o una medición',
    startArea: 'Empezar aquí un polígono o a medir un área',
    queryFeatures: 'Consultar elementos cercanos',
    showPhotos: 'Mostrar fotos cercanas',
    weatherForecast: 'Previsión meteorológica',
    thisPlace: 'Este lugar',
    about: {
      drawnLine: 'Línea dibujada',
      drawnPolygon: 'Polígono dibujado',
      selectedLine: 'Línea seleccionada',
      line: 'Esta línea',
      polygon: 'Este polígono',
      hole: 'Este hueco',
      point: 'Este punto',
      route: 'Esta ruta',
      result: 'Este resultado',
      object: 'Este objeto',
      device: 'Este dispositivo',
    },
    removeFromMap: 'Quitar del mapa',
  },

  errorStatus: {},
};

export default messages;
