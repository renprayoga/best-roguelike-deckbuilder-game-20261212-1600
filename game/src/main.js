// main.js — LANTERNFALL: a roguelike deckbuilder in the night market of borrowed stars.
// You are Wren, the lantern-keeper. The Unlit King is buying every light in the market;
// climb fifteen rows of stalls, draft a deck that kindles Glow, and relight the dawn.

import { CARDS, STARTER_DECK, makeCard, defOf, costOf, nameOf, fxOf, needsTarget, draftPool } from './cards.js';
import { ENEMIES, ELITES, BOSS, RELICS, TONICS, EVENTS, encounterFor, eliteFor } from './foes.js';
import { makeRng, shuffle, pick, randInt, generateMap, nodeById, NODE_META } from './map.js';
import { foeSprite, heroSprite, cardHtml } from './art.js';
import { sfx, setSound, soundOn } from './audio.js';

const stage = document.getElementById('stage');
const overlay = document.getElementById('overlay');
const toastEl = document.getElementById('toast');
const GLOW_MAX = 6;

let run = null;       // the whole run: hp, gold, deck, relics, map
let combat = null;    // active fight, or null between stalls
let screen = 'title';
let shopStock = null;
let pendingDraft = null;
let eventState = null;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

/* ================= sky: stars and drifting market lanterns ================= */
function paintSky() {
  const cv = document.getElementById('sky');
  const cx = cv.getContext('2d');
  let stars = [], lamps = [];
  function resize() {
    cv.width = innerWidth; cv.height = innerHeight;
    stars = Array.from({ length: 170 }, () => ({
      x: Math.random() * cv.width, y: Math.random() * cv.height * 0.85,
      r: Math.random() * 1.7 + 0.4, tw: Math.random() * Math.PI * 2,
    }));
    lamps = Array.from({ length: 26 }, () => ({
      x: Math.random() * cv.width, y: Math.random() * cv.height,
      s: Math.random() * 7 + 4, v: Math.random() * 0.16 + 0.05,
      hue: pick(Math.random, [38, 46, 18, 170, 320, 265]),
    }));
  }
  resize();
  addEventListener('resize', resize);
  (function frame(t) {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const s of stars) {
      cx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t / 1400 + s.tw));
      cx.fillStyle = '#e8e4ff';
      cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 7); cx.fill();
    }
    cx.globalAlpha = 1;
    for (const l of lamps) {
      l.y -= l.v; l.x += Math.sin(t / 1600 + l.s) * 0.12;
      if (l.y < -30) { l.y = cv.height + 30; l.x = Math.random() * cv.width; }
      const g = cx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.s * 3.4);
      g.addColorStop(0, `hsla(${l.hue},95%,72%,.85)`);
      g.addColorStop(0.35, `hsla(${l.hue},95%,58%,.32)`);
      g.addColorStop(1, 'transparent');
      cx.fillStyle = g;
      cx.beginPath(); cx.arc(l.x, l.y, l.s * 3.4, 0, 7); cx.fill();
      cx.fillStyle = `hsl(${l.hue},92%,64%)`;
      cx.beginPath(); cx.ellipse(l.x, l.y, l.s * 0.72, l.s, 0, 0, 7); cx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

