// All drawing: board, terrain, unit silhouettes, overlays and panels.
import { CLASSES, TERRAIN } from "./units.js";

export const TILE = 64, OX = 36, OY = 92;
export const tileXY = (x, y) => [OX + x * TILE, OY + y * TILE];

const GROUND = { ".": ["#7d9b52", "#74934b"], "F": ["#5d7f42", "#55753c"], "H": ["#a08b5a", "#968151"],
                 "~": ["#3f6f9e", "#38648f"], "T": ["#9b8f7d", "#8f8371"], "R": ["#b09a6e", "#a48f64"] };

export function drawBoard(g, state, t) {
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "#241a12"); grad.addColorStop(1, "#171008");
  g.fillStyle = grad; g.fillRect(0, 0, 1280, 720);
  for (let y = 0; y < state.H; y++) for (let x = 0; x < state.W; x++) {
    const ch = state.terrainAt(x, y), [px, py] = tileXY(x, y);
    g.fillStyle = GROUND[ch][(x + y) % 2];
    g.fillRect(px, py, TILE, TILE);
    drawTerrain(g, ch, px, py, x, y, t);
    g.strokeStyle = "rgba(30,22,12,.28)"; g.lineWidth = 1;
    g.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  }
  g.strokeStyle = "#c9a45c"; g.lineWidth = 3;
  g.strokeRect(OX - 2, OY - 2, state.W * TILE + 4, state.H * TILE + 4);
}
function drawTerrain(g, ch, px, py, x, y, t) {
  const seed = (x * 37 + y * 91) % 13;
  if (ch === "F") {
    for (const [dx, dy, s] of [[18, 40, 15], [40, 30, 19], [30, 50, 13]]) {
      g.fillStyle = "#4a3820"; g.fillRect(px + dx - 2, py + dy, 4, 10);
      g.fillStyle = "#2e5226";
      g.beginPath(); g.moveTo(px + dx, py + dy - s * 1.7);
      g.lineTo(px + dx - s * .75, py + dy + 2); g.lineTo(px + dx + s * .75, py + dy + 2); g.fill();
      g.fillStyle = "#3a6530";
      g.beginPath(); g.moveTo(px + dx, py + dy - s * 1.7);
      g.lineTo(px + dx, py + dy + 2); g.lineTo(px + dx + s * .75, py + dy + 2); g.fill();
    }
  } else if (ch === "H") {
    g.fillStyle = "#7d6a42";
    g.beginPath(); g.moveTo(px + 8, py + 52); g.lineTo(px + 32, py + 14); g.lineTo(px + 56, py + 52); g.fill();
    g.fillStyle = "#cbb98d";
    g.beginPath(); g.moveTo(px + 24, py + 27); g.lineTo(px + 32, py + 14); g.lineTo(px + 41, py + 27);
    g.lineTo(px + 36, py + 23); g.lineTo(px + 32, py + 28); g.lineTo(px + 28, py + 23); g.fill();
  } else if (ch === "~") {
    g.strokeStyle = "rgba(190,225,255,.55)"; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 16, off = Math.sin(t / 600 + x + i) * 4;
      g.beginPath(); g.moveTo(px + 8 + off, wy);
      g.quadraticCurveTo(px + 20 + off, wy - 5, px + 32 + off, wy);
      g.quadraticCurveTo(px + 44 + off, wy + 5, px + 56 + off, wy); g.stroke();
    }
  } else if (ch === "T") {
    g.fillStyle = "#6e6252"; g.fillRect(px + 10, py + 18, 44, 36);
    g.fillStyle = "#7d7060";
    for (let i = 0; i < 4; i++) g.fillRect(px + 10 + i * 12, py + 10, 8, 12);
    g.fillStyle = "#3a2f22"; g.fillRect(px + 27, py + 34, 11, 20);
    g.fillStyle = "#c44b3c"; g.beginPath();
    g.moveTo(px + 32, py + 2); g.lineTo(px + 46, py + 7); g.lineTo(px + 32, py + 12); g.fill();
    g.strokeStyle = "#4a3a26"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px + 32, py + 2); g.lineTo(px + 32, py + 14); g.stroke();
  } else if (ch === "." && seed < 3) {
    g.fillStyle = "rgba(240,230,180,.5)";
    g.beginPath(); g.arc(px + 14 + seed * 14, py + 18 + seed * 9, 2.2, 0, 7); g.fill();
  }
}
export function drawHighlights(g, state) {
  if (state.phase !== "hero") return;
  const pulse = 0.42 + Math.sin(performance.now() / 280) * 0.1;
  if (state.moveTiles) for (const t of state.moveTiles) {
    const [px, py] = tileXY(t.x, t.y);
    g.fillStyle = `rgba(60,150,255,${pulse})`; g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    g.strokeStyle = "rgba(160,210,255,.8)"; g.lineWidth = 1.5;
    g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
  if (state.attackTiles) for (const t of state.attackTiles) {
    const [px, py] = tileXY(t.x, t.y);
    g.fillStyle = `rgba(255,80,60,${pulse + .12})`; g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    g.strokeStyle = "#ff6a55"; g.lineWidth = 2; g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
  if (state.hover) {
    const [px, py] = tileXY(state.hover.x, state.hover.y);
    g.strokeStyle = "#fff3cf"; g.lineWidth = 3; g.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
}
export function drawUnit(g, u, t) {
  const c = CLASSES[u.cls];
  const [px, py] = tileXY(u.x, u.y);
  const cx = px + TILE / 2, bob = Math.sin(t / 500 + u.x * 2 + u.y) * 1.6;
  const base = py + TILE - 9 + bob * .3;
  g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath(); g.ellipse(cx, py + TILE - 7, 19, 6, 0, 0, 7); g.fill();
  if (u.acted && u.side === "hero") g.globalAlpha = 0.55;
  // cloak / body silhouette, distinct per class family
  g.fillStyle = c.dark;
  g.beginPath();
  g.moveTo(cx - 15, base); g.quadraticCurveTo(cx - 16, base - 26, cx - 8, base - 34);
  g.lineTo(cx + 8, base - 34); g.quadraticCurveTo(cx + 16, base - 26, cx + 15, base); g.fill();
  g.fillStyle = c.color;
  g.beginPath();
  g.moveTo(cx - 12, base); g.quadraticCurveTo(cx - 12, base - 24, cx - 6, base - 31);
  g.lineTo(cx + 6, base - 31); g.quadraticCurveTo(cx + 12, base - 24, cx + 12, base); g.fill();
  // head + class headgear / weapon
  g.fillStyle = "#f0c8a0"; g.beginPath(); g.arc(cx, base - 38, 8, 0, 7); g.fill();
  g.strokeStyle = "#e8e2d4"; g.lineWidth = 3; g.lineCap = "round";
  if (u.cls === "knight" || u.cls === "brute" || u.cls === "warlord") {
    g.fillStyle = u.side === "hero" ? "#cfd6de" : "#5a4a4a";
    g.beginPath(); g.arc(cx, base - 39, 9, Math.PI, 0); g.fill();
    g.fillRect(cx - 9, base - 39, 18, 4);
    g.strokeStyle = "#dfe6ee"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx + 13, base - 12); g.lineTo(cx + 22, base - 34); g.stroke();
    g.fillStyle = c.dark; g.fillRect(cx - 22, base - 30, 11, 20);
    g.fillStyle = c.color; g.fillRect(cx - 20, base - 28, 7, 16);
  } else if (u.cls === "archer" || u.cls === "stalker") {
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(cx - 9, base - 40); g.quadraticCurveTo(cx, base - 52, cx + 9, base - 40);
    g.lineTo(cx + 6, base - 34); g.lineTo(cx - 6, base - 34); g.fill();
    if (u.cls === "archer") {
      g.strokeStyle = "#8a6420"; g.lineWidth = 3;
      g.beginPath(); g.arc(cx + 15, base - 26, 15, -1.2, 1.2); g.stroke();
      g.strokeStyle = "#eee"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + 20, base - 40); g.lineTo(cx + 20, base - 12); g.stroke();
    } else {
      g.strokeStyle = "#dfe6ee"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx + 12, base - 14); g.lineTo(cx + 20, base - 26); g.stroke();
    }
  } else { // mage, cleric, hexer: staff with glowing orb
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(cx - 10, base - 38); g.lineTo(cx, base - 56); g.lineTo(cx + 10, base - 38); g.fill();
    g.strokeStyle = "#6e4a26"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx + 15, base - 2); g.lineTo(cx + 15, base - 42); g.stroke();
    const glow = 4.5 + Math.sin(t / 300 + u.x) * 1.2;
    g.fillStyle = u.cls === "cleric" ? "#ffe9a8" : "#e8a8ff";
    g.beginPath(); g.arc(cx + 15, base - 46, glow, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // side ring + hp bar + glyph
  g.strokeStyle = u.side === "hero" ? "#57b7ff" : "#ff5a47"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(cx, py + TILE - 7, 20, 7, 0, 0, 7); g.stroke();
  g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(px + 8, py + 4, TILE - 16, 7);
  const frac = Math.max(0, u.hp / u.maxHp);
  g.fillStyle = frac > .5 ? "#69d66f" : frac > .25 ? "#e8c15a" : "#e85447";
  g.fillRect(px + 9, py + 5, (TILE - 18) * frac, 5);
  g.fillStyle = "#fff"; g.font = "bold 11px Georgia"; g.textAlign = "center";
  g.fillText(u.hp + "", cx, py + 24);
}
export function panel(g, x, y, w, h, title) {
  g.fillStyle = "rgba(32,23,15,.92)";
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.strokeStyle = "#c9a45c"; g.lineWidth = 2; g.stroke();
  if (title) {
    g.fillStyle = "#e8c15a"; g.font = "bold 17px Georgia"; g.textAlign = "left";
    g.fillText(title, x + 16, y + 28);
  }
}
export function text(g, s, x, y, size, color, align, bold) {
  g.fillStyle = color || "#f2ead8";
  g.font = (bold ? "bold " : "") + (size || 15) + "px Georgia";
  g.textAlign = align || "left";
  g.fillText(s, x, y);
}
export { TERRAIN };
