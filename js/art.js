// ===== ART: procedural drawing of ground, buildings, people, vehicles, trees, maps =====
const ART = {};

// ---------- texture patterns
function makePattern(base, dots, size = 128, seed = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const r = U.rng(seed);
  dots.forEach(([color, n, s]) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const x = r() * size, y = r() * size, w = s * (0.5 + r());
      g.fillRect(x, y, w, w * (0.6 + r() * 0.8));
    }
  });
  return c;
}
ART.init = function (ctx) {
  ART.pat = {
    grass: ctx.createPattern(makePattern('#7fa65a', [['#6f9a4c', 140, 3], ['#8db667', 120, 3], ['#9bbd6a', 30, 2], ['#5f8a42', 30, 2]], 128, 3), 'repeat'),
    lawn: ctx.createPattern(makePattern('#9fca6e', [['#93c062', 160, 3], ['#aad47a', 120, 2], ['#8ab85c', 40, 2]], 128, 5), 'repeat'),
    laterite: ctx.createPattern(makePattern('#c69a6a', [['#b98b5c', 160, 3], ['#d2a877', 100, 2], ['#a87b50', 40, 2], ['#8fa45c', 20, 4]], 128, 7), 'repeat'),
    urban: ctx.createPattern(makePattern('#cdbb9c', [['#c2ae8e', 150, 3], ['#d8c8aa', 120, 2], ['#b9a383', 40, 2], ['#a9a090', 30, 3]], 128, 9), 'repeat'),
    sand: ctx.createPattern(makePattern('#ead7a6', [['#e0cb96', 150, 2], ['#f2e3ba', 120, 2], ['#d4bd88', 30, 2]], 128, 11), 'repeat'),
    paving: ctx.createPattern(makePaving(), 'repeat'),
    terracotta: ctx.createPattern(makeTiles('#c47a52', '#b06a44'), 'repeat'),
    asphalt: ctx.createPattern(makePattern('#4b4b4e', [['#444447', 200, 2], ['#545458', 160, 2], ['#3d3d40', 40, 2]], 128, 13), 'repeat'),
    campusRoad: ctx.createPattern(makePattern('#8e8f92', [['#86878a', 200, 2], ['#97989b', 160, 2]], 128, 15), 'repeat'),
    dirt: ctx.createPattern(makePattern('#b5814f', [['#a87545', 200, 3], ['#c18e5c', 140, 2], ['#9a6a3e', 40, 2]], 128, 17), 'repeat'),
    path: ctx.createPattern(makePattern('#d9c9a8', [['#cfbf9c', 200, 2], ['#e2d3b4', 140, 2]], 128, 19), 'repeat'),
  };
};
function makePaving() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#c9714f'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#a95a3c'; g.lineWidth = 1;
  for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  g.fillStyle = 'rgba(232,170,130,0.35)';
  g.fillRect(16, 16, 16, 16); g.fillRect(48, 48, 16, 16);
  return c;
}
function makeTiles(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 32, 32); g.fillStyle = b; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);
  return c;
}
function fillPat(ctx, pat, cam) {
  ctx.save();
  ctx.fillStyle = pat;
  ctx.fill();
  ctx.restore();
}

