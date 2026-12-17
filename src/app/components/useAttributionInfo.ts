import { mapSetEsriAttribution } from '@features/map/model/actions.js';
import { drawnTypesSelector } from '@features/mapLibrary/model/selectors.js';
import toastsClasses from '@features/toasts/components/Toasts.module.css';
import { toastsAdd, toastsRemove } from '@features/toasts/model/actions.js';
import {
  useAttributionPending,
  useRoutingAttributions,
} from '@shared/components/Attribution.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isDenseScreen } from '@shared/tileUrl.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import z from 'zod';
import { askingCookieConsentSelector } from '../store/selectors.js';

const EsriWorldImageryAttributionSchema = z.object({
  contributors: z.array(
    z.object({
      attribution: z.string(),
      coverageAreas: z.array(
        z.object({
          zoomMax: z.number().optional(),
          zoomMin: z.number().optional(),
          score: z.number(),
          bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
        }),
      ),
    }),
  ),
});

type EsriWorldImageryAttribution = z.infer<
  typeof EsriWorldImageryAttributionSchema
>;

function isIntersecting(
  caBbox: number[],
  mapBounds: [number, number, number, number],
): boolean {
  return !(
    caBbox[3] < mapBounds[0] ||
    caBbox[2] < mapBounds[1] ||
    caBbox[1] > mapBounds[2] ||
    caBbox[0] > mapBounds[3]
  );
}

// The longest a newly shown map's toast waits for its credit to be known.
const PENDING_MAX_MS = 5000;

