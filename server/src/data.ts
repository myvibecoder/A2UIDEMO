/**
 * Demo travel inventory. Everything here is generated, illustrative data —
 * airlines and hotels are fictional and prices are not quotes. Swap this module
 * for real flight / hotel / places APIs (Amadeus, Duffel, Google Places, ...).
 */

export interface Flight {
  id: string;
  airline: string;
  flightNo: string;
  from: string;
  to: string;
  depart: string; // "08:15"
  arrive: string; // "17:40 (+1)"
  durationMins: number;
  duration: string; // "13h 25m"
  stops: number;
  stopsLabel: string;
  cabin: string;
  price: number;
  currency: string;
}

export interface Hotel {
  id: string;
  name: string;
  area: string;
  stars: number;
  rating: number;
  reviews: number;
  ratingLabel: string;
  amenities: string;
  pricePerNight: number;
  currency: string;
  image: string;
}

export interface Place {
  id: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  bestTime: string;
  image: string;
}

export interface Destination {
  key: string;
  city: string;
  country: string;
  airport: string;
  blurb: string;
  hue: number;
  places: Array<Omit<Place, 'id' | 'image'> & {emoji: string}>;
  areas: string[];
}

export const DESTINATIONS: Destination[] = [
  {
    key: 'tokyo',
    city: 'Tokyo',
    country: 'Japan',
    airport: 'HND',
    blurb: 'Neon nights, quiet shrines and the best food city on earth.',
    hue: 340,
    areas: ['Shinjuku', 'Shibuya', 'Ginza', 'Asakusa'],
    places: [
      {emoji: '⛩️', name: 'Senso-ji Temple', category: 'Culture', description: "Tokyo's oldest temple, reached through the Nakamise shopping street in Asakusa.", duration: '1–2 h', bestTime: 'Early morning'},
      {emoji: '🚦', name: 'Shibuya Crossing', category: 'Landmark', description: 'The famous scramble crossing — watch it from above, then join the flow.', duration: '1 h', bestTime: 'Evening'},
      {emoji: '🌳', name: 'Meiji Shrine', category: 'Culture', description: 'A forested Shinto shrine beside Harajuku, calm in the middle of the city.', duration: '1–2 h', bestTime: 'Morning'},
      {emoji: '🎨', name: 'teamLab Planets', category: 'Experience', description: 'Immersive digital art you walk (and wade) through in Toyosu.', duration: '2 h', bestTime: 'Book ahead'},
      {emoji: '🍣', name: 'Tsukiji Outer Market', category: 'Food', description: 'Street-food stalls, fresh sushi and kitchenware shops.', duration: '2 h', bestTime: 'Before 10 am'},
      {emoji: '🗻', name: 'Hakone & Mt Fuji day trip', category: 'Day trip', description: 'Lake cruise, ropeway and onsen with Fuji views on a clear day.', duration: 'Full day', bestTime: 'Clear winter days'},
    ],
  },
  {
    key: 'paris',
    city: 'Paris',
    country: 'France',
    airport: 'CDG',
    blurb: 'Grand museums, café terraces and evening walks along the Seine.',
    hue: 220,
    areas: ['Le Marais', 'Saint-Germain', 'Montmartre', 'Opéra'],
    places: [
      {emoji: '🖼️', name: 'Louvre Museum', category: 'Museum', description: 'Home of the Mona Lisa and one of the largest art collections in the world.', duration: '3–4 h', bestTime: 'Weekday mornings'},
      {emoji: '🗼', name: 'Eiffel Tower', category: 'Landmark', description: 'Go up for the view, or picnic on the Champ de Mars below.', duration: '2 h', bestTime: 'Sunset'},
      {emoji: '⛪', name: 'Montmartre & Sacré-Cœur', category: 'Neighbourhood', description: "Hilltop village streets, artists' square and a basilica with city views.", duration: '3 h', bestTime: 'Morning'},
      {emoji: '🕰️', name: "Musée d'Orsay", category: 'Museum', description: 'Impressionist masterpieces inside a former railway station.', duration: '2–3 h', bestTime: 'Thursday late opening'},
      {emoji: '🛥️', name: 'Seine river cruise', category: 'Experience', description: 'An hour on the water past Notre-Dame, the Louvre and the Eiffel Tower.', duration: '1 h', bestTime: 'After dark'},
      {emoji: '🥐', name: 'Le Marais food walk', category: 'Food', description: 'Falafel, patisseries and hidden courtyards in the historic quarter.', duration: '2–3 h', bestTime: 'Sunday'},
    ],
  },
  {
    key: 'bali',
    city: 'Bali',
    country: 'Indonesia',
    airport: 'DPS',
    blurb: 'Rice terraces, cliff-top temples and long beach sunsets.',
    hue: 150,
    areas: ['Ubud', 'Seminyak', 'Uluwatu', 'Canggu'],
    places: [
      {emoji: '🌾', name: 'Tegallalang Rice Terraces', category: 'Nature', description: 'Layered green terraces north of Ubud, best before the crowds.', duration: '2 h', bestTime: 'Early morning'},
      {emoji: '🐒', name: 'Ubud Monkey Forest', category: 'Nature', description: 'Jungle sanctuary with temples and hundreds of long-tailed macaques.', duration: '1–2 h', bestTime: 'Morning'},
      {emoji: '🛕', name: 'Uluwatu Temple', category: 'Culture', description: 'Sea temple on a 70 m cliff with a Kecak fire dance at sunset.', duration: '3 h', bestTime: 'Sunset'},
      {emoji: '🌊', name: 'Tanah Lot', category: 'Culture', description: 'Iconic temple on a rock outcrop, cut off at high tide.', duration: '2 h', bestTime: 'Late afternoon'},
      {emoji: '🌋', name: 'Mount Batur sunrise trek', category: 'Adventure', description: 'Pre-dawn hike up an active volcano for sunrise above the clouds.', duration: 'Half day', bestTime: '3 am start'},
      {emoji: '🏖️', name: 'Seminyak beach clubs', category: 'Relax', description: 'Sunbeds, surf and sunset cocktails on the west coast.', duration: 'Afternoon', bestTime: 'Sunset'},
    ],
  },
  {
    key: 'new york',
    city: 'New York',
    country: 'USA',
    airport: 'JFK',
    blurb: 'Skyline views, world-class museums and a different neighbourhood every block.',
    hue: 30,
    areas: ['Midtown', 'SoHo', 'Upper West Side', 'Williamsburg'],
    places: [
      {emoji: '🌳', name: 'Central Park', category: 'Nature', description: 'Bike the loop, row on the lake or relax on Sheep Meadow.', duration: '2–3 h', bestTime: 'Morning'},
      {emoji: '🏛️', name: 'The Met', category: 'Museum', description: '5,000 years of art; the rooftop garden opens in summer.', duration: '3 h', bestTime: 'Friday evening'},
      {emoji: '🚶', name: 'The High Line', category: 'Landmark', description: 'An elevated park on old rail tracks from Chelsea to Hudson Yards.', duration: '1–2 h', bestTime: 'Late afternoon'},
      {emoji: '🗽', name: 'Statue of Liberty & Ellis Island', category: 'Landmark', description: 'Ferry from Battery Park; book crown tickets well ahead.', duration: 'Half day', bestTime: 'First ferry'},
      {emoji: '🌉', name: 'Brooklyn Bridge walk', category: 'Experience', description: 'Walk to DUMBO for skyline views and pizza.', duration: '1–2 h', bestTime: 'Sunrise'},
      {emoji: '🎭', name: 'Broadway show', category: 'Entertainment', description: 'Same-day discount tickets at the TKTS booth in Times Square.', duration: 'Evening', bestTime: '7–8 pm curtain'},
    ],
  },
  {
    key: 'sydney',
    city: 'Sydney',
    country: 'Australia',
    airport: 'SYD',
    blurb: 'Harbour views, coastal walks and beaches minutes from the city.',
    hue: 195,
    areas: ['Circular Quay', 'Darling Harbour', 'Surry Hills', 'Bondi'],
    places: [
      {emoji: '🎶', name: 'Sydney Opera House', category: 'Landmark', description: 'Take the architecture tour or catch a performance.', duration: '1–2 h', bestTime: 'Evening'},
      {emoji: '🏄', name: 'Bondi to Coogee walk', category: 'Nature', description: '6 km cliff-top coastal walk past beaches and ocean pools.', duration: '2–3 h', bestTime: 'Morning'},
      {emoji: '🌉', name: 'Harbour Bridge climb', category: 'Adventure', description: 'Climb the arch for 360° harbour views.', duration: '3 h', bestTime: 'Twilight'},
      {emoji: '🦘', name: 'Taronga Zoo', category: 'Family', description: 'Native wildlife with harbour views, a short ferry ride away.', duration: 'Half day', bestTime: 'Morning'},
      {emoji: '🍻', name: 'The Rocks', category: 'Neighbourhood', description: 'Cobbled lanes, old pubs and a weekend market.', duration: '2 h', bestTime: 'Weekend'},
      {emoji: '⛰️', name: 'Blue Mountains day trip', category: 'Day trip', description: 'Three Sisters lookout and eucalyptus valleys, 2 h by train.', duration: 'Full day', bestTime: 'Clear day'},
    ],
  },
];