/* ================= run setup ================= */
function newRun(seed) {
  const rng = makeRng(seed);
  run = {
    seed, rng, hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], tonics: ['fire_tonic'],
    map: generateMap(rng), currentId: null, floor: 0,
    kills: 0, cardsPlayed: 0, elitesSlain: 0,
  };
  combat = null;
  updateTopbar();
}
function hasRelic(id) { return run.relics.includes(id); }
function gainRelic(id) {
  if (hasRelic(id)) { run.gold += 40; toast(`${RELICS[id].name} already yours — sold for 40 gold`); return; }
  run.relics.push(id);
  if (id === 'wax_heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  toast(`Relic gained: ${RELICS[id].name}`);
  sfx('glow');
  updateTopbar();
}
function randomRelicChoices(n) {
  const pool = shuffle(run.rng, Object.keys(RELICS).filter((id) => !hasRelic(id)));
  return pool.slice(0, n);
}
function updateTopbar() {
  const el = document.getElementById('runstats');
  document.getElementById('deckcount').textContent = run ? run.deck.length : 0;
  if (!run) { el.innerHTML = ''; return; }
  const relicIcons = run.relics.map((id) => `<span title="${esc(RELICS[id].name)}">${RELICS[id].icon}</span>`).join(' ');
  el.innerHTML = `
    <span class="hp">♥ ${run.hp}/${run.maxHp}</span>
    <span class="gold">🪙 ${run.gold}</span>
    <span class="floor">🏮 Floor ${run.floor}/15</span>
    <span>${relicIcons}</span>`;
}

/* ================= title screen ================= */
function showTitle() {
  screen = 'title'; combat = null;
  const best = JSON.parse(localStorage.getItem('lanternfall-best') || '{"floor":0,"wins":0}');
  stage.innerHTML = `<div class="screen">
    <div>
      <h1 class="title">LANTERNFALL</h1>
      <div class="subtitle">— THE NIGHT MARKET OF BORROWED STARS —</div>
    </div>
    <p class="lore">The <b>Unlit King</b> is buying every light in the night market, stall by stall.
      You are <b>Wren</b>, keeper of the last lantern. Draft a deck, kindle your <b>Glow</b>,
      read every enemy's intent, and climb fifteen rows of haunted stalls to relight the dawn.</p>
    <div class="howgrid">
      <div class="cell"><b>🃏 Build the deck.</b> Win fights, draft 1 of 3 cards from a 36-card pool,
        buy at shops, upgrade at rest stalls. No two runs draw the same hand.</div>
      <div class="cell"><b>🏮 Kindle Glow.</b> Skills light your lantern. Kindle attacks turn Glow
        into damage, Mirror Lantern turns it into Block — but lantern-eaters steal it.</div>
      <div class="cell"><b>👁 Read intents.</b> Every foe shows its next move above its head.
        Dim the big hitters, crack the armored, and end your turn when you mean it.</div>
    </div>
    <button class="bigbtn" id="btn-start">🏮 Enter the Night Market</button>
    <div class="screensub">Mouse + keyboard (1–9 play a card · E end turn · D deck · M map · H help)
      ${best.floor ? `· Best climb: floor ${best.floor} · Dawns relit: ${best.wins}` : ''}</div>
  </div>`;
  $('#btn-start').onclick = () => { sfx('glow'); newRun((Date.now() % 2147483647) || 7); showMap(); };
}

/* ================= the market map ================= */
function reachableIds() {
  if (!run.currentId && run.currentId !== 0) return run.map.startIds;
  const cur = nodeById(run.map, run.currentId);
  return cur ? cur.next : [];
}
function mapHtml(interactive, rowH = 92) {
  const rows = run.map.rows, width = 980, height = rows * rowH + 56;
  const pos = (n) => ({ x: (n.x / 100) * width, y: height - 42 - n.row * rowH });
  const reach = interactive ? reachableIds() : [];
  let lines = '';
  for (const n of run.map.nodes) {
    for (const nid of n.next) {
      const a = pos(n), b = pos(nodeById(run.map, nid));
      const lit = n.done && nodeById(run.map, nid).done;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${lit ? '#ffc94d' : 'rgba(154,123,255,.4)'}" stroke-width="${lit ? 4 : 2.5}" stroke-dasharray="${lit ? '' : '7 7'}"/>`;
    }
  }
  const nodes = run.map.nodes.map((n) => {
    const p = pos(n), meta = NODE_META[n.type];
    const cls = ['mapnode', n.type, n.done ? 'done' : '',
      n.id === run.currentId ? 'current' : '', reach.includes(n.id) ? 'reachable' : ''].join(' ');
    return `<div class="${cls}" data-node="${n.id}" style="left:${p.x}px;top:${p.y}px" title="${meta.label} — floor ${n.row + 1}">
      ${meta.icon}<span class="nlabel">${meta.label}</span></div>`;
  }).join('');
  return `<div style="position:relative;width:${width}px;height:${height}px;margin:0 auto">
    <svg width="${width}" height="${height}" style="position:absolute;inset:0">${lines}</svg>${nodes}</div>`;
}
function showMap() {
  screen = 'map'; combat = null;
  updateTopbar();
  const rowH = Math.max(34, Math.floor((stage.clientHeight - 196) / run.map.rows));
  stage.innerHTML = `<div id="mapwrap">
    <h2 class="screenhead">THE NIGHT MARKET — 15 ROWS TO THE UNLIT KING</h2>
    <div class="screensub">Choose your next glowing stall. Every road climbs to the throne at the top — pick the one your deck can survive.</div>
    <div id="mapscroll" class="compact">${mapHtml(true, rowH)}</div>
    <div class="maplegend"><span>⚔ Battle</span><span>👹 Elite (relic!)</span><span>❓ Event</span>
      <span>🛒 Shop</span><span>🏮 Rest / upgrade</span><span>🎁 Treasure</span><span>👑 Boss</span></div>
  </div>`;
  const scroll = $('#mapscroll');
  const cur = run.currentId !== null ? nodeById(run.map, run.currentId) : null;
  scroll.scrollTop = Math.max(0, scroll.scrollHeight - scroll.clientHeight - (cur ? cur.row * rowH : 0));
  $$('.mapnode.reachable').forEach((el) => {
    el.onclick = () => enterNode(nodeById(run.map, Number(el.dataset.node)));
  });
}
function enterNode(node) {
  sfx('click');
  run.currentId = node.id;
  run.floor = node.row + 1;
  node.done = true;
  updateTopbar();
  if (node.type === 'battle') startCombat(encounterFor(node.row, run.rng), 'battle');
  else if (node.type === 'elite') startCombat(eliteFor(run.rng), 'elite');
  else if (node.type === 'boss') startCombat(['__boss__'], 'boss');
  else if (node.type === 'shop') showShop();
  else if (node.type === 'rest') showRest();
  else if (node.type === 'treasure') showTreasure();
  else showEvent();
}

/* ================= combat engine ================= */
let nextFoeUid = 1;
function makeEnemy(id, kind) {
  const def = kind === 'boss' ? BOSS : kind === 'elite' ? ELITES[id] : ENEMIES[id];
  const hp = randInt(run.rng, def.hp[0], def.hp[1]);
  const e = {
    uid: nextFoeUid++, id, def, name: def.name, hp, maxHp: hp, block: 0, intent: null,
    smoulder: 0, dim: 0, cracked: 0, bright: 0, alive: true, kind,
  };
  rollIntent(e);
  return e;
}
function rollIntent(e) {
  const total = e.def.moves.reduce((s, m) => s + m.w, 0);
  let roll = run.rng() * total;
  for (const m of e.def.moves) { roll -= m.w; if (roll <= 0) { e.intent = m; return; } }
  e.intent = e.def.moves[0];
}
function intentDamage(e) {
  if (!e.intent || (e.intent.kind !== 'attack' && e.intent.kind !== 'drain')) return 0;
  let dmg = e.intent.dmg + e.bright;
  if (e.dim > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}
function intentHtml(e) {
  const m = e.intent;
  if (!m) return '';
  if (m.kind === 'attack') return `<div class="intent">⚔ Attack ${intentDamage(e)}${m.hits > 1 ? ` × ${m.hits}` : ''}</div>`;
  if (m.kind === 'drain') return `<div class="intent">🌀 Drain ${intentDamage(e)} · steal ${m.stealGlow} Glow</div>`;
  if (m.kind === 'defend') return `<div class="intent defend">🛡 Defend +${m.block}</div>`;
  if (m.kind === 'buff') return `<div class="intent buff">⬆ Strengthen +${m.bright}</div>`;
  if (m.kind === 'dim') return `<div class="intent debuff">🌑 Dim you ${m.dim}</div>`;
  return `<div class="intent debuff">🔥 Smoulder ${m.smoulder} on you</div>`;
}

function startCombat(enemyIds, kind) {
  screen = 'combat';
  combat = {
    kind, turn: 0, busy: false, selectedUid: null, log: [],
    enemies: enemyIds.map((id) => makeEnemy(id, kind)),
    draw: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, glow: 0, bright: 0, block: 0,
    heroSmoulder: 0, heroDim: 0, waxNext: 0,
    powers: { glow: 0, block: 0, thousand: 0, draw: 0 },
  };
  if (hasRelic('brass_key')) combat.glow = Math.min(GLOW_MAX, combat.glow + 2);
  if (hasRelic('glass_slipper')) combat.block += 8;
  if (hasRelic('iron_fan')) combat.bright += 1;
  logCombat(kind === 'boss' ? '👑 <b>THE UNLIT KING</b> rises from his throne of cold candles.'
    : kind === 'elite' ? `👹 An elite blocks the stall: <b>${combat.enemies[0].name}</b>!`
    : `⚔ ${combat.enemies.map((e) => `<b>${e.name}</b>`).join(' and ')} ${combat.enemies.length > 1 ? 'ambush' : 'ambushes'} you!`);
  beginPlayerTurn(true);
}
function logCombat(msg) {
  combat.log.push(msg);
  if (combat.log.length > 6) combat.log.shift();
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.draw.length) {
      if (!combat.discard.length) return;
      combat.draw = shuffle(run.rng, combat.discard);
      combat.discard = [];
      logCombat('♻ Discard shuffled back into the deck.');
    }
    combat.hand.push(combat.draw.pop());
    sfx('draw');
  }
}
function beginPlayerTurn(first = false) {
  combat.turn++;
  combat.energy = combat.maxEnergy + (first && hasRelic('oil_lamp') ? 1 : 0);
  combat.block = combat.waxNext;
  combat.waxNext = 0;
  if (combat.heroSmoulder > 0) {
    hurtHero(combat.heroSmoulder, true);
    logCombat(`🔥 Smoulder burns you for ${combat.heroSmoulder}.`);
    combat.heroSmoulder = Math.max(0, combat.heroSmoulder - 1);
    if (run.hp <= 0) return gameOver();
  }
  if (hasRelic('firefly_jar')) addGlow(1, true);
  if (combat.powers.glow) addGlow(combat.powers.glow, true);
  drawCards(5 + combat.powers.draw + (first && hasRelic('moth_charm') ? 1 : 0));
  combat.busy = false;
  renderCombat();
  banner(first ? (combat.kind === 'boss' ? 'THE UNLIT KING' : 'FIGHT!') : 'YOUR TURN');
  sfx('turn');
}
function addGlow(n, quiet = false) {
  const before = combat.glow;
  combat.glow = Math.max(0, Math.min(GLOW_MAX, combat.glow + n));
  if (!quiet && combat.glow > before) sfx('glow');
}
function hurtHero(amount, pierce = false) {
  let dmg = amount;
  if (!pierce && combat.block > 0) {
    const absorbed = Math.min(combat.block, dmg);
    combat.block -= absorbed; dmg -= absorbed;
    if (absorbed) floater('hero', `🛡 ${absorbed}`, '#9fd0ff');
  }
  if (dmg > 0) {
    run.hp -= dmg;
    floater('hero', `-${dmg}`, '#ff8fa5');
    sfx('hurt');
    const hero = $('#hero-fighter');
    if (hero) { hero.classList.remove('hero-hit'); void hero.offsetWidth; hero.classList.add('hero-hit'); }
  }
  updateTopbar();
}
function hurtEnemy(e, amount) {
  let dmg = amount;
  if (e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed; dmg -= absorbed;
    if (absorbed) floater(e, `🛡 ${absorbed}`, '#9fd0ff');
  }
  if (dmg > 0) {
    e.hp -= dmg;
    floater(e, `-${dmg}`, dmg >= 16 ? '#ffc94d' : '#ffd7df');
    sfx(dmg >= 16 ? 'bigHit' : 'hit');
    const el = document.getElementById('foe-' + e.uid);
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  }
  if (e.hp <= 0 && e.alive) {
    e.alive = false; e.hp = 0; run.kills++;
    logCombat(`💀 <b>${e.name}</b> bursts into paper moths!`);
    sfx('die');
  }
}
function floater(who, text, color) {
  const host = who === 'hero' ? $('#hero-fighter') : document.getElementById('foe-' + who.uid);
  if (!host) return;
  const span = document.createElement('span');
  span.className = 'floater';
  span.textContent = text;
  span.style.color = color;
  span.style.left = `${38 + Math.random() * 30}%`;
  span.style.top = '34%';
  host.appendChild(span);
  setTimeout(() => span.remove(), 1100);
}
function banner(text) {
  const b = document.createElement('div');
  b.id = 'turnbanner';
  b.innerHTML = `<span>${esc(text)}</span>`;
  stage.appendChild(b);
  setTimeout(() => b.remove(), 1180);
}

