// Ember Ledger — rendering and input. All rules live in engine.js.
'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
let selectedUid = null, pickMode = null; // pickMode: {title, filter, onPick}
const NODE_ICON = { combat: '⚔️', elite: '💀', rest: '🛏️', shop: '🪙', event: '❓', treasure: '🎁', boss: '⚖️' };
const NODE_NAME = { combat: 'Combat', elite: 'Elite — relic reward', rest: 'Rest — heal or upgrade', shop: 'Shop', event: 'Event', treasure: 'Treasure', boss: 'THE AUDITOR — final boss' };

/* ---------- creature art (inline SVG, drawn per shape) ---------- */
function creatureSVG(shape, color) {
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9b0"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#1a0d04"/>`;
  const extras = {
    horns: `<path d="M38 44 Q22 16 8 22 Q26 30 30 52Z" fill="#e8dcc0"/><path d="M122 44 Q138 16 152 22 Q134 30 130 52Z" fill="#e8dcc0"/>`,
    beast: `<path d="M34 40 L22 12 L52 30Z" fill="${color}"/><path d="M126 40 L138 12 L108 30Z" fill="${color}"/><path d="M58 108 l7 14 7-14M88 108 l7 14 7-14" fill="#fff3d6"/>`,
    ghost: `<path d="M30 150 q10-16 20 0 q10-16 20 0 q10-16 20 0 q10-16 20 0 q10-16 20 0 l0-8 l-100 0Z" fill="${color}" opacity=".85"/>`,
    shell: `<path d="M80 18 a58 58 0 0 1 58 58 l-116 0 a58 58 0 0 1 58-58Z" fill="${color}" stroke="#2c1c08" stroke-width="3"/><path d="M80 18 v58M45 30 q14 22 12 46M115 30 q-14 22-12 46" stroke="#2c1c08" stroke-width="3" fill="none"/>`,
    wings: `<ellipse cx="24" cy="78" rx="26" ry="46" fill="${color}" opacity=".65" transform="rotate(24 24 78)"/><ellipse cx="136" cy="78" rx="26" ry="46" fill="${color}" opacity=".65" transform="rotate(-24 136 78)"/>`,
    golem: `<rect x="34" y="26" width="92" height="86" rx="16" fill="${color}"/><rect x="14" y="52" width="26" height="70" rx="12" fill="${color}"/><rect x="120" y="52" width="26" height="70" rx="12" fill="${color}"/><path d="M50 40 l18 20 M104 34 l-12 24" stroke="#141a20" stroke-width="4"/>`,
    owl: `<circle cx="58" cy="62" r="21" fill="#f3e5c8"/><circle cx="102" cy="62" r="21" fill="#f3e5c8"/><path d="M74 84 h12 l-6 10Z" fill="#e8a33d"/>`,
    knight: `<path d="M80 6 l14 30 h-28Z" fill="#c93b3b"/><rect x="42" y="34" width="76" height="66" rx="18" fill="${color}"/><rect x="56" y="58" width="48" height="9" rx="4" fill="#10151d"/>`,
    saint: `<circle cx="80" cy="30" r="24" fill="none" stroke="#ffd76a" stroke-width="5"/><path d="M52 148 q4-70 28-84 q24 14 28 84Z" fill="${color}"/>`,
    boss: `<path d="M80 4 l10 34 h-20Z" fill="#c9a24b"/><path d="M20 60 h120 M34 60 l-14 30 a18 12 0 0 0 28 0Z M126 60 l-14 30 a18 12 0 0 0 28 0Z" stroke="#c9a24b" stroke-width="5" fill="none"/><path d="M44 158 q6-78 36-92 q30 14 36 92Z" fill="${color}"/>`,
  };
  const body = ['golem', 'knight', 'saint', 'boss', 'shell'].includes(shape) ? '' :
    `<ellipse cx="80" cy="94" rx="52" ry="60" fill="${color}"/><ellipse cx="80" cy="112" rx="32" ry="38" fill="rgba(255,255,255,.16)"/>`;
  const eyes = shape === 'owl' ? eye(58, 62, 8) + eye(102, 62, 8)
    : shape === 'knight' ? '' : eye(62, 76, 8) + eye(98, 76, 8);
  const mouth = ['beast', 'owl', 'knight'].includes(shape) ? '' :
    `<path d="M64 104 q16 10 32 0" stroke="#1a0d04" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 160 165" aria-hidden="true">${extras[shape] || ''}${body}${eyes}${mouth}</svg>`;
}
const playerSVG = `<svg viewBox="0 0 160 175" aria-hidden="true">
  <path d="M80 8 q44 10 40 58 q-2 30-40 34 q-38-4-40-34 q-4-48 40-58Z" fill="#274b4a"/>
  <ellipse cx="80" cy="62" rx="27" ry="30" fill="#e8c39a"/>
  <circle cx="70" cy="60" r="3.4" fill="#1a0d04"/><circle cx="90" cy="60" r="3.4" fill="#1a0d04"/>
  <path d="M71 76 q9 6 18 0" stroke="#1a0d04" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M38 168 q6-62 42-68 q36 6 42 68Z" fill="#1d3a39"/>
  <path d="M80 100 v68" stroke="#c9a24b" stroke-width="4"/>
  <rect x="98" y="118" width="34" height="44" rx="4" fill="#7c3208" transform="rotate(10 115 140)"/>
  <rect x="103" y="124" width="24" height="32" fill="#f3e5c8" transform="rotate(10 115 140)"/>
  <circle cx="34" cy="120" r="11" fill="#ff7a2f"/><circle cx="34" cy="120" r="6" fill="#ffb347"/>
</svg>`;