// ---------- ground
ART.drawGround = function (ctx, view, t) {
  const { x, y, w, h } = view;
  ctx.fillStyle = ART.pat.grass;
  ctx.fillRect(x, y, w, h);
  // hill shading bands between village and city
  if (y < 3700 && y + h > 2300) {
    const g = ctx.createLinearGradient(0, 2300, 0, 3700);
    g.addColorStop(0, 'rgba(40,70,30,0)'); g.addColorStop(0.5, 'rgba(40,70,30,0.18)'); g.addColorStop(1, 'rgba(40,70,30,0)');
    ctx.fillStyle = g; ctx.fillRect(x, Math.max(y, 2300), w, Math.min(h, 1400));
  }
  for (const a of W.areas) {
    if (!areaVisible(a, view)) continue;
    drawArea(ctx, a, t);
  }
  // sea
  if (y + h > W.seaY - 20) {
    ctx.fillStyle = '#2b7bb0';
    ctx.fillRect(x, W.seaY, w, y + h - W.seaY + 10);
    const g = ctx.createLinearGradient(0, W.seaY, 0, W.seaY + 300);
    g.addColorStop(0, '#5fb3d6'); g.addColorStop(1, 'rgba(43,123,176,0)');
    ctx.fillStyle = g; ctx.fillRect(x, W.seaY, w, 300);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const off = ((t * 18 + k * 33) % 100);
      ctx.beginPath();
      for (let sx = Math.floor(x / 20) * 20; sx < x + w + 20; sx += 20) {
        const sy = W.seaY + 4 + off * 0.6 + Math.sin(sx * 0.02 + t + k) * 4;
        if (sx === Math.floor(x / 20) * 20) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.globalAlpha = 1 - off / 100; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
};
function areaVisible(a, v) {
  let r;
  if (a.poly) {
    if (!a._bb) { const xs = a.poly.map((p) => p[0]), ys = a.poly.map((p) => p[1]); a._bb = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; }
    r = a._bb;
  } else if (a.kind === 'track') r = { x: a.cx - a.rx - 20, y: a.cy - a.ry - 20, w: a.rx * 2 + 40, h: a.ry * 2 + 40 };
  else r = a;
  return U.rectHit(r, v);
}
function polyPath(ctx, poly) { ctx.beginPath(); poly.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawArea(ctx, a, t) {
  switch (a.kind) {
    case 'campusLawn': polyPath(ctx, a.poly); ctx.fillStyle = ART.pat.lawn; ctx.fill(); break;
    case 'berekuso': polyPath(ctx, a.poly); ctx.fillStyle = ART.pat.laterite; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; break;
    case 'urban': polyPath(ctx, a.poly); ctx.fillStyle = ART.pat.urban; ctx.fill(); break;
    case 'beach': polyPath(ctx, a.poly); ctx.fillStyle = ART.pat.sand; ctx.fill(); break;
    case 'farm': {
      ctx.fillStyle = '#9a7246'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.fillStyle = a.crop === 'maize' ? '#6fa83a' : '#4f8a3a';
      for (let yy = a.y + 6; yy < a.y + a.h - 4; yy += 12) for (let xx = a.x + 6; xx < a.x + a.w - 4; xx += 10) { ctx.beginPath(); ctx.arc(xx + ((yy / 12) % 2) * 4, yy, a.crop === 'maize' ? 4 : 5, 0, 7); ctx.fill(); }
      break;
    }
    case 'arboretum': polyPath(ctx, a.poly); ctx.fillStyle = '#12a39a'; ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#6f9a4c'; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1; break;
    case 'courtyard': case 'plaza':
      ctx.fillStyle = ART.pat.paving; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.strokeStyle = '#b06a44'; ctx.lineWidth = 3; ctx.strokeRect(a.x + 3, a.y + 3, a.w - 6, a.h - 6);
      if (a.kind === 'courtyard' && a.w > 120) {
        ctx.fillStyle = '#8fbf5f'; rr(ctx, a.x + a.w * 0.25, a.y + a.h * 0.3, a.w * 0.5, a.h * 0.4, 12); ctx.fill();
      }
      break;
    case 'parking':
      ctx.fillStyle = '#8b8c8f'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 2;
      for (let xx = a.x + 10; xx < a.x + a.w; xx += 34) { ctx.beginPath(); ctx.moveTo(xx, a.y + 4); ctx.lineTo(xx, a.y + 30); ctx.stroke(); }
      break;
    case 'hostelLawn': ctx.fillStyle = '#93c46a'; ctx.fillRect(a.x, a.y, a.w, a.h); break;
    case 'terrace': {
      if (!a._c) { // cache: tiers of dry-stone wall with grass between, stepping down the hill
        const c = document.createElement('canvas'); c.width = a.w; c.height = a.h; const g = c.getContext('2d');
        const tier = a.h / a.tiers;
        for (let i = 0; i < a.tiers; i++) {
          g.fillStyle = '#86b85a'; g.fillRect(0, i * tier, a.w, tier * 0.45);
          g.fillStyle = '#9ccc6c'; g.fillRect(0, i * tier, a.w, 3);
          stoneWall(g, 0, i * tier + tier * 0.45, a.w, tier * 0.55, a.x + i * 31);
          g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, (i + 1) * tier - 2, a.w, 2);
        }
        a._c = c;
      }
      ctx.drawImage(a._c, a.x, a.y);
      break;
    }
    case 'hostelYard': break;
    case 'hostelCourt': ctx.fillStyle = '#d9cfb0'; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.fillStyle = ART.pat.paving; ctx.fillRect(a.x + 60, a.y + 70, a.w - 120, 60); break;
    case 'garden': ctx.fillStyle = '#86b85a'; rr(ctx, a.x, a.y, a.w, a.h, 20); ctx.fill(); break;
    case 'track': {
      ctx.fillStyle = '#c9a77a'; ctx.beginPath(); ctx.ellipse(a.cx, a.cy, a.rx, a.ry, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#f4ead6'; ctx.lineWidth = 2;
      for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.ellipse(a.cx, a.cy, a.rx - k * 9, a.ry - k * 9, 0, 0, 7); ctx.stroke(); }
      const fw = a.rx * 1.25, fh = a.ry * 1.1;
      ctx.fillStyle = '#2f8f3f'; ctx.fillRect(a.cx - fw / 2, a.cy - fh / 2, fw, fh);
      ctx.fillStyle = '#37a047'; for (let k = 0; k < 8; k += 2) ctx.fillRect(a.cx - fw / 2 + (k * fw) / 8, a.cy - fh / 2, fw / 8, fh);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(a.cx - fw / 2 + 6, a.cy - fh / 2 + 6, fw - 12, fh - 12);
      ctx.beginPath(); ctx.moveTo(a.cx, a.cy - fh / 2 + 6); ctx.lineTo(a.cx, a.cy + fh / 2 - 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(a.cx, a.cy, 30, 0, 7); ctx.stroke();
      ctx.strokeRect(a.cx - fw / 2 + 6, a.cy - 40, 50, 80); ctx.strokeRect(a.cx + fw / 2 - 56, a.cy - 40, 50, 80);
      ctx.fillStyle = '#fff'; ctx.fillRect(a.cx - fw / 2 + 2, a.cy - 18, 5, 36); ctx.fillRect(a.cx + fw / 2 - 7, a.cy - 18, 5, 36);
      break;
    }
    case 'court':
      ctx.fillStyle = '#1f6fb5'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.fillStyle = '#2c86d1'; ctx.fillRect(a.x + 8, a.y + 8, a.w - 16, a.h - 16);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(a.x + 8, a.y + 8, a.w - 16, a.h - 16);
      ctx.beginPath(); ctx.moveTo(a.x + a.w / 2, a.y + 8); ctx.lineTo(a.x + a.w / 2, a.y + a.h - 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(a.x + a.w / 2, a.y + a.h / 2, 12, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(a.x + 8, a.y + a.h / 2, 22, -1.5, 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(a.x + a.w - 8, a.y + a.h / 2, 22, 1.64, 4.7); ctx.stroke();
      break;
    case 'market': {
      ctx.fillStyle = '#b89470'; ctx.fillRect(a.x, a.y, a.w, a.h);
      const r = U.rng(Math.floor(a.x + a.y));
      const cols = ['#e74c3c', '#f1c40f', '#27ae60', '#2980b9', '#e67e22', '#8e44ad', '#ecf0f1'];
      for (let yy = a.y + 20; yy < a.y + a.h - 10; yy += 42) for (let xx = a.x + 20; xx < a.x + a.w - 10; xx += 44) {
        ctx.fillStyle = '#7a5a3a'; ctx.fillRect(xx - 14, yy - 2, 28, 14);
        ctx.fillStyle = ['#e67e22', '#c0392b', '#27ae60', '#f1c40f'][Math.floor(r() * 4)];
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(xx - 9 + k * 6, yy + 3, 2.5, 0, 7); ctx.fill(); }
        if (r() < 0.6) { // umbrella
          const c = cols[Math.floor(r() * cols.length)];
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(xx + 6, yy - 6, 16, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(xx + 6, yy - 6); ctx.arc(xx + 6, yy - 6, 16, 0, 0.8); ctx.fill(); ctx.beginPath(); ctx.moveTo(xx + 6, yy - 6); ctx.arc(xx + 6, yy - 6, 16, 3.14, 3.94); ctx.fill();
        }
      }
      break;
    }
    case 'lorry': {
      ctx.fillStyle = '#9c8b77'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.fillStyle = '#d8c6a0'; ctx.fillRect(a.x + 4, a.y + 4, a.w - 8, 18);
      ctx.fillStyle = '#7a1f2b'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(a.name.toUpperCase(), a.x + a.w / 2, a.y + 17);
      // shelter
      ctx.fillStyle = '#7d8a96'; ctx.fillRect(a.x + 10, a.y + 28, a.w - 20, 20);
      ctx.fillStyle = '#5f6b75'; ctx.fillRect(a.x + 10, a.y + 46, a.w - 20, 4);
      break;
    }
    case 'yard': ctx.fillStyle = ART.pat.laterite; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.strokeStyle = 'rgba(120,80,40,0.4)'; ctx.strokeRect(a.x, a.y, a.w, a.h); break;
    case 'uni':
      ctx.fillStyle = '#8fbf5f'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 6; ctx.strokeRect(a.x, a.y, a.w, a.h);
      ctx.fillStyle = ART.pat.paving; ctx.fillRect(a.x + a.w / 2 - 30, a.y + 300, 60, a.h - 300);
      break;
    case 'square': {
      ctx.fillStyle = '#e4dccb'; ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.strokeStyle = '#cfc5ae'; ctx.lineWidth = 2;
      for (let xx = a.x; xx < a.x + a.w; xx += 40) { ctx.beginPath(); ctx.moveTo(xx, a.y); ctx.lineTo(xx, a.y + a.h); ctx.stroke(); }
      // the star on the parade ground
      star(ctx, a.x + a.w / 2, a.y + a.h * 0.62, 70, 28, '#111');
      // red-gold-green stripes
      ['#ce1126', '#fcd116', '#006b3f'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(a.x, a.y + a.h - 30 + i * 10, a.w, 10); });
      break;
    }
    case 'park': ctx.fillStyle = '#86b85a'; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.fillStyle = '#5fb3d6'; ctx.fillRect(a.x + 20, a.y + 220, a.w - 40, 30); break;
    case 'oxford': ctx.fillStyle = '#cfc6b4'; ctx.fillRect(a.x, a.y, a.w, a.h); break;
    case 'beachclub': {
      const r = U.rng(42);
      for (let xx = a.x + 30; xx < a.x + a.w; xx += 70) {
        const c = ['#e74c3c', '#f1c40f', '#2980b9', '#27ae60', '#ffffff'][Math.floor(r() * 5)];
        ctx.fillStyle = '#7a5a3a'; ctx.fillRect(xx - 12, a.y + 60, 10, 22); ctx.fillRect(xx + 4, a.y + 60, 10, 22);
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(xx, a.y + 50, 22, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(xx, a.y + 50); ctx.arc(xx, a.y + 50, 22, 0, 1); ctx.fill();
      }
      break;
    }
  }
}
function star(ctx, x, y, R, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}
ART.star = star;

// ---------- roads
ART.drawRoads = function (ctx, view) {
  const order = ['dirt', 'path', 'street', 'campus', 'asphalt'];
  for (const type of order) {
    for (const r of W.roads) {
      if (r.type !== type) continue;
      if (!r._bb) { const xs = r.pts.map((p) => p[0]), ys = r.pts.map((p) => p[1]); r._bb = { x: Math.min(...xs) - r.w, y: Math.min(...ys) - r.w, w: Math.max(...xs) - Math.min(...xs) + 2 * r.w, h: Math.max(...ys) - Math.min(...ys) + 2 * r.w }; }
      if (!U.rectHit(r._bb, view)) continue;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = () => { ctx.beginPath(); r.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
      if (type === 'asphalt' || type === 'street') {
        path(); ctx.strokeStyle = type === 'street' ? '#a59a88' : '#bdb3a0'; ctx.lineWidth = r.w + 14; ctx.stroke(); // sidewalk / shoulder
        path(); ctx.strokeStyle = ART.pat.asphalt; ctx.lineWidth = r.w; ctx.stroke();
        if (type === 'asphalt') {
          path(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([22, 18]); ctx.stroke(); ctx.setLineDash([]);
        }
      } else if (type === 'campus') {
        path(); ctx.strokeStyle = '#c9c2b2'; ctx.lineWidth = r.w + 8; ctx.stroke();
        path(); ctx.strokeStyle = ART.pat.campusRoad; ctx.lineWidth = r.w; ctx.stroke();
        path(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([14, 14]); ctx.stroke(); ctx.setLineDash([]);
      } else if (type === 'dirt') {
        path(); ctx.strokeStyle = ART.pat.dirt; ctx.lineWidth = r.w; ctx.stroke();
      } else if (type === 'path') {
        path(); ctx.strokeStyle = '#bfae8c'; ctx.lineWidth = r.w + 4; ctx.stroke();
        path(); ctx.strokeStyle = ART.pat.path; ctx.lineWidth = r.w; ctx.stroke();
      }
    }
  }
};

// ---------- buildings
const STONE = ['#b9a586', '#cbb999', '#a8916f', '#d6c6a6', '#9f8a6c', '#c2ae8c'];
function stoneWall(g, x, y, w, h, seed) {
  g.fillStyle = '#8f7d63'; g.fillRect(x, y, w, h);
  const r = U.rng(seed);
  for (let yy = y; yy < y + h; yy += 7) {
    let xx = x - r() * 8;
    while (xx < x + w) {
      const sw = 7 + r() * 9;
      g.fillStyle = STONE[Math.floor(r() * STONE.length)];
      g.fillRect(Math.max(x, xx + 1), yy + 1, Math.min(sw - 1.5, x + w - xx - 1), 5.5);
      xx += sw;
    }
  }
}
function renderAshesiBuilding(b) {
  const pad = 10;
  const c = document.createElement('canvas');
  c.width = Math.ceil(b.w + pad * 2); c.height = Math.ceil(b.h + pad * 2);
  const g = c.getContext('2d');
  const x = pad, y = pad, w = b.w, h = b.h, wh = b.wallH;
  const hostel = b.style === 'hostel';
  // shadow
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 6, y + 8, w, h);
  // front wall
  const wy = y + h - wh;
  stoneWall(g, x, wy, w, wh, Math.floor(b.x * 7 + b.y));
  // cream plaster upper storey over the stone base (as seen on campus)
  const plasterH = Math.round(wh * 0.5);
  g.fillStyle = '#eadfc8'; g.fillRect(x, wy, w, plasterH);
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, wy + plasterH - 2, w, 2);
  // accent band (hostels' highlight colour, academic plaster band)
  g.fillStyle = b.accent || '#7a1f2b';
  g.fillRect(x, wy, w, 4);
  if (hostel) g.fillRect(x, wy + wh * 0.45, w, 3);
  // windows
  const ww = hostel ? 12 : 14, gap = hostel ? 22 : 24;
  const rows = wh > 38 ? 2 : 1;
  for (let rw = 0; rw < rows; rw++) {
    const wy2 = wy + 8 + rw * (wh / rows);
    for (let wx = x + 10; wx < x + w - 18; wx += gap) {
      g.fillStyle = '#4a3a2e'; g.fillRect(wx - 1, wy2 - 1, ww + 2, (wh / rows) - 12 + 2);
      g.fillStyle = hostel ? '#5b4a3a' : '#4f8580'; g.fillRect(wx, wy2, ww, (wh / rows) - 12);
      if (hostel) { g.fillStyle = '#7d6a55'; for (let l = wy2 + 2; l < wy2 + (wh / rows) - 13; l += 3) g.fillRect(wx, l, ww, 1); }
      else { g.fillStyle = 'rgba(160,200,230,0.35)'; g.fillRect(wx + 1, wy2 + 1, 4, (wh / rows) - 14); }
    }
  }
  // door
  const dx = x + w / 2 - 9;
  g.fillStyle = '#e9dcc2'; g.fillRect(dx - 3, y + h - 22, 24, 22);
  g.fillStyle = '#5a3a22'; g.fillRect(dx, y + h - 19, 18, 19);
  g.fillStyle = '#7a5232'; g.fillRect(dx + 1, y + h - 18, 7, 17); g.fillRect(dx + 10, y + h - 18, 7, 17);
  // roof (deep overhangs, terracotta / brown)
  const roofC = hostel ? '#5c3a2b' : b.code === 'A7' || b.code === 'A10' || b.code === 'A11' ? '#4f4540' : '#61392b';
  const ry = y - 4, rh = h - wh + 8, rx = x - 5, rw2 = w + 10;
  g.fillStyle = U.shade(roofC, -0.35); g.fillRect(rx, ry + rh - 4, rw2, 6);
  const horiz = rw2 >= rh;
  const gr = horiz ? g.createLinearGradient(0, ry, 0, ry + rh) : g.createLinearGradient(rx, 0, rx + rw2, 0);
  gr.addColorStop(0, U.shade(roofC, 0.12)); gr.addColorStop(0.5, U.shade(roofC, 0.02)); gr.addColorStop(0.5, U.shade(roofC, -0.12)); gr.addColorStop(1, U.shade(roofC, -0.22));
  g.fillStyle = gr; g.fillRect(rx, ry, rw2, rh - 2);
  // tile lines
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
  if (horiz) for (let k = rx + 6; k < rx + rw2; k += 6) { g.beginPath(); g.moveTo(k, ry); g.lineTo(k, ry + rh - 2); g.stroke(); }
  else for (let k = ry + 6; k < ry + rh; k += 6) { g.beginPath(); g.moveTo(rx, k); g.lineTo(rx + rw2, k); g.stroke(); }
  // hipped roof: ridge plus hip lines to each corner
  g.strokeStyle = U.shade(roofC, 0.3); g.lineWidth = 2;
  const inset = Math.min(rw2, rh) / 2;
  g.beginPath();
  if (horiz) {
    const r1x = rx + inset, r2x = rx + rw2 - inset, ryM = ry + rh / 2;
    g.moveTo(r1x, ryM); g.lineTo(r2x, ryM);
    g.moveTo(rx, ry); g.lineTo(r1x, ryM); g.lineTo(rx, ry + rh - 2);
    g.moveTo(rx + rw2, ry); g.lineTo(r2x, ryM); g.lineTo(rx + rw2, ry + rh - 2);
  } else {
    const r1y = ry + inset, r2y = ry + rh - inset, rxM = rx + rw2 / 2;
    g.moveTo(rxM, r1y); g.lineTo(rxM, r2y);
    g.moveTo(rx, ry); g.lineTo(rxM, r1y); g.lineTo(rx + rw2, ry);
    g.moveTo(rx, ry + rh - 2); g.lineTo(rxM, r2y); g.lineTo(rx + rw2, ry + rh - 2);
  }
  g.stroke();
  // solar heaters on hostels
  if (hostel) { g.fillStyle = '#26364a'; g.fillRect(rx + 10, ry + 6, 18, 10); g.fillStyle = '#9ab'; g.fillRect(rx + 10, ry + 4, 18, 2); }
  return c;
}
function drawVillage(ctx, b) {
  const { x, y, w, h } = b, wh = b.wallH;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + 5, y + 6, w, h);
  const wall = b.wall || '#e8dcc0';
  ctx.fillStyle = wall; ctx.fillRect(x, y + h - wh, w, wh);
  ctx.fillStyle = 'rgba(140,90,50,0.45)'; ctx.fillRect(x, y + h - 6, w, 6); // red-dirt splash
  ctx.fillStyle = '#4a7a8c';
  for (let wx = x + 8; wx < x + w - 14; wx += 26) ctx.fillRect(wx, y + h - wh + 6, 10, 9);
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + w / 2 - 6, y + h - 16, 12, 16);
  // corrugated zinc roof
  const ry = y - 3, rh = h - wh + 5;
  ctx.fillStyle = '#9aa0a6'; ctx.fillRect(x - 4, ry, w + 8, rh);
  ctx.fillStyle = '#b4b9be';
  for (let k = x - 4; k < x + w + 4; k += 5) ctx.fillRect(k, ry, 2, rh);
  if (b.rust > 0.3) { ctx.fillStyle = 'rgba(139,90,60,0.5)'; ctx.fillRect(x + w * 0.2, ry + 2, w * 0.3 * b.rust, rh * 0.6); ctx.fillRect(x + w * 0.65, ry + rh * 0.4, w * 0.2, rh * 0.5); }
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x - 4, ry + rh - 3, w + 8, 3);
  if (b.sign) signBoard(ctx, x + w / 2, y + h - wh - 2, b.sign, b.signColor || '#7a1f2b', Math.min(w, 140));
}
function signBoard(ctx, cx, y, text, color, maxW) {
  ctx.font = 'bold 10px sans-serif';
  const tw = Math.min(maxW, ctx.measureText(text).width + 10);
  ctx.fillStyle = color; ctx.fillRect(cx - tw / 2, y - 6, tw, 14);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 1, tw - 6);
  ctx.textBaseline = 'alphabetic';
}
function drawCity(ctx, b, night) {
  const { x, y, w, h } = b, wh = b.wallH;
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x + 6, y + 8, w + wh * 0.15, h);
  const wall = b.wall || '#d8d2c4';
  ctx.fillStyle = U.shade(wall, -0.08); ctx.fillRect(x, y + h - wh, w, wh);
  // windows grid
  const floors = Math.max(1, Math.floor(wh / 22));
  for (let f = 0; f < floors; f++) {
    const fy = y + h - wh + 6 + f * 22;
    if (b.shop && f === floors - 1) continue;
    for (let wx = x + 6; wx < x + w - 10; wx += 16) {
      ctx.fillStyle = night && ((wx * 7 + fy * 3) % 5 < 2) ? '#ffd877' : '#4d5d68';
      ctx.fillRect(wx, fy, 9, 11);
    }
  }
  if (b.shop) {
    ctx.fillStyle = '#7a7a7a'; ctx.fillRect(x + 4, y + h - 16, w - 8, 16);
    ctx.fillStyle = '#9a9a9a'; for (let k = y + h - 15; k < y + h; k += 3) ctx.fillRect(x + 4, k, w - 8, 1);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + w / 2 - 8, y + h - 16, 16, 16);
  }
  // flat roof with parapet
  const ry = y, rh = h - wh;
  ctx.fillStyle = U.shade(wall, 0.15); ctx.fillRect(x, ry, w, rh);
  ctx.fillStyle = U.shade(wall, -0.05); ctx.fillRect(x + 4, ry + 4, w - 8, rh - 8);
  if (b.tank) { ctx.fillStyle = b.tankColor || '#1b1b1b'; ctx.beginPath(); ctx.arc(x + w - 16, ry + 14, 9, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x + w - 18, ry + 12, 3, 0, 7); ctx.fill(); }
  if (b.sign) signBoard(ctx, x + w / 2, y + h - wh + (b.shop && floors > 1 ? (floors - 1) * 22 - 2 : -2), b.sign, signColorFor(b.sign), w - 4);
}
function signColorFor(s) { const cs = ['#c0392b', '#1f5f8b', '#27ae60', '#8e44ad', '#d35400', '#2c3e50', '#b7950b']; let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return cs[h % cs.length]; }
function renderSpecial(b) {
  const pad = 14;
  const c = document.createElement('canvas');
  c.width = Math.ceil(b.w + pad * 2 + 20); c.height = Math.ceil(b.h + pad * 2);
  const g = c.getContext('2d');
  const x = pad, y = pad, w = b.w, h = b.h, wh = b.wallH;
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 8, y + 10, w, h);
  const front = (col) => { g.fillStyle = col; g.fillRect(x, y + h - wh, w, wh); };
  const roof = (col, hip) => { g.fillStyle = col; g.fillRect(x - 5, y - 3, w + 10, h - wh + 5); if (hip) { g.strokeStyle = U.shade(col, 0.25); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 5, y - 3); g.lineTo(x + w / 2, y + (h - wh) / 2); g.lineTo(x + w + 5, y - 3); g.moveTo(x - 5, y + h - wh + 2); g.lineTo(x + w / 2, y + (h - wh) / 2); g.lineTo(x + w + 5, y + h - wh + 2); g.stroke(); } };
  const windows = (col, step = 22, hh = 14) => { g.fillStyle = col; for (let wx = x + 10; wx < x + w - 14; wx += step) for (let wy = y + h - wh + 8; wy < y + h - 20; wy += hh + 8) g.fillRect(wx, wy, 12, hh); };
  const door = (col) => { g.fillStyle = col; g.fillRect(x + w / 2 - 10, y + h - 20, 20, 20); };
  switch (b.style) {
    case 'staff': front('#f1ebe0'); windows('#4d5d68'); door('#6b4a2a'); roof('#b4553a', true); break;
    case 'utility': front('#b9b4bf'); g.fillStyle = '#6b2d8f'; g.fillRect(x, y + h - wh, w, 4); door('#555'); roof('#7a7480'); g.fillStyle = '#5a6a7a'; g.beginPath(); g.arc(x + w * 0.3, y + 16, 10, 0, 7); g.fill(); break;
    case 'lodge': {
      stoneWall(g, x, y + h - wh, w, wh, 99); door('#5a3a22');
      g.fillStyle = '#12a39a'; g.beginPath(); g.ellipse(x + w / 2, y + (h - wh) / 2 + 2, w / 2 + 6, (h - wh) / 2 + 6, 0, 0, 7); g.fill();
      g.fillStyle = '#0e8a83'; g.beginPath(); g.ellipse(x + w / 2, y + (h - wh) / 2 + 2, w / 4, (h - wh) / 4, 0, 0, 7); g.fill();
      break;
    }
    case 'booth': front('#e9e4d8'); g.fillStyle = '#4d5d68'; g.fillRect(x + 4, y + h - wh + 4, w - 8, 8); roof('#7a1f2b'); break;
    case 'palace': {
      front('#c98a52'); g.fillStyle = '#8b4a1f'; for (let k = x; k < x + w; k += 18) { g.beginPath(); g.moveTo(k, y + h - wh + 6); g.lineTo(k + 9, y + h - wh + 14); g.lineTo(k + 18, y + h - wh + 6); g.stroke(); }
      g.fillStyle = '#5a3a22'; g.fillRect(x + w / 2 - 16, y + h - 26, 32, 26);
      g.fillStyle = '#c98a52'; g.fillRect(x - 3, y - 3, w + 6, h - wh + 5);
      g.fillStyle = '#d9b07a'; g.fillRect(x + 20, y + 16, w - 40, h - wh - 30);
      g.fillStyle = '#9aa0a6'; g.fillRect(x - 3, y - 3, w + 6, 16); g.fillRect(x - 3, y + h - wh - 12, w + 6, 14); g.fillRect(x - 3, y - 3, 18, h - wh + 5); g.fillRect(x + w - 15, y - 3, 18, h - wh + 5);
      // umbrella (chief's state umbrella) in courtyard
      g.fillStyle = '#d4a017'; g.beginPath(); g.arc(x + w / 2, y + (h - wh) / 2 + 4, 16, 0, 7); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x + w / 2, y + (h - wh) / 2 + 4, 8, 0, 7); g.fill();
      break;
    }
    case 'church': front('#f4f1ea'); g.fillStyle = '#5a7fa8'; for (let wx = x + 12; wx < x + w - 12; wx += 24) { g.beginPath(); g.moveTo(wx, y + h - 12); g.lineTo(wx, y + h - wh + 16); g.arc(wx + 6, y + h - wh + 16, 6, Math.PI, 0); g.lineTo(wx + 12, y + h - 12); g.fill(); } door('#7a4a2a'); roof('#a83c2c', false); g.fillStyle = '#f4f1ea'; g.fillRect(x + w / 2 - 12, y - 3, 24, h - wh); g.fillStyle = '#d4a017'; g.fillRect(x + w / 2 - 2, y + 4, 4, 22); g.fillRect(x + w / 2 - 8, y + 10, 16, 4); break;
    case 'school': front('#e8cf8a'); g.fillStyle = '#7a4a2a'; g.fillRect(x, y + h - 12, w, 12); windows('#5a4a3a', 26, 12); door('#5a3a22'); roof('#9aa0a6'); g.fillStyle = '#b4b9be'; for (let k = x - 5; k < x + w + 5; k += 5) g.fillRect(k, y - 3, 2, h - wh + 5); break;
    case 'legon': front('#efe8d6'); windows('#5a4a3a', 20, 16); door('#5a3a22'); roof('#b4553a', true); g.fillStyle = '#efe8d6'; g.fillRect(x + w / 2 - 20, y - 20, 40, 30); g.fillStyle = '#b4553a'; g.beginPath(); g.moveTo(x + w / 2 - 24, y - 18); g.lineTo(x + w / 2, y - 34); g.lineTo(x + w / 2 + 24, y - 18); g.fill(); break;
    case 'mall': front('#e9e9e9'); g.fillStyle = '#5b8fb0'; g.fillRect(x + 20, y + h - wh + 8, w - 40, wh - 14); g.fillStyle = '#e9e9e9'; for (let k = x + 20; k < x + w - 20; k += 40) g.fillRect(k, y + h - wh + 8, 3, wh - 14); roof('#bfc4c8'); g.fillStyle = '#d0d4d8'; for (let k = 0; k < 6; k++) g.fillRect(x + 20 + k * 65, y + 20, 40, 30); break;
    case 'glass': { front('#4f7fa8'); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let wy = y + h - wh + 4; wy < y + h - 4; wy += 10) g.fillRect(x, wy, w, 2); for (let wx = x; wx < x + w; wx += 18) g.fillRect(wx, y + h - wh, 2, wh); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(x, y + h - wh); g.lineTo(x + w * 0.4, y + h - wh); g.lineTo(x, y + h); g.fill(); roof('#9aa4ad'); g.fillStyle = '#7a848d'; g.fillRect(x + 20, y + 15, 40, 30); break; }
    case 'theatre': { front('#f2f0ea'); door('#5a3a22'); g.fillStyle = '#f2f0ea'; g.beginPath(); g.moveTo(x, y + h - wh); g.quadraticCurveTo(x + w * 0.25, y - 20, x + w * 0.5, y + 10); g.quadraticCurveTo(x + w * 0.75, y - 20, x + w, y + h - wh); g.closePath(); g.fill(); g.strokeStyle = '#c8c4b8'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#5b7f99'; g.fillRect(x + 30, y + h - wh + 8, w - 60, 14); break; }
    case 'pillar': { front('#efe8d6'); g.fillStyle = '#efe8d6'; g.fillRect(x - 2, y - 2, w + 4, h - wh + 4); break; }
    case 'memorial': { front('#e7e3da'); g.fillStyle = '#c9c3b5'; for (let k = x + 10; k < x + w - 6; k += 16) g.fillRect(k, y + h - wh + 4, 5, wh - 8); g.fillStyle = '#e7e3da'; g.beginPath(); g.moveTo(x - 6, y + h - wh); g.lineTo(x + w / 2, y - 24); g.lineTo(x + w + 6, y + h - wh); g.fill(); g.fillStyle = '#d4a017'; star(g, x + w / 2, y + 10, 10, 4, '#d4a017'); break; }
    case 'lighthouse': {
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(x + w / 2 + 30, y + h, 40, 10, 0, 0, 7); g.fill();
      g.fillStyle = '#e9e4d8'; g.fillRect(x, y + h - 20, w, 20);
      for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ffffff' : '#c0392b'; g.fillRect(x + 8 + k * 0.6, y + h - 20 - (k + 1) * 14, w - 16 - k * 1.2, 14); }
      break;
    }
    default: front('#ccc'); roof('#888');
  }
  if (b.sign && b.style !== 'lighthouse') { g.save(); signBoard(g, x + w / 2, y + h - wh - 2, b.sign, b.style === 'mall' ? '#7a1f2b' : '#1f5f8b', w); g.restore(); }
  c._pad = pad;
  return c;
}
ART.drawBuilding = function (ctx, b, night) {
  if (b.style === 'village') return drawVillage(ctx, b);
  if (b.style === 'city') return drawCity(ctx, b, night);
  if (!b._cache) b._cache = (b.style === 'ashesi' || b.style === 'hostel') ? renderAshesiBuilding(b) : renderSpecial(b);
  const pad = b._cache._pad || 10;
  ctx.drawImage(b._cache, b.x - pad, b.y - pad);
  if (b.style === 'lighthouse') {
    // tower drawn tall
    const x = b.x, y = b.y, w = b.w;
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#c0392b'; ctx.fillRect(x + 10 + k, y + b.h - 22 - (k + 1) * 14, w - 20 - k * 2, 14); }
    ctx.fillStyle = '#333'; ctx.fillRect(x + 14, y + b.h - 22 - 9 * 14 - 8, w - 28, 16);
    ctx.fillStyle = night ? '#fff6a0' : '#bfe3f0'; ctx.fillRect(x + 17, y + b.h - 22 - 9 * 14 - 5, w - 34, 10);
  }
  if (night && (b.style === 'ashesi' || b.style === 'hostel')) {
    ctx.fillStyle = 'rgba(255,214,120,0.55)';
    const wy = b.y + b.h - b.wallH + 8;
    for (let wx = b.x + 10; wx < b.x + b.w - 18; wx += b.style === 'hostel' ? 22 : 24) if ((wx * 13 + b.y) % 3 < 2) ctx.fillRect(wx, wy, b.style === 'hostel' ? 12 : 14, b.wallH > 38 ? b.wallH / 2 - 12 : b.wallH - 12);
  }
};

