import { AsyncComponent } from '@app/components/AsyncComponent.js';
import { changesetsShowHistory } from '@features/changesets/model/actions.js';
import {
  ElevationValue,
  hasElevationLine,
  useElevationFormat,
} from '@features/elevationChart/components/ElevationValue.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { getOsmElementUrl } from '@features/openInExternalApp/externalUrlUtils.js';
import type { SearchResult } from '@features/search/model/actions.js';
import { resultCoords } from '@features/search/model/resultUtils.js';
import {
  WikiObjectImages,
  WikiObjectSection,
} from '@features/wiki/components/WikiObjectSection.js';
import {
  getNameFromOsmElement,
  osmTypeAndId,
  resolveGenericName,
} from '@osm/osmNameResolver.js';
import {
  osmTagKeyLabel,
  osmTagValueLabel,
  useOsmTagLabels,
} from '@osm/osmTagLabels.js';
import { osmTagToIconMapping } from '@osm/osmTagToIconMapping.js';
import { useGenericNameParts } from '@osm/useGenericNameResolver.js';
import { IconGlyph } from '@shared/components/IconGlyph.js';
import {
  OsmTagsTable,
  type TagLabeler,
} from '@shared/components/OsmTagsTable.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  featureIdsEqual,
  OsmFeatureIdSchema,
  stringifyFeatureId,
} from '@shared/types/featureId.js';
import {
  Fragment,
  type ReactElement,
  type ReactNode,
  useId,
  useState,
} from 'react';
import { Button, Form } from 'react-bootstrap';
import { FaHistory } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { type ObjectDetailsData, objectsSetRawTags } from '../model/actions.js';
import { hasTerrainValues } from '../model/terrainFacts.js';
import { useObjectsMessages } from '../translations/useObjectsMessages.js';
import { GenericNameToggles } from './GenericNameToggles.js';
import { SourceName } from './SourceName.js';
import { TerrainFactsView } from './TerrainFactsView.js';
import { TerrainPointOffset } from './TerrainPointOffset.js';

// Off the details' chunk: few ever open a history.
const changesetInspectorFactory = () =>
  import(
    /* webpackChunkName: "changeset-inspector" */
    '@features/changesets/components/ChangesetInspector.js'
  );

// Off the details' chunk: the parser is large, with every country's holidays.
const openingHoursFactory = () =>
  import(/* webpackChunkName: "opening-hours" */ './OpeningHours.js');

type Props = {
  result: SearchResult;
  details: ObjectDetailsData;
};

/**
 * A result's name, and failing one all its kinds, else its type and id, as the
 * inspector names a changed one.
 */
function useResultName(result: SearchResult) {
  const genericNameParts = useGenericNameParts(result);

  const language = useAppSelector((state) => state.l10n.language);

  const m = useMessages();

  const displayName =
    result.displayName ||
    getNameFromOsmElement(result.geojson.properties ?? {}, language);

  const parsedId = OsmFeatureIdSchema.safeParse(result.id);

  const nameOrKinds =
    displayName ||
    genericNameParts.map((part) => part.text).join(', ') ||
    (parsedId.success
      ? osmTypeAndId(m, parsedId.data.elementType, parsedId.data.id)
      : '');

  return { displayName, nameOrKinds, genericNameParts, parsedId };
}

/** What a result's panel header names it by. */
export function ResultName({ result }: { result: SearchResult }): ReactElement {
  return <>{useResultName(result).nameOrKinds}</>;
}

/** A result's type icons, beside its name in a minimized panel. */
export function ResultMarks({
  result,
}: {
  result: SearchResult;
}): ReactElement {
  return (
    <>
      {resolveGenericName(
        osmTagToIconMapping,
        result.geojson.properties ?? {},
      ).map((img) => (
        <IconGlyph key={img} poi={img} />
      ))}
    </>
  );
}

/** A result's kinds, where its name heads it, and its elevation, as a line. */
export function ResultSummary({
  result,
  details,
}: {
  result: SearchResult;
  details: ObjectDetailsData;
}): ReactElement {
  const { displayName, genericNameParts } = useResultName(result);

  const m = useMessages();

  // As the body's elevation line writes it.
  const nfEle = useElevationFormat(details.elevation);

  const { elevation } = details.elevation;

  return (
    <small className="d-block text-truncate">
      {[
        displayName && genericNameParts.map((part) => part.text).join(', '),
        typeof elevation === 'number' &&
          `${nfEle.format(elevation)} ${m?.general.masl ?? 'm'}`,
      ]
        .filter(Boolean)
        .join(' · ')}
    </small>
  );
}

