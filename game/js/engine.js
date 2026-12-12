// Ember Ledger — game engine: seeded RNG, the branching map, combat,
// card effects, rewards. Rendering lives in ui.js; this file only mutates
// state G and queues floating-number / log events for the UI to show.
'use strict';
let _uid = 1;
const G = {
  screen: 'title', seed: 1, rngState: 1,
  hp: 72, maxHp: 72, gold: 60, deck: [], relics: [], potions: [null, null],
  map: [], here: null, floor: 0, kills: 0, cardsPlayed: 0, turns: 0,
  combat: null, reward: null, shop: null, event: null, floats: [], log: '',
  over: false, won: false,
};
function rng() { // mulberry32, seeded per run so ?seed= replays a run
  G.rngState |= 0; G.rngState = (G.rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(G.rngState ^ (G.rngState >>> 15), 1 | G.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = arr => arr[Math.floor(rng() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const hasRelic = id => G.relics.includes(id);
function mkCard(id, up) { return { id, up: !!up, uid: _uid++ }; }
function def(card) {
  const base = CARDS[card.id];
  if (!card.up || !base.up) return base;
  return Object.assign({}, base, base.up);
}
function cardText(card) {
  const d = def(card), parts = [];
  for (const [kind, v] of d.fx) {
    if (kind === 'dmg') parts.push(`Deal <b>${v}</b> damage.`);
    else if (kind === 'pierce') parts.push(`Deal <b>${v}</b> damage, ignoring Block.`);
    else if (kind === 'aoe') parts.push(`Deal <b>${v}</b> damage to ALL enemies.`);
    else if (kind === 'random') parts.push(`Deal <b>${v}</b> damage to a random enemy.`);
    else if (kind === 'dmgPerCard') parts.push(`Deal <b>${v}</b> damage for each card played this turn.`);
    else if (kind === 'bonusVuln') parts.push(`If the target is Vulnerable, deal <b>${v}</b> more.`);
    else if (kind === 'block') parts.push(`Gain <b>${v}</b> Block.`);
    else if (kind === 'draw') parts.push(`Draw <b>${v}</b> card${v > 1 ? 's' : ''}.`);
    else if (kind === 'energy') parts.push(`Gain <b>${v}</b> Energy.`);
    else if (kind === 'heal') parts.push(`Heal <b>${v}</b> HP.`);
    else if (kind === 'loseHp') parts.push(`Lose <b>${v}</b> HP.`);
    else if (kind === 'strength') parts.push(`Gain <b>${v}</b> Strength.`);
    else if (kind === 'vuln') parts.push(`Apply <b>${v}</b> Vulnerable.`);
    else if (kind === 'weakAll') parts.push(`Apply <b>${v}</b> Weak to ALL enemies.`);
    else if (kind === 'burn') parts.push(`Apply <b>${v}</b> Burn.`);
    else if (kind === 'burnAll') parts.push(`Apply <b>${v}</b> Burn to ALL enemies.`);
    else if (kind === 'plated') parts.push(`At the start of your turn, gain <b>${v}</b> Block.`);
    else if (kind === 'burnAura') parts.push(`At the start of your turn, apply <b>${v}</b> Burn to ALL enemies.`);
    else if (kind === 'exhaust') parts.push('<i>Exhaust.</i>');
  }
  return parts.join(' ');
}

/* ---------------- run & map ---------------- */
const ROWS = 12; // rows 0..11, then the boss
function newRun(seed) {
  G.seed = seed; G.rngState = seed;
  G.hp = G.maxHp = 72; G.gold = 60; G.kills = 0; G.cardsPlayed = 0; G.turns = 0;
  G.deck = ['strike','strike','strike','strike','strike','guard','guard','guard','guard','kindle'].map(id => mkCard(id));
  G.relics = ['bookmark']; G.potions = ['fire', null];
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.over = false; G.won = false; G.floor = 0; G.here = null;
  G.map = genMap(); G.screen = 'map'; G.log = '';
}
function genMap() {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const cols = r === 0 ? [1, 2] : shuffle([0, 1, 2, 3]).slice(0, ri(2, 3)).sort();
    rows.push(cols.map(c => ({ row: r, col: c, type: nodeType(r), next: [], done: false })));
  }
  rows.push([{ row: ROWS, col: 1.5, type: 'boss', next: [], done: false }]);
  for (let r = 0; r < ROWS; r++) {
    for (const n of rows[r]) {
      const targets = rows[r + 1].filter(m => Math.abs(m.col - n.col) <= 1.6);
      n.next = (targets.length ? targets : rows[r + 1]).map(m => [m.row, m.col]);
      if (n.next.length > 2) n.next = shuffle(n.next.slice()).slice(0, 2);
    }
    // every node in the next row must be reachable from somewhere
    for (const m of rows[r + 1]) {
      if (!rows[r].some(n => n.next.some(([rr, cc]) => rr === m.row && cc === m.col))) {
        const from = rows[r].reduce((a, b) => Math.abs(b.col - m.col) < Math.abs(a.col - m.col) ? b : a);
        from.next.push([m.row, m.col]);
      }
    }
  }
  return rows;
}
function nodeType(r) {
  if (r === 0) return 'combat';
  if (r === ROWS - 1) return 'rest';
  const roll = rng();
  if (r >= 4 && roll < 0.16) return 'elite';
  if (roll < 0.58) return 'combat';
  if (roll < 0.70) return 'event';
  if (roll < 0.82) return 'rest';
  if (roll < 0.93) return 'shop';
  return 'treasure';
}
const nodeAt = (r, c) => G.map[r].find(n => n.col === c);
function openNodes() {
  if (!G.here) return G.map[0];
  return nodeAt(G.here[0], G.here[1]).next.map(([r, c]) => nodeAt(r, c));
}

/* ---------------- combat ---------------- */
function encounterFor(node) {
  const r = node.row;
  if (node.type === 'boss') return ['auditor'];
  if (node.type === 'elite') return [pick(['knight', 'saint'])];
  const early = ['imp', 'hound', 'wraith'];
  const mid = ['imp', 'hound', 'wraith', 'beetle', 'moth'];
  const late = ['beetle', 'moth', 'golem', 'archivist', 'hound'];
  const pool = r < 3 ? early : r < 7 ? mid : late;
  const count = r < 2 ? 1 : (rng() < 0.55 ? 2 : 1);
  return Array.from({ length: count }, () => pick(pool));
}
function startCombat(node) {
  const scale = 1 + node.row * 0.034;
  const enemies = encounterFor(node).map((id, i) => {
    const e = ENEMIES[id], hp = Math.round(ri(e.hp[0], e.hp[1]) * (e.boss ? 1 : scale));
    return { id, idx: i, name: e.name, icon: e.icon, color: e.color, shape: e.shape,
      hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, burn: hasRelic('magnet') ? 1 : 0,
      moves: e.moves, moveIdx: ri(0, e.moves.length - 1), elite: !!e.elite, boss: !!e.boss };
  });
  G.combat = {
    node, enemies, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: shuffle(G.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    block: hasRelic('boots') ? 8 : 0, strength: hasRelic('anvil') ? 1 : 0,
    weak: 0, frail: 0, plated: 0, burnAura: 0, playedThisTurn: 0, busy: false,
  };
  G.screen = 'combat';
  startPlayerTurn(true);
  G.log = node.type === 'boss' ? 'The Auditor opens your ledger to its final page.'
    : node.type === 'elite' ? 'An elite bars the way — richer spoils, sharper teeth.'
    : 'Enemies approach. Their intents are shown above them.';
}
function intentOf(e) {
  const [kind, v, hits] = e.moves[e.moveIdx % e.moves.length];
  if (kind === 'attack') return { kind, label: `⚔ ${Math.max(0, Math.floor((v + e.strength) * (e.weak > 0 ? 0.75 : 1)))}`, cls: '' };
  if (kind === 'multi') return { kind, label: `⚔ ${Math.max(0, Math.floor((v + e.strength) * (e.weak > 0 ? 0.75 : 1)))}×${hits}`, cls: '' };
  if (kind === 'defend') return { kind, label: `🛡 ${v}`, cls: 'defend' };
  if (kind === 'buff') return { kind, label: `▲ Strength +${v}`, cls: 'buff' };
  if (kind === 'weaken') return { kind, label: `▼ Weak ${v}`, cls: 'buff' };
  return { kind, label: `▼ Frail ${v}`, cls: 'buff' };
}
function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function startPlayerTurn(first) {
  const c = G.combat;
  c.turn++; G.turns++;
  if (!first && !hasRelic('shield')) c.block = 0;
  if (c.plated) c.block += c.plated;
  if (c.burnAura) for (const e of alive()) { e.burn += c.burnAura; }
  c.energy = c.maxEnergy + (first && hasRelic('candle') ? 1 : 0);
  c.playedThisTurn = 0;
  drawCards(5 + (first && hasRelic('bookmark') ? 1 : 0));
  if (c.weak > 0 && !first) c.weak--;
  if (c.frail > 0 && !first) c.frail--;
}
const alive = () => G.combat.enemies.filter(e => e.hp > 0);
function float(who, text, cls) { G.floats.push({ who, text, cls: cls || '' }); }
function damageEnemy(e, amount, pierce) {
  if (e.hp <= 0) return;
  let dmg = amount;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (!pierce && e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed; dmg -= absorbed;
    if (absorbed > 0) float(e.idx, `🛡${absorbed}`, 'blocked');
  }
  if (dmg > 0) { e.hp -= dmg; float(e.idx, `-${dmg}`, 'hurt'); }
  if (e.hp <= 0) { e.hp = 0; G.kills++; float(e.idx, '✦', 'heal'); }
}
function damagePlayer(amount) {
  const c = G.combat;
  let dmg = amount;
  if (c.frail > 0) dmg = Math.floor(dmg * 1.5);
  if (c.block > 0) {
    const absorbed = Math.min(c.block, dmg);
    c.block -= absorbed; dmg -= absorbed;
    if (absorbed > 0) float('player', `🛡${absorbed}`, 'blocked');
  }
  if (dmg > 0) { G.hp -= dmg; float('player', `-${dmg}`, 'hurt'); }
}
function heal(n) { const before = G.hp; G.hp = Math.min(G.maxHp, G.hp + n); if (G.hp > before) float('player', `+${G.hp - before}`, 'heal'); }
function needsTarget(card) {
  return def(card).fx.some(([k]) => ['dmg', 'pierce', 'vuln', 'burn', 'bonusVuln', 'dmgPerCard'].includes(k));
}
function playCard(card, targetIdx) {
  const c = G.combat, d = def(card);
  if (c.energy < d.cost) return false;
  c.energy -= d.cost;
  c.hand = c.hand.filter(h => h.uid !== card.uid);
  const target = c.enemies[targetIdx] && c.enemies[targetIdx].hp > 0 ? c.enemies[targetIdx] : alive()[0];
  const str = c.strength, weakMult = c.weak > 0 ? 0.75 : 1;
  const hit = v => Math.max(0, Math.floor((v + str) * weakMult));
  let exhausts = d.type === 'power';
  for (const [kind, v] of d.fx) {
    if (kind === 'dmg' && target) damageEnemy(target, hit(v));
    else if (kind === 'pierce' && target) damageEnemy(target, hit(v), true);
    else if (kind === 'aoe') for (const e of alive()) damageEnemy(e, hit(v));
    else if (kind === 'random') { const a = alive(); if (a.length) damageEnemy(pick(a), hit(v)); }
    else if (kind === 'dmgPerCard' && target) damageEnemy(target, hit(v * c.playedThisTurn));
    else if (kind === 'bonusVuln' && target && target.vuln > 0) damageEnemy(target, hit(v));
    else if (kind === 'block') { c.block += v; float('player', `🛡+${v}`, 'blocked'); }
    else if (kind === 'draw') drawCards(v);
    else if (kind === 'energy') c.energy += v;
    else if (kind === 'heal') heal(v);
    else if (kind === 'loseHp') { G.hp -= v; float('player', `-${v}`, 'hurt'); }
    else if (kind === 'strength') { c.strength += v; float('player', `▲+${v}`, 'heal'); }
    else if (kind === 'vuln' && target) target.vuln += v;
    else if (kind === 'weakAll') for (const e of alive()) e.weak += v;
    else if (kind === 'burn' && target) target.burn += v;
    else if (kind === 'burnAll') for (const e of alive()) e.burn += v;
    else if (kind === 'plated') c.plated += v;
    else if (kind === 'burnAura') c.burnAura += v;
    else if (kind === 'exhaust') exhausts = true;
  }
  c.playedThisTurn++; G.cardsPlayed++;
  (exhausts ? c.exhaust : c.discard).push(card);
  return true;
}
function endTurn() {
  const c = G.combat;
  c.discard.push(...c.hand); c.hand = [];
  for (const e of alive()) {
    if (e.burn > 0) { // burn ticks before the enemy acts
      const wasBlock = e.block; e.block = 0;
      e.hp -= e.burn; float(e.idx, `🔥-${e.burn}`, 'hurt'); e.block = wasBlock; e.burn--;
      if (e.hp <= 0) { e.hp = 0; G.kills++; continue; }
    }
    e.block = 0;
    const [kind, v, hits] = e.moves[e.moveIdx % e.moves.length];
    e.moveIdx++;
    const atk = x => Math.max(0, Math.floor((x + e.strength) * (e.weak > 0 ? 0.75 : 1)));
    if (kind === 'attack') damagePlayer(atk(v));
    else if (kind === 'multi') for (let i = 0; i < hits; i++) damagePlayer(atk(v));
    else if (kind === 'defend') e.block += v;
    else if (kind === 'buff') e.strength += v;
    else if (kind === 'weaken') c.weak += v;
    else if (kind === 'frail') c.frail += v;
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    if (G.hp <= 0) break;
  }
  if (G.hp > 0 && alive().length) startPlayerTurn(false);
}
function combatWon() { return G.combat && alive().length === 0; }

/* ---------------- rewards & nodes ---------------- */
function rollCardChoices(n, elite) {
  const out = [], seen = new Set();
  while (out.length < n) {
    const roll = rng();
    const rarity = elite ? (roll < 0.35 ? 'rare' : roll < 0.8 ? 'uncommon' : 'common')
                         : (roll < 0.08 ? 'rare' : roll < 0.38 ? 'uncommon' : 'common');
    const pool = REWARD_POOL.filter(id => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) break;
    const id = pick(pool); seen.add(id); out.push(mkCard(id));
  }
  return out;
}
function rollRelic() {
  const pool = Object.keys(RELICS).filter(id => !G.relics.includes(id));
  return pool.length ? pick(pool) : null;
}
function gainRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === 'heart') { G.maxHp += 12; G.hp += 12; }
}
function makeReward(node) {
  const elite = node.type === 'elite', boss = node.type === 'boss';
  let gold = boss ? 120 : elite ? ri(45, 70) : ri(14, 28);
  if (hasRelic('purse')) gold = Math.round(gold * 1.4);
  G.reward = {
    node, gold, cards: boss ? [] : rollCardChoices(hasRelic('quillcase') ? 4 : 3, elite),
    relic: elite || boss ? rollRelic() : (rng() < 0.12 ? rollRelic() : null),
    potion: rng() < 0.35 ? pick(Object.keys(POTIONS)) : null, taken: false,
  };
  if (hasRelic('kettle')) heal(4);
  G.screen = 'reward';
}
function makeShop() {
  G.shop = {
    cards: rollCardChoices(4, false).map(c => ({ card: c, price: { common: 45, uncommon: 70, rare: 130 }[CARDS[c.id].rarity] + ri(-6, 10), sold: false })),
    relic: rollRelic(), relicPrice: 150, relicSold: false,
    potion: pick(Object.keys(POTIONS)), potionSold: false, removePrice: 75, removed: false,
  };
  G.screen = 'shop';
}
function finishNode(node) {
  node.done = true; G.here = [node.row, node.col]; G.floor = node.row + 1;
  G.combat = null;
  if (node.type === 'boss') { G.won = true; G.over = true; G.screen = 'victory'; return; }
  G.screen = 'map';
}
function enterNode(node) {
  G.floor = node.row + 1;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(node);
  else if (node.type === 'rest') { G.screen = 'rest'; G.pendingNode = node; }
  else if (node.type === 'shop') { makeShop(); G.pendingNode = node; }
  else if (node.type === 'event') { G.event = pick(EVENTS); G.screen = 'event'; G.pendingNode = node; }
  else if (node.type === 'treasure') {
    G.pendingNode = node;
    G.reward = { node, gold: ri(40, 70), cards: [], relic: rollRelic(), potion: pick(Object.keys(POTIONS)), taken: false, treasure: true };
    G.screen = 'reward';
  }
}
function usePotion(slot) {
  const id = G.potions[slot];
  if (!id || G.screen !== 'combat' || !G.combat) return false;
  const c = G.combat;
  if (id === 'fire') { const a = alive(); if (a.length) damageEnemy(pick(a), 14, true); }
  else if (id === 'block') { c.block += 14; float('player', '🛡+14', 'blocked'); }
  else if (id === 'energy') c.energy += 2;
  else if (id === 'heal') heal(12);
  G.potions[slot] = null;
  return true;
}