// ---------- trees
ART.drawTree = function (ctx, t, time) {
  const s = t.s, x = t.x, y = t.y;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 2, 16 * s, 6 * s, 0, 0, 7); ctx.fill();
  const sway = Math.sin(time * 1.3 + x * 0.01) * 1.2;
  if (t.type === 'palm') {
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 2 * s + sway, y - 38 * s); ctx.stroke();
    const tx = x + 2 * s + sway, ty = y - 38 * s;
    ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + 0.3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * 12 * s, ty + Math.sin(a) * 8 * s - 6 * s, tx + Math.cos(a) * 22 * s, ty + Math.sin(a) * 12 * s + 4 * s); ctx.stroke(); }
    ctx.fillStyle = '#6b4a2a'; ctx.beginPath(); ctx.arc(tx, ty + 2, 3 * s, 0, 7); ctx.fill();
    return;
  }
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 2.5 * s, y - 14 * s, 5 * s, 14 * s);
  const col = { mango: ['#2f6b2f', '#3f8a3a'], neem: ['#4a8a3a', '#5ea24a'], acacia: ['#6f9a3a', '#88b04a'], baobab: ['#5a7a3a', '#6f8f4a'] }[t.type] || ['#3f7a3a', '#4f9a4a'];
  const R = (t.type === 'baobab' ? 22 : t.type === 'acacia' ? 20 : 17) * s;
  const cy = y - 22 * s;
  if (t.type === 'acacia') { ctx.fillStyle = col[0]; ctx.beginPath(); ctx.ellipse(x + sway, cy, R * 1.3, R * 0.55, 0, 0, 7); ctx.fill(); ctx.fillStyle = col[1]; ctx.beginPath(); ctx.ellipse(x - 4 + sway, cy - 3, R, R * 0.4, 0, 0, 7); ctx.fill(); return; }
  ctx.fillStyle = col[0];
  ctx.beginPath(); ctx.arc(x - R * 0.45 + sway, cy + 3, R * 0.7, 0, 7); ctx.arc(x + R * 0.45 + sway, cy + 3, R * 0.7, 0, 7); ctx.arc(x + sway, cy - R * 0.35, R * 0.75, 0, 7); ctx.fill();
  ctx.fillStyle = col[1]; ctx.beginPath(); ctx.arc(x - R * 0.2 + sway, cy - R * 0.4, R * 0.45, 0, 7); ctx.fill();
  if (t.type === 'mango' && (Math.floor(x) % 3 === 0)) { ctx.fillStyle = '#f0a020'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x - 8 * s + k * 5 * s + sway, cy + 4 * s - (k % 2) * 6 * s, 2 * s, 0, 7); ctx.fill(); } }
};

