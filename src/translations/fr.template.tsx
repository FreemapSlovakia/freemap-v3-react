import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './fr-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm';

const getErrorMarkup = (ticketId?: string) => `
<h1>Erreur de l’application !</h1>
<p>
  ${
    ticketId
      ? `L’erreur a été automatiquement signalée sous l’ID de ticket <b>${ticketId}</b>.`
      : ''
  }
  Vous pouvez signaler le problème sur <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  ou éventuellement nous envoyer les détails par courriel à <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Merci.
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Annuler la fermeture automatique',
    masl: masl,
    viewpoint: "Point d'observation",
    eyeHeight: 'Hauteur des yeux',
    eyeHeightHint:
      'À quelle hauteur au-dessus du sol vous vous tenez — une tour ou un drone, pas l’altitude.',
    maxVisibleDistance: 'Distance visible max.',
    info: 'Informations',
    terrain: {
      bareEarth:
        'Le modèle de terrain est le sol nu : les forêts et les bâtiments n’y figurent pas, si bien qu’un terrain qu’une forêt masquerait est tenu pour dégagé. C’est de loin la principale source d’erreur.',
      coverage:
        'Le détail varie selon les pays. Là où existe un modèle national issu d’un relevé laser, le premier plan est net ; ailleurs, c’est un modèle mondial à 30 m qui répond.',
    },
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) =>
      addError(messages, 'Erreur de l’application', err),
    savingError: ({ err }) =>
      addError(messages, 'Erreur d’enregistrement', err),
    loadError: ({ err }) => addError(messages, 'Erreur de chargement', err),
    deleteError: ({ err }) => addError(messages, 'Erreur de suppression', err),
    operationError: ({ err }) => addError(messages, 'Erreur d’opération', err),
    noCookies: () => (
      <>
        Cette fonctionnalité nécessite d’accepter le{' '}
        <CookiesConsentText>consentement aux cookies</CookiesConsentText>.
      </>
    ),
    attribution: () => (
      <Attribution unknown="La licence de la carte n’est pas spécifiée" />
    ),
    iso: 'fr_FR',
    elevationProfile: 'Profil altimétrique',
    save: 'Enregistrer',
    cancel: 'Annuler',
    modify: 'Modifier',
    delete: 'Supprimer',
    remove: 'Retirer',
    close: 'Fermer',
    collapse: 'Réduire',
    expand: 'Développer',
    showMore: 'Afficher plus',
    apply: 'Appliquer',
    exitFullscreen: 'Quitter le mode plein écran',
    fullscreen: 'Plein écran',
    yes: 'Oui',
    no: 'Non',
    copyCode: 'Copier le code',
    markdown: {
      write: 'Écrire',
      preview: 'Aperçu',
      hint: () => (
        <>
          Le texte peut être mis en forme avec{' '}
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
    loading: 'Chargement…',
    placeAway: ({ name, distance }) => `${name}, à ${distance}`,
    ok: 'OK',
    preventShowingAgain: 'Ne plus afficher',
    closeWithoutSaving:
      'Fermer la fenêtre sans enregistrer les modifications ?',
    resetToDefaults: 'Réinitialiser par défaut',
    back: 'Retour',
    valueRange: ({ min, max }) => (
      <>
        Saisissez une valeur comprise entre {min} et {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Saisissez une valeur supérieure à {min}.</>,
    invalidUrl: 'Saisissez une URL commençant par http:// ou https://.',
    seconds: 'secondes',
    minutes: 'minutes',
    meters: 'mètres',
    createdAt: 'Créé le',
    modifiedAt: 'Modifié le',
    actions: 'Actions',
    add: 'Ajouter',
    clear: 'Effacer',
    convertToDrawing: 'Convertir en dessin',
    toggleObjectType: 'Cliquez pour afficher ou masquer les objets de ce type',
    copyToDrawing: 'Copier vers le dessin',
    copyTo: ({ tool }) => <>Copier vers {tool}</>,
    convertAllToDrawing: 'Tout convertir en dessin',
    openIn: ({ what }) => <>Ouvrir dans {what}</>,
    panoramaFromHere: 'Panorama d’ici',
    viewshedFromHere: 'Visibilité d’ici',
    toposcopeFromHere: 'Table d’orientation d’ici',
    lookAtInPanorama: 'Regarder cela dans le panorama',
    locationActions: 'Actions pour ce lieu',
    convert: {
      geometry: 'Géométrie',
      pointOnly: 'Point seul',
      fullGeometry: 'Géométrie propre',
      label: 'Étiquette',
      labelHint: 'Écrivez {p:name} pour afficher une propriété nommée name.',
      labelMode: "Enregistrer l'étiquette comme",
      preview: 'Aperçu',
      labelTemplate: 'Modèle',
      labelResolved: 'Texte simple',
      properties: 'Propriétés à transférer',
      noProperties: 'Rien à transférer.',
      labelKeysKept:
        "Une propriété utilisée par l'étiquette est toujours transférée.",
    },
    simplify: {
      title: 'Simplifier',
      deviation: 'Écart maximal',
      none: 'aucune',
      vertices: ({ from, to }) => (
        <>
          Points : {from} → {to}
        </>
      ),
    },
    copyUrl: 'Copier l’URL',
    copyPageUrl: 'Copier l’URL de la page',
    deleted: 'Supprimé.',
    saved: 'Enregistré.',
    visual: 'Affichage',
    drawingTool: 'Outil de dessin',
    copyOk: 'Copié dans le presse-papiers.',
    inAppBrowser:
      'Cette page est ouverte dans le navigateur intégré d’une autre application, sans votre connexion ni vos paramètres Freemap. Ouvrez-la ailleurs, ou copiez le lien et collez-le dans le champ de recherche de votre Freemap installé.',
    openInApp: 'Ouvrir dans l’application',
    openInSafari: 'Ouvrir dans Safari',
    copyLink: 'Copier le lien',
    name: 'Nom',
    icon: 'Icône',
    iconChoose: 'Choisir une icône…',
    iconNone: 'Aucune icône',
    iconSearch: 'Rechercher des icônes',
    load: 'Charger',
    unknown: 'Inconnu',
    enablePopup:
      'Veuillez autoriser les fenêtres pop-up pour ce site dans votre navigateur.',
    broadcastChannelUnsupported:
      'Cette action n’est pas prise en charge par votre navigateur (BroadcastChannel n’est pas disponible, par ex. en mode privé ou dans un navigateur intégré à une application). Veuillez utiliser une fenêtre standard dans un navigateur moderne.',
    componentLoadingError:
      'Erreur de chargement du composant. Veuillez vérifier votre connexion Internet.',
    offline: 'Vous n’êtes pas connecté à Internet.',
    offlineUnavailable: 'Indisponible sans connexion Internet.',
    offlineToolUnavailable:
      'Cet outil ne peut rien charger sans connexion Internet.',
    offlineNotice:
      'Vous n’êtes pas connecté à Internet, rien ne peut donc être chargé ni envoyé ici.',
    connectionError: 'Erreur de connexion au serveur.',
    experimentalFunction: 'Fonction expérimentale',
    unauthenticatedError:
      'Veuillez vous connecter pour accéder à cette fonctionnalité.',
    confirmation: 'Confirmation',
    export: 'Exporter',
    success: 'Terminé !',
    expiration: 'Expiration',
    privacyPolicy: 'Politique de confidentialité',
    termsOfService: 'Conditions d’utilisation',
    refundPolicy: 'Politique de remboursement',
    infoAndLegal: 'Informations sur la carte et mentions légales',
    newOptionText: 'Ajouter %value%',
    noOptionsText: 'Aucun résultat pour %value%',
    deleteButtonText: 'Retirer %value% de la liste',
    accept: 'Accepter',
    externalService: 'Service tiers, soumis à des restrictions d’utilisation',
    noDrawingTool: 'Sélection',
  },
  generic: {
    color: 'Couleur',
    size: 'Taille',
    weight: 'Épaisseur',
    width: 'Largeur',
  },
  theme: {
    light: 'Mode clair',
    dark: 'Mode sombre',
    auto: 'Mode automatique',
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
    unwatch: 'Notifications par e-mail activées — désactiver',
    watch: 'Notifications par e-mail désactivées — activer',
    disabled: 'Ces e-mails sont désactivés dans les paramètres de votre compte',
    noEmail: 'Votre compte n’a pas d’adresse e-mail confirmée',
    title: 'Notifications par e-mail',
    stopped: ({ kind, title }) =>
      `Vous ne recevrez plus d’e-mails sur ${{ event: 'l’événement', picture: 'la photo' }[kind]}${title ? ` « ${title} »` : ''}.`,
    resumed: ({ kind, title }) =>
      `Vous recevrez de nouveau des e-mails sur ${{ event: 'l’événement', picture: 'la photo' }[kind]}${title ? ` « ${title} »` : ''}.`,
    filterStopped: ({ title }) =>
      `Vous ne recevrez plus d’e-mails sur les nouveaux événements du filtre enregistré « ${title} ».`,
    filterResumed: ({ title }) =>
      `Vous recevrez de nouveau des e-mails sur les nouveaux événements du filtre enregistré « ${title} ».`,
    filterGone:
      'Ce filtre enregistré n’existe plus : vous ne recevrez plus d’e-mails pour lui.',
    undo: 'Annuler',
    stop: 'Arrêter les e-mails',
    openEvent: 'Ouvrir l’événement',
    openPhoto: 'Ouvrir la photo',
    settings: 'Paramètres des e-mails',
    invalid: 'Ce lien n’est pas valide.',
    gone: (kind) =>
      `${{ event: 'Cet événement', picture: 'Cette photo' }[kind]} n’existe plus : vous ne recevrez plus d’e-mails à son sujet.`,
  },

  comments: {
    none: 'Aucun commentaire',
    login: 'Connectez-vous pour participer à la discussion.',
    placeholder: 'Nouveau commentaire',
    add: 'Ajouter',
    edited: 'modifié',
    deleted: 'Commentaire supprimé',
    removedByOwner: {
      event: 'Retiré par l’organisateur',
      picture: 'Retiré par l’auteur de la photo',
    },
    removedByModerator: 'Retiré par la modération',
    deleteTitle: 'Supprimer le commentaire',
    deleteMessage:
      'Supprimer ce commentaire ? Son texte ne pourra pas être restauré.',
  },

  selections: {
    drawPoints: 'Point',
    drawLines: 'Ligne',
    drawPolygons: 'Polygone',
    drawPolygonHole: 'Trou dans le polygone',
    tracking: 'Suivi',
    linePoint: 'Point de la ligne',
    polygonPoint: 'Point du polygone',
    objects: 'Objet (POI)',
    event: 'Événement',
  },
  tools: {
    none: 'Fermer l’outil',
    routePlanner: 'Planificateur d’itinéraire',
    objects: 'Objets (POI)',
    photos: 'Photos',
    drawPoints: 'Dessin de points',
    drawLines: 'Dessin de lignes',
    drawPolygons: 'Dessin de polygones',
    dataViewer: 'Traces et données',
    changesets: 'Modifications de la carte',
    mapDetails: 'Détails de la carte',
    tracking: 'Suivi en direct',
    myMaps: 'Mes cartes',
    myMap: 'Ma carte',
    gpsRecorder: 'Enregistreur GPS',
    toposcope: "Table d'orientation",
    panorama: 'Panorama',
  },
  mainMenu: {
    title: 'Menu principal',
    logOut: 'Se déconnecter',
    logIn: 'Se connecter',
    account: 'Compte',
    mapFeaturesExport: 'Export des données de la carte',
    gpsDevicesMapExports: 'Cartes pour appareils GPS',
    embedMap: 'Intégrer la carte',
    offlineMapExport: 'Export de cartes hors ligne',
    supportUs: 'Soutenir Freemap',
    help: 'Infos et aide',
    back: 'Retour',
    mapLegend: 'Légende de la carte',
    contacts: 'Contacts',
    facebook: 'Freemap sur Facebook',
    twitter: 'Freemap sur Twitter',
    youtube: 'Freemap sur YouTube',
    github: 'Freemap sur GitHub',
    mastodon: 'Freemap sur Mastodon',
    googlePlay: 'Freemap sur Google Play',
    appStore: 'Freemap sur l’App Store',
    automaticLanguage: 'Automatique',
    mapToDocumentExport: 'Export de la carte en image/document',
    terrainModel: 'Modèle 3D du terrain',
    osmWiki: 'Documentation OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/FR:Page_principale',
    status: 'État des services',
    language: 'Langue',
    manual: 'Manuel',
  },
  main: {
    title: shared.title,
    description: shared.description,
    devInfo: () => (
      <div>
        Ceci est une version de test de Freemap Slovakia. Pour la version de
        production, rendez-vous sur{' '}
        <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    cookieConsent: () => (
      <CookieConsent
        prompt="Certaines fonctionnalités peuvent nécessiter des cookies."
        local="Cookies des paramètres locaux et de la connexion via les réseaux sociaux"
        analytics="Cookies d’analyse"
      />
    ),
    infoBars: {},
    clearMap: 'Effacer les éléments de la carte',
    close: 'Fermer',
    closeTool: 'Fermer l’outil',
    locateMe: 'Me localiser',
    pickPlacePrompt: 'Cliquez sur la carte à l’emplacement du lieu',
    placeName: 'Nom du lieu',
    addPlace: 'Ajouter un lieu',
    locationError: 'Erreur lors de l’obtention de la position.',
    locationNoSignal: 'Pas encore de signal GPS.',
    headingSource: 'Indicateur de direction',
    headingSources: {
      none: 'Masqué',
      gps: 'Direction du déplacement',
      compass: 'Boussole de l’appareil',
    },
    headingSourceHelp:
      'La direction du déplacement provient du GPS et n’apparaît qu’en mouvement. La boussole de l’appareil fonctionne aussi à l’arrêt, mais nécessite une autorisation et peut être imprécise.',
    bearingLine: 'Distance et relèvement',
    bearingLineHelp:
      'Pendant la localisation, trace une ligne entre votre position et un réticule au centre de la carte, avec la distance et le relèvement de votre position vers le réticule. Apparaît dès que vous déplacez la carte hors de votre position.',
    compassPermissionDenied: 'L’accès à la boussole a été refusé.',
    compassUnavailable:
      'Aucune donnée de boussole. Votre appareil n’en a peut-être pas, ou l’accès est bloqué.',
    resetNorth: 'Orienter au nord',
    layFlat: 'Annuler l’inclinaison',
    showIn3d: 'Afficher en 3D',
    compassDrag: 'Faites glisser pour tourner et incliner la carte',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    copyright: 'Droits d’auteur',
  },
  search: {
    showMore: 'Afficher plus',
    recent: 'Recherches récentes',
    places: 'Mes lieux',
    offlineHint:
      'Sans connexion Internet, seules les coordonnées, un cadre de délimitation, des numéros de tuile (z/x/y) ou du GeoJSON collé peuvent être trouvés.',
    fetchingError: ({ err }) => addError(messages, 'Erreur de recherche', err),
    keepOnMap: 'Conserver sur la carte',
    sources: {
      bbox: 'Cadre de délimitation',
      geojson: 'GeoJSON',
      tile: 'Tuile',
      coords: 'Coordonnées',
      place: 'Mon lieu',
      'overpass-nearby': 'À proximité',
      'overpass-surrounding': 'Objets englobants',
      'nominatim-forward': 'Géocodage',
      'nominatim-reverse': 'Géocodage inverse',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Nœud',
      way: 'Chemin',
      relation: 'Relation',
    },
    commands: {
      caption: 'Fonctions',
      keywords: {
        'tool-route-planner':
          'navigation, itinéraire, calcul de trajet, randonnée, vélo',
        'tool-draw-points': 'dessin, repère, marqueur, note',
        'tool-draw-lines':
          'dessin, mesurer la distance, longueur, règle, tracé',
        'tool-draw-polygons': 'dessin, mesurer la surface, zone',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, importer, téléverser, ouvrir un fichier',
        'tool-map-details': 'identifier, inspecter, wms',
        'tool-changesets':
          'modifications osm, groupes de modifications, contributeurs',
        'tool-tracking':
          'partager la position, suivre un appareil, temps réel, tracking',
        'tool-toposcope': 'sommets, montagnes, horizon, toposcope',
        'tool-panorama': '360, vue, sommets, horizon, terrain',
        'tool-gps-recorder': 'enregistrer une trace, enregistreur, journal',
        'modal-account': 'profil, mon compte, paramètres, déconnexion',
        'modal-login': 'connexion, se connecter, compte',
        'modal-my-maps':
          'cartes enregistrées, enregistrer la carte, partager la carte',
        'modal-map-features-export':
          'export, gpx, geojson, télécharger les données',
        'modal-map-to-document-export':
          'export, imprimer, pdf, png, jpeg, webp, svg, image, affiche',
        'modal-terrain-model':
          'impression 3d, stl, imprimante, relief, maquette, altitude, montagnes',
        'modal-offline-map-export':
          'export, hors ligne, télécharger les tuiles, mbtiles, carte sd',
        'modal-embed': 'iframe, intégrer, site web, code html',
        'modal-support-us': 'faire un don, soutenir, contribuer, argent',
        'modal-legend': 'symboles, légende de la carte',
        'modal-manual': "aide, guide, mode d'emploi, documentation, help",
        'modal-about':
          'contact, e-mail, avis, signaler, erreur, problème, bug, application mobile',
        'modal-map-manager':
          'cartes installées, cartes disponibles, bibliothèque de cartes, catalogue, installer, désinstaller, ajouter des cartes, plus de cartes, configuration des couches, couches, gérer les cartes, barre d’outils, menu, opacité, raccourci, cartes personnalisées, carte personnalisée, wms, tms, ajouter une source',
        'modal-offline-maps': 'cartes téléchargées, stockage',
        'modal-browse-cache': 'cache, tuiles en cache, stockage',
        'modal-map-preferences':
          'paramètres, options, opacité des calques, langue des noms, toponymes, translittération',
        'modal-elevation-settings': 'profil altimétrique, altitude, graphique',
        'clear-map-features': 'tout effacer, supprimer, réinitialiser la carte',
        'weather-forecast':
          'temps, température, pluie, neige, vent, orage, forecast',
        'layer-X': 'plein air, randonnée, vélo, ski, équitation, freemap',
        'layer-XK': 'sentiers balisés, balisage, kst',
        'layer-O': 'osm, mapnik, standard',
        'layer-S': 'satellite, orthophoto, imagerie aérienne',
        'layer-J1': 'satellite, orthophoto, imagerie aérienne',
        'layer-J2': 'satellite, orthophoto, imagerie aérienne',
        'layer-J3': 'satellite, orthophoto, imagerie aérienne',
        'layer-d': 'transports en commun, bus, trains, horaires',
        'layer-I': 'images, galerie, photos',
        'layer-A':
          'événements, sortie, excursion, randonnée, rendez-vous, calendrier, events',
        'layer-w': 'wiki, articles',
        'layer-n': 'openstreetmap, erreurs, signalements, cartographie, note',
        'layer-R': 'météo, pluie, précipitations, orage, prévisions',
        'layer-v':
          'bassin de visibilité, ligne de vue, champ de vision, relief',
        'layer-7': 'ombrage, relief, terrain, altitude, lidar',
        'layer-h':
          'ombrage, relief, terrain, altitude, pente, exposition, inversion',
        'layer-c': 'couleur, vide, fond, uni, teinte, remplissage',
        'layer-l1': 'chemins forestiers, nlc',
        'layer-l2': 'chemins forestiers, nlc',
        'layer-FL': 'vectoriel, openmaptiles, rues',
        'layer-FP': 'vectoriel, openmaptiles, clair, gris, fond de carte',
        'layer-FD': 'vectoriel, openmaptiles, sombre, nuit, noir',
        'layer-UC': 'vectoriel, shortbread, rues',
        'layer-UG': 'vectoriel, shortbread, gris, clair, fond de carte',
        'layer-UD': 'vectoriel, shortbread, sombre, nuit',
        'layer-VO': 'vectoriel',
        'layer-VS': 'vectoriel',
        'layer-VD': 'vectoriel',
        'layer-VT': 'vectoriel',
        'layer-WDZ': 'arbres, forêt, essences',
        'layer-WLT': 'forêt, types de forêt',
        'layer-WGE': 'géologie, roches',
        'layer-WKA': 'parcelles, cadastre',
        'layer-wka': 'parcelles, cadastre',
        'layer-xs': 'sac, cotation, alpinisme, calque',
        'layer-xq': 'smoothness, revêtement, chaussée, nids-de-poule, calque',
        'layer-xm': 'mtb, vélo de montagne, single, enduro, descente, calque',
        'layer-xh': 'itinéraires, balisage, poteaux, calque',
        'layer-xb': 'vélo, cyclisme, vtt, itinéraires, calque',
        'layer-xl': 'ski, ski de fond, itinéraires, calque',
        'layer-xr': 'équitation, cheval, itinéraires, calque',
        'layer-xa':
          'hybride, aérienne, satellite, orthophoto, étiquettes, calque',
        'layer-xc':
          'courbe de niveau, isohypses, altitude, relief, contours, calque',
        'layer-WHC': "chimie de l'eau, hydrologie",
        'manual-getting-started':
          'aide, manuel, bases, introduction, premiers pas, débuter',
        'manual-shortcuts': 'clavier, touches, raccourcis clavier, raccourcis',
        'manual-search':
          'aide, manuel, rechercher, trouver, géocodage, coordonnées, adresse, lieu, garder sur la carte',
        'manual-osm-notes':
          'aide, manuel, note, signalement, signaler, erreur, bogue, openstreetmap, josm, id',
        'manual-route-planner':
          'aide, manuel, navigation, itinéraire, trajet, étapes, planifier un itinéraire',
        'manual-maps':
          'aide, manuel, calques, couches, fond de carte, superposition, gestionnaire de cartes, bibliothèque, installer, préréglage, légende, opacité',
        'manual-custom-maps':
          'aide, manuel, carte personnalisée, wms, tms, url des tuiles, ajouter une source',
        'manual-shading':
          'aide, manuel, ombrage, estompage, relief, terrain, ouverture du ciel, lidar, mnt',
        'manual-weather-radar':
          'aide, manuel, pluie, précipitations, météo, prévisions, orage, animation',
        'manual-panorama':
          'aide, manuel, 360, vue, sommets, horizon, rendu du terrain',
        'manual-viewshed':
          'aide, manuel, visibilité, bassin de visibilité, ligne de vue, champ de vision, vue depuis',
        'manual-toposcope':
          'aide, manuel, table d’orientation, sommets, montagnes, orientation, imprimer',
        'manual-map-export':
          'aide, manuel, imprimer, impression, pdf, png, svg, jpeg, webp, image, affiche, exporter la carte',
        'manual-objects':
          'aide, manuel, poi, points d’intérêt, lieux, catégories, objets, équipements, osm',
        'manual-map-details':
          'aide, manuel, identifier, qu’y a-t-il ici, détails, éléments, élément osm, historique, wms',
        'manual-changesets':
          'aide, manuel, modifications osm, groupes de modifications, contributeurs, cartographes, contributions, modifications récentes',
        'manual-my-maps':
          'aide, manuel, cartes enregistrées, enregistrer la carte, partager la carte, compte, non enregistré',
        'manual-account':
          'aide, manuel, connexion, se connecter, déconnexion, profil, jeton, clé api, supprimer le compte',
        'manual-gps-recorder':
          'aide, manuel, enregistrer une trace, enregistrement, enregistreur, android, arrière-plan',
        'manual-ai':
          'aide, manuel, ia, intelligence artificielle, llm, chatgpt, claude, gemini, assistant, agent, webmcp, llms.txt',
        'manual-drawing':
          'aide, manuel, mesurer, mesure, distance, surface, ligne, polygone, point',
        'manual-tracks':
          'aide, manuel, gpx, kml, trace, importer, profil altimétrique, coloration, exporter',
        'manual-photos':
          'aide, manuel, galerie, photos, images, envoyer, téléverser',
        'manual-tracking':
          'aide, manuel, suivi en direct, partager la position, configuration de l’appareil, locus, osmand',
        'manual-offline':
          'aide, manuel, télécharger des cartes, hors ligne, sans connexion, cache',
        'manual-devices':
          'aide, manuel, garmin, locus, oruxmaps, geocaching, intégrer, intégration, ouvrir dans une application',
        'manual-premium':
          'aide, abonnement, prix, paiement, crédits, acheter, publicités, annuler, remboursement, premium',
        'manual-about':
          'openstreetmap, osm, association, communauté, contribuer, cartographie, licence, attribution, crédits, copyright, droits d’auteur, usage commercial',
        'manual-events':
          'aide, événement, sortie, excursion, randonnée, club, calendrier, intéressé, participation, organisateur',
        'manual-terrain-model':
          'aide, impression 3d, imprimer, imprimante, stl, 3mf, relief, maquette, bambu',
        'manual-weather-forecast':
          'aide, météo, température, neige, vent, rafales, nébulosité, orage, horaire',
        'view-north':
          'boussole, rotation, tourner, orientation, azimut, cap, réinitialiser la rotation, rotate',
        'view-flat': 'incliner, 2d, vue de dessus, redresser, tilt',
        'view-3d':
          'inclinaison, perspective, relief, terrain, montagnes, altitude, exagération, modèle 3d, tilt',
        'view-globe': 'terre, sphère, monde, projection, carte plate',
      },
    },
    inProgress: 'Recherche…',
    noResults: 'Aucun résultat trouvé',
    prompt: 'Saisissez le lieu',
    routeFrom: 'Itinéraire depuis ici',
    routeTo: 'Itinéraire jusqu’ici',
    buttonTitle: 'Rechercher',
    placeholder: 'Rechercher lieux et fonctions',
    findPlace: 'Rechercher un lieu ou une adresse',
    result: 'Résultat',
  },
  mapLayers: {
    minZoomWarning: (minZoom) => `Accessible à partir du zoom ${minZoom}`,
    letters: {
      X: outdoorMap,
      XK: 'Sentiers de randonnée KST',
      S: 'Aérienne',
      J1: 'Aérienne (2017-2019)',
      J2: 'Aérienne (2020-2022)',
      J3: 'Aérienne (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Transports publics (ÖPNV)',
      I: 'Photos',
      l1: 'Chemins forestiers NLC (2017)',
      l2: 'Chemins forestiers NLC',
      w: 'Wikipedia',
      n: 'Notes OSM',
      R: 'Radar météo',
      v: 'Visibilité',
      M: 'Photos de Wikimedia Commons',
      '7': 'Ombrage détaillé du terrain',
      VO: 'OpenStreetMap vectorielle',
      VS: 'Streets vectorielle',
      VD: 'Dataviz vectorielle',
      VT: 'Outdoor vectorielle',
      h: 'Ombrage paramétrique du terrain',
      c: 'Couleur unie',
      WDZ: 'Composition des essences',
      WLT: 'Types de forêts',
      WGE: 'Géologique',
      WKA: 'Cadastre',
      wka: 'Cadastre',
      xs: 'Difficulté des sentiers',
      xq: 'État des routes',
      xm: 'Difficulté VTT',
      xh: 'Sentiers de randonnée',
      xb: 'Itinéraires cyclables',
      xl: 'Pistes de ski',
      xr: 'Sentiers équestres',
      xa: 'Carte Outdoor sans fond',
      xc: 'Courbes de niveau',
      WHC: 'Hydrochimique',
      A: 'Événements',
    },
    terrainModels: 'modèles de terrain',
    type: {
      map: 'carte',
      data: 'données',
      photos: 'photos',
      routing: 'itinéraires',
    },
    attr: {
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Tuiles vectorielles de"
          hostedBy="hébergées par"
        />
      ),
      osmData: '©\xa0contributeurs d’OpenStreetMap',
      fixTheMap: 'signaler une erreur sur la carte',
      photosCc: 'diverses licences Creative Commons',
    },
    technologies: {
      tile: 'Tuiles d’images (TMS, XYZ)',
      maplibre: 'Vectoriel (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Ombrage paramétrique',
      color: 'Couleur',
    },
    layer: {
      layer: 'Couche',
      base: 'Base',
      overlay: 'Superposition',
    },
    legacyMapWarning: ({ from, to }) => (
      <>
        La carte affichée <b>{messages.mapLayers.letters[from]}</b> est
        obsolète. Passer à la version moderne{' '}
        <b>{messages.mapLayers.letters[to]}</b> ?
      </>
    ),
    showMore: 'Afficher plus de cartes',
    showAll: 'Afficher toutes les cartes',
    filterMaps: 'Filtrer les cartes',
    noMapsFound: 'Aucune carte trouvée',
    settings: 'Gérer les cartes',
    layers: 'Cartes',
    switch: 'Cartes',
    photoFilterWarning: 'Le filtrage des photos est actif',
    eventFilterWarning: 'Le filtrage des événements est actif',
    interactiveLayerWarning: 'La couche de données est masquée',
    outsideViewWarning: 'La vue actuelle est en dehors de cette carte',
    offlineWarning:
      'Cette carte n’est pas enregistrée pour une utilisation hors ligne',
    customBase: 'Carte personnalisée',
    mapManager: 'Gestionnaire de cartes',
    installedMaps: 'Cartes installées',
    availableMaps: 'Cartes disponibles',
    allMatchesInManager: 'Tous les résultats dans le gestionnaire de cartes',
    newCustomMap: 'Nouvelle carte personnalisée',
    activate: 'Activer',
    base: 'Couches de base',
    overlay: 'Couches de superposition',
    technology: 'Type',
    url: 'URL',
    minZoom: 'Zoom min.',
    maxNativeZoom: 'Zoom natif max.',
    extraScales: 'Résolutions supplémentaires',
    scaleWithDpi: 'Mettre à l’échelle avec le DPI',
    tiled: 'Charger en tuiles',
    tiledHelp:
      'Par défaut, un WMS est demandé sous la forme d’une seule image de toute la vue : une requête au lieu de dizaines, et des étiquettes qui ne sont pas coupées aux bords des tuiles. Activez les tuiles pour un serveur qui limite la taille de l’image ou qui met les tuiles en cache, au prix d’une rafale de requêtes par vue.',
    preferences: 'Préférences de la carte',
    brightness: 'Luminosité de la carte',
    featuresOpacity: 'Opacité de la couche de données',
    maxZoom: 'Zoom max.',
    zoomSnap: 'Pas du zoom',
    zoomSnapFree: 'Libre',
    terrain3dExaggeration: 'Exagération',
    terrain3dModel: 'Modèle 3D',
    terrain3dModelNone: 'Aucun',
    terrain3dModelNoneHint: 'Pas de relief : la carte inclinée reste plate.',
    terrain3dModelTerrain: 'Terrain',
    terrain3dModelTerrainHint: 'Le sol nu, partout.',
    terrain3dModelSurface: 'Surface',
    terrain3dModelSurfaceHint:
      'La surface avec la forêt et les bâtiments en Slovaquie, le sol nu ailleurs.',
    globe: 'Globe',
    globeHelp:
      'Aux faibles zooms, le monde est dessiné comme un globe ; en zoomant, la carte devient plate.',
    zoomSnapWhen:
      'Uniquement pour les cartes raster ; les cartes vectorielles, la 3D et le globe zooment librement.',
    prefSections: {
      controls: 'Commandes',
      display: 'Affichage',
      labels: 'Étiquettes des cartes vectorielles',
      location: 'Position',
    },
    dragRotation: 'Rotation avec le bouton droit de la souris',
    dragRotationHints: {
      linear:
        'Glisser vers la droite tourne la vue vers la droite, où que soit le pointeur.',
      circular:
        'La carte suit le pointeur autour du centre de l’écran, donc au-dessus du centre elle tourne dans l’autre sens.',
      pointer:
        'Glisser vers la droite tourne la vue vers la droite, et l’endroit où le glissement a commencé reste en place.',
    },
    dragRotations: {
      linear: 'Uniforme',
      circular: 'Comme une roue',
      pointer: 'Autour du pointeur',
    },
    zoomSnapHelp:
      'Le plus petit changement de zoom sur lequel le zoom à la molette, au pincement et au rectangle peut s’arrêter : 1 garde des niveaux entiers, Libre s’arrête n’importe où. + et – vont toujours au niveau entier suivant.',
    forcedScale: 'Résolution forcée',
    resolutionScale: 'Échelle de résolution',
    resolutionScaleAuto: 'Auto (valeur par défaut de l’appareil)',
    resolutionScaleHelp:
      'Simule la densité de pixels de l’écran. Détermine quelle variante de tuiles est chargée. Si une couche n’offre pas la variante demandée, la plus élevée disponible est utilisée à la place.',
    pixelExact: 'Tuiles au pixel près',
    pixelExactHelp:
      'Place chaque pixel de tuile sur exactement un pixel de l’écran, pour que les tuiles restent nettes sur un écran au rapport de pixels fractionnaire, comme 1,25 ou 1,75. La carte paraît alors un peu plus grande ou plus petite. Remplace l’échelle de résolution, et n’est exact qu’aux niveaux de zoom où s’arrête le pas du zoom.',
    featureScale: 'Taille des éléments',
    featureScaleHelp:
      'Agrandit les étiquettes et les lignes affichées. N’a aucun effet sur les couches satellite, d’ombrage ou WMS.',
    featureScaleVector: 'Cartes vectorielles :',
    featureScaleRaster: 'Cartes raster :',
    background: 'Fond de carte',
    backgroundHelp:
      'Apparaît partout où aucune couche ne dessine : sans carte de base, à côté d’une carte de base qui ne couvre qu’une partie du monde ou est transparente, et là où des tuiles se chargent encore.',
    backgroundCheckerboard: 'Damier',
    labels: {
      language: 'Langue',
      languageHelp:
        'Les noms seront affichés dans la langue choisie s’ils sont définis dans cette langue dans OpenStreetMap.',
      app: 'Langue de l’application',
      local: 'Noms locaux',
      latin: 'Alphabet latin à la place d’autres écritures',
      latinHelp: (
        <>
          Afficher les noms en alphabet latin s’ils sont définis dans
          OpenStreetMap, que le nom dans la langue choisie manque et que le nom
          local est dans une écriture que la langue choisie n’utilise pas. Par
          exemple : <i>Agrinio</i> à la place de <i>Αγρίνιο</i>
        </>
      ),
      both: 'Noms locaux aussi',
      bothHelp: (
        <>
          Afficher aussi le nom local s’il diffère. Par exemple :{' '}
          <i>Vienne, Wien</i>
        </>
      ),
    },
    lookupStyle: 'Style du résultat',
    resetApp: 'Réinitialiser l’application',
    resetAppConfirm:
      'Réinitialiser tous les paramètres de l’application à leurs valeurs par défaut et recharger la page ? Vous serez déconnecté.',
    loadWmsLayers: 'Charger les couches',
    serverNotResponding: ({ name }) => (
      <>
        Le serveur de la carte <b>{name}</b> ne répond pas.
      </>
    ),
    noWebGl:
      'Impossible d’afficher la carte, car WebGL2 n’est pas disponible dans ce navigateur. Activez l’accélération graphique (matérielle) dans les paramètres du navigateur ou mettez-le à jour, puis rechargez la page.',
    offlineMaps: 'Cartes hors ligne',
    browseCache: 'Mise en cache pendant la navigation',
    legacy: 'obsolète',
    layersPanel: 'Couches de la carte',
  },
  elevationChart: {
    ele: `Altitude [${masl}]`,
    fetchError: ({ err }) =>
      addError(
        messages,
        'Erreur lors de la récupération des données du profil altimétrique',
        err,
      ),
    distance: 'Distance [km]',
    settings: 'Préférences d’altitude',
    settingsHelp:
      'Les deux premiers réglages corrigent un modèle de terrain et s’appliquent donc partout où l’altitude en est issue : itinéraires planifiés, lignes tracées et mesures, ainsi que traces importées dont vous avez remplacé l’altitude depuis le serveur. L’altitude enregistrée — suivi en direct, ou une trace conservée telle qu’enregistrée — reste intacte. Les fichiers exportés conservent toujours leur propre altitude.',
    windowOff: 'désactivé',
    windowWholeLine: 'ligne entière',
    despike: 'Supprimer les pics',
    despikeHelp:
      'Lorsqu’un chemin est tracé à quelques mètres de la route qu’il décrit, le modèle de terrain renvoie le talus ou la paroi rocheuse voisine. Les pics plus étroits que la moitié de cette valeur sont supprimés et le profil est légèrement lissé ; les plus larges sont conservés, car il s’agit de terrain réel. Zéro désactive la fonction.',
    ditchFill: 'Combler les fossés du modèle de terrain',
    ditchFillHelp:
      'Les modèles de terrain nationaux détaillés, disponibles dans certains pays, sont généralement adaptés à l’hydrologie : à chaque buse, ils creusent un fossé en travers de la route. Les creux plus étroits que cette valeur sont comblés ; les plus larges sont conservés, car il s’agit de terrain réel. Zéro désactive la fonction et ne change rien là où le modèle global est utilisé.',
    gradeWindow: 'Fenêtre de la pente',
    gradeWindowHelp:
      'Lorsque vous pointez le profil altimétrique, l’endroit est marqué sur la carte avec la pente qui y règne. La pente est moyennée sur un tronçon de cette longueur autour du point, afin que quelques mètres de bruit GPS ne passent pas pour un mur. Zéro la mesure entre deux points voisins du profil.',
  },
  errorCatcher: {
    html: (ticketId) => `${getErrorMarkup(ticketId)}
      <p>
        Vous pouvez essayer :
      </p>
      <ul>
        <li><a href="">recharger la dernière page</a></li>
        <li><a href="/">charger la page initiale</a></li>
        <li><a href="/#reset-local-storage">effacer les données locales et charger la page initiale</a></li>
      </ul>
    `,
  },
  mapCtxMenu: {
    centerMap: 'Centrer la carte ici',
    measurePosition: 'Trouver les coordonnées et l’altitude',
    addPoint: 'Ajouter un point ici',
    startLine: 'Commencer ici à dessiner une ligne ou une mesure',
    queryFeatures: 'Interroger les objets à proximité',
    showPhotos: 'Afficher les photos à proximité',
    weatherForecast: 'Prévisions météo',
  },
  errorStatus: {},
  gpu: {
    lost: 'Le périphérique GPU a été perdu\xa0: ',
    noAdapter: 'L’adaptateur WebGPU n’est pas disponible dans ce navigateur.',
    notSupported: 'WebGPU n’est pas pris en charge dans ce navigateur.',
    errorRequestingDevice: 'Échec de la création du périphérique GPU\xa0: ',
    other: 'Erreur lors du rendu\xa0: ',
  },
};

export default messages;
