# Events: UX plan

Where the events feature (branch `events`, both repos) is heading, implemented
step by step. Tick a step when it lands; the description of what the code does
now lives in `src/static/llms-photos-maps.md`.

## Model

An event stands on its own: an id, an owner, a title, a description, a start
and optional end time and a start point (required — it places and filters the
event). Every event is public.

- **Linked map, optional.** An event may link one of its owner's own maps (not
  one they merely write). A map can be linked by any number of events — the
  same route on several dates. Deleting the map unlinks it and keeps the event.
  Maps are readable by their link as they always are; an event grants nothing.
- **Or a map of its own** (`map.forEvent`, the API's `routers/maps/eventMap.ts`):
  saved from the event form's current content by whoever enters or edits the
  event, an eventManager for an organizer included. It is not in My maps, is
  written by whoever may write the event (content only: it carries the event's
  title), is linked by that one event, and goes with it or when it links another
  map; deleting it directly is refused.
- **Trip stats, a snapshot.** The transport kinds it suits (any number), length,
  duration, ascent and descent are the event's own fields, for showing and for
  filtering on the server. Choosing the linked map computes them in the browser
  from it — the saved route's chosen alternative and its transport's kind, or
  the drawn lines' length where there is no route — filling only what is still
  empty; the owner may type them by hand.
- **Who it suits.** Difficulty (easy / moderate / demanding / expert), dogs
  (welcome / not allowed) and children (suitable / not), each optional. Children
  rather than a minimum age: an age is a rule the organizer would have to
  enforce; a hard limit goes in the description.

## Flow

### 1. Discover — the Events layer

- Markers at start points, the title in a tooltip; clustered when zoomed out.
- Upcoming events by default (from today); the past only through the filter.
- Toolbar: _Events_ · **Filter** · **New event** · close; hidden while the
  selected event's map is loaded.
  - Filter dialog: date range, transport, difficulty, dogs, children, length,
    duration and ascent ranges; **Near** a place within a radius; later _Who_ —
    Everyone / People I follow / Mine.
- In the Map layers panel the layer's row lists the events shown; picking one
  selects it.

### 2. Select an event

Halo on the marker, and the event's panel (`DockPanel`, see
[UI conventions](./ui-conventions.md)): docked on the right, or at the bottom of
a phone; the title, the actions, then the details (cover, dates, organizer, trip
stats, attributes, linked map, description). Clicking another marker swaps its
content in place. Its actions:

- **Interested** and **Going** with their counts.
- **Open in new tab** — the linked map as a full app of its own: profile,
  colorizing, export, editing as a copy. The user's own map stays untouched in
  the first tab.
- **⋮ Load here** — loads the linked map into the user's own, asking to append
  or replace as My maps' Load does. The layer stays on and the event selected;
  **Back to events** disconnects and clears the map.
- **Edit** and **Delete** for the owner.
- Both open actions sit beside the linked map's name in the details, not
  among the actions; neither without a linked map.

### 3. Create and edit

