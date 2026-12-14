/**
 * The travel widgets, expressed as A2UI component trees + data models.
 * Components are declared once; list rows are templates bound to data, so
 * updating a selection is a small updateDataModel message, not a re-render.
 */
import {
  A2uiMessage, Component, bind, button, caption, card, column, createSurface, dateInput, divider,
  event, fmt, image, list, money, row, slider, tabs, text, textField,
} from './a2ui.js';
import type {Destination, Flight, Hotel, Place} from './data.js';

export interface TripQuery {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  travellers: number;
}

const queryContext = {
  origin: bind('/query/origin'),
  destination: bind('/query/destination'),
  departDate: bind('/query/departDate'),
  returnDate: bind('/query/returnDate'),
  travellers: bind('/query/travellers'),
};

// ---------------------------------------------------------------- planner

export function plannerSurface(surfaceId: string, query: TripQuery, quickPicks: string[]): A2uiMessage {
  const quickIds = quickPicks.map((_, i) => `quick_${i}`);
  const components: Component[] = [
    column('root', ['title', 'subtitle', 'route', 'dates', 'travellers', 'quick_label', 'quick', 'div', 'actions']),
    text('title', '## Where to next?'),
    caption('subtitle', 'Tell me where and when. I can pull up flights, hotels and places to visit.'),
    row('route', ['origin', 'destination']),
    textField('origin', 'Flying from', '/query/origin', {placeholder: 'e.g. London', weight: 1}),
    textField('destination', 'Destination', '/query/destination', {placeholder: 'e.g. Tokyo', weight: 1}),
    row('dates', ['depart', 'return']),
    dateInput('depart', 'Depart', '/query/departDate', {weight: 1}),
    dateInput('return', 'Return', '/query/returnDate', {weight: 1}),
    slider('travellers', 'Travellers', '/query/travellers', 1, 6),
    caption('quick_label', 'Popular right now'),
    row('quick', quickIds),
    ...quickPicks.flatMap((city, i) => button(quickIds[i]!, city, event('pick_destination', {...queryContext, destination: city}), 'borderless')),
    divider('div'),
    row('actions', ['btn_flights', 'btn_hotels', 'btn_places', 'btn_all'], {justify: 'start'}),
    ...button('btn_flights', 'Flights', event('search_flights', queryContext)),
    ...button('btn_hotels', 'Hotels', event('search_hotels', queryContext)),
    ...button('btn_places', 'Places to visit', event('search_places', queryContext)),
    ...button('btn_all', 'Plan the whole trip', event('plan_trip', queryContext), 'primary'),
  ];
  return createSurface(surfaceId, components, {query});
}

// ---------------------------------------------------------------- flights

export const flightRows = (flights: Flight[], selectedId?: string) =>
  flights.map(f => ({...f, cta: f.id === selectedId ? 'Selected' : 'Select'}));

export function flightsDataModel(flights: Flight[], selectedId?: string) {
  return {
    byPrice: flightRows([...flights].sort((a, b) => a.price - b.price), selectedId),
    byDuration: flightRows([...flights].sort((a, b) => a.durationMins - b.durationMins), selectedId),
  };
}

export function flightsSurface(surfaceId: string, q: TripQuery, dest: Destination, flights: Flight[]): A2uiMessage {
  const from = flights[0]?.from ?? '';
  const components: Component[] = [
    column('root', ['header', 'sub', 'tabs']),
    text('header', `### Flights · ${q.origin || from} → ${dest.city}`),
    caption('sub', `${flights.length} options · ${q.travellers} traveller${q.travellers > 1 ? 's' : ''} · Economy · ${q.departDate || 'flexible dates'} · prices are total for all travellers (demo data)`),
    tabs('tabs', [
      {title: 'Best value', child: 'list_price'},
      {title: 'Fastest', child: 'list_fast'},
    ]),
    list('list_price', '/byPrice', 'flight'),
    list('list_fast', '/byDuration', 'flight'),
    // ---- row template (paths are relative to each flight) ----
    card('flight', 'f_row'),
    row('f_row', ['f_main', 'f_meta', 'f_buy'], {align: 'center'}),
    column('f_main', ['f_airline', 'f_times'], {weight: 3}),
    text('f_airline', fmt('**${airline}** · ${flightNo}')),
    text('f_times', fmt('${depart} ${from}  →  ${arrive} ${to}')),
    column('f_meta', ['f_duration', 'f_stops'], {weight: 2}),
    text('f_duration', bind('duration')),
    caption('f_stops', bind('stopsLabel')),
    column('f_buy', ['f_price', 'f_select'], {weight: 2, align: 'end'}),
    text('f_price', money('price')),
    ...button('f_select', bind('cta'), event('select_flight', {flightId: bind('id')}), 'primary'),
  ];
  return createSurface(surfaceId, components, flightsDataModel(flights));
}

