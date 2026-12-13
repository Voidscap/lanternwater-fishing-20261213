// The rules, stepped at a fixed rate: aim and cast, wait and read the bobber,
// hook in the window, then the fight — reel to close distance, ease off when the
// fish surges, and never let the line go slack or sing too tight.

import { BAITS, DAY, FIELD, FISHER, SPOTS, spotAt, timeBand } from './config.js';
import { PHASE, bait, nextDay, recordCatch, rod, say } from './state.js';
import { pickSpecies, rollCatch } from './species.js';
import { range } from './random.js';
import { buyRow, shopRows } from './shop.js';
import { sfx } from './audio.js';

export function splash(state, x, y, count, spread = 90) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x, y, vx: range(state.random, -spread, spread), vy: range(state.random, -190, -40),
      life: range(state.random, 0.35, 0.8), age: 0, r: range(state.random, 1.6, 3.6),
    });
  }
  state.ripples.push({ x, y: FIELD.waterY + 4, r: 6, age: 0, life: 1.6 });
}

function advanceClock(state, minutes) {
  state.minutes = Math.min(DAY.end, state.minutes + minutes);
  if (state.minutes >= DAY.end && state.phase !== PHASE.FIGHT && state.phase !== PHASE.CATCH) {
    state.phase = PHASE.DAY_END;
    state.cast = null;
    state.wait = null;
    say(state, 'Last light. Time to count the day.');
  }
}

function startCast(state) {
  const b = bait(state);
  if (state.baitCounts[b.id] <= 0) {
    // Fall back to any bait in the tin, or send the player to the shop.
    const stocked = BAITS.findIndex((x) => state.baitCounts[x.id] > 0);
    if (stocked < 0) {
      say(state, 'Out of bait! Press B for the shop.');
      sfx.denied();
      return;
    }
    state.baitIndex = stocked;
    say(state, `Out of ${b.name.toLowerCase()}s — switched to ${BAITS[stocked].name.toLowerCase()}.`);
  }
  const targetX = Math.min(state.aimX, rod(state).reach);
  const fromX = FISHER.rodTipX;
  const fromY = FISHER.rodTipY;
  const flight = 0.85 + (targetX - fromX) / 1400;
  state.cast = {
    x: fromX, y: fromY, t: 0, flight, fromX, fromY, targetX,
    targetY: FIELD.waterY + 6, spotId: spotAt(targetX).id,
  };
  state.phase = PHASE.FLIGHT;
  state.stats.casts += 1;
  sfx.cast();
}

function landCast(state) {
  const c = state.cast;
  c.x = c.targetX;
  c.y = c.targetY;
  splash(state, c.x, FIELD.waterY + 2, 16);
  sfx.splash();
  const spot = spotAt(c.x);
  const species = pickSpecies(state.random, spot.id, timeBand(state.minutes), bait(state));
  const waitSeconds = range(state.random, 2.2, 6.5) / bait(state).biteSpeed;
  const nibbles = [];
  const nibbleCount = Math.floor(range(state.random, 0, 3.4));
  for (let i = 0; i < nibbleCount; i += 1) nibbles.push(range(state.random, 0.7, Math.max(0.8, waitSeconds - 0.5)));
  state.wait = { elapsed: 0, biteAt: waitSeconds, nibbles: nibbles.sort((a, b2) => a - b2), species, dip: 0 };
  state.phase = PHASE.WAITING;
  say(state, `${spot.name}. Watch the bobber — small dips are lies, the big one is truth.`);
}

function hookFish(state) {
  const species = state.wait.species;
  state.baitCounts[bait(state).id] = Math.max(0, state.baitCounts[bait(state).id] - 1);
  state.stats.hooked += 1;
  const size = 0.7 + Math.pow(state.random(), 1.4) * 0.8;
  state.fight = {
    species, size,
    distance: 1, // 1 = at the cast point, 0 = at the dock
    stamina: species.fight * size,
    maxStamina: species.fight * size,
    tension: 34, slack: 0,
    surge: 0, surgeAt: range(state.random, 1.6, 3.2), surgeWarn: 0,
    leap: 0, leapAt: range(state.random, 1, 2.4),
    reelClick: 0, strainAt: 0,
  };
  state.phase = PHASE.FIGHT;
  splash(state, state.cast.x, FIELD.waterY + 2, 26, 130);
  sfx.hook();
  sfx.splash(true);
  say(state, `Hooked! Hold to reel, ease off when it surges.`);
}

function loseFish(state, why) {
  state.stats.escaped += 1;
  state.fight = null;
  state.cast = null;
  state.wait = null;
  state.phase = PHASE.AIM;
  say(state, why);
  advanceClock(state, 6);
}