/* ---------- shared bits ---------- */
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function cardEl(card, opts) {
  opts = opts || {};
  const d = def(card), el = document.createElement('div');
  el.className = `card ${d.type} ${d.rarity}${card.up ? ' upgraded' : ''}`;
  if (opts.unaffordable) el.classList.add('unaffordable');
  if (opts.selected) el.classList.add('selected');
  if (opts.rot !== undefined) el.style.transform = `rotate(${opts.rot}deg) translateY(${Math.abs(opts.rot) * 2.2}px)`;
  el.innerHTML = `<div class="cost">${d.cost}</div><div class="cname">${d.name}${card.up ? '+' : ''}</div>
    <div class="cart">${d.icon}</div><div class="ctype">${d.type} · ${d.rarity}</div>
    <div class="ctext">${cardText(card)}</div>`;
  if (opts.onClick) el.addEventListener('click', () => opts.onClick(card, el));
  return el;
}
function hpBar(hp, max, cls) {
  return `<div class="hpbar ${cls || ''}"><i style="width:${Math.max(0, hp / max * 100)}%"></i><span>${hp} / ${max}</span></div>`;
}
function renderHUD() {
  const relics = G.relics.map(id => `<div class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</div>`).join('');
  const potions = G.potions.map((id, i) => id
    ? `<div class="potion full" data-potion="${i}" title="${POTIONS[id].name}: ${POTIONS[id].text} (click in combat to use)">${POTIONS[id].icon}</div>`
    : '<div class="potion" title="Empty potion slot">·</div>').join('');
  $('hud').innerHTML = `
    <span class="hud-item">❤️ ${hpBar(G.hp, G.maxHp)}</span>
    <span class="hud-item">🪙 <b>${G.gold}</b></span>
    <span class="hud-item">🗺️ Floor <b>${Math.min(G.floor, ROWS + 1)} / ${ROWS + 1}</b></span>
    <span class="relic-row">${relics}</span><span class="relic-row">${potions}</span>`;
  $('deck-count').textContent = G.deck.length;
  document.querySelectorAll('[data-potion]').forEach(el =>
    el.addEventListener('click', () => { if (usePotion(+el.dataset.potion)) { Sound.power(); afterAction(); } }));
}
function flushFloats() {
  for (const f of G.floats) {
    const host = f.who === 'player' ? $('fighter-player') : document.querySelector(`[data-enemy="${f.who}"]`);
    if (!host) continue;
    const s = document.createElement('div');
    s.className = 'float-num ' + f.cls; s.textContent = f.text;
    s.style.marginLeft = (Math.random() * 44 - 22) + 'px';
    host.appendChild(s); setTimeout(() => s.remove(), 1050);
  }
  G.floats = [];
}
function banner(text) {
  let b = $('turn-banner');
  if (!b) { b = document.createElement('div'); b.id = 'turn-banner'; stage.appendChild(b); }
  b.textContent = text; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

/* ---------- screens ---------- */
function render() {
  renderHUD();
  document.body.classList.toggle('in-combat', G.screen === 'combat');
  ({ title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
     rest: renderRest, shop: renderShop, event: renderEvent,
     victory: () => renderEnd(true), gameover: () => renderEnd(false) }[G.screen] || renderTitle)();
  flushFloats();
}
function renderTitle() {
  stage.innerHTML = `<div class="screen">
    <h1 class="title">EMBER LEDGER</h1>
    <p class="subtitle">Every debt is written in ash. Climb thirteen floors, build a deck of fire and ink,<br>and settle your account with the Auditor.</p>
    <button class="big-btn" id="btn-start">▶ &nbsp;Begin the Climb</button>
    <div class="howto">
      <div><b>⚔️ Read the intent</b>Enemies announce their next move above their heads. Block the big hits, race the buffs.</div>
      <div><b>🃏 Build as you climb</b>Win fights to draft new cards. Rest to upgrade, shop to trim, events to gamble.</div>
      <div><b>🔥 Combos win runs</b>Mark Target + Executioner's Note. Stoke + Grand Strategy. Burn stacks and ticks.</div>
      <div><b>🗺️ Choose your road</b>Elites guard relics. Rest stops heal. Every road ends at the Auditor.</div>
    </div>
    <p class="seedline">Mouse to play · Space ends turn · D views deck · M mutes · add ?seed=123 to replay a run</p>
  </div>`;
  $('btn-start').addEventListener('click', () => { Sound.power(); newRun(seedFromUrl() ?? (Date.now() % 1000000000)); render(); toast('Choose your first room.'); });
}
function seedFromUrl() { const s = new URLSearchParams(location.search).get('seed'); return s ? (+s >>> 0) : null; }
function renderMap() {
  const open = openNodes();
  const W = 640, rowH = 41, H = (ROWS + 1) * rowH + 34;
  const pos = n => [70 + n.col * 165, H - 26 - n.row * rowH];
  let lines = '';
  for (const row of G.map) for (const n of row) for (const [r, c] of n.next) {
    const [x1, y1] = pos(n), [x2, y2] = pos(nodeAt(r, c));
    const live = G.here && n.row === G.here[0] && n.col === G.here[1];
    lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? '#ffb347' : 'rgba(201,162,75,.35)'}" stroke-width="${live ? 3 : 2}" stroke-dasharray="5 5"/>`;
  }
  stage.innerHTML = `<div class="screen">
    <div class="map-head"><h2>🗺️ The Ashen Stair</h2><p>${G.here ? 'The road forks. Choose the next room.' : 'Thirteen floors up, the Auditor waits. Choose your first room.'}</p></div>
    <div id="mapwrap" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${lines}</svg></div>
    <div class="map-legend">${Object.keys(NODE_ICON).map(t => `<span>${NODE_ICON[t]} ${NODE_NAME[t].split(' — ')[0]}</span>`).join('')}</div>
  </div>`;
  const wrap = $('mapwrap');
  for (const row of G.map) for (const n of row) {
    const [x, y] = pos(n), el = document.createElement('div');
    const isOpen = open.includes(n), isHere = G.here && n.row === G.here[0] && n.col === G.here[1];
    el.className = 'map-node' + (n.done ? ' done' : '') + (isOpen ? ' open' : '') + (isHere ? ' here' : '') + (n.type === 'boss' ? ' boss' : '');
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.textContent = isHere ? '🧭' : NODE_ICON[n.type];
    el.title = NODE_NAME[n.type] + (isOpen ? ' — click to enter' : '');
    if (isOpen) el.addEventListener('click', () => { Sound.card(); enterNode(n); render(); });
    wrap.appendChild(el);
  }
}
function statusBadges(list) {
  return `<div class="status-row">${list.filter(Boolean).map(([t, cls]) => `<span class="status ${cls || ''}">${t}</span>`).join('')}</div>`;
}
function renderCombat() {
  const c = G.combat;
  const enemyHtml = c.enemies.map(e => {
    const it = intentOf(e);
    return `<div class="fighter enemy${e.boss ? ' boss' : ''}${e.hp <= 0 ? ' dead' : ''}${selectedUid !== null && e.hp > 0 ? ' targetable' : ''}" data-enemy="${e.idx}">
      ${e.hp > 0 ? `<div class="intent ${it.cls}">${it.label}</div>` : ''}
      <div class="art">${creatureSVG(e.shape, e.color)}</div>
      <div class="fname">${e.icon} ${e.name}${e.block > 0 ? `<span class="block-badge">🛡 ${e.block}</span>` : ''}</div>
      <div class="fhp">${hpBar(e.hp, e.maxHp)}</div>
      ${statusBadges([
        e.strength && [`▲ Strength ${e.strength}`, 'bad'], e.weak > 0 && [`▼ Weak ${e.weak}`, 'good'],
        e.vuln > 0 && [`◎ Vulnerable ${e.vuln}`, 'good'], e.burn > 0 && [`🔥 Burn ${e.burn}`, 'good'],
      ])}
    </div>`;
  }).join('');
  stage.innerHTML = `<div class="screen">
    <div id="arena">
      <div class="fighter" id="fighter-player">
        <div class="art">${playerSVG}</div>
        <div class="fname">✒️ The Scribe${c.block > 0 ? `<span class="block-badge">🛡 ${c.block}</span>` : ''}</div>
        <div class="fhp">${hpBar(G.hp, G.maxHp)}</div>
        ${statusBadges([
          c.strength && [`▲ Strength ${c.strength}`, 'good'], c.plated && [`📖 Plated ${c.plated}`, 'good'],
          c.burnAura && [`👻 Ember Soul ${c.burnAura}`, 'good'], c.weak > 0 && [`▼ Weak ${c.weak}`, 'bad'],
          c.frail > 0 && [`▼ Frail ${c.frail}`, 'bad'],
        ])}
      </div>
      <div id="enemies">${enemyHtml}</div>
    </div>
    <div id="combat-log">${G.log || ''}</div>
  </div>`;
  document.querySelectorAll('.enemy').forEach(el =>
    el.addEventListener('click', () => {
      if (selectedUid === null) return;
      const card = c.hand.find(h => h.uid === selectedUid);
      selectedUid = null;
      if (card) doPlay(card, +el.dataset.enemy);
    }));
  // hand
  $('energy-num').textContent = c.energy;
  $('draw-count').textContent = c.drawPile.length;
  $('discard-count').textContent = c.discard.length;
  $('btn-end').disabled = !!c.busy;
  const hand = $('hand'); hand.innerHTML = '';
  const mid = (c.hand.length - 1) / 2;
  c.hand.forEach((card, i) => {
    hand.appendChild(cardEl(card, {
      rot: (i - mid) * 2.3, unaffordable: def(card).cost > c.energy, selected: card.uid === selectedUid,
      onClick: () => clickCard(card),
    }));
  });
}
function clickCard(card) {
  const c = G.combat;
  if (!c || c.busy) return;
  if (def(card).cost > c.energy) { toast('Not enough Energy.'); return; }
  if (needsTarget(card) && alive().length > 1) {
    selectedUid = selectedUid === card.uid ? null : card.uid;
    if (selectedUid !== null) G.log = `Choose a target for ${def(card).name}.`;
    render(); return;
  }
  selectedUid = null;
  doPlay(card, alive().length ? alive()[0].idx : 0);
}
function doPlay(card, targetIdx) {
  const before = alive().length;
  if (!playCard(card, targetIdx)) return;
  Sound.card();
  if (def(card).type === 'attack') Sound.hit(); else if (def(card).type === 'power') Sound.power(); else Sound.block();
  const host = document.querySelector(`[data-enemy="${targetIdx}"]`);
  G.log = `You play ${def(card).name}.`;
  render();
  const host2 = document.querySelector(`[data-enemy="${targetIdx}"]`);
  if (host2 && def(card).type === 'attack') { host2.classList.add('shake'); host2.querySelector('.art').classList.add('flash'); }
  if (alive().length < before) Sound.death();
  afterAction();
}
function afterAction() {
  if (G.hp <= 0) { G.over = true; G.screen = 'gameover'; Sound.lose(); setTimeout(render, 650); return; }
  if (G.screen === 'combat' && combatWon()) {
    const node = G.combat.node;
    G.log = 'Victory!';
    render();
    setTimeout(() => {
      if (node.type === 'boss') { finishNode(node); Sound.win(); }
      else { node.done = true; G.here = [node.row, node.col]; makeReward(node); Sound.coin(); }
      render();
    }, 800);
  } else render();
}
function doEndTurn() {
  const c = G.combat;
  if (!c || c.busy || G.screen !== 'combat') return;
  selectedUid = null; c.busy = true; render(); banner('ENEMY TURN');
  setTimeout(() => {
    endTurn(); c.busy = false;
    if (G.hp <= 0) { afterAction(); return; }
    if (combatWon()) { afterAction(); return; }
    G.log = `Turn ${c.turn}. The intents have changed — read them again.`;
    render(); banner('YOUR TURN');
  }, 720);
}
function claimRewardExtras() {
  const r = G.reward;
  if (!r || r.taken) return;
  r.taken = true; G.gold += r.gold;
  if (r.relic) gainRelic(r.relic);
  if (r.potion) { const slot = G.potions.indexOf(null); if (slot >= 0) G.potions[slot] = r.potion; }
}
function renderReward() {
  const r = G.reward, extras = [];
  if (r.gold) extras.push(`🪙 +${r.gold} gold`);
  if (r.relic) extras.push(`${RELICS[r.relic].icon} <b>${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}`);
  if (r.potion) extras.push(`${POTIONS[r.potion].icon} ${POTIONS[r.potion].name}`);
  claimRewardExtras();
  stage.innerHTML = `<div class="screen center">
    <h2 class="screen-title">${r.treasure ? '🎁 Treasure!' : '🏆 Victory!'}</h2>
    <p class="screen-sub">${extras.join(' &nbsp;·&nbsp; ') || 'The ashes settle.'}</p>
    ${r.cards.length ? '<p class="screen-sub" style="margin-top:14px">Draft one card into your deck — or skip to keep it lean.</p><div class="choices" id="reward-cards"></div>' : ''}
    <button class="big-btn" id="btn-skip">${r.cards.length ? 'Skip — keep the deck lean' : 'Continue ▸'}</button>
  </div>`;
  const box = $('reward-cards');
  if (box) for (const card of r.cards) box.appendChild(cardEl(card, {
    onClick: () => { G.deck.push(card); Sound.power(); toast(`${def(card).name} added to your deck.`); finishNode(r.node); render(); },
  }));
  $('btn-skip').addEventListener('click', () => { finishNode(r.node); render(); });
}
function renderRest() {
  const healAmt = Math.floor(G.maxHp * 0.3);
  stage.innerHTML = `<div class="screen center">
    <h2 class="screen-title">🛏️ A Quiet Landing</h2>
    <p class="screen-sub">The stair pauses. Ink dries. Somewhere above, pages turn themselves.</p>
    <div class="choices" style="flex-direction:column;align-items:center">
      <button class="choice-btn" id="rest-heal"><b>Rest</b> — heal ${healAmt} HP (${G.hp} → ${Math.min(G.maxHp, G.hp + healAmt)})</button>
      <button class="choice-btn" id="rest-upgrade"><b>Revise</b> — upgrade a card in your deck</button>
    </div></div>`;
  $('rest-heal').addEventListener('click', () => { heal(healAmt); Sound.heal(); finishNode(G.pendingNode); render(); });
  $('rest-upgrade').addEventListener('click', () => openPick('Choose a card to upgrade', c => !c.up, card => {
    card.up = true; Sound.power(); toast(`${def(card).name} upgraded!`); finishNode(G.pendingNode); render();
  }));
}
function renderShop() {
  const s = G.shop;
  stage.innerHTML = `<div class="screen center">
    <h2 class="screen-title">🪙 The Cinder Merchant</h2>
    <p class="screen-sub">"Everything must go. Especially the cursed stock." &nbsp;·&nbsp; You have 🪙 ${G.gold}</p>
    <div class="choices" id="shop-cards"></div>
    <div class="choices" id="shop-extras"></div>
    <button class="big-btn" id="btn-leave">Leave the shop ▸</button>
  </div>`;
  const box = $('shop-cards');
  s.cards.forEach(item => {
    const wrap = document.createElement('div');
    wrap.className = 'shop-item' + (item.sold ? ' sold' : '');
    wrap.appendChild(cardEl(item.card, { onClick: () => {
      if (G.gold < item.price) { toast('Not enough gold.'); return; }
      G.gold -= item.price; item.sold = true; G.deck.push(item.card); Sound.coin(); render();
    } }));
    wrap.insertAdjacentHTML('beforeend', `<div class="price">🪙 ${item.price}</div>`);
    box.appendChild(wrap);
  });
  const ex = $('shop-extras');
  const extras = [];
  if (s.relic) extras.push({ sold: s.relicSold, html: `<b>${RELICS[s.relic].icon} ${RELICS[s.relic].name}</b> — ${RELICS[s.relic].text}<br>🪙 ${s.relicPrice}`,
    buy: () => { if (G.gold < s.relicPrice) return toast('Not enough gold.'); G.gold -= s.relicPrice; s.relicSold = true; gainRelic(s.relic); Sound.coin(); render(); } });
  extras.push({ sold: s.potionSold, html: `<b>${POTIONS[s.potion].icon} ${POTIONS[s.potion].name}</b> — ${POTIONS[s.potion].text}<br>🪙 ${POTIONS[s.potion].price}`,
    buy: () => { if (G.gold < POTIONS[s.potion].price) return toast('Not enough gold.');
      const slot = G.potions.indexOf(null); if (slot < 0) return toast('Potion slots are full.');
      G.gold -= POTIONS[s.potion].price; s.potionSold = true; G.potions[slot] = s.potion; Sound.coin(); render(); } });
  extras.push({ sold: s.removed, html: `<b>✂️ Card removal</b> — the merchant burns one card from your deck.<br>🪙 ${s.removePrice}`,
    buy: () => { if (G.gold < s.removePrice) return toast('Not enough gold.');
      openPick('Choose a card to remove', () => true, card => {
        G.gold -= s.removePrice; s.removed = true;
        G.deck = G.deck.filter(c => c.uid !== card.uid); Sound.death(); render();
      }); } });
  for (const e of extras) {
    const b = document.createElement('button');
    b.className = 'choice-btn'; b.innerHTML = e.html; b.disabled = e.sold;
    if (e.sold) b.style.opacity = '.35';
    b.addEventListener('click', e.buy); ex.appendChild(b);
  }
  $('btn-leave').addEventListener('click', () => { finishNode(G.pendingNode); render(); });
}
function renderEvent() {
  const ev = G.event;
  stage.innerHTML = `<div class="screen center">
    <h2 class="screen-title">${ev.icon} ${ev.title}</h2>
    <p class="screen-sub" style="max-width:640px;margin:10px auto">${ev.text}</p>
    <div class="choices" style="flex-direction:column;align-items:center" id="event-choices"></div>
    <div id="event-result"></div>
  </div>`;
  const box = $('event-choices');
  for (const ch of ev.choices) {
    const b = document.createElement('button');
    b.className = 'choice-btn'; b.innerHTML = ch.label;
    b.addEventListener('click', () => doEvent(ch.act));
    box.appendChild(b);
  }
}
function eventDone(msg) {
  $('event-choices').innerHTML = '';
  $('event-result').innerHTML = `<p class="screen-sub" style="margin-top:16px">${msg}</p><button class="big-btn" id="btn-ev-cont">Continue ▸</button>`;
  $('btn-ev-cont').addEventListener('click', () => { finishNode(G.pendingNode); render(); });
  renderHUD();
}
function doEvent(act) {
  if (act === 'leave') return eventDone('You walk on, ledger unchanged.');
  if (act === 'heal14') { heal(14); Sound.heal(); return eventDone('Warmth spreads through the page. +14 HP.'); }
  if (act === 'heal8') { heal(8); Sound.heal(); return eventDone('The coals purr. +8 HP.'); }
  if (act === 'greed') { G.gold += 55; G.hp -= 6; Sound.coin(); return eventDone('+55 gold. The shrine keeps 6 HP as a fee.'); }
  if (act === 'remove') return openPick('Offer a card to the shrine', () => true, card => {
    G.deck = G.deck.filter(c => c.uid !== card.uid); Sound.death(); eventDone(`${def(card).name} burns without smoke. Your deck is leaner.`);
  });
  if (act === 'upgrade') return openPick('Choose a card to upgrade', c => !c.up, card => {
    card.up = true; Sound.power(); eventDone(`The scribe's hand is finer than yours. ${def(card).name} upgraded!`);
  });
  if (act === 'buyRelic') {
    if (G.gold < 30) return toast('Not enough gold.');
    const r = rollRelic(); if (!r) return eventDone('She has nothing left to sell you.');
    G.gold -= 30; gainRelic(r); Sound.coin();
    return eventDone(`She wraps it in brown paper: ${RELICS[r].icon} <b>${RELICS[r].name}</b> — ${RELICS[r].text}`);
  }
  if (act === 'bloodRare') {
    G.hp -= 8; G.maxHp += 2;
    const rare = pick(REWARD_POOL.filter(id => CARDS[id].rarity === 'rare'));
    G.deck.push(mkCard(rare)); Sound.power();
    return eventDone(`The furnace breathes back: +2 Max HP and <b>${CARDS[rare].name}</b> joins your deck.`);
  }
  if (act === 'gamble') {
    if (G.gold < 40) return toast('Not enough gold.');
    G.gold -= 40;
    if (rng() < 0.55) { G.gold += 95; Sound.coin(); return eventDone('The blank card turns up gold. +95 gold!'); }
    Sound.death(); return eventDone('The card is blank. The house keeps your 40 gold.');
  }
  if (act === 'freeCard') {
    const id = pick(REWARD_POOL.filter(x => CARDS[x].rarity === 'uncommon'));
    G.deck.push(mkCard(id)); Sound.power();
    return eventDone(`It deals you <b>${CARDS[id].name}</b>, face up. No charge — this time.`);
  }
}
function renderEnd(won) {
  stage.innerHTML = `<div class="screen center">
    <h1 class="title" style="font-size:56px">${won ? '📕 ACCOUNT SETTLED' : '🪦 THE LEDGER CLOSES'}</h1>
    <p class="subtitle">${won
      ? 'The Auditor stamps your page PAID IN FULL, and the ash stair cools beneath your feet.'
      : `Your story ends on floor ${Math.min(G.floor, ROWS + 1)}. The ash keeps what it is owed — this time.`}</p>
    <div class="stats-row">
      <span><b>${Math.min(G.floor, ROWS + 1)}</b>floors climbed</span>
      <span><b>${G.kills}</b>enemies felled</span>
      <span><b>${G.deck.length}</b>cards in deck</span>
      <span><b>${G.relics.length}</b>relics held</span>
      <span><b>${G.cardsPlayed}</b>cards played</span>
      <span><b>${G.turns}</b>turns taken</span>
    </div>
    <button class="big-btn" id="btn-again">↺ &nbsp;Climb Again</button>
    <p class="seedline">Run seed ${G.seed} — replay it with ?seed=${G.seed}</p>
  </div>`;
  $('btn-again').addEventListener('click', () => { newRun(Date.now() % 1000000000); render(); });
}