// ---------- people
ART.drawPerson = function (ctx, x, y, L, dir, walk, opts = {}) {
  const sc = opts.scale || 1;
  ctx.save();
  ctx.translate(x, y); ctx.scale(sc, sc);
  const sw = Math.sin(walk) * 3;
  const moving = Math.abs(sw) > 0.01 && opts.moving !== false;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.5, 0, 0, 7); ctx.fill();
  const side = dir === 1 || dir === 2;
  const flip = dir === 1 ? -1 : 1;
  // legs
  const legC = L.bottomType === 'shorts' || L.bottomType === 'skirt' || L.bottomType === 'dress' ? L.skin : L.bottom;
  ctx.fillStyle = legC;
  if (side) { ctx.fillRect(-3 + sw * flip * 0.6, -10, 3, 10); ctx.fillRect(0 - sw * flip * 0.6, -10, 3, 10); }
  else { ctx.fillRect(-4, -10 + (moving ? sw * 0.4 : 0), 3, 10 - (moving ? sw * 0.4 : 0)); ctx.fillRect(1, -10 - (moving ? sw * 0.4 : 0), 3, 10 + (moving ? sw * 0.4 : 0)); }
  ctx.fillStyle = '#222'; // shoes
  if (side) { ctx.fillRect(-4 + sw * flip * 0.6, -2, 5, 2); ctx.fillRect(-1 - sw * flip * 0.6, -2, 5, 2); } else { ctx.fillRect(-5, -2, 4, 2); ctx.fillRect(1, -2, 4, 2); }
  if (L.bottomType === 'shorts') { ctx.fillStyle = L.bottom; ctx.fillRect(-5, -12, 10, 5); }
  // torso
  const topC = L.top;
  if (L.bottomType === 'dress' || L.bottomType === 'cloth') {
    ctx.fillStyle = L.bottom; ctx.beginPath(); ctx.moveTo(-5, -20); ctx.lineTo(5, -20); ctx.lineTo(7, -6); ctx.lineTo(-7, -6); ctx.closePath(); ctx.fill();
    if (L.kente) { ctx.fillStyle = '#1e7a3a'; ctx.fillRect(-6, -14, 12, 2); ctx.fillStyle = '#c0392b'; ctx.fillRect(-6, -10, 12, 2); }
  } else if (L.bottomType === 'skirt') {
    ctx.fillStyle = L.bottom; ctx.beginPath(); ctx.moveTo(-5, -13); ctx.lineTo(5, -13); ctx.lineTo(6, -6); ctx.lineTo(-6, -6); ctx.closePath(); ctx.fill();
  } else if (L.bottomType === 'pants') { ctx.fillStyle = L.bottom; ctx.fillRect(-5, -13, 10, 4); }
  if (L.kaftan) { ctx.fillStyle = topC; ctx.beginPath(); ctx.moveTo(-6, -21); ctx.lineTo(6, -21); ctx.lineTo(7.5, -5); ctx.lineTo(-7.5, -5); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-0.5, -19, 1, 12); }
  ctx.fillStyle = topC; rr(ctx, -5.5, -21, 11, 10, 3); ctx.fill();
  if (L.tee && dir !== 3) { ctx.fillStyle = L.teeText || '#7a1f2b'; ctx.fillRect(-4, -18, 8, 2.2); ctx.fillRect(-3, -15, 6, 1); }
  if (L.tee && dir === 3) { ctx.fillStyle = L.teeText || '#7a1f2b'; ctx.fillRect(-2.5, -19, 5, 1.6); }
  if (L.kente) { ctx.fillStyle = '#1e7a3a'; ctx.fillRect(-5, -19, 10, 2); ctx.fillStyle = '#c0392b'; ctx.fillRect(-5, -15, 10, 2); }
  if (L.tie && dir !== 3) { ctx.fillStyle = L.tie; ctx.fillRect(-1, -20, 2, 7); }
  if (L.lanyard && dir !== 3) { ctx.strokeStyle = '#7a1f2b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, -21); ctx.lineTo(0, -15); ctx.lineTo(3, -21); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-1.5, -15, 3, 3); }
  // backpack
  if (L.bag) { ctx.fillStyle = L.bagColor || '#2c3e50'; if (dir === 3) rr(ctx, -5, -20, 10, 9, 2), ctx.fill(); else if (side) { ctx.fillRect(-5 * flip - (flip > 0 ? 3 : 0), -20, 3, 8); } }
  // arms
  ctx.fillStyle = topC;
  if (side) { ctx.fillRect(-1.5 - sw * flip * 0.5, -20, 3, 8); ctx.fillStyle = L.skin; ctx.fillRect(-1.5 - sw * flip * 0.5, -13, 3, 2); }
  else { ctx.fillRect(-8, -20 - (moving ? sw * 0.3 : 0), 3, 7); ctx.fillRect(5, -20 + (moving ? sw * 0.3 : 0), 3, 7); ctx.fillStyle = L.skin; ctx.fillRect(-8, -13 - (moving ? sw * 0.3 : 0), 3, 2); ctx.fillRect(5, -13 + (moving ? sw * 0.3 : 0), 3, 2); }
  // neck + head
  ctx.fillStyle = L.skin; ctx.fillRect(-1.5, -23, 3, 3);
  ctx.beginPath(); ctx.arc(0, -27.5, 5.2, 0, 7); ctx.fill();
  // face
  if (dir !== 3) {
    ctx.fillStyle = '#111';
    if (side) ctx.fillRect(2 * flip - 0.5, -28.5, 1.4, 1.4);
    else { ctx.fillRect(-2.4, -28.5, 1.4, 1.4); ctx.fillRect(1.1, -28.5, 1.4, 1.4); }
    if (L.glasses) { ctx.strokeStyle = '#222'; ctx.lineWidth = 0.7; if (!side) { ctx.strokeRect(-3.4, -29.5, 3, 2.6); ctx.strokeRect(0.4, -29.5, 3, 2.6); } else ctx.strokeRect(1 * flip - 1, -29.5, 3, 2.6); }
  }
  // hair
  const hc = L.hairColor || '#111';
  ctx.fillStyle = hc;
  switch (L.hair) {
    case 'short': ctx.beginPath(); ctx.arc(0, -28.5, 5.4, Math.PI, 0); ctx.fill(); if (dir === 3) { ctx.beginPath(); ctx.arc(0, -27.5, 5.3, 0, 7); ctx.fill(); } break;
    case 'afro': ctx.beginPath(); ctx.arc(0, -30, 7, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); if (dir === 3) { ctx.beginPath(); ctx.arc(0, -28, 6.6, 0, 7); ctx.fill(); } break;
    case 'puff': ctx.beginPath(); ctx.arc(0, -29, 5.6, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -35, 4.5, 0, 7); ctx.fill(); if (dir === 3) { ctx.beginPath(); ctx.arc(0, -27.5, 5.4, 0, 7); ctx.fill(); } break;
    case 'bun': ctx.beginPath(); ctx.arc(0, -28.5, 5.5, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -34, 3, 0, 7); ctx.fill(); if (dir === 3) { ctx.beginPath(); ctx.arc(0, -27.5, 5.4, 0, 7); ctx.fill(); } break;
    case 'braids': ctx.beginPath(); ctx.arc(0, -28.5, 5.7, Math.PI, 0); ctx.fill();
      ctx.fillRect(-5.5, -28.5, 2, 10); ctx.fillRect(3.5, -28.5, 2, 10); if (dir === 3) { ctx.beginPath(); ctx.arc(0, -27.5, 5.6, 0, 7); ctx.fill(); ctx.fillRect(-4, -27, 8, 11); }
      ctx.fillStyle = L.beadColor || '#d4a017'; ctx.fillRect(-5.5, -19, 2, 1.5); ctx.fillRect(3.5, -19, 2, 1.5); break;
    case 'duku': ctx.fillStyle = L.hairColor; ctx.beginPath(); ctx.arc(0, -30, 6.2, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -34, 7, 3.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-6, -33, 12, 1.5); break;
    case 'cap': ctx.fillStyle = L.hairColor; ctx.beginPath(); ctx.arc(0, -29, 5.6, Math.PI, 0); ctx.fill(); if (dir === 0) ctx.fillRect(-5, -29.5, 10, 2.2); else if (side) ctx.fillRect(flip > 0 ? 2 : -8, -29.5, 6, 2); break;
    case 'bald': ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(-1.5, -30, 2, 0, 7); ctx.fill(); break;
    case 'hijab': {
      ctx.fillStyle = L.hairColor;
      ctx.beginPath(); ctx.arc(0, -28, 6.6, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6.6, -28); ctx.lineTo(-7.5, -20); ctx.lineTo(7.5, -20); ctx.lineTo(6.6, -28); ctx.closePath(); ctx.fill();
      if (dir === 3) { ctx.beginPath(); ctx.arc(0, -27.5, 6.4, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(side ? 1.5 * flip : 0, -27.3, side ? 3 : 3.8, 4.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; if (side) ctx.fillRect(2 * flip - 0.5, -28.5, 1.4, 1.4); else { ctx.fillRect(-2.4, -28.5, 1.4, 1.4); ctx.fillRect(1.1, -28.5, 1.4, 1.4); } }
      break;
    }
  }
  // headpan with goods
  if (L.headpan) {
    ctx.fillStyle = '#b9bcc0'; ctx.beginPath(); ctx.ellipse(0, -35, 10, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = L.goods || '#e67e22'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(-6 + k * 3, -36 - (k % 2) * 1.5, 2.2, 0, 7); ctx.fill(); }
  }
  ctx.restore();
};

// ---------- vehicles
ART.drawCar = function (ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y); ctx.rotate(c.a);
  const L = c.L, Wd = c.wid;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-L / 2 + 3, -Wd / 2 + 4, L, Wd);
  if (c.kind === 'okada') {
    ctx.fillStyle = '#222'; ctx.fillRect(-12, -2, 24, 4);
    ctx.fillStyle = c.color; ctx.fillRect(-6, -4, 12, 8);
    ART.drawPersonTop(ctx, -2, 0, c.riderColor || '#c0392b');
    ctx.restore(); return;
  }
  ctx.fillStyle = '#151515'; ctx.fillRect(-L / 2 + 6, -Wd / 2 - 2, 9, 3); ctx.fillRect(L / 2 - 15, -Wd / 2 - 2, 9, 3); ctx.fillRect(-L / 2 + 6, Wd / 2 - 1, 9, 3); ctx.fillRect(L / 2 - 15, Wd / 2 - 1, 9, 3);
  ctx.fillStyle = c.color; rr(ctx, -L / 2, -Wd / 2, L, Wd, 5); ctx.fill();
  if (c.roofBags) { ctx.fillStyle = '#333'; ctx.fillRect(-L / 2 + 13, -Wd / 2 + 2, L - 28, 1.5); ctx.fillRect(-L / 2 + 13, Wd / 2 - 3.5, L - 28, 1.5); }
  if (c.kind === 'taxi') { ctx.fillStyle = '#f2b51b'; ctx.fillRect(-L / 2, -Wd / 2, 9, Wd); ctx.fillRect(L / 2 - 9, -Wd / 2, 9, Wd); }
  if (c.kind === 'trotro') {
    ctx.fillStyle = c.stripe; ctx.fillRect(-L / 2, -2, L, 4);
    ctx.fillStyle = '#d9d9d9'; ctx.fillRect(-L / 2 + 10, -Wd / 2 + 3, L - 22, Wd - 6);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-L / 2 + 14, -Wd / 2 + 5, 16, Wd - 10); // roof luggage
    ctx.fillStyle = '#2b5fa8'; ctx.fillRect(-L / 2 + 34, -Wd / 2 + 6, 10, Wd - 12);
  } else if (c.kind === 'bus') {
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-L / 2 + 6, -Wd / 2 + 3, L - 12, Wd - 6);
  } else {
    ctx.fillStyle = 'rgba(20,30,40,0.85)'; ctx.fillRect(L / 2 - 20, -Wd / 2 + 3, 8, Wd - 6); ctx.fillRect(-L / 2 + 7, -Wd / 2 + 3, 6, Wd - 6);
    ctx.fillStyle = U.shade(c.color, 0.15); ctx.fillRect(-L / 2 + 14, -Wd / 2 + 3, L - 34, Wd - 6);
  }
  ctx.fillStyle = '#fff6c0'; ctx.fillRect(L / 2 - 2, -Wd / 2 + 2, 2, 4); ctx.fillRect(L / 2 - 2, Wd / 2 - 6, 2, 4);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-L / 2, -Wd / 2 + 2, 2, 4); ctx.fillRect(-L / 2, Wd / 2 - 6, 2, 4);
  ctx.restore();
};
ART.drawPersonTop = function (ctx, x, y, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); };