function cardDamage(card, target) {
  const fx = fxOf(card);
  let dmg = (fx.dmg || 0) + combat.bright;
  if (fx.kindle) dmg += fx.kindle * combat.glow + (hasRelic('twin_wick') ? combat.glow : 0);
  if (fx.dimBonus && target && target.dim > 0) dmg += fx.dimBonus;
  if (combat.heroDim > 0) dmg = Math.floor(dmg * 0.75);
  if (target && target.cracked > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function playCard(card, target) {
  if (combat.busy) return;
  const cost = costOf(card);
  if (cost > combat.energy) { toast('Not enough Energy — your lantern sputters.'); return; }
  const fx = fxOf(card), def = defOf(card);
  combat.energy -= cost;
  combat.hand = combat.hand.filter((c) => c.uid !== card.uid);
  combat.selectedUid = null;
  run.cardsPlayed++;
  sfx('card');
  logCombat(`🃏 You play <b>${nameOf(card)}</b>.`);
  const targets = fx.aoe ? combat.enemies.filter((e) => e.alive) : target ? [target] : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const t of targets) if (t.alive) hurtEnemy(t, cardDamage(card, t));
    }
  }
  for (const t of targets) {
    if (!t.alive) continue;
    if (fx.smoulder) { t.smoulder += fx.smoulder; floater(t, `🔥 ${fx.smoulder}`, '#ffb37a'); }
    if (fx.dim) { t.dim += fx.dim; floater(t, `🌑 Dim ${fx.dim}`, '#b9ffe9'); }
    if (fx.cracked) { t.cracked += fx.cracked; floater(t, `⚡ Cracked ${fx.cracked}`, '#ffe29a'); }
  }
  if (fx.block) { combat.block += fx.block; floater('hero', `🛡 +${fx.block}`, '#9fd0ff'); sfx('block'); }
  if (fx.blockPerGlow) {
    const gained = fx.blockPerGlow * combat.glow;
    combat.block += gained; floater('hero', `🛡 +${gained}`, '#9fd0ff'); sfx('block');
  }
  if (fx.waxNext) combat.waxNext += fx.waxNext;
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    floater('hero', `♥ +${fx.heal}`, '#8affc1'); sfx('heal');
  }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.glow) addGlow(fx.glow);
  if (fx.bright) combat.bright += fx.bright;
  if (fx.powerGlow) combat.powers.glow += fx.powerGlow;
  if (fx.powerBlock) combat.powers.block += fx.powerBlock;
  if (fx.powerThousand) combat.powers.thousand += fx.powerThousand;
  if (fx.powerDraw) combat.powers.draw += fx.powerDraw;
  if (fx.spendGlow) combat.glow = 0;
  if (fx.draw) drawCards(fx.draw);
  if (def.type === 'skill' && combat.powers.thousand) {
    addGlow(1);
    const alive = combat.enemies.filter((e) => e.alive);
    if (alive.length) hurtEnemy(pick(run.rng, alive), 3 * combat.powers.thousand);
  }
  if (fx.exhaust || def.type === 'power') combat.exhaustPile.push(card);
  else combat.discard.push(card);
  updateTopbar();
  if (!combat.enemies.some((e) => e.alive)) return setTimeout(combatWon, 650);
  renderCombat();
}

