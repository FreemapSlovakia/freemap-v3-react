import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapSettingsMessages } from './MapSettingsMessages.js';

const fr: DeepPartialWithRequiredObjects<MapSettingsMessages> = {
  wmsLayers: {
    search: 'Rechercher des couches',
    selectAll: 'Tout sélectionner',
    deselectAll: 'Tout désélectionner',
  },
  savingError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de l’enregistrement des paramètres',
      err,
    ),
  install: 'Installer — proposer cette carte dans les menus des cartes',
  searchLibrary: ({ count }) => `Rechercher parmi ${count} cartes`,
  catalogCredit:
    'La liste des cartes de la bibliothèque s’appuie en partie sur',
  filters: {
    toggle: 'Filtres',
    clear: 'Effacer les filtres',
    kind: 'Type',
    builtIn: 'Intégrées',
    fromLibrary: 'De la bibliothèque',
    custom: 'Personnalisées',
    offline: 'Hors ligne',
    presets: 'Préréglages',
    shownIn: 'Affichées',
    toolbar: 'Dans la barre',
    menu: 'Dans le menu',
    shortcut: 'Avec raccourci',
    hidden: 'Masquées',
    technology: 'Technologie',
    dataLayers: 'Couches de données',
    category: 'Catégorie',
    country: 'Pays',
    anyCountry: 'Tous les pays',
    includeMultiCountry: 'Inclure les cartes multinationales',
    photo: 'Orthophotos',
    historicphoto: 'Images historiques',
    historicmap: 'Cartes historiques',
    map: 'Cartes',
    elevation: 'Altimétrie',
    other: 'Autres',
    coversView: 'Couvrent cette vue',
  },
  preview: 'Aperçu sur la carte',
  installMap: 'Installer',
  uninstallMap: 'Désinstaller',
  suggestMap: (
    <>
      Vous connaissez une carte que nous n’avons pas ? Écrivez-nous à{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a>.
    </>
  ),
  modifyCustomMapTitle: (name) => (
    <>
      Modifier la carte personnalisée <i>{name}</i>
    </>
  ),
  modifyPresetTitle: (name) => (
    <>
      Modifier le préréglage de carte <i>{name}</i>
    </>
  ),
  resetConfirm:
    'Rétablir les réglages par défaut de barre d’outils, de menu et de raccourcis de toutes les cartes, ainsi que leur configuration (opacité, couches, ombrage…) ? Les cartes installées restent installées.',
  downloadOffline: 'Télécharger pour une utilisation hors ligne',
  keepOnMap: 'Garder sur la carte',
  backToLibrary: 'Retour à la bibliothèque',
  overlayOpacity: 'Opacité',
  shownOnMap: 'Afficher sur la carte',
  showInMenu: 'Afficher dans le menu',
  showInToolbar: 'Afficher dans la barre d’outils',
  keyboardShortcut: 'Raccourci clavier',
  saveSuccess: 'Les paramètres ont été enregistrés.',
  customMapSaved: 'La carte personnalisée a été enregistrée.',
  preset: 'Préréglage de carte',
  presetSaved: 'Le préréglage de carte a été enregistré.',
  newPreset: 'Nouveau préréglage de carte',
  saveAsPreset: 'Enregistrer comme préréglage',
  saveLayersAsPreset: 'Enregistrer les couches comme préréglage',
  saveLayersAsPresetHint:
    'Un nouveau préréglage fait de copies des cartes affichées, les préréglages décomposés.',
  leftOutOfPreset: (layers) =>
    `Un préréglage ne contient que des cartes ; il n'inclura donc pas : ${layers}.`,
  deleteAlsoNamed: (names) =>
    `Les cartes construites dessus seront aussi supprimées : ${names}.`,
  duplicatePreset: 'Dupliquer',
  saveAsMap: 'Enregistrer comme carte',
  namedMapHint:
    'Son ombrage, ses couches WMS ou sa couleur se règlent dans le panneau Couches de la carte, et un changement vaut partout où la carte est utilisée.',
  newNamedMap: 'Nouvelle carte nommée',
  unappliedShading:
    "Modifications de l'ombrage pas encore appliquées : cliquez sur le nom de la carte, puis sur Appliquer.",
  openPreset: 'Afficher sur la carte',
  addMap: 'Ajouter une carte',
  presetEmpty: 'Aucune couche.',
  filterItems: 'Filtrer',
  sorts: {
    order: 'Ordre sur la carte',
    name: 'Par nom',
    longest: 'Les plus longs d’abord',
    largest: 'Les plus grands d’abord',
  },
  nothingInView: 'Rien trouvé dans cette partie de la carte.',
  presetHint:
    'Ses couches se modifient sur la carte : ouvrez le préréglage dans le panneau Couches de la carte. Chaque changement est enregistré aussitôt.',
  baseMaps: 'Cartes de base',
  overlays: 'Couches de superposition',
  customMapNoCors: (
    <>
      Ce serveur ne permet pas à d’autres sites web de dessiner ses images (il
      n’envoie pas d’en-têtes CORS), la carte ne s’affichera donc pas. Si la
      carte est publique, écrivez-nous à{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a> et nous
      l’ajouterons à la bibliothèque de cartes, qui sait l’afficher. Le serveur
      peut aussi refuser la requête : vérifiez l’URL et l’éventuelle clé qu’elle
      contient.
    </>
  ),
  customMapStatus: (status) =>
    `Le serveur a répondu à une image d’essai par une erreur (${status}). Vérifiez l’URL, ou si le serveur exige une clé ou une connexion.`,
  customMapUnreachable:
    'Le serveur n’a pas répondu à une image d’essai. Vérifiez l’URL ou réessayez plus tard.',
  customMapNotFound:
    'Le serveur n’a pas d’images aux points d’essai de cette vue (404). Vérifiez l’URL ; la carte ne couvre peut-être pas non plus cette zone.',
};

export default fr;