/* ---------- deck modal / picking ---------- */
function openModal(html) { $('modal-box').innerHTML = html; $('modal').classList.remove('hidden'); }
function closeModal() { $('modal').classList.add('hidden'); pickMode = null; }
function openDeck() {
  openModal(`<h2 class="screen-title" style="font-size:28px">▦ Your Deck (${G.deck.length} cards)</h2>
    <div class="deck-grid" id="deck-grid"></div>
    <button class="big-btn" onclick="document.getElementById('modal').classList.add('hidden')">Close</button>`);
  const grid = $('deck-grid');
  const sorted = [...G.deck].sort((a, b) => def(a).cost - def(b).cost || def(a).name.localeCompare(def(b).name));
  for (const card of sorted) grid.appendChild(cardEl(card));
}
function openPick(title, filter, onPick) {
  pickMode = { filter, onPick };
  openModal(`<h2 class="screen-title" style="font-size:28px">${title}</h2>
    <div class="deck-grid" id="deck-grid"></div>
    <button class="big-btn" id="pick-cancel">Cancel</button>`);
  $('pick-cancel').addEventListener('click', closeModal);
  const grid = $('deck-grid');
  for (const card of G.deck.filter(filter)) grid.appendChild(cardEl(card, {
    onClick: c => { closeModal(); onPick(c); },
  }));
}
$('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
$('btn-deck').addEventListener('click', openDeck);
$('btn-mute').addEventListener('click', () => { $('btn-mute').textContent = Sound.toggle() ? '✕' : '♪'; });
$('btn-restart').addEventListener('click', () => { newRun(Date.now() % 1000000000); render(); toast('A fresh ledger.'); });
$('btn-end').addEventListener('click', doEndTurn);
document.addEventListener('keydown', e => {
  if (e.key === ' ' && G.screen === 'combat') { e.preventDefault(); doEndTurn(); }
  else if (e.key === 'd' || e.key === 'D') openDeck();
  else if (e.key === 'm' || e.key === 'M') $('btn-mute').click();
  else if (e.key === 'Escape') { closeModal(); selectedUid = null; if (G.screen === 'combat') render(); }
  else if (/^[1-9]$/.test(e.key) && G.screen === 'combat' && G.combat) {
    const card = G.combat.hand[+e.key - 1]; if (card) clickCard(card);
  }
});

/* ---------- ember particles ---------- */
(function embers() {
  const cv = $('embers'), ctx = cv.getContext('2d');
  let W, H; const parts = [];
  function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  for (let i = 0; i < 70; i++) parts.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 2.2, v: 0.0004 + Math.random() * 0.0012, sway: Math.random() * 6.28 });
  (function tick(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y -= p.v; p.sway += 0.008;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const x = (p.x + Math.sin(p.sway) * 0.012) * W, y = p.y * H;
      ctx.beginPath(); ctx.arc(x, y, p.s, 0, 6.29);
      ctx.fillStyle = `rgba(255,${140 + Math.floor(p.s * 30)},60,${0.25 + p.s * 0.22})`; ctx.fill();
    }
    requestAnimationFrame(tick);
  })(0);
})();