// ---------- decor
ART.drawDecor = function (ctx, d, t) {
  switch (d.kind) {
    case 'gateArch': {
      ctx.fillStyle = '#8a7a62'; ctx.fillRect(d.x - 4, d.y - 60, 10, 60); ctx.fillRect(d.x - 4, d.y + 40 - 60, 10, 60);
      break;
    }
    case 'fountain': {
      ctx.fillStyle = '#b9a586'; ctx.beginPath(); ctx.arc(d.x, d.y, 24, 0, 7); ctx.fill();
      ctx.fillStyle = '#4fa3d1'; ctx.beginPath(); ctx.arc(d.x, d.y, 19, 0, 7); ctx.fill();
      for (let k = 0; k < 6; k++) { const a = t * 2 + k; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * 8, d.y + Math.sin(a) * 8 - Math.abs(Math.sin(t * 3 + k)) * 10, 2, 0, 7); ctx.fill(); }
      break;
    }
    case 'sign': signBoard(ctx, d.x, d.y, d.text, '#7a1f2b', 200); break;
    case 'flagpoles': {
      for (let k = 0; k < 3; k++) {
        const fx = d.x + k * 26;
        ctx.fillStyle = '#ccc'; ctx.fillRect(fx, d.y - 60, 2, 60);
        const wave = Math.sin(t * 3 + k) * 2;
        if (k === 1) { ['#ce1126', '#fcd116', '#006b3f'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(fx + 2, d.y - 60 + i * 5 + wave * 0.2, 22, 5); }); star(ctx, fx + 13, d.y - 52.5, 2.6, 1.1, '#000'); }
        else { ctx.fillStyle = '#7a1f2b'; ctx.fillRect(fx + 2, d.y - 60 + wave * 0.2, 22, 15); ctx.fillStyle = '#fff'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('ASHESI', fx + 4, d.y - 50); }
      }
      break;
    }
    case 'blackstar': break;
    case 'welcomeDesk': {
      // move-in day check-in table: maroon cloth, papers, a water dispenser and a sign
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(d.x - 34, d.y - 2, 72, 10);
      ctx.fillStyle = '#7a1f2b'; ctx.fillRect(d.x - 36, d.y - 16, 72, 16);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(d.x - 36, d.y - 16, 72, 2);
      ctx.fillStyle = '#f4f1ea'; ctx.fillRect(d.x - 28, d.y - 15, 12, 8); ctx.fillRect(d.x - 12, d.y - 14, 10, 7);
      ctx.fillStyle = '#2b6cb0'; ctx.fillRect(d.x + 18, d.y - 26, 8, 12); ctx.fillStyle = '#cfe8ff'; ctx.fillRect(d.x + 19, d.y - 34, 6, 8);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FRESHERS CHECK-IN', d.x - 4, d.y - 4);
      break;
    }
    case 'luggage': {
      const cols = ['#2c3e50', '#c0392b', '#1f6f8b'];
      for (let k = 0; k < (d.n || 2); k++) { ctx.fillStyle = cols[(k + (d.c || 0)) % 3]; ctx.fillRect(d.x + k * 9, d.y - 12, 8, 12); ctx.fillStyle = '#222'; ctx.fillRect(d.x + k * 9 + 3, d.y - 15, 2, 3); }
      if (d.bucket) { ctx.fillStyle = '#e67e22'; ctx.fillRect(d.x - 10, d.y - 8, 8, 8); ctx.fillStyle = '#d35400'; ctx.fillRect(d.x - 11, d.y - 9, 10, 2); }
      break;
    }
    case 'stage': {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(d.x - 50, d.y - 10, 104, 26);
      ctx.fillStyle = '#5a1520'; ctx.fillRect(d.x - 52, d.y - 14, 104, 22);
      ctx.fillStyle = '#7a1f2b'; ctx.fillRect(d.x - 52, d.y - 14, 104, 6);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(d.x - 52, d.y + 6, 104, 2);
      // lectern
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(d.x + 14, d.y - 22, 14, 16); ctx.fillStyle = '#8a6440'; ctx.fillRect(d.x + 12, d.y - 24, 18, 4);
      break;
    }
  }
};
// decor drawn above sorted objects (arch tops)
ART.drawDecorTop = function (ctx, d, t) {
  if (d.kind === 'banner') {
    ctx.font = 'bold 14px Georgia, serif';
    const tw = ctx.measureText(d.text).width + 30;
    ctx.fillStyle = '#d9a441'; ctx.fillRect(d.x - tw / 2 - 2, d.y - 2, 3, 40); ctx.fillRect(d.x + tw / 2 - 1, d.y - 2, 3, 40);
    ctx.fillStyle = '#7a1f2b'; ctx.fillRect(d.x - tw / 2, d.y, tw, 24);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.strokeRect(d.x - tw / 2 + 3, d.y + 3, tw - 6, 18);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.text, d.x, d.y + 13); ctx.textBaseline = 'alphabetic';
  }
  if (d.kind === 'gateArch') {
    ctx.fillStyle = '#7a1f2b'; ctx.fillRect(d.x - 10, d.y - 72, 22, 112);
    ctx.save(); ctx.translate(d.x + 1, d.y - 16); ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px serif'; ctx.textAlign = 'center'; ctx.fillText(d.text, 0, 4); ctx.restore();
  }
  if (d.kind === 'blackstar') {
    ctx.fillStyle = '#efe8d6'; ctx.fillRect(d.x - 95, d.y - 100, 190, 34);
    ctx.fillStyle = '#d9d0b8'; ctx.fillRect(d.x - 95, d.y - 70, 190, 4);
    star(ctx, d.x, d.y - 115, 22, 9, '#111');
    ctx.fillStyle = '#6b5a3a'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.fillText('FREEDOM AND JUSTICE  AD 1957', d.x, d.y - 79);
  }
};

