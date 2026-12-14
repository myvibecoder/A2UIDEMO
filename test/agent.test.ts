/**
 * Every message the agent emits is fed through the real A2UI renderer-side
 * MessageProcessor (strict validation, v1.0 basic catalog). If a component,
 * binding or function call is malformed, these tests fail.
 */
import {describe, expect, it} from 'vitest';
import {MessageProcessor} from '@a2ui/web_core';
import {basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';
import {handleAction, handleChat, routeIntent, welcome, type AgentResponse} from '../server/src/agent.js';

function renderer() {
  const processor = new MessageProcessor([basicCatalog]);
  return {
    processor,
    apply(res: AgentResponse) {
      const errors = processor.processMessagesWithErrors(res.messages);
      expect(errors, JSON.stringify(errors, null, 2)).toEqual([]);
      return res;
    },
  };
}

const created = (res: AgentResponse) =>
  res.messages.flatMap(m => ('createSurface' in m ? [m.createSurface.surfaceId] : []));

describe('intent routing', () => {
  it('reads topic, destination, origin and party size', () => {
    expect(routeIntent('flights from Berlin to Tokyo for 3 people')).toMatchObject({
      topics: ['flights'], destination: 'Tokyo', origin: 'berlin', travellers: 3,
    });
    expect(routeIntent('what should I see in Paris?')).toMatchObject({topics: ['places'], destination: 'Paris'});
    expect(routeIntent('find me a hotel in Lisbon').destination).toBe('lisbon');
    expect(routeIntent('plan a trip to Bali').topics).toEqual(['flights', 'hotels', 'places']);
    expect(routeIntent('hello').greeting).toBe(true);
  });
});

describe('A2UI output is valid for the basic catalog', () => {
  it('welcome shows the planner widget', () => {
    const r = renderer();
    const res = r.apply(welcome('test-session-welcome'));
    expect(created(res)).toHaveLength(1);
    expect(created(res)[0]).toMatch(/^planner-/);
  });

  it('a whole-trip request creates flights, hotels, places and the trip summary', () => {
    const r = renderer();
    const res = r.apply(handleChat('test-session-trip', 'plan a trip to Tokyo'));
    const ids = created(res);
    expect(ids.map(id => id.split('-')[0])).toEqual(['flights', 'hotels', 'places', 'trip']);
    for (const id of ids) expect(r.processor.getSurface(id)).toBeDefined();
  });

  it('selections update existing surfaces instead of creating new ones', () => {
    const r = renderer();
    const sid = 'test-session-select';
    const first = r.apply(handleChat(sid, 'plan a trip to Paris for 2 people'));
    const flights = first.messages.find(m => 'createSurface' in m && m.createSurface.surfaceId.startsWith('flights'))!;
    const flightId = (flights as any).createSurface.dataModel.byPrice[0].id;
    const hotels = first.messages.find(m => 'createSurface' in m && m.createSurface.surfaceId.startsWith('hotels'))!;
    const hotel = (hotels as any).createSurface.dataModel.hotels[0];
    const places = first.messages.find(m => 'createSurface' in m && m.createSurface.surfaceId.startsWith('places'))!;
    const placeId = (places as any).createSurface.dataModel.places[0].id;

    const a = r.apply(handleAction(sid, {name: 'select_flight', context: {flightId}}));
    const b = r.apply(handleAction(sid, {name: 'select_hotel', context: {hotelId: hotel.id}}));
    const c = r.apply(handleAction(sid, {name: 'toggle_place', context: {placeId}}));
    for (const res of [a, b, c]) {
      expect(created(res)).toEqual([]);
      expect(res.messages.every(m => 'updateDataModel' in m)).toBe(true);
    }

    const trip = [...r.processor.getSurfaces().values()].find(s => s.id.startsWith('trip-'))!;
    const model = trip.dataModel.get('/trip') as any;
    expect(model.flight).toContain('·');
    expect(model.hotel).toContain(hotel.name);
    expect(model.places).toHaveLength(1);
    expect(model.total).toBeGreaterThan(hotel.pricePerNight);
  });

  it('planner buttons carry the form values back to the agent', () => {
    const r = renderer();
    const sid = 'test-session-planner';
    r.apply(welcome(sid));
    const res = r.apply(handleAction(sid, {
      name: 'search_hotels',
      context: {origin: 'Berlin', destination: 'Bali', departDate: '2027-03-01', returnDate: '2027-03-08', travellers: 4},
    }));
    expect(res.reply).toContain('Bali');
    const hotels = res.messages.find(m => 'createSurface' in m)! as any;
    expect(JSON.stringify(hotels)).toContain('7 nights');
  });

  it('unknown destinations still get a usable answer', () => {
    const r = renderer();
    const res = r.apply(handleChat('test-session-unknown', 'things to do in Reykjavik'));
    expect(res.reply).toContain('Reykjavik');
  });
});
