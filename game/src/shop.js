// The lakeside shop: sell the creel, buy rods and bait. Pure bookkeeping here;
// render-hud.js draws the panel and simulation.js routes the keys and clicks.

import { BAITS, RODS } from './config.js';
import { creelValue, say } from './state.js';
import { sfx } from './audio.js';

/** The rows the shop panel shows, in key order 1..7. */
export function shopRows(state) {
  const rows = [
    {
      id: 'sell', name: 'Sell the whole creel',
      detail: state.creel.length ? `${state.creel.length} fish on ice` : 'creel is empty',
      price: -creelValue(state), action: 'sell',
    },
  ];
  RODS.forEach((r, i) => {
    if (i === 0) return;
    rows.push({
      id: r.id, name: r.name, detail: r.blurb, price: r.price, action: 'rod', index: i,
      owned: state.rodIndex >= i,
    });
  });
  BAITS.forEach((b, i) => {
    rows.push({
      id: b.id, name: `${b.name} ×5`, detail: `${b.blurb} (have ${state.baitCounts[b.id]})`,
      price: b.price * 5, action: 'bait', index: i,
    });
  });
  return rows;
}

export function buyRow(state, row) {
  if (!row) return;
  if (row.action === 'sell') {
    if (!state.creel.length) { sfx.denied(); say(state, 'Nothing to sell yet. The lake is waiting.'); return; }
    const gained = creelValue(state);
    state.coins += gained;
    state.dayEarned += gained;
    state.creel = [];
    sfx.coin();
    say(state, `Sold the creel for ${gained} coins.`);
    return;
  }
  if (row.owned) { sfx.denied(); say(state, 'Already yours, and well loved.'); return; }
  if (state.coins < row.price) {
    sfx.denied();
    say(state, `That is ${row.price} coins — you have ${state.coins}. Fish first.`);
    return;
  }
  state.coins -= row.price;
  if (row.action === 'rod') {
    state.rodIndex = row.index;
    say(state, `${RODS[row.index].name} in hand. Cast further, hold steadier.`);
  } else {
    const b = BAITS[row.index];
    state.baitCounts[b.id] += 5;
    state.baitIndex = row.index;
    say(state, `Five ${b.name.toLowerCase()}s in the tin, and one on the hook.`);
  }
  sfx.buy();
}
