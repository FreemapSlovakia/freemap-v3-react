# Manual backlog

User-visible changes the manual (`src/manual/`, see [manual.md](./manual.md)) does not describe yet. Martin syncs the manual from this list from time to time; an entry leaves the list once its chapters are updated.

One entry per change, newest first: what changed for the user, the chapters it touches, and whether a screenshot is now out of date. Add the commit once committed.

## Pending

- **Deleting a watched device asks first**, in its row and in its form, like every other delete. Chapter: `tracking`.
- **Delete in edit forms.** Every edit form whose list row has Delete now has it too, in the form's footer, asking the same confirmation; after deleting the form returns to the list (or closes, for the event form and a custom map opened from the layers panel). Forms: own tracking device, watch token, watched device; app token (labelled **Revoke**); My maps map (own maps only); offline map; custom map / preset / named map; event. Chapters: `tracking`, `devices`, `account`, `my-maps`, `offline`, `custom-maps`, `events`. Screenshots of those forms' footers are out of date.
