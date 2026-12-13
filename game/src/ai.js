// Enemy turn planner: pick the move+attack with the best expected trade.
import { CLASSES, forecast, rangeOf } from "./units.js";

export function reachableTiles(unit, state) {
  const { W, H, terrainAt, unitAt } = state;
  const budget = CLASSES[unit.cls].move;
  const dist = new Map(), prev = new Map();
  const key = (x, y) => x + "," + y;
  dist.set(key(unit.x, unit.y), 0);
  const queue = [[unit.x, unit.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    const d0 = dist.get(key(x, y));
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const cost = state.terrainCost(nx, ny);
      if (cost > 90) continue;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nd = d0 + cost;
      if (nd > budget) continue;
      if (dist.has(key(nx, ny)) && dist.get(key(nx, ny)) <= nd) continue;
      dist.set(key(nx, ny), nd);
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  const tiles = [];
  for (const k of dist.keys()) {
    const [x, y] = k.split(",").map(Number);
    if (unitAt(x, y) && !(x === unit.x && y === unit.y)) continue;
    tiles.push({ x, y, cost: dist.get(k) });
  }
  return { tiles, prev };
}

export function planEnemy(unit, state) {
  const heroes = state.units.filter(u => u.side === "hero" && u.hp > 0);
  const { tiles } = reachableTiles(unit, state);
  let best = null;
  for (const t of tiles) {
    const ghost = { ...unit, x: t.x, y: t.y };
    const [lo, hi] = rangeOf(ghost, state.terrainAt);
    for (const h of heroes) {
      const d = Math.abs(t.x - h.x) + Math.abs(t.y - h.y);
      if (d < lo || d > hi) continue;
      const f = forecast(ghost, h, state.terrainAt, state.units);
      let score = f.dmg * f.hit / 100;
      if (f.dmg >= h.hp) score += 30;               // secure a kill
      if (h.cls === "cleric" || h.cls === "mage") score += 3;
      if (f.counter) score -= f.cdmg * f.chit / 160; // fear the reply
      const terr = state.terrainAt(t.x, t.y);
      if (terr === "F" || terr === "T") score += 1.2; // prefer cover
      if (!best || score > best.score) best = { x: t.x, y: t.y, target: h, score };
    }
  }
  if (best) return best;
  // No attack in reach: advance toward the nearest hero, favouring cover.
  let bestTile = { x: unit.x, y: unit.y }, bestScore = -1e9;
  for (const t of tiles) {
    const near = Math.min(...heroes.map(h => Math.abs(t.x - h.x) + Math.abs(t.y - h.y)));
    let score = -near * 2;
    const terr = state.terrainAt(t.x, t.y);
    if (terr === "F" || terr === "T" || terr === "H") score += 1.5;
    if (score > bestScore) { bestScore = score; bestTile = t; }
  }
  return { x: bestTile.x, y: bestTile.y, target: null, score: 0 };
}