export function useAttributionInfo() {
  const [nonce, setNonce] = useState(0);

  const dispatch = useDispatch();

  const layers = useAppSelector(drawnTypesSelector);

  const routingAttrs = useRoutingAttributions();

  // A new map raises it once its coverages and the countries in view are known,
  // so it doesn't open on a credit about to change, its timeout running on
  // what it says then. A tile still to report its datasets may yet add one.
  const pending = useAttributionPending();

  const [raiseWanted, setRaiseWanted] = useState(false);

  // Map layers, routing credits — what the toast has already said this session,
  // so each raises it once.
  const licenceShownForRef = useRef([
    new Set<string>(),
    new Set<string>(),
  ] as const);

  const prevNonceRef = useRef(0);

  const showingAttribution = useAppSelector(
    (state) => 'attribution' in state.toasts.toasts,
  );

  const askingCookieConsent = useAppSelector(askingCookieConsentSelector);

  const attributionPinned = useAppSelector(
    (state) => state.toasts.toasts['attribution']?.pinned ?? false,
  );

  // hide attribution on mouse down, unless the user pinned it
  useEffect(() => {
    if (!showingAttribution || attributionPinned) {
      return;
    }

    const handlePointerDown = (e: MouseEvent) => {
      if (e.target instanceof Element) {
        let el: Element | null = e.target;

        while (el) {
          if (
            el instanceof HTMLElement &&
            el.classList.contains(toastsClasses.toasts)
          ) {
            return;
          }

          el = el.parentElement;
        }
      }

      dispatch(toastsRemove('attribution'));
    };

    document.body.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.body.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [dispatch, showingAttribution, attributionPinned]);

  const attributionHeldRef = useRef(false);

  // The consent prompt shares the toast stack, so the attribution is raised
  // without a timeout while it is unanswered — no timeout also means the toast
  // ignores the pointer, which would otherwise arm one on leaving it. Answering
  // the prompt re-raises the toast, now with its five seconds.
  const showAttributionToast = useCallback(
    (timeout: number | undefined) => {
      attributionHeldRef.current = timeout === undefined;

      dispatch(
        toastsAdd({
          id: 'attribution',
          messageKey: 'general.attribution',
          style: 'info',
          timeout,
        }),
      );
    },
    [dispatch],
  );

  // Held too while its credit is unknown, so it doesn't time out on a spinner.
  useEffect(() => {
    if (
      showingAttribution &&
      !askingCookieConsent &&
      !pending &&
      !attributionPinned &&
      attributionHeldRef.current
    ) {
      showAttributionToast(5000);
    }
  }, [
    askingCookieConsent,
    pending,
    showingAttribution,
    attributionPinned,
    showAttributionToast,
  ]);

  const [esriAttributions, setEsriAttributions] = useState<
    EsriWorldImageryAttribution | undefined
  >(undefined);

  const esriAttribution = useAppSelector((state) => state.map.esriAttribution);

  const bounds = useAppSelector((state) => state.map.bounds);

  // The zoom the coverage areas below are matched against: the tile zoom, plus
  // the level a high-density display adds by fetching one deeper (as the tile
  // layers' own `zoomOffset` does).
  const zoom = useAppSelector(
    (state) =>
      Math.round(state.map.zoom) +
      (isDenseScreen(window.devicePixelRatio || 1) ? 1 : 0),
  );

  useEffect(() => {
    if (!layers.includes('S') || !esriAttributions || !bounds) {
      if (esriAttribution.length > 0) {
        dispatch(mapSetEsriAttribution([]));
      }

      return;
    }

    const a = esriAttributions.contributors.filter((c) =>
      c.coverageAreas.some(
        (ca) =>
          (ca.zoomMin === undefined || ca.zoomMin <= zoom) &&
          (ca.zoomMax === undefined || ca.zoomMax >= zoom) &&
          isIntersecting(ca.bbox, bounds),
      ),
    );

    const attributions = a.map((a) => a.attribution);

    if (attributions.join('\n') !== esriAttribution.join('\n')) {
      dispatch(mapSetEsriAttribution(attributions));
    }
  }, [esriAttributions, esriAttribution, zoom, bounds, dispatch, layers]);

  const ea = useRef(false);

  useEffect(() => {
    async function fetchAttributions() {
      if (ea.current || !layers.includes('S')) {
        return;
      }

      ea.current = true;

      try {
        const res = await fetch(
          'https://static.arcgis.com/attribution/World_Imagery',
        );

        if (res.ok) {
          setEsriAttributions(
            EsriWorldImageryAttributionSchema.parse(await res.json()),
          );
        }
      } catch {
        // A network failure or malformed response leaves attributions absent;
        // reset the guard so a later render can retry the fetch.
        ea.current = false;
      }
    }

    fetchAttributions();
  }, [layers]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `pending` only picks the timeout of a toast asked for
  useEffect(() => {
    if (window.isRobot) {
      return;
    }

    const [mapLayers, routingSources] = licenceShownForRef.current;

    // A route is content from a source the layers never named, so the first one
    // a router answers raises the toast the way a new layer does.
    const routingKeys = routingAttrs.map((a) => a.name ?? a.nameKey ?? '');

    // Only a newly shown map raises it: credits that follow the view (Esri's
    // contributors, the aerial map's sources) would raise it while panning.
    if (
      layers.every((o) => mapLayers.has(o)) &&
      routingKeys.every((a) => routingSources.has(a)) &&
      prevNonceRef.current === nonce
    ) {
      return;
    }

    // Asked for: shown at once, its spinner standing in until the credit is known.
    const asked = prevNonceRef.current !== nonce;

    prevNonceRef.current = nonce;

    for (const o of layers) {
      mapLayers.add(o);
    }

    for (const a of routingKeys) {
      routingSources.add(a);
    }

    if (asked) {
      setRaiseWanted(false);

      showAttributionToast(askingCookieConsent || pending ? undefined : 5000);
    } else {
      setRaiseWanted(true);
    }
  }, [layers, nonce, routingAttrs, askingCookieConsent, showAttributionToast]);

  // A wait capped, as a coverage or the countries may never arrive.
  const [waitedOut, setWaitedOut] = useState(false);

  useEffect(() => {
    setWaitedOut(false);

    if (!raiseWanted) {
      return;
    }

    const timer = setTimeout(() => setWaitedOut(true), PENDING_MAX_MS);

    return () => clearTimeout(timer);
  }, [raiseWanted]);

  useEffect(() => {
    if (raiseWanted && (!pending || waitedOut)) {
      setRaiseWanted(false);

      showAttributionToast(askingCookieConsent ? undefined : 5000);
    }
  }, [
    raiseWanted,
    pending,
    waitedOut,
    askingCookieConsent,
    showAttributionToast,
  ]);

  return useCallback(() => {
    setNonce((n) => n + 1);
  }, []);
}