function landFish(state) {
  const f = state.fight;
  const caught = rollCatch(state.random, f.species);
  // The fight you just had was against this fish: big fighters weigh more.
  caught.kg = Math.round(Math.min(f.species.kg[1], caught.kg * (0.75 + f.size * 0.45)) * 100) / 100;
  caught.value = Math.max(1, Math.round(caught.kg * f.species.coinsPerKg));
  const isNew = recordCatch(state, caught);
  state.lastCatch = { ...caught, isNew };
  splash(state, FISHER.x + 150, FIELD.waterY + 2, 34, 150);
  sfx.splash(true);
  sfx.catchJingle(f.species.rarity);
  state.fight = null;
  state.cast = null;
  state.wait = null;
  state.phase = PHASE.CATCH;
}

function stepFight(state, input, dt) {
  const f = state.fight;
  const strength = rod(state).strength;
  f.surgeAt -= dt;
  f.leapAt -= dt;
  if (f.surgeAt <= 0.55 && f.surge <= 0) f.surgeWarn = 1; // tail-slap telegraph
  if (f.surgeAt <= 0) {
    f.surge = range(state.random, 0.7, 1.25);
    f.surgeAt = range(state.random, 2.0, 3.8) / Math.max(0.5, f.species.fight * 0.8);
    f.surgeWarn = 0;
    splash(state, fishX(state), FIELD.waterY + 2, 12, 110);
  }
  if (f.surge > 0) f.surge -= dt;
  if (f.leapAt <= 0) { f.leap = 0.85; f.leapAt = range(state.random, 2.2, 4.2); }
  if (f.leap > 0) f.leap -= dt;

  const surging = f.surge > 0;
  if (input.held) {
    // Reeling: close distance, drain stamina, build tension — faster while it surges.
    const pull = (surging ? 0.028 : 0.085) * strength;
    f.distance -= pull * dt * (1.25 - f.species.fight * 0.22);
    f.stamina -= dt * (surging ? 0.10 : 0.30) * strength;
    f.tension += dt * (surging ? 46 : 17) * f.species.fight / strength;
    f.slack = Math.max(0, f.slack - dt * 2);
    f.reelClick -= dt;
    if (f.reelClick <= 0) { sfx.reel(); f.reelClick = 0.09; }
  } else {
    f.tension -= dt * 42;
    if (surging) f.distance += dt * 0.055 * f.species.fight; // it runs while you ease off
    else f.distance += dt * 0.006;
    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 0.012);
    if (f.tension < 12) f.slack += dt; else f.slack = Math.max(0, f.slack - dt * 1.5);
  }
  f.tension = Math.max(0, Math.min(112, f.tension));
  f.distance = Math.min(1.12, f.distance);
  if (f.tension > 88 && state.time - f.strainAt > 0.5) { sfx.strain(); f.strainAt = state.time; }
  if (state.random() < dt * 6) splash(state, fishX(state), FIELD.waterY + 2, 3, 60);

  if (f.tension >= 110) { sfx.snap(); loseFish(state, 'Snap! Too tight through the surge — the line parted.'); return; }
  if (f.slack > 1.6) { loseFish(state, 'Slack line… it shook the hook and was gone.'); return; }
  if (f.distance <= 0.02 || f.stamina <= 0) { landFish(state); return; }
  advanceClock(state, dt * 0.9);
}

/** Where the hooked fish is on screen, from its distance along the line. */
export function fishX(state) {
  if (!state.fight || !state.cast) return 700;
  const near = FISHER.x + 150;
  return near + (state.cast.targetX - near) * Math.max(0, state.fight.distance);
}

function handlePress(state, input) {
  switch (state.phase) {
    case PHASE.TITLE:
      state.phase = PHASE.AIM;
      say(state, 'Dawn on Lanternwater. Aim with the mouse, hold to charge, release to cast.');
      break;
    case PHASE.AIM:
      state.charging = true;
      state.power = 0;
      break;
    case PHASE.WAITING:
      // Struck too early: the fish was only tasting.
      state.wait = null;
      state.cast = null;
      state.phase = PHASE.AIM;
      state.baitCounts[bait(state).id] = Math.max(0, state.baitCounts[bait(state).id] - 1);
      say(state, 'Too soon — that dip was a nibble, not a bite. Bait gone.');
      sfx.splash();
      advanceClock(state, 5);
      break;
    case PHASE.BITE:
      hookFish(state);
      break;
    case PHASE.CATCH:
      state.phase = PHASE.AIM;
      say(state, 'Into the creel it goes. Press B to sell, or cast again.');
      advanceClock(state, DAY.castMinutes * 0.4);
      break;
    case PHASE.DAY_END:
      nextDay(state);
      break;
    default:
      break;
  }
}

