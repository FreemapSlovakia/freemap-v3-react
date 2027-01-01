import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './it-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0a.s.l.';

const getErrorMarkup = (ticketId?: string) => `
<h1>Errore dell’applicazione!</h1>
<p>
  ${
    ticketId
      ? `L'errore è stato automaticamente segnalato con il Ticket numero (ID) <b>${ticketId}</b>.`
      : ''
  }
  Può segnalare il problema a <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  oppure inviare una email con i dettagli a <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Grazie.
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Annulla la chiusura automatica',
    iso: 'it_IT',
    elevationProfile: 'Profilo altimetrico',
    save: 'Salva',
    cancel: 'Annulla',
    modify: 'Modifica',
    delete: 'Elimina',
    remove: 'Rimuovi',
    close: 'Chiudi',
    collapse: 'Comprimi',
    expand: 'Espandi',
    showMore: 'Mostra altro',
    apply: 'Applica',
    exitFullscreen: 'Esci dalla modalità a tutto schermo',
    fullscreen: 'Modalità a tutto schermo',
    yes: 'Sì',
    no: 'No',
    masl,
    viewpoint: 'Punto di osservazione',
    eyeHeight: 'Altezza dell’occhio',
    eyeHeightHint:
      'L’altezza dell’occhio rispetto al terreno — una torre o un drone, non la quota sul livello del mare.',
    maxVisibleDistance: 'Distanza max. visibile',
    info: 'Informazioni',
    terrain: {
      bareEarth:
        'Il modello del terreno è suolo nudo: boschi ed edifici non ci sono, quindi un terreno che un bosco coprirebbe è considerato libero. È di gran lunga la maggiore fonte di errore.',
      coverage:
        'Il dettaglio varia da paese a paese. Dove esiste un modello nazionale da scansione laser il primo piano è nitido; altrove risponde un modello globale da 30 m.',
    },
    copyCode: 'Copia codice',
    markdown: {
      write: 'Scrittura',
      preview: 'Anteprima',
      hint: () => (
        <>
          Il testo può essere formattato con{' '}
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
    loading: 'Caricamento…',
    placeAway: ({ name, distance }) => `${name}, a ${distance}`,
    ok: 'OK',
    preventShowingAgain: 'Non mostrare più',
    closeWithoutSaving: 'Chiudere la finestra senza salvare?',
    resetToDefaults: 'Ripristina predefiniti',
    back: 'Indietro',
    valueRange: ({ min, max }) => (
      <>
        Inserisca un valore compreso tra {min} e {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Inserisca un valore maggiore di {min}.</>,
    invalidUrl: 'Inserisca un URL che inizia con http:// o https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),

    processorError: ({ err }) =>
      addError(messages, "Errore dell'applicazione:", err),

    seconds: 'secondi',
    minutes: 'minuti',
    meters: 'metri',
    createdAt: 'Creato a',
    modifiedAt: 'Modificato a',
    actions: 'Azioni',
    add: 'Aggiungi nuovo',
    clear: 'Pulisci',
    convertToDrawing: 'Converti in disegno',
    toggleObjectType:
      'Clicchi per mostrare o nascondere gli oggetti di questo tipo',
    copyToDrawing: 'Copia nel disegno',
    copyTo: ({ tool }) => <>Copia in {tool}</>,
    convertAllToDrawing: 'Converti tutto in disegno',
    openIn: ({ what }) => <>Apri in {what}</>,

    panoramaFromHere: 'Panorama da qui',
    viewshedFromHere: 'Visibilità da qui',
    toposcopeFromHere: 'Tavola d’orientamento da qui',
    lookAtInPanorama: 'Guarda questo nel panorama',
    locationActions: 'Azioni per questo luogo',
    convert: {
      geometry: 'Geometria',
      pointOnly: 'Solo punto',
      fullGeometry: 'Geometria propria',
      label: 'Etichetta',
      labelHint: 'Scriva {p:name} per disegnare una proprietà chiamata name.',
      labelMode: 'Salva etichetta come',
      preview: 'Anteprima',
      labelTemplate: 'Modello',
      labelResolved: 'Testo semplice',
      properties: 'Proprietà da trasferire',
      noProperties: 'Niente da trasferire.',
      labelKeysKept:
        "Una proprietà usata dall'etichetta viene sempre trasferita.",
    },
    simplify: {
      title: 'Semplifica',
      deviation: 'Scostamento massimo',
      none: 'nessuna',
      vertices: ({ from, to }) => (
        <>
          Punti: {from} → {to}
        </>
      ),
    },

    copyUrl: 'Copia URL',
    copyPageUrl: 'Copia URL della pagina',
    savingError: ({ err }) => addError(messages, "Salva l'errore:", err),
    loadError: ({ err }) => addError(messages, "Caricamento dell'errore:", err),

    deleteError: ({ err }) =>
      addError(messages, "Eliminazione dell'errore:", err),

    operationError: ({ err }) =>
      addError(messages, "Errore dell'operazione:", err),
    deleted: 'Eliminato.',
    saved: 'Salvato.',
    visual: 'Visualizza',
    drawingTool: 'Strumento di disegno',
    copyOk: 'Copiato negli appunti.',
    inAppBrowser:
      'Questa pagina è aperta nel browser integrato di un’altra app, senza il Suo accesso e le Sue impostazioni di Freemap. La apra altrove, oppure copi il link e lo incolli nel campo di ricerca del Freemap installato.',
    openInApp: 'Apri nell’app',
    openInSafari: 'Apri in Safari',
    copyLink: 'Copia link',
    noCookies: () => (
      <>
        Questa funzionalità richiede{' '}
        <CookiesConsentText>l'accettazione dei cookies</CookiesConsentText>.
      </>
    ),
    name: 'Nome',
    icon: 'Icona',
    iconChoose: 'Scegli icona…',
    iconNone: 'Nessuna icona',
    iconSearch: 'Cerca icone',
    load: 'Carica',
    unknown: 'Sconosciuto',
    enablePopup: 'Per favore abiliti i popup nel suo browser per questo sito.',
    broadcastChannelUnsupported:
      'Questa azione non è supportata dal suo browser (BroadcastChannel non è disponibile, ad es. in modalità privata o in un browser integrato in un’app). Usi una finestra normale in un browser moderno.',
    componentLoadingError:
      'Errore di caricamento. Per favore verifichi la sua connessione internet.',
    offline: 'Nessuna connessione a internet.',
    offlineUnavailable: 'Non disponibile senza una connessione a internet.',
    offlineToolUnavailable:
      'Senza una connessione a internet questo strumento non può caricare nulla.',
    offlineNotice:
      'Nessuna connessione a internet, quindi qui non è possibile caricare né inviare nulla.',
    connectionError: 'Errore di collegamento al server.',
    experimentalFunction: 'Funzione sperimentale',
    attribution: () => (
      <Attribution unknown="Licenza della mappa non specificata." />
    ),
    export: 'Esporta',
    expiration: 'Scadenza',
    unauthenticatedError: 'Acceda per utilizzare questa funzione.',
    confirmation: 'Conferma',
    success: 'Fatto!',
    privacyPolicy: 'Informativa sulla privacy',
    termsOfService: 'Termini di servizio',
    refundPolicy: 'Politica di rimborso',
    infoAndLegal: 'Informazioni sulla mappa e note legali',
    newOptionText: 'Aggiungi %value%',
    noOptionsText: 'Nessun risultato per %value%',
    deleteButtonText: 'Rimuovi %value% dalla lista',
    accept: 'Accetta',
    externalService: 'Servizio di terzi, con limitazioni d’uso',
    noDrawingTool: 'Selezione',
  },

  generic: {
    color: 'Colore',
    size: 'Dimensione',
    weight: 'Spessore',
    width: 'Larghezza',
  },

  theme: {
    light: 'Modalità chiara',
    dark: 'Modalità scura',
    auto: 'Modalità automatica',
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
    unwatch: 'Notifiche email attive — disattiva',
    watch: 'Notifiche email disattivate — attiva',
    disabled:
      'Queste email sono disattivate nelle impostazioni del Suo account',
    noEmail: 'Il Suo account non ha un indirizzo email confermato',
    title: 'Notifiche email',
    stopped: ({ kind, title }) =>
      `Non riceverà più email ${{ event: 'sull’evento', picture: 'sulla foto' }[kind]}${title ? ` «${title}»` : ''}.`,
    resumed: ({ kind, title }) =>
      `Riceverà di nuovo email ${{ event: 'sull’evento', picture: 'sulla foto' }[kind]}${title ? ` «${title}»` : ''}.`,
    filterStopped: ({ title }) =>
      `Non riceverà più email sui nuovi eventi per il filtro salvato «${title}».`,
    filterResumed: ({ title }) =>
      `Riceverà di nuovo email sui nuovi eventi per il filtro salvato «${title}».`,
    filterGone:
      'Questo filtro salvato non esiste più, quindi non arriveranno altre email.',
    undo: 'Annulla',
    stop: 'Interrompi le email',
    openEvent: 'Apri l’evento',
    openPhoto: 'Apri la foto',
    settings: 'Impostazioni email',
    invalid: 'Questo link non è valido.',
    gone: (kind) =>
      `${{ event: 'Questo evento', picture: 'Questa foto' }[kind]} non esiste più, quindi non arriveranno altre email al riguardo.`,
  },

  comments: {
    none: 'Nessun commento',
    login: 'Acceda per partecipare alla discussione.',
    placeholder: 'Nuovo commento',
    add: 'Aggiungi',
    edited: 'modificato',
    deleted: 'Commento eliminato',
    removedByOwner: {
      event: 'Rimosso dall’organizzatore',
      picture: 'Rimosso dall’autore della foto',
    },
    removedByModerator: 'Rimosso da un moderatore',
    deleteTitle: 'Elimina commento',
    deleteMessage:
      'Eliminare questo commento? Il testo non potrà essere ripristinato.',
  },

  selections: {
    drawPoints: 'Punto',
    drawLines: 'Linea',
    drawPolygons: 'Poligono',
    drawPolygonHole: 'Buco nel poligono',
    tracking: 'Tracciamento',
    linePoint: 'Punto della linea',
    polygonPoint: 'Punto del poligono',
    objects: 'Oggetto (POI)',
    event: 'Evento',
  },

  tools: {
    none: 'Chiudi lo strumento',
    routePlanner: 'Cerca percorso',
    objects: 'Oggetti (POI)',
    photos: 'Foto',
    drawPoints: 'Disegno a punti',
    drawLines: 'Disegno a linee',
    drawPolygons: 'Disegno a poligoni',
    dataViewer: 'Tracce e dati',
    changesets: 'Modifiche mappa',
    mapDetails: 'Dettagli mappa',
    tracking: 'Tracciamento in tempo reale',
    myMaps: 'Le mie mappe',
    myMap: 'La mia mappa',
    gpsRecorder: 'Registratore GPS',
    toposcope: "Tavola d'orientamento",
    panorama: 'Panorama',
  },

  mainMenu: {
    title: 'Menu principale',
    logOut: 'Esci',
    logIn: 'Accedi',
    account: 'Account',
    mapFeaturesExport: 'Esportazione dei dati della mappa',
    gpsDevicesMapExports: 'Mappe per dispositivi GPS',
    embedMap: 'Incorpora la mappa',
    offlineMapExport: 'Esportazione delle mappe offline',
    supportUs: 'Supporta Freemap',
    help: 'Info e aiuto',
    back: 'Indietro',
    mapLegend: 'Legenda',
    contacts: 'Contatti',
    feedback: 'Segnalazioni e suggerimenti',
    translationFeedback: 'Segnalazioni sulla traduzione',
    facebook: 'Freemap su Facebook',
    twitter: 'Freemap su Twitter',
    youtube: 'Freemap su YouTube',
    github: 'Freemap su GitHub',
    mastodon: 'Freemap su Mastodon',
    googlePlay: 'Freemap su Google Play',
    appStore: 'Freemap su App Store',
    automaticLanguage: 'Automatico',
    mapToDocumentExport: 'Esportazione della mappa in immagine/documento',
    terrainModel: 'Modello 3D del terreno',
    osmWiki: 'Documentazione su OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Main_Page',
    status: 'Stato dei servizi',
    language: 'Lingua',
    manual: 'Manuale',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Pulisci la mappa',
    close: 'Chiudi',
    closeTool: 'Chiudi lo strumento',
    locateMe: 'Localizzami',
    pickPlacePrompt: 'Clicchi sulla mappa il punto in cui si trova il luogo',
    placeName: 'Nome del luogo',
    addPlace: 'Aggiungi luogo',
    locationError: 'Errore nel determinare la locazione.',
    locationNoSignal: 'Ancora nessun segnale GPS.',
    headingSource: 'Indicatore di direzione',
    headingSources: {
      none: 'Nascosto',
      gps: 'Direzione di marcia',
      compass: 'Bussola del dispositivo',
    },
    headingSourceHelp:
      'La direzione di marcia proviene dal GPS e appare solo durante il movimento. La bussola del dispositivo funziona anche da fermo, ma richiede un permesso e può essere imprecisa.',
    bearingLine: 'Distanza e rilevamento',
    bearingLineHelp:
      'Durante la localizzazione traccia una linea tra la sua posizione e un mirino al centro della mappa, con l’indicazione della distanza e del rilevamento dalla sua posizione al mirino. Appare quando sposta la mappa lontano dalla sua posizione.',
    compassPermissionDenied: 'Accesso alla bussola negato.',
    compassUnavailable:
      'Nessun dato dalla bussola. Il dispositivo potrebbe non averla, oppure l’accesso è bloccato.',
    resetNorth: 'Orienta a nord',
    layFlat: 'Annulla inclinazione',
    tilt: 'Inclina la mappa',
    compassDrag: 'Trascini per ruotare e inclinare la mappa',
    zoomIn: 'Zoom avanti',
    zoomOut: 'Zoom indietro',
    devInfo: () => (
      <div>
        Questa è una versione di test di Freemap Slovakia. Per la versione
        effettiva vada a <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Copyright',
    cookieConsent: () => (
      <CookieConsent
        prompt="Alcune funzionalità richiedono i cookies."
        local="Cookies su impostazioni locali e accesso tramite social networks"
        analytics="Cookies analitici"
      />
    ),
    infoBars: {},
  },

  search: {
    showMore: 'Mostra altro',
    recent: 'Ricerche recenti',
    places: 'I miei luoghi',
    offlineHint:
      'Senza una connessione a internet è possibile trovare solo coordinate, un riquadro di delimitazione, numeri di tassello (z/x/y) o GeoJSON incollato.',
    inProgress: 'Ricerca in corso…',
    noResults: 'Nessun risultato trovato',
    prompt: 'Inserisca il luogo',
    routeFrom: 'Percorso da qui',
    routeTo: 'Percorso fino a qui',
    fetchingError: ({ err }) => addError(messages, 'Searching error:', err),
    buttonTitle: 'Cerca',
    placeholder: 'Cerca luoghi e funzioni',
    findPlace: 'Cerca un luogo o un indirizzo',
    result: 'Risultato',
    keepOnMap: 'Mantieni sulla mappa',
    sources: {
      'nominatim-reverse': 'Geocodifica inversa',
      'overpass-nearby': 'Oggetti vicini',
      'overpass-surrounding': 'Oggetti contenenti',
      bbox: 'Riquadro di delimitazione',
      geojson: 'GeoJSON',
      tile: 'Tile',
      coords: 'Coordinate',
      place: 'Il mio luogo',
      'nominatim-forward': 'Geocodifica',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Nodo',
      way: 'Percorso',
      relation: 'Relazione',
    },
    commands: {
      caption: 'Funzioni',
      keywords: {
        'tool-route-planner':
          'navigazione, itinerario, pianificatore di percorso, gita, bici',
        'tool-draw-points': 'disegno, segnaposto, spillo, nota',
        'tool-draw-lines': 'disegno, misura distanza, lunghezza, righello',
        'tool-draw-polygons': 'disegno, misura area, regione',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, importa, carica, apri file',
        'tool-map-details': "identifica, cosa c'è qui, wms",
        'tool-changesets': 'modifiche osm, changeset, mappatori, contributi',
        'tool-tracking':
          'condividi posizione, segui dispositivo, tempo reale, tracking',
        'tool-toposcope': 'cime, vette, monti, orizzonte, toposcopio',
        'tool-panorama': '360, vista, cime, orizzonte, terreno',
        'tool-gps-recorder': 'registra traccia, logger, registrazione',
        'modal-account': 'profilo, il mio account, impostazioni, esci',
        'modal-login': 'accedi, account',
        'modal-my-maps': 'mappe salvate, salva mappa, condividi mappa',
        'modal-map-features-export': 'esporta, gpx, geojson, scarica dati',
        'modal-map-to-document-export':
          'esporta, stampa, pdf, png, jpeg, webp, svg, immagine, poster',
        'modal-terrain-model':
          'stampa 3d, stl, stampante, rilievo, plastico, quota, montagne',
        'modal-offline-map-export':
          'esporta, offline, scarica tasselli, mbtiles, scheda sd',
        'modal-embed': 'iframe, incorpora, sito web, codice html',
        'modal-support-us': 'dona, sostieni, contribuisci, denaro',
        'modal-legend': 'simboli, legenda della mappa',
        'modal-manual': 'aiuto, guida, istruzioni, documentazione, help',
        'modal-about': 'contatti, e-mail, app mobile',
        'modal-feedback':
          'segnalare, errore, problema, bug, feedback, schermata, screenshot, errore nella mappa, manca, idea, proposta, miglioramento, desiderio, traduzione',
        'modal-map-manager':
          'mappe installate, mappe disponibili, libreria di mappe, catalogo, installa, disinstalla, aggiungi mappe, altre mappe, configurazione dei livelli, livelli, gestisci mappe, barra degli strumenti, menu, opacità, scorciatoia, mappe personalizzate, mappa personalizzata, wms, tms, aggiungi sorgente',
        'modal-offline-maps': 'mappe scaricate, archiviazione',
        'modal-browse-cache': 'cache, tasselli in cache, archiviazione',
        'modal-map-preferences':
          'impostazioni, opzioni, opacità delle sovrapposizioni, lingua dei nomi, toponimi, traslitterazione',
        'modal-elevation-settings': 'profilo altimetrico, quota, grafico',
        'clear-map-features': 'rimuovi tutto, cancella, azzera mappa',
        'weather-forecast':
          'tempo, previsione, temperatura, pioggia, neve, vento, temporale, forecast',
        'layer-X': 'escursionismo, ciclismo, sci, cavallo, freemap',
        'layer-XK': 'sentieri segnalati, segnavia, kst',
        'layer-O': 'osm, mapnik, standard',
        'layer-S': 'satellite, ortofoto, immagini aeree',
        'layer-J1': 'satellite, ortofoto, immagini aeree',
        'layer-J2': 'satellite, ortofoto, immagini aeree',
        'layer-J3': 'satellite, ortofoto, immagini aeree',
        'layer-d': 'trasporto pubblico, autobus, treni, orari',
        'layer-I': 'immagini, galleria, foto',
        'layer-A':
          'eventi, uscite, gita, escursione, ritrovo, calendario, events',
        'layer-w': 'wiki, articoli',
        'layer-n':
          'openstreetmap, notes, errori, segnalazioni, mappatura, nota',
        'layer-R': 'meteo, pioggia, precipitazioni, temporale, previsioni',
        'layer-v':
          'analisi di visibilità, bacino visivo, linea di vista, terreno',
        'layer-7': 'ombreggiatura, rilievo, terreno, quota, lidar',
        'layer-h':
          'ombreggiatura, rilievo, terreno, quota, pendenza, esposizione, inversione',
        'layer-c': 'colore, vuota, sfondo, tinta unita, riempimento',
        'layer-l1': 'strade forestali, nlc',
        'layer-l2': 'strade forestali, nlc',
        'layer-FL': 'vettoriale, openmaptiles, strade',
        'layer-FP': 'vettoriale, openmaptiles, chiara, grigia, mappa di base',
        'layer-FD': 'vettoriale, openmaptiles, scura, notte, nera',
        'layer-UC': 'vettoriale, shortbread, strade',
        'layer-UG': 'vettoriale, shortbread, grigia, chiara, mappa di base',
        'layer-UD': 'vettoriale, shortbread, scura, notte',
        'layer-VO': 'vettoriale',
        'layer-VS': 'vettoriale',
        'layer-VD': 'vettoriale',
        'layer-VT': 'vettoriale',
        'layer-WDZ': 'alberi, bosco, specie',
        'layer-WLT': 'bosco, tipi di bosco',
        'layer-WGE': 'geologia, rocce',
        'layer-WKA': 'particelle, catasto',
        'layer-wka': 'particelle, catasto',
        'layer-xs': 'sac, scala cai, alpinismo, sovrapposizione',
        'layer-xq': 'smoothness, fondo, buche, sconnessa, sovrapposizione',
        'layer-xm':
          'mountain bike, singletrack, enduro, discesa, sovrapposizione',
        'layer-xh': 'escursionismo, segnavia, cartelli, sovrapposizione',
        'layer-xb': 'bici, ciclismo, mtb, sovrapposizione',
        'layer-xl': 'sci, sci di fondo, sovrapposizione',
        'layer-xr': 'equitazione, cavallo, ippovia, sovrapposizione',
        'layer-xa':
          'ibrida, aerea, satellite, ortofoto, etichette, sovrapposizione',
        'layer-xc':
          'isoipse, curva di livello, altitudine, quota, rilievo, contours, sovrapposizione',
        'layer-WHC': 'chimica delle acque, idrologia',
        'manual-getting-started': 'basi, introduzione, primi passi, aiuto',
        'manual-shortcuts': 'tastiera, tasti, scorciatoie, combinazioni',
        'manual-search':
          'aiuto, guida, cerca, trova, geocodifica, coordinate, indirizzo, luogo, tieni sulla mappa',
        'manual-osm-notes':
          'aiuto, guida, nota, segnalazione, errore, openstreetmap, josm, id',
        'manual-route-planner':
          'aiuto, guida, navigazione, itinerario, tappe, pianifica percorso',
        'manual-maps':
          'aiuto, guida, livelli, mappa di base, sovrapposizione, gestione mappe, libreria, installa, preimpostazione, legenda, opacità',
        'manual-custom-maps':
          'aiuto, guida, mappa personalizzata, wms, tms, url dei tasselli, aggiungi sorgente',
        'manual-shading':
          'aiuto, guida, ombreggiatura, rilievo, terreno, sky view, apertura, lidar, dem, dtm',
        'manual-weather-radar':
          'aiuto, guida, pioggia, precipitazioni, meteo, previsioni, temporale, animazione',
        'manual-panorama':
          'aiuto, guida, 360, vista, cime, vette, orizzonte, terreno',
        'manual-viewshed':
          'aiuto, guida, visibilità, linea di vista, cosa si vede, vista da',
        'manual-toposcope':
          'aiuto, guida, rosa dei venti, cime, vette, tavola di orientamento, toposcopio, stampa',
        'manual-map-export':
          'aiuto, guida, stampa, pdf, png, svg, jpeg, webp, immagine, poster, esporta mappa',
        'manual-objects':
          'aiuto, guida, poi, punti di interesse, luoghi, categorie, servizi, osm',
        'manual-map-details':
          "aiuto, guida, identifica, cosa c'è qui, dettagli, elementi, elemento osm, cronologia, wms",
        'manual-changesets':
          'aiuto, guida, modifiche osm, changeset, mappatori, contributi, modifiche recenti',
        'manual-my-maps':
          'aiuto, guida, mappe salvate, salva mappa, condividi mappa, account, non salvate',
        'manual-account':
          'aiuto, guida, accesso, accedi, esci, disconnetti, profilo, token, chiave api, elimina account',
        'manual-gps-recorder':
          'aiuto, guida, registra traccia, registrazione, logger, android, in background',
        'manual-ai':
          'aiuto, guida, ai, ia, intelligenza artificiale, llm, chatgpt, claude, gemini, assistente, agente, webmcp, llms.txt',
        'manual-drawing':
          'aiuto, guida, misura, distanza, area, superficie, linea, poligono, punto',
        'manual-tracks':
          'aiuto, guida, gpx, kml, traccia, importa, profilo altimetrico, colora, esporta',
        'manual-photos': 'aiuto, guida, foto, galleria, carica, immagini',
        'manual-tracking':
          'aiuto, guida, tracciamento, tracking, condividi posizione, configurazione dispositivo, locus, osmand',
        'manual-offline':
          'aiuto, guida, scarica mappe, senza connessione, cache, offline',
        'manual-devices':
          'aiuto, guida, garmin, locus, oruxmaps, geocaching, incorpora, apri nell’app',
        'manual-premium':
          'aiuto, abbonamento, prezzo, pagamento, crediti, acquista, pubblicità, annulla, rimborso, premium',
        'manual-about':
          'openstreetmap, osm, associazione, comunità, contribuisci, mappatura, licenza, attribuzione, copyright, uso commerciale',
        'manual-events':
          'aiuto, evento, gita, escursione, uscita, club, calendario, interessato, partecipo, organizzatore',
        'manual-terrain-model':
          'aiuto, stampa 3d, stampa, stampante, stl, 3mf, rilievo, plastico, bambu',
        'manual-weather-forecast':
          'aiuto, meteo, temperatura, neve, vento, raffiche, nuvolosità, temporale, orario',
        'view-north':
          'bussola, ruotare, rotazione, orientamento, azimut, annulla rotazione, rotate',
        'view-flat': 'inclinare, 2d, dall’alto, raddrizzare, tilt',
        'view-tilt':
          'inclinazione, prospettiva, rilievo, terreno, montagne, altitudine, quota, esagerazione, modello 3d, tilt',
        'view-globe': 'terra, sfera, mondo, proiezione, mappa piatta, globe',
      },
    },
  },

  mapLayers: {
    lookupStyle: 'Stile del risultato',
    resetApp: 'Reimposta applicazione',
    resetAppConfirm:
      'Ripristinare tutte le impostazioni dell’applicazione ai valori predefiniti e ricaricare la pagina? Verrà effettuata la disconnessione.',
    showAll: 'Mostra tutti i livelli',
    filterMaps: 'Filtra mappe',
    noMapsFound: 'Nessuna mappa trovata',
    settings: 'Gestisci mappe',
    layers: 'Livelli mappa',
    switch: 'Livelli mappa',
    photoFilterWarning: 'Il filtro foto è attivo',
    eventFilterWarning: 'Il filtro eventi è attivo',
    interactiveLayerWarning: 'Il livello dati è nascosto',
    hiddenLayersWarning: 'Alcuni livelli sono nascosti',
    minZoomWarning: (minZoom) => `Accessible from zoom ${minZoom}`,
    outsideViewWarning: 'La vista corrente è al di fuori di questa mappa',
    offlineWarning: 'Questa mappa non è salvata per l’uso offline',
    letters: {
      S: 'Aereo',
      J1: 'Aereo (2017-2019)',
      J2: 'Aereo (2020-2022)',
      J3: 'Aereo (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Trasporti pubblici (ÖPNV)',
      X: outdoorMap,
      XK: 'Sentieri escursionistici KST',
      I: 'Foto',
      l1: 'Tracce forestali NLC (2017)',
      l2: 'Tracce forestali NLC',
      w: 'Wikipedia',
      n: 'Note OSM',
      R: 'Radar meteo',
      v: 'Visibilità',
      '7': 'Ombreggiatura dettagliata della terreno',

      VO: 'OpenStreetMap Vettoriale',
      VS: 'Strade Vettoriale',
      VD: 'Dataviz Vettoriale',
      VT: 'Outdoor Vettoriale',

      h: 'Ombreggiatura parametrica del terreno',
      c: 'Colore pieno',
      M: 'Foto di Wikimedia Commons',
      WDZ: 'Composizione arborea',
      WLT: 'Tipi di foresta',
      WGE: 'Geologica',
      WKA: 'Catasto',
      wka: 'Catasto',
      xs: 'Difficoltà dei sentieri',
      xq: 'Stato delle strade',
      xm: 'Difficoltà MTB',
      xh: 'Sentieri escursionistici',
      xb: 'Percorsi ciclabili',
      xl: 'Percorsi sciistici',
      xr: 'Percorsi a cavallo',
      xa: 'Mappa Outdoor senza sfondo',
      xc: 'Curve di livello',
      WHC: 'Idrochimica',
      A: 'Eventi',
    },
    customBase: 'Mappa personalizzata',
    terrainModels: 'modelli del terreno',
    type: {
      map: 'mappa',
      data: 'data',
      photos: 'foto',
      routing: 'ricerca percorsi',
    },
    attr: {
      osmData: '© contributori di OpenStreetMap',
      fixTheMap: 'segnala un errore sulla mappa',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Tasselli vettoriali da"
          hostedBy="ospitato da"
        />
      ),
      photosCc: 'varie licenze Creative Commons',
    },
    newCustomMap: 'Nuova mappa personalizzata',
    activate: 'Attiva',
    base: 'Livelli di base',
    overlay: 'Livelli sovrapposti',
    url: 'Modello URL',
    minZoom: 'Zoom minimo',
    maxNativeZoom: 'Zoom nativo massimo',
    extraScales: 'Risoluzioni extra',
    scaleWithDpi: 'Scala con DPI',
    tiled: 'Carica a riquadri',
    tiledHelp:
      'Per impostazione predefinita un WMS viene richiesto come un’unica immagine dell’intera vista: una sola richiesta invece di decine, ed etichette non tagliate ai bordi dei riquadri. Attivi i riquadri per un server che limita la dimensione dell’immagine o che li memorizza nella cache, al prezzo di una raffica di richieste per ogni vista.',
    preferences: 'Preferenze della mappa',
    brightness: 'Luminosità della mappa',
    showFeatures: 'Mostra il livello dati',
    maxZoom: 'Zoom massimo',
    zoomSnap: 'Passo dello zoom',
    zoomSnapFree: 'Libero',
    terrain3dExaggeration: 'Esagerazione',
    terrain3dModel: 'Modello 3D',
    terrain3dModelNone: 'Nessuno',
    terrain3dModelNoneHint: 'Nessun rilievo: la mappa inclinata resta piatta.',
    terrain3dModelTerrain: 'Terreno',
    terrain3dModelTerrainHint: 'Il terreno nudo, ovunque.',
    terrain3dModelSurface: 'Superficie',
    terrain3dModelSurfaceHint:
      'La superficie con boschi ed edifici in Slovacchia, altrove il terreno nudo.',
    globe: 'Globo',
    zoomSnapWhen:
      'Solo per le mappe raster; le mappe vettoriali e il 3D si ingrandiscono liberamente.',
    prefSections: {
      controls: 'Controlli',
      display: 'Visualizzazione',
      labels: 'Etichette delle mappe vettoriali',
      location: 'Posizione',
    },
    dragRotation: 'Rotazione con il tasto destro del mouse',
    dragRotationHints: {
      linear:
        'Trascinando a destra la vista gira a destra, ovunque sia il puntatore.',
      circular:
        'La mappa segue il puntatore attorno al centro dello schermo, quindi sopra il centro gira al contrario.',
      pointer:
        'Trascinando a destra la vista gira a destra e il punto in cui è iniziato il trascinamento resta fermo.',
    },
    dragRotations: {
      linear: 'Uniforme',
      circular: 'Come una ruota',
      pointer: 'Attorno al puntatore',
    },
    zoomSnapHelp:
      'La variazione di zoom più piccola su cui possono fermarsi lo zoom con rotellina e rettangolo: 1 tiene i livelli interi, Libero si ferma in qualsiasi punto. Un pizzico sullo schermo tattile si ferma dove lo lasciano le dita. + e – vanno sempre al livello intero successivo.',
    pixelExact: 'Tile al pixel esatto',
    pixelExactHelp:
      'Fa corrispondere ogni pixel della tile a esattamente un pixel dello schermo, così le tile restano nitide anche su un display con un rapporto di pixel frazionario come 1,25 o 1,75. La mappa appare allora leggermente più grande o più piccola. È esatto sui livelli di zoom su cui si ferma il passo dello zoom.',
    featureScale: 'Dimensione degli elementi',
    featureScaleHelp:
      'Ingrandisce etichette e linee renderizzate. Le mappe raster possono risultare meno nitide. Non ha effetto sui livelli satellitari, di ombreggiatura o WMS. Con i tile al pixel esatto, le mappe raster ammettono solo alcune delle dimensioni.',
    featureScaleVector: 'Mappe vettoriali:',
    featureScaleRaster: 'Mappe raster:',
    background: 'Sfondo della mappa',
    backgroundHelp:
      'Si vede ovunque nessun livello disegni: senza mappa di base, accanto a una mappa di base che copre solo parte del mondo o è trasparente, e dove le tessere stanno ancora caricando.',
    backgroundCheckerboard: 'Scacchiera',
    labels: {
      language: 'Lingua',
      languageHelp:
        'I nomi saranno mostrati nella lingua scelta se sono definiti in questa lingua in OpenStreetMap.',
      app: 'Lingua dell’applicazione',
      local: 'Nomi locali',
      latin: 'Alfabeto latino al posto di altre scritture',
      latinHelp: (
        <>
          Mostrare i nomi in alfabeto latino se sono definiti in OpenStreetMap,
          manca il nome nella lingua scelta e il nome locale è in una scrittura
          che la lingua scelta non usa. Per esempio: <i>Agrinio</i> al posto di{' '}
          <i>Αγρίνιο</i>
        </>
      ),
      both: 'Anche i nomi locali',
      bothHelp: (
        <>
          Mostrare anche il nome locale se è diverso. Per esempio:{' '}
          <i>Vienna, Wien</i>
        </>
      ),
    },
    layer: {
      layer: 'Livello',
      base: 'Base',
      overlay: 'Sovrapposto',
    },
    showMore: 'Mostra più mappe',
    mapManager: 'Gestione mappe',
    installedMaps: 'Mappe installate',
    availableMaps: 'Mappe disponibili',
    allMatchesInManager: 'Tutti i risultati in Gestione mappe',
    technologies: {
      tile: 'Riquadri immagine (TMS, XYZ)',
      maplibre: 'Vettore (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Ombreggiatura parametrica',
      color: 'Colore',
    },
    technology: 'Tipo',
    loadWmsLayers: 'Carica livelli',
    serverNotResponding: ({ name }) => (
      <>
        Il server della mappa <b>{name}</b> non risponde.
      </>
    ),
    noWebGl:
      'Impossibile visualizzare la mappa perché WebGL2 non è disponibile in questo browser. Attivi l’accelerazione grafica (hardware) nelle impostazioni del browser oppure aggiorni il browser, quindi ricarichi la pagina.',
    offlineMaps: 'Mappe offline',
    browseCache: 'Memorizzazione durante la navigazione',
    legacy: 'legacy',
    legacyMapWarning: ({ from, to }) => (
      <>
        La mappa visualizzata <b>{messages.mapLayers.letters[from]}</b> è
        legacy. Passare alla moderna <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
    layersPanel: 'Livelli della mappa',
  },

  elevationChart: {
    distance: 'Distanza [km]',
    ele: `Altitudine [${masl}]`,
    fetchError: ({ err }) =>
      addError(
        messages,
        'Errore durante il recupero dei dati del profilo altimetrico',
        err,
      ),
    settings: 'Preferenze dell’altitudine',
    settingsHelp:
      'Le prime due impostazioni correggono un modello del terreno, quindi valgono ovunque l’altitudine venga letta da esso: percorsi pianificati, linee disegnate e misurazioni, e tracce importate la cui altitudine è stata sostituita dal server. L’altitudine registrata — tracciamento in tempo reale o una traccia mantenuta così com’è stata registrata — resta intatta. I file esportati conservano sempre la propria altitudine.',
    windowOff: 'disattivato',
    windowWholeLine: 'intera linea',
    despike: 'Rimuovi i picchi',
    despikeHelp:
      'Quando un percorso è disegnato a qualche metro dalla strada che descrive, il modello del terreno restituisce la scarpata o la parete rocciosa accanto. I picchi più stretti della metà di questo valore vengono eliminati e il profilo viene leggermente arrotondato; quelli più larghi si mantengono, perché sono terreno reale. Zero disattiva la funzione.',
    ditchFill: 'Riempi i fossi del modello del terreno',
    ditchFillHelp:
      'I modelli del terreno nazionali di dettaglio, disponibili in alcuni paesi, sono di solito adattati all’idrologia: a ogni tombino scavano un fosso attraverso la strada. Gli avvallamenti più stretti di questo valore vengono riempiti; quelli più larghi si mantengono, perché sono terreno reale. Zero disattiva la funzione e non cambia nulla dove si usa il modello globale.',
    gradeWindow: 'Finestra della pendenza',
    gradeWindowHelp:
      'Puntando il profilo altimetrico, il punto viene segnato sulla mappa insieme alla pendenza che vi si trova. La pendenza è mediata su un tratto di questa lunghezza attorno al punto, così che qualche metro di rumore GPS non sembri un muro. Zero la misura tra punti vicini del profilo.',
  },

  errorCatcher: {
    html: getErrorMarkup,
    reload: 'Ricarica la pagina',
    loadInitialPage: 'Carica la pagina iniziale',
    resetLocalData: 'Cancella i dati locali e carica la pagina iniziale',
  },

  mapCtxMenu: {
    centerMap: 'Centra la mappa qui',
    measurePosition: 'Trova coordinate e altitudine',
    addPoint: 'Aggiungi un punto qui',
    startLine: 'Inizia qui a disegnare una linea o misurazione',
    startArea: 'Inizia qui a disegnare un poligono o a misurare un’area',
    queryFeatures: 'Interroga le caratteristiche nelle vicinanze',
    showPhotos: 'Mostra le foto vicine',
    weatherForecast: 'Previsioni meteo',
    thisPlace: 'Questo luogo',
    about: {
      drawnLine: 'Linea disegnata',
      drawnPolygon: 'Poligono disegnato',
      selectedLine: 'Linea selezionata',
      line: 'Questa linea',
      polygon: 'Questo poligono',
      hole: 'Questo buco',
      point: 'Questo punto',
      route: 'Questo percorso',
      result: 'Questo risultato',
      object: 'Questo oggetto',
      device: 'Questo dispositivo',
    },
    removeFromMap: 'Rimuovi dalla mappa',
  },

  errorStatus: {
    100: 'Continua',
    101: 'Cambio Protocollo',
    102: 'Elaborazione',
    103: 'Anteprima informazioni',
    200: 'OK',
    201: 'Creato',
    202: 'Accettato',
    203: 'Informazioni non autorevoli',
    204: 'Nessun contenuto',
    205: 'Reset contenuto',
    206: 'Contenuto parziale',
    207: 'Stato multiplo',
    208: 'Già segnalato',
    226: 'IM usato',
    300: 'Multiple scelte',
    301: 'Spostato permanentemente',
    302: 'Trovato',
    303: 'Vedi altro',
    304: 'Non modificato',
    305: 'Usa proxy',
    306: 'Cambia proxy',
    307: 'Reindirizzamento temporaneo',
    308: 'Reindirizzamento permanente',
    400: 'Richiesta errata',
    401: 'Non autorizzato',
    402: 'Pagamento richiesto',
    403: 'Vietato',
    404: 'Non trovato',
    405: 'Metodo non consentito',
    406: 'Non accettabile',
    407: 'Autenticazione proxy richiesta',
    408: 'Timeout della richiesta',
    409: 'Conflitto',
    410: 'Gone',
    411: 'Lunghezza richiesta',
    412: 'Precondizione fallita',
    413: 'Payload troppo grande',
    414: 'URI troppo lungo',
    415: 'Tipo di media non supportato',
    416: 'Intervallo non soddisfacente',
    417: 'Aspettativa fallita',
    418: 'Sono una teiera',
    421: 'Richiesta mal indirizzata',
    422: 'Entità non elaborabile',
    423: 'Bloccato',
    424: 'Fallimento della dipendenza',
    425: 'Troppo presto',
    426: "È necessario l'aggiornamento",
    428: 'Precondizione richiesta',
    429: 'Troppe richieste',
    431: 'Intestazioni di richiesta troppo grandi',
    451: 'Non disponibile per motivi legali',
    500: 'Errore interno del server',
    501: 'Non implementato',
    502: 'Bad Gateway',
    503: 'Servizio non disponibile',
    504: 'Gateway Timeout',
    505: 'Versione HTTP non supportata',
    506: 'Negoziazione Variante',
    507: 'Archiviazione insufficiente',
    508: 'Rilevato loop',
    510: 'Non esteso',
    511: 'Autenticazione di rete necessaria',
  },
};

export default messages;