// ---------------------------------------------------------------- hotels

export const hotelRows = (hotels: Hotel[], selectedId?: string) =>
  hotels.map(h => ({...h, cta: h.id === selectedId ? 'Selected' : 'Choose'}));

export function hotelsSurface(surfaceId: string, q: TripQuery, dest: Destination, hotels: Hotel[], nights: number): A2uiMessage {
  const components: Component[] = [
    column('root', ['header', 'sub', 'list']),
    text('header', `### Where to stay in ${dest.city}`),
    caption('sub', `${hotels.length} hand-picked stays · ${nights} night${nights > 1 ? 's' : ''} · ${q.travellers} guest${q.travellers > 1 ? 's' : ''} · sorted by guest rating (demo data)`),
    list('list', '/hotels', 'hotel'),
    // ---- row template ----
    card('hotel', 'h_row'),
    row('h_row', ['h_img', 'h_info', 'h_buy'], {align: 'center'}),
    image('h_img', bind('image'), {variant: 'smallFeature', description: bind('name'), weight: 2}),
    column('h_info', ['h_name', 'h_rating', 'h_area', 'h_amen'], {weight: 4}),
    text('h_name', fmt('**${name}**')),
    caption('h_rating', bind('ratingLabel')),
    text('h_area', fmt('${area}')),
    caption('h_amen', bind('amenities')),
    column('h_buy', ['h_price', 'h_per', 'h_select'], {weight: 2, align: 'end'}),
    text('h_price', money('pricePerNight')),
    caption('h_per', 'per night'),
    ...button('h_select', bind('cta'), event('select_hotel', {hotelId: bind('id')}), 'primary'),
  ];
  return createSurface(surfaceId, components, {hotels: hotelRows(hotels)});
}

// ---------------------------------------------------------------- places

export const placeRows = (places: Place[], added: Set<string>) =>
  places.map(p => ({...p, cta: added.has(p.id) ? 'Added ✓ (remove)' : 'Add to trip'}));

export function placesSurface(surfaceId: string, dest: Destination, places: Place[], added: Set<string>): A2uiMessage {
  const components: Component[] = [
    column('root', ['header', 'sub', 'list']),
    text('header', `### Places to visit in ${dest.city}`),
    caption('sub', dest.blurb),
    list('list', '/places', 'place'),
    // ---- row template ----
    card('place', 'p_row'),
    row('p_row', ['p_img', 'p_body'], {align: 'center'}),
    image('p_img', bind('image'), {variant: 'smallFeature', description: bind('name'), weight: 2}),
    column('p_body', ['p_name', 'p_meta', 'p_desc', 'p_add'], {weight: 5}),
    text('p_name', fmt('**${name}**')),
    caption('p_meta', fmt('${category}  ·  ${duration}  ·  Best: ${bestTime}')),
    text('p_desc', bind('description')),
    ...button('p_add', bind('cta'), event('toggle_place', {placeId: bind('id')}), 'borderless'),
  ];
  return createSurface(surfaceId, components, {places: placeRows(places, added)});
}

// ---------------------------------------------------------------- trip summary (pinned)

export interface TripSummary {
  destination: string;
  dates: string;
  travellers: string;
  flight: string;
  hotel: string;
  places: Array<{name: string}>;
  placesLabel: string;
  total: number;
}

export function tripSurface(surfaceId: string, trip: TripSummary): A2uiMessage {
  const components: Component[] = [
    card('root', 'body'),
    column('body', ['title', 'dest', 'meta', 'div1', 'fl_h', 'fl', 'ht_h', 'ht', 'pl_h', 'pl', 'div2', 'total_row', 'book']),
    text('title', '### Your trip'),
    text('dest', fmt('**${/trip/destination}**')),
    caption('meta', fmt('${/trip/dates}  ·  ${/trip/travellers}')),
    divider('div1'),
    caption('fl_h', 'FLIGHT'),
    text('fl', bind('/trip/flight')),
    caption('ht_h', 'HOTEL'),
    text('ht', bind('/trip/hotel')),
    caption('pl_h', bind('/trip/placesLabel')),
    list('pl', '/trip/places', 'pl_item'),
    text('pl_item', fmt('• ${name}')),
    divider('div2'),
    row('total_row', ['total_label', 'total'], {justify: 'spaceBetween', align: 'center'}),
    caption('total_label', 'Estimated total'),
    text('total', money('/trip/total')),
    ...button('book', 'Review & book', event('book_trip', {total: bind('/trip/total')}), 'primary'),
  ];
  return createSurface(surfaceId, components, {trip});
}
