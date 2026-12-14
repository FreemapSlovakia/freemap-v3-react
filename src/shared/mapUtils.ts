export function isEventOnMap(e: Event) {
  const { target } = e;

  return (
    target instanceof HTMLElement &&
    target.classList.contains('maplibregl-canvas')
  );
}
