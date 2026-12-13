// The nine fish of Lanternwater lake: what they look like (body shape, colours, pattern),
// where and when they bite, how hard they fight, and what the shop pays for them.
// `spots` and `times` are bite weights per spot id and time band; 0 means never there.

export const SPECIES = [
  {
    id: 'perch', name: 'Pebble Perch', shape: 'deep', pattern: 'bars', rarity: 1,
    colors: { back: '#4d7c59', belly: '#e8e3b8', fin: '#d98a4b', mark: '#2e4d36' },
    spots: { reeds: 10, open: 5, deep: 1 }, times: { dawn: 6, morning: 8, noon: 10, afternoon: 8, dusk: 5 },
    kg: [0.2, 0.9], cm: [14, 26], coinsPerKg: 8, fight: 0.7,
    note: 'Striped, spiny, and first to every worm.',
  },
  {
    id: 'sunfish', name: 'Reed Sunfish', shape: 'round', pattern: 'cheek', rarity: 1,
    colors: { back: '#3e7d8c', belly: '#f2c14e', fin: '#e2703a', mark: '#173f4a' },
    spots: { reeds: 12, open: 3, deep: 0 }, times: { dawn: 5, morning: 9, noon: 12, afternoon: 10, dusk: 4 },
    kg: [0.1, 0.5], cm: [10, 19], coinsPerKg: 10, fight: 0.55,
    note: 'A coin of orange that lives in the reed shade.',
  },
  {
    id: 'dace', name: 'Silver Dace', shape: 'sleek', pattern: 'stripe', rarity: 1,
    colors: { back: '#7d94a6', belly: '#eef3f6', fin: '#b9c9d4', mark: '#5b7185' },
    spots: { reeds: 5, open: 11, deep: 3 }, times: { dawn: 9, morning: 10, noon: 6, afternoon: 9, dusk: 8 },
    kg: [0.15, 0.7], cm: [16, 30], coinsPerKg: 9, fight: 0.8,
    note: 'Quick silver; hooks itself if you blink wrong.',
  },
  {
    id: 'trout', name: 'Brook Trout', shape: 'sleek', pattern: 'spots', rarity: 2,
    colors: { back: '#5c6e4e', belly: '#e9d8a6', fin: '#c46b4a', mark: '#a63d2f' },
    spots: { reeds: 2, open: 10, deep: 4 }, times: { dawn: 12, morning: 9, noon: 3, afternoon: 6, dusk: 10 },
    kg: [0.4, 1.8], cm: [24, 46], coinsPerKg: 18, fight: 1.1,
    note: 'Red-spotted dawn hunter of the open water.',
  },
  {
    id: 'bass', name: 'Mossback Bass', shape: 'deep', pattern: 'stripe', rarity: 2,
    colors: { back: '#44543a', belly: '#d9dcb4', fin: '#6b7d52', mark: '#2c3826' },
    spots: { reeds: 6, open: 9, deep: 4 }, times: { dawn: 7, morning: 8, noon: 7, afternoon: 10, dusk: 9 },
    kg: [0.8, 3.4], cm: [30, 58], coinsPerKg: 15, fight: 1.35,
    note: 'Big mouth, bigger opinion about being caught.',
  },
  {
    id: 'catfish', name: 'Lantern Catfish', shape: 'catfish', pattern: 'plain', rarity: 3,
    colors: { back: '#3d4457', belly: '#9aa3b5', fin: '#565f75', mark: '#232936' },
    spots: { reeds: 0, open: 3, deep: 11 }, times: { dawn: 4, morning: 3, noon: 2, afternoon: 5, dusk: 13 },
    kg: [1.5, 6.5], cm: [45, 92], coinsPerKg: 14, fight: 1.6,
    note: 'Whiskers first, questions later. Loves the deep dark.',
  },
  {
    id: 'pike', name: 'Glass Pike', shape: 'pike', pattern: 'spots', rarity: 3,
    colors: { back: '#6d8261', belly: '#e6ead2', fin: '#93a67e', mark: '#42503a' },
    spots: { reeds: 3, open: 6, deep: 9 }, times: { dawn: 10, morning: 7, noon: 4, afternoon: 7, dusk: 9 },
    kg: [1.2, 5.2], cm: [52, 98], coinsPerKg: 20, fight: 1.8,
    note: 'A green torpedo with teeth like broken glass.',
  },
  {
    id: 'koi', name: 'Ember Koi', shape: 'koi', pattern: 'patches', rarity: 4,
    colors: { back: '#e8e0d0', belly: '#f6efe0', fin: '#e2703a', mark: '#c74b2a' },
    spots: { reeds: 4, open: 5, deep: 5 }, times: { dawn: 11, morning: 4, noon: 2, afternoon: 4, dusk: 12 },
    kg: [0.9, 3.8], cm: [38, 72], coinsPerKg: 45, fight: 1.5,
    note: 'White and ember-red. The lake keeps a few, for luck.',
  },
  {
    id: 'goldfin', name: 'Old Goldfin', shape: 'koi', pattern: 'plain', rarity: 5,
    colors: { back: '#d9a62e', belly: '#f6d97b', fin: '#e8b93f', mark: '#9c7014' },
    spots: { reeds: 0, open: 1, deep: 6 }, times: { dawn: 3, morning: 1, noon: 0, afternoon: 2, dusk: 8 },
    kg: [2.4, 7.5], cm: [55, 104], coinsPerKg: 80, fight: 2.2,
    note: 'The legend under the sunken lantern. Solid gold, they say.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}

/**
 * Pick which fish takes the bait at a spot, in a time band, on a bait whose `rare`
 * lifts the weight of rarity-3-and-up fish. Returns a species or null for no bite.
 */
export function pickSpecies(random, spotId, band, bait) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = (s.spots[spotId] ?? 0) * (s.times[band] ?? 0);
    if (s.rarity >= 3) w *= bait.rare;
    if (s.rarity >= 4) w *= bait.rare * 0.55;
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let roll = random() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

/** Roll one caught fish: size skews small, value follows weight and rarity. */
export function rollCatch(random, species) {
  const t = Math.pow(random(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = species.cm[0] + t * (species.cm[1] - species.cm[0]);
  const value = Math.max(1, Math.round(kg * species.coinsPerKg * (0.9 + random() * 0.3)));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, cm: Math.round(cm), value, t };
}