function handleRelease(state) {
  if (state.phase === PHASE.AIM && state.charging) {
    state.charging = false;
    // Power trims the landing point: a soft cast falls short of the aim marker.
    const reach = rod(state).reach;
    const wanted = Math.min(state.aimX, reach);
    const landed = FISHER.rodTipX + (wanted - FISHER.rodTipX) * (0.45 + 0.55 * state.power);
    state.aimX = Math.max(SPOTS[0].x0 - 30, Math.min(reach, landed));
    startCast(state);
    advanceClock(state, DAY.castMinutes);
  }
}

export function step(state, input, dt) {
  state.time += dt;
  for (const p of state.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) { r.age += dt; r.r += dt * 46; }
  state.ripples = state.ripples.filter((r) => r.age < r.life);

  if (input.pressed) handlePress(state, input);
  if (input.released) handleRelease(state);

  if (input.key === 'KeyM') { state.muted = !state.muted; say(state, state.muted ? 'Sound off.' : 'Sound on.'); }
  if (input.key === 'KeyB' && (state.phase === PHASE.AIM || state.phase === PHASE.CATCH || state.phase === PHASE.TITLE)) {
    state.shopReturn = state.phase === PHASE.TITLE ? PHASE.AIM : state.phase;
    state.phase = PHASE.SHOP;
  } else if (state.phase === PHASE.SHOP) {
    if (input.key === 'KeyB' || input.key === 'Escape') state.phase = state.shopReturn;
    else if (input.key && input.key.startsWith('Digit')) {
      const row = shopRows(state)[Number(input.key.slice(5)) - 1];
      if (row) buyRow(state, row);
    } else if (input.clickedRow !== undefined && input.clickedRow >= 0) {
      buyRow(state, shopRows(state)[input.clickedRow]);
    }
  }
  if (input.key === 'KeyQ' || input.key === 'KeyE') {
    const dir = input.key === 'KeyQ' ? -1 : 1;
    for (let i = 1; i <= BAITS.length; i += 1) {
      const idx = (state.baitIndex + dir * i + BAITS.length * 2) % BAITS.length;
      if (state.baitCounts[BAITS[idx].id] > 0) { state.baitIndex = idx; break; }
    }
    say(state, `Bait: ${bait(state).name} (${state.baitCounts[bait(state).id]} in the tin). Q/E to swap.`);
  }

  switch (state.phase) {
    case PHASE.AIM: {
      if (input.aimX !== null) state.aimX = Math.max(400, Math.min(1220, input.aimX));
      if (input.left) state.aimX = Math.max(400, state.aimX - 340 * dt);
      if (input.right) state.aimX = Math.min(1220, state.aimX + 340 * dt);
      if (state.charging) state.power = Math.min(1, state.power + dt * 0.85);
      break;
    }
    case PHASE.FLIGHT: {
      const c = state.cast;
      c.t += dt / c.flight;
      const t = Math.min(1, c.t);
      c.x = c.fromX + (c.targetX - c.fromX) * t;
      c.y = c.fromY + (c.targetY - c.fromY) * t - Math.sin(t * Math.PI) * 150;
      if (c.t >= 1) landCast(state);
      break;
    }
    case PHASE.WAITING: {
      const w = state.wait;
      w.elapsed += dt;
      w.dip = Math.max(0, w.dip - dt * 3);
      while (w.nibbles.length && w.elapsed >= w.nibbles[0]) {
        w.nibbles.shift();
        w.dip = 0.45;
        state.ripples.push({ x: state.cast.x, y: FIELD.waterY + 4, r: 4, age: 0, life: 1.1 });
        sfx.nibble();
      }
      if (w.elapsed >= w.biteAt) {
        if (!w.species) {
          state.wait = null; state.cast = null; state.phase = PHASE.AIM;
          say(state, 'Nothing here but weed. Try another spot or another hour.');
          advanceClock(state, 8);
        } else {
          state.phase = PHASE.BITE;
          w.biteWindow = rod(state).window;
          w.dip = 1;
          splash(state, state.cast.x, FIELD.waterY + 2, 10, 70);
          sfx.bite();
        }
      }
      advanceClock(state, dt * DAY.waitMinutesPerSecond);
      break;
    }
    case PHASE.BITE: {
      const w = state.wait;
      w.biteWindow -= dt;
      w.dip = 1;
      if (w.biteWindow <= 0) {
        state.wait = null; state.cast = null; state.phase = PHASE.AIM;
        state.baitCounts[bait(state).id] = Math.max(0, state.baitCounts[bait(state).id] - 1);
        say(state, 'Gone. It took the bait and left a ring on the water.');
        advanceClock(state, 5);
      }
      break;
    }
    case PHASE.FIGHT:
      stepFight(state, input, dt);
      break;
    default:
      break;
  }
  return state;
}
