// Ashen Banner — a turn-based tactics campaign in three battles.
// Click a hero, click a blue tile to move, then click a red enemy to attack
// (or an ally to mend, for the Cleric). Space ends the turn, M mutes.
import { CLASSES, TERRAIN, makeUnit, forecast, rangeOf } from "./units.js";
import { MAPS } from "./maps.js";
import { reachableTiles, planEnemy } from "./ai.js";
import { drawBoard, drawHighlights, drawUnit, panel, text, TILE, OX, OY, tileXY } from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const cv = document.getElementById("cv"), g = cv.getContext("2d");
const W = 12, H = 9;
let rngState = 987654321;
const rand = () => (rngState = (rngState * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const S = {
  screen: "title", mapIdx: 0, units: [], phase: "hero", round: 1,
  selected: null, moveTiles: null, attackTiles: null, hover: null,
  log: [], floats: [], anim: null, banner: null, busy: false,
  terrainAt(x, y) { return MAPS[S.mapIdx].rows[y][x]; },
  terrainCost(x, y) { return TERRAIN[S.terrainAt(x, y)].cost; },
  unitAt(x, y) { return S.units.find(u => u.hp > 0 && u.x === x && u.y === y); },
  W, H,
};
function say(s) { S.log.unshift(s); S.log = S.log.slice(0, 7); }
function loadMap(i) {
  S.mapIdx = i; S.round = 1; S.phase = "hero"; S.selected = null;
  S.moveTiles = S.attackTiles = null; S.busy = false; S.log = [];
  const m = MAPS[i];
  S.units = [
    ...m.heroes.map(([c, x, y, n]) => makeUnit(c, "hero", x, y, n)),
    ...m.foes.map(([c, x, y]) => makeUnit(c, "foe", x, y)),
  ];
  say(m.brief);
  S.banner = { text: m.title, until: performance.now() + 2200 };
}
function alive(side) { return S.units.filter(u => u.side === side && u.hp > 0); }
function checkEnd() {
  if (!alive("foe").length) {
    if (S.mapIdx >= MAPS.length - 1) { S.screen = "win"; sfx.win(); }
    else { S.screen = "between"; sfx.win(); }
    return true;
  }
  if (!alive("hero").length) { S.screen = "lose"; sfx.lose(); return true; }
  return false;
}
function floatText(x, y, s, color) {
  const [px, py] = tileXY(x, y);
  S.floats.push({ x: px + TILE / 2, y: py + 10, s, color, born: performance.now() });
}
function strike(att, def, isCounter) {
  const f = forecast(att, def, S.terrainAt, S.units);
  const hit = isCounter ? f.chit : f.hit, dmg = isCounter ? f.cdmg : f.dmg;
  sfx.swing();
  if (rand() * 100 < hit) {
    def.hp -= dmg; sfx.hit();
    floatText(def.x, def.y, "-" + dmg, def.side === "hero" ? "#ff8a75" : "#ffe9a8");
    say(`${att.name} hits ${def.name} for ${dmg}${f.shielded && !isCounter ? " (shieldwall softened it)" : ""}.`);
    if (att.cls === "mage" && !isCounter) {
      for (const u of S.units) if (u.hp > 0 && u.side === def.side && u !== def &&
        Math.abs(u.x - def.x) + Math.abs(u.y - def.y) === 1) {
        u.hp -= 3; floatText(u.x, u.y, "-3 splash", "#e8a8ff");
      }
    }
    if (def.hp <= 0) { def.hp = 0; sfx.death(); say(`${def.name} falls!`); floatText(def.x, def.y, "FALLEN", "#fff"); }
  } else {
    sfx.miss();
    floatText(def.x, def.y, "MISS", "#cfd6de");
    const terr = TERRAIN[S.terrainAt(def.x, def.y)];
    say(`${att.name} misses ${def.name}${terr.avoid ? " — the " + terr.name.toLowerCase() + " spoiled the shot" : ""}.`);
  }
}
function doAttack(att, def) {
  strike(att, def, false);
  if (def.hp > 0 && att.hp > 0) {
    const f = forecast(att, def, S.terrainAt, S.units);
    if (f.counter) strike(def, att, true);
  }
  att.acted = true;
}
function select(u) {
  S.selected = u; sfx.select();
  refreshTiles();
}
function refreshTiles() {
  const u = S.selected;
  if (!u || u.acted) { S.moveTiles = S.attackTiles = null; return; }
  S.moveTiles = u.moved ? [] : reachableTiles(u, S).tiles.filter(t => !(t.x === u.x && t.y === u.y));
  const [lo, hi] = rangeOf(u, S.terrainAt);
  S.attackTiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y);
    if (d >= lo && d <= hi) S.attackTiles.push({ x, y });
  }
}
function afterHeroAction() {
  S.selected = null; S.moveTiles = S.attackTiles = null;
  if (checkEnd()) return;
  if (alive("hero").every(u => u.acted)) enemyTurn();
}
function endHeroTurn() {
  if (S.phase !== "hero" || S.busy) return;
  for (const u of alive("hero")) u.acted = true;
  afterHeroAction();
}
async function enemyTurn() {
  S.phase = "foe"; S.busy = true; S.selected = null;
  S.moveTiles = S.attackTiles = null;
  S.banner = { text: "Enemy Turn", until: performance.now() + 1100 };
  sfx.turn();
  await wait(650);
  for (const foe of alive("foe")) {
    if (S.screen !== "battle") return;
    const plan = planEnemy(foe, S);
    if (plan.x !== foe.x || plan.y !== foe.y) {
      await animateMove(foe, plan.x, plan.y);
      foe.x = plan.x; foe.y = plan.y; sfx.move();
    }
    await wait(240);
    if (plan.target && plan.target.hp > 0) { doAttack(foe, plan.target); await wait(520); }
    if (checkEnd()) return;
  }
  S.round++;
  for (const u of S.units) { u.acted = false; u.moved = false; }
  for (const u of alive("hero")) {
    const terr = TERRAIN[S.terrainAt(u.x, u.y)];
    if (terr.heal && u.hp < u.maxHp) {
      const healed = Math.min(terr.heal, u.maxHp - u.hp);
      u.hp += healed; floatText(u.x, u.y, "+" + healed + " fort", "#9fe8a8");
    }
  }
  S.phase = "hero"; S.busy = false;
  S.banner = { text: "Your Turn — Round " + S.round, until: performance.now() + 1200 };
  sfx.turn();
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function animateMove(u, tx, ty) {
  return new Promise(done => {
    const sx = u.x, sy = u.y, t0 = performance.now();
    S.anim = { u, sx, sy, tx, ty, t0, dur: 300 };
    const step = () => {
      if (performance.now() - t0 >= 300) { S.anim = null; done(); }
      else requestAnimationFrame(step);
    };
    step();
  });
}
function clickTile(x, y) {
  if (S.screen !== "battle" || S.phase !== "hero" || S.busy) return;
  const clicked = S.unitAt(x, y), sel = S.selected;
  if (sel && !sel.acted && clicked && clicked.side === "foe") {
    const [lo, hi] = rangeOf(sel, S.terrainAt);
    const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
    if (d >= lo && d <= hi) { doAttack(sel, clicked); afterHeroAction(); return; }
  }
  if (sel && sel.cls === "cleric" && !sel.acted && clicked && clicked.side === "hero" && clicked !== sel) {
    const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
    if (d <= 2 && clicked.hp < clicked.maxHp) {
      const healed = Math.min(12, clicked.maxHp - clicked.hp);
      clicked.hp += healed; sel.acted = true; sfx.heal();
      floatText(clicked.x, clicked.y, "+" + healed, "#9fe8a8");
      say(`Maren mends ${clicked.name} for ${healed}.`);
      afterHeroAction(); return;
    }
  }
  if (sel && !sel.moved && !sel.acted && S.moveTiles &&
      S.moveTiles.some(t => t.x === x && t.y === y)) {
    sel.x = x; sel.y = y; sel.moved = true; sfx.move();
    refreshTiles(); return;
  }
  if (clicked && clicked.side === "hero" && !clicked.acted) { select(clicked); return; }
  if (sel && x === sel.x && y === sel.y) { // click self: wait
    sel.acted = true; say(`${sel.name} holds position.`); afterHeroAction(); return;
  }
  S.selected = null; S.moveTiles = S.attackTiles = null;
}
cv.addEventListener("click", e => {
  const r = cv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  if (S.screen === "title") { S.screen = "battle"; loadMap(0); return; }
  if (S.screen === "between") { S.screen = "battle"; loadMap(S.mapIdx + 1); return; }
  if (S.screen === "win" || S.screen === "lose") { S.screen = "title"; return; }
  if (mx > 856 && my > 640 && mx < 1040 && my < 692) { endHeroTurn(); return; }
  const x = Math.floor((mx - OX) / TILE), y = Math.floor((my - OY) / TILE);
  if (x >= 0 && x < W && y >= 0 && y < H) clickTile(x, y);
});
cv.addEventListener("mousemove", e => {
  const r = cv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  const x = Math.floor((mx - OX) / TILE), y = Math.floor((my - OY) / TILE);
  S.hover = (x >= 0 && x < W && y >= 0 && y < H) ? { x, y } : null;
});
addEventListener("keydown", e => {
  if (e.code === "Space") { e.preventDefault(); if (S.screen === "battle") endHeroTurn(); }
  if (e.key === "m" || e.key === "M") say(toggleMute() ? "Sound off." : "Sound on.");
  if (e.key === "Escape") { S.selected = null; S.moveTiles = S.attackTiles = null; }
});
function drawSidePanel() {
  panel(g, 832, 92, 412, 576);
  text(g, MAPS[S.mapIdx].title, 856, 126, 21, "#e8c15a", "left", true);
  text(g, `Round ${S.round} · ${S.phase === "hero" ? "Your turn" : "Enemy turn"}`, 856, 152, 16, "#f2ead8");
  text(g, `Heroes ${alive("hero").length}/4 · Enemies ${alive("foe").length}`, 1080, 152, 16, "#cfd6de", "left");
  // turn order strip
  text(g, "TURN ORDER", 856, 182, 13, "#c9a45c", "left", true);
  const order = [...alive("hero"), ...alive("foe")];
  order.forEach((u, i) => {
    const x = 856 + i * 36, y = 192;
    g.fillStyle = CLASSES[u.cls].color;
    g.beginPath(); g.roundRect(x, y, 30, 30, 6); g.fill();
    g.strokeStyle = u.side === "hero" ? "#57b7ff" : "#ff5a47"; g.lineWidth = 2; g.stroke();
    if (u.acted && u.side === "hero") { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(x, y, 30, 30); }
    text(g, CLASSES[u.cls].glyph, x + 15, y + 21, 16, "#241a12", "center", true);
  });
  const focus = (S.hover && S.unitAt(S.hover.x, S.hover.y)) || S.selected;
  let y = 252;
  if (focus) {
    const c = CLASSES[focus.cls], terr = TERRAIN[S.terrainAt(focus.x, focus.y)];
    text(g, `${focus.name} — ${c.name}`, 856, y, 20, c.color, "left", true); y += 26;
    text(g, `HP ${focus.hp}/${focus.maxHp} · ATK ${c.atk} · DEF ${c.def} · MOVE ${c.move}`, 856, y, 16); y += 23;
    const [lo, hi] = rangeOf(focus, S.terrainAt);
    text(g, `Range ${lo}–${hi} · Hit ${c.hit}% · on ${terr.name}` +
      (terr.def || terr.avoid ? ` (+${terr.def} def, +${terr.avoid} avoid)` : ""), 856, y, 16); y += 24;
    wrap(c.blurb, 856, y, 364, 15, "#d8cdb4"); y += 44;
    if (S.selected && focus.side === "foe" && S.selected !== focus) {
      const f = forecast(S.selected, focus, S.terrainAt, S.units);
      panel(g, 856, y - 6, 364, 86, null);
      text(g, `Forecast: ${S.selected.name} → ${focus.name}`, 872, y + 20, 16, "#ffe9a8", "left", true);
      text(g, `${f.dmg} damage · ${f.hit}% hit` +
        (f.dmg >= focus.hp ? " · LETHAL" : ""), 872, y + 46, 16, "#ffb59d");
      text(g, f.counter ? `Counter: ${f.cdmg} damage · ${f.chit}% hit` : "No counterattack", 872, y + 68, 16, "#cfd6de");
      y += 100;
    }
  } else {
    text(g, "Click a hero to move and attack.", 856, y, 16, "#d8cdb4"); y += 24;
    text(g, "Blue = move · Red = attack range.", 856, y, 15, "#d8cdb4"); y += 22;
    text(g, "Forest & fort give cover; hills extend", 856, y, 15, "#d8cdb4"); y += 22;
    text(g, "archers; rivers block movement.", 856, y, 15, "#d8cdb4"); y += 34;
  }
  text(g, "BATTLE LOG", 856, 520, 13, "#c9a45c", "left", true);
  S.log.slice(0, 5).forEach((s, i) => wrap(s, 856, 544 + i * 21, 364, 14, i ? "#b8ab90" : "#f2ead8", 1));
  // end turn button
  const ready = S.phase === "hero" && !S.busy;
  g.fillStyle = ready ? "#8a6420" : "#4a3a26";
  g.beginPath(); g.roundRect(856, 640, 184, 52, 9); g.fill();
  g.strokeStyle = "#e8c15a"; g.lineWidth = 2; g.stroke();
  text(g, "END TURN ⏎", 948, 673, 18, "#fff3cf", "center", true);
  text(g, "Space = end turn", 1058, 664, 14, "#b8ab90");
  text(g, "M = mute · Esc = deselect", 1058, 686, 14, "#b8ab90");
}
function wrap(s, x, y, maxW, size, color, maxLines) {
  g.font = size + "px Georgia";
  const words = s.split(" "); let line = "", lines = 0;
  for (const w of words) {
    if (g.measureText(line + w).width > maxW && line) {
      text(g, line, x, y + lines * (size + 5), size, color); lines++;
      if (maxLines && lines >= maxLines) return;
      line = "";
    }
    line += w + " ";
  }
  if (line) text(g, line, x, y + lines * (size + 5), size, color);
}
function drawTitle(t) {
  loadMapSilent();
  drawBoard(g, S, t);
  for (const u of S.units) drawUnit(g, u, t);
  g.fillStyle = "rgba(16,10,6,.72)"; g.fillRect(0, 0, 1280, 720);
  text(g, "ASHEN BANNER", 640, 250, 84, "#e8c15a", "center", true);
  text(g, "A turn-based tactics campaign in three battles", 640, 300, 24, "#f2ead8", "center");
  text(g, "Lead Sera's four heroes against the Ashen Warlord.", 640, 348, 19, "#d8cdb4", "center");
  text(g, "Positioning, terrain and combined abilities win battles — not luck alone.", 640, 378, 19, "#d8cdb4", "center");
  g.fillStyle = "#8a6420"; g.beginPath(); g.roundRect(520, 430, 240, 58, 10); g.fill();
  g.strokeStyle = "#e8c15a"; g.lineWidth = 2; g.stroke();
  text(g, "BEGIN THE CAMPAIGN", 640, 467, 19, "#fff3cf", "center", true);
  text(g, "Mouse: select · move · attack    Space: end turn    M: mute", 640, 540, 16, "#b8ab90", "center");
}
let titleLoaded = false;
function loadMapSilent() { if (!titleLoaded) { loadMap(0); titleLoaded = true; S.banner = null; } }
function drawEnd(title, lines, color) {
  drawBoard(g, S, performance.now());
  for (const u of alive("hero").concat(alive("foe"))) drawUnit(g, u, performance.now());
  g.fillStyle = "rgba(16,10,6,.78)"; g.fillRect(0, 0, 1280, 720);
  text(g, title, 640, 290, 64, color, "center", true);
  lines.forEach((s, i) => text(g, s, 640, 350 + i * 34, 21, "#f2ead8", "center"));
  text(g, "Click to continue", 640, 540, 17, "#b8ab90", "center");
}
function frame(t) {
  if (S.screen === "title") drawTitle(t);
  else {
    drawBoard(g, S, t);
    text(g, "ASHEN BANNER", 36, 52, 30, "#e8c15a", "left", true);
    text(g, MAPS[S.mapIdx].brief, 330, 50, 16, "#d8cdb4");
    drawHighlights(g, S);
    const sorted = [...S.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      if (S.anim && S.anim.u === u) {
        const k = Math.min(1, (t - S.anim.t0) / S.anim.dur);
        const ox = u.x, oy = u.y;
        u.x = S.anim.sx + (S.anim.tx - S.anim.sx) * k;
        u.y = S.anim.sy + (S.anim.ty - S.anim.sy) * k;
        drawUnit(g, u, t); u.x = ox; u.y = oy;
      } else drawUnit(g, u, t);
    }
    drawSidePanel();
    S.floats = S.floats.filter(f => t - f.born < 1300);
    for (const f of S.floats) {
      const k = (t - f.born) / 1300;
      g.globalAlpha = 1 - k;
      text(g, f.s, f.x, f.y - k * 42, 22, f.color, "center", true);
      g.globalAlpha = 1;
    }
    if (S.banner && t < S.banner.until) {
      g.fillStyle = "rgba(16,10,6,.55)"; g.fillRect(0, 300, 1280, 92);
      text(g, S.banner.text, 640, 358, 44, "#ffe9a8", "center", true);
    }
    if (S.screen === "between")
      drawEnd("VICTORY", [`${MAPS[S.mapIdx].title} is won.`, "Your heroes catch their breath…"], "#9fe8a8");
    if (S.screen === "win")
      drawEnd("THE BANNER FALLS", ["The Warlord is defeated and the road is free.", `Campaign won in round ${S.round} of the final battle.`], "#e8c15a");
    if (S.screen === "lose")
      drawEnd("DEFEAT", ["The banner is ash, and the road belongs to the raiders."], "#ff8a75");
  }
  requestAnimationFrame(frame);
}
// Screenshot staging: ?shot=cover|forecast|enemy|victory renders a real moment.
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  S.screen = "battle"; loadMap(shot === "victory" ? 2 : 0); S.banner = null;
  if (shot === "cover" || shot === "forecast") {
    const sera = S.units[0], pell = S.units[1];
    sera.x = 9; sera.y = 4; pell.x = 9; pell.y = 2;
    S.units[2].x = 9; S.units[2].y = 6; S.units[3].x = 9; S.units[3].y = 5;
    S.units[5].x = 10; S.units[5].y = 2; S.units[6].x = 10; S.units[6].y = 6;
    const brute = S.units[4]; brute.x = 10; brute.y = 4; brute.hp = 26;
    select(sera);
    S.hover = { x: 10, y: 4 };
    say("Sera crosses the ford and faces the brute.");
    say("Pell takes the forest for cover.");
  }
  if (shot === "enemy") {
    loadMap(1); S.banner = null; S.phase = "foe"; S.round = 3;
    S.units[0].x = 5; S.units[0].y = 4; S.units[1].x = 4; S.units[1].y = 5;
    S.units[2].hp = 13; S.units[4].hp = 21;
    say("Stalker strikes from the forest for 9.");
    say("Maren mends Ivo for 12.");
  }
  if (shot === "victory") {
    S.units.forEach(u => { if (u.side === "foe") u.hp = 0; });
    S.units[0].x = 7; S.units[0].y = 2; S.round = 6; S.screen = "win";
  }
}
requestAnimationFrame(frame);