// ---------- map rendering (minimap & full map)
ART.mapColors = { ashesi: '#f6d7b0', hostel: '#7b4a2e', village: '#c9a27a', city: '#b8ada0', staff: '#e8572e', utility: '#6b2d8f', lodge: '#12a39a', booth: '#7a1f2b' };
ART.drawMap = function (g, s, ox, oy, opt = {}) {
  // g: context already sized; world->map: (x-ox)*s
  g.save();
  g.fillStyle = '#7fa65a'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.scale(s, s); g.translate(-ox, -oy);
  const fillPoly = (poly, c) => { polyPath(g, poly); g.fillStyle = c; g.fill(); };
  for (const a of W.areas) {
    const c = { campusLawn: '#b5d98a', berekuso: '#c9a477', urban: '#d6cbb6', beach: '#ead7a6', farm: '#8fae5a', arboretum: '#12a39a', courtyard: '#12a39a', plaza: '#12a39a', track: '#2f8f3f', court: '#1f6fb5', market: '#e0a050', lorry: '#9c8b77', uni: '#8fbf5f', square: '#e4dccb', park: '#86b85a', parking: '#9a9a9a', hostelCourt: '#d9cfb0', hostelLawn: '#a5d07a', beachclub: '#ead7a6', oxford: '#cfc6b4', yard: '#c69a6a', garden: '#86b85a' }[a.kind];
    if (!c) continue;
    if (a.poly) fillPoly(a.poly, c);
    else if (a.kind === 'track') { g.fillStyle = '#c9a77a'; g.beginPath(); g.ellipse(a.cx, a.cy, a.rx, a.ry, 0, 0, 7); g.fill(); g.fillStyle = c; g.fillRect(a.cx - a.rx * 0.62, a.cy - a.ry * 0.55, a.rx * 1.25, a.ry * 1.1); }
    else { g.fillStyle = c; g.fillRect(a.x, a.y, a.w, a.h); }
  }
  g.fillStyle = '#2b7bb0'; g.fillRect(0, W.seaY, W.width, W.height - W.seaY);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of W.roads) {
    g.beginPath(); r.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = { asphalt: '#f4f1ea', street: '#e9e3d6', campus: '#d6d6d6', dirt: '#b5814f', path: '#e8dcc0' }[r.type];
    g.lineWidth = Math.max(r.w, (r.type === 'asphalt' ? 2.5 : 1.2) / s);
    g.stroke();
  }
  for (const b of W.buildings) {
    g.fillStyle = b.code && ART.legendColor(b.code) ? ART.legendColor(b.code) : (ART.mapColors[b.style] || '#a89f94');
    g.fillRect(b.x, b.y, b.w, b.h);
  }
  g.restore();
};
ART.legendColor = function (code) {
  if (!code) return null;
  const k = code[0];
  return { A: '#f6d7b0', R: '#f3a63b', S: '#1f6fb5', O: '#12a39a', '0': '#12a39a', H: '#7b4a2e', C: '#a8cf3a', F: '#e8572e', U: '#6b2d8f' }[k];
};