/**
 * The tags table, with the raw-tags switch for OSM ones; `actions` join its
 * Show more in the row under it.
 */
function ObjectTags({
  tags,
  osm,
  actions,
}: {
  tags: [string, string][];
  osm: boolean;
  actions?: ReactNode;
}): ReactElement {
  const raw = useAppSelector((state) => state.objectsSettings.rawTags);

  const language = useAppSelector((state) => state.l10n.language);

  const labels = useOsmTagLabels(language, osm && !raw);

  const m = useMessages();

  const om = useObjectsMessages();

  const dispatch = useDispatch();

  const switchId = useId();

  const [more, setMore] = useState(false);

  const keyLabels = new Map(
    labels ? tags.map(([k]) => [k, osmTagKeyLabel(labels, k, language)]) : [],
  );

  const labeler: TagLabeler | undefined = labels && {
    key: (tag) => keyLabels.get(tag),
    value: (tag, value) => osmTagValueLabel(labels, m?.general, tag, value),
    isEnum: (tag) => labels.enums.has(tag),
  };

  // Named keys first by name, then raw ones by key; other sources keep theirs.
  const collator = new Intl.Collator(language);

  const sortedTags = !osm
    ? tags
    : tags.toSorted(([a], [b]) => {
        const la = keyLabels.get(a);

        const lb = keyLabels.get(b);

        return (
          Number(la === undefined) - Number(lb === undefined) ||
          collator.compare(la ?? a, lb ?? b)
        );
      });

  // Unnamed keys wait behind Show more, however few or many they are.
  const shown =
    more || !labels ? sortedTags : sortedTags.filter(([k]) => keyLabels.get(k));

  const hasMore = shown.length < sortedTags.length;

  return (
    <>
      {osm && tags.length > 0 && <hr />}

      {osm && tags.length > 0 && (
        <Form.Check
          type="switch"
          id={switchId}
          className="small"
          label={om?.rawTags}
          checked={raw}
          onChange={(e) => {
            dispatch(objectsSetRawTags(e.currentTarget.checked));

            if (e.currentTarget.checked) {
              trackMatomo(['trackEvent', 'Objects', 'rawTags']);
            }
          }}
        />
      )}

      {shown.length > 0 && (
        <OsmTagsTable tags={shown} osm={osm} labels={labeler} />
      )}

      {(hasMore || actions) && (
        <p className="mb-2 d-flex flex-wrap gap-2">
          {hasMore && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setMore(true);

                trackMatomo(['trackEvent', 'Objects', 'moreTags']);
              }}
            >
              <Text k="general.showMore" />
            </Button>
          )}

          {actions}
        </p>
      )}
    </>
  );
}