/* ---------- boot + screenshot staging (?shot=cover|combat|map|reward) ---------- */
function stageShot(shot) {
  newRun(20261212);
  if (shot === 'map') {
    for (let r = 0; r < 5; r++) { const n = G.map[r][0]; n.done = true; G.here = [n.row, n.col]; }
    G.floor = 5; G.hp = 54; G.gold = 132; gainRelic('kettle'); gainRelic('anvil');
    G.deck.push(mkCard('storm'), mkCard('mark', true), mkCard('furnace'));
    G.screen = 'map';
  } else if (shot === 'combat') {
    G.hp = 58; G.gold = 96; G.floor = 7; gainRelic('anvil');
    G.deck.push(mkCard('storm'), mkCard('mark'), mkCard('furnace'), mkCard('twins', true));
    startCombat({ row: 6, col: 1, type: 'combat', next: [], done: false });
    G.combat.enemies = G.combat.enemies.slice(0, 2);
    while (G.combat.enemies.length < 2) startCombat({ row: 6, col: 1, type: 'combat', next: [], done: false });
    G.combat.enemies[0].burn = 3; G.combat.enemies[0].vuln = 2;
    G.combat.enemies[0].hp = Math.floor(G.combat.enemies[0].maxHp * 0.62);
    G.combat.block = 9; G.combat.strength = 2;
    G.combat.hand = [mkCard('execute'), mkCard('twins', true), mkCard('brace'), mkCard('stoke'), mkCard('kindle'), mkCard('readroom')];
    G.log = 'Turn 3. The marked enemy takes +50% damage — finish it with the Executioner\'s Note.';
  } else if (shot === 'reward') {
    G.hp = 47; G.gold = 88; G.floor = 7;
    makeReward({ row: 6, col: 2, type: 'elite', next: [], done: true });
    G.reward.cards = [mkCard('audit'), mkCard('embersoul'), mkCard('grand')];
  } else { G.screen = 'title'; }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot); else { newRun(seedFromUrl() ?? 1); G.screen = 'title'; }
render();
window.__ember = { G, newRun, enterNode, playCard, endTurn, openNodes, def };