// ---------- tree sprite cache (performance)
// Drawing 100+ trees as vector shapes every frame is expensive on phones. Each tree variety is
// drawn once into a high-resolution sprite and reused; the gentle sway is kept as a small offset.
(function () {
  const vector = ART.drawTree, cache = new Map(), RES = 2.5;
  ART.drawTree = function (ctx, t, time) {
    const sb = Math.round(t.s * 20) / 20, fruit = t.type === 'mango' && Math.floor(t.x) % 3 === 0;
    const key = t.type + sb + (fruit ? 'f' : '');
    let sp = cache.get(key);
    if (!sp) {
      const w = Math.ceil(84 * sb), h = Math.ceil(84 * sb), oy = 72 * sb;
      // whole-pixel x whose remainder gives the same mango fruit pattern as the original
      let X = Math.round(42 * sb); while ((X % 3 === 0) !== fruit) X++;
      const ox = X;
      const c = document.createElement('canvas'); c.width = Math.ceil(w * RES); c.height = Math.ceil(h * RES);
      const g = c.getContext('2d'); g.scale(RES, RES);
      vector(g, { type: t.type, s: sb, x: X, y: oy }, -X * 0.01 / 1.3); // time chosen so sway = 0
      sp = { c, w, h, ox, oy };
      cache.set(key, sp);
    }
    const sway = Math.sin(time * 1.3 + t.x * 0.01) * 0.8;
    ctx.drawImage(sp.c, t.x - sp.ox + sway, t.y - sp.oy, sp.w, sp.h);
  };
})();