function endTurn() {
  if (!combat || combat.busy) return;
  combat.busy = true;
  combat.selectedUid = null;
  if (combat.powers.block) combat.block += combat.powers.block;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  renderCombat();
  banner('ENEMY TURN');
  const actors = combat.enemies.filter((e) => e.alive);
  let i = 0;
  const step = () => {
    if (!combat) return;
    if (i >= actors.length) return finishEnemyTurn();
    const e = actors[i++];
    if (!e.alive) return step();
    e.block = 0;
    if (e.smoulder > 0) {
      const tick = e.smoulder + (hasRelic('ember_ring') ? 2 : 0);
      e.hp -= tick;
      floater(e, `🔥 -${tick}`, '#ffb37a');
      logCombat(`🔥 <b>${e.name}</b> smoulders for ${tick}.`);
      e.smoulder = Math.max(0, e.smoulder - 1);
      if (e.hp <= 0) {
        e.alive = false; e.hp = 0; run.kills++;
        logCombat(`💀 <b>${e.name}</b> burns down to ash!`);
        sfx('die');
        renderCombat();
        if (!combat.enemies.some((x) => x.alive)) return setTimeout(combatWon, 650);
        return setTimeout(step, 420);
      }
    }
    enemyAct(e);
    renderCombat();
    if (run.hp <= 0) return setTimeout(gameOver, 700);
    setTimeout(step, 620);
  };
  setTimeout(step, 750);
}
function enemyAct(e) {
  const m = e.intent;
  if (!m) return;
  if (m.kind === 'attack' || m.kind === 'drain') {
    const hits = m.hits || 1;
    for (let h = 0; h < hits; h++) hurtHero(intentDamage(e));
    logCombat(`⚔ <b>${e.name}</b> hits you for ${intentDamage(e)}${hits > 1 ? ` × ${hits}` : ''}.`);
    if (m.kind === 'drain' && m.stealGlow) {
      const stolen = Math.min(combat.glow, m.stealGlow);
      combat.glow -= stolen;
      if (stolen) logCombat(`🌀 <b>${e.name}</b> drinks ${stolen} of your Glow!`);
    }
  } else if (m.kind === 'defend') {
    e.block += m.block;
    floater(e, `🛡 +${m.block}`, '#9fd0ff');
    logCombat(`🛡 <b>${e.name}</b> braces behind its stall.`);
  } else if (m.kind === 'buff') {
    e.bright += m.bright;
    floater(e, `⬆ +${m.bright}`, '#d9ccff');
    logCombat(`⬆ <b>${e.name}</b> grows bolder (+${m.bright} damage).`);
  } else if (m.kind === 'dim') {
    combat.heroDim += m.dim;
    floater('hero', `🌑 Dim ${m.dim}`, '#b9ffe9');
    logCombat(`🌑 <b>${e.name}</b> dims your lantern — your attacks weaken.`);
  } else if (m.kind === 'curse') {
    combat.heroSmoulder += m.smoulder;
    floater('hero', `🔥 Smoulder ${m.smoulder}`, '#ffb37a');
    logCombat(`🔥 <b>${e.name}</b> sets your cloak smouldering.`);
  }
  rollIntent(e);
}
function finishEnemyTurn() {
  for (const e of combat.enemies) {
    e.dim = Math.max(0, e.dim - 1);
    e.cracked = Math.max(0, e.cracked - 1);
  }
  combat.heroDim = Math.max(0, combat.heroDim - 1);
  beginPlayerTurn();
}

