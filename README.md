# Curacity Hotel–Publisher Topic Matching Game

A creator-first hotel topic discovery prototype. The homepage opens as a Condé Nast Traveler content creator, with a featured next opportunity, hotel topics, and a shortlist preview. Creators can enter the same opportunity set in three ways: swipe through all hotel topics, browse hotels on a regional map, or choose a topic. Decisions and the shortlist carry across paths, so switching paths never repeats a reviewed card. Every listed hotel has suggested topics; the prototype does not assign or rank editorial interests to publications.

## Run

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run build
```

The app is entirely local: seed data, topics, session events, and UI state live in the browser. It uses the saved Curacity Design System as a visual reference. Publication names and hotel identities link to their public sites in the seed data, while topics and format suggestions are illustrative prototype ideas—not endorsements or verified reporting. Opportunity cards use topic-specific images, generally from the named property; three are clearly labeled illustrations rather than property photos. Sources are recorded in [`attached_assets/hotels/SOURCES.md`](attached_assets/hotels/SOURCES.md) and its linked topic-photo catalogs. Confirm image usage rights with the properties before publishing. No invented press, events, audience demographics, or asset inventories are displayed.

The U.S. map uses a simplified Natural Earth outline ([source GeoJSON](https://github.com/johan/world.geo.json/blob/master/countries/USA.geo.json)). Markers group hotels by region at approximate region centers, not precise property addresses; Hawaii is shown as an inset.

For demos, `/admin` is a deliberately plain publication-preview utility. It is **not** protected and does not implement sign-in or role-based access. Selecting a different publication asks for confirmation, clears the in-memory review session, and saves only the preview identity in this tab's session storage. A real application would assign that identity from authentication instead of accepting a browser-side selection.

Seventeen identifiable hotels from the supplied list are included. The standalone “Outrigger” entry and “Kanana,” “Broadway Soho,” “Burton House Hotel,” and “Clare Ridges in London” were not mapped to properties without confirmation; the two specifically named OUTRIGGER resorts are included. See `BUSINESS_RULES.md` for behavior rules.