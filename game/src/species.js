// species.js — the Duskwater's fish, spots, baits and gear: pure data.
// Every species prefers a spot, a depth, a time of day and a bait; the cast
// you choose is how you go looking for it. Rarity drives price and fight.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c4c9', priceMul: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', priceMul: 2.2 },
  rare:      { label: 'Rare',      color: '#6db7e8', priceMul: 5 },
  legendary: { label: 'Legendary', color: '#f2c14e', priceMul: 12 },
};

// depth: 0 shallow, 1 mid, 2 deep. times: dawn/day/dusk/night activity 0..1.
// shape: body length/height ratio, tail size, fin style, pattern for fishart.
export const SPECIES = [
  { id: 'minnow',   name: 'Lantern Minnow', rarity: 'common',    spot: [0, 1], depth: 0, bait: 'crumb',
    times: { dawn: .9, day: 1, dusk: .8, night: .3 }, kg: [.05, .22], fight: .25, base: 6,
    body: '#c9d6c5', belly: '#f2ecd8', accent: '#e8b64c', shape: { len: 2.6, tail: .8, fin: 'round', pattern: 'stripe' } },
  { id: 'perch',    name: 'Reed Perch',     rarity: 'common',    spot: [0, 1], depth: 0, bait: 'worm',
    times: { dawn: 1, day: .9, dusk: .7, night: .2 }, kg: [.2, .8], fight: .4, base: 10,
    body: '#8fae5c', belly: '#e6e0b8', accent: '#d96f32', shape: { len: 2.4, tail: .9, fin: 'spiky', pattern: 'bars' } },
  { id: 'dace',     name: 'Silver Dace',    rarity: 'common',    spot: [1, 2], depth: 1, bait: 'crumb',
    times: { dawn: .8, day: 1, dusk: .9, night: .4 }, kg: [.15, .6], fight: .45, base: 11,
    body: '#b9cdd6', belly: '#f4f6f2', accent: '#5f8fa8', shape: { len: 3.0, tail: 1, fin: 'round', pattern: 'stripe' } },
  { id: 'bream',    name: 'Duskwater Bream', rarity: 'common',   spot: [0, 1, 2], depth: 1, bait: 'worm',
    times: { dawn: .7, day: .8, dusk: 1, night: .5 }, kg: [.4, 1.6], fight: .5, base: 14,
    body: '#a89a6b', belly: '#e8ddba', accent: '#7a6a3f', shape: { len: 1.9, tail: .8, fin: 'round', pattern: 'scales' } },
  { id: 'pikelet',  name: 'Pikelet',        rarity: 'uncommon',  spot: [0, 2], depth: 0, bait: 'minnowbait',
    times: { dawn: 1, day: .7, dusk: .9, night: .3 }, kg: [.5, 2.2], fight: .8, base: 16,
    body: '#6f8f57', belly: '#dfe3c0', accent: '#42592f', shape: { len: 3.8, tail: .9, fin: 'pointy', pattern: 'spots' } },
  { id: 'trout',    name: 'Copper Trout',   rarity: 'uncommon',  spot: [2, 1], depth: 1, bait: 'fly',
    times: { dawn: 1, day: .8, dusk: 1, night: .25 }, kg: [.4, 1.8], fight: .85, base: 18,
    body: '#b07a4a', belly: '#f0ddba', accent: '#c94f38', shape: { len: 3.0, tail: 1, fin: 'round', pattern: 'spots' } },
  { id: 'eel',      name: 'Silt Eel',       rarity: 'uncommon',  spot: [1, 3], depth: 2, bait: 'worm',
    times: { dawn: .3, day: .35, dusk: .8, night: 1 }, kg: [.6, 2.6], fight: .9, base: 20,
    body: '#5c6650', belly: '#b9bfa4', accent: '#39412f', shape: { len: 5.2, tail: .5, fin: 'ribbon', pattern: 'plain' } },
  { id: 'carp',     name: 'Amber Carp',     rarity: 'uncommon',  spot: [0, 1], depth: 2, bait: 'crumb',
    times: { dawn: .6, day: .9, dusk: .9, night: .5 }, kg: [1, 4.5], fight: 1.0, base: 17,
    body: '#c08a3e', belly: '#f2ddae', accent: '#8a5a22', shape: { len: 2.5, tail: 1.1, fin: 'round', pattern: 'scales' } },
  { id: 'walleye',  name: 'Mooneye',        rarity: 'rare',      spot: [2, 3], depth: 1, bait: 'minnowbait',
    times: { dawn: .4, day: .3, dusk: .9, night: 1 }, kg: [.8, 3.4], fight: 1.15, base: 26,
    body: '#7d8b99', belly: '#e3e8ea', accent: '#e8e3b0', shape: { len: 3.1, tail: 1, fin: 'spiky', pattern: 'bars' } },
  { id: 'catfish',  name: 'Old Whiskers',   rarity: 'rare',      spot: [1, 3], depth: 2, bait: 'liver',
    times: { dawn: .35, day: .3, dusk: .8, night: 1 }, kg: [2, 9], fight: 1.35, base: 24,
    body: '#46586a', belly: '#c9cfc4', accent: '#2e3d4c', shape: { len: 3.2, tail: .9, fin: 'round', pattern: 'whiskers' } },
  { id: 'koi',      name: 'Ember Koi',      rarity: 'rare',      spot: [0, 2], depth: 0, bait: 'crumb',
    times: { dawn: .9, day: .8, dusk: 1, night: .4 }, kg: [.7, 3], fight: 1.1, base: 34,
    body: '#e8e2d4', belly: '#faf6ea', accent: '#d9542b', shape: { len: 2.7, tail: 1.4, fin: 'flowy', pattern: 'patches' } },
  { id: 'sturgeon', name: 'Stone Sturgeon', rarity: 'rare',      spot: [2, 3], depth: 2, bait: 'liver',
    times: { dawn: .5, day: .5, dusk: .7, night: .8 }, kg: [3, 14], fight: 1.6, base: 30,
    body: '#8b8d84', belly: '#d8d5c4', accent: '#5c5e52', shape: { len: 3.6, tail: 1.1, fin: 'pointy', pattern: 'plates' } },
  { id: 'ghost',    name: 'Ghost Pike',     rarity: 'legendary', spot: [3, 2], depth: 1, bait: 'minnowbait',
    times: { dawn: .2, day: .1, dusk: .6, night: 1 }, kg: [2, 7], fight: 1.9, base: 55,
    body: '#dfe8e4', belly: '#ffffff', accent: '#9fd8c9', shape: { len: 4.0, tail: 1, fin: 'pointy', pattern: 'glow' } },
  { id: 'levi',     name: 'Lantern Leviathan', rarity: 'legendary', spot: [3], depth: 2, bait: 'liver',
    times: { dawn: .15, day: .1, dusk: .5, night: 1 }, kg: [6, 22], fight: 2.4, base: 70,
    body: '#3d5a6e', belly: '#a8c4c9', accent: '#f2c14e', shape: { len: 3.4, tail: 1.3, fin: 'flowy', pattern: 'glow' } },
];