function combatWon() {
  const kind = combat.kind;
  let gold = combat.enemies.reduce((s, e) => s + randInt(run.rng, e.def.gold[0], e.def.gold[1]), 0);
  if (hasRelic('star_purse')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  if (kind === 'elite') run.elitesSlain++;
  sfx('win');
  updateTopbar();
  if (kind === 'boss') return victory();
  pendingDraft = {
    gold, kind,
    cards: draftChoices(kind),
    relicChoices: kind === 'elite' ? randomRelicChoices(3) : [],
    relicTaken: false,
  };
  combat = null;
  showDraft();
}
function draftChoices(kind) {
  const choices = [];
  const seen = new Set();
  while (choices.length < 3) {
    const roll = run.rng();
    const rarity = kind === 'elite'
      ? (roll < 0.35 ? 'rare' : roll < 0.8 ? 'uncommon' : 'common')
      : (roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common');
    const id = pick(run.rng, draftPool(rarity));
    if (seen.has(id)) continue;
    seen.add(id);
    choices.push(makeCard(id));
  }
  return choices;
}

/* ================= combat rendering ================= */
function statusChips(list) {
  return `<div class="statusrow">${list.filter(Boolean).join('')}</div>`;
}
function enemyChips(e) {
  return statusChips([
    e.smoulder ? `<span class="chip fire">🔥 Smoulder ${e.smoulder}</span>` : '',
    e.dim ? `<span class="chip good">🌑 Dim ${e.dim}</span>` : '',
    e.cracked ? `<span class="chip bad">⚡ Cracked ${e.cracked}</span>` : '',
    e.bright ? `<span class="chip bad">⬆ +${e.bright} dmg</span>` : '',
  ]);
}
function heroChips() {
  return statusChips([
    combat.bright ? `<span class="chip good">☀ Bright +${combat.bright}</span>` : '',
    combat.heroSmoulder ? `<span class="chip fire">🔥 Smoulder ${combat.heroSmoulder}</span>` : '',
    combat.heroDim ? `<span class="chip bad">🌑 Dim ${combat.heroDim}</span>` : '',
    combat.powers.glow ? `<span class="chip good">🕯 +${combat.powers.glow} Glow/turn</span>` : '',
    combat.powers.block ? `<span class="chip good">🐝 +${combat.powers.block} Block/turn</span>` : '',
    combat.powers.thousand ? `<span class="chip good">🎇 Thousand Lanterns</span>` : '',
  ]);
}
function renderCombat() {
  if (!combat) return;
  screen = 'combat';
  updateTopbar();
  const selected = combat.hand.find((c) => c.uid === combat.selectedUid);
  const targeting = selected && needsTarget(selected);
  const enemiesHtml = combat.enemies.map((e) => `
    <div class="fighter enemy ${e.alive ? '' : 'dead'} ${targeting && e.alive ? 'targetable' : ''}"
         id="foe-${e.uid}" data-foe="${e.uid}">
      ${e.alive ? intentHtml(e) : ''}
      <div class="sprite">${foeSprite(e.def.shape, e.def.hue, e.kind === 'boss' ? 232 : e.kind === 'elite' ? 212 : 188)}</div>
      <div class="shadow"></div>
      ${e.block > 0 ? `<div class="blockbadge">${e.block}</div>` : ''}
      <div class="fname">${esc(e.name)}</div>
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div>
        <div class="hptext">♥ ${e.hp}/${e.maxHp}</div></div>
      ${enemyChips(e)}
    </div>`).join('');
  const handHtml = combat.hand.map((card, i) => {
    const unplayable = costOf(card) > combat.energy || combat.busy;
    return cardHtml(card,
      `${unplayable ? 'unplayable' : ''} ${card.uid === combat.selectedUid ? 'selected' : ''}`,
      `data-hand="${card.uid}" title="Press ${i + 1} or click"`);
  }).join('');
  const glowPips = '●'.repeat(combat.glow) + '○'.repeat(GLOW_MAX - combat.glow);
  const tonicsHtml = run.tonics.map((id, i) =>
    `<button class="pile" data-tonic="${i}" title="${esc(TONICS[id].text)}">${TONICS[id].icon} ${esc(TONICS[id].name)}</button>`).join('');
  stage.innerHTML = `<div id="combat">
    <div id="battlefield">
      <div class="stallrow"></div>
      <div id="combatlog">${combat.log.map((l) => `<div>${l}</div>`).join('')}</div>
      <div class="fighter" id="hero-fighter">
        <div class="sprite">${heroSprite(192)}</div>
        <div class="shadow"></div>
        ${combat.block > 0 ? `<div class="blockbadge">${combat.block}</div>` : ''}
        <div class="fname">Wren, Lantern-Keeper</div>
        <div class="hpbar"><div class="fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div>
          <div class="hptext">♥ ${run.hp}/${run.maxHp}</div></div>
        ${heroChips()}
      </div>
      <div id="enemies">${enemiesHtml}</div>
    </div>
    <div id="handzone">
      <div id="energy">
        <div class="orb"><div class="num">${combat.energy}/${combat.maxEnergy}</div><div class="lbl">ENERGY</div></div>
        <div id="glowrow">🏮 GLOW <span class="pips">${glowPips}</span></div>
      </div>
      <div id="hand">${handHtml || '<div class="screensub">Your hand is empty — end the turn.</div>'}</div>
      <div id="sidepiles">
        <div class="pile">🂠 Deck <b>${combat.draw.length}</b></div>
        <div class="pile">🗑 Discard <b>${combat.discard.length}</b></div>
        ${tonicsHtml}
        <button id="btn-endturn" ${combat.busy ? 'disabled' : ''}>End Turn ⏭<br><small>(E)</small></button>
      </div>
    </div>
  </div>`;
  $$('#hand .card').forEach((el) => {
    el.onclick = () => clickHandCard(Number(el.dataset.hand));
  });
  $$('.enemy.targetable').forEach((el) => {
    el.onclick = () => {
      const target = combat.enemies.find((e) => e.uid === Number(el.dataset.foe));
      const card = combat.hand.find((c) => c.uid === combat.selectedUid);
      if (card && target) playCard(card, target);
    };
  });
  $$('[data-tonic]').forEach((el) => { el.onclick = () => useTonic(Number(el.dataset.tonic)); });
  $('#btn-endturn').onclick = endTurn;
}
function clickHandCard(uid) {
  if (!combat || combat.busy) return;
  const card = combat.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (costOf(card) > combat.energy) { toast('Not enough Energy for that card.'); sfx('click'); return; }
  if (needsTarget(card)) {
    const alive = combat.enemies.filter((e) => e.alive);
    if (alive.length === 1) return playCard(card, alive[0]);
    combat.selectedUid = combat.selectedUid === uid ? null : uid;
    if (combat.selectedUid) toast(`Choose a target for ${nameOf(card)}`);
    renderCombat();
  } else {
    playCard(card, null);
  }
}
function useTonic(index) {
  if (!combat || combat.busy) return;
  const id = run.tonics[index];
  if (!id) return;
  run.tonics.splice(index, 1);
  sfx('glow');
  logCombat(`🧪 You quaff the <b>${TONICS[id].name}</b>.`);
  if (id === 'fire_tonic') {
    const alive = combat.enemies.filter((e) => e.alive);
    if (alive.length) hurtEnemy(pick(run.rng, alive), 14);
  } else if (id === 'wax_tonic') { combat.block += 14; floater('hero', '🛡 +14', '#9fd0ff'); }
  else if (id === 'glow_tonic') { addGlow(3); combat.energy += 1; }
  else if (id === 'heart_tonic') {
    run.hp = Math.min(run.maxHp, run.hp + 12);
    floater('hero', '♥ +12', '#8affc1'); sfx('heal');
  }
  updateTopbar();
  if (!combat.enemies.some((e) => e.alive)) return setTimeout(combatWon, 650);
  renderCombat();
}

/* ================= draft, treasure, shop, rest, event ================= */
function showDraft() {
  screen = 'draft';
  updateTopbar();
  const d = pendingDraft;
  const relicHtml = d.relicChoices.length && !d.relicTaken ? `
    <div class="rewardline">👹 Elite slain — choose a relic:</div>
    <div class="relicrow">${d.relicChoices.map((id) => `
      <div class="relic" data-relic="${id}"><div class="ricon">${RELICS[id].icon}</div>
        <div class="rname">${esc(RELICS[id].name)}</div><div class="rtext">${RELICS[id].text}</div></div>`).join('')}
    </div>` : '';
  stage.innerHTML = `<div class="screen">
    <h2 class="screenhead">🏮 STALL CLEARED!</h2>
    <div class="rewardline">You pocket 🪙 ${d.gold} gold. Draft <b>one card</b> into your deck:</div>
    ${relicHtml}
    <div class="cardrow">${d.cards.map((c, i) => cardHtml(c, 'cardpick', `data-draft="${i}"`)).join('')}</div>
    <button class="ghostbtn" id="btn-skip">Skip the draft (+15 gold)</button>
  </div>`;
  $$('[data-draft]').forEach((el) => {
    el.onclick = () => {
      const card = d.cards[Number(el.dataset.draft)];
      run.deck.push(card);
      toast(`${nameOf(card)} added to your deck (${run.deck.length} cards)`);
      sfx('coin'); updateTopbar(); pendingDraft = null; showMap();
    };
  });
  $$('[data-relic]').forEach((el) => {
    el.onclick = () => { gainRelic(el.dataset.relic); d.relicTaken = true; showDraft(); };
  });
  $('#btn-skip').onclick = () => {
    run.gold += 15; sfx('coin'); updateTopbar(); pendingDraft = null; showMap();
  };
}
function showTreasure() {
  screen = 'treasure';
  const choices = randomRelicChoices(3);
  stage.innerHTML = `<div class="screen">
    <h2 class="screenhead">🎁 THE HALFWAY LANDING</h2>
    <p class="screensub">A gift stall with no keeper — only a note: <i>"For whoever still carries light."</i>
      Choose one relic, and take 40 gold besides.</p>
    <div class="relicrow">${choices.map((id) => `
      <div class="relic" data-treasure="${id}"><div class="ricon">${RELICS[id].icon}</div>
        <div class="rname">${esc(RELICS[id].name)}</div><div class="rtext">${RELICS[id].text}</div></div>`).join('')}
    </div>
  </div>`;
  $$('[data-treasure]').forEach((el) => {
    el.onclick = () => { run.gold += 40; gainRelic(el.dataset.treasure); showMap(); };
  });
}
function priceFor(card) {
  const base = { common: 48, uncommon: 78, rare: 135, starter: 40 }[defOf(card).rarity];
  return Math.round(base * (hasRelic('kings_coin') ? 0.8 : 1));
}
function showShop() {
  screen = 'shop';
  if (!shopStock) {
    const cards = [];
    const seen = new Set();
    while (cards.length < 5) {
      const rarity = pick(run.rng, ['common', 'common', 'uncommon', 'uncommon', 'rare']);
      const id = pick(run.rng, draftPool(rarity));
      if (seen.has(id)) continue;
      seen.add(id);
      const card = makeCard(id, run.rng() < 0.25);
      cards.push({ card, price: priceFor(card), sold: false });
    }
    shopStock = {
      cards,
      tonics: shuffle(run.rng, Object.keys(TONICS)).slice(0, 2)
        .map((id) => ({ id, price: Math.round(TONICS[id].price * (hasRelic('kings_coin') ? 0.8 : 1)), sold: false })),
      removePrice: 75, removed: false,
    };
  }
  const s = shopStock;
  stage.innerHTML = `<div class="screen" style="justify-content:flex-start;padding-top:26px;overflow-y:auto">
    <h2 class="screenhead">🛒 MADAME VESPER'S STALL</h2>
    <div class="screensub">"Cards, tonics, and I can make a card of yours… disappear." &nbsp;·&nbsp; Your gold: <b style="color:var(--gold)">🪙 ${run.gold}</b></div>
    <div class="shopgrid">${s.cards.map((item, i) => `
      <div>${cardHtml(item.card, item.sold ? 'unplayable' : 'cardpick', `data-shop="${i}"`)}
        <div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div></div>`).join('')}
    </div>
    <div class="choices">
      ${s.tonics.map((t, i) => `<div class="choice" data-tonic-buy="${i}" style="width:250px;padding:14px">
        <div class="cicon">${TONICS[t.id].icon}</div><h3>${esc(TONICS[t.id].name)}</h3>
        <p>${esc(TONICS[t.id].text)}</p><div class="price">${t.sold ? 'SOLD' : `🪙 ${t.price}`}</div></div>`).join('')}
      <div class="choice" id="shop-remove" style="width:250px;padding:14px">
        <div class="cicon">✂</div><h3>Card Removal</h3>
        <p>Remove one card from your deck, forever.</p>
        <div class="price">${s.removed ? 'DONE' : `🪙 ${s.removePrice}`}</div></div>
    </div>
    <button class="bigbtn" id="btn-leave-shop">Leave the stall →</button>
  </div>`;
  $$('[data-shop]').forEach((el) => {
    el.onclick = () => {
      const item = s.cards[Number(el.dataset.shop)];
      if (item.sold) return;
      if (run.gold < item.price) return toast('Not enough gold, keeper.');
      run.gold -= item.price; item.sold = true;
      run.deck.push(item.card);
      sfx('coin'); toast(`${nameOf(item.card)} added to your deck`); updateTopbar(); showShop();
    };
  });
  $$('[data-tonic-buy]').forEach((el) => {
    el.onclick = () => {
      const t = s.tonics[Number(el.dataset.tonicBuy)];
      if (t.sold) return;
      if (run.tonics.length >= 3) return toast('Your tonic belt holds only 3.');
      if (run.gold < t.price) return toast('Not enough gold, keeper.');
      run.gold -= t.price; t.sold = true;
      run.tonics.push(t.id);
      sfx('coin'); updateTopbar(); showShop();
    };
  });
  $('#shop-remove').onclick = () => {
    if (s.removed) return;
    if (run.gold < s.removePrice) return toast('Not enough gold, keeper.');
    chooseCardFromDeck('✂ Remove which card?', (card) => {
      run.gold -= s.removePrice; s.removed = true;
      run.deck = run.deck.filter((c) => c.uid !== card.uid);
      toast(`${nameOf(card)} vanishes into the dark`);
      updateTopbar(); showShop();
    });
  };
  $('#btn-leave-shop').onclick = () => { shopStock = null; showMap(); };
}
function showRest() {
  screen = 'rest';
  const healAmt = Math.round(run.maxHp * 0.3 * (hasRelic('night_owl') ? 1.5 : 1));
  stage.innerHTML = `<div class="screen">
    <h2 class="screenhead">🏮 A QUIET LANTERN STALL</h2>
    <p class="screensub">No keeper, no customers — just a warm bench and a worktable of spare wicks.
      The market hums below you. Rest, or make your deck brighter?</p>
    <div class="choices">
      <div class="choice" id="rest-heal"><div class="cicon">🌙</div><h3>Rest</h3>
        <p>Heal <b>${healAmt} HP</b> (30% of max${hasRelic('night_owl') ? ', Night Owl bonus' : ''}).<br>
        You are at ♥ ${run.hp}/${run.maxHp}.</p></div>
      <div class="choice" id="rest-upgrade"><div class="cicon">🔨</div><h3>Re-wick a Card</h3>
        <p>Upgrade one card in your deck — stronger numbers, same cost, forever.</p></div>
      <div class="choice" id="rest-scavenge"><div class="cicon">🧺</div><h3>Scavenge</h3>
        <p>Search the stall's crates. Gain <b>45 gold</b> and a random tonic.</p></div>
    </div>
  </div>`;
  $('#rest-heal').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    sfx('heal'); toast(`Rested — healed ${healAmt} HP`); updateTopbar(); showMap();
  };
  $('#rest-upgrade').onclick = () => {
    const upgradable = run.deck.filter((c) => !c.upg);
    if (!upgradable.length) return toast('Every card already shines at its brightest.');
    chooseCardFromDeck('🔨 Upgrade which card?', (card) => {
      card.upg = true;
      sfx('glow'); toast(`${nameOf(card)} re-wicked and brighter!`); showMap();
    }, (c) => !c.upg);
  };
  $('#rest-scavenge').onclick = () => {
    run.gold += 45;
    if (run.tonics.length < 3) run.tonics.push(pick(run.rng, Object.keys(TONICS)));
    sfx('coin'); toast('Found 45 gold and a tonic'); updateTopbar(); showMap();
  };
}
function showEvent() {
  screen = 'event';
  if (!eventState) eventState = pick(run.rng, EVENTS);
  const ev = eventState;
  stage.innerHTML = `<div class="screen">
    <div style="font-size:64px">${ev.icon}</div>
    <h2 class="screenhead">${esc(ev.title).toUpperCase()}</h2>
    <p class="lore">${esc(ev.text)}</p>
    <div class="choices">${ev.choices.map((c, i) => `
      <div class="choice" data-event="${i}"><h3>${esc(c.label)}</h3><p>${esc(c.hint)}</p></div>`).join('')}
    </div>
  </div>`;
  $$('[data-event]').forEach((el) => {
    el.onclick = () => resolveEvent(ev.choices[Number(el.dataset.event)].fx);
  });
}
function resolveEvent(fx) {
  const done = (msg) => { toast(msg); eventState = null; updateTopbar(); showMap(); };
  const hurt = (n) => { run.hp = Math.max(1, run.hp - n); };
  switch (fx) {
    case 'leave': return done('You keep your light and walk on.');
    case 'star_buy':
      if (run.gold < 60) return toast('The seller shakes her head — you need 60 gold.');
      run.gold -= 60;
      run.deck.push(makeCard(pick(run.rng, draftPool('rare'))));
      sfx('glow'); return done('A bottled star joins your deck (Rare card)!');
    case 'star_memory':
      run.maxHp = Math.max(30, run.maxHp - 8); run.hp = Math.min(run.hp, run.maxHp);
      gainRelic(pick(run.rng, randomRelicChoices(1))); return done('A memory dims; a relic shines.');
    case 'shrine_upgrade': case 'mirror_upgrade': {
      const pool = run.deck.filter((c) => !c.upg);
      if (pool.length) { const c = pick(run.rng, pool); c.upg = true; sfx('glow'); return done(`${nameOf(c)} upgraded!`); }
      return done('Your deck already shines at its brightest.');
    }
    case 'shrine_heal': run.hp = Math.min(run.maxHp, run.hp + 18); sfx('heal'); return done('Warm wax, warmer heart: +18 HP.');
    case 'shrine_gold': run.gold += 55; hurt(6); sfx('coin'); return done('+55 gold, and a small burn (-6 HP).');
    case 'moth_remove':
      return chooseCardFromDeck('🦋 The moths will carry one card away…', (card) => {
        run.deck = run.deck.filter((c) => c.uid !== card.uid);
        done(`${nameOf(card)} flutters into the night.`);
      });
    case 'moth_card':
      run.deck.push(makeCard(pick(run.rng, draftPool('uncommon'))));
      return done('The parliament shares a secret (Uncommon card added).');
    case 'moth_heal': run.hp = Math.min(run.maxHp, run.hp + 6); sfx('heal'); return done('You bow; the moths approve. +6 HP.');
    case 'mirror_relic': hurt(10); gainRelic(pick(run.rng, randomRelicChoices(1))); return done('A relic — at the price of 10 HP.');
    case 'mirror_gold': run.gold += 90; sfx('coin'); return done('The losing mirror pays out: +90 gold.');
    case 'tea_heal': run.hp = Math.min(run.maxHp, run.hp + 24); sfx('heal'); return done('Grandmother wins again: +24 HP.');
    case 'tea_card': run.deck.push(makeCard('warm_tea', true)); return done('Warm Tea+ added to your deck.');
    case 'tea_help': run.gold += 40; run.hp = Math.min(run.maxHp, run.hp + 8); sfx('coin'); return done('+40 gold, +8 HP, and a hug.');
    default: return done('The market moves on.');
  }
}

/* ================= overlays, endings, input ================= */
function openOverlay(html) {
  overlay.innerHTML = `<div class="sheet">${html}</div>`;
  overlay.classList.remove('hidden');
  const close = $('#overlay-close');
  if (close) close.onclick = closeOverlay;
}
function closeOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }
function sortedDeck() {
  const rank = { attack: 0, skill: 1, power: 2 };
  return run.deck.slice().sort((a, b) =>
    rank[defOf(a).type] - rank[defOf(b).type] || costOf(a) - costOf(b) || nameOf(a).localeCompare(nameOf(b)));
}
function showDeck() {
  if (!run) return toast('Enter the market first, keeper.');
  openOverlay(`<h2>🂠 YOUR DECK — ${run.deck.length} cards</h2>
    <div class="deckgrid">${sortedDeck().map((c) => cardHtml(c)).join('')}</div>
    <div style="text-align:center;margin-top:18px"><button class="bigbtn" id="overlay-close">Close (Esc)</button></div>`);
}
function chooseCardFromDeck(title, onPick, filter = () => true) {
  const cards = sortedDeck().filter(filter);
  openOverlay(`<h2>${esc(title)}</h2>
    <div class="deckgrid">${cards.map((c) => cardHtml(c, 'cardpick', `data-pick="${c.uid}"`)).join('')}</div>
    <div style="text-align:center;margin-top:18px"><button class="ghostbtn" id="overlay-close">Cancel</button></div>`);
  $$('[data-pick]').forEach((el) => {
    el.onclick = () => {
      const card = run.deck.find((c) => c.uid === Number(el.dataset.pick));
      closeOverlay();
      if (card) onPick(card);
    };
  });
}
function showMapOverlay() {
  if (!run) return toast('Enter the market first, keeper.');
  if (screen === 'map') return;
  openOverlay(`<h2>🗺 THE NIGHT MARKET — floor ${run.floor}/15</h2>
    <div style="max-height:68vh;overflow-y:auto;border-radius:14px;background:rgba(14,10,44,.9)">${mapHtml(false)}</div>
    <div style="text-align:center;margin-top:16px"><button class="bigbtn" id="overlay-close">Close (Esc)</button></div>`);
}
function showHelp() {
  openOverlay(`<h2>🏮 HOW TO KEEP THE LIGHT</h2><div class="helptext">
    <p><b>Goal.</b> Climb 15 rows of the night market and defeat <b>THE UNLIT KING</b> at the top.
    If your HP reaches 0, the market goes dark — but every run drafts a different deck.</p>
    <p><b>Combat.</b> Each turn you draw 5 cards and gain <b>3 Energy</b>. Click a card to play it;
    attack cards ask you to click a target. <b>Block</b> absorbs damage and fades next turn.
    Press <b>E</b> (or End Turn) when you are done — then every enemy does exactly what its
    <b>intent</b> promised above its head.</p>
    <p><b>Glow 🏮</b> is borrowed light (max ${GLOW_MAX}). Skills kindle it, <b>Kindle</b> attacks turn it into
    damage, and some foes <b>drain</b> it. <b>🔥 Smoulder</b> burns at the start of a turn,
    <b>🌑 Dim</b> weakens attacks by 25%, <b>⚡ Cracked</b> makes a foe take 50% more damage,
    <b>☀ Bright</b> adds damage to every attack.</p>
    <p><b>The market.</b> ⚔ battles draft cards · 👹 elites drop relics · 🛒 shops sell cards, tonics
    and removal · 🏮 rest stalls heal or upgrade · ❓ events gamble · 🎁 the halfway landing gifts a relic.</p>
    <p><b>Keys.</b> 1–9 play a card · E end turn · D deck · M map · H help · Esc close / deselect.</p></div>
    <div style="text-align:center;margin-top:18px"><button class="bigbtn" id="overlay-close">Back to the market</button></div>`);
}
function saveBest(won) {
  const best = JSON.parse(localStorage.getItem('lanternfall-best') || '{"floor":0,"wins":0}');
  best.floor = Math.max(best.floor, run.floor);
  if (won) best.wins++;
  localStorage.setItem('lanternfall-best', JSON.stringify(best));
}
function endStatsHtml() {
  return `<div class="endstats">
    <span>🏮 Floor reached <b>${run.floor}/15</b></span>
    <span>💀 Foes felled <b>${run.kills}</b></span>
    <span>👹 Elites <b>${run.elitesSlain}</b></span>
    <span>🂠 Deck <b>${run.deck.length} cards</b></span>
    <span>🃏 Cards played <b>${run.cardsPlayed}</b></span>
    <span>🪙 Gold <b>${run.gold}</b></span></div>`;
}
function gameOver() {
  screen = 'over'; saveBest(false); sfx('lose');
  stage.innerHTML = `<div class="screen">
    <div style="font-size:70px">🌑</div>
    <h2 class="screenhead" style="color:#c9b8ff">THE LANTERN GOES OUT</h2>
    <p class="screensub">Wren's light gutters on floor ${run.floor}, and the market exhales into darkness.
      But borrowed stars are patient — somewhere, a new keeper is already striking a match.</p>
    ${endStatsHtml()}
    <button class="bigbtn" id="btn-again">🏮 Light a New Lantern</button>
  </div>`;
  combat = null;
  $('#btn-again').onclick = () => { newRun((Date.now() % 2147483647) || 11); showMap(); };
}
function victory() {
  screen = 'win'; saveBest(true); sfx('win');
  stage.innerHTML = `<div class="screen">
    <div style="font-size:70px">🌅</div>
    <h2 class="screenhead">DAWN BREAKS OVER THE MARKET!</h2>
    <p class="screensub">The Unlit King's crown of cold candles melts into a thousand fireflies.
      Every stall relights at once — moth, kettle, fox and widow — and Wren hangs the last lantern
      back above the gate, where it belongs. <b>You relit the dawn.</b></p>
    ${endStatsHtml()}
    <button class="bigbtn" id="btn-again">🏮 Run the Market Again</button>
  </div>`;
  combat = null;
  $('#btn-again').onclick = () => { newRun((Date.now() % 2147483647) || 13); showMap(); };
}

