/**
 * The travel concierge agent.
 *
 * Each turn takes either a chat message or an A2UI action (a button press on a
 * widget) and returns a short text reply plus A2UI messages that create or
 * update widgets. Intent understanding is a deterministic rule-based router so
 * the demo runs with no API key; `routeIntent` is the seam where an LLM
 * (e.g. Claude with tool use) would plug in.
 */
import {A2uiMessage, updateDataModel} from './a2ui.js';
import {
  DESTINATIONS, Destination, Flight, Hotel, Place, findDestination, resolveDestination,
  searchFlights, searchHotels, searchPlaces,
} from './data.js';
import {
  TripQuery, TripSummary, flightsDataModel, flightsSurface, hotelRows, hotelsSurface, placeRows,
  placesSurface, plannerSurface, tripSurface,
} from './surfaces.js';

export interface AgentResponse {
  reply: string;
  messages: A2uiMessage[];
}

/** What the renderer sends when a widget button is pressed (A2UI ActionPayload). */
export interface ActionPayload {
  name: string;
  surfaceId?: string;
  sourceComponentId?: string;
  context?: Record<string, unknown>;
}

type Topic = 'flights' | 'hotels' | 'places';

interface Session {
  id: string;
  seq: number;
  query: TripQuery;
  dest?: Destination;
  flights?: {surfaceId: string; items: Flight[]};
  hotels?: {surfaceId: string; items: Hotel[]};
  places?: {surfaceId: string; items: Place[]};
  selectedFlight?: Flight;
  selectedHotel?: Hotel;
  addedPlaces: Map<string, Place>;
  tripSurfaceId?: string;
}

const sessions = new Map<string, Session>();

function isoDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export function getSession(id: string): Session {
  let s = sessions.get(id);
  if (!s) {
    s = {
      id,
      seq: 0,
      query: {origin: 'London', destination: '', departDate: isoDate(30), returnDate: isoDate(35), travellers: 2},
      addedPlaces: new Map(),
    };
    sessions.set(id, s);
  }
  return s;
}

export function resetSession(id: string) {
  sessions.delete(id);
}

/** Surface ids must be unique for the renderer's lifetime, so every new widget gets a fresh one. */
const nextId = (s: Session, kind: string) => `${kind}-${s.id.slice(0, 8)}-${++s.seq}`;

function nights(q: TripQuery) {
  const n = Math.round((Date.parse(q.returnDate) - Date.parse(q.departDate)) / 86_400_000);
  return Number.isFinite(n) && n > 0 ? n : 5;
}

// ------------------------------------------------------------------ intent

interface Intent {
  topics: Topic[];
  destination?: string;
  origin?: string;
  travellers?: number;
  greeting: boolean;
}

