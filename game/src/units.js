// Unit classes, abilities and combat maths for Ashen Banner.
export const CLASSES = {
  knight: { name: "Knight", glyph: "K", hp: 34, atk: 11, def: 6, move: 4, range: [1, 1], hit: 88,
            color: "#e8c15a", dark: "#8a6420", blurb: "Armoured blade. Shieldwall: allies beside her take -3 damage." },
  archer: { name: "Archer", glyph: "A", hp: 22, atk: 10, def: 2, move: 5, range: [2, 3], hit: 90,
            color: "#7fc46a", dark: "#3d6b30", blurb: "Longbow. +1 range and +2 damage from a hill." },
  mage:   { name: "Mage", glyph: "M", hp: 19, atk: 14, def: 1, move: 4, range: [1, 2], hit: 82,
            color: "#b78ce8", dark: "#5f3d8f", blurb: "Ember magic ignores half of defence. Splashes neighbours for 3." },
  cleric: { name: "Cleric", glyph: "C", hp: 24, atk: 7, def: 3, move: 5, range: [1, 2], hit: 85,
            color: "#f2ead8", dark: "#9a8a68", blurb: "Mend: heal an ally for 12 instead of attacking." },
  brute:  { name: "Brute", glyph: "B", hp: 38, atk: 13, def: 4, move: 3, range: [1, 1], hit: 80,
            color: "#d95f4b", dark: "#7c2d20", blurb: "Slow, huge, hits like a falling gate." },
  stalker:{ name: "Stalker", glyph: "S", hp: 20, atk: 11, def: 2, move: 6, range: [1, 1], hit: 92,
            color: "#e08a3c", dark: "#7c4a1c", blurb: "Fast knife. +4 damage striking from forest." },
  hexer:  { name: "Hexer", glyph: "H", hp: 18, atk: 12, def: 1, move: 4, range: [1, 2], hit: 84,
            color: "#c44b7a", dark: "#6e2440", blurb: "Curses from range; magic ignores half of defence." },
  warlord:{ name: "Warlord", glyph: "W", hp: 46, atk: 15, def: 6, move: 4, range: [1, 1], hit: 86,
            color: "#8e2f2f", dark: "#4a1414", blurb: "The Ashen Warlord. End him to end the war." },
};
export const TERRAIN = {
  ".": { name: "Plain", cost: 1, def: 0, avoid: 0 },
  "F": { name: "Forest", cost: 2, def: 2, avoid: 18 },
  "H": { name: "Hill", cost: 2, def: 1, avoid: 8 },
  "~": { name: "River", cost: 99, def: 0, avoid: 0 },
  "T": { name: "Fort", cost: 1, def: 3, avoid: 12, heal: 5 },
  "R": { name: "Road", cost: 1, def: 0, avoid: 0 },
};
export function makeUnit(cls, side, x, y, name) {
  const c = CLASSES[cls];
  return { cls, side, x, y, name: name || c.name, hp: c.hp, maxHp: c.hp,
           acted: false, moved: false, id: Math.random().toString(36).slice(2, 8) };
}
export function rangeOf(unit, terrainAt) {
  const c = CLASSES[unit.cls];
  let hi = c.range[1];
  if (unit.cls === "archer" && terrainAt(unit.x, unit.y) === "H") hi += 1;
  return [c.range[0], hi];
}
export function forecast(att, def, terrainAt, units) {
  const a = CLASSES[att.cls], d = CLASSES[def.cls];
  const terr = TERRAIN[terrainAt(def.x, def.y)] || TERRAIN["."];
  let atk = a.atk;
  if (att.cls === "archer" && terrainAt(att.x, att.y) === "H") atk += 2;
  if (att.cls === "stalker" && terrainAt(att.x, att.y) === "F") atk += 4;
  let guard = d.def + terr.def;
  if (att.cls === "mage" || att.cls === "hexer") guard = Math.floor(guard / 2);
  const shielded = units.some(u => u.side === def.side && u.cls === "knight" && u !== def &&
    Math.abs(u.x - def.x) + Math.abs(u.y - def.y) === 1);
  if (shielded) guard += 3;
  const dmg = Math.max(1, atk - guard);
  const hit = Math.max(30, Math.min(100, a.hit - terr.avoid));
  const dist = Math.abs(att.x - def.x) + Math.abs(att.y - def.y);
  const [lo, hi] = rangeOf(def, terrainAt);
  const counter = def.hp > 0 && dist >= lo && dist <= hi && def.cls !== "cleric";
  let cdmg = 0, chit = 0;
  if (counter) {
    const at = TERRAIN[terrainAt(att.x, att.y)] || TERRAIN["."];
    let cg = a.def + at.def;
    if (def.cls === "mage" || def.cls === "hexer") cg = Math.floor(cg / 2);
    cdmg = Math.max(1, d.atk - cg);
    chit = Math.max(30, Math.min(100, d.hit - at.avoid));
  }
  return { dmg, hit, counter, cdmg, chit, shielded };
}