An event form (dialog): title, description, start and end; the linked map (one
of the owner's maps), whose choosing fills the title, start, transports and
stats that are still empty; the start point — one coordinate field as the gallery's, with
**Set the location** picking it on the map while the dialog hides; the trip
stats. Reached from the events toolbar (**New event**), from a map's
menu in My maps (**New event**, the map linked and its stats filled), and
from the selection toolbar (**Edit**).

### 4. Participants, discussion, notifications

- **Interested** / **Going**, one of them per user, toggled from the event;
  both counted in its details, with the names of who is going and who is
  interested.
- Until there is a thread, the description carries a way to reach the
  organizer; the form asks for it.
- A discussion thread per event, for logged-in users, in the event's panel.
- Email to whoever is involved — the organizer and those interested or going —
  about what concerns them; opted out of in the account like the photo emails.
  The organizer may show their email on the event.
- Later: one-way follows, no approval; **Follow** on the organizer; the _People
  I follow_ filter.

## Steps

### Done

- [x] Standalone event model: API table and routes, the event form with stats
      from the linked map (or a new map from what is on screen) and **Set the
      location**, New event from the toolbar and My maps, Edit / Delete, **Open
      in new tab** with **Load here** behind its caret.
- [x] Cover image: one per event, uploaded on its own
      (`PUT`/`DELETE /events/{id}/cover`, after the event's own save); the API
      writes a 1600 px and a 480 px WebP under `EVENT_COVERS_DIRECTORY`, named
      by a fresh short UUID so `/events/covers/{name}` is cached immutably, and
      the event keeps the name. Not a gallery photo — those are public,
      CC-licensed and placed — and never inline base64.
- [x] Near a place: the filter's **Near** — a place (the coordinate field, or
      **Set the location** with **My location** and **Home position** behind
      its caret) within a radius of 10–1000 km, typed or set on a slider of
      round values in the picking toolbar while the circle is drawn. The API
      takes `near=lat,lon&radius=km`, narrowing by a bounding box on the start
      point's index before the exact distance; the panel's list shows and sorts
      by the distance.
- [x] `#event=<id>` deep link: the selection is in the URL, and a link selects
      the event with the layer on.
- [x] Upcoming by default: without a start date the list asks only for events
      not yet ended, unless the end date lies in the past; a past event still
      opens by its link.

### Release 1

- [x] 1. **Interested / Going.** API: an `eventParticipant` table (event, user,
      status), `PUT`/`DELETE /events/{id}/participation`, the counts and the
      caller's own status on every event. Web: the two toggles with their
      counts in the event's panel; pressing the active one withdraws it, and
      a logged-out user is offered to log in.
- [x] 2. **Contact hint**: until there is a discussion, the form's
      description asks for a way to reach the organizer (phone, email, a chat
      group).
- [x] 3. **Texts in English and Slovak**: the events texts into the
      translation files; the other languages fall back to English.
- [x] 4. **Review** of the whole branch against `main`, both repos.
- [x] 5. **Release**: `EVENT_COVERS_DIRECTORY` in the production config; the
      "Load here, then reload" check; an announcement-log entry; merge to
      `main`, API first.

### Release 2

- [x] **The event's panel** in place of the toast and the selection toolbar:
      the actions and the details, docked over the map.
- [x] **Who is going**, listed in the panel. API:
      `GET /events/{id}/participants`, going first, each by when they said so.
      Web: loaded whenever the selected event is set or refreshed; the going
      and the interested under the details, as user chips.
- [x] **Discussion**, shared with the photo comments. API: an
      `eventComment` table; `src/comments.ts` lists, edits and deletes for it,
      `pictureComment` and `wikimediaComment` alike. Its author edits a comment
      within an hour (`editedAt`, shown as "edited"); its author, the owner
      (organizer or uploader) or a moderator (`eventManager`,
      `galleryModerator`) deletes it, leaving a placeholder with its time and
      `deletedBy` but no text or author. No edit history. Web: one
      `shared/components/CommentThread` in the gallery viewer and the event's
      panel, oldest first, posting for logged-in users. On an imported event
      it stays, for users among themselves; the event's one warning says the
      organizer doesn't read it. Reloaded with the event, not live.
- [x] **Imported events told apart**: `imported` on the event (a `sourceKey`,
      and an owner with no way to log in, so one handed to the club's real
      account is its own again); a warning under Interested/Going, and the
      filter's **Origin** with a hint (`imported=1|0`, `events-imported`).
- [x] **Email notifications** (API `notificationMail.ts`, `mailWatch.ts`,
      `routers/events/eventMail.ts`): a new comment to the organizer, the going
      and interested and earlier commenters; someone going to the organizer
      (one email each); a change of start, end or date-only, or the start point
      moving over 200 m, and the event's deletion to the organizer, going,
      interested and commenters. Never to who acted; only to a confirmed address; sent after
      the commit, one by one. The harvester's nightly re-post mails only a real
      change, and its deletions are mailed. `sendEventEmails` turns them off
      beside `sendGalleryEmails`, in the account's **Email notifications**.
      **Watch / unwatch**: `mailWatch` rows override who takes part, per event
      or photo — the bell by the thread, or the email's signed link
      (`#show=mail-watch/<token>`, `MAIL_TOKEN_SECRET`) and its one-click
      `List-Unsubscribe`. Commenting or joining again undoes a mute. The photo
      comment email follows the same rules.
- [x] **Saved filters and their emails**: a period from today
      (`events-within`); up to 20 named filters in the account (API
      `eventFilter`, `/event-filters`), picked in the Filter dialog and its
      caret, never with fixed dates; with **Email me**, events others add that
      match are mailed by `eventFilterMail.ts`, once each, batched per filter
      (10 quiet minutes, at most 2 hours): added since `matchSince`, or with a
      period, coming within it since the job last looked (`matchedUntil`,
      advanced from 7:00 local); the email's link stops that filter
      (`<user>.filter.<id>` tokens).
- [ ] **Manual chapter** on events, saved filters and their emails. Say that
      with a period each event is emailed once — when added within it, or
      later when its date comes within it — and that those already within it
      when the filter is saved are not.
- [ ] **Organizer's email on the event**, where the organizer agrees to it in
      the form — a contact beside the thread.
- [ ] Texts in the other languages (cs first).

### Later

- [ ] **Harvester** of club calendars (`freemap-v3-api/scripts/harvest-events.mjs`),
      on fm5 on a schedule. Per source one organizer account (KČT: one
      account for all its clubs, the club named in the description, until a
      club asks to manage its own); fetch only what robots.txt allows,
      politely, re-reading a page only when its list entry changes or it is
      two weeks old; one failing page is skipped, not the run. The
      description in the house style (bold labels, lists, **Zdroj:** last)
      but without the source's contacts — private people's names, phones and
      emails, also any sentence of a note giving one — linking the source
      page instead. Photon geocodes a place the source gives no coordinates
      for; an event without a usable place is skipped, and one matching a
      hand-entered event (within a day; within 10 km and half the title's
      words, or within 30 km and the same title, 60 km when the day,
      length and organizer are the same too) too. A source without
      a start time gives a **date-only** event. `sourceKey`
      (`<source>:<id there>`) upserts through `POST /events`. Events imported
      by hand carry `manual:<event id>`, so they count as imported, and the
      duplicate check takes them as hand-entered. The source is
      the master, so a re-harvest overwrites hand edits of what it supplies,
      keeping the owner, linked map and cover, and brings back
      one deleted here while the source still lists it. Every run posts
      every event; a complete one deletes the source's not yet started
      events (`GET /events/sources/{source}`, an eventManager's, no cap) it
      no longer lists, unless a quarter of them would
      go at once. An eventManager's app token with `events:write` posts each
      for the source's organizer account (`--create-organizer`, once).
      A parser reads every source; an LLM (Claude Haiku, `ANTHROPIC_API_KEY`)
      only the smallest part no parser reads reliably — for KST's yearbook
      PDF, where participants meet, as place and municipality in the
      nominative, matched strictly on Photon (the municipality by name, the
      place within 10 km by a word of its name, or a summit by its whole
      name), answers cached. No social networks — their terms forbid it.
  - [x] KČT parser, dry run to JSON.
  - [x] API: `dateOnly` and `sourceKey`; web: date-only events shown and
        entered.
  - [x] Web, before the first import — never limited silently by time, or a
        hidden event gets entered again: the layer loads all events matching
        the filter as summaries (`GET /events?summary=1`: no description,
        cover, organizer or counts; up to 10000), once per filter change,
        not per pan, the selected one fetched in full; a filter set shows as
        the pressed **Filter** button, as the gallery's. The API's JSON is
        compressed: brotli, else gzip, in fm6's `backend.freemap.sk` vhost.
  - [x] Posting and deleting (`--post`), sources as modules in
        `scripts/event-sources/`.
  - [x] KST yearbook parser (`kst.mjs`, needs `pdftotext`), dry run. Each
        edition has an address of its own, taken from kst.sk's home page; one
        no longer linked is read from its downloaded copy.
  - [x] KST events with no meeting place in the yearbook: a summit walk at
        its summit (the only one so named, or the nearest within 30 km of
        the club's home, of any country), said so in the description; others
        skipped.
  - [x] The KČT and KST accounts, a full run, the nightly GitHub Action on the fm5
        runner.
  - [x] TTT, Hungary's long-distance hikes (`ttt.mjs`): the JSON API tturak.hu's
        own pages read (`hikeoccasion/list` returns every occasion since 2017
        whatever the dates, `hikeoccasion/{id}` the routes, organizer and
        coordinates, `hikeparams/all` the codes), no LLM; one event per
        occasion at its longest route's start, the routes listed, the
        occasion's day over a route time left on a day it moved from; in the
        nightly run. termeszetjaro.hu, the federation's,
        is behind a bot challenge and on Outdooractive's contract API: not used.
  - [x] DATAtourisme, France (`datatourisme.mjs`): its API (a free key,
        `DATATOURISME_API_KEY`), the `Rambling` events with a hiking word in
        the title or text (producers file lotos there too), one event per
        day it is held, none of a period over two days; credited to
        DATAtourisme, the producer and its update date (Licence Ouverte).
        Not data.gouv.fr's daily files: its robots.txt disallows them.
  - [x] DVV, Germany's walking days and guided hikes (`dvv.mjs`): its list of
        the next three months, one page of marked-up entries, no contacts
        taken; placed by the page's coordinates, else the start address on
        Photon within 15 km of the town, else at the town, said so. ÖVV,
        Austria's, disallows all in its robots.txt; IVV's own API is closed.
  - [x] South Tyrol (`suedtirol.mjs`): the Open Data Hub's tourism API (no
        key), the CC0 events with a hiking word in the title, one event per
        date; a standing offer (over three dates a week) skipped, a series
        posted six weeks ahead. Italy's federations give nothing: FIASP
        disallows all, CAI's central calendar is empty, FIE lists news.
  - [x] KST regions' calendars (`kstRegions.mjs`), each found where its
        publisher puts it and read whole by the LLM (`calendarEvents`,
        Claude Opus 5.5, cached by the text): yearly PDFs' `pdftotext
        -layout` text (Malé Karpaty through kbtbratislava.sk's media API,
        the file renamed each upload, its two-pages-to-a-sheet read half by
        half; Trenčín from ksttn.sk; Kysuce, Liptov, Žilina, Orava and
        Prievidza from kstturiec.sk's page of the kraj's calendars), Turiec's
        scanned PDF as page images (`pdftoppm`, too big to send whole), and
        web pages (Prešov's per year through its form; Košice, Stará Ľubovňa
        and Rožňava, found by its menu, read once for whatever years they hold,
        Rožňava's naming none told by its days falling on Saturdays, a line with
        today's date left out so the text changes only with the list).
        Placed within 100 km of the region, a namesake elsewhere refused; an
        event two regions list posted once; its copies of the yearbook's
        events give way to them (`defersTo`), as to those entered by hand.
        Nitra and Banská Bystrica kraj and most of the east publish none.
  - [x] DVL, Denmark's walks (`dvl.mjs`): every tour in one embedded array of
        `dvl.dk/ture/soeg`, the times and meeting place in each page's
        JSON-LD, no LLM; meetings, talks and courses left out. One without
        coordinates is placed only by a full address. Not `/api/`, which its
        robots.txt disallows.
  - [x] Naturfreunde, Austria's hikes (`naturfreunde.mjs`): the JSON search
        behind `naturfreunde.at/events`, one event per date, none over two
        days; a page each, 10 s apart as its robots.txt asks. A third have
        coordinates; for the others the LLM reads where the walk itself
        starts, not the pick-up in town (`meetingPlace`, `language: 'de'`),
        and `austrianPlace.mjs` finds it on Photon: names repeat all over
        Austria, so the nearest to the group's home is taken, its state known
        from the site's own tree of groups. Placed at the town or the summit
        only, the description says so.
  - [ ] Schweizer Wanderwege, Switzerland's guided hikes, the cantonal
        associations' included (`sww.mjs`): a paged list and a page each, 10 s
        apart, no LLM; placed at the start's pin, else the meeting point's,
        else the GPX's first point. The list orders hikes of one day anew for
        each page, so it is read until its whole count is found. **Off
        (`enabled: false`) until they agree** (asked 2026-12-19): the terms are silent about this site
        but forbid reuse of their wandernacht.ch.
  - [ ] Asked for permission on 2026-12-19, no parser yet: ADEPS's _points
        verts_, Wallonia (999 walks; CC BY 4.0 on odwb.be, whose robots.txt
        disallows `/api/`), wandel.be, Flanders (1,219, HTML, coordinates on
        the detail page), DNT, Norway (1,149 _fottur_, the JSON behind
        `dnt.no/aktivitetskalender`, places as text).
  - [ ] Not asked yet, their terms require it: Eifelverein (~1,000) and
        Schwarzwaldverein (~590, detail pages behind a bot check), Germany;
        KWbN, the Netherlands (625); LDWA, UK (286, OS grid references); HPS,
        Croatia (~95); FEEC, Catalonia. Terms silent: FederTrek, Italy (~80,
        coordinates at the town, some wrong), FLMP, Luxembourg (70–90 a year,
        JSON-LD), STF, Sweden (~150, no coordinates).
  - [ ] Needs a free key: the German tourist board's knowledge graph
        (open-data-germany.org; a licence per object), discover.swiss (the
        Swiss parks; check that its open part holds events).
  - [ ] Look again: Aragón's _andadas populares_ (fam.es, ~55 a year) from
        February, Bulgaria's BTS plan from January, Friluftsfrämjandet, Sweden,
        in March, Puglia's open data in spring.
  - Nothing usable (December 2026): Portugal, Andorra, Malta, Finland, the
        Baltics, Slovenia (8 hikes, no places), Serbia, Bosnia, North
        Macedonia, Montenegro, Albania, Kosovo, Greece, Cyprus, Moldova,
        Turkey, Ukraine, Ireland; Romania has only EKE Kolozsvár's monthly
        page, entered by hand. The Ramblers (UK) block robots.
  - [ ] PTTK, Poland's walks (`pttk.mjs`): its central calendar
        (`pttk.pl/imprezy`) is empty and its branches share no platform, so
        each is a `SITES` entry with a `list` of its own: Kraków Nowa Huta
        (a table and a page per coach trip), Kielce (Joomla iCagenda), Olsztyn
        (articles, weeks ahead; its yearly calendar names no start, so is
        skipped) and Słupsk (a yearly PDF, read whole by `calendarEvents`).
        The LLM reads where the walk itself starts, not the coach's stops, and
        about where that is, only to tell namesakes apart; `placeNear.mjs`,
        Austria's too, finds it. Leaders' names, phones and accounts are cut
        from the text before the LLM and from its answer. Some outings have a
        title alone until weeks before, shown at their summit.
  - [ ] More for Poland: look again in late January, as branches publish then
        (Świdnica had 83 rows in 2026; also Racibórz, Katowice, Rybnik, Tarnów),
        and in March (16 national parks share one events page,
        `<park>.gov.pl/wydarzenia`). To ask: Zabrze's branch (refuses the
        harvester, has GPX tracks), Wrocław's city calendar (116 guided walks
        in summer 2026), Kraków's _Nie siedź w domu_ (`kologrodzkie.pl`,
        robots.txt) and _Kraków na okrągło_ (over 250), EDK's Lenten night
        walks (`trasy.edk.org.pl`, 662 areas, its terms require consent) and
        orienteering.waw.pl. Single events are entered by hand.
- [x] **Colorize by** (`model/colorize.ts`): when (default — ended, happening,
      upcoming graded by how soon), mine and others, transport, length,
      duration, ascent, difficulty, dogs, children; a legend, the
      `eventsSettings` slice and `events-cb=`. Transport is also the marker's
      icon when an event names one.
- [ ] Marker clustering, once the markers get slow zoomed out.
- [ ] **Similar event** warning in the form: one within a few km on the same
      day, whatever the filter, linked.
- [ ] **Copy link** on the event.
- [ ] Follows and the _Who_ filter.
- [ ] **Blocking a user**: their comments hidden from the one who blocks
      them, and no commenting on or joining that user's events and photos. A
      `userBlock` table, checked in the comment and participation routes.
- [ ] **Live threads**, if discussions get busy (on an event's day): a
      "thread changed" message over SSE, the API's channel once the WebSocket
      goes.
- [ ] **Who sees the participants**: public to anyone who can open the event
      for now; once there are follows, narrow it to the people one follows,
      or as Facebook events do it.
- [x] Formatted description: Markdown, written with **Write / Preview** tabs
      and rendered by `shared/components/Markdown` from `marked`'s tokens into
      React elements — never HTML, so raw markup shows as text, images as
      links, and only http(s) links are links. Plain text reads as itself.
- [ ] Only if Markdown proves too hard for organizers: a WYSIWYG editor
      (Tiptap) reading and writing the same Markdown.
- [ ] If the new tab proves clumsy (phones): a read-only view drawing a linked
      map without loading it into the editors.
- [ ] **The list's 10000 cap.** `GET /events?summary=1` returns at most 10000,
      ordered by start, and the client isn't told — a filter reaching far into
      the past, or upcoming events past 10000, silently drop the latest (the
      default view, ending now onward, is ~2600 today). Then load by the map's
      view (`bbox`, which the API already takes), and move the list's search,
      sort and nearest-to-home server-side, as they now work over all events.
- [ ] **A page per public event** for crawlers (`sitemap-generator/`, see
      [`seo-prerender.md`](./seo-prerender.md)), as the POI pages are: title,
      dates, start place, description, `schema.org/Event` JSON-LD, linking the
      event selected. The generator reads events from the API or its database.
      `panel=event/<id>` can't be in the page's URL (nginx prerenders no query
      holding a `/`); the older `event=<id>`, still read, opens it.
- [ ] **Beyond trips**: any activity at a concrete place and time, indoor or
      static too (a fair, a talk, an ice rink's opening), but not a venue's
      programme (no theatre). An event category beside the transports (trip,
      march or race, gathering, culture, course or talk): a column, the form,
      the filter, a marker icon, harvesters guessing it from the title.
- [ ] **tristyri.sk**: a Slovak portal of races (~490) and users' group
      events (~270). Not harvested: an aggregator's own database, and its
      robots.txt says `ai-train=no, use=reference` and blocks AI crawlers.
      Ask them (`/kontakt/spolupraca/`) for a partnership or data exchange.
- [x] **Calendar**: the event panel's **Add to calendar** (a Google
      Calendar link, or the API's `GET /events/{id}/calendar.ics`), and a
      feed, `GET /events/calendar.ics` — the user's events (organized, going,
      interested) or a saved filter's, with a month of ended ones — taking an
      app token in `authToken` with the `events:calendar` scope, which admits
      nothing else; the toolbar's **Calendar subscription** creates one.
- [ ] **Series**: events grouped under one name (KRT+KRTKO, Vrchárska koruna
      Abova, a club's season), listed and filtered together.
- [ ] **Ride-sharing** to an event: offered and wanted seats, the
      participants in touch; needs moderation and privacy care.

New texts go into `src/features/events/translations/`, in English and Slovak;
the other languages fall back to English until Release 2.
