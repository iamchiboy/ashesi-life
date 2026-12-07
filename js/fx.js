// ===== SMOOTHER EFFECTS =====
// A gliding camera with look-ahead and smooth zoom, plus living-world particles:
// running dust, dust behind cars on dirt roads, falling leaves, flocks of birds with
// shadows, drifting cloud shadows, rain splashes and fireflies after dark.
window.FX = {
  cam: { x: 0, y: 0 }, zoom: 1.35, look: { x: 0, y: 0 },
  parts: [], birds: [], clouds: [], flies: [],
  snapCamera() { this.cam.x = G.player.x; this.cam.y = G.player.y - 10; this.look.x = 0; this.look.y = 0; this.parts.length = 0; },
};
(function () {
  const F = FX;
  for (let i = 0; i < 4; i++) F.clouds.push({ x: Math.random() * W.width, y: Math.random() * W.height, rx: 260 + Math.random() * 260, ry: 120 + Math.random() * 90, v: 12 + Math.random() * 10 });
  let wasPlay = false, dustT = 0, leafT = 0, birdT = 4;

  function zoneKind() {
    if (G.inside) return 'inside';
    const z = W.zoneAt(G.player.x, G.player.y).name || '';
    return /Ashesi/.test(z) ? 'campus' : /Berekuso/.test(z) ? 'village' : G.player.y > 3600 ? 'city' : 'village';
  }
  function onRoad(x, y) {
    for (const r of W.roads) { if (!r.pts) continue; for (let i = 1; i < r.pts.length; i++) if (U.segDist(x, y, r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]) < (r.w || 30) / 2) return r; }
    return null;
  }

  F.update = function (dt) {
    const p = G.player;
    if (G.mode !== 'play') { wasPlay = false; return; }
    if (!wasPlay) { F.snapCamera(); F.zoom = G.zoom; wasPlay = true; }
    // camera: look a little ahead of where you walk, glide there smoothly
    const sprint = keys['shift'] && p.moving;
    const ahead = p.moving ? (sprint ? 70 : 40) : 0;
    const dx = [0, -1, 1, 0][p.dir] * ahead, dy = [1, 0, 0, -1][p.dir] * ahead * 0.7;
    const kl = 1 - Math.exp(-dt * 2.2);
    F.look.x += (dx - F.look.x) * kl; F.look.y += (dy - F.look.y) * kl;
    const tx = p.x + F.look.x, ty = p.y - 10 + F.look.y;
    if (Math.hypot(tx - F.cam.x, ty - F.cam.y) > 700) { F.cam.x = tx; F.cam.y = ty; }
    const kc = 1 - Math.exp(-dt * 6);
    F.cam.x += (tx - F.cam.x) * kc; F.cam.y += (ty - F.cam.y) * kc;
    F.zoom += (G.zoom - F.zoom) * (1 - Math.exp(-dt * 8));
    if (G.inside) { F.parts.length = 0; return; }
    const zk = zoneKind();
    const h = hourNow(), day = h > 6 && h < 18.5, wx = weatherOf(dayOf());
    // dust puffs behind running feet (and on any dirt or laterite ground when walking)
    dustT -= dt;
    if (p.moving && dustT <= 0) {
      const dirt = zk === 'village' && !onRoad(p.x, p.y);
      if (sprint || dirt) { dustT = sprint ? 0.07 : 0.16; F.parts.push({ k: 'dust', x: p.x + (Math.random() - 0.5) * 8, y: p.y, vx: -[0, -1, 1, 0][p.dir] * 20, vy: -[1, 0, 0, -1][p.dir] * 14 - 4, life: 0.6, max: 0.6, r: 3, col: dirt ? '200,150,100' : '210,190,160' }); }
    }
    // cars kick up laterite dust in the village
    if (zk === 'village') for (const c of CARS) { if (c.spd > 30 && Math.random() < dt * 8 && U.dist(c.x, c.y, p.x, p.y) < 700 && !onRoad(c.x, c.y)) F.parts.push({ k: 'dust', x: c.x - Math.cos(c.a) * c.L / 2, y: c.y - Math.sin(c.a) * c.L / 2, vx: (Math.random() - 0.5) * 20, vy: -6, life: 1.1, max: 1.1, r: 6, col: '196,140,90' }); }
    // falling leaves near trees (campus and village), more in the harmattan
    leafT -= dt;
    if (zk !== 'city' && leafT <= 0) {
      leafT = wx === 'harmattan' ? 0.15 : 0.45;
      const v = { x: F.cam.x - VW / F.zoom / 2, y: F.cam.y - VH / F.zoom / 2, w: VW / F.zoom, h: VH / F.zoom };
      const trees = W.treesIn(v.x, v.y, v.w, v.h);
      if (trees.length) { const tr = trees[Math.floor(Math.random() * trees.length)]; if (tr.type !== 'palm') F.parts.push({ k: 'leaf', x: tr.x + (Math.random() - 0.5) * 30 * tr.s, y: tr.y - 30 * tr.s, gy: tr.y + Math.random() * 30, vx: 12 + Math.random() * 14, vy: 16 + Math.random() * 8, a: Math.random() * 6, life: 6, max: 6, col: U.pick(Math.random, ['#c9a24a', '#a8862e', '#8db667', '#d98c3a']) }); }
    }
    // rain splashes
    if (wx === 'rain' && h > 10 && h < 16) for (let i = 0; i < 3; i++) F.parts.push({ k: 'splash', x: F.cam.x + (Math.random() - 0.5) * VW / F.zoom, y: F.cam.y + (Math.random() - 0.5) * VH / F.zoom, life: 0.35, max: 0.35 });
    // update particles
    for (let i = F.parts.length - 1; i >= 0; i--) {
      const q = F.parts[i];
      q.life -= dt;
      if (q.life <= 0) { F.parts.splice(i, 1); continue; }
      if (q.k === 'dust') { q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 9; }
      else if (q.k === 'leaf') { if (q.y < q.gy) { q.x += (q.vx + Math.sin(q.a * 2) * 18) * dt; q.y += q.vy * dt; q.a += dt * 3; } else q.life = Math.min(q.life, 1.2); }
    }
    if (F.parts.length > 260) F.parts.splice(0, F.parts.length - 260);
    // birds fly over in small V formations by day
    birdT -= dt;
    if (day && zk !== 'city' && birdT <= 0) {
      birdT = 9 + Math.random() * 12;
      const n = 3 + Math.floor(Math.random() * 4), dir = Math.random() < 0.5 ? 1 : -1;
      const sx = F.cam.x - dir * (VW / F.zoom / 2 + 120), sy = F.cam.y - VH / F.zoom * 0.3 + Math.random() * VH / F.zoom * 0.5;
      for (let k = 0; k < n; k++) F.birds.push({ x: sx - dir * Math.abs(k - n / 2) * 26, y: sy + k * 16 - n * 8, vx: dir * (110 + Math.random() * 10), vy: -14, ph: Math.random() * 6, life: 14 });
    }
    for (let i = F.birds.length - 1; i >= 0; i--) { const b = F.birds[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * 12; b.life -= dt; if (b.life <= 0) F.birds.splice(i, 1); }
    // cloud shadows drift west to east
    for (const c of F.clouds) { c.x += c.v * dt; if (c.x - c.rx > F.cam.x + 1600) { c.x = F.cam.x - 1600 - c.rx; c.y = F.cam.y + (Math.random() - 0.5) * 1600; } }
    // fireflies at night in grassy places
    const night = h > 19 || h < 5;
    if (night && zk !== 'city' && F.flies.length < 26) F.flies.push({ x: F.cam.x + (Math.random() - 0.5) * VW / F.zoom, y: F.cam.y + (Math.random() - 0.5) * VH / F.zoom, ph: Math.random() * 6, life: 8 + Math.random() * 8 });
    for (let i = F.flies.length - 1; i >= 0; i--) { const f = F.flies[i]; f.ph += dt; f.x += Math.sin(f.ph * 1.3) * 14 * dt; f.y += Math.cos(f.ph * 0.9) * 10 * dt; f.life -= dt; if (f.life <= 0 || !night) F.flies.splice(i, 1); }
  };

  F.drawWorld = function (ctx, view, t) {
    if (G.mode !== 'play') return;
    // drifting cloud shadows
    const h = hourNow();
    if (h > 7 && h < 17.5 && weatherOf(dayOf()) !== 'rain') {
      ctx.fillStyle = 'rgba(20,30,40,0.07)';
      for (const c of F.clouds) {
        if (c.x + c.rx < view.x || c.x - c.rx > view.x + view.w || c.y + c.ry < view.y || c.y - c.ry > view.y + view.h) continue;
        ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, 7); ctx.ellipse(c.x + c.rx * 0.5, c.y - c.ry * 0.3, c.rx * 0.6, c.ry * 0.7, 0, 0, 7); ctx.fill();
      }
    }
    for (const q of F.parts) {
      const a = q.life / q.max;
      if (q.k === 'dust') { ctx.fillStyle = `rgba(${q.col},${0.45 * a})`; ctx.beginPath(); ctx.arc(q.x, q.y - 2, q.r, 0, 7); ctx.fill(); }
      else if (q.k === 'leaf') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); ctx.globalAlpha = Math.min(1, q.life); ctx.fillStyle = q.col; ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 1.8, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; }
      else if (q.k === 'splash') { ctx.strokeStyle = `rgba(220,235,255,${0.6 * a})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(q.x, q.y, (1 - a) * 7 + 1, (1 - a) * 3 + 0.5, 0, 0, 7); ctx.stroke(); }
    }
    // birds and their shadows far below
    for (const b of F.birds) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(b.x + 40, b.y + 120, 5, 2, 0, 0, 7); ctx.fill();
      const flap = Math.sin(b.ph) * 5;
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x - 8, b.y - flap); ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y); ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 8, b.y - flap); ctx.stroke();
    }
  };
  // called inside the night-lighting pass (additive), so fireflies glow
  F.drawGlow = function (ctx, view, t, dark) {
    for (const f of F.flies) {
      const a = Math.max(0, Math.sin(f.ph * 2.2)) * 0.9 * dark;
      if (a < 0.03) continue;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 10);
      g.addColorStop(0, `rgba(220,255,140,${a})`); g.addColorStop(1, 'rgba(220,255,140,0)');
      ctx.fillStyle = g; ctx.fillRect(f.x - 10, f.y - 10, 20, 20);
    }
  };
})();

// smooth fades between places: a soft iris instead of a hard cut
(function () {
  const st = document.createElement('style');
  st.textContent = `#fade { transition: opacity .45s ease !important; }
  #banner { transition: opacity .6s ease, transform .6s cubic-bezier(.2,.9,.3,1.2) !important; }
  #prompt { transition: opacity .2s ease, transform .2s ease !important; }
  #toasts > * { animation: fxToast .35s cubic-bezier(.2,.9,.3,1.3); }
  @keyframes fxToast { from { opacity: 0; transform: translateY(-10px) scale(.96); } to { opacity: 1; transform: none; } }`;
  document.head.appendChild(st);
})();
