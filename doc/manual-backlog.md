# Manual backlog

User-visible changes the manual (`src/manual/`, see [manual.md](./manual.md)) does not describe yet. Martin syncs the manual from this list from time to time; an entry leaves the list once its chapters are updated.

One entry per change, newest first: what changed for the user, the chapters it touches, and whether a screenshot is now out of date. Add the commit once committed.

## Pending

- **Relief.sk shows what is on the map.** _Open in…_ → _Relief.sk_ sends the planned route, drawn lines, areas and points, objects, tracked devices and the search result to relief.sk, which draws them on its 3D terrain (photos stay behind). Chapter: whichever describes Open in external app.
- **Import file button.** The Drawing and data toolbar's **Upload** / **Nahrať** is now **Import file** / **Importovať súbor** and comes first on the toolbar, before the drawing mode. Chapter: `tracks` (Opening a file). Screenshots showing that toolbar are out of date.
- **Several files.** Opening several files at once, or a ZIP with several Shapefile layers, asks in **Several files** / **Viacero súborov** for a **Property name** / **Názov vlastnosti** (the last one used offered, `file` at first): **Add** / **Pridať** gives each feature the name of its file or layer under it, so the files can be colored apart; **Don't add** / **Nepridávať** imports them as they are; Cancel drops the import. Colorizing by Property then offers that property first. Chapter: `tracks` (Opening a file, Colorizing).
- **Save in Colors by property.** The **Colors by property** / **Farby podľa vlastnosti** window now applies the colors only on **Save** / **Uložiť**; Cancel leaves the map as it was. Chapter: `tracks` (Colorizing).
- **Relief.sk marks the place.** Opening a point (search result, map click, a drawn point…) in Relief.sk from the Open in… menu now shows a pin there; opening just the map view does not. Chapter: whichever describes Open in external app.
- **Escape does what the footer's Cancel / Close / Back does**, in every window that has one: in Map manager, My maps, tracking (including the watch-token list) and offline maps it returns to the list instead of closing the window, and the list is back where it was scrolled. While a 3D terrain model builds, Escape cancels the build and the window stays open; while a form saves (its Cancel disabled), Escape does nothing. Chapters: `custom-maps`, `my-maps`, `tracking`, `devices`, `offline`, `terrain-model`.
- **Deleting a watched device asks first**, in its row and in its form, like every other delete. Chapter: `tracking`.
- **Delete in edit forms.** Every edit form whose list row has Delete now has it too, in the form's footer, asking the same confirmation; after deleting the form returns to the list (or closes, for the event form and a custom map opened from the layers panel). Forms: own tracking device, watch token, watched device; app token (labelled **Revoke**); My maps map (own maps only); offline map; custom map / preset / named map; event. Chapters: `tracking`, `devices`, `account`, `my-maps`, `offline`, `custom-maps`, `events`. Screenshots of those forms' footers are out of date.