export function routeIntent(message: string): Intent {
  const t = message.toLowerCase();
  const topics: Topic[] = [];
  if (/\b(flights?|fly|flying|plane|airfare|tickets?)\b/.test(t)) topics.push('flights');
  if (/\b(hotels?|stay|staying|accommodation|room|resort|airbnb|lodging)\b/.test(t)) topics.push('hotels');
  if (/\b(visit|see|sights?|things to do|attractions?|places?|explore|activities|itinerary)\b/.test(t)) topics.push('places');
  const wholeTrip = /\b(plan|trip|holiday|vacation|getaway|everything)\b/.test(t);

  const origin = t.match(/\bfrom\s+([a-z][a-z .'-]{1,30}?)(?=\s+(?:to|for|in|on|next|this|with)\b|[,.!?]|$)/)?.[1];
  let destination = findDestination(t.replace(origin ? `from ${origin}` : '', ''))?.city;
  if (!destination) {
    const candidates = t.matchAll(/\b(?:to|in|at|for|visit|visiting)\s+([a-z][a-z .'-]{1,30}?)(?=\s+(?:from|for|on|next|this|with|in)\b|[,.!?]|$)/g);
    destination = [...candidates]
      .map(m => m[1]!.trim())
      .find(c => !/^(me|us|the|a|an|stay|see|do|visit|go|book|find|travel|\d+)\b/.test(c));
  }
  const travellers = Number(t.match(/\b(\d{1,2})\s*(?:people|persons|travell?ers|adults|guests|pax|of us)\b/)?.[1]) || undefined;

  if ((wholeTrip || destination) && topics.length === 0) topics.push('flights', 'hotels', 'places');
  return {
    topics,
    destination,
    origin: origin?.trim(),
    travellers,
    greeting: /^(hi|hello|hey|yo|good (morning|afternoon|evening)|help|start)\b/.test(t.trim()) || t.trim() === '',
  };
}

// ------------------------------------------------------------------ turn handling

export function welcome(sessionId: string): AgentResponse {
  const s = getSession(sessionId);
  return {
    reply: "Hi! I'm your travel concierge. Ask me something like \"flights to Tokyo for 2 people\" or \"what to see in Paris\", or use the planner below.",
    messages: [plannerSurface(nextId(s, 'planner'), s.query, quickPicks())],
  };
}

export function handleChat(sessionId: string, message: string): AgentResponse {
  const s = getSession(sessionId);
  const intent = routeIntent(message);
  if (intent.origin) s.query.origin = titleCase(intent.origin);
  if (intent.travellers) s.query.travellers = Math.min(intent.travellers, 9);
  if (intent.destination) s.query.destination = titleCase(intent.destination);

  if (intent.topics.length === 0 || !s.query.destination) {
    const reply = intent.greeting
      ? 'Where would you like to go? Pick a destination or fill in the planner.'
      : intent.topics.length
        ? `Sure, I can find ${intent.topics.join(' and ')}. Where are you headed?`
        : "I can help with flights, hotels and places to visit. Here's the planner to get started.";
    return {reply, messages: [plannerSurface(nextId(s, 'planner'), s.query, quickPicks())]};
  }
  return search(s, intent.topics);
}

export function handleAction(sessionId: string, action: ActionPayload): AgentResponse {
  const s = getSession(sessionId);
  const ctx = action.context ?? {};
  switch (action.name) {
    case 'pick_destination':
    case 'search_flights':
    case 'search_hotels':
    case 'search_places':
    case 'plan_trip': {
      applyQuery(s, ctx);
      if (!s.query.destination) {
        return {reply: 'Add a destination first, then I can search.', messages: []};
      }
      const topics: Topic[] =
        action.name === 'search_flights' ? ['flights']
        : action.name === 'search_hotels' ? ['hotels']
        : action.name === 'search_places' ? ['places']
        : ['flights', 'hotels', 'places'];
      return search(s, topics);
    }
    case 'select_flight': {
      const f = s.flights?.items.find(x => x.id === ctx.flightId);
      if (!f || !s.flights) return stale();
      s.selectedFlight = f;
      return {
        reply: `${f.airline} ${f.flightNo} is on your trip: departs ${f.depart}, ${f.stopsLabel.toLowerCase()}.${s.selectedHotel ? '' : ' Want me to find a hotel next?'}`,
        messages: [
          updateDataModel(s.flights.surfaceId, '/', flightsDataModel(s.flights.items, f.id)),
          ...tripMessages(s),
        ],
      };
    }
    case 'select_hotel': {
      const h = s.hotels?.items.find(x => x.id === ctx.hotelId);
      if (!h || !s.hotels) return stale();
      s.selectedHotel = h;
      return {
        reply: `${h.name} is in your plan for ${nights(s.query)} nights.`,
        messages: [updateDataModel(s.hotels.surfaceId, '/hotels', hotelRows(s.hotels.items, h.id)), ...tripMessages(s)],
      };
    }
    case 'toggle_place': {
      const p = s.places?.items.find(x => x.id === ctx.placeId);
      if (!p || !s.places) return stale();
      const removing = s.addedPlaces.has(p.id);
      if (removing) s.addedPlaces.delete(p.id);
      else s.addedPlaces.set(p.id, p);
      return {
        reply: removing ? `Removed ${p.name} from your trip.` : `Added ${p.name} to your trip.`,
        messages: [
          updateDataModel(s.places.surfaceId, '/places', placeRows(s.places.items, new Set(s.addedPlaces.keys()))),
          ...tripMessages(s),
        ],
      };
    }
    case 'book_trip': {
      const missing = [!s.selectedFlight && 'a flight', !s.selectedHotel && 'a hotel'].filter(Boolean);
      return {
        reply: missing.length
          ? `Almost there. Pick ${missing.join(' and ')} first.`
          : 'This is a demo, so nothing has been booked. In a real deployment this button would hand off to a booking API with the selections shown in Your trip.',
        messages: [],
      };
    }
    default:
      return {reply: `I don't know how to handle "${action.name}" yet.`, messages: []};
  }
}

// ------------------------------------------------------------------ helpers

function search(s: Session, topics: Topic[]): AgentResponse {
  const dest = resolveDestination(s.query.destination);
  const hadPicks = !!(s.selectedFlight || s.selectedHotel || s.addedPlaces.size);
  const switched = !!s.dest && s.dest.key !== dest.key;
  if (s.dest?.key !== dest.key) {
    // New destination: earlier selections no longer apply.
    s.selectedFlight = undefined;
    s.selectedHotel = undefined;
    s.addedPlaces.clear();
  }
  s.dest = dest;
  s.query.destination = dest.city;
  const messages: A2uiMessage[] = [];

  if (topics.includes('flights')) {
    const items = searchFlights(s.query.origin, dest, s.query.travellers);
    const surfaceId = nextId(s, 'flights');
    s.flights = {surfaceId, items};
    messages.push(flightsSurface(surfaceId, s.query, dest, items));
  }
  if (topics.includes('hotels')) {
    const items = searchHotels(dest);
    const surfaceId = nextId(s, 'hotels');
    s.hotels = {surfaceId, items};
    messages.push(hotelsSurface(surfaceId, s.query, dest, items, nights(s.query)));
  }
  if (topics.includes('places')) {
    const items = searchPlaces(dest);
    const surfaceId = nextId(s, 'places');
    s.places = {surfaceId, items};
    messages.push(placesSurface(surfaceId, dest, items, new Set(s.addedPlaces.keys())));
  }
  messages.push(...tripMessages(s));

  const where = dest.country ? `${dest.city}, ${dest.country}` : dest.city;
  const what = topics.length === 3 ? 'flights, hotels and places to visit' : topics.join(' and ');
  const cleared = switched && hadPicks ? ' I started a fresh trip, so your earlier picks were cleared.' : '';
  return {reply: `Here are ${what} for ${where}. Tap a card to add it to your trip.${cleared}`, messages};
}

/** Create the pinned "Your trip" widget once, then keep it current with data-model updates only. */
function tripMessages(s: Session): A2uiMessage[] {
  const summary = tripSummary(s);
  if (!s.tripSurfaceId) {
    s.tripSurfaceId = `trip-${s.id.slice(0, 8)}`;
    return [tripSurface(s.tripSurfaceId, summary)];
  }
  return [updateDataModel(s.tripSurfaceId, '/trip', summary)];
}

function tripSummary(s: Session): TripSummary {
  const n = nights(s.query);
  const f = s.selectedFlight;
  const h = s.selectedHotel;
  const places = [...s.addedPlaces.values()].map(p => ({name: p.name}));
  return {
    destination: s.dest ? (s.dest.country ? `${s.dest.city}, ${s.dest.country}` : s.dest.city) : 'No destination yet',
    dates: `${s.query.departDate} → ${s.query.returnDate} (${n} nights)`,
    travellers: `${s.query.travellers} traveller${s.query.travellers > 1 ? 's' : ''}`,
    flight: f ? `${f.airline} ${f.flightNo} · ${f.depart} → ${f.arrive} · ${f.stopsLabel}` : 'Not selected yet',
    hotel: h ? `${h.name} · ${n} nights` : 'Not selected yet',
    places,
    placesLabel: `PLACES TO VISIT (${places.length})`,
    total: (f?.price ?? 0) + (h ? h.pricePerNight * n : 0),
  };
}

function applyQuery(s: Session, ctx: Record<string, unknown>) {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (str(ctx.origin)) s.query.origin = str(ctx.origin);
  if (str(ctx.destination)) s.query.destination = str(ctx.destination);
  if (str(ctx.departDate)) s.query.departDate = str(ctx.departDate).slice(0, 10);
  if (str(ctx.returnDate)) s.query.returnDate = str(ctx.returnDate).slice(0, 10);
  const t = Number(ctx.travellers);
  if (Number.isFinite(t) && t >= 1) s.query.travellers = Math.round(t);
}

const stale = (): AgentResponse => ({reply: 'That option has expired. Run the search again and pick from the latest results.', messages: []});

const quickPicks = () => DESTINATIONS.map(d => d.city);

const titleCase = (v: string) => v.trim().replace(/\b\w/g, c => c.toUpperCase());