document.getElementById('btn-deck').onclick = showDeck;
document.getElementById('btn-map').onclick = showMapOverlay;
document.getElementById('btn-help').onclick = showHelp;
document.getElementById('btn-sound').onclick = (ev) => {
  setSound(!soundOn());
  ev.target.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`;
};
overlay.addEventListener('click', (ev) => { if (ev.target === overlay) closeOverlay(); });
document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'escape') {
    if (!overlay.classList.contains('hidden')) return closeOverlay();
    if (combat && combat.selectedUid) { combat.selectedUid = null; renderCombat(); }
    return;
  }
  if (!overlay.classList.contains('hidden')) return;
  if (key === 'd') return showDeck();
  if (key === 'm') return showMapOverlay();
  if (key === 'h') return showHelp();
  if (screen === 'combat' && combat && !combat.busy) {
    if (key === 'e' || key === ' ') { ev.preventDefault(); return endTurn(); }
    const n = Number(key);
    if (n >= 1 && n <= combat.hand.length) clickHandCard(combat.hand[n - 1].uid);
  }
});

/* ================= screenshot scenes (?shot=…) =================
   Deterministic, seeded mid-run states so the entry's screenshots are real
   renders of this exact code: a fight, the map, a draft, the boss. */
function shotScene(name, seed) {
  newRun(seed);
  run.floor = 6; run.gold = 214; run.hp = 54;
  run.relics = ['brass_key', 'ember_ring', 'firefly_jar'];
  run.deck.push(makeCard('starfall_arc'), makeCard('festival_dance', true),
    makeCard('mirror_lantern'), makeCard('everburning'), makeCard('moth_swarm'));
  const rows = run.map.byRow;
  let pathNode = rows[0][0];
  for (let r = 0; r < 5; r++) {
    pathNode.done = true;
    run.currentId = pathNode.id;
    const nextId = pathNode.next[0];
    if (nextId !== undefined) pathNode = nodeById(run.map, nextId);
  }
  if (name === 'map') { run.floor = 5; return showMap(); }
  if (name === 'draft') {
    pendingDraft = {
      gold: 86, kind: 'elite', relicTaken: false,
      cards: [makeCard('starfall_arc'), makeCard('thousand_lanterns'), makeCard('moth_swarm')],
      relicChoices: ['twin_wick', 'oil_lamp', 'wax_heart'],
    };
    return showDraft();
  }
  const boss = name === 'boss';
  if (boss) {
    run.floor = 15; run.hp = 61; run.gold = 388;
    run.relics = ['brass_key', 'ember_ring', 'firefly_jar', 'twin_wick', 'glass_slipper'];
    run.deck.push(makeCard('supernova'), makeCard('kings_lantern', true), makeCard('dawn_breaks'));
    startCombat(['__boss__'], 'boss');
    combat.turn = 4; combat.glow = 5; combat.energy = 2; combat.block = 11; combat.bright = 2;
    const king = combat.enemies[0];
    king.hp = 132; king.smoulder = 6; king.cracked = 1; king.bright = 2;
    king.intent = { kind: 'attack', dmg: 13, hits: 2, w: 3 };
    combat.hand = [makeCard('supernova'), makeCard('lantern_swing', true), makeCard('wax_guard'),
      makeCard('star_chart'), makeCard('eclipse_blade')];
    combat.draw = combat.draw.slice(0, 9);
    combat.discard = [makeCard('spark_strike'), makeCard('kindle'), makeCard('twin_flames'), makeCard('shade_cloak')];
    combat.log = ['👑 <b>THE UNLIT KING</b> rises from his throne of cold candles.',
      '🔥 <b>THE UNLIT KING</b> smoulders for 8.',
      '🃏 You play <b>Festival Dance+</b>.', '🏮 Your Glow blazes at 5 — Kindle cards are hungry.'];
    return renderCombat();
  }
  startCombat(['fox_vendor', 'umbrella_wraith'], 'battle');
  combat.turn = 3; combat.glow = 4; combat.energy = 2; combat.block = 9; combat.bright = 1;
  const [fox, wraith] = combat.enemies;
  fox.hp = 27; fox.smoulder = 4; fox.intent = { kind: 'attack', dmg: 4, hits: 3, w: 2 };
  wraith.hp = 38; wraith.dim = 2; wraith.intent = { kind: 'drain', dmg: 6, stealGlow: 2, w: 2 };
  combat.hand = [makeCard('starfall_arc'), makeCard('lantern_swing'), makeCard('wax_guard', true),
    makeCard('kindle'), makeCard('twin_flames')];
  combat.draw = combat.draw.slice(0, 7);
  combat.discard = [makeCard('spark_strike'), makeCard('spark_strike'), makeCard('deep_breath')];
  combat.log = ['⚔ <b>Fox Vendor</b> and <b>Umbrella Wraith</b> ambush you!',
    '🃏 You play <b>Shade Cloak</b> — both foes are Dim.',
    '🔥 <b>Fox Vendor</b> smoulders for 6.',
    '🏮 Glow 4: Starfall Arc would deal 9 + 12 Kindle.'];
  renderCombat();
}

paintSky();
const params = new URLSearchParams(location.search);
if (params.has('shot')) shotScene(params.get('shot'), Number(params.get('seed') || 7));
else showTitle();
