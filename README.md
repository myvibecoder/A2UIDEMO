# A2UIDEMO: travel concierge on A2UI

A chat agent that answers travel questions with **interactive UI widgets** instead of
walls of text. It uses [A2UI](https://a2ui.org) (Agent-to-User Interface), Google's open
protocol where the agent sends a *declarative JSON description* of UI and the client
renders it with its own trusted components.

The agent surfaces three kinds of travel options:

| Widget | What it shows | A2UI features used |
|---|---|---|
| **Flights** | 5 options with times, duration, stops, total price | `Tabs` (Best value / Fastest), templated `List`, `Card`, `formatCurrency`, `formatString` |
| **Hotels** | Stays with image, star rating, area, amenities, nightly price | `Image`, templated `List`, data-bound button labels |
| **Places to visit** | Attractions with category, duration, best time to go | `Image`, `Row`/`Column` weights, toggle buttons |
| **Planner** | Origin, destination, dates, travellers, quick picks | `TextField`, `DateTimeInput`, `Slider`, two-way data binding |
| **Your trip** (pinned) | Selected flight, hotel, places and running total | Created once, then kept current with `updateDataModel` only |

> All travel data is generated demo data: the airlines and hotels are fictional and the prices are not quotes.

## Quick start

Requires Node 20+.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and try:

- `Plan a trip to Tokyo`
- `Flights from Berlin to Paris for 3 people`
- `Hotels in Bali`
- `What to see in New York` (also works for any city, e.g. `things to do in Reykjavik`)

Or use the planner widget: fill in the form and press **Flights**, **Hotels**,
**Places to visit** or **Plan the whole trip**.

| Script | What it does |
|---|---|
| `npm run dev` | Agent on :8787 (tsx watch) + Vite client on :5173 (proxies `/api`) |
| `npm test` | Runs every agent response through the real A2UI `MessageProcessor` with strict validation |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build && npm start` | Production build; the agent serves `dist/` on :8787 |

## How it works

```
 ┌──────────── browser (client/) ─────────────┐         ┌──────── agent (server/) ────────┐
 │  chat shell (Lit)                          │  POST   │  routeIntent()  rule-based NLU  │
 │    │                                       │ /api/*  │  search*()      demo inventory  │
 │    ▼                                       │ ──────► │  surfaces.ts    A2UI widgets    │
 │  MessageProcessor  (@a2ui/web_core)        │         │                                  │
 │    │   validates + holds surface state     │ ◄────── │  { reply, messages: A2UI[] }     │
 │    ▼                                       │         └──────────────────────────────────┘
 │  <a2ui-surface>    (@a2ui/lit renderer)    │
 │    │  button press → ActionPayload ────────┼──► POST /api/action
 └────────────────────────────────────────────┘
```

1. **The agent speaks A2UI v1.0.** Each turn returns a short text reply plus A2UI messages:
   `createSurface` (component tree + data model) for new widgets and `updateDataModel` for changes.
   Components are a flat list referenced by id, and list rows are *templates* bound to data
   (`{"children": {"path": "/byPrice", "componentId": "flight"}}`), so a 5-row list is one template.
2. **The client is generic.** [client/src/main.ts](client/src/main.ts) knows nothing about
   travel. It feeds messages to `MessageProcessor` and mounts an `<a2ui-surface>` for each new surface.
   The `trip-*` surface is pinned in the side panel.
3. **Actions go back to the agent.** Buttons declare `{"event": {"name": "select_flight", "context": {"flightId": {"@path": "id"}}}}`.
   The renderer resolves the bindings and calls the `MessageProcessor` action handler, and the client
   posts the `ActionPayload` to `/api/action`.
4. **Updates are incremental.** Selecting a flight sends only `updateDataModel` messages: the flight
   list's button labels flip to *Selected*, and the pinned trip summary and its total update in place.

### Project layout

```
server/src/
  index.ts      Express API: /api/session, /api/chat, /api/action
  agent.ts      Session state, intent routing, action handling
  surfaces.ts   The widgets: planner, flights, hotels, places, trip summary
  a2ui.ts       Typed helpers for A2UI v1.0 messages and basic-catalog components
  data.ts       Demo inventory (5 curated cities + generic fallback), inline SVG images
client/src/
  main.ts       Chat shell + A2UI renderer wiring
  styles.css    App styles and A2UI theme tokens (--a2ui-*)
test/
  agent.test.ts Validates all agent output against the A2UI basic catalog
```

## Extending it

- **Use an LLM for understanding.** `routeIntent()` in [server/src/agent.ts](server/src/agent.ts) is
  the single seam. Swap in a model call (for example Claude with a tool that returns
  `{topics, destination, origin, travellers}`), or let the model write A2UI directly by giving it
  the catalog JSON (`basicCatalog.toJson()`).
- **Use real data.** Replace `searchFlights`, `searchHotels` and `searchPlaces` in
  [server/src/data.ts](server/src/data.ts) with real flight, hotel and places APIs. The widget code doesn't change.
- **Custom components.** A2UI supports custom catalogs (Zod schema + Lit element), for example a seat map or a map pin view.

## SDK versions

`@a2ui/lit` 0.17 · `@a2ui/web_core` 0.18 · `@a2ui/markdown-it` 0.2 · A2UI protocol v1.0, basic catalog.