export const SPOTS = [
  { name: 'Reed Shallows', unlockDay: 1, note: 'Warm shallows, eager small fish.',
    sky: ['#f2a65a', '#7a4a6e'], water: ['#2e6e7e', '#173a4a'], deco: 'reeds' },
  { name: 'The Old Pier', unlockDay: 1, note: 'Deep water off the pier end.',
    sky: ['#e8875a', '#5c4470'], water: ['#2a5f7e', '#122f47'], deco: 'pier' },
  { name: 'Rocky Cove', unlockDay: 2, note: 'Trout and pike hunt the rocks.',
    sky: ['#d97a5e', '#4a3a63'], water: ['#275a72', '#0f2a3d'], deco: 'rocks' },
  { name: 'Moonlit Deep', unlockDay: 3, note: 'What glows down there is not the moon.',
    sky: ['#8a6a8e', '#232a4a'], water: ['#1d4666', '#081c30'], deco: 'moon' },
];

export const BAITS = [
  { id: 'crumb',      name: 'Bread Crumb',  price: 0,  note: 'Free. Small mouths love it.' },
  { id: 'worm',       name: 'Night Worm',   price: 4,  note: 'Perch, bream and eels.' },
  { id: 'fly',        name: 'Dusk Fly',     price: 7,  note: 'Trout rise for it at dusk.' },
  { id: 'minnowbait', name: 'Live Minnow',  price: 9,  note: 'Predators cannot resist.' },
  { id: 'liver',      name: 'Chicken Liver', price: 12, note: 'For the big bottom-feeders.' },
];

// Gear levels 0..3 per track; each level is bought once, in order.
export const GEAR = [
  { id: 'rod',     name: 'Rod',     levels: ['Bamboo Rod', 'Split-Cane Rod', 'Carbon Rod', 'Lanternwood Rod'],
    prices: [0, 60, 160, 380], note: 'Longer casts, deeper water.' },
  { id: 'line',    name: 'Line',    levels: ['Cotton Line', 'Braided Line', 'Silk Line', 'Moonthread Line'],
    prices: [0, 50, 140, 320], note: 'Holds more tension before snapping.' },
  { id: 'reel',    name: 'Reel',    levels: ['Hand Reel', 'Brass Reel', 'Gear Reel', 'Clockwork Reel'],
    prices: [0, 55, 150, 340], note: 'Reels faster, tires fish sooner.' },
  { id: 'lantern', name: 'Lantern', levels: ['Candle Jar', 'Oil Lantern', 'Storm Lantern', 'Moon Lantern'],
    prices: [0, 45, 120, 300], note: 'Brighter nights, rarer visitors.' },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function baitById(id) { return BAITS.find((b) => b.id === id); }

// How likely this species is to take the bait in the current conditions.
export function biteWeight(sp, { spot, depth, phase, bait, lantern }) {
  let w = { common: 100, uncommon: 42, rare: 13, legendary: 2.6 }[sp.rarity];
  w *= sp.spot.includes(spot) ? 1 : 0.12;
  w *= sp.depth === depth ? 1 : (Math.abs(sp.depth - depth) === 1 ? 0.35 : 0.08);
  w *= 0.15 + sp.times[phase];
  w *= sp.bait === bait ? 2.4 : 0.55;
  if (phase === 'night') w *= 1 + lantern * 0.35 * (sp.rarity === 'common' ? 0.3 : 1);
  return w;
}

export function rollCatch(rng, sp) {
  const t = Math.pow(rng.next(), 1.6); // most fish are modest; trophies are earned
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 2));
  const value = Math.max(2, Math.round(sp.base * RARITY[sp.rarity].priceMul * (0.55 + kg / sp.kg[1] * 1.15)));
  return { kg: Math.round(kg * 100) / 100, cm, value, trophy: t > 0.86 };
}