export function ObjectDetails({ result, details }: Props): ReactElement {
  const { elevation, terrain, atTerrainPoint } = details;

  const { id, geojson } = result;

  const imgs = resolveGenericName(
    osmTagToIconMapping,
    geojson.properties ?? {},
  );

  const { displayName, nameOrKinds, genericNameParts, parsedId } =
    useResultName(result);

  const om = useObjectsMessages();

  const dispatch = useDispatch();

  const facts = parsedId.success && terrain ? terrain : null;

  const showFacts = facts !== null && hasTerrainValues(facts);

  const inBracket = atTerrainPoint && showFacts;

  // Named for where it was read: a node is often off its summit. Left out where
  // `ElevationValue` renders nothing, so no empty margin is left.
  const elevationLine = hasElevationLine(elevation) && (
    <div key="elevation" className={showFacts ? undefined : 'mb-3'}>
      <ElevationValue
        {...elevation}
        // The bracket's ⓘ credits it instead.
        attributions={inBracket ? [] : elevation.attributions}
        label={
          !atTerrainPoint || !facts
            ? om?.elevation
            : facts.kind === 'peak'
              ? om?.terrain.summitElevation
              : om?.terrain.saddleElevation
        }
        offer={!atTerrainPoint}
      />

      {atTerrainPoint && facts && parsedId.success && (
        <TerrainPointOffset
          facts={facts}
          osmId={parsedId.data.id}
          marker={resultCoords(result)}
        />
      )}
    </div>
  );

  // Not only OSM tags land here: other sources' values can be numbers or objects.
  const properties = Object.entries(geojson.properties ?? {})
    .filter(([k, v]) => k !== 'display_name' && v != null)
    .map(([k, v]): [string, string] => [
      k,
      typeof v === 'string' ? v : JSON.stringify(v),
    ]);

  const tags = Object.fromEntries(properties);

  const openingHours = parsedId.success ? tags['opening_hours'] : undefined;

  const coords = openingHours ? resultCoords(result) : null;

  const history = useAppSelector((state) => state.changesetInspector.history);

  // What to select again to come back here from its history's changesets.
  const historySelection = useAppSelector((state) => {
    const { selection } = state.main;

    return selection?.type === 'objects' || selection?.type === 'search'
      ? selection
      : undefined;
  });

  const historyButton = parsedId.success && historySelection && (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => {
        dispatch(
          changesetsShowHistory({
            id: parsedId.data,
            selection: historySelection,
          }),
        );

        trackMatomo(['trackEvent', 'Objects', 'history']);
      }}
    >
      <FaHistory />
      <Text m={om} k="history" />
    </Button>
  );

  // Its history drills down in place of the details. Only the history: a
  // changeset of it is the inspection's own panel, which this one leaves to.
  if (
    parsedId.success &&
    history &&
    featureIdsEqual(history.id, parsedId.data)
  ) {
    return (
      <AsyncComponent
        factory={changesetInspectorFactory}
        view={{ history, inspected: null, element: undefined, pending: false }}
        root={
          <>
            {imgs.map((img) => (
              <IconGlyph key={img} poi={img} />
            ))}{' '}
            {nameOrKinds}
          </>
        }
      />
    );
  }

  return (
    <>
      {/* One wrapping row rather than running text: an inline-flex box of chips
          is atomic, so it would drop whole to the next line the moment it no
          longer fitted beside the icon. */}
      <p className="lead d-flex flex-wrap gap-2 align-items-baseline">
        {/* Named first, kind of thing second — as the search list reads. The
            icon leads the name's text, so a long name wraps after it rather
            than leaving it alone on a line. */}
        {displayName ? (
          <span className="fw-semibold">
            {imgs.map((img) => (
              <Fragment key={img}>
                <IconGlyph poi={img} />{' '}
              </Fragment>
            ))}
            {displayName}
          </span>
        ) : (
          imgs.map((img) => <IconGlyph key={img} poi={img} />)
        )}

        <GenericNameToggles
          // Whether its other categories are expanded is per object.
          key={stringifyFeatureId(id)}
          parts={genericNameParts}
          tags={geojson.properties ?? undefined}
        />
      </p>

      {/* Under the facts' own ⓘ where they come with it, from the same service. */}
      {!inBracket && elevationLine}

      {showFacts && parsedId.success && (
        <div className="mb-3">
          <TerrainFactsView
            facts={facts}
            osmId={parsedId.data.id}
            name={displayName}
            elevationRow={inBracket && elevationLine}
          />
        </div>
      )}

      {parsedId.success && geojson.properties?.['description'] && (
        <p>{geojson.properties['description']}</p>
      )}

      {openingHours && coords && (
        <AsyncComponent
          key={`${stringifyFeatureId(id)} ${openingHours}`}
          factory={openingHoursFactory}
          value={openingHours}
          coords={coords}
        />
      )}

      <WikiObjectImages tags={tags} />

      {geojson.properties && (
        <ObjectTags
          // Show more is per object.
          key={stringifyFeatureId(id)}
          tags={properties}
          osm={parsedId.success}
          actions={historyButton}
        />
      )}

      {!geojson.properties && historyButton && (
        <p className="mb-2">{historyButton}</p>
      )}

      <p className="mb-3">
        <Text m={om} k="source" />:{' '}
        {/* An OSM element's source opens it there, as the ⋮ menu does. */}
        {parsedId.success ? (
          <a
            href={getOsmElementUrl(parsedId.data)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <SourceName result={result} />
          </a>
        ) : (
          <SourceName result={result} />
        )}
      </p>

      {/* After the source, which credits the tags above. */}
      <WikiObjectSection tags={tags} />
    </>
  );
}
