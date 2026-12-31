# UI conventions

Conventions for react-bootstrap UI so new code looks like the rest of the app.
Derived from how the codebase already uses these components, not invented.

Covered here: [button variants](#button-variants),
[single vs. multiple selection](#single-vs-multiple-selection),
[tokens](#tokens-come-from-bootstrap), [icon sizes](#icon-sizes),
[touch targets](#touch-targets-and-the-marker-primitive),
[where a hint goes](#where-a-hint-goes),
[spacing](#spacing-the-container-decides), [modal footers](#modal-footers),
[ellipsis in labels](#ellipsis-in-labels),
[external links](#external-links),
[surfaces over the map](#surfaces-over-the-map),
[toolbar outlines](#toolbar-outlines).

## Button variants

`variant` encodes the button's **role**, not its color or its surface. The same
role gets the same variant whether the button sits in a modal, a side panel, or
a floating toolbar over the map.

| Role                 | Variant           | Use for                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Dismiss**          | `dark`            | The close / cancel / hide button — the one with `<FaTimes />` that closes a modal (`onClick={close}`, often `+ <kbd>Esc</kbd>`) or dismisses a map-overlay toolbar (`setActiveModal(null)`, `selectFeature(null)`, …). This is what makes the close button read as "the X". A floating panel that only closes — the Map layers panel, a toast — takes Bootstrap's `CloseButton` in its corner instead. |
| **Primary action**   | `primary`         | The one main confirm / submit / CTA of a form or footer. At most one prominent per surface (e.g. a `type="submit"` Save).                                                                                                                                                                                                                                                                              |
| **Neutral action**   | `secondary`       | Everything else: secondary actions, `Dropdown.Toggle`, action buttons in selection/drawing toolbars, the default for `ResponsiveActions`. When in doubt, this is the default.                                                                                                                                                                                                                          |
| **Destructive**      | `danger`          | Delete / Remove / Cancel-download and other irreversible actions. **Solid, not `outline-danger`.** Also turns the packed `ResponsiveActions` dropdown item red.                                                                                                                                                                                                                                        |
| **Toggle**           | `outline-primary` | `ToggleButton` / `ToggleButtonGroup` members — bootstrap fills them solid-primary when checked. For a lone `active`-driven toggle button, use `primary` when active and `outline-primary` when not.                                                                                                                                                                                                    |
| **Upsell / notice**  | `warning`         | Premium prompts, support/donate CTAs, attention notices. Keep rare — it's an attention color.                                                                                                                                                                                                                                                                                                          |
| **Inline text link** | `link`            | A button that should read as a hyperlink: inside prose, in a dense row, or a footer entry that goes to another screen rather than acting on this one (see the offline-maps list's link to the browse cache).                                                                                                                                                                                           |

### Toggle state vs. pointer state

Toggling is signalled by the fill: `outline-primary` toggles fill solid primary
when on, `secondary` toggles go near-black (`.btn-secondary.active` in
`bootstrap-override.css`). For that to read at all, hover and focus must never
reach for the same fill — stock Bootstrap paints `:hover` and `:focus-visible`
with exactly the `.active` colors, which makes an off-but-hovered button
indistinguishable from an on one (and leaves a tapped button looking on until
the touch device drops its emulated hover). `bootstrap-override.css` therefore
splits the two channels:

- **off + hover/focus** → a subtle tint (`--bs-*-bg-subtle`), never the fill.
- **on + hover** → the fill, darkened one step, so a toggled button still reacts.
- Focus rings and `:active` press feedback are left to Bootstrap.

Use `:focus-visible`, not `:focus`, in any button-state CSS: `:focus` sticks
after a click or tap and repaints the button long after the pointer has left.

Since color is the only cue, a lone `active`-driven toggle also gets
`aria-pressed` (react-bootstrap's `active` prop only adds the class) — see the
tool pill in `ToolMenu`.

## Single vs. multiple selection

Whether toggle buttons are **joined** or **separated** is what tells the user how
many of them can be on, so it follows the selection, never the layout:

- **Single selection** — a joined `<ButtonGroup>` of `type="radio"`
  `ToggleButton`s. The shared borders say "exactly one of these".
- **Multiple selection** — separate `type="checkbox"` `ToggleButton`s in a
  `d-flex flex-wrap gap-2`, each independently rounded (see
  `ExportablesSelector`). The gaps say "each of these on its own".
  Never give a `ToggleButtonGroup` gaps instead: its `.btn-group` seam rule
  (`margin-left: calc(-1 * border-width)`) still applies, so every toggle but
  the first sits 1px closer than the gap, and 1px left of anything else on a
  wrapped row.

**Inside an `InputGroup`, use plain `<Button active>`s instead** — the pair that
precedes the WebP quality, say. A `ToggleButton` renders a hidden `btn-check`
`<input>` before its label, and the input group's seam rules key off
`:first-child`, so that hidden input takes the left rounding off the button
beside it. The input group joins its children itself, so nothing is lost.
Both take `outline-primary` with `active` doing the work, as a `ToggleButton`
group does — **not** the lone toggle's `primary`-when-active rule, whose
`--bs-btn-active-bg` is a step darker and reads as a second kind of "selected"
beside the group next to it.

### When a joined group doesn't fit

`.btn-group` is `flex-wrap: nowrap`, so a group too wide for its container makes
each button wrap its own label instead — two ragged lines of text inside a box
sized for one. Two ways out, and the label lengths decide which:

- **A few options** → keep it joined and stack it: use `FitButtonGroup` /
  `FitToggleButtonGroup` (`@shared/components/FitButtonGroup`, over
  `useButtonGroupFit`) for every joined group that is a form field on its own
  line. Leave plain `ButtonGroup` to toolbars, where a group shares its row and
  stacking would break it. It measures what one row would need against what the line
  offers, so a group stacks exactly when it has to — which a breakpoint cannot
  tell, since the label lengths change with the language and the room with the
  surface. The group has to be alone on its line and its parent a block.
  `.btn-group-vertical` carries its own seam rules, so the joining, the corner
  rounding and the collapsed borders all stay right, and every option stays
  visible. Don't reach for the `flex-column` utilities instead — they flip the
  axis but leave `.btn-group`'s horizontal seam rules in place, which staggers
  the buttons by a pixel and rounds the wrong corners.
- **Many or long options** → it was the wrong control. Use a `Form.Select`
  (a bare `<option value="" />` for "none"), which is a single-choice idiom too,
  so the rule above still holds.

Nothing here wraps a joined group into rows: Bootstrap rounds corners per group,
not per row, so every wrapped row after the first comes out square-cornered.

`MapAreaToggle` takes a third route — `fm-ellipsis` on each button, so where the
room runs out the two options truncate instead of pushing the surface wider. It
reads well because there are exactly two of them and each stays recognizable
clipped. Treat it as the exception: it costs label text, and with more options,
or options that differ only near the end, it stops being readable.

A joined group is `inline-flex`, so it takes its content's width and no more —
which is what a group of short options (`1×`, `2×`, `4×`) should do. Don't add
`d-flex` to stretch one across the surface by hand: `.btn-group > .btn` is
`flex: 1 1 auto`, so that stretches every option too, and a two-character label
in a full-width button reads as a mistake. A `<Form.Label>` above a group needs
`d-block` of its own, since `label` is `inline-block` and the group doesn't
force the break.

### Nearly filling the line is worse than filling it

Between "fits" and "doesn't fit" there is a band where a group leaves a sliver
of its line empty, and that sliver reads as a misalignment against the
full-width fields above and below rather than as a deliberate width. So
`useButtonGroupFit` gives a group **the whole line once it wants 85% of it**,
and every option widens alike. Three outcomes, all from one measurement per
render: room to spare → its own width; nearly filling → `d-flex`; no longer
fitting → stacked, and `d-flex` too, since `.btn-group-vertical > .btn` is
already `width: 100%`.

Neither reading depends on the outcome — the measuring classes force
`max-content` and `width: auto` — so a group can't chase itself across the
threshold. The 85% is what separates a group that nearly fills its modal from
one of two short options, which lands nowhere near it.

**This is about joined groups, not about controls in general.** A number input's
content is bounded, so its natural width is a width it can actually justify:
give it `calc(<digits>ch + 3rem)` — the digits in the control's own font, plus
the padding, border and spinner — and never `size`, which the HTML spec defines
only for the text-ish input types and which browsers ignore on `type="number"`.
Inside an `.input-group` that needs `flex-grow-0` beside it (the group grows its
control) and `min-width: 0` (`index.css` floors one at 100px), and the group
itself needs `d-inline-flex w-auto` or it stays a block-level flex box filling
the line.

Two short fields side by side are the other case where filling wins: with
natural widths, unequal label lengths leave a gap after the shorter field. Give
them a `<Row className="align-items-end gx-*">` of `<Col xs={12} sm={6}>`
instead — equal halves, stacking on a phone, and end-aligned because the longer
label wraps to two lines (see `CustomMapForm`'s zoom fields,
`BrowseCacheSettings`). The `gx-*` is not optional: a `Row`'s own gutter is
`1.5rem`, wider than any `gap-*` the rest of the form is spaced by, so it has to
be set to whichever step its neighbours use.

## Unsaved input

A modal is the `Modal` from `@shared/components/Modal.js`, not react-bootstrap's:
its ×, Escape and backdrop ask before losing a form being edited, as
`FmDismissButton` does for Cancel. Its `Header`, `Body` and `Footer` are
react-bootstrap's own. Biome's `noRestrictedImports` refuses react-bootstrap's
`Modal` except in `Modal.tsx`, `ModalProvider.tsx` (the question itself) and
`FmModalFooter.tsx`. A form says it holds such input with `useDirtyForm(dirty)`
(or `useDirtySince(value)` against its first render); any other way away from
it that the user takes — a link, a shortcut, a button that replaces the view —
goes through `askBeforeClosing`.

## Toolbar labels and folding

A `Toolbar` or `FloatingWindowControls` row fits itself (`FitScope`): while its
content is wider than the room, it hides labels and folds actions into the ⋮,
lowest priority first, and brings them back as room returns. In such a row a
label takes `priority` (`LongPressTooltip`, `SelectDropdown`, `SliderDropdown`,
or `useFitCollapsed` for a piece of text of its own) and an `Action` takes
`foldPriority` and `labelPriority`;
a higher number stays longer, and at equal priority a label goes before an
action folds. No priority means tooltip-only for a label and never folding for
an action; `showFrom="never"` keeps an action in the ⋮. The tool's own name
uses 5, so 4 and below give way first. A `breakpoint` given with a `priority`
is a floor: below it the label stays hidden even where it would fit, as the
tool's name does below `sm`. Outside such a row — modals, panels,
lists — a `LongPressTooltip`'s `breakpoint` and an `Action`'s `showFrom` apply
instead, against the screen's width.

## Modal footers

A footer's buttons sit in a `flex-wrap: wrap` row, so on a phone — and in a
confirm dialog, which is narrow whatever the screen — the last one drops to a
line of its own and sits there right-aligned, reading as a bug rather than as a
layout. Every modal footer is an `FmModalFooter`, which measures the row and
drops labels to their `LongPressTooltip`s one priority at a time, only as far
as the row needs:

1. `FmDismissButton` first — `dark` + `<FaTimes />` + last position already
   name it.
2. Then each `FmFooterButton` (and `ResetToDefaultsButton`, built on it) by its
   `priority`: 0 by default, 1 for a `primary` button. Raise it on the button
   that matters most in its footer when that isn't the `primary` one — the Map
   manager's New custom map, say.

So a footer button is an `FmFooterButton` with `icon` and `label` (and `kbd`
for an `Enter` chip), never a `<Button>` with the icon written inside it. A
button with no icon, a split or dropdown button, or a `link` button has nothing
to collapse to and stays a plain one; if those alone overflow, the row wraps.

The measured rows show every collapsible label, so what it reads never depends
on what it decides. A `w-100` child — a summary line above the buttons — is a
row of its own and is left out of the measurement. The `kbd` chips cost nothing
to leave in: they are already hidden outside `(hover: hover) and (pointer: fine)`
(`bootstrap-override.css`).

The action row on top of a docked panel (object, lookup, OSM note) is a plain
`ButtonToolbar` instead: it wraps and keeps every label, as its menus' glyphs
don't say what they hold.

## Ellipsis in labels

A label ends in `…` only when the choice that follows completes it: "Open in…"
(which app), "Add overlay…" (which layer), "Choose icon…" (which icon). Opening
a dialog is not such a choice — "Save as custom map", like the main-menu items
that open modals, takes none. Progress messages ("Loading…") are a separate use
and keep it.

## External links

A link out of the app opens in a new tab — `target="_blank"` — so the map, its
tools and whatever is drawn stay where they were. A named target (`"wikipedia"`,
`"license"`) is the variant for a link opened again and again, which then reuses
its one tab. Two kinds stay in the window: links within the app (`#show=…`,
`#layers=…`) and hand-offs to another app (`intent:`, `geo:`), which leave
nothing behind to lose.

**Every link with a `target` is marked** by a small, muted square-with-arrow
after its text, so a link without one reads as staying in the app. The mark
comes from one rule in `index.css`, not from the call site — don't add a
`FaExternalLinkAlt` by hand. It holds in dense places too (a tags table, the
"Open in" menu): marking only some links would make the rest look internal.
Consequences:

- **`target` means "leaves the app".** A link handled in place (`#show=…`, a
  `?document=` attribution) must not carry one, even with a `preventDefault`
  click handler, or it is marked.
- **In a menu row the mark follows the `MenuLabel`**, outside its ellipsis;
  everything after the label is reordered behind the mark.
- **A link that is a lone `<img>`** (a store badge, the MapTiler watermark) is
  skipped by the rule itself. Any other picture or card link (the social icons,
  an ad) opts out with `fm-no-ext` on itself or an ancestor.

Whether it looks like a link or a button follows where it sits, not where it
goes. In running text, a label or a title it is a link; as the action of a
surface — a toast's action row, a modal footer — it is a `<Button href>`, which
renders an `<a>` and so still opens in a new tab on a middle click.

## Tokens come from Bootstrap

**A utility class before a CSS rule.** Spacing (negative margins included —
`$enable-negative-margins` is on), borders, radius, colour, display and flex
belong on the element as Bootstrap utilities, where they can be read without
opening a stylesheet. A rule in a module or `index.css` is for what no utility
can say — a `:has()` or `:hover` state, a component's own size — and is then
written in Bootstrap's variables (`--bs-*`) or the tokens below, never in
literals. When a change touches a custom rule a utility now covers, replace it.

Bootstrap keeps its scales in Sass, and the app's own rules are plain CSS, so
`index.scss` **republishes them as custom properties** rather than letting a
literal be re-typed into a rule. Nothing in `index.css` or a component's CSS
should carry a spacing or size number that Bootstrap already has a name for.

| Token                  | Derived from                | Is                                                                                   |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------ |
| `--fm-space-0…5`       | `$spacers`, key for key     | `--fm-space-2` is what `.p-2` / `.gap-2` use                                         |
| `--fm-shadow-1` / `-2` | blur off `$spacers` 1 and 2 | what lifts a thing off the map: toolbars, then the floating panels dragged over them |

The two shadows are the app's own rather than Bootstrap's `.shadow`, which drops
its shadow _below_ the box — right for a card on a page, wrong over a map, where
a panel is a loose sheet and its top edge has to lift too. So they spread evenly
and differ only in blur.

Restyle a Bootstrap component through **its own** custom properties, not by
overriding the property it computes — the coarse-pointer menu row sets
`--bs-dropdown-item-padding-y` rather than a `padding`. Derive rather than
measure where the value is implied by another: a toolbar's hit area is its own
height less its own padding.

An outright constant is fair only where nothing implies it: `.fm-icon-wordmark`'s
`400%`, which is what a logotype in a square 24×24 viewBox needs to read as a
word.

## Icon sizes

A react-icons glyph is `1em` of the element it sits in, so **an icon's size is a
font size**. A `.btn`'s icon therefore comes out at 1rem, while a bare glyph
beside the button takes whatever the surrounding text is — which is how a toolbar
ends up reading as two sizes.

Three steps are the only sizes an icon takes, and all three are Bootstrap's own
classes — the app has none of its own here:

| Class   | Is        | Use for                                                                                                                                |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `small` | `0.875em` | A mark subordinate to the text it annotates, or one inside a `btn-sm`. Relative, so it stays proportional wherever it lands.           |
| `fs-6`  | `1rem`    | **The default.** What a `.btn`'s own icon comes out at, and so what a mark in a menu row — where everything is text-sized — has to be. |
| `fs-5`  | `1.25rem` | A glyph that is the whole control and has nothing to match — the social links in the main menu. Rare.                                  |

`fs-*` carries `!important`, so a container cannot resize the marks inside it
from CSS. Resize them where they are made instead — a different `size` on the
`GlyphMarker`, or none at all where the mark should take its container's font
size, which is what a bare glyph in a heading already does.

### One size in a toolbar, and room instead of size

A bare glyph in a toolbar takes `fs-6` — **the same size as the icon in the
button beside it**. It's tempting to size it up, since a button's box and padding
give its icon a presence a lone glyph has none of; don't. Two glyphs at two sizes
a few pixels apart read as a mistake, not as a hierarchy.

What the mark gets instead of size is **room**: the hit area below, of which it
keeps a step as visible air. That is what makes it hold its own next to a button.

Don't write a one-off `fontSize` or `size={…}` for an icon, or reach for a step
outside the three above. Two documented exceptions:

- **`fm-icon-wordmark`** — a logotype drawn as an icon (the Garmin mark) is a
  word, not a glyph, and needs the width of one; a negative block margin in the
  scaled `em` gives back the empty box so the row's height is unchanged.
- **Components that size themselves in pixels** — `Rating`,
  `Azimuth`. Name the constant and tie it to a step (see `GalleryViewerModal`),
  and give an interactive one at least 24px.

## Touch targets and the marker primitive

A glyph carries about 16px of ink. WCAG 2.2 SC 2.5.8 asks for 24×24 CSS px — so a
bare glyph that means something is a target a fingertip cannot reliably land on.
That matters more here than usual: `LongPressTooltip` is the only way these marks
say what they mean on touch, so a target the finger misses removes the
explanation entirely, and for an acting mark the action with it.

**`GlyphMarker`** is the one place that decides all of it — the glyph's size, the
hit area, and pointer events inside a disabled container (a disabled control takes
pointer events away from its content, and the mark is often what says _why_ it is
disabled). `OfflineBadge`, `PremiumGem`, `ExperimentalFunction`, `StatusIcon` /
`UnsavedWarningIcon`, `CountryFlag` and `MapSwitchButton`'s layer badges are all
thin wrappers over it. A new mark should be one too, not another hand-rolled
`LongPressTooltip` + `<span>`.

Being one place is also what lets a mark know where it is. `LongPressTooltip`
marks its own body with a context, and a `GlyphMarker` that finds itself in one
renders the glyph alone — no hit area, no second tooltip. So a mark can go in a
tooltip's label without the call site deciding anything: the same
`<OfflineBadge>` or `<CountryFlag>` reads as a mark in a menu row and as a plain
glyph in the tooltip beside it.

### The hit area is invisible

`.fm-marker-target` is one rule: a step of inline padding each side, and a step
of block padding given straight back as margin. **24×32**, the same box the
tool's own head gets from `px-1 py-2 my-n2` — that head is the shape to match.

Not a step more. `py-3` would make it 48px tall, which is taller than a toolbar's
own content box: the overspill lands on the map, so a tap meant for the map hits
the mark instead.

Being real padding rather than an overlay, two marks side by side **tile** — one
can never swallow the other's taps or its tooltip. Where the container already
puts a step between its children, the first of two marks swallows that gap with a
trailing negative margin, so the pair doesn't end up a step _plus_ a gap _plus_ a
step apart. Every mark keeps the same 24px box that way, and the two boxes meet
edge to edge; dropping the second mark's leading padding instead would close the
same distance but leave it 20px wide against its neighbour's 24.

It hangs off the first mark rather than pulling the second one back because these
containers wrap. At a line break the margin then lands at a line end, where it
only frees up slack; on the second mark it would push it out past the content
edge, on a line where there is no gap to cancel in the first place.

The containers that qualify are the toolbars, a menu row and a button, which set
their gap in CSS, and anything carrying `gap-1` or `gap-2`. A two-step gap — a
menu row's and a button's, Bootstrap's icon-to-text `me-2` — has room for a step
of the mark's own, so where the row doesn't wrap a mark that follows something
reaches one step back into the gap, and what is left to cancel between two marks
is one step, as in a one-step container. A wrapping `gap-2` row can't reach (a
mark starting a line would hang past the edge), so the first of two marks
cancels two steps there. A container with no gap at all needs nothing: two marks
already tile there.

**The two axes cost differently.** Block padding is free — that direction is the
line's own leading, dead space, and it is given straight back as margin so
nothing moves. Inline padding is not: it is real width, so a mark _does_ push its
neighbours a step apart. That is the deal, and it is why the step is one unit and
not two — grow it further and the row visibly reshuffles. Reaching instead of
pushing (padding plus a negative margin) is available where the surrounding text
already supplies the space, but it needs `position-relative` to beat the text
that follows, and it must never reach over another mark.

**A mark brings its own step and no more.** Anything wider is the call site's or
the container's to say — a `gap`, or an `ms-1` where running text wants more air
than the step (see `ElevationValue`). The mark carries no inline _margin_, so a
margin utility on it composes normally, and its own step is padding rather than
margin so the room is room a finger can use.

### The glyph's box

A bare mark's box is `.fm-glyph` — `inline-block` plus `line-height: 0` — and
that is load bearing. The glyph then sits in an ordinary line box, so the mark's
baseline is that line box's, which is the glyph's bottom edge: exactly where an
`<svg>` in the surrounding text sits. **Don't reach for a flex box here.** With
nothing in it that has a baseline of its own it synthesizes one from its own
border box, which the padding has just moved, and the mark rides that much above
the line it annotates. `align-items: baseline` is supposed to fix that and doesn't
reliably, since a replaced item has no baseline either.

### Everything else is a Bootstrap utility

There is no class for "a toolbar head" or "a bare readout in a toolbar" — those
were custom classes hiding three Bootstrap utilities and a `:has()` rule that
guessed what the call site already knew. Write it out instead, where it can be
read without opening a stylesheet:

| Wanted                                                  | Written                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A toolbar head (icon + name, its own long-press target) | `align-self-center d-inline-flex align-items-center gap-2 px-1 py-2 my-n2`                                                                                                                                                                                                          |
| The same, where the icon is itself a button             | drop `px-1 py-2 my-n2` — the button is the target and sits where a button sits                                                                                                                                                                                                      |
| A bare readout or hint in a toolbar                     | `px-1`, or `ps-1` where a mark follows — a toolbar gives its marks a margin of their own                                                                                                                                                                                            |
| A taller target on a phrase in prose                    | `py-2` — vertical padding on an inline box doesn't move the line                                                                                                                                                                                                                    |
| A target on a standalone icon link                      | `p-2 m-n2`, with the row's `gap-3` so the targets meet rather than overlap                                                                                                                                                                                                          |
| A mark where the sentence already puts a space after it | `me-n1 position-relative` — reach over that space instead of adding a second one. `position-relative` is the point: inline content that follows paints over an in-flow box, so without it the gap looks right but answers to the sentence rather than to the mark (see `UserChip`). |

## Where a hint goes

A sentence explaining a setting goes behind a `HintMark` — the `?` beside the
control — not into a `Form.Text` under it. A panel of eight settings each
carrying its own paragraph is a wall of prose: the labels stop standing out, and
the footer gets pushed off a phone screen. The `?` sits **inside** the
`<Form.Label>`, like any other mark; beside a `Form.Check` it goes outside the
`<label>`, in a bare `d-flex` row, or tapping the explanation would toggle the
setting. No `gap` on that row — the mark brings its own step, and a gap on top
of it reads as a mark that has drifted away from what it explains.

`Form.Text` stays for what a `?` would hide at the moment it is needed:

- **Conditional or state text** — why a control is disabled, what the current
  filter excludes, a warning about what won't be exported.
- **A consequence at the point of entry** — what happens to the email address
  being typed into the field above it.
- **A reference consulted while typing** — the placeholder keys a label may
  carry. A tooltip closes as soon as the field is touched.
- **A description of the current value**, which changes with the selection — a
  licence's terms, not a fixed explanation of the picker.

## Spacing: the container decides

**One spacing decision per container, never a margin per child.** A toolbar whose
children each carry their own `ms-1` cannot keep an even rhythm, and a mark
inserted between two buttons lands wherever its own class puts it.

These containers own the gap; nothing inside them carries a margin:

| Container                        | Gap        | Where                                                                                                                                                 |
| -------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.fm-toolbar`                    | `0.25rem`  | `index.css`                                                                                                                                           |
| `.btn-toolbar`                   | `0.25rem`  | `bootstrap-override.css` — a `gap-*` utility overrides it where a toolbar wants more air (see `Toast`)                                                |
| `.dropdown-item`                 | `0.25rem`  | `bootstrap-override.css`; a one-line flex row, its label text in a `MenuLabel` so that it, and only it, ends in an ellipsis where the row doesn't fit |
| `ResponsiveActions`              | `gap` prop | its own `d-inline-flex`                                                                                                                               |
| A button row in a floating panel | `gap-1`    | the panel's header, toolbar and footer rows (`MapLayersPanel`) — a panel over the map takes the toolbars' rhythm, not a modal's                       |

The gap between buttons follows the **surface**: whatever floats over the map
(toolbars, the Map layers panel) spaces its buttons by `0.25rem`; modals and
their forms keep Bootstrap's roomier `0.5rem` (`.modal-footer`, `gap-2`). Groups
within a row are set apart by structure — `ms-auto`, or a toolbar of their own
— never by a wider gap between every button.

**One gap vocabulary: Bootstrap's `gap-*` utilities.** The project's own
`f-gap-1` / `f-gap-2` are gone; don't reintroduce a parallel set.

Margins on children survive in one place, and it is a different thing: content
appended to **inline running text** — inside a `Form.Label`, a `Form.Check` label,
a `ToggleButton`'s own caption, a sentence — is part of that text, not a control
in a row of controls, and is separated by `ms-1` (or a plain space). Making every
`.btn` and `.form-label` a flex container to avoid that would cost more than it
buys.

That includes a `GlyphMarker`: it carries no inline _margin_ of its own, so a
margin utility on it composes normally with its step of padding.

A component that renders a row appearing in several kinds of container lays that
row out itself rather than trusting whichever it lands in — see `MapLayerItem`,
which shows up in a menu item, in a `<select>`-like toggle, and in plain form
text.

### Separating inline facts

Two separators are in use, and they are not interchangeable:

- **`·` (middot) is the default** — short peers on one line: `label: value`
  runs, a count appended to a button, two clauses of one hint.
- **`｜` (U+FF5C, fullwidth) is for a dense strip** of independent facts or
  control groups that wraps across lines, where a middot is too light to find the
  boundary — the gallery viewer's footer, the offline-export summary. It is a CJK
  form, picked for its height and its own side-bearings; ASCII `|` is too short.

Spacing follows the rule above: the container decides. In running text the
separator carries its own spaces (`{' ｜ '}`, `{' · '}`); as an element of a flex
row that owns a `gap` it is bare (`<div>｜</div>`), where spaces would double the
gap. Don't mix the two separators in one line.

This is about UI text. What an export writes into a file (`geojsonToKml`,
`gpxExportProcessorHandler`) answers to that format, not to this.

## Surfaces over the map

Everything that floats over the map — toolbars, the Map layers panel, floating
windows such as the panorama — is one surface: `--fm-frosted-bg` over a 6px
backdrop blur, from the `.fm-frosted` rule in `index.css`. `.fm-toolbar` takes
it on its own; any other panel adds `fm-frosted` and a transparent background of
its own (a `Card` paints one). Modals keep Bootstrap's opaque body background.

The blur sits on a `::before`, not on the box: `backdrop-filter` makes its
element the containing block of the `position: fixed` dropdowns inside, which
then position against the panel instead of the viewport. So the box needs `position` other than `static`, and nothing
else on it may use `::before`. A surface that covers the whole screen drops the
blur, which there is pure cost (see `FloatingWindow`'s fullscreen rule).

## The docked panel

`DockPanel` (`src/shared/components/DockPanel.tsx`) is where a selected thing's
details go when they outgrow a toast: a react-bootstrap `Offcanvas` without a
backdrop or focus trap, docked on the right, or over the lower half of the screen
below `md`. Events, objects (POIs), search results, OSM notes, a changeset
inspection and Wikipedia articles have one — the selections `hasPanel` lists, an
inspection counting as one — each in the URL as `panel=` (`panelParam.ts`).

- **The map runs under it; the controls make room.** While it is in, `body` has
  `fm-docked-end` or `fm-docked-bottom` and `--fm-dock-size`, which inset the
  header, the bottom controls and the toasts — never the map, which would
  re-render and move under the user. The ad has a row of its own, so it doesn't
  jump about as the narrowed header wraps.
- **The thing stays in view.** `keepVisible` names the point it is about; once the
  panel is in, `panToUncovered` moves the map if the panel would hide it.
- **It holds everything the selection offers.** Title, actions and details are in
  the panel, with no selection toolbar beside it. Escape stays the app's: it
  deselects, and the panel slides out with the content it had.
- **One at a time**, hidden during a picking mode. Each panel is a selection's,
  and there is one selection: a changeset inspection counts as one, so starting
  it deselects one with a panel (`hasPanel`), and selecting one ends it. A tool's
  own (a drawn line, a route point) has no panel and runs beside it.

## Toolbar outlines

Several toolbars share the top of the screen at once, so an outline on one says
what it is, not merely that it is there. Two exist, both 2px with
`outline-offset: -1px`, and no third should be added lightly:

- **Blue** (`fm-toolbar-selection`) — a selection toolbar: it acts on the feature
  that is selected.
- **Green** (`fm-toolbar-map-click`, bootstrap's `success`) — the toolbar of the tool taking clicks on
  the map, so a click is no longer selecting features. Carried only while the
  tool actually owns the clicks: a picking mode (home location, photo position,
  export area) masks it, and the outline goes with it.

### Notes & accepted exceptions

- **`dark` means dismiss, not "on the map".** Action buttons that happen to sit
  in a map-overlay toolbar (e.g. the drawing selection toolbars) are `secondary`;
  only the toolbar's close/hide button is `dark`.
- **`outline-*` is for toggles**, not for "a quieter button". A quieter button is
  `secondary`. The toggle pattern is `isSelected ? 'secondary' : 'outline-secondary'`
  (see `IconPicker`) or `outline-primary` on `ToggleButton` groups.
- **Avoid `success` / `info` / `light` for buttons.** They exist as a couple of
  deliberate one-offs (e.g. the green "add shading" dropdown, the
  input-like key field in `ShortcutRecorder`); don't reach for them for ordinary
  actions. `success` / `info` are fine on `<Alert>`.
- A `dark` button is occasionally used for a non-dismiss navigation that visually
  belongs next to the close button (e.g. "go to watched devices" in a form
  footer). Treat that as the rare exception, not the rule.