const AIRLINES = [
  {name: 'SkyBridge Air', code: 'SB'},
  {name: 'Meridian Airways', code: 'MR'},
  {name: 'Pacific Arc', code: 'PA'},
  {name: 'Northwind', code: 'NW'},
  {name: 'Aurora Jet', code: 'AJ'},
];

const HOTEL_STYLES = [
  {prefix: 'The Lantern', stars: 5, amenities: 'Spa · Rooftop pool · Breakfast', base: 1.9},
  {prefix: 'Harbourlight Suites', stars: 4, amenities: 'Gym · Kitchenette · Free Wi-Fi', base: 1.25},
  {prefix: 'Maison Verde', stars: 4, amenities: 'Boutique · Garden bar · Breakfast', base: 1.1},
  {prefix: 'Nomad Loft', stars: 3, amenities: 'Co-working · Laundry · Free Wi-Fi', base: 0.7},
  {prefix: 'Cedar & Stone', stars: 5, amenities: 'Michelin dining · Butler · Pool', base: 2.4},
];

/** Small deterministic PRNG so the same query always returns the same results. */
function seeded(seedText: string) {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Inline SVG "postcard" so the demo needs no external image hosting. */
export function postcard(label: string, emoji: string, hue: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="hsl(${hue},70%,62%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360},65%,38%)"/>
</linearGradient></defs>
<rect width="640" height="360" fill="url(#g)"/>
<circle cx="540" cy="70" r="120" fill="#fff" opacity=".08"/><circle cx="90" cy="330" r="160" fill="#000" opacity=".08"/>
<text x="320" y="185" font-size="120" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
<text x="28" y="334" font-family="system-ui,sans-serif" font-size="26" font-weight="600" fill="#fff">${escapeXml(label)}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'})[c]!);
}

function title(s: string) {
  return s.replace(/\b\w/g, c => c.toUpperCase());
}

export function findDestination(text: string): Destination | undefined {
  const t = text.toLowerCase();
  return DESTINATIONS.find(d => t.includes(d.key) || t.includes(d.city.toLowerCase()) || t.includes(d.airport.toLowerCase()));
}

/** Known destination, or a generic one built from free text the user typed. */
export function resolveDestination(name: string): Destination {
  const known = findDestination(name);
  if (known) return known;
  const city = title(name.trim()) || 'Somewhere new';
  const rnd = seeded(city);
  return {
    key: city.toLowerCase(),
    city,
    country: '',
    airport: city.slice(0, 3).toUpperCase(),
    blurb: `Ideas for exploring ${city}.`,
    hue: Math.floor(rnd() * 360),
    areas: ['City Centre', 'Old Town', 'Waterfront', 'Arts District'],
    places: [
      {emoji: '🏛️', name: `${city} Old Town`, category: 'Culture', description: 'Historic streets and the main square — a good first walk.', duration: '2–3 h', bestTime: 'Morning'},
      {emoji: '🖼️', name: `${city} City Museum`, category: 'Museum', description: 'Local history and art; check for free-entry days.', duration: '2 h', bestTime: 'Afternoon'},
      {emoji: '🍜', name: 'Night food market', category: 'Food', description: 'Try the local specialities from street stalls.', duration: '2 h', bestTime: 'Evening'},
      {emoji: '🌄', name: 'Panoramic lookout', category: 'Nature', description: 'The best view over the city.', duration: '1 h', bestTime: 'Sunset'},
    ],
  };
}

function hhmm(mins: number) {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function searchFlights(origin: string, dest: Destination, travellers: number): Flight[] {
  const rnd = seeded(`${origin}->${dest.key}`);
  const baseDuration = 180 + Math.floor(rnd() * 900);
  const basePrice = 180 + Math.floor(rnd() * 900);
  const from = origin.trim().slice(0, 3).toUpperCase() || 'LON';
  return AIRLINES.map((a, i) => {
    const stops = i === 0 ? 0 : Math.floor(rnd() * 3);
    const durationMins = baseDuration + stops * (70 + Math.floor(rnd() * 120));
    const departMins = 360 + Math.floor(rnd() * 16) * 60 + (rnd() > 0.5 ? 30 : 15);
    const arriveMins = departMins + durationMins;
    const dayShift = Math.floor(arriveMins / 1440);
    const price = Math.round((basePrice * (stops === 0 ? 1.35 : 1 - stops * 0.12) + rnd() * 140) * travellers);
    return {
      id: `${a.code}${100 + Math.floor(rnd() * 800)}`,
      airline: a.name,
      flightNo: `${a.code} ${100 + i * 17}`,
      from,
      to: dest.airport,
      depart: hhmm(departMins),
      arrive: `${hhmm(arriveMins)}${dayShift ? ` (+${dayShift})` : ''}`,
      durationMins,
      duration: `${Math.floor(durationMins / 60)}h ${String(durationMins % 60).padStart(2, '0')}m`,
      stops,
      stopsLabel: stops === 0 ? 'Non-stop' : `${stops} stop${stops > 1 ? 's' : ''}`,
      cabin: 'Economy',
      price,
      currency: 'USD',
    };
  }).sort((x, y) => x.price - y.price);
}

export function searchHotels(dest: Destination): Hotel[] {
  const rnd = seeded(`hotels:${dest.key}`);
  const base = 90 + Math.floor(rnd() * 110);
  return HOTEL_STYLES.map((s, i) => {
    const rating = Math.round((4 + rnd() * 0.9) * 10) / 10;
    const reviews = 200 + Math.floor(rnd() * 3000);
    const area = dest.areas[i % dest.areas.length]!;
    return {
      id: `H${i + 1}-${dest.airport}`,
      name: `${s.prefix} ${area}`,
      area,
      stars: s.stars,
      rating,
      reviews,
      ratingLabel: `${'★'.repeat(s.stars)}  ·  ${rating.toFixed(1)} guest rating (${reviews.toLocaleString('en-US')} reviews)`,
      amenities: s.amenities,
      pricePerNight: Math.round(base * s.base),
      currency: 'USD',
      image: postcard(area, ['🏨', '🛎️', '🌿', '🛏️', '✨'][i]!, (dest.hue + i * 25) % 360),
    };
  }).sort((x, y) => y.rating - x.rating);
}

export function searchPlaces(dest: Destination): Place[] {
  return dest.places.map((p, i) => ({
    id: `P${i + 1}-${dest.airport}`,
    name: p.name,
    category: p.category,
    description: p.description,
    duration: p.duration,
    bestTime: p.bestTime,
    image: postcard(p.name, p.emoji, (dest.hue + i * 30) % 360),
  }));
}
