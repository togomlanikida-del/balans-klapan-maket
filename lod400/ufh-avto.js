/* avto.js — YIG'ILGAN FAYL (build_avto.cjs). Qo'lda tahrirlamang: _avto_geom.js, _avto_bends.js, _avto_trassa.js, _avto_adapter.js, _zina_iz.js. manba 3b00be8e31 */
(function (root) {
/* ★ B56-1 · AVTO DVIGATEL — geometriya va model geometriyasi (UI siz, DOM siz)
   Manba: muzaffar-brain/hvac-pro/prototip-v3 (01.10.2026).
   - HG — src/10-geom.js O'ZGARISHSIZ;
   - HM — src/20-model.js dan faqat geometriya: indeks, qavat, radiator va kollektor ramkasi/portlari (KOL, kollektorDims,
     kollektorPortsLocal, manFrame, manPorts, radDims, radFrame, radPorts, cabinetOf). Issiqlik qismi (pol qatlamlari, Rn), migrate
     va nomlar olinmagan. Konvektor o'lchami — QK dan faqat eni va balandligi.
   build_avto.cjs bu faylni avto.js ga yig'adi. Platformaga ulanmagan (B56-1). */
/* ===================== HG · geometriya (DOM siz) ===================== */
const HG = (function () {
  const EPS = 1e-9;
  const d2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
  function plen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += d3(pts[i - 1], pts[i]); return s; }
  function plen2(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += d2(pts[i - 1], pts[i]); return s; }
  function area(poly) { let a = 0; for (let i = 0, n = poly.length; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
  function sarea(poly) { let a = 0; for (let i = 0, n = poly.length; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  function centroid(poly) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, n = poly.length; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }
    if (Math.abs(a) < EPS) { const b = bbox(poly); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
    return [cx / (3 * a), cy / (3 * a)];
  }
  function bbox(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; }
  function pip(p, poly) {
    let c = false; const x = p[0], y = p[1];
    for (let i = 0, n = poly.length, j = n - 1; i < n; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function distPtSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function projT(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; return L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0; }
  /* ikki kesma kesishishi (ichki), nuqta yoki null */
  function segInt(a, b, c, d, tol) {
    tol = tol == null ? 1e-7 : tol;
    const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1];
    const den = r0 * s1 - r1 * s0; if (Math.abs(den) < 1e-12) return null;
    const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / den, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / den;
    if (t < tol || t > 1 - tol || u < tol || u > 1 - tol) return null;
    return [a[0] + t * r0, a[1] + t * r1, t, u];
  }
  function clean(pts, tol) {
    tol = tol || 1e-6; const o = [];
    for (const p of pts) { if (o.length && Math.abs(o[o.length - 1][0] - p[0]) < tol && Math.abs(o[o.length - 1][1] - p[1]) < tol && Math.abs((o[o.length - 1][2] || 0) - (p[2] || 0)) < tol) continue; o.push(p); }
    // kollinear
    const r = [];
    for (let i = 0; i < o.length; i++) {
      if (i > 0 && i < o.length - 1) {
        const a = r[r.length - 1], p = o[i], b = o[i + 1];
        const u = [p[0] - a[0], p[1] - a[1], (p[2] || 0) - (a[2] || 0)], v = [b[0] - p[0], b[1] - p[1], (b[2] || 0) - (p[2] || 0)];
        const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
        const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        if (Math.hypot(cx, cy, cz) < tol && dot > 0) continue;
      }
      r.push(o[i]);
    }
    return r;
  }
  function cleanPoly(poly, tol) {
    tol = tol || 1e-6; let p = poly.filter((q, i) => { const n = poly[(i + 1) % poly.length]; return Math.abs(q[0] - n[0]) > tol || Math.abs(q[1] - n[1]) > tol; });
    let changed = true;
    while (changed && p.length > 3) {
      changed = false;
      for (let i = 0; i < p.length; i++) {
        const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
        if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < tol) { p.splice(i, 1); changed = true; break; }
      }
    }
    return p;
  }
  /* o'qqa parallel to'rtburchakmi → {x0,y0,x1,y1} */
  function asRect(poly) {
    const p = cleanPoly(poly, 1e-4); if (p.length !== 4) return null;
    const b = bbox(p);
    for (const q of p) { if (!((Math.abs(q[0] - b[0]) < 1e-4 || Math.abs(q[0] - b[2]) < 1e-4) && (Math.abs(q[1] - b[1]) < 1e-4 || Math.abs(q[1] - b[3]) < 1e-4))) return null; }
    return { x0: b[0], y0: b[1], x1: b[2], y1: b[3] };
  }
  const rectPoly = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /* yarim tekislik bilan kesish (Sutherland–Hodgman): ax + by + c >= 0 qoladi */
  function clipHalf(poly, a, b, c) {
    const out = []; const f = p => a * p[0] + b * p[1] + c;
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], fp = f(P), fq = f(Q);
      if (fp >= -1e-9) out.push(P);
      if ((fp >= -1e-9) !== (fq >= -1e-9)) { const t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
    }
    return cleanPoly(out.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]));
  }
  /* poligonni o'qqa parallel chiziq bilan ikkiga bo'lish */
  function splitAxis(poly, axis, v) {
    const A = axis === 'x' ? clipHalf(poly, -1, 0, v) : clipHalf(poly, 0, -1, v);
    const B = axis === 'x' ? clipHalf(poly, 1, 0, -v) : clipHalf(poly, 0, 1, -v);
    return [A, B].filter(p => p.length >= 3 && area(p) > 1e-4);
  }
  /* ortogonal poligonni ichkariga siljitish (miter) */
  function insetPoly(poly, d) {
    let p = cleanPoly(poly); if (sarea(p) < 0) p = p.slice().reverse();
    const n = p.length, lines = [];
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], L = d2(a, b), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; // chap normal (CCW da ichkari)
      lines.push([[a[0] + nx * d, a[1] + ny * d], [b[0] + nx * d, b[1] + ny * d]]);
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const l1 = lines[(i - 1 + n) % n], l2 = lines[i];
      const x = lineX(l1[0], l1[1], l2[0], l2[1]); out.push(x || l2[0]);
    }
    return cleanPoly(out.map(q => [+q[0].toFixed(5), +q[1].toFixed(5)]));
  }
  function lineX(a, b, c, d) {
    const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], den = r0 * s1 - r1 * s0;
    if (Math.abs(den) < 1e-12) return null; const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / den; return [a[0] + t * r0, a[1] + t * r1];
  }
  /* ortogonal siniq chiziqni d ga siljitish (chap tomonga +) */
  function offsetPolyline(pts, d) {
    const n = pts.length; if (n < 2) return pts.map(p => p.slice());
    const nrm = []; for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], L = d2(a, b) || 1; nrm.push([-(b[1] - a[1]) / L, (b[0] - a[0]) / L]); }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) { out.push([pts[0][0] + nrm[0][0] * d, pts[0][1] + nrm[0][1] * d]); continue; }
      if (i === n - 1) { out.push([pts[i][0] + nrm[i - 1][0] * d, pts[i][1] + nrm[i - 1][1] * d]); continue; }
      const a1 = [pts[i - 1][0] + nrm[i - 1][0] * d, pts[i - 1][1] + nrm[i - 1][1] * d], b1 = [pts[i][0] + nrm[i - 1][0] * d, pts[i][1] + nrm[i - 1][1] * d];
      const a2 = [pts[i][0] + nrm[i][0] * d, pts[i][1] + nrm[i][1] * d], b2 = [pts[i + 1][0] + nrm[i][0] * d, pts[i + 1][1] + nrm[i][1] * d];
      out.push(lineX(a1, b1, a2, b2) || b1);
    }
    return out;
  }
  /* burchaklarni yumaloqlash (chizish uchun). r — kerakli radius; mavjud kesma yetmasa kichrayadi */
  function filletInfo(pts) {
    // har burchak uchun: mumkin bo'lgan eng katta radius (90° uchun tangens uzunligi = r)
    const n = pts.length, res = [];
    for (let i = 1; i < n - 1; i++) {
      const a = pts[i - 1], p = pts[i], b = pts[i + 1];
      const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (lu < 1e-9 || lv < 1e-9) { res.push(null); continue; }
      let cs = (u[0] * v[0] + u[1] * v[1]) / (lu * lv); cs = Math.max(-1, Math.min(1, cs));
      const th = Math.acos(cs); if (th < 1e-3) { res.push(null); continue; }
      const availU = (i - 1 === 0) ? lu : lu / 2, availV = (i + 1 === n - 1) ? lv : lv / 2;
      const tf = Math.tan(th / 2); // tangens uzunligi = r*tan(th/2)
      res.push({ i, th, rmax: Math.min(availU, availV) / tf, turn: Math.sign(u[0] * v[1] - u[1] * v[0]) });
    }
    return res;
  }
  function filletPath(pts, r, seg) {
    seg = seg || 6; if (pts.length < 3 || !(r > 0)) return pts.map(p => [p[0], p[1]]);
    const info = filletInfo(pts), out = [[pts[0][0], pts[0][1]]];
    for (const f of info) {
      const p = pts[f ? f.i : 0]; if (!f) continue;
      const a = pts[f.i - 1], b = pts[f.i + 1], rr = Math.min(r, f.rmax);
      const lu = d2(a, p), lv = d2(p, b), tl = rr * Math.tan(f.th / 2);
      const s = [p[0] + (a[0] - p[0]) / lu * tl, p[1] + (a[1] - p[1]) / lu * tl], e = [p[0] + (b[0] - p[0]) / lv * tl, p[1] + (b[1] - p[1]) / lv * tl];
      // markaz
      const nx = -(p[1] - a[1]) / lu * f.turn, ny = (p[0] - a[0]) / lu * f.turn;
      const c = [s[0] + nx * rr, s[1] + ny * rr];
      const a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); let a1 = Math.atan2(e[1] - c[1], e[0] - c[0]);
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 0; k <= seg; k++) { const t = a0 + da * k / seg; out.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]); }
    }
    const L = pts[pts.length - 1]; out.push([L[0], L[1]]);
    return out;
  }
  /* devor ramkasi */
  function wallFrame(w) {
    const L = d2(w.a, w.b) || 1e-9, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L;
    return { L, ux, uy, nx: -uy, ny: ux, ax: w.a[0], ay: w.a[1] };
  }
  function wallPoly(w) {
    const f = wallFrame(w), h = w.thick / 2;
    return [[w.a[0] + f.nx * h, w.a[1] + f.ny * h], [w.b[0] + f.nx * h, w.b[1] + f.ny * h], [w.b[0] - f.nx * h, w.b[1] - f.ny * h], [w.a[0] - f.nx * h, w.a[1] - f.ny * h]];
  }
  const round = (v, k) => { const m = Math.pow(10, k == null ? 3 : k); return Math.round(v * m) / m; };
  const rp = (p, k) => p.map(v => round(v, k == null ? 4 : k));
  /* poligonlar ichida qoplanish: yo'l o'qidan r gacha bo'lgan yuza ulushi (rastr) */
  function coverage(polys, paths, r, cell) {
    cell = cell || 0.02; let tot = 0, cov = 0;
    const bb = bbox([].concat(...polys));
    const nx = Math.ceil((bb[2] - bb[0]) / cell), ny = Math.ceil((bb[3] - bb[1]) / cell);
    const inside = new Uint8Array(nx * ny), hit = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = [bb[0] + (i + 0.5) * cell, bb[1] + (j + 0.5) * cell];
      for (const pl of polys) if (pip(p, pl)) { inside[j * nx + i] = 1; break; }
    }
    for (const path of paths) for (let k = 1; k < path.length; k++) {
      const a = path[k - 1], b = path[k];
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - bb[0]) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0]) + r - bb[0]) / cell));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - bb[1]) / cell)), j1 = Math.min(ny - 1, Math.floor((Math.max(a[1], b[1]) + r - bb[1]) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const q = j * nx + i; if (hit[q] || !inside[q]) continue;
        if (distPtSeg([bb[0] + (i + 0.5) * cell, bb[1] + (j + 0.5) * cell], a, b) <= r + 1e-9) hit[q] = 1;
      }
    }
    for (let q = 0; q < nx * ny; q++) { if (inside[q]) { tot++; if (hit[q]) cov++; } }
    return tot ? cov / tot : 0;
  }
  /* siniq chiziq o'zini kesadimi (2D) */
  function selfIntersects(path) {
    for (let i = 0; i < path.length - 1; i++) for (let j = i + 2; j < path.length - 1; j++) {
      if (i === 0 && j === path.length - 2) continue;
      if (segInt(path[i], path[i + 1], path[j], path[j + 1], 1e-6)) return true;
    }
    return false;
  }
  /* ikki qo'shni parallel kesma orasidagi eng kichik masofa (o'z-o'zi bilan, 2D) */
  function minSpacing(path, skipNear) {
    let m = Infinity; skipNear = skipNear || 2;
    for (let i = 0; i < path.length - 1; i++) for (let j = i + skipNear; j < path.length - 1; j++) {
      const a = path[i], b = path[i + 1], c = path[j], d = path[j + 1];
      const dd = Math.min(distPtSeg(a, c, d), distPtSeg(b, c, d), distPtSeg(c, a, b), distPtSeg(d, a, b));
      if (segInt(a, b, c, d, 1e-6)) return 0; if (dd < m) m = dd;
    }
    return m;
  }
  function polyLineCross(path, poly) { // kesma chiziq (joint) bilan kesishish soni
    let n = 0; for (let i = 1; i < path.length; i++) for (let k = 1; k < poly.length; k++) if (segInt(path[i - 1], path[i], poly[k - 1], poly[k], 1e-6)) n++; return n;
  }
  return { d2, d3, plen, plen2, area, sarea, centroid, bbox, pip, distPtSeg, projT, segInt, clean, cleanPoly, asRect, rectPoly, clipHalf, splitAxis, insetPoly, offsetPolyline, filletInfo, filletPath, wallFrame, wallPoly, round, rp, coverage, selfIntersects, minSpacing, polyLineCross, lineX };
})();

/* ===================== HM · ma'lumot modeli (DOM siz) ===================== */
const HM = (function () {
  const SCHEMA = 'hvacpro-bim/1';
  const COLL = ['levels', 'walls', 'openings', 'rooms', 'obstacles', 'joints', 'equipment', 'junctions', 'ports', 'manifolds', 'radiators',
    'systems', 'runs', 'bundles', 'crossings', 'sleeves', 'ufhZones', 'ufhLoops', 'tags', 'sections', 'dims'];
  const FLEX = /metallopolimer|pex|pe-?rt|pert/i;       // egiluvchan trubalar
  const SCREED_Z = 0.03;                              // styajkadagi truba o'qi, m (shablon bilan bir xil)
  const XPS_Z = -0.03;                                // XPS qatlami ichidagi truba o'qi, m (podvodka va radiator trubalari — egasi, 27.09.2026)
  const QK = { nano: { w: 165, h: 70 }, '190': { w: 190, h: 112 }, '215': { w: 215, h: 112 } };   // konvektor eni va balandligi, mm (prototip-paket/03-hisob-yadro.js QK dan)
  const MAX_OUT = 12;                                 // bitta kollektorda chiqishlar ko'pi bilan (egasi, 27.09.2026)
  const pipeOD = size => parseFloat(String(size || '16').split(/[×x]/)[0]) || 16;
  // XPS qatlamidagi truba izolyatsiyasi devori — 6 yoki 9 mm, foydalanuvchi tanlaydi (egasi, 28.09.2026): trubada o'zi, bo'lmasa loyiha bo'yicha, sukut 6 mm.
  // Izolyatsiyali truba XPS dan bir necha mm/sm qalin bo'lsa — muammo emas, bir-birining ustidan biroz egilib o'tadi (egasi, 28.09.2026).
  function isoWall(m, lv, od, run) { const r = run ? +run.iso : 0; if (r === 6 || r === 9) return r; const s = m && m.project ? +m.project.pipeIso : 0; return (s === 6 || s === 9) ? s : 6; }
  const layZ = (lay, h) => lay === 'xps' ? XPS_Z : lay === 'ceiling' ? (h || 3) - 0.25 : lay === 'wall' ? 0.3 : lay === 'plinth' ? 0.05 : SCREED_Z;

  function empty(name) {
    const m = { schema: SCHEMA, project: { name: name || 'Yangi loyiha', city: 'Toshkent', t_out: -14, regimes: { rad: [75, 55], ufh: [45, 35], dhw: 55 } } };
    COLL.forEach(k => m[k] = []);
    m.boilerRoom = null;
    m.view = { detail: 'medium', detailByView: {}, style3d: 'shaded', layers: { building: true, rad: true, ufh: true, boiler: true, tags: true, dims: true, ref: false } };
    return m;
  }
  /* indeks: id → obyekt */
  function index(m) {
    const I = { byId: new Map(), coll: new Map(), port: new Map(), level: new Map(), portsOf: new Map() };
    COLL.forEach(k => m[k].forEach(o => { if (o && o.id != null) { I.byId.set(o.id, o); I.coll.set(o.id, k); } }));
    m.levels.forEach(l => I.level.set(l.id, l));
    m.ports.forEach(p => { I.port.set(p.id, p); if (!I.portsOf.has(p.owner)) I.portsOf.set(p.owner, []); I.portsOf.get(p.owner).push(p); });
    m.junctions.forEach(j => I.port.set(j.id, { id: j.id, owner: j.id, pos: j.pos, junction: true }));
    I.roomOf = new Map(); m.rooms.forEach(r => I.roomOf.set(r.id, r));
    return I;
  }
  let _ix = null, _ixM = null, _ixRev = -1;
  function ix(m) { if (_ixM !== m || _ixRev !== (m.__rev || 0)) { _ix = index(m); _ixM = m; _ixRev = m.__rev || 0; } return _ix; }
  function touch(m) { Object.defineProperty(m, '__rev', { value: (m.__rev || 0) + 1, writable: true, enumerable: false, configurable: true }); }
  const get = (m, id) => ix(m).byId.get(id);
  const collOf = (m, id) => ix(m).coll.get(id);
  function uid(m, prefix) { const I = ix(m); let n = 1; while (I.byId.has(prefix + n) || I.port.has(prefix + n)) n++; return prefix + n; }
  function levelNo(m, lid) { const i = m.levels.findIndex(l => l.id === lid); return i < 0 ? 1 : i + 1; }
  function elev(m, lid) { const l = ix(m).level.get(lid); return l ? (l.elev || 0) : 0; }

  /* ---------- darajalar ---------- */
  function levelOf(m, o) {
    if (!o) return null; const I = ix(m);
    if (o.level) return o.level;
    const c = I.coll.get(o.id);
    if (c === 'radiators' || c === 'obstacles') { const r = I.byId.get(o.room); return r && r.level; }
    if (c === 'ufhZones') { const r = I.byId.get(o.room); return r && r.level; }
    if (c === 'ufhLoops') { const z = I.byId.get(o.zone); return levelOf(m, z); }
    if (c === 'openings') { const w = I.byId.get(o.wall); return w && w.level; }
    if (c === 'runs') { if (o.level) return o.level; const s = I.byId.get(o.system); if (s && s.level) return s.level; const p = I.port.get(o.from); return p ? levelOf(m, I.byId.get(p.owner)) : null; }
    if (c === 'crossings') { const r = I.byId.get(o.runA); return levelOf(m, r); }
    if (c === 'sleeves') { const r = I.byId.get(o.run); return levelOf(m, r); }
    if (c === 'tags') { return levelOf(m, I.byId.get(o.target)); }
    if (c === 'systems') return o.level;
    return null;
  }

  /* ---------- radiator geometriyasi ---------- */
  function radDims(r) {
    const s = r.size || {};
    if (r.family === 'panel') return { L: (s.L || 1000) / 1000, H: (s.h || 500) / 1000, D: 0.1, cd: (s.h || 500) / 1000 - 0.06 };
    if (r.family === 'section') { const n = Math.max(1, s.sections || 8); return { L: n * 0.08, H: (s.h || 500) / 1000 + 0.08, D: 0.08, cd: (s.h || 500) / 1000 }; }
    if (r.family === 'vertical') { const el = s.el || 8; return { L: el * 0.045, H: 1.8, D: s.series === 'T3' ? 0.1 : 0.065, cd: 1.75 }; }
    if (r.family === 'convector') {
      if ((s.model || '190') === 'nk') return { L: (s.L || 1200) / 1000, H: (s.hh || 92) / 1000, D: (s.w || 182) / 1000, cd: 0.05, floor: true };
      const md = QK[s.model || '190'] || QK['190']; return { L: (s.L || 1200) / 1000, H: md.h / 1000, D: md.w / 1000, cd: md.h / 1000 - 0.04 };
    }
    return { L: (s.W || 500) / 1000, H: (s.h || 800) / 1000, D: 0.05, cd: (s.h || 800) / 1000 - 0.1 }; // sochiquritgich
  }
  function roomInsideDir(m, wall, room) {
    const f = HG.wallFrame(wall), mid = [(wall.a[0] + wall.b[0]) / 2, (wall.a[1] + wall.b[1]) / 2];
    if (room && room.polygon) {
      const t = wall.thick / 2 + 0.05;
      const p1 = [mid[0] + f.nx * t, mid[1] + f.ny * t];
      // devor bo'ylab radiator turgan joy yaqinida tekshirish yaxshiroq, lekin o'rta nuqta yetarli
      if (HG.pip(p1, room.polygon)) return 1;
      const p2 = [mid[0] - f.nx * t, mid[1] - f.ny * t];
      if (HG.pip(p2, room.polygon)) return -1;
      // xona devorning bir qismida — radiator joyiga yaqin nuqtalar bilan
      const c = HG.centroid(room.polygon); return ((c[0] - mid[0]) * f.nx + (c[1] - mid[1]) * f.ny) >= 0 ? 1 : -1;
    }
    return 1;
  }
  /* radiator ramkasi: markaz, devor bo'ylab u, xonaga n, pastki z */
  function radFrame(m, r) {
    const I = ix(m), w = I.byId.get(r.wall), room = I.byId.get(r.room); if (!w) return null;
    const f = HG.wallFrame(w), dm = radDims(r);
    let sgn = 1;
    if (room) {
      const t = w.thick / 2 + 0.05, c = [w.a[0] + f.ux * r.pos, w.a[1] + f.uy * r.pos];
      if (HG.pip([c[0] + f.nx * t, c[1] + f.ny * t], room.polygon)) sgn = 1;
      else if (HG.pip([c[0] - f.nx * t, c[1] - f.ny * t], room.polygon)) sgn = -1;
      else sgn = roomInsideDir(m, w, room);
    }
    const nx = f.nx * sgn, ny = f.ny * sgn, g = r.gaps || { floor: 100, wall: 40 };
    const face = w.thick / 2, back = face + (g.wall || 40) / 1000, mid = back + dm.D / 2;
    const cx = w.a[0] + f.ux * r.pos + nx * mid, cy = w.a[1] + f.uy * r.pos + ny * mid;
    // «o'ng qo'l» — xonadan devorga qaraganda o'ng tomon
    const fx = -nx, fy = -ny, rx = fy, ry = -fx;
    const z0 = dm.floor ? -dm.H : (g.floor || 100) / 1000;
    return { c: [cx, cy], u: [f.ux, f.uy], n: [nx, ny], right: [rx, ry], dm, z0, back, wall: w, face };
  }
  /* radiator portlari — shablondagi RD1/RD2 bilan bir xil qoida. H-blok bor joyda port H-blok dumining uchida, radiator tanasidan
     50 mm pastda (egasi, Q28, 01.10.2026; 3D modul taklifi — platformChange): radiator jufti shu nuqtadan boshlanadi */
  const HBLOCK_DZ = 0.05;
  function radPorts(m, r) {
    const F = radFrame(m, r); if (!F) return [];
    const { c, right, dm, z0 } = F, hL = dm.L / 2;
    let s, q;
    const P = (o, z) => [HG.round(c[0] + right[0] * o, 4), HG.round(c[1] + right[1] * o, 4), HG.round(z, 3)];
    const conn = r.connection || 'bottomVK';
    if (r.family === 'convector' && dm.floor) { s = P(hL - 0.05, 0.0); q = P(hL - 0.1, 0.0); }
    else if (conn === 'bottomVK') { const zb = r.valves === 'hblock' ? z0 - HBLOCK_DZ : z0; s = P(hL - 0.025, zb); q = P(hL - 0.075, zb); }
    else if (conn === 'diagonal') { s = P(-(hL + 0.02), z0 + 0.04 + dm.cd); q = P(hL + 0.02, z0 + 0.04); }
    else { s = P(-(hL + 0.02), z0 + 0.04 + dm.cd); q = P(-(hL + 0.02), z0 + 0.04); } // yondan: bir tomonda
    return [{ id: r.id + '.s', owner: r.id, role: 'supply', dn: 15, pos: s }, { id: r.id + '.r', owner: r.id, role: 'return', dn: 15, pos: q }];
  }
  /* ---------- kollektor: umumiy kollektor (egasi, Q21 va Q22, 29.09.2026) ----------
     KOL, kollektorDims() va kollektorPortsLocal() — birlashtirish/3d/paket/3-bosqich/platforma-geometriya.js dan O'ZGARISHSIZ
     (3D modul ham o'lchamni shu yerdan oladi). Mahalliy o'qlar: +X = u (trubalar bo'ylab), +Y = n (xonaga), +Z yuqoriga.
     Boshlanish: X — chiqishlar o'rtasi, Y — borish trubasi o'qi, Z — ikki truba o'qining o'rtasi. */
  const KOL = { pitch: 0.05, over: 0.08, barD: 0.036, nut: 0.009, zS: 0.105, zR: -0.105, yR: 0.04, drop: 0.045,
    valveLen: 0.082, endLen: 0.051, railY: -0.046, flowTop: 0.096, capTop: 0.071, maxOutlets: 12 };
  function kollektorDims(man) {
    const raw = Math.round(+((man && man.outlets) || 1));
    const cap = (man && man._allowOverMax) ? Math.max(KOL.maxOutlets, raw) : KOL.maxOutlets;
    const n = Math.max(1, Math.min(cap, raw));
    const L = round((n - 1) * KOL.pitch + 2 * KOL.over, 4);                        // bar tube length
    const overall = round(L + 2 * KOL.nut + KOL.valveLen + KOL.endLen, 4);          // valve end to air vent group end
    return Object.assign({ n, L, overall }, KOL);
  }
  function kollektorPortsLocal(man) {
    const d = kollektorDims(man), s = man && man.inlet === 'L' ? 1 : -1, half = (d.n + 1) / 2;
    const xin = s * (d.L / 2 + d.nut + d.valveLen), dnIn = man && man.kind === 'ufh' ? 25 : 20;   // same DN rule as manPortsLocal
    const at = (x, y, z) => [round(x, 4), round(y, 4), round(z, 4)];
    const out = [
      { id: 'in.s', role: 'supply', dn: dnIn, pos: at(xin, 0, d.zS), dir: [s, 0, 0] },
      { id: 'in.r', role: 'return', dn: dnIn, pos: at(xin, d.yR, d.zR), dir: [s, 0, 0] }];
    for (let i = 1; i <= d.n; i++) {
      const x = (i - half) * d.pitch;
      out.push({ id: 'o' + i + '.s', role: 'supply', dn: 16, pos: at(x, 0, d.zS - d.drop), dir: [0, 0, -1] });
      out.push({ id: 'o' + i + '.r', role: 'return', dn: 16, pos: at(x, d.yR, d.zR - d.drop), dir: [0, 0, -1] });
    }
    return out;
  }
  function round(v, d) { const k = Math.pow(10, d); return Math.round(v * k) / k; }
  /* man.pos — devor yuzasidan 40 mm oldinda (HS.snapManifold). Kronshteynning devor tomoni borish trubasi o'qidan 46 mm orqada
     (KOL.railY), shuning uchun ramka boshi man.pos dan n bo'ylab 6 mm oldinda: kronshteyn devorga tegib turadi. */
  const WALL_OFF = 0.04, KOL_Y0 = round(-KOL.railY - WALL_OFF, 4);   // 0.006 m
  const CAB_GAP = 0.08, CAB_END = 0.06, CAB_STEP = 0.09;   // umumiy shkafda kollektorlar orasi va shkaf uchlari, m (egasi: 2-prompt, 3-band)
  /* shkaf uchlari, m: kirish uchida (magistrallar keladigan) N ta kollektorning hamma magistrali ko'tariladi — 60 + 90 × (N − 1) mm,
     narigi uchi 60 mm (egasi, Q27, 01.10.2026: uchta kollektorda 240 mm) */
  const cabEnds = n => ({ inlet: round(CAB_END + CAB_STEP * Math.max(0, n - 1), 4), far: CAB_END });
  function manFrame(man) {
    const a = (man.rot || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), n = [-uy, ux], p = man.pos || [0, 0, 0.4];
    // u — bo'ylab (o1 → oN), n — old tomon (xonaga); o — mahalliy ramka boshi, z — uning balandligi (ikki truba o'qining o'rtasi)
    return { u: [ux, uy], n, o: [p[0] + n[0] * KOL_Y0, p[1] + n[1] * KOL_Y0], z: p[2] != null ? p[2] : 0.4 };
  }
  // chiqishlar soni: qo'lda berilgan (1–12) yoki «avto» — a'zolar soni (12+ bo'lganda ham hamma a'zoga port yaratiladi)
  function manOutlets(m, man) {
    const k = +man.outlets;
    if (k >= 1) return Math.min(MAX_OUT, Math.round(k));
    return Math.max(1, (man.members || []).length || 0);
  }
  const manKol = (m, man) => {
    const out = manOutlets(m, man);
    return { kind: man.kind, outlets: out, inlet: man.inlet === 'L' ? 'L' : 'R', _allowOverMax: !(+man.outlets >= 1) && out > MAX_OUT };
  };
  function manDims(m, man) { return kollektorDims(manKol(m, man)); }
  /* bo'ylab chegaralar (ramka boshidan, m): kirish krani uchidan havo chiqargich guruhi uchigacha (= overall) */
  function manExtent(m, man) {
    const d = manDims(m, man), s = man.inlet === 'L' ? 1 : -1, a = s * (d.L / 2 + d.nut + d.valveLen), b = -s * (d.L / 2 + d.nut + d.endLen);
    return { lo: Math.min(a, b), hi: Math.max(a, b), inlet: a, end: b, d };
  }
  function manSpan(m, man) { const e = manExtent(m, man); return Math.max(-e.lo, e.hi) + 0.03; }   // tanlash uchun yarim uzunlik, m
  // mahalliy (m) → dunyo: [x, y, z] (z — qavat ichida)
  function manToWorld(F, p) { return [F.o[0] + F.u[0] * p[0] + F.n[0] * p[1], F.o[1] + F.u[1] * p[0] + F.n[1] * p[1], F.z + (p[2] || 0)]; }
  function manPorts(m, man) {
    const F = manFrame(man);
    return kollektorPortsLocal(manKol(m, man)).map(p => {
      const w = manToWorld(F, p.pos), dw = [F.u[0] * p.dir[0] + F.n[0] * p.dir[1], F.u[1] * p.dir[0] + F.n[1] * p.dir[1], p.dir[2]].map(v => HG.round(v, 6) + 0);
      return { id: man.id + '.' + p.id, owner: man.id, role: p.role, dn: p.dn, pos: [HG.round(w[0], 4), HG.round(w[1], 4), HG.round(w[2], 4)], dir: dw };
    });
  }
  /* ---------- kollektor shkafi: bitta yoki umumiy (man.cabGroup, Q13) ----------
     Uzunlik = Σ kollektorDims().overall + 80 mm oraliqlar + kirish uchi 60 + 90 × (N − 1) mm + narigi uchi 60 mm (Q27; bitta
     kollektorda 2 × 60 mm). Kirish uchi — kollektorlar kirishi (man.inlet) tomonida. Turi (ichki/tashqi) guruhning hammasiga bir xil.
     Shkaf katalogi yo'q — modeli «aniqlanmagan», o'lchami chiqishlardan (egasi, 30.09.2026). */
  function cabMembers(m, man) {
    if (!man || !man.cabinet || man.cabinet === 'none') return [];
    if (!man.cabGroup) return [man];
    return m.manifolds.filter(x => x.level === man.level && x.cabGroup === man.cabGroup && x.cabinet && x.cabinet !== 'none');
  }
  function cabinetOf(m, man) {
    const ms = cabMembers(m, man); if (!ms.length) return null;
    const F = manFrame(ms[0]), o = F.o, t = x => { const Fx = manFrame(x); return (Fx.o[0] - o[0]) * F.u[0] + (Fx.o[1] - o[1]) * F.u[1]; };
    const list = ms.map(x => { const e = manExtent(m, x), tx = t(x); return { x, lo: tx + e.lo, hi: tx + e.hi, overall: e.d.overall }; }).sort((a, b) => a.lo - b.lo);
    const side = ms[0].inlet === 'L' ? 1 : -1, ce = cabEnds(list.length);
    const lo = list[0].lo - (side < 0 ? ce.inlet : ce.far), hi = Math.max(...list.map(q => q.hi)) + (side > 0 ? ce.inlet : ce.far);
    const L = HG.round(list.reduce((s, q) => s + q.overall, 0) + CAB_GAP * (list.length - 1) + ce.inlet + ce.far, 4);   // qoida bo'yicha
    const type = ms[0].cabinet, D = type === 'outer' ? 0.14 : 0.12;   // chuqurlik — devor yuzasidan (3D modul bilan bir xil)
    const top = Math.max(...ms.map(x => manFrame(x).z + KOL.zS + KOL.flowTop));
    const wall = [o[0] + F.n[0] * KOL.railY, o[1] + F.n[1] * KOL.railY];   // devor yuzasi chizig'idagi nuqta
    return { key: ms[0].level + '|' + (ms[0].cabGroup || ms[0].id), group: ms[0].cabGroup || null, ids: list.map(q => q.x.id), level: ms[0].level, u: F.u, n: F.n, o, lo, hi, L, Ldraw: HG.round(hi - lo, 4), D, H: HG.round(top + 0.05, 3), type, wall, shared: list.length > 1, side, endIn: ce.inlet };
  }
  function cabinets(m, lid) { const seen = new Set(), out = []; m.manifolds.forEach(x => { if (lid && x.level !== lid) return; const c = cabinetOf(m, x); if (c && !seen.has(c.key)) { seen.add(c.key); out.push(c); } }); return out; }
  function loopPorts(loop) {
    const z = SCREED_Z;
    return [{ id: loop.id + '.s', owner: loop.id, role: 'supply', dn: 16, pos: [loop.entry[0], loop.entry[1], z] },
      { id: loop.id + '.r', owner: loop.id, role: 'return', dn: 16, pos: [loop.exit[0], loop.exit[1], z] }];
  }
  /* egasi uchun portlarni qayta yaratish */
  function regenPorts(m, owner) {
    const c = collOf(m, owner.id); let np = null;
    if (c === 'radiators') np = radPorts(m, owner); else if (c === 'manifolds') np = manPorts(m, owner); else if (c === 'ufhLoops') np = loopPorts(owner);
    if (!np) return;
    const cur = m.ports.filter(p => p.owner === owner.id);
    if (cur.length === np.length && np.every(q => { const c = cur.find(p => p.id === q.id); return c && c.role === q.role && c.pos.every((v, i) => Math.abs(v - q.pos[i]) < 1e-6); })) return;   // o'zgarmagan
    const keep = m.ports.filter(p => p.owner !== owner.id);
    m.ports.length = 0; keep.forEach(p => m.ports.push(p)); np.forEach(p => m.ports.push(p));
    touch(m);
  }
  function portPos(m, id) { const p = ix(m).port.get(id); return p ? p.pos : null; }
  function isFlex(mat) { return FLEX.test(mat || ''); }
  function runLevel(m, run) { return levelOf(m, run); }
  function runLen(run) { return HG.plen(run.points || []); }
  const loopsOfZone = (m, zid) => m.ufhLoops.filter(l => l.zone === zid);
  function roomAt(m, lid, p) { return m.rooms.find(r => r.level === lid && HG.pip(p, r.polygon)) || null; }
  return { SCHEMA, COLL, SCREED_Z, XPS_Z, MAX_OUT, layZ, pipeOD, isoWall, KOL, kollektorDims, kollektorPortsLocal, KOL_Y0, WALL_OFF, CAB_GAP, CAB_END, CAB_STEP, cabEnds, manKol, manDims, manExtent, manToWorld, cabMembers, cabinetOf, manSpan, empty, index, ix, touch, get, collOf, uid, levelNo, elev, levelOf, radDims, radFrame, radPorts, HBLOCK_DZ, manFrame, manPorts, manOutlets, loopPorts, regenPorts, portPos, isFlex, loopsOfZone, roomAt, roomInsideDir };
})();

/* ---------- _avto_bends.js (UMD) — ichki nusxa: global HvacBends chiqmaydi ---------- */
const HvacBends = (function () { const module = undefined, exports = undefined, self = {}; // eslint-disable-line no-unused-vars
/* =====================================================================================================
   HVAC PRO — egilish moduli (hvac-bends.js) · 28.09.2026
   Manba: Cowork prototipi (hvac-pro/prototip-cowork/src/18-cross.js, 21-plan.js). opts.compat = 'cowork' — aynan Cowork natijasi.
   Cowork dan farqi (sinovda va tekshiruvda topilgan):
     a) stoyak yonidagi kesishish egilish ichida qoladi (ochiq uch);
     b) orasi aynan 0,30 m bo'lgan guruhlar bitta egilish (gapEps);
     c) 0,5 m to'r chizig'iga tushgan kesishish yo'qolmaydi, gorizontal × vertikal nuqta aniq;
     d) ko'tarilish ikkala truba diametridan: (OD ust + OD ost) / 2 + oraliq (izolyatsiya OD ichida);
     e) ikki qavat (ostidagi truba ham shu joyda ko'tarilgan): tartibda jarima, joy bo'lsa egilish ikkiga bo'linadi,
        qolgani belgilanadi (stacked) va ustidagi uning ustidan o'tadigan balandlikda olinadi;
     f) qo'lda tanlash — juftlar tartibiga shart: shu ikki juft qayerda kesishsa ham tanlangan truba ustida (Q5),
        kalitdagi id lar bo'yicha, geometriya o'zgarsa ham saqlanadi.
   Sinov: node test-hvac-bends.js. Modelga bog'liq emas: kirish va natija oddiy massivlar.
   Brauzerda `window.HvacBends`, Node da `require()`.

   Nima qiladi (egasining 26–28.09.2026 qarorlari):
   1) Bir tekislikdagi (XPS, styajka) trubalar kesishishini topadi. Turli tekislikdagi trubalar kesishmaydi.
   2) Har kesishishda ikki trubadan bittasi ko'tariladi. Eng kam egilish: trubalar ortogonal bo'lgani uchun
      bu ikki bo'lakli graf — eng kichik qoplama (König teoremasi) maksimal oqim bilan aniq topiladi.
      Kontur hech qachon ko'tarilmaydi. Qattiq truba (PPR) — obvod (ko'prik fitingi), egiluvchan — egilish.
   3) Bir trubaning bitta to'g'ri bo'lagidagi ketma-ket kesishishlari (orasi ≤ gap) — BITTA egilish:
      truba tutam oldida bir marta ko'tariladi, hammasining ustidan o'tadi, oxirida tushadi.
      Burchakdan keyin ham ko'tarilgan holda davom etsa (orasi ≤ gap) — yana o'sha egilish.
   4) Yotqizish tartibi ziddiyatsiz: ustidan o'tadigan juft keyin yotqiziladi va hech bir juftlar jufti
      bir-birining ustidan navbatma-navbat o'tmaydi. Tartib — Eades usuli + juftlarni ko'chirib yaxshilash.
   5) Rejada chizish (tutam ustidan bitta «ko'prik»), 3D uchun ko'tarilgan nuqtalar, aksonometriya uchun SVG yo'l.

   Kirish (solve):
     levels: [{ id: 'L1', elev: 0 }, { id: 'L2', elev: 3 }]         — qavat poli balandligi (m)
     planes: [{ name: 'xps', z: -0.02 }, { name: 'screed', z: 0.03 }] — tekislik balandligi qavat polidan (m)
     pipes:  [{ id, kind, flexible, od, unit, tree, points: [[x, y, z], ...] }]
       id       — truba (run) yoki kontur id si
       kind     — 'loop' (issiq pol konturi) yoki boshqa ('lead', 'rad', 'feed', ...)
       flexible — true: PEX, PE-RT, metallopolimer (egiladi); false: PPR, po'lat (obvod kerak)
       od       — tashqi diametr, m, izolyatsiya bilan (masalan 16 + 2 × 6 mm = 0.028)
       unit     — yotqizish birligi (juft): bir vaqtda tortiladigan borish + qaytish. Berilmasa: id dan «-s»/«-r» olib tashlanadi
       tree     — yotqizish guruhi (kollektor, 'rad', 'feed'). Qadamlar shu bo'yicha birlashtiriladi
       points   — nuqtalar, z — ABSOLYUT balandlik (levels[].elev bilan bir hisobda)
     opts: { gap: 0.3, gapEps: 1e-9, margin: 0.07, switchPenalty: 0.25, stack: 1, clear: 0.004, zTol: 0.015,
             stack  — ikki qavat kesishish uchun jarima (tartib tanlashda);
             only   — ['L1'] faqat shu qavatlar hisoblanadi (tahrirdan keyin tez qayta hisob);
             compat — 'cowork': Cowork prototipi natijasi aynan (a–f tuzatishlarisiz);
             lock   — { 'idA|idB@x,y': overId } foydalanuvchi tanlovi (f) }

   Natija:
     crossings: [{ id, key, level, plane, a, b, pos: [x, y], over, method: 'bend'|'bridge', s, seg, g, sA, sB, stacked?, locked?, follows? }]
       over — ko'tariladigan truba; s — shu truba bo'ylab joyi (2D, nuqtalar ro'yxati bo'yicha); seg — bo'lak raqami; g — egilish guruhi;
       sA / sB — a va b trubalar bo'ylab joyi; stacked — ostidagi truba ham shu joyda ko'tarilgan (ikki qavat);
       locked — foydalanuvchi aynan shu kesishishni tanlagan; follows — shu tanlov (kalit) tufayli
     humps: [{ g, level, plane, pipe, n, method, s0, s1, open0, open1, path: [[x, y], ...], a, b, dz, z, zb, under: [ids], xs: [crossing ids], stacked }]
       s0..s1 — trubaning ko'tarilgan qismi (2D uzunlik bo'yicha), path — shu qismning 2D chizig'i, dz — ko'tarilish (m),
       z / zb — tekislik balandligi (qavatga nisbatan / absolyut), open0 / open1 — shu uchida stoyak: qiyalik yo'q,
       stacked — shu egilishdagi ikki qavat kesishishlar soni
     sequence: { [levelId]: { steps: [{ tree, units: [...] }], cyclic: [...] } }
     stats: { crossings, humps, humpsByLevel, stacked }
   ===================================================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HvacBends = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEF = { gap: 0.3, gapEps: 1e-9, margin: 0.07, switchPenalty: 0.25, stack: 1, clear: 0.004, zTol: 0.015, cell: 0.5 };

  /* ---------- geometriya ---------- */
  const d2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const r3 = v => Math.round(v * 1000) / 1000;
  const r2 = v => Math.round(v * 100) / 100;
  function segX(a, b, c, d) {                 // to'g'ri kesishish (uchlari tegishi hisoblanmaydi)
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
    const den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) return null;
    return { p: [a[0] + t * rx, a[1] + t * ry], t, u };
  }
  function ptSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    let t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    return { d: Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]), t };
  }
  function simplify2(pts) {                   // takror va bir chiziqdagi nuqtalarni olib tashlash (2D)
    const out = [];
    for (const p of pts) {
      if (out.length && d2(out[out.length - 1], p) < 1e-6) continue;
      if (out.length >= 2) {
        const a = out[out.length - 2], b = out[out.length - 1];
        const cr = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        if (Math.abs(cr) < 1e-6 * Math.max(1, d2(a, b) + d2(b, p)) && ((b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1])) > 0) { out[out.length - 1] = p; continue; }
      }
      out.push(p);
    }
    return out;
  }
  const cumOf = pts => { const c = [0]; for (let i = 0; i + 1 < pts.length; i++) c.push(c[i] + d2(pts[i], pts[i + 1])); return c; };
  const unitOf = p => p.unit || String(p.id).replace(/-[sr]$/, '');
  const unitKey = p => (p.kind === 'loop' ? 'loop:' + p.id : unitOf(p));

  /* trubaning shu qavat va tekislikdagi bo'laklari */
  function planeSegs(p, elev, pz, tol) {
    const P = p.points, segs = [], idx = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1];
      if (Math.abs((a[2] || 0) - elev - pz) < tol && Math.abs((b[2] || 0) - elev - pz) < tol && d2(a, b) > 1e-4) { segs.push([a, b]); idx.push(i); }
    }
    return { segs, idx };
  }

  /* egilish narxi: kontur ko'tarilmaydi; qattiq truba — obvod fitingi; egiluvchan — 1 (ingichkasi biroz arzon) */
  function weight(p) { if (p.kind === 'loop') return 1e6; if (!p.flexible) return 4; return 1 + (p.od || 0.016) * 4; }

  /* ---------- eng kichik vaznli qoplama (ikki bo'lakli graf: gorizontal ↔ vertikal) — minimal kesim (Dinic) ---------- */
  function cover(nodes, raw) {
    const N = nodes.length + 2, S = N - 2, T = N - 1;
    const head = new Int32Array(N).fill(-1), to = [], cap = [], nxt = [];
    const add = (u, v, c) => { to.push(v); cap.push(c); nxt.push(head[u]); head[u] = to.length - 1; to.push(u); cap.push(0); nxt.push(head[v]); head[v] = to.length - 1; };
    const INF = 1e12, pairSeen = new Set(), odd = [];
    nodes.forEach((nd, i) => { if (nd.H) add(S, i, nd.w); else add(i, T, nd.w); });
    for (const r of raw) {
      const a = nodes[r.nA], b = nodes[r.nB];
      if (a.H === b.H) { odd.push(r); continue; }
      const h = a.H ? r.nA : r.nB, v = a.H ? r.nB : r.nA, k = h + ',' + v;
      if (pairSeen.has(k)) continue; pairSeen.add(k); add(h, v, INF);
    }
    const level = new Int32Array(N), it = new Int32Array(N);
    const bfs = () => { level.fill(-1); level[S] = 0; const q = [S]; for (let qi = 0; qi < q.length; qi++) { const u = q[qi]; for (let e = head[u]; e >= 0; e = nxt[e]) if (cap[e] > 1e-9 && level[to[e]] < 0) { level[to[e]] = level[u] + 1; q.push(to[e]); } } return level[T] >= 0; };
    const dfs = (u, f) => { if (u === T) return f; for (; it[u] >= 0; it[u] = nxt[it[u]]) { const e = it[u], v = to[e]; if (cap[e] > 1e-9 && level[v] === level[u] + 1) { const d = dfs(v, Math.min(f, cap[e])); if (d > 0) { cap[e] -= d; cap[e ^ 1] += d; return d; } } } return 0; };
    let guard = 0;
    while (bfs() && guard++ < 10000) { for (let i = 0; i < N; i++) it[i] = head[i]; while (dfs(S, INF) > 0) { /* oqim */ } }
    const R = new Uint8Array(N); { const q = [S]; R[S] = 1; for (let qi = 0; qi < q.length; qi++) { const u = q[qi]; for (let e = head[u]; e >= 0; e = nxt[e]) if (cap[e] > 1e-9 && !R[to[e]]) { R[to[e]] = 1; q.push(to[e]); } } }
    const cov = nodes.map((nd, i) => nd.H ? !R[i] : !!R[i]);
    for (const r of odd) if (!cov[r.nA] && !cov[r.nB]) cov[nodes[r.nA].w <= nodes[r.nB].w ? r.nA : r.nB] = true;
    return cov;
  }

  /* ---------- yotqizish tartibi va kim ustidan o'tishi (r.o = 'A' | 'B') ----------
     cons — foydalanuvchi tanlovi: [ustidagi birlik, ostidagi birlik] (ustidagi keyin yotqiziladi).
     stack — ostidagi truba ham shu joyda ko'tarilgan bo'lsa (ikki qavat) — jarima. */
  function order(planes, opts, lockPairs) {
    const U = new Map(), uName = [], uLoop = [], uTree = [];
    const uid = p => { const k = unitKey(p); if (!U.has(k)) { U.set(k, uName.length); uName.push(k); uLoop.push(p.kind === 'loop'); uTree.push(p.kind === 'loop' ? 'loop' : (p.tree || p.kind || '')); } return U.get(k); };
    const X = []; let off = 0; const W = [];
    for (const P of planes) {
      for (const nd of P.nodes) W.push(nd.w);
      for (const r of P.raw) X.push({ r, gA: off + r.nA, gB: off + r.nB, uA: uid(P.pipes[r.pa]), uB: uid(P.pipes[r.pb]) });
      P._off = off; off += P.nodes.length;
    }
    const NN = off, NU = uName.length, NX = X.length;
    const cons = [];
    for (const lp of lockPairs || []) { const o = U.get(lp.overKey), u = U.get(lp.underKey); if (o != null && u != null && o !== u && !uLoop[o]) cons.push([o, u]); }
    // 1) erkin eng kichik qoplama — boshlang'ich yo'nalishlar
    const cov = new Uint8Array(NN);
    for (const P of planes) cover(P.nodes, P.raw).forEach((v, i) => { if (v) cov[P._off + i] = 1; });
    // 2) Eades: juftlar grafi (ostidagi → ustidagi); foydalanuvchi tanlovi — og'ir qirra
    const out = Array.from({ length: NU }, () => new Map()), inn = Array.from({ length: NU }, () => new Map());
    const edge = (u, o, w) => { out[u].set(o, (out[u].get(o) || 0) + w); inn[o].set(u, (inn[o].get(u) || 0) + w); };
    for (const x of X) {
      if (x.uA === x.uB) continue;
      const aOver = cov[x.gA] && (!cov[x.gB] || W[x.gA] <= W[x.gB]);
      edge(aOver ? x.uB : x.uA, aOver ? x.uA : x.uB, 1);
    }
    for (const [o, u] of cons) edge(u, o, 1e3);
    const alive = new Set(); for (let i = 0; i < NU; i++) if (!uLoop[i]) alive.add(i);
    const deg = (n, M) => { let s = 0; for (const [x, w] of M[n]) if (alive.has(x)) s += w; return s; };
    const s1 = [], s2 = [];
    while (alive.size) {
      let ch = true;
      while (ch) {
        ch = false;
        for (const n of [...alive]) if (deg(n, out) === 0) { s2.unshift(n); alive.delete(n); ch = true; }
        for (const n of [...alive]) if (deg(n, inn) === 0) { s1.push(n); alive.delete(n); ch = true; }
      }
      if (!alive.size) break;
      let best = -1, bv = -Infinity; for (const n of alive) { const v = deg(n, out) - deg(n, inn); if (v > bv) { bv = v; best = n; } }
      s1.push(best); alive.delete(best);
    }
    let ord = s1.concat(s2);
    // 3) baholash: tartib bo'yicha yo'nalish; bitta juft ichidagi kesishish — faol tugunga
    const pos = new Int32Array(NU), act = new Uint8Array(NN), ori = new Uint8Array(NX);
    const evalOrd = (o, apply) => {
      for (let i = 0; i < NU; i++) pos[i] = uLoop[i] ? -1 : 0;
      o.forEach((u, i) => { pos[u] = i + 1; });
      act.fill(0);
      for (let i = 0; i < NX; i++) { const x = X[i]; if (x.uA === x.uB) continue; const aOver = pos[x.uA] > pos[x.uB]; ori[i] = aOver ? 1 : 0; act[aOver ? x.gA : x.gB] = 1; }
      for (let i = 0; i < NX; i++) { const x = X[i]; if (x.uA !== x.uB) continue; let aOver; if (act[x.gA] || act[x.gB]) aOver = !!act[x.gA]; else { aOver = W[x.gA] <= W[x.gB]; act[aOver ? x.gA : x.gB] = 1; } ori[i] = aOver ? 1 : 0; }
      if (apply) for (let i = 0; i < NX; i++) X[i].r.o = ori[i] ? 'A' : 'B';
      let c = 0; for (let i = 0; i < NN; i++) if (act[i]) c += W[i];
      for (let i = 1; i < o.length; i++) if (uTree[o[i]] !== uTree[o[i - 1]]) c += opts.switchPenalty;   // guruh almashishi — kichik jarima
      if (opts.stack) { let st = 0; for (let i = 0; i < NX; i++) if (act[ori[i] ? X[i].gB : X[i].gA]) st++; c += opts.stack * st; }   // ostidagi ham ko'tarilgan
      for (const [a, b] of cons) if (pos[a] <= pos[b]) c += 1e5;                                        // foydalanuvchi tanlovi buzilmaydi
      return c;
    };
    // 4) yaxshilash: har juftni u kesishadigan juftlar oldi/keyiniga ko'chirib ko'rish
    const nb = Array.from({ length: NU }, () => new Set());
    for (const x of X) if (x.uA !== x.uB) { nb[x.uA].add(x.uB); nb[x.uB].add(x.uA); }
    let best = evalOrd(ord, false);
    for (let pass = 0; pass < 6; pass++) {
      let improved = false;
      for (let i = 0; i < ord.length; i++) {
        const u = ord[i], rest = ord.slice(0, i).concat(ord.slice(i + 1));
        const cand = new Set([0, rest.length]); rest.forEach((v, j) => { if (nb[u].has(v)) { cand.add(j); cand.add(j + 1); } });
        let bj = i, bc = best;
        for (const j of cand) { if (j === i) continue; const t = rest.slice(0, j).concat([u], rest.slice(j)); const c = evalOrd(t, false); if (c < bc - 1e-9) { bc = c; bj = j; } }
        if (bj !== i) { ord = rest.slice(0, bj).concat([u], rest.slice(bj)); best = bc; improved = true; }
      }
      if (!improved) break;
    }
    evalOrd(ord, true);
    return ord.map(i => uName[i]);
  }

  /* ---------- asosiy hisob ---------- */
  function solve(input) {
    const opts = Object.assign({}, DEF, input.opts || {});
    const compat = opts.compat === 'cowork';
    if (compat) { opts.gapEps = 0; opts.stack = 0; }
    const levels = input.levels || [{ id: 'L1', elev: 0 }];
    const only = opts.only ? new Set(opts.only) : null;
    const planeDefs = input.planes || [{ name: 'xps', z: -0.02 }, { name: 'screed', z: 0.03 }];
    const pipesAll = input.pipes || [];
    const byId = new Map(pipesAll.map(p => [p.id, p]));
    for (const p of pipesAll) p._cum = cumOf(p.points);
    // foydalanuvchi tanlovi: kalit «idA|idB@x,y» → ustidagi truba. Juftlar tartibi izchil (Q5): shu ikki birlik
    // qayerda kesishsa ham tanlangan truba ustidan o'tadi. Kalitdagi id lar geometriya o'zgarsa ham saqlanadi.
    const lockPairs = [];
    for (const [key, ov] of Object.entries(opts.lock || {})) {
      const ids = String(key).split('@')[0].split('|'); if (ids.length !== 2 || !ids.includes(ov)) continue;
      const O = byId.get(ov), Un = byId.get(ids[0] === ov ? ids[1] : ids[0]); if (!O || !Un || O.kind === 'loop') continue;
      lockPairs.push({ key, over: O.id, under: Un.id, overKey: unitKey(O), underKey: unitKey(Un) });
    }
    const crossings = [], gCount = {}, orders = {};
    for (const L of levels) {
      if (only && !only.has(L.id)) continue;
      const planes = [];
      for (const pd of planeDefs) {
        const pipes = [];
        for (const p of pipesAll) { const ps = planeSegs(p, L.elev, pd.z, opts.zTol); if (ps.segs.length) pipes.push(Object.assign(Object.create(p), { segs: ps.segs, idx: ps.idx, cum: p._cum, src: p })); }
        if (pipes.length < 2) continue;
        // gorizontal, vertikal va qiya bo'laklar alohida xeshda — faqat kesishishi mumkin bo'lgan juftlar
        const cell = opts.cell, HC = new Map(), VC = new Map(), OC = new Map();
        pipes.forEach((p, pi) => p.segs.forEach((sg, si) => {
          const o = Math.abs(sg[0][1] - sg[1][1]) < 1e-9 ? HC : Math.abs(sg[0][0] - sg[1][0]) < 1e-9 ? VC : OC;
          const bb = [Math.min(sg[0][0], sg[1][0]), Math.min(sg[0][1], sg[1][1]), Math.max(sg[0][0], sg[1][0]), Math.max(sg[0][1], sg[1][1])];
          for (let x = Math.floor(bb[0] / cell); x <= Math.floor(bb[2] / cell); x++) for (let y = Math.floor(bb[1] / cell); y <= Math.floor(bb[3] / cell); y++) {
            const k = x * 100003 + y; const a = o.get(k); if (a) a.push(pi, si); else o.set(k, [pi, si]);
          }
        }));
        const raw = [], seen = new Set();
        const test = (k, pa, sa, pb, sb) => {
          if (pa === pb) return;
          const A = pipes[pa], B = pipes[pb];
          if (A.kind === 'loop' && B.kind === 'loop') return;
          if (!compat) { const key = pa < pb ? pa + ':' + sa + '|' + pb + ':' + sb : pb + ':' + sb + '|' + pa + ':' + sa; if (seen.has(key)) return; seen.add(key); }
          const a0 = A.segs[sa][0], a1 = A.segs[sa][1], b0 = B.segs[sb][0], b1 = B.segs[sb][1];
          const x = segX(a0, a1, b0, b1); if (!x) return;
          let p = x.p;
          if (compat) { if (Math.floor(p[0] / cell) * 100003 + Math.floor(p[1] / cell) !== k) return; }   // Cowork: nuqta faqat bitta katakda
          else if (a0[1] === a1[1] && b0[0] === b1[0]) p = [b0[0], a0[1]];                                  // gorizontal × vertikal — aniq nuqta
          else if (a0[0] === a1[0] && b0[1] === b1[1]) p = [a0[0], b0[1]];
          const sA = A.cum[A.idx[sa]] + x.t * d2(a0, a1), sB = B.cum[B.idx[sb]] + x.u * d2(b0, b1);
          raw.push({ pa, sa, pb, sb, p, sA, sB });
        };
        const cross2 = (k, P, Q) => { for (let i = 0; i < P.length; i += 2) for (let j = 0; j < Q.length; j += 2) test(k, P[i], P[i + 1], Q[j], Q[j + 1]); };
        for (const [k, hs] of HC) { const vs = VC.get(k); if (vs) cross2(k, hs, vs); }
        for (const [k, os] of OC) {
          const hs = HC.get(k), vs = VC.get(k);
          if (hs) cross2(k, os, hs); if (vs) cross2(k, os, vs);
          for (let i = 0; i < os.length; i += 2) for (let j = i + 2; j < os.length; j += 2) test(k, os[i], os[i + 1], os[j], os[j + 1]);
        }
        if (!raw.length) continue;
        // egilish nomzodlari: truba + bo'lak + ketma-ket kesishishlar (orasi ≤ gap)
        const bySeg = new Map();
        raw.forEach((r, ci) => { for (const [pi, si, s, side] of [[r.pa, r.sa, r.sA, 'A'], [r.pb, r.sb, r.sB, 'B']]) { const k = pi + ':' + si; (bySeg.get(k) || bySeg.set(k, []).get(k)).push({ s, ci, side }); } });
        const nodes = [];
        for (const [k, arr] of bySeg) {
          const [pi, si] = k.split(':').map(Number); const p = pipes[pi];
          arr.sort((a, b) => a.s - b.s);
          const sg = p.segs[si], H = Math.abs(sg[0][1] - sg[1][1]) <= Math.abs(sg[0][0] - sg[1][0]);
          let cur = null;
          for (const e of arr) {
            if (!cur || e.s - cur.s1 > opts.gap + opts.gapEps) { cur = { pi, si, s0: e.s, s1: e.s, cs: [], H, w: weight(p) }; nodes.push(cur); }
            cur.s1 = e.s; cur.cs.push(e.ci); raw[e.ci]['n' + e.side] = nodes.length - 1;
          }
        }
        planes.push({ plane: pd.name, pz: pd.z, pipes, raw, nodes });
      }
      if (!planes.length) continue;
      orders[L.id] = order(planes, opts, lockPairs);
      for (const { plane, pipes, raw, nodes } of planes) {
        const assigned = nodes.map(() => []);
        raw.forEach((r, ci) => assigned[r.o === 'A' ? r.nA : r.nB].push(ci));
        // guruhlar: ko'tarilgan nomzod — bitta egilish; bitta trubada burchakdan keyin davom etsa — qo'shiladi
        const grp = nodes.map((_, i) => i); const gf = i => (grp[i] === i ? i : (grp[i] = gf(grp[i])));
        const byPipe = new Map(); nodes.forEach((nd, i) => { if (!assigned[i].length) return; (byPipe.get(nd.pi) || byPipe.set(nd.pi, []).get(nd.pi)).push(i); });
        for (const [pi, arr] of byPipe) {
          const p = pipes[pi]; arr.sort((a, b) => nodes[a].s0 - nodes[b].s0);
          for (let q = 0; q + 1 < arr.length; q++) {
            const A = nodes[arr[q]], B = nodes[arr[q + 1]];
            if (A.si === B.si || B.s0 - A.s1 > opts.gap + opts.gapEps) continue;
            let contig = true; for (let t = A.si; t < B.si; t++) if (p.idx[t + 1] !== p.idx[t] + 1) contig = false;
            if (contig) grp[gf(arr[q + 1])] = gf(arr[q]);
          }
        }
        const gName = new Map();
        raw.forEach(r => {
          const ni = r.o === 'A' ? r.nA : r.nB, root = gf(ni);
          if (!gName.has(root)) { gCount[L.id] = (gCount[L.id] || 0) + 1; gName.set(root, L.id + '.' + gCount[L.id]); }
          const oi = r.o === 'A' ? r.pa : r.pb, os = r.o === 'A' ? r.sa : r.sb;
          const A = pipes[r.pa], B = pipes[r.pb], O = pipes[oi];
          crossings.push({ id: '', key: [A.id, B.id].sort().join('|') + '@' + r2(r.p[0]) + ',' + r2(r.p[1]), level: L.id, plane, a: A.id, b: B.id,
            pos: [r3(r.p[0]), r3(r.p[1])], over: O.id, method: O.flexible ? 'bend' : 'bridge', s: r3(r.o === 'A' ? r.sA : r.sB), seg: O.idx[os], g: gName.get(root),
            sA: r3(r.sA), sB: r3(r.sB) });
        });
      }
    }
    crossings.forEach((c, i) => { c.id = 'X' + (i + 1); });
    // foydalanuvchi tanlovi: aynan tanlangan kesishish — locked, shu ikki birlikning boshqa kesishishlari — follows
    if (lockPairs.length) {
      const pairKey = (a, b) => { const A = byId.get(a), B = byId.get(b); return [unitKey(A), unitKey(B)].sort().join('~'); };
      const lpBy = new Map(lockPairs.map(lp => [[lp.overKey, lp.underKey].sort().join('~'), lp]));
      for (const c of crossings) { const lp = lpBy.get(pairKey(c.a, c.b)); if (!lp) continue; if (c.key === lp.key) c.locked = true; else c.follows = lp.key; }
    }
    const humps = buildHumps(crossings, byId, levels, planeDefs, opts);
    const sequence = {}; for (const L of levels) { if (only && !only.has(L.id)) continue; const sq = layOrder(crossings, byId, L.id); if (sq.steps.length) sequence[L.id] = sq; }
    const humpsByLevel = {}; for (const h of humps) humpsByLevel[h.level] = (humpsByLevel[h.level] || 0) + 1;
    const stacked = crossings.filter(c => c.stacked).length;
    for (const p of pipesAll) delete p._cum;
    return { crossings, humps, sequence, orders, stats: { crossings: crossings.length, humps: humps.length, humpsByLevel, stacked } };
  }

  /* ---------- egilishlar (har guruh — bitta truba bitta joyda tutam(lar) ustidan) ---------- */
  function buildHumps(crossings, byId, levels, planeDefs, opts) {
    const compat = opts.compat === 'cowork';
    const byG = new Map();
    crossings.forEach(c => { const k = c.level + '|' + c.g; (byG.get(k) || byG.set(k, []).get(k)).push(c); });
    const elevOf = id => (levels.find(l => l.id === id) || { elev: 0 }).elev;
    // truba ostida qoladigan joylar (shu truba boshqasining ostidan o'tadi): egilish bu joyni qoplamasligi kerak
    const underBy = new Map();
    if (!compat) for (const c of crossings) { const un = c.a === c.over ? c.b : c.a; (underBy.get(un) || underBy.set(un, []).get(un)).push({ s: c.a === un ? c.sA : c.sB, c }); }
    const SPLIT = opts.margin + 0.05;
    const groups = [];
    for (const [, arr0] of byG) {
      const pid = arr0[0].over, unders = (underBy.get(pid) || []).filter(e => e.c.level === arr0[0].level && e.c.plane === arr0[0].plane);
      if (!unders.length) { groups.push(arr0); continue; }
      // ostidan o'tish joyi egilish ichida bo'lsa va ikki tomonida tushib-chiqishga joy bo'lsa (≥ margin + 5 sm) — egilish ikkiga bo'linadi
      const arr = arr0.slice().sort((a, b) => a.s - b.s); let cur = [arr[0]], k = 0;
      for (let q = 1; q < arr.length; q++) {
        const a = arr[q - 1].s, b = arr[q].s, mid = unders.filter(e => e.s > a && e.s < b);
        if (mid.length && Math.min(...mid.map(e => e.s)) - a >= SPLIT && b - Math.max(...mid.map(e => e.s)) >= SPLIT) {
          groups.push(cur); cur = []; k++; for (const c of arr.slice(q)) c.g = arr0[0].g + String.fromCharCode(96 + k + 1);
        }
        cur.push(arr[q]);
      }
      groups.push(cur);
    }
    const all = [];
    for (const arr of groups) {
      const p = byId.get(arr[0].over); if (!p || p.kind === 'loop') continue;
      const P = p.points; if (P.length < 2) continue;
      const cum = cumOf(P);
      let sMin = Infinity, sMax = -Infinity; for (const c of arr) { sMin = Math.min(sMin, c.s); sMax = Math.max(sMax, c.s); }
      let i0 = Math.max(0, Math.min(P.length - 2, arr[0].seg != null ? arr[0].seg : 0));
      if (!(cum[i0] - 1e-6 <= arr[0].s && arr[0].s <= cum[i0 + 1] + 1e-6)) { i0 = 0; while (i0 + 2 < P.length && cum[i0 + 1] < arr[0].s) i0++; }
      const z0 = P[i0][2] || 0;
      const flat = i => Math.abs((P[i][2] || 0) - z0) < 0.012 && Math.abs((P[i + 1][2] || 0) - z0) < 0.012 && d2(P[i], P[i + 1]) > 1e-6;
      let lo = i0, hi = i0; while (lo > 0 && flat(lo - 1)) lo--; while (hi + 2 < P.length && flat(hi + 1)) hi++;
      const span = cum[hi + 1] - cum[lo], edge = Math.min(0.02, span / 4);
      const sLo = cum[lo] + edge, sHi = cum[hi + 1] - edge;
      let s0 = Math.max(sLo, sMin - opts.margin), s1 = Math.min(sHi, sMax + opts.margin);
      if (s1 - s0 < 0.02) { s0 = Math.max(sLo, sMin - 0.01); s1 = Math.min(sHi, sMax + 0.01); }
      if (!compat) {   // chetdagi zaxirada boshqa truba shu trubaning ustidan o'tsa — ko'tarilish undan keyin boshlanadi (qiyaroq)
        for (const e of underBy.get(p.id) || []) {
          if (e.c.level !== arr[0].level || e.c.plane !== arr[0].plane) continue;
          if (e.s > s0 && e.s < sMin && sMin - e.s >= 0.06) s0 = e.s + 0.01;     // qiyalik (≤ 5 sm) birinchi kesishishgacha tugaydi
          if (e.s < s1 && e.s > sMax && e.s - sMax >= 0.06) s1 = e.s - 0.01;
        }
      }
      // tekis qism chetida truba yuqoriga ketsa (kollektor, radiator yoki konturga stoyak) va kesishishgacha tushib, qayta
      // ko'tarilishga joy bo'lmasa — truba stoyakdan pastga faqat dz gacha tushadi va tekis davom etadi (ochiq uch, qiyalik yo'q)
      const up = (i, j) => (P[i][2] || 0) > z0 + 0.012 && d2(P[i], P[j]) < 1e-6;
      let open0 = false, open1 = false;
      if (lo > 0 && up(lo - 1, lo) && sMin - cum[lo] < opts.margin + edge + 0.05) { s0 = cum[lo]; open0 = true; }
      else if (s0 > sMin) s0 = Math.max(cum[lo], sMin - 0.01);
      if (hi + 2 < P.length && up(hi + 2, hi + 1) && cum[hi + 1] - sMax < opts.margin + edge + 0.05) { s1 = cum[hi + 1]; open1 = true; }
      else if (s1 < sMax) s1 = Math.min(cum[hi + 1], sMax + 0.01);
      if (s1 <= s0) continue;
      const at = s => { let i = lo; while (i < hi && cum[i + 1] < s) i++; const Lg = cum[i + 1] - cum[i] || 1; const t = Math.max(0, Math.min(1, (s - cum[i]) / Lg)); return { i, p: [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t] }; };
      const A = at(s0), B = at(s1);
      const path = [A.p]; for (let i = A.i + 1; i <= B.i; i++) path.push([P[i][0], P[i][1]]); path.push(B.p);
      const under = [...new Set(arr.map(c => (c.a === p.id ? c.b : c.a)))];
      // ko'tarilish: ikki truba o'qlari orasi ≥ (ustidagi OD + ostidagi OD) / 2 + oraliq (izolyatsiya OD ichida).
      // Cowork mosligi (compat): ostidagi eng katta OD + oraliq.
      const odOf = id => (byId.get(id) || {}).od || 0.016;
      const dz = opts.compat === 'cowork' ? Math.max(0.016, ...under.map(odOf)) + opts.clear
        : Math.max(...under.map(id => (odOf(p.id) + odOf(id)) / 2)) + opts.clear;
      all.push({ g: arr[0].g, level: arr[0].level, plane: arr[0].plane, pipe: p.id, n: arr.length, method: arr.some(c => c.method === 'bridge') ? 'bridge' : 'bend',
        s0, s1, open0, open1, path: simplify2(path), a: A.p, b: B.p, dz, z: z0 - elevOf(arr[0].level), zb: z0, under, xs: arr.map(c => c.id), stacked: 0 });
    }
    if (opts.compat === 'cowork') return all;
    // ikki qavat: ostidagi truba ham shu joyda ko'tarilgan bo'lsa, ustidagi uning ustidan o'tadi (dz qo'shiladi)
    const xs = new Map(crossings.map(c => [c.id, c])), hBy = new Map();
    for (const h of all) (hBy.get(h.pipe) || hBy.set(h.pipe, []).get(h.pipe)).push(h);
    const onPath = (q, P) => { for (let i = 0; i + 1 < P.length; i++) if (ptSeg(q, P[i], P[i + 1]).d < 0.002) return true; return false; };
    const raisedAt = (id, c) => (hBy.get(id) || []).find(h => h.level === c.level && h.plane === c.plane && onPath(c.pos, h.path));
    for (let it = 0; it < 3; it++) {
      let changed = false;
      for (const h of all) {
        let st = 0;
        for (const id of h.xs) {
          const c = xs.get(id), un = c.a === h.pipe ? c.b : c.a, hu = raisedAt(un, c); if (!hu) continue;
          st++; c.stacked = true;
          const need = hu.dz + ((byId.get(h.pipe) || {}).od || 0.016) / 2 + ((byId.get(un) || {}).od || 0.016) / 2 + opts.clear;
          if (need > h.dz + 1e-9) { h.dz = need; changed = true; }
        }
        h.stacked = st;
      }
      if (!changed) break;
    }
    return all;
  }

  /* ---------- yotqizish tartibi: ostidagi juft oldin, ustidan o'tadigan keyin; guruh almashishi imkon qadar kam ---------- */
  function layOrder(crossings, byId, level) {
    const treeOf = u => { if (u.startsWith('loop:')) return 'Konturlar'; for (const p of byId.values()) if (unitOf(p) === u) return p.tree || p.kind || '—'; return '—'; };
    const units = new Set(), E = new Map();
    for (const c of crossings) {
      if (c.level !== level) continue;
      const O = byId.get(c.over), Uid = c.a === c.over ? c.b : c.a, Up = byId.get(Uid);
      const o = O && O.kind === 'loop' ? 'loop:' + O.id : unitOf(O || { id: c.over });
      const u = Up && Up.kind === 'loop' ? 'loop:' + Up.id : unitOf(Up || { id: Uid });
      units.add(o); units.add(u); if (o === u) continue;
      const k = u + '>' + o; if (!E.has(k)) E.set(k, [u, o]);
    }
    const tree = new Map([...units].map(u => [u, treeOf(u)]));
    const adj = new Map([...units].map(x => [x, []])), indeg = new Map([...units].map(x => [x, 0]));
    for (const [u, o] of E.values()) { adj.get(u).push(o); indeg.set(o, indeg.get(o) + 1); }
    const avail = [...units].filter(x => indeg.get(x) === 0), steps = [], done = new Set(); let cur = null;
    while (avail.length) {
      let i = cur ? avail.findIndex(x => tree.get(x) === cur.tree) : -1;
      if (i < 0) {
        const cnt = {}; for (const x of avail) cnt[tree.get(x)] = (cnt[tree.get(x)] || 0) + 1;
        const t = Object.keys(cnt).sort((a, b) => (a === 'Konturlar' ? -1 : b === 'Konturlar' ? 1 : cnt[b] - cnt[a]))[0];
        i = avail.findIndex(x => tree.get(x) === t); cur = { tree: t, units: [] }; steps.push(cur);
      }
      const x = avail.splice(i, 1)[0]; cur.units.push(x); done.add(x);
      for (const y of adj.get(x)) { indeg.set(y, indeg.get(y) - 1); if (indeg.get(y) === 0) avail.push(y); }
    }
    return { steps, cyclic: [...units].filter(x => !done.has(x)) };
  }

  /* ---------- 3D: trubaning nuqtalariga ko'tarilishni qo'shish (boshida qiya, ustida tekis, oxirida qiya) ----------
     Faqat egilish tekisligidagi nuqtalar ko'tariladi: stoyakning yuqori uchi joyida qoladi. Ochiq uchda (open0/open1)
     qiyalik yo'q — truba stoyakdan pastga faqat tekislik + dz gacha tushadi.
     opts: son (qiyalik uzunligi, m) yoki { ramp: 0.05, relative: false }.
       relative: false — nuqtalar z i solve() ga berilgandek ABSOLYUT (h.zb bilan solishtiriladi);
       relative: true  — nuqtalar z i qavat poliga nisbatan (h.z bilan solishtiriladi). */
  function lift(points, humps, opts) {
    if (!humps || !humps.length) return points;
    const o = typeof opts === 'number' ? { ramp: opts } : (opts || {});
    const P = points, cum = cumOf(P), rmax = o.ramp || 0.05;
    const hs = humps.map(h => ({ s0: h.s0, s1: h.s1, rp: Math.min(rmax, (h.s1 - h.s0) / 3), dz: h.dz, o0: !!h.open0, o1: !!h.open1, zb: o.relative ? h.z : h.zb }));
    const on = (h, z) => h.zb == null || Math.abs(z - h.zb) < 0.012;
    const f = (s, z) => {
      let d = 0;
      for (const h of hs) {
        if (!on(h, z) || s < h.s0 - 1e-9 || s > h.s1 + 1e-9) continue;
        if ((s <= h.s0 + 1e-9 && !h.o0) || (s >= h.s1 - 1e-9 && !h.o1)) continue;
        let k = 1;
        if (!h.o0 && s < h.s0 + h.rp) k = Math.min(k, (s - h.s0) / h.rp);
        if (!h.o1 && s > h.s1 - h.rp) k = Math.min(k, (h.s1 - s) / h.rp);
        d = Math.max(d, h.dz * k);
      }
      return d;
    };
    const brk = []; for (const h of hs) { if (!h.o0) brk.push(h.s0, h.s0 + h.rp); if (!h.o1) brk.push(h.s1 - h.rp, h.s1); }
    brk.sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const zi = P[i][2] || 0;
      out.push([P[i][0], P[i][1], zi + f(cum[i], zi)]);
      const flatNext = i + 1 < P.length && Math.abs((P[i + 1][2] || 0) - zi) < 1e-6 && cum[i + 1] - cum[i] > 1e-9;
      if (!flatNext) continue;
      for (const b of brk) if (b > cum[i] + 1e-6 && b < cum[i + 1] - 1e-6) { const t = (b - cum[i]) / (cum[i + 1] - cum[i]); out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t, zi + f(b, zi)]); }
    }
    return out;
  }

  /* ---------- reja: trubaning to'g'ri qismlari (ko'tarilgan joylar qirqilgan) ---------- */
  function cut(points, humps, keepSeg) {
    const P = points, cum = cumOf(P), out = [];
    for (let i = 0; i + 1 < P.length; i++) {
      if (keepSeg && !keepSeg(i, P[i], P[i + 1])) continue;
      const s0 = cum[i], s1 = cum[i + 1], L = s1 - s0; if (L < 1e-9) continue;
      let pieces = [[s0, s1]];
      for (const h of humps || []) { const nx = []; for (const [u, v] of pieces) { if (h.s1 <= u || h.s0 >= v) { nx.push([u, v]); continue; } if (h.s0 > u) nx.push([u, h.s0]); if (h.s1 < v) nx.push([h.s1, v]); } pieces = nx; }
      const a = P[i], b = P[i + 1], at = t => [a[0] + (b[0] - a[0]) * (t - s0) / L, a[1] + (b[1] - a[1]) * (t - s0) / L];
      for (const [u, v] of pieces) if (v - u > 1e-4) out.push([at(u), at(v), i]);
    }
    return out;
  }

  /* ---------- reja: «ko'prik» geometriyasi ekranda (bir tomonga: gorizontalda yuqoriga, vertikalda chapga) ---------- */
  function hopGeom(pathScreen, hh) {
    const Q = pathScreen; if (!Q || Q.length < 2) return null;
    const T = [], N = [];
    for (let i = 0; i + 1 < Q.length; i++) { const dx = Q[i + 1][0] - Q[i][0], dy = Q[i + 1][1] - Q[i][1], L = Math.hypot(dx, dy) || 1; T.push([dx / L, dy / L]); }
    const t0 = T[0], want = Math.abs(t0[0]) >= Math.abs(t0[1]) ? [0, -1] : [-1, 0];
    const side = (t0[0] * want[1] - t0[1] * want[0]) >= 0 ? 1 : -1;
    for (const t of T) N.push(side > 0 ? [-t[1], t[0]] : [t[1], -t[0]]);
    const k = N.length - 1, first = T[0], last = T[k];
    const L0 = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Lk = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]);
    const r0 = Math.min(hh * 1.3, L0 / 3), rk = Math.min(hh * 1.3, Lk / 3);
    const cmds = [{ m: Q[0] }, { q: [Q[0][0] + N[0][0] * hh, Q[0][1] + N[0][1] * hh], to: [Q[0][0] + N[0][0] * hh + first[0] * r0, Q[0][1] + N[0][1] * hh + first[1] * r0] }];
    for (let i = 1; i <= k; i++) cmds.push({ l: [Q[i][0] + (N[i - 1][0] + N[i][0]) * hh, Q[i][1] + (N[i - 1][1] + N[i][1]) * hh] });
    cmds.push({ l: [Q[k + 1][0] + N[k][0] * hh - last[0] * rk, Q[k + 1][1] + N[k][1] * hh - last[1] * rk] });
    cmds.push({ q: [Q[k + 1][0] + N[k][0] * hh, Q[k + 1][1] + N[k][1] * hh], to: Q[k + 1] });
    return { cmds, N, Q };
  }
  function tracePath(ctx, cmds) { ctx.beginPath(); for (const p of cmds) { if (p.m) ctx.moveTo(p.m[0], p.m[1]); else if (p.l) ctx.lineTo(p.l[0], p.l[1]); else ctx.quadraticCurveTo(p.q[0], p.q[1], p.to[0], p.to[1]); } }

  /* rejada chizish. opts: { w2s(p) → [sx, sy], pxPerM, bg, colorOf(pipeId), widthOf(pipeId), warn, selected(pipeId), selColor }
     Tartib: avval trubalar `cut()` bilan chiziladi, keyin shu funksiya: 1) ostidagi trubalar egilish o'tadigan joyda uziladi, 2) ustidagi truba ko'prik bilan chiziladi */
  function drawHumps(ctx, humps, crossings, opts) {
    const hh = Math.max(2.5, Math.min(9, 0.024 * opts.pxPerM));
    const xs = new Map(crossings.map(c => [c.id, c]));
    const geo = [];
    for (const h of humps) { const G0 = hopGeom(h.path.map(opts.w2s), hh); if (G0) geo.push({ h, G0 }); }
    ctx.save(); ctx.strokeStyle = opts.bg; ctx.lineCap = 'butt';
    for (const { h, G0 } of geo) {
      const w = opts.widthOf(h.pipe);
      for (const id of h.xs) {
        const c = xs.get(id); if (!c) continue; const X = opts.w2s(c.pos);
        let bi = 0, bd = Infinity; for (let i = 0; i + 1 < G0.Q.length; i++) { const d = ptSeg(X, G0.Q[i], G0.Q[i + 1]).d; if (d < bd) { bd = d; bi = i; } }
        const n = G0.N[bi], uw = opts.widthOf(c.a === h.pipe ? c.b : c.a), a = hh - w / 2 - 2.2, b = hh + w / 2 + 2.2;
        ctx.lineWidth = uw + 2; ctx.beginPath(); ctx.moveTo(X[0] + n[0] * a, X[1] + n[1] * a); ctx.lineTo(X[0] + n[0] * b, X[1] + n[1] * b); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    for (const { h, G0 } of geo) {
      const w = opts.widthOf(h.pipe);
      tracePath(ctx, G0.cmds); ctx.strokeStyle = h.method === 'bridge' && opts.warn ? opts.warn : opts.colorOf(h.pipe); ctx.lineWidth = w; ctx.stroke();
      if (opts.tube && w > 3) { tracePath(ctx, G0.cmds); ctx.strokeStyle = opts.bg; ctx.lineWidth = w - 2; ctx.stroke(); }
      if (opts.selected && opts.selected(h.pipe)) { tracePath(ctx, G0.cmds); ctx.globalAlpha = 0.28; ctx.strokeStyle = opts.selColor || '#16306F'; ctx.lineWidth = 7; ctx.stroke(); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  }

  /* aksonometriya (SVG): ekranga proyeksiya qilingan yo'l bo'yicha ko'prik (yuqoriga hh) */
  function svgHop(Q, hh) {
    const f = v => v.toFixed(1); if (Q.length < 2) return '';
    const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; };
    const t0 = dir(Q[0], Q[1]), tk = dir(Q[Q.length - 2], Q[Q.length - 1]), r0 = Math.min(hh * 1.3, t0[2] / 3), rk = Math.min(hh * 1.3, tk[2] / 3);
    let d = `M${f(Q[0][0])} ${f(Q[0][1])} Q${f(Q[0][0])} ${f(Q[0][1] - hh)} ${f(Q[0][0] + t0[0] * r0)} ${f(Q[0][1] + t0[1] * r0 - hh)}`;
    for (let i = 1; i + 1 < Q.length; i++) d += ` L${f(Q[i][0])} ${f(Q[i][1] - hh)}`;
    const L = Q[Q.length - 1];
    return d + ` L${f(L[0] - tk[0] * rk)} ${f(L[1] - tk[1] * rk - hh)} Q${f(L[0])} ${f(L[1] - hh)} ${f(L[0])} ${f(L[1])}`;
  }

  return { solve, lift, cut, hopGeom, tracePath, drawHumps, svgHop, layOrder, DEF, _cover: cover };
}));

return self.HvacBends; })();
/* ★ B56-1 · AVTO DVIGATEL — issiq pol konturlari (HT.zoneLoops) va podvodka/radiator juftlari (HT.routeLevel), UI siz
   Manba: muzaffar-brain/hvac-pro/prototip-v3/src/45-trassa.js (01.10.2026) — yordamchilari bilan (levelGrid, astar, fanOf, targetOf,
   buildPair, zonePieces, splitEqual, partSpirals, spiralCanon, selfCheck, holes, bifilar). HU dan faqat mainRect.
   AV — yurgizuvchi: src/80-ops.js dagi trassaLoops / placeZoneLoops / routeLevelOps / bendsInput dan faqat dvigatelni chaqiradigan qismi
   (HO sinxron quvuri, __rev keshlari, HR, HS, HV ko'chirilmagan — B56 2-bo'lim). */
/* HU — src/40-ufh.js dan faqat mainRect (O'ZGARISHSIZ) va kontur ranglari */
const HU = (function () {
  const COLORS = ['#1F77B4', '#FF7F0E', '#2CA02C', '#9467BD', '#8C564B', '#E377C2', '#7F7F7F', '#BCBD22', '#17BECF', '#D62728'];
  /* ortogonal poligon ichidagi eng katta to'rtburchak (eshik «tili» kabi kichik chiqiqlar tashlanadi) */
  function mainRect(poly) {
    const p = HG.cleanPoly(poly), xs = [...new Set(p.map(q => q[0]))].sort((a, b) => a - b), ys = [...new Set(p.map(q => q[1]))].sort((a, b) => a - b);
    let best = null;
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) for (let k = 0; k < ys.length; k++) for (let l = k + 1; l < ys.length; l++) {
      const x0 = xs[i], x1 = xs[j], y0 = ys[k], y1 = ys[l], A = (x1 - x0) * (y1 - y0); if (best && A <= best.A) continue;
      if (!HG.pip([(x0 + x1) / 2, (y0 + y1) / 2], p)) continue;
      let ok = true;
      for (let e = 0; e < p.length && ok; e++) { const a = p[e], b = p[(e + 1) % p.length];
        if (Math.abs(a[1] - b[1]) < 1e-9) { const c = a[1]; if (c > y0 + 1e-6 && c < y1 - 1e-6 && Math.min(a[0], b[0]) < x1 - 1e-6 && Math.max(a[0], b[0]) > x0 + 1e-6) ok = false; }
        else if (Math.abs(a[0] - b[0]) < 1e-9) { const c = a[0]; if (c > x0 + 1e-6 && c < x1 - 1e-6 && Math.min(a[1], b[1]) < y1 - 1e-6 && Math.max(a[1], b[1]) > y0 + 1e-6) ok = false; }
        else ok = false; }
      if (ok) best = { x0, y0, x1, y1, A };
    }
    return best;
  }
  return { COLORS, mainRect };
})();

/* ===================== HT · trassa va issiq pol (birlashtirish/trassa, egasining 01.10.2026 qoidalari) — DOM siz =====================
   Konturlar (zoneLoops):
   - zona deformatsiya choklari bo'yicha bo'laklarga bo'linadi (chokdan kontur o'tmaydi); eshik ostidagi kichik «til» uchi tashlanadi;
   - bo'lak teng yuzali qismlarga (konturlar soni bo'yicha) — kontur uzunliklari teng bo'ladi;
   - har qismda bifilyar spiral: qism chegarasidan ichkariga ortogonal ofset-halqalar (har b da), juft halqalar — borish, toq —
     qaytish; halqalar kirish burchagida (kanonik ramkada o'ng-yuqori) bir-biriga o'tadi, markazda S burilish: tor teshik tik bo'lsa
     — yuqorisida qisqa ko'prik (A), yotiq bo'lsa — uchida soch to'g'nag'ichi (H). L-shakl va eshik «tili» halqalar bilan qoplanadi;
   - kirish va chiqish yonma-yon, qism chetida; chetni tanlash — podvodka keladigan eshik yoki kollektorga yaqinligi bo'yicha;
   - har variant ichki tekshiruvdan o'tadi (burilish uchun joy, o'zidan uzoqlik, qoplanish), eng yaxshisi olinadi. */
const HT = (function () {
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const uniq = a => { const s = a.slice().sort((p, q) => p - q), o = []; for (const v of s) if (!o.length || Math.abs(v - o[o.length - 1]) > 1e-7) o.push(v); return o; };
  const R_LOOP = 0.08;   // kontur burilish radiusi: 5 × 16 mm (zona bendK × D)
  const DEVOR_E = 0.10;   // ★ I584 (Muzaffar 20.10.2026): devor ichki yuzasidan eng chetki truba o'qigacha, qadamdan qat'i nazar
  /* ★ I584 (Muzaffar 21.10.2026, B56 tuzatish §3.2: «Марказ кенгроқ, қолгани 10 см»): qadam 2R dan kichik (0,10 m) bo'lsa spiral MARKAZI —
     teshik va ko'prik (ikki 90° burilish orasi) — 2R = 0,16 … 0,20 m; R = 80 mm saqlanadi. Boshqa halqalar aynan b da, oxirgi 2 oraliq —
     −14 … +35 % (§3.1). b ≥ 2R da markaz chegarasi avvalgidek 1,5 b (D4). PROTO (t405 paritet) tegilmaydi. */
  const KOPRIK_MAX = 0.20;
  const markazMax = b => (!PROTO && b < 2 * R_LOOP - 1e-9) ? Math.max(1.5 * b, KOPRIK_MAX) : 1.5 * b;
  // D4 (bo'shliq) radiusi: 0,75 b; markaz kengaygan qadamda (b < 2R) — markaz yarim eni (0,10 m) bo'shliq hisoblanmaydi (§3.2)
  const d4R = p0 => (!PROTO && p0 < 2 * R_LOOP - 1e-9) ? Math.max(0.75 * p0, KOPRIK_MAX / 2) : 0.75 * p0;
  /* ★ B56-2: kontur uzunligi burilish yoylari bilan (tekshiruvchi D5 dagidek): har 90° burchak R·(2 − π/2) qisqa */
  const arcLen = P => { let n = 0; for (let i = 1; i + 1 < P.length; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 1e-9) n++; } return HG.plen2(P) - (PROTO ? 0 : n * R_LOOP * (2 - Math.PI / 2)); };
  /* ★ B56-1 · 2.3-band, 1-nuqson (qadam). Prototipda halqalar orasi ≥ 2R edi: markazdagi ko'prik (eni b) ikki 90° burilish orasida
     (B2), shuning uchun 0,15 m zona 0,1605 m da, 0,2 m zonalar 0,182–0,188 m da yotardi (−9…+7 %, quvvat o'zgaradi).
     Endi: qadam berilganidan ±2 % (QADAM_F); ko'prik uchun faqat ENG ICHKI ikki halqa orasi max(b, 2R) — qolgan hamma halqalar b da.
     PROTO = true — prototip natijasi aynan (paritet sinovi uchun, t405). */
  let PROTO = false;
  /* ★ B56-2 · S2 (Muzaffar 09.10.2026): «Айнан 0.15, лекин охирги 1 ёки 2 шагни бироз кичрайтириш ёки кенгайтиришга рухсат» —
     qadam AYNAN tanlangani; sig'dirish faqat eng ichki halqa oralig'i (dIn, spiralCanon) va bo'linish chizig'i bilan */
  const QADAM_F = [1, 0.99, 1.01, 0.98, 1.02];   // 1 dan boshqasi — jarima 500 (zoneLoops): faqat aynan qadam sig'masa (Muzaffar 12.10: «Аввал айнан, сиғмаса ±2 %»)
  const qadamF = p => PROTO ? (p < 2 * R_LOOP ? [1.07, 1.1, 1.13, 1.04] : [1, 0.97, 1.03, 0.94, 1.06, 0.91, 1.09, 0.88, 1.12, 0.86]) : QADAM_F;
  let HT_STATS = null;   // tezlik tahlili uchun (HT.stats(true))
  const WET = ['hammom', 'tualet', 'hojatxona', 'basseyn'];
  // kichik ikkilik uyum (A* va masofa maydoni uchun)
  function Heap() {
    const k = [], v = [];
    return {
      get size() { return k.length; },
      push(key, val) { k.push(key); v.push(val); let i = k.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (v[p] <= v[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
      pop() { const top = k[0], lk = k.pop(), lv = v.pop(); if (k.length) { k[0] = lk; v[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < k.length && v[l] < v[m]) m = l; if (r < k.length && v[r] < v[m]) m = r; if (m === i) break; [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m; } } return top; }
    };
  }
  // ikki kesmaning haqiqiy kesishishi (tekshiruvchidagidek: ichki nuqta, uchlardan 1 mm dan uzoq, parallel emas)
  function crossPt(a, b, c, d) {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0], la = Math.hypot(r[0], r[1]), lc = Math.hypot(s[0], s[1]);
    if (la < 1e-9 || lc < 1e-9 || Math.abs(den) < 1e-9 * la * lc) return null;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    if (t <= 0.001 / la || t >= 1 - 0.001 / la || u <= 0.001 / lc || u >= 1 - 0.001 / lc) return null;
    return [a[0] + t * r[0], a[1] + t * r[1]];
  }
  /* bifilyarlik ulushi (tekshiruvchidagi D2 hisobi): har 0,1 m da eng yaqin qo'shni truba (yoy bo'yicha ≥ max(0,4, 2p) uzoqda,
     ≤ 1,5 p masofada) yo'lning boshqa yarmidanmi; uchlardan 0,3 m va o'rtadan ±0,6 m hisobga olinmaydi */
  function bifilar(P, pitch) {
    const S = []; let L = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      S.push({ a, b, ax: a[0], ay: a[1], dx, dy, L2: dx * dx + dy * dy, len: d, s0: L, s1: L + d }); L += d;
    }
    const half = L / 2, ex = Math.max(0.4, 2 * pitch), maxD = 1.5 * pitch; let ok = 0, all = 0;
    // kesmalar katakchalarga (1,5 p dan katta): namunaga yaqin kesmalar faqat qo'shni 3×3 katakchalardan
    const cs = Math.max(0.3, 1.5 * pitch + 1e-6), hash = new Map(), cellCache = new Map(), hk = (i, j) => i * 100003 + j;
    S.forEach((g, gi) => { const i0 = Math.floor(Math.min(g.ax, g.b[0]) / cs), i1 = Math.floor(Math.max(g.ax, g.b[0]) / cs), j0 = Math.floor(Math.min(g.ay, g.b[1]) / cs), j1 = Math.floor(Math.max(g.ay, g.b[1]) / cs);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = hk(i, j); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(gi); } });
    const stamp = new Int32Array(S.length); let st = 0;
    const near = (px, py) => {
      const i = Math.floor(px / cs), j = Math.floor(py / cs), ck = hk(i, j);
      let out = cellCache.get(ck); if (out) return out;
      out = []; st++;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const l = hash.get(hk(i + di, j + dj)); if (l) for (let u = 0; u < l.length; u++) { const x = l[u]; if (stamp[x] !== st) { stamp[x] = st; out.push(x); } } }
      cellCache.set(ck, out); return out;
    };
    for (let si = 0; si < S.length; si++) {
      const g0 = S[si], len = g0.len; if (len < 1e-9) continue;
      const k0 = Math.ceil(g0.s0 / 0.1 - 1e-9), k1 = Math.floor(g0.s1 / 0.1 + 1e-9);
      for (let k = k0; k <= k1; k++) {
        const s = k * 0.1, t = (s - g0.s0) / len; if (t < -1e-9 || t > 1 + 1e-9) continue;
        if (s < 0.3 || s > L - 0.3 || Math.abs(s - half) < 0.6) continue;
        const px = g0.ax + g0.dx * t, py = g0.ay + g0.dy * t, nb = near(px, py);
        let best2 = Infinity, bs = 0;
        for (let u = 0; u < nb.length; u++) {
          const g = S[nb[u]], tt = g.L2 > 0 ? Math.max(0, Math.min(1, ((px - g.ax) * g.dx + (py - g.ay) * g.dy) / g.L2)) : 0, sa = g.s0 + tt * g.len;
          if (Math.abs(sa - s) < ex) continue;
          const qx = px - (g.ax + g.dx * tt), qy = py - (g.ay + g.dy * tt), d2 = qx * qx + qy * qy;
          if (d2 < best2) { best2 = d2; bs = sa; }
        }
        if (Math.sqrt(best2) > maxD) continue;
        all++; if ((s < half) !== (bs < half)) ok++;
      }
    }
    return all >= 10 ? ok / all : 1;
  }

  /* ---------- ortogonal hudud: siqilgan to'r katakchalari ---------- */
  function cellsToPolys(xs, ys, mask) {
    const nx = xs.length - 1, ny = ys.length - 1, out = new Map();
    const at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && mask[j * nx + i];
    const add = (a, b) => { const k = a[0] + ',' + a[1]; if (!out.has(k)) out.set(k, []); out.get(k).push(b); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!at(i, j)) continue;
      if (!at(i, j - 1)) add([i, j], [i + 1, j]);
      if (!at(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
      if (!at(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
      if (!at(i - 1, j)) add([i, j + 1], [i, j]);
    }
    const polys = [];
    while (out.size) {
      const k0 = out.keys().next().value; let cur = k0.split(',').map(Number), prev = null; const loop = [cur];
      for (let g = 0; g < 200000; g++) {
        const k = cur[0] + ',' + cur[1], lst = out.get(k); if (!lst || !lst.length) break;
        let pick = 0;
        if (lst.length > 1 && prev) {   // qisilgan uch: chapga eng keskin buriladiganini olamiz (qism alohida qoladi)
          const din = [cur[0] - prev[0], cur[1] - prev[1]]; let best = -9;
          lst.forEach((nb, q) => { const d = [nb[0] - cur[0], nb[1] - cur[1]], cr = din[0] * d[1] - din[1] * d[0], dt = din[0] * d[0] + din[1] * d[1], sc = cr > 0 ? 2 : dt > 0 ? 1 : 0; if (sc > best) { best = sc; pick = q; } });
        }
        const nxt = lst.splice(pick, 1)[0]; if (!lst.length) out.delete(k);
        prev = cur; cur = nxt; if (cur[0] + ',' + cur[1] === k0) break; loop.push(cur);
      }
      const pts = HG.cleanPoly(loop.map(([a, b]) => [xs[a], ys[b]]), 1e-9);
      if (pts.length >= 4 && HG.area(pts) > 1e-6) polys.push(HG.sarea(pts) < 0 ? pts.reverse() : pts);
    }
    return polys;
  }
  // L∞ eroziya: kvadrati (±d) poligon ichida bo'lgan nuqtalar to'plami — ortogonal poligon(lar), CCW
  function orthoInset(poly, d) {
    const P = HG.cleanPoly(poly, 1e-9), bb = HG.bbox(P);
    if (bb[2] - bb[0] <= 2 * d + 1e-6 || bb[3] - bb[1] <= 2 * d + 1e-6) return [];
    if (P.length === 4) { const rc = HG.asRect(P); if (rc) { const x0 = r4(rc.x0 + d), y0 = r4(rc.y0 + d), x1 = r4(rc.x1 - d), y1 = r4(rc.y1 - d); return x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && (x1 - x0) * (y1 - y0) > 1e-6 ? [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]] : []; } }
    const xs = uniq([].concat(...P.map(p => [p[0] - d, p[0] + d]))), ys = uniq([].concat(...P.map(p => [p[1] - d, p[1] + d])));
    const nx = xs.length - 1, ny = ys.length - 1, mask = new Uint8Array(Math.max(0, nx * ny));
    const i0 = d > 1e-9 ? 1 : 0, i1 = d > 1e-9 ? nx - 1 : nx, j0 = d > 1e-9 ? 1 : 0, j1 = d > 1e-9 ? ny - 1 : ny;
    for (let j = j0; j < j1; j++) {
      const cy = (ys[j] + ys[j + 1]) / 2, y0 = cy - d, y1 = cy + d;
      for (let i = i0; i < i1; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2, x0 = cx - d, x1 = cx + d;
        if (!HG.pip([x0, y0], P) || !HG.pip([x1, y0], P) || !HG.pip([x1, y1], P) || !HG.pip([x0, y1], P)) continue;
        let hit = false; for (let k = 0; k < P.length; k++) { const v = P[k]; if (v[0] > x0 + 1e-9 && v[0] < x1 - 1e-9 && v[1] > y0 + 1e-9 && v[1] < y1 - 1e-9) { hit = true; break; } }
        if (!hit) mask[j * nx + i] = 1;
      }
    }
    return cellsToPolys(xs, ys, mask);
  }
  // poligon katakchalari (qo'shimcha kesish chiziqlari bilan)
  function cellsOf(poly, ex, ey) {
    const xs = uniq(poly.map(p => p[0]).concat(ex || [])), ys = uniq(poly.map(p => p[1]).concat(ey || []));
    const nx = xs.length - 1, ny = ys.length - 1, mask = new Uint8Array(Math.max(0, nx * ny));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (HG.pip([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], poly)) mask[j * nx + i] = 1;
    return { xs, ys, nx, ny, mask };
  }
  const cellArea = (C, q) => { const i = q % C.nx, j = (q - i) / C.nx; return (C.xs[i + 1] - C.xs[i]) * (C.ys[j + 1] - C.ys[j]); };

  // eni minW dan tor chiqiqlar (eshik ostidagi ingichka «til») olib tashlanadi: ularga halqa sig'maydi, D4 ham u yerda talab qilmaydi
  function stripNarrow(poly, minW) {
    if (poly.length <= 4) return poly;
    const mr = HU.mainRect(poly); if (!mr) return poly;
    const C = cellsOf(poly, [mr.x0, mr.x1], [mr.y0, mr.y1]), { xs, ys, nx, ny, mask } = C;
    const inMR = (i, j) => xs[i] >= mr.x0 - 1e-9 && xs[i + 1] <= mr.x1 + 1e-9 && ys[j] >= mr.y0 - 1e-9 && ys[j + 1] <= mr.y1 + 1e-9;
    const rest = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (mask[j * nx + i] && !inMR(i, j)) rest[j * nx + i] = 1;
    const comps = cellsToPolys(xs, ys, rest); if (!comps.length) return poly;
    const drop = comps.filter(cp => { const cb = HG.bbox(cp); return Math.min(cb[2] - cb[0], cb[3] - cb[1]) < minW; });
    if (!drop.length) return poly;
    const mk = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!mask[j * nx + i]) continue; const c = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2]; if (drop.some(cp => HG.pip(c, cp))) continue; mk[j * nx + i] = 1; }
    const P = cellsToPolys(xs, ys, mk); return P.length === 1 ? P[0] : poly;
  }
  /* ---------- zona → bo'laklar (choklar bo'yicha) ---------- */
  function zonePieces(m, zone) {
    const lid = HM.levelOf(m, zone), poly = HG.cleanPoly(zone.polygon, 1e-9), bb = HG.bbox(poly);
    const js = [];
    m.joints.filter(j => j.level === lid).forEach(j => { const P = j.polyline || []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (Math.abs(a[0] - b[0]) < 1e-6 || Math.abs(a[1] - b[1]) < 1e-6) js.push([a, b]); } });
    const near = ([a, b]) => Math.max(a[0], b[0]) >= bb[0] - 1e-6 && Math.min(a[0], b[0]) <= bb[2] + 1e-6 && Math.max(a[1], b[1]) >= bb[1] - 1e-6 && Math.min(a[1], b[1]) <= bb[3] + 1e-6;
    const J = js.filter(near);
    /* ★ B56-1 · 2.3-band, 2-nuqson (to'siqlar). Prototipda zona ichidagi to'siq (ustun, quvursiz joy) kesilmasdi — kontur ustidan o'tardi.
       Endi to'siq (chegaraviy to'rtburchagi) zonadan olib tashlanadi:
       - zona chetigacha ≤ max(0,3, 1,5 qadam) bo'lsa — to'siqdan eng yaqin chetgacha yo'lak ham olinadi (o'yiq);
       - zona o'rtasida — zona to'siq orqali o'tadigan qisqaroq chiziq bo'yicha bo'linadi (chok kabi). Har bo'lakda kamida bitta kontur:
         berilgan sondan ko'p bo'lsa — natijada `extra` (zoneLoops), platforma foydalanuvchiga ko'rsatadi. */
    const OB = [], MASK = [], gNear = Math.max(0.3, 1.5 * (zone.pitch || 0.2));
    if (!PROTO) (m.obstacles || []).forEach(o => {
      if (HM.levelOf(m, o) !== lid || !o.polygon || o.polygon.length < 3) return;
      if (o.kind === 'b64yo' && o.zoneId && o.zoneId !== zone.id) return;
      const b = HG.bbox(o.polygon), R = [Math.max(b[0], bb[0]), Math.max(b[1], bb[1]), Math.min(b[2], bb[2]), Math.min(b[3], bb[3])];
      if (R[2] - R[0] < 1e-6 || R[3] - R[1] < 1e-6 || !HG.pip([(R[0] + R[2]) / 2, (R[1] + R[3]) / 2], poly)) return;
      // to'siqdan zona chegarasigacha 4 yo'nalishda (to'siq eni bo'ylab)
      const d = { N: Infinity, S: Infinity, E: Infinity, W: Infinity };
      for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length];
        if (Math.abs(a[1] - c[1]) < 1e-9 && Math.min(a[0], c[0]) < R[2] - 1e-6 && Math.max(a[0], c[0]) > R[0] + 1e-6) { if (a[1] >= R[3] - 1e-9) d.N = Math.min(d.N, a[1] - R[3]); if (a[1] <= R[1] + 1e-9) d.S = Math.min(d.S, R[1] - a[1]); }
        if (Math.abs(a[0] - c[0]) < 1e-9 && Math.min(a[1], c[1]) < R[3] - 1e-6 && Math.max(a[1], c[1]) > R[1] + 1e-6) { if (a[0] >= R[2] - 1e-9) d.E = Math.min(d.E, a[0] - R[2]); if (a[0] <= R[0] + 1e-9) d.W = Math.min(d.W, R[0] - a[0]); } }
      const dir = Object.keys(d).sort((u, v) => d[u] - d[v])[0], dm = d[dir];
      MASK.push(R); OB.push(R);
      if (!Number.isFinite(dm)) return;
      if (dm <= gNear) {
        if (dm > 1e-6) MASK.push(dir === 'N' ? [R[0], R[3], R[2], R[3] + dm] : dir === 'S' ? [R[0], R[1] - dm, R[2], R[1]] : dir === 'E' ? [R[2], R[1], R[2] + dm, R[3]] : [R[0] - dm, R[1], R[0], R[3]]);
        return;
      }
      const lv = d.N + d.S + R[3] - R[1], lh = d.E + d.W + R[2] - R[0];
      // chiziq to'siqning chetidan (uzoqroq tomonga qaragan): bir bo'lak toza, ikkinchisida to'siq — butun balandlikdagi o'yiq
      if (lv <= lh) { const x = d.W >= d.E ? R[0] : R[2]; J.push([[x, R[1] - d.S], [x, R[3] + d.N]]); } else { const y = d.S >= d.N ? R[1] : R[3]; J.push([[R[0] - d.W, y], [R[2] + d.E, y]]); }
    });
    const JE = 0.05;   // chok ortidagi kichik qismdan 5 sm katta bo'lakka qo'shiladi: halqa chokdan 5 sm oldin to'xtaydi, «til» to'liq qoplanadi
    const vx = J.filter(([a, b]) => Math.abs(a[0] - b[0]) < 1e-6).map(([a]) => a[0]), hy = J.filter(([a, b]) => Math.abs(a[1] - b[1]) < 1e-6).map(([a]) => a[1]);
    const C = cellsOf(poly, [].concat(...vx.map(x => [x - JE, x, x + JE]), ...MASK.map(r => [r[0], r[2]])), [].concat(...hy.map(y => [y - JE, y, y + JE]), ...MASK.map(r => [r[1], r[3]])));
    const { xs, ys, nx, ny, mask } = C;
    if (MASK.length) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2]; if (MASK.some(r => c[0] > r[0] && c[0] < r[2] && c[1] > r[1] && c[1] < r[3])) mask[j * nx + i] = 0; }
    // chok qo'shni katakchalarni ajratadimi
    const cutV = (i, j) => J.some(([a, b]) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[0] - xs[i + 1]) < 1e-6 && Math.min(a[1], b[1]) <= ys[j] + 1e-6 && Math.max(a[1], b[1]) >= ys[j + 1] - 1e-6);
    const cutH = (i, j) => J.some(([a, b]) => Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[1] - ys[j + 1]) < 1e-6 && Math.min(a[0], b[0]) <= xs[i] + 1e-6 && Math.max(a[0], b[0]) >= xs[i + 1] - 1e-6);
    const comp = new Int32Array(nx * ny).fill(-1); let nc = 0;
    for (let q0 = 0; q0 < nx * ny; q0++) {
      if (!mask[q0] || comp[q0] >= 0) continue;
      const st = [q0]; comp[q0] = nc;
      while (st.length) { const q = st.pop(), i = q % nx, j = (q - i) / nx;
        const nb = [[i + 1, j, !cutV(i, j)], [i - 1, j, i > 0 && !cutV(i - 1, j)], [i, j + 1, !cutH(i, j)], [i, j - 1, j > 0 && !cutH(i, j - 1)]];
        nb.forEach(([a, b, ok]) => { if (!ok || a < 0 || b < 0 || a >= nx || b >= ny) return; const r = b * nx + a; if (!mask[r] || comp[r] >= 0) return; comp[r] = nc; st.push(r); }); }
      nc++;
    }
    // katta va kichik qismlar; kichikning chokka yopishgan 5 sm li katakchalari qo'shni katta qismga
    const cA = new Float64Array(nc), cb = Array.from({ length: nc }, () => [Infinity, Infinity, -Infinity, -Infinity]);
    for (let q = 0; q < nx * ny; q++) { const c = comp[q]; if (c < 0) continue; cA[c] += cellArea(C, q); const i = q % nx, j = (q - i) / nx, B = cb[c]; B[0] = Math.min(B[0], xs[i]); B[1] = Math.min(B[1], ys[j]); B[2] = Math.max(B[2], xs[i + 1]); B[3] = Math.max(B[3], ys[j + 1]); }
    const isBig = c => cA[c] >= 0.6 && Math.min(cb[c][2] - cb[c][0], cb[c][3] - cb[c][1]) >= 0.5;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = j * nx + i, c = comp[q]; if (c < 0 || !isBig(c)) continue;
      [[i + 1, j, cutV(i, j), xs[Math.min(i + 2, nx)] - xs[i + 1]], [i - 1, j, i > 0 && cutV(i - 1, j), i > 0 ? xs[i] - xs[i - 1] : 0], [i, j + 1, cutH(i, j), ys[Math.min(j + 2, ny)] - ys[j + 1]], [i, j - 1, j > 0 && cutH(i, j - 1), j > 0 ? ys[j] - ys[j - 1] : 0]].forEach(([a, b2, cut, w]) => {
        if (!cut || a < 0 || b2 < 0 || a >= nx || b2 >= ny) return; const r = b2 * nx + a, cr = comp[r]; if (cr < 0 || cr === c || isBig(cr) || w > JE + 1e-6) return;
        comp[r] = c;
      });
    }
    const pieces = [];
    for (let c = 0; c < nc; c++) {
      const mk = new Uint8Array(nx * ny); let A = 0; for (let q = 0; q < nx * ny; q++) if (comp[q] === c) { mk[q] = 1; A += cellArea(C, q); }
      if (!A) continue;
      const P = cellsToPolys(xs, ys, mk); if (!P.length) continue;
      const poly2 = stripNarrow(P[0], 0.3);
      pieces.push({ poly: poly2, area: Math.abs(HG.area(poly2)), jointEdges: J });
    }
    // chok ortidagi kichik qism (eshik ostidagi «til» uchi) — konturga kirmaydi
    const big = pieces.filter(p => p.area >= 0.6 && Math.min(HG.bbox(p.poly)[2] - HG.bbox(p.poly)[0], HG.bbox(p.poly)[3] - HG.bbox(p.poly)[1]) >= 0.5);
    return { pieces: big.length ? big : pieces, joints: J, obstacles: OB };
  }

  /* ---------- bo'lak → teng yuzali qismlar ---------- */
  function areaBelow(C, axis, t) {   // katakchalar to'plamining axis bo'yicha t dan kichik qismi yuzasi
    let s = 0; const { xs, ys, nx, ny, mask } = C;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!mask[j * nx + i]) continue;
      const lo = axis === 'x' ? xs[i] : ys[j], hi = axis === 'x' ? xs[i + 1] : ys[j + 1], other = axis === 'x' ? ys[j + 1] - ys[j] : xs[i + 1] - xs[i];
      s += Math.max(0, Math.min(hi, t) - lo) * other; }
    return s;
  }
  function slab(poly, axis, a, b) {   // poligonning [a, b] oralig'idagi qismi (ortogonal) — bog'langan qismlar
    const bb = HG.bbox(poly), ex = axis === 'x' ? [a, b] : [], ey = axis === 'y' ? [a, b] : [];
    const C = cellsOf(poly, ex, ey), mk = new Uint8Array(C.nx * C.ny);
    for (let j = 0; j < C.ny; j++) for (let i = 0; i < C.nx; i++) { if (!C.mask[j * C.nx + i]) continue; const c = axis === 'x' ? (C.xs[i] + C.xs[i + 1]) / 2 : (C.ys[j] + C.ys[j + 1]) / 2; if (c > a && c < b) mk[j * C.nx + i] = 1; }
    return cellsToPolys(C.xs, C.ys, mk);
  }
  function splitEqual(poly, k, axis, w) {
    if (k <= 1) return [[poly]];
    w = w && w.length === k ? w : Array.from({ length: k }, () => 1); const ws = w.reduce((s, v) => s + v, 0);
    const C = cellsOf(poly), A = areaBelow(C, axis, Infinity), bb = HG.bbox(poly), lo = axis === 'x' ? bb[0] : bb[1], hi = axis === 'x' ? bb[2] : bb[3];
    const cuts = []; let acc = 0;
    for (let i = 1; i < k; i++) { acc += w[i - 1] / ws; let a = lo, b = hi; for (let it = 0; it < 60; it++) { const mid = (a + b) / 2; if (areaBelow(C, axis, mid) < A * acc) a = mid; else b = mid; } cuts.push(r4((a + b) / 2)); }
    /* ★ B56-2: kesish chizig'i poligon burchagidan ≤ 0,3 m o'tib ketsa — burchakka tortiladi (aks holda qism L-shakl bo'lib, spiral
       sig'maydi: 8×6 L-xona, 3 kontur — o'rta qism 4 sm «til» bilan). Yuza farqi D5 tekshiruvida (≤ 10 %) */
    if (!PROTO) { const vs = uniq(poly.map(q => axis === 'x' ? q[0] : q[1])).filter(v => v > lo + 1e-6 && v < hi - 1e-6);
      for (let i = 0; i < cuts.length; i++) { let bv = null; for (const v of vs) if (Math.abs(v - cuts[i]) <= 0.3 + 1e-9 && (bv == null || Math.abs(v - cuts[i]) < Math.abs(bv - cuts[i]))) bv = v;
        if (bv != null && (i === 0 || bv > cuts[i - 1] + 0.3) && (i === cuts.length - 1 || bv < cuts[i + 1] - 0.3)) cuts[i] = r4(bv); } }
    const bounds = [lo].concat(cuts, [hi]), parts = [];
    for (let i = 0; i < k; i++) { const P = slab(poly, axis, bounds[i], bounds[i + 1]); if (P.length !== 1) return null; parts.push(P); }
    return parts;
  }
  function concaveRectDecomp(poly, k) {
    if (k < 2 || !poly || poly.length <= 4) return [];
    const C = cellsOf(poly), out = [];
    const distAndSplit = pieces0 => {
      if (pieces0.length < 2 || pieces0.length > k) return;
      const Atot = pieces0.reduce((s, q) => s + q.area, 0);
      if (!(Atot > 0.5)) return;
      let cntR = pieces0.map(q => Math.max(1, Math.round(k * q.area / Atot)));
      while (cntR.reduce((s, c) => s + c, 0) > k) {
        const i = cntR.reduce((bi, c, idx) => (c > 1 && (bi < 0 || pieces0[idx].area / c < pieces0[bi].area / cntR[bi]) ? idx : bi), -1);
        if (i < 0) break; cntR[i]--;
      }
      while (cntR.reduce((s, c) => s + c, 0) < k) {
        const i = cntR.reduce((bi, c, idx) => (bi < 0 || pieces0[idx].area / c > pieces0[bi].area / cntR[bi] ? idx : bi), -1);
        cntR[i]++;
      }
      for (const axFlip of [0, 1]) {
        const parts = [];
        let okP = true;
        for (let i = 0; i < pieces0.length && okP; i++) {
          const c = cntR[i];
          if (c === 1) { parts.push(pieces0[i].poly); continue; }
          const bb = HG.bbox(pieces0[i].poly);
          const pref = (bb[2] - bb[0] >= bb[3] - bb[1]) ? (axFlip ? 'y' : 'x') : (axFlip ? 'x' : 'y');
          const sp = splitEqual(pieces0[i].poly, c, pref) || splitEqual(pieces0[i].poly, c, pref === 'x' ? 'y' : 'x');
          if (!sp) { okP = false; break; }
          sp.forEach(s => parts.push(s[0]));
        }
        if (okP && parts.length === k) out.push({ axis: 'decomp_' + axFlip + '_' + out.length, w: null, parts });
      }
    };
    for (const axis of ['y', 'x']) {
      const cs = axis === 'x' ? C.xs : C.ys;
      const rects = [];
      let okR = true;
      for (let i = 0; i < cs.length - 1 && okR; i++) {
        const sl = slab(poly, axis, cs[i], cs[i + 1]);
        for (const p of sl) {
          if (!HG.asRect(p)) { okR = false; break; }
          const bb = HG.bbox(p);
          if (Math.min(bb[2] - bb[0], bb[3] - bb[1]) < 0.78) { okR = false; break; }
          rects.push({ poly: p, area: Math.abs(HG.sarea(p)) });
        }
      }
      if (okR) distAndSplit(rects);
      for (let ci = 1; ci < cs.length - 1; ci++) {
        const sl = slab(poly, axis, cs[0], cs[ci]).concat(slab(poly, axis, cs[ci], cs[cs.length - 1]));
        if (sl.length < 2 || sl.length > k) continue;
        const pcs = [];
        let okS = true;
        for (const p of sl) {
          const bb = HG.bbox(p), area = Math.abs(HG.sarea(p));
          if (Math.min(bb[2] - bb[0], bb[3] - bb[1]) < 0.85 || area < 0.75) { okS = false; break; }
          pcs.push({ poly: p, area });
        }
        if (okS) distAndSplit(pcs);
      }
    }
    return out;
  }

  /* ---------- kanonik ramka: kirish cheti o'ngda (x = W), kirish uchi tepada ---------- */
  function frameFor(bb, code) {
    const [x0, y0, x1, y1] = bb, f = (fw, bw, W, H) => ({ fw, bw, W, H, code });
    switch (code) {
      case 'EN': return f(p => [p[0] - x0, p[1] - y0], q => [x0 + q[0], y0 + q[1]], x1 - x0, y1 - y0);
      case 'ES': return f(p => [p[0] - x0, y1 - p[1]], q => [x0 + q[0], y1 - q[1]], x1 - x0, y1 - y0);
      case 'WN': return f(p => [x1 - p[0], p[1] - y0], q => [x1 - q[0], y0 + q[1]], x1 - x0, y1 - y0);
      case 'WS': return f(p => [x1 - p[0], y1 - p[1]], q => [x1 - q[0], y1 - q[1]], x1 - x0, y1 - y0);
      case 'NE': return f(p => [p[1] - y0, p[0] - x0], q => [x0 + q[1], y0 + q[0]], y1 - y0, x1 - x0);
      case 'NW': return f(p => [p[1] - y0, x1 - p[0]], q => [x1 - q[1], y0 + q[0]], y1 - y0, x1 - x0);
      case 'SE': return f(p => [y1 - p[1], p[0] - x0], q => [x0 + q[1], y1 - q[0]], y1 - y0, x1 - x0);
      case 'SW': return f(p => [y1 - p[1], x1 - p[0]], q => [x1 - q[1], y1 - q[0]], y1 - y0, x1 - x0);
    }
    return null;
  }
  const CODES = ['EN', 'ES', 'WN', 'WS', 'NE', 'NW', 'SE', 'SW'];

  /* ---------- bifilyar spiral (kanonik ramkada) ----------
     poly — qism (kanonik, CCW), b — qadam, e — chetdan birinchi halqagacha. Natija: yo'l (kirish (W, ·) → chiqish (W, ·)) yoki null */
  // tikuv burchagi: eng yuqori chetning o'ng uchi (CCW da keyingi uch — g'arbda, oldingisi — pastda)
  function seamIdx(g) {
    const ymax = Math.max(...g.map(v => v[1])); let k = -1;
    g.forEach((v, i) => { if (Math.abs(v[1] - ymax) < 1e-6 && (k < 0 || v[0] > g[k][0])) k = i; });
    const n = g.length, nx = g[(k + 1) % n], pv = g[(k - 1 + n) % n];
    return Math.abs(nx[1] - g[k][1]) < 1e-6 && nx[0] < g[k][0] && Math.abs(pv[0] - g[k][0]) < 1e-6 && pv[1] < g[k][1] ? k : -1;
  }
  function edgeZoneSpec(m, zone, zp, p) {
    const ez = zone && zone.edgeZone;
    const bE = r4((ez && +ez.pitch) || 0.1);
    if (!ez || !((+ez.area > 0) || (+ez.width > 0)) || !(bE > 0.04 && bE < p - 0.015)) return null;
    const lid = HM.levelOf(m, zone), wg = +zone.wallGap || 0;
    const extW = m.walls.filter(w => w.level === lid && (w.kind === 'ext' || m.openings.some(o => o.wall === w.id && o.kind === 'window')));
    if (!extW.length) return null;
    const isExtSeg = (a, c) => {
      const L = HG.d2(a, c); if (L < 0.35) return false;
      const ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L, qm = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      for (const w of extW) {
        const wl = HG.d2(w.a, w.b); if (wl < 0.2) continue;
        const wx = (w.b[0] - w.a[0]) / wl, wy = (w.b[1] - w.a[1]) / wl;
        if (Math.abs(ux * wx + uy * wy) < 0.92) continue;
        const tol = wg + (+w.thick || 0.2) / 2 + 0.18;
        if (HG.distPtSeg(qm, w.a, w.b) > tol) continue;
        const p0 = (a[0] - w.a[0]) * wx + (a[1] - w.a[1]) * wy, p1 = (c[0] - w.a[0]) * wx + (c[1] - w.a[1]) * wy;
        const ov = Math.min(Math.max(p0, p1), wl) - Math.max(Math.min(p0, p1), 0);
        if (ov >= 0.30) return true;
      }
      return false;
    };
    let extLen = 0;
    for (let i = 0; i < zp.length; i++) {
      const a = zp[i], c = zp[(i + 1) % zp.length];
      if (isExtSeg(a, c)) extLen += HG.d2(a, c);
    }
    if (extLen < 0.35) return null;
    const zbb = HG.bbox(zp), minDim = Math.min(zbb[2] - zbb[0], zbb[3] - zbb[1]);
    const rawW = +ez.width > 0 ? +ez.width : (+ez.area / extLen);
    const maxW = Math.min(1.6, Math.max(2 * bE, minDim * 0.42));
    const maxKE = minDim < 2.6 ? 2 : 10;
    const kE = Math.max(2, Math.min(maxKE, 2 * Math.round(Math.min(rawW, maxW) / (2 * bE))));
    return { bE, kE, isExtSeg, wE: r4(kE * bE), key: bE + ':' + kE };
  }
  function insetPolyEdge(poly, dList) {
    let P = HG.cleanPoly(poly, 1e-9); if (HG.sarea(P) < 0) P = P.slice().reverse();
    const n = P.length; if (n < 4 || dList.length !== n) return null;
    if (n === 4) {
      const E = [];
      for (let i = 0; i < n; i++) {
        const a = P[i], c = P[(i + 1) % n], hz = Math.abs(a[1] - c[1]) < 1e-9;
        if (!hz && Math.abs(a[0] - c[0]) > 1e-9) return null;
        E.push({ a, c, hz, d: dList[i] });
      }
      const lin = E.map(e => { const L = HG.d2(e.a, e.c) || 1; return e.hz ? e.a[1] + e.d * (e.c[0] - e.a[0]) / L : e.a[0] - e.d * (e.c[1] - e.a[1]) / L; });
      const Q = [];
      for (let k = 0; k < n; k++) { const j = (k - 1 + n) % n; Q.push(E[j].hz ? [lin[k], lin[j]] : [lin[j], lin[k]]); }
      for (let k = 0; k < n; k++) { const a = Q[k], c = Q[(k + 1) % n], o = [E[k].c[0] - E[k].a[0], E[k].c[1] - E[k].a[1]], v = [c[0] - a[0], c[1] - a[1]]; if (o[0] * v[0] + o[1] * v[1] < 1e-4 * Math.hypot(o[0], o[1])) return null; }
      const R = HG.cleanPoly(Q.map(q => [r4(q[0]), r4(q[1])]), 1e-9);
      if (R.length < 4 || HG.sarea(R) <= 1e-6 || HG.selfIntersects(R.concat([R[0]]))) return null;
      return R;
    }
    const bands = [], ax = [], ay = [];
    for (let i = 0; i < n; i++) {
      const a = P[i], c = P[(i + 1) % n], hz = Math.abs(a[1] - c[1]) < 1e-9;
      if (!hz && Math.abs(a[0] - c[0]) > 1e-9) return null;
      const pv = P[(i - 1 + n) % n], nxP = P[(i + 2) % n];
      const v0x = a[0] - pv[0], v0y = a[1] - pv[1], v1x = c[0] - a[0], v1y = c[1] - a[1], v2x = nxP[0] - c[0], v2y = nxP[1] - c[1];
      const ref0 = v0x * v1y - v0y * v1x < -1e-9, ref1 = v1x * v2y - v1y * v2x < -1e-9;
      const d = dList[i], dPrev = dList[(i - 1 + n) % n], dNext = dList[(i + 1) % n];
      if (hz) {
        const y0 = Math.min(a[1], a[1] + (c[0] > a[0] ? d : -d)), y1 = Math.max(a[1], a[1] + (c[0] > a[0] ? d : -d));
        let x0 = Math.min(a[0], c[0]), x1 = Math.max(a[0], c[0]);
        if (c[0] > a[0]) { if (ref0) x0 -= dPrev; if (ref1) x1 += dNext; } else { if (ref0) x1 += dPrev; if (ref1) x0 -= dNext; }
        ax.push(x0, x1); ay.push(y0, y1);
        if (y1 - y0 > 1e-9 && x1 - x0 > 1e-9) bands.push([x0, y0, x1, y1]);
      } else {
        const x0 = Math.min(a[0], a[0] + (c[1] > a[1] ? -d : d)), x1 = Math.max(a[0], a[0] + (c[1] > a[1] ? -d : d));
        let y0 = Math.min(a[1], c[1]), y1 = Math.max(a[1], c[1]);
        if (c[1] > a[1]) { if (ref0) y0 -= dPrev; if (ref1) y1 += dNext; } else { if (ref0) y1 += dPrev; if (ref1) y0 -= dNext; }
        ax.push(x0, x1); ay.push(y0, y1);
        if (x1 - x0 > 1e-9 && y1 - y0 > 1e-9) bands.push([x0, y0, x1, y1]);
      }
    }
    const xs = uniq(ax), ys = uniq(ay), nx = xs.length - 1, ny = ys.length - 1;
    if (nx <= 0 || ny <= 0) return null;
    const mask = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      const cy = (ys[j] + ys[j + 1]) / 2;
      for (let i = 0; i < nx; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2;
        if (!HG.pip([cx, cy], P)) continue;
        let blocked = false;
        for (let b = 0; b < bands.length; b++) { const B = bands[b]; if (cx > B[0] && cx < B[2] && cy > B[1] && cy < B[3]) { blocked = true; break; } }
        if (!blocked) mask[j * nx + i] = 1;
      }
    }
    const polys = cellsToPolys(xs, ys, mask);
    if (polys.length !== 1) return null;
    const R = HG.cleanPoly(polys[0].map(q => [r4(q[0]), r4(q[1])]), 1e-9);
    if (R.length < 4 || HG.sarea(R) <= 1e-6 || HG.selfIntersects(R.concat([R[0]]))) return null;
    return R;
  }
  function spiralCanon(poly, b, e, why, wide, neg, _c, extSpec) {
    const no = r => { if (why) why.push(r); return null; };
    let extEdges = null;
    if (extSpec && extSpec.bw && extSpec.isExtSeg) {
      let P0 = HG.cleanPoly(poly, 1e-9); if (HG.sarea(P0) < 0) P0 = P0.slice().reverse();
      const flags = P0.map((a, i) => {
        const c = P0[(i + 1) % P0.length];
        return !!extSpec.isExtSeg(extSpec.bw(a), extSpec.bw(c));
      });
      if (flags.some(Boolean)) extEdges = { P0, flags, bE: extSpec.bE, kE: extSpec.kE };
    }
    if (!extEdges) {
      if (_c && _c.bad) return null;
      if (!why) { const bb0 = HG.bbox(poly); if (Math.min(bb0[2] - bb0[0], bb0[3] - bb0[1]) < 2 * (e + b + R_LOOP) - 1e-5) { if (_c) _c.bad = true; return null; } }
    }
    let W = 0, rings = [], extDList = null;
    if (extEdges) {
      const k0 = seamIdx(poly); if (k0 < 0) return no('seam0');
      W = poly[k0][0];
      const { P0, flags, bE, kE } = extEdges;
      extDList = j => flags.map(isX => isX ? (e + Math.min(j, kE) * bE + Math.max(0, j - kE) * b) : (e + j * b));
      for (let j = 0; j < 400; j++) {
        let R0 = insetPolyEdge(P0, extDList(j)); if (!R0) break;
        if (R0.length > 4 && j >= 2) {
          const Rs = stripNarrow(R0, 0.14);
          if (Rs && Rs.length === 4 && HG.sarea(Rs) > 1e-6) R0 = Rs;
        }
        const k = seamIdx(R0); if (k < 0) break;
        rings.push(R0.slice(k).concat(R0.slice(0, k)));
      }
    } else if (_c && _c.base) {
      W = _c.W; rings = _c.base.slice();
    } else {
      const k0 = seamIdx(poly); if (k0 < 0) { if (_c) _c.bad = true; return no('seam0'); }
      W = poly[k0][0];
      for (let j = 0; j < 400; j++) {
        const R = orthoInset(poly, e + j * b); if (!R.length) break; if (R.length > 1) { if (_c) _c.bad = true; return no('split' + j); }
        const ring = R[0], k = seamIdx(ring);
        if (k < 0) { if (_c) _c.bad = true; return no('seam' + j); }
        rings.push(ring.slice(k).concat(ring.slice(0, k)));
      }
      if (_c) { _c.W = W; _c.base = rings.slice(); }
    }
    /* ★ B56-1 · qadam qat'iy (±2 %): faqat ENG ICHKI ikki halqa orasi b + dIn (dIn ≤ max(2R − b, 0,5 b)):
       - b < 2R — markazdagi ko'prik kesmasi ≥ 2R bo'lsin (B2);
       - markaz teshigi (eng ichki halqa eni) 2R … 1,5 b oralig'iga tushmasa — ichki halqa ichkariga suriladi; oraliq ≤ 1,5 b,
         ya'ni markaz teshigi bilan bir xil chegara (D4: har nuqta trubadan ≤ 0,75 qadam). Kerak bo'lsa eng ichki halqa tashlanadi.
       Qolgan hamma halqalar aynan b da. */
    // wide — faqat partSpirals ning ikkinchi o'tishida (chetdan masofa e variantlari yetmasa); ikki halqali spiralda oraliq ≤ 1,15 b (D3)
    let dIn = 0;
    const base = _c && _c.base ? _c.base : rings.slice();   // ★ I584: neg uchun
    if (!PROTO && rings.length >= 2) {
      const thinOf = g => { const q = HG.bbox(g); return Math.min(q[2] - q[0], q[3] - q[1]); };
      const need = Math.max(0, 2 * R_LOOP - b);
      for (let tr = 0; tr < 2 && rings.length >= 2; tr++) {
        const j = rings.length - 1, t0 = thinOf(rings[j]), dMax = wide ? Math.max(need, (j >= 2 ? (extEdges ? 0.48 : 0.4) : 0.15) * b) : need;
        // wide: eng ichki halqa eni ≈ max(2R, b); extEdges da t0 < 2R bo'lsa tashqariga ≤ 0.14 b kengaytirish ham mumkin
        let d = wide ? Math.min(dMax, Math.max(need, (t0 - Math.max(2 * R_LOOP, b)) / 2)) : need;
        if (wide && extEdges && t0 < 2 * R_LOOP - 1e-6 && t0 + 0.28 * b >= 2 * R_LOOP - 1e-6 && j > extEdges.kE) {
          d = r4(Math.max(-0.14 * b, -(2 * R_LOOP + 0.002 - t0) / 2));
        }
        const okRange = (d >= 0 && d <= dMax + 1e-9) || (d < 0 && d >= -0.14 * b - 1e-9 && b + d >= Math.max(0.85 * b, 2 * R_LOOP) - 1e-6);
        if (okRange && t0 - 2 * d >= 2 * R_LOOP - 1e-6 && t0 - 2 * d <= markazMax(b) + 1e-6) {
          if (Math.abs(d) < 1e-9) break;
          if (extEdges) {
            const R = insetPolyEdge(extEdges.P0, extDList(j).map(v => v + d));
            if (R) { const k = seamIdx(R); if (k >= 0) { rings[j] = R.slice(k).concat(R.slice(0, k)); dIn = d; break; } }
          } else {
            const R = orthoInset(poly, e + j * b + d);
            if (R.length === 1) { const k = seamIdx(R[0]); if (k >= 0) { rings[j] = R[0].slice(k).concat(R[0].slice(0, k)); dIn = d; break; } }
          }
        }
        if (!wide && need < 1e-9) break;
        rings.pop();
      }
    }
    /* ★ I584: spiral yig'ish halqalar to'plamidan (yasa) — avval odatdagi halqalar, keyin (neg) oxirgi ikki oraliq variantlari */
    const yasa = (rings, dIn, gMin) => {
    rings = rings.slice();
    let J = rings.length; if (J < 2) return no('J<2');
    let jIn = J - 1, gIn = rings[jIn];
    if (extEdges && gIn.length !== 4) {
      const mr = HU.mainRect(gIn);
      if (mr) {
        const g4 = [[mr.x1, mr.y1], [mr.x0, mr.y1], [mr.x0, mr.y0], [mr.x1, mr.y0]];
        rings[jIn] = g4; gIn = g4;
        for (let st = 0; st < 8; st++) {
          const qb = HG.bbox(gIn), tn = Math.min(qb[2] - qb[0], qb[3] - qb[1]);
          if (tn <= markazMax(b) + 1e-6) break;
          const Rnx = orthoInset(gIn, b);
          if (Rnx.length !== 1) break;
          const kx = seamIdx(Rnx[0]); if (kx < 0) break;
          const gn = Rnx[0].slice(kx).concat(Rnx[0].slice(0, kx)), qb2 = HG.bbox(gn);
          if (Math.min(qb2[2] - qb2[0], qb2[3] - qb2[1]) < 2 * R_LOOP - 1e-6) break;
          rings.push(gn); gIn = gn;
        }
        const qbf = HG.bbox(gIn), tnf = Math.min(qbf[2] - qbf[0], qbf[3] - qbf[1]);
        if (wide && tnf > markazMax(b) + 1e-6) {
          const da = r4(Math.min(0.48 * b, (tnf - Math.max(2 * R_LOOP, b)) / 2));
          if (da > 1e-6 && tnf - 2 * da <= markazMax(b) + 1e-6 && tnf - 2 * da >= 2 * R_LOOP - 1e-6) {
            const Ra = orthoInset(gIn, da);
            if (Ra.length === 1) { const ka = seamIdx(Ra[0]); if (ka >= 0) { gIn = Ra[0].slice(ka).concat(Ra[0].slice(0, ka)); rings[rings.length - 1] = gIn; dIn = r4(dIn + da); } }
          }
        }
        J = rings.length; jIn = J - 1;
      }
    }
    const odd = jIn % 2 === 0, jS = odd ? jIn : jIn - 1, jR = odd ? jIn - 1 : jIn;
    const rbI = HG.bbox(gIn), wI = rbI[2] - rbI[0], hI = rbI[3] - rbI[1];
    if (gIn.length !== 4) return no('inner4');
    const thin = Math.min(wI, hI); if (thin < 2 * R_LOOP - 1e-6 || thin > markazMax(b) + 1e-6) return no('thin' + thin.toFixed(3));
    const top = j => rings[j][0][1], rightX = j => rings[j][0][0], bot = j => HG.bbox(rings[j])[1];
    const lap = (j, xs, yEnd) => {
      const g = rings[j], out = [[xs, top(j)]];
      for (let i = 1; i < g.length; i++) out.push(g[i]);
      out.push([g[g.length - 1][0], yEnd]);
      return out;
    };
    const lastRight = j => rings[j][rings[j].length - 1];
    const tryOrient = vert => {
      const S = [], R = [];
      let yc = null;
      if (vert) {
        if (extEdges) {
          const brLen = Math.abs(rightX(jS) - rightX(jR));
          if (brLen < 2 * R_LOOP - 1e-6) return no('ycBr');
          const topGap = Math.max(1e-4, odd ? (top(jR) - top(jS)) : (top(jS) - top(jR)));
          const minTopC = Math.max(extEdges.bE, Math.min(b, topGap));
          yc = odd ? (top(jS) - topGap) : (top(jR) - topGap - dIn);
          if (yc - lastRight(jS)[1] < 2 * R_LOOP - 1e-6 || yc - lastRight(jR)[1] < 2 * R_LOOP - 1e-6) {
            yc = Math.min(top(jS), top(jR)) - Math.max(extEdges.bE, 0.85 * Math.min(b, extEdges.bE));
          }
          if ((odd ? (top(jS) - yc) : (top(jR) - yc)) < extEdges.bE - 1e-6) return no('ycTop');
        } else {
          yc = odd ? top(jS) - b : top(jS) - 2 * b - dIn;
        }
        if (yc - lastRight(jS)[1] < 2 * R_LOOP - 1e-6 || yc - lastRight(jR)[1] < 2 * R_LOOP - 1e-6) return no('yc');
      } else {
        if (rings[jR].length !== 4 && !odd) return no('H4');
        if (extEdges) {
          const gLim = Math.min(b, extEdges.bE) - 1e-6;
          if (Math.abs(bot(jR) - bot(jS)) < gLim || Math.abs(top(jS) - top(jR)) < gLim) return no('Hbot');
          if (odd && Math.abs(bot(jS) - bot(jR)) < 2 * R_LOOP - 1e-6) return no('Hbr');
          if (!odd && Math.abs(rightX(jS) - rightX(jR)) < 2 * R_LOOP - 1e-6) return no('HbrR');
        } else {
          if (Math.abs(Math.abs(bot(jR) - bot(jS)) - (b + dIn)) > 1e-6) return no('Hbot');
        }
      }
      for (let j = 0; j <= jS; j += 2) {
        const xs = j === 0 ? W : rightX(j - 2);
        if (j < jS) { S.push(...lap(j, xs, top(j + 2))); continue; }
        if (vert) S.push(...lap(j, xs, yc));
        else if (!odd) S.push(...lap(j, xs, bot(jR)));
        else { const g = rings[j]; if (g.length !== 4) return null; S.push([xs, top(j)], g[1], g[2], [rightX(jR), g[2][1]], [rightX(jR), bot(jR)]); }
      }
      for (let j = 1; j <= jR; j += 2) {
        const xs = j === 1 ? W : rightX(j - 2);
        if (j < jR) { R.push(...lap(j, xs, top(j + 2))); continue; }
        const g = rings[j];
        if (vert) R.push(...lap(j, xs, yc));
        else if (!odd) R.push([xs, top(j)], g[1], g[2], [rightX(jS), g[2][1]]);
        else { if (g.length !== 4 && (!extEdges || Math.abs(lastRight(j)[0] - rightX(j)) > 1e-5 || Math.abs(lastRight(j)[1] - bot(j)) > 1e-5)) return null; R.push([xs, top(j)], ...g.slice(1)); }
      }
      const path = HG.clean(S.concat(R.reverse()).map(p => [r4(p[0]), r4(p[1])]), 1e-7);
      const seR = rings.length >= 2 ? r4(W - rightX(1)) : b;
      return { path, rings: J, b, e, vert, dIn, seR, isEz: !!extEdges, gMin: extEdges ? Math.min(b, extEdges.bE, gMin) : gMin, sLen: HG.plen2(HG.clean(S.map(p => [r4(p[0]), r4(p[1])]))) };
    };
    const orients = extEdges ? (hI >= wI ? [true, false] : [false, true]) : [hI >= wI];
    for (const vTry of orients) {
      const rY = tryOrient(vTry);
      if (rY) return rY;
    }
    return null;
    };
    const birinchi = yasa(rings, dIn, b);
    if (extEdges) {
      if (birinchi) return birinchi;
      if (!wide) {
        const wAlt = spiralCanon(poly, b, e, why, true, neg, null, extSpec);
        if (wAlt) return wAlt;
      }
      if (extEdges.kE > 2) return spiralCanon(poly, b, e, why, wide, neg, null, Object.assign({}, extSpec, { kE: extEdges.kE - 2 }));
      return spiralCanon(poly, b, e, why, wide, neg, _c, null);
    }
    if (birinchi || !neg || PROTO) return birinchi;
    if (_c && _c.negDone) return _c.negRes;
    const negSave = r => { if (_c) { _c.negDone = true; _c.negRes = r; } return r; };
    /* ★ I584 (devordan 10 sm, Muzaffar 20.10.2026; S2: «охирги 1 ёки 2 шагни бироз кичрайтириш ёки кенгайтириш»): devor tomoni
       surilmaydi, shuning uchun markaz (teshik 2R … 1,5 b, ko'prik uchun cho'ziq) odatdagi halqalar bilan chiqmasa — OXIRGI IKKI oraliq
       o'zgaradi: eng ichki halqa D ga, undan oldingisi D/2 ga suriladi; har oraliq b + D/2 ∈ [0,86 b; 1,35 b] (B4), ko'prik — selfCheck.
       1) ikki o'qda bir xil D (orthoInset); 2) to'rtburchak markazda har o'qda alohida Dx, Dy (kvadrat xonada teshik cho'ziq bo'lsin).
       Tashqi halqa (devordan 10 sm) va qolgan halqalar aynan b da. Arzonidan boshlab sinaladi. */
    const thinOf = g => { const q = HG.bbox(g); return Math.min(q[2] - q[0], q[3] - q[1]); };
    const yaroq = r => !!r && !selfCheck(r.path, b, null, r.gMin < b ? Math.min(0.85, 0.97 * r.gMin / b) : 0.85);   // variant geometriyasi (B2, B4) — keyingisini to'smasin
    const lo = Math.max(2 * R_LOOP, 0.86 * b), hi = markazMax(b), gOk = D => { const g = b + D / 2; return g >= 0.86 * b - 1e-9 && g <= 1.35 * b + 1e-9; };   // tekshiruvchi B4 (≥ 0,85 b); burilish (B2) — selfCheck
    const aylan = g => { const k = seamIdx(g); return k < 0 ? null : g.slice(k).concat(g.slice(0, k)); };
    const J0s = [base.length - 1, base.length, base.length + 1].filter(J0 => J0 >= 3 && J0 - 3 < base.length);
    const t0 = thinOf(poly), cand = [];
    // D/2 — butun mm (oraliqlar b + D/2 mm da; teshik [lo, hi] ichida qoladi)
    const mm2 = v => r4(Math.round(v / 0.002) * 0.002);
    J0s.forEach(J0 => { const t = t0 - 2 * (e + (J0 - 1) * b), T = Math.min(hi, Math.max(lo, t)), D0 = mm2((t - T) / 2);
      for (const D of [D0, r4(D0 + 0.002), r4(D0 - 0.002)]) if (gOk(D) && t - 2 * D <= hi + 1e-9 && t - 2 * D >= lo - 1e-9) { cand.push({ J0, D, cost: Math.abs(D) }); break; } });
    cand.sort((u, v) => u.cost - v.cost);
    for (const c of cand) {
      const g2 = orthoInset(poly, e + (c.J0 - 2) * b + c.D / 2), g1 = orthoInset(poly, e + (c.J0 - 1) * b + c.D);
      if (g1.length !== 1 || g2.length !== 1) continue; const a2 = aylan(g2[0]), a1 = aylan(g1[0]); if (!a1 || !a2) continue;
      const r = yasa(base.slice(0, c.J0 - 2).concat([a2, a1]), r4(c.D / 2), Math.min(b, b + c.D / 2)); if (yaroq(r)) return negSave(r);
    }
    const DS = []; for (let k = -3; k <= 7; k++) DS.push(mm2(k * 0.1 * b));
    const cand2 = [];
    J0s.forEach(J0 => { const g3 = base[J0 - 3]; if (g3.length !== 4) return; const q = HG.bbox(g3), W3 = q[2] - q[0], H3 = q[3] - q[1];
      DS.forEach(dx => { if (!gOk(dx)) return; DS.forEach(dy => { if (!gOk(dy)) return; const w = W3 - 4 * b - 2 * dx, h = H3 - 4 * b - 2 * dy, th = Math.min(w, h);
        if (th < lo - 1e-9 || th > hi + 1e-9 || Math.max(w, h) < b + 2 * R_LOOP - 1e-9) return;   // ko'prik: teshik bo'yi ≥ b + 2R (yc)
        cand2.push({ J0, q, dx, dy, cost: (dx && dy ? 1 : 0) + Math.abs(dx) + Math.abs(dy) }); }); }); });   // avval faqat bir o'q o'zgaradi (farqli oraliq kam)
    cand2.sort((u, v) => u.cost - v.cost);
    const rect = (q, a, c) => aylan([[q[0] + a, q[1] + c], [q[2] - a, q[1] + c], [q[2] - a, q[3] - c], [q[0] + a, q[3] - c]].map(p => [r4(p[0]), r4(p[1])]));
    for (const c of cand2.slice(0, 16)) {
      const a2 = rect(c.q, b + c.dx / 2, b + c.dy / 2), a1 = rect(c.q, 2 * b + c.dx, 2 * b + c.dy); if (!a1 || !a2) continue;
      const r = yasa(base.slice(0, c.J0 - 2).concat([a2, a1]), r4(c.dy / 2), Math.min(b, b + c.dx / 2, b + c.dy / 2)); if (yaroq(r)) return negSave(r);
    }
    /* ★ I584 §3.2 (Muzaffar 21.10.2026: «Марказ кенгроқ, қолгани 10 см»): b < 2R da markaz ko'prigi — eng ichki oraliq g1 ∈ [2R; 0,20],
       undan oldingisi g2 — §3.1 (0,86 … 1,35 b); har o'qda alohida (kvadrat markazda ko'prik cho'ziq). Tashqi halqalar aynan b da */
    if (b < 2 * R_LOOP - 1e-9) {
      const G2 = [], G1 = []; for (let g = Math.ceil(0.86 * b * 1000) / 1000; g <= 1.35 * b + 1e-9; g = r4(g + 0.005)) G2.push(r4(g)); for (let g = 2 * R_LOOP; g <= KOPRIK_MAX + 1e-9; g = r4(g + 0.01)) G1.push(r4(g));
      const cand3 = [];
      J0s.forEach(J0 => { const g3 = base[J0 - 3]; if (g3.length !== 4) return; const q = HG.bbox(g3), W3 = q[2] - q[0], H3 = q[3] - q[1];
        G2.forEach(gx2 => G1.forEach(gx1 => { const w = W3 - 2 * (gx2 + gx1); if (w < 2 * R_LOOP - 1e-9 || w > KOPRIK_MAX + 1e-9 + 0.1) return;
          G2.forEach(gy2 => G1.forEach(gy1 => { const h = H3 - 2 * (gy2 + gy1), th = Math.min(w, h); if (h < 2 * R_LOOP - 1e-9) return;
            if (th > KOPRIK_MAX + 1e-9 || Math.max(w, h) < b + 2 * R_LOOP - 1e-9) return;
            cand3.push({ J0, q, gx2, gx1, gy2, gy1, cost: Math.abs(gx2 - b) + Math.abs(gy2 - b) + (gx1 - 2 * R_LOOP) + (gy1 - 2 * R_LOOP) }); })); })); });
      cand3.sort((u, v) => u.cost - v.cost);
      const rect2 = (q, ax, ay) => aylan([[q[0] + ax, q[1] + ay], [q[2] - ax, q[1] + ay], [q[2] - ax, q[3] - ay], [q[0] + ax, q[3] - ay]].map(p => [r4(p[0]), r4(p[1])]));
      for (const c of cand3.slice(0, 24)) {
        const a2 = rect2(c.q, c.gx2, c.gy2), a1 = rect2(c.q, c.gx2 + c.gx1, c.gy2 + c.gy1); if (!a1 || !a2) continue;
        const r = yasa(base.slice(0, c.J0 - 2).concat([a2, a1]), r4(c.gy1 - b), Math.min(b, c.gx2, c.gy2)); if (yaroq(r)) return negSave(r);
      }
    }
    return negSave(null);
  }
  /* eshik «tili» kabi tor chiqiq: ichkarisida ikkita halqa oyog'i qadamdan keng qolmasin (bo'shliq) — chiqiq yonlaridan teng qisqartiriladi */
  let fpKatta = false;   // ★ I584: oxirgi fitProtrusions uzun (≥ 1 m) chiqiqni kesdimi
  function fitProtrusions(poly, b, e, qat) {   // ★ I584: qat — devor tomoni qat'iy (chiqiq yonlari surilmaydi)
    if (poly.length <= 4) return poly;
    const mr = HU.mainRect(poly); if (!mr) return poly;
    const C = cellsOf(poly, [mr.x0, mr.x1], [mr.y0, mr.y1]), { xs, ys, nx, ny, mask } = C, inMR = (i, j) => xs[i] >= mr.x0 - 1e-9 && xs[i + 1] <= mr.x1 + 1e-9 && ys[j] >= mr.y0 - 1e-9 && ys[j + 1] <= mr.y1 + 1e-9;
    const rest = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (mask[j * nx + i] && !inMR(i, j)) rest[j * nx + i] = 1;
    const comps = cellsToPolys(xs, ys, rest); if (!comps.length) return poly;
    const keep = new Uint8Array(nx * ny); for (let q = 0; q < nx * ny; q++) keep[q] = mask[q] && !rest[q] ? 1 : 0;
    let ex = [], ey = [], shrink = [];
    comps.forEach(cp => {
      const cb = HG.bbox(cp);
      const side = Math.abs(cb[0] - mr.x1) < 1e-6 ? 'E' : Math.abs(cb[2] - mr.x0) < 1e-6 ? 'W' : Math.abs(cb[1] - mr.y1) < 1e-6 ? 'N' : Math.abs(cb[3] - mr.y0) < 1e-6 ? 'S' : null;
      if (!side) { shrink.push({ cb, d: 0, along: null }); return; }
      const along = side === 'E' || side === 'W' ? 'y' : 'x', a0 = along === 'y' ? cb[1] : cb[0], a1 = along === 'y' ? cb[3] : cb[2], w = a1 - a0;
      const f0 = along === 'y' ? Math.abs(a0 - mr.y0) < 1e-6 : Math.abs(a0 - mr.x0) < 1e-6, f1 = along === 'y' ? Math.abs(a1 - mr.y1) < 1e-6 : Math.abs(a1 - mr.x1) < 1e-6;
      // chiqiqqa k + 1 ta halqa kiradi; eng ichkisining oralig'i t ≈ b bo'lsin (≥ 2R — burilish, ≤ 1,4 b — bo'shliq qolmasin)
      const k = Math.floor((w - 2 * e - 2 * R_LOOP) / (2 * b) + 1e-9);
      if (k < 0) { if (qat && Math.max(cb[2] - cb[0], cb[3] - cb[1]) >= 1.0) fpKatta = true; shrink.push({ cb, cut: true }); return; }   // halqa sig'maydi — chiqiq tashlanadi (★ I584: ≥ 1 m — devor bo'ylab, 10 sm buziladi)
      const kichik = Math.max(cb[2] - cb[0], cb[3] - cb[1]) < 1.0;   // ★ I584: eshik ostidagi «til» (< 1 m) — avvalgidek toraytiriladi; devor bo'ylab uzun chiqiq — yo'q
      const t = w - 2 * e - 2 * k * b, d = (!qat || kichik) && t > 1.4 * b ? t - b : 0;
      shrink.push({ cb, along, lo: f0 && !f1 ? a0 : f1 && !f0 ? a0 + d : a0 + d / 2, hi: f0 && !f1 ? a1 - d : f1 && !f0 ? a1 : a1 - d / 2, d });
    });
    if (!shrink.some(s => s.cut || s.d > 0)) return poly;
    // qisqartirilgan chiqiqlar bilan poligon qayta yig'iladi
    shrink.forEach(s => { if (s.d > 0) { if (s.along === 'y') ey.push(s.lo, s.hi); else ex.push(s.lo, s.hi); } });
    const C2 = cellsOf(poly, [mr.x0, mr.x1].concat(ex), [mr.y0, mr.y1].concat(ey)), mk = new Uint8Array(C2.nx * C2.ny);
    for (let j = 0; j < C2.ny; j++) for (let i = 0; i < C2.nx; i++) {
      if (!C2.mask[j * C2.nx + i]) continue; const c = [(C2.xs[i] + C2.xs[i + 1]) / 2, (C2.ys[j] + C2.ys[j + 1]) / 2];
      const s = shrink.find(q => c[0] > q.cb[0] && c[0] < q.cb[2] && c[1] > q.cb[1] && c[1] < q.cb[3]);
      if (s && s.cut) continue;
      if (s && s.d > 0) { const v = s.along === 'y' ? c[1] : c[0]; if (v < s.lo || v > s.hi) continue; }
      mk[j * C2.nx + i] = 1;
    }
    const P = cellsToPolys(C2.xs, C2.ys, mk); return P.length === 1 ? P[0] : poly;
  }

  /* ---------- konturni tekshirish (tekshiruvchidagi B2, B3, B4 qoidalari; qoplanish) ---------- */
  const turnAt = (P, i) => { const a = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], c = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], la = Math.hypot(a[0], a[1]), lc = Math.hypot(c[0], c[1]); if (la < 1e-9 || lc < 1e-9) return 0; return Math.acos(Math.max(-1, Math.min(1, (a[0] * c[0] + a[1] * c[1]) / (la * lc)))) * 180 / Math.PI; };
  function selfCheck(P, pitch, R, limF) {
    R = R || R_LOOP; const n = P.length; let bad = 0;
    const th = P.map((p, i) => i === 0 || i === n - 1 ? 0 : turnAt(P, i)), t = th.map(a => a > 1 ? R * Math.tan(Math.min(a, 179) * Math.PI / 360) : 0);
    for (let i = 1; i < n; i++) if (HG.d2(P[i - 1], P[i]) + 0.001 < t[i - 1] + t[i]) bad++;
    for (let i = 1; i < n - 1; i++) { const a = th[i]; if (a > 1 && Math.abs(a - 45) > 1 && Math.abs(a - 90) > 1) bad++; }
    const lim = (limF || 0.85) * pitch;   // ★ I584: eng ichki oraliq kichraygan bo'lsa (b + dIn) — shunga yaqin chegara
    // ★ I584: kesmalar chegaraviy to'rtburchagi lim dan uzoq bo'lsa — juft o'tkaziladi (natija o'sha; 0,10 m qadamda yo'l uzun, tezlik uchun)
    const x0 = [], x1 = [], y0 = [], y1 = []; for (let i = 0; i < n - 1; i++) { x0.push(Math.min(P[i][0], P[i + 1][0])); x1.push(Math.max(P[i][0], P[i + 1][0])); y0.push(Math.min(P[i][1], P[i + 1][1])); y1.push(Math.max(P[i][1], P[i + 1][1])); }
    for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n - 1; j++) {
      if (x0[j] > x1[i] + lim || x1[j] < x0[i] - lim || y0[j] > y1[i] + lim || y1[j] < y0[i] - lim) continue;
      const a = P[i], c = P[i + 1], d = P[j], e = P[j + 1];
      const dd = HG.segInt(a, c, d, e, 1e-6) ? 0 : Math.min(HG.distPtSeg(a, d, e), HG.distPtSeg(c, d, e), HG.distPtSeg(d, a, c), HG.distPtSeg(e, a, c));
      if (dd + 1e-6 < lim) bad++;
    }
    return bad;
  }
  // zona chetidan p0 dan uzoq nuqtalar 0.75·p0 ichida trubaga ega bo'lmasa — bo'sh joy, m² (tekshiruvchidagi D4 to'ri, 0,05 m).
  // Tezlik uchun: qismning tekshiriladigan nuqtalari bir marta hisoblanadi (kesh), truba qamrovi esa to'rga «chiziladi».
  const holeCache = new Map();
  /* ★ B64-3: partSpirals sof — natija model bo'yicha saqlanadi (zoneLoops qayta chaqirilganda: taqiq tuzatish, chiziqlarni surish). Har olishda nusxa */
  const spirCache = new WeakMap();
  function spirC(m, key, fn) { let M = spirCache.get(m); if (!M) spirCache.set(m, M = new Map()); let r = M.get(key); if (!r) { r = fn(); if (M.size > 3000) M.clear(); M.set(key, r); } return r.map(c => Object.assign({}, c, { path: c.path.map(q => q.slice()) })); }
  function holes(zonePoly, part, paths, p0) {
    const H = 0.05, bb = HG.bbox(part), key = JSON.stringify(part) + '|' + p0 + '|' + zonePoly.length + ':' + zonePoly[0];
    let G = holeCache.get(key);
    if (!G) {
      const nx = Math.max(0, Math.ceil((bb[2] - bb[0] - H / 2) / H)), ny = Math.max(0, Math.ceil((bb[3] - bb[1] - H / 2) / H)), ok = new Uint8Array(nx * ny);
      const dPoly = p => { let mn = Infinity; for (let i = 0; i < zonePoly.length; i++) mn = Math.min(mn, HG.distPtSeg(p, zonePoly[i], zonePoly[(i + 1) % zonePoly.length])); return mn; };
      let cnt = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = [bb[0] + H / 2 + i * H, bb[1] + H / 2 + j * H]; if (p[0] >= bb[2] || p[1] >= bb[3]) continue; if (!HG.pip(p, part) || dPoly(p) < p0) continue; ok[j * nx + i] = 1; cnt++; }
      G = { nx, ny, ok, cnt }; if (holeCache.size > 4000) holeCache.clear(); holeCache.set(key, G);
    }
    if (!G.cnt) return 0;
    const { nx, ny, ok } = G, r = d4R(p0), cov = new Uint8Array(nx * ny);
    const X = i => bb[0] + H / 2 + i * H, Y = j => bb[1] + H / 2 + j * H;
    paths.forEach(P => { for (let k = 1; k < P.length; k++) { const a = P[k - 1], c = P[k];
      const j0 = Math.max(0, Math.floor((Math.min(a[1], c[1]) - r - bb[1] - H / 2) / H)), j1 = Math.min(ny - 1, Math.ceil((Math.max(a[1], c[1]) + r - bb[1] - H / 2) / H));
      if (Math.abs(a[1] - c[1]) < 1e-9) {   // yotiq kesma: har qatorda qamrov oralig'i to'g'ridan-to'g'ri
        const xl = Math.min(a[0], c[0]), xr = Math.max(a[0], c[0]);
        for (let j = j0; j <= j1; j++) { const dy = Y(j) - a[1]; if (Math.abs(dy) > r) continue; const hw = Math.sqrt(r * r - dy * dy), i0 = Math.max(0, Math.ceil((xl - hw - bb[0] - H / 2) / H - 1e-9)), i1 = Math.min(nx - 1, Math.floor((xr + hw - bb[0] - H / 2) / H + 1e-9)); for (let i = i0; i <= i1; i++) cov[j * nx + i] = 1; }
        continue;
      }
      const i0 = Math.max(0, Math.floor((Math.min(a[0], c[0]) - r - bb[0] - H / 2) / H)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a[0], c[0]) + r - bb[0] - H / 2) / H));
      if (Math.abs(a[0] - c[0]) < 1e-9) {   // tik kesma
        const yl = Math.min(a[1], c[1]), yr = Math.max(a[1], c[1]);
        for (let i = i0; i <= i1; i++) { const dx = X(i) - a[0]; if (Math.abs(dx) > r) continue; const hw = Math.sqrt(r * r - dx * dx), jj0 = Math.max(0, Math.ceil((yl - hw - bb[1] - H / 2) / H - 1e-9)), jj1 = Math.min(ny - 1, Math.floor((yr + hw - bb[1] - H / 2) / H + 1e-9)); for (let j = jj0; j <= jj1; j++) cov[j * nx + i] = 1; }
        continue;
      }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * nx + i; if (cov[q]) continue; if (HG.distPtSeg([X(i), Y(j)], a, c) <= r) cov[q] = 1; } } });
    let n = 0; for (let q = 0; q < ok.length; q++) if (ok[q] && !cov[q]) n++;
    return n * H * H;
  }

  /* ★ I584 · Muzaffar aka (20.10.2026): «Чизишда девордан қочиришни доимий 10 см қилиб белгилаш керак».
     Qism chegarasining devor bo'lmagan tomonlari (chok, qismlar kesigi, to'siq — zona chetida yotmagan) d ga ichkariga suriladi
     (d < 0 — tashqariga), devor tomoni (zona cheti) joyida qoladi. Ortogonal poligon: har qirra o'z chizig'i bo'yicha suriladi, uchlar —
     qo'shni chiziqlar kesishmasi; bir chiziqda devor va chok qismlari bo'lsa — orasiga nol uzunlikdagi bog'lovchi (pog'ona).
     Qirra yo'qolsa, teskari bo'lsa yoki poligon o'zini kesib qolsa — null (bu variant olinmaydi). */
  function sidesShift(part, zp, d, devor) {   // devor(q, n) — q nuqtadan tashqi normal n bo'ylab devor tanasi bormi
    let P = HG.cleanPoly(part, 1e-9); if (HG.sarea(P) < 0) P = P.slice().reverse();
    if (Math.abs(d) < 1e-9) return P;
    const n = P.length, E = [];
    for (let i = 0; i < n; i++) {
      const a = P[i], c = P[(i + 1) % n], hz = Math.abs(a[1] - c[1]) < 1e-9; if (!hz && Math.abs(a[0] - c[0]) > 1e-9) return null;
      const L = HG.d2(a, c), ts = [0, 1];
      zp.forEach(q => { if (HG.distPtSeg(q, a, c) > 1e-6) return; const t = ((q[0] - a[0]) * (c[0] - a[0]) + (q[1] - a[1]) * (c[1] - a[1])) / (L * L); if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); });
      ts.sort((u, v) => u - v);
      /* bir chiziqda devor va chok bo'lsa — butun chiziq devor: chok qismini surish 10 sm li pog'ona beradi, unda truba R = 80 mm
         bilan bukilmaydi va hamma halqada o'yiq qoladi. Truba chiziq bo'ylab to'g'ri, devordan 10 sm (chokdagi qo'shni bilan oraliq ≈ b/2) */
      let hamDevor = false; const nO = [(c[1] - a[1]) / L, -(c[0] - a[0]) / L];   // CCW: tashqi normal
      for (let k = 1; k < ts.length; k++) for (const w of [0.25, 0.5, 0.75]) { const u = ts[k - 1] + (ts[k] - ts[k - 1]) * w, q = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u];
        if (onPoly(q, zp) && (!devor || devor(q, nO))) hamDevor = true; }   // zona chetida VA orqasida devor (bir xonadagi ikki zona orasi — chok)
      for (let k = 1; k < ts.length; k++) {
        const p0 = [a[0] + (c[0] - a[0]) * ts[k - 1], a[1] + (c[1] - a[1]) * ts[k - 1]], p1 = [a[0] + (c[0] - a[0]) * ts[k], a[1] + (c[1] - a[1]) * ts[k]];
        const wall = hamDevor, q = E[E.length - 1];
        if (q && !q.con && q.hz === hz && q.wall === wall) { q.c = p1; continue; }   // bir xil turdagi davomi — bitta qirra
        if (q && !q.con && q.hz === hz) E.push({ a: p0, c: p0, hz: !hz, wall: true, con: true });   // devor ↔ chok shu chiziqda: pog'ona
        E.push({ a: p0, c: p1, hz, wall });
      }
    }
    if (E.length > 1 && !E[0].con && !E[E.length - 1].con && E[0].hz === E[E.length - 1].hz) {
      const f = E[0], l = E[E.length - 1];
      if (f.wall === l.wall) { f.a = l.a; E.pop(); } else E.push({ a: f.a, c: f.a, hz: !f.hz, wall: true, con: true });
    }
    // har qirra chizig'i: CCW da tashqi normal (u_y, −u_x); ichkariga s = d (chok) yoki 0 (devor, bog'lovchi)
    const lin = E.map(e => { const L = HG.d2(e.a, e.c) || 1, s = e.wall ? 0 : d;
      return e.hz ? e.a[1] + s * (e.c[0] - e.a[0]) / L : e.a[0] - s * (e.c[1] - e.a[1]) / L; });
    const m = E.length, Q = [];
    for (let k = 0; k < m; k++) { const j = (k - 1 + m) % m; Q.push(E[j].hz ? [lin[k], lin[j]] : [lin[j], lin[k]]); }
    for (let k = 0; k < m; k++) { if (E[k].con) continue; const a = Q[k], c = Q[(k + 1) % m], o = [E[k].c[0] - E[k].a[0], E[k].c[1] - E[k].a[1]], v = [c[0] - a[0], c[1] - a[1]];
      if (o[0] * v[0] + o[1] * v[1] < 1e-4 * Math.hypot(o[0], o[1])) return null; }
    const R = HG.cleanPoly(Q.map(q => [r4(q[0]), r4(q[1])]), 1e-9);
    if (R.length < 4 || HG.sarea(R) <= 1e-6 || HG.selfIntersects(R.concat([R[0]]))) return null;
    return R;
  }

  /* ---------- qism uchun spiral variantlari ---------- */
  function partSpirals(part, p, opts) {
    opts = opts || {}; const bbW = HG.bbox(part), out = [];
    /* ★ I584: eW — devor tomonidan (zona chetidan) birinchi truba o'qigacha, qadamdan qat'i nazar (zona xonadan wallGap ichkarida:
       0,1 − 0,1 = 0 — truba o'qi zona chetida, devordan aynan 0,10 m). Chok tomonida — avvalgidek e = b · ef (≈ b/2).
       Devor tomoni surilmaydi (shrinks yo'q): qadamni moslash — faqat eng ichki halqa oralig'i (S2). PROTO da — avvalgidek. */
    let eW = PROTO || opts.eW == null ? null : opts.eW; const takror = new Set();
    // qismda devor tomoni (10 sm qoidasi) bo'lmasa — avvalgidek (ef, shrinks): masalan, zona devordan uzoq (eski loyiha) yoki faqat choklar
    if (eW != null && opts.devor && opts.zp) { const zp = opts.zp; let P0 = HG.cleanPoly(part, 1e-9); if (HG.sarea(P0) < 0) P0 = P0.slice().reverse(); let bor = false;
      for (let i = 0; i < P0.length && !bor; i++) { const a = P0[i], c = P0[(i + 1) % P0.length], L = HG.d2(a, c) || 1, n = [(c[1] - a[1]) / L, -(c[0] - a[0]) / L]; if (L < 0.6) continue;   // eshik «tili» yonlari (devor qalinligi) — hisob emas
        for (const w of [0.25, 0.5, 0.75]) { const q = [a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w]; if (onPoly(q, zp) && opts.devor(q, n)) { bor = true; break; } } }
      if (!bor) eW = null; }
    // halqalar orasi ≥ 2R (0,16 m): markazdagi ko'prik (S va R halqalari orasida, eni b) ikki 90° burilish orasida — B2 (R = 80 mm).
    // Shuning uchun 0,15 m qadamli zonada halqalar orasi 0,16 m (D3: ±15 % ichida)
    const bs = (opts.bs || qadamF(p)).map(f => r4(p * f)).filter(b => !PROTO || b >= 2 * R_LOOP - 1e-9);   // ★ B56-1
    const codes = opts.codes || CODES, zp = opts.zp;
    // to'rtburchak qismda zona chegarasidagi tomonlar ichkariga surilishi mumkin (chekka ≤ 1,6 p — D4); kesik va chok tomonida chekka ≈ b/2
    const rc = HG.asRect(part), onB = (a, c) => zp && onPoly([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], zp);
    const sides = rc ? { W: onB([rc.x0, rc.y0], [rc.x0, rc.y1]), E: onB([rc.x1, rc.y0], [rc.x1, rc.y1]), S: onB([rc.x0, rc.y0], [rc.x1, rc.y0]), N: onB([rc.x0, rc.y1], [rc.x1, rc.y1]) } : null;
    const shrinks = (b, e) => {   // [{dx0, dx1, dy0, dy1}] — markaz halqasi ingichka bo'lishi uchun
      const out = [{ x0: 0, x1: 0, y0: 0, y1: 0 }]; if (!rc || eW != null) return out;   // ★ I584: devordan 10 sm o'zgarmaydi
      const dmax = Math.max(0, Math.min(1.6 * p, 0.33) - e);
      [['x', rc.x1 - rc.x0, 'W', 'E'], ['y', rc.y1 - rc.y0, 'S', 'N']].forEach(([ax, N, s0, s1]) => {
        const k = (sides[s0] ? 1 : 0) + (sides[s1] ? 1 : 0); if (!k) return;
        for (let J = 2; J < 60; J++) {
          const tot = N - 2 * e - 2 * (J - 1) * b - 1.15 * b; if (tot < -1e-9) break;
          const d = tot / k; if (d > dmax + 1e-9) continue;
          const o = { x0: 0, x1: 0, y0: 0, y1: 0 }; if (ax === 'x') { if (sides.W) o.x0 = d; if (sides.E) o.x1 = d; } else { if (sides.S) o.y0 = d; if (sides.N) o.y1 = d; }
          if (d > 1e-4) out.push(o);
        }
      });
      return out;
    };
    const shiftMap = new Map(), fpMap = new Map(), baseMap = new Map();
    for (const code of codes) {
      const F = frameFor(bbW, code), W0 = Math.max(...part.map(F.fw).map(q => q[0]));
      const o0 = F.bw([W0, 0]), o1 = F.bw([W0 + 1, 0]), outN = [r4(o1[0] - o0[0]), r4(o1[1] - o0[1])];
      let found = 0;
      for (const b of bs) {
        let ok = false;
        for (const wide of PROTO ? [false] : [false, true]) {   // ★ B56-1: avval chetdan masofa bilan, keyin ichki oraliq bilan
        for (const ef of [0.5, 0.6, 0.45, 0.4, 0.7, 0.55, 0.65, 0.35, 0.75]) {
          const e = r4(b * ef);
          for (const sh of shrinks(b, e)) {
            let pw = sh.x0 + sh.x1 + sh.y0 + sh.y1 > 0 ? HG.rectPoly(rc.x0 + sh.x0, rc.y0 + sh.y0, rc.x1 - sh.x1, rc.y1 - sh.y1) : part;
            // ★ I584: chok tomoni e − eW ga ichkariga, keyin hamma tomondan bir xil eW — devor tomonida eW, chok tomonida e
            if (eW != null && zp) {
              const dSh = r4(e - eW);
              if (pw === part) { if (!shiftMap.has(dSh)) shiftMap.set(dSh, sidesShift(part, zp, dSh, opts.devor)); pw = shiftMap.get(dSh); }
              else pw = sidesShift(pw, zp, dSh, opts.devor);
              if (!pw) continue;
            }
            const eS = eW != null && zp ? eW : e;
            const cp = pw.map(F.fw), cpw = HG.sarea(cp) < 0 ? cp.slice().reverse() : cp;
            let poly, fpk = false;
            if (cpw.length <= 4) { poly = cpw; }
            else {
              const fk = b + '|' + eS + '|' + (eW != null ? 1 : 0) + '|' + JSON.stringify(cpw);
              let fe = fpMap.get(fk);
              if (!fe) { fpKatta = false; const p2 = fitProtrusions(cpw, b, eS, eW != null); fe = { poly: p2, fpk: fpKatta, key: JSON.stringify(p2) }; fpMap.set(fk, fe); }
              poly = fe.poly; fpk = fe.fpk;
            }
            if (eW != null && fpk) continue;   // ★ I584: uzun chiqiq kesilsa — o'sha devorda truba 10 sm da bo'lmaydi (eshik ostidagi kichik «til» — avvalgidek kesiladi)
            const pStr = JSON.stringify(poly);
            if (eW != null) { const kk = code + '|' + b + '|' + wide + '|' + pStr; if (takror.has(kk)) continue; takror.add(kk); }   // ★ I584: devor tomoni qat'iy — ef variantlari bir xil poligon beradi
            const bk = b + '|' + eS + '|' + (opts.edgeSpec ? opts.edgeSpec.key + '|' : '') + pStr; let bc = baseMap.get(bk); if (!bc) { bc = {}; baseMap.set(bk, bc); }
            const sp = spiralCanon(poly, b, eS, null, wide, eW != null, bc, opts.edgeSpec ? Object.assign({}, opts.edgeSpec, { bw: F.bw }) : null); if (!sp) continue;
            // kirish va chiqish qismning asl chetida (surilgan bo'lsa — birinchi va oxirgi kesma uzaytiriladi)
            const P = sp.path.map(q => q.slice());
            if (Math.abs(P[0][0] - W0) > 1e-6 && Math.abs(P[1][1] - P[0][1]) < 1e-9) P[0][0] = W0;
            const nL = P.length - 1; if (Math.abs(P[nL][0] - W0) > 1e-6 && Math.abs(P[nL - 1][1] - P[nL][1]) < 1e-9) P[nL][0] = W0;
            const path = P.map(F.bw).map(q => [r4(q[0]), r4(q[1])]);
            if (selfCheck(path, p, null, sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * sp.gMin / p) : 0.85)) continue;
            const partHasExt = !!(opts.edgeSpec && opts.edgeSpec.isExtSeg && part.some((a, ii) => opts.edgeSpec.isExtSeg(a, part[(ii + 1) % part.length])));
            const c0 = { code, b, e, eW: eS, qat: eW != null, isEz: !!sp.isEz, hasExt: partHasExt, path, entry: path[0], exit: path[path.length - 1], vert: sp.vert, dIn: sp.dIn || 0, rings: sp.rings, sLen: sp.sLen, shrink: sh, out: outN };
            out.push(c0);
            if (!PROTO && zp && !opts.codes && (opts.midWall || code === 'EN' || code === 'ES' || code === 'NE' || code === 'NW')) {
              const H0 = Math.max(...part.map(F.fw).map(q => q[1])), y0 = P[0][1], y1 = P[nL][1], xR0 = sp.path[0][0] - eS, xL = Math.max(P[1][0], P[nL - 1][0]);
              const mrg = opts.midWall ? Math.max(1.8 * b, b / 2 + 2 * R_LOOP + 0.04) : 2 * b, minSpan = opts.midWall ? Math.max(4 * b, 2 * mrg + 0.04) : 8 * b;
              if (Math.abs(P[0][1] - P[1][1]) < 1e-6 && Math.abs(P[nL - 1][1] - P[nL][1]) < 1e-6 && Math.abs((y0 - y1) - b) < 1e-6 && Math.abs(H0 - y0) < 1e-6 && xR0 - xL >= minSpan) {
                const t0 = F.bw([0, H0]), t1 = F.bw([0, H0 + 1]), outTop = [r4(t1[0] - t0[0]), r4(t1[1] - t0[1])];
                const tfs = [0.5, 0.35, 0.65];
                if (opts.midWall && opts.targetM) {
                  const Ft = F.fw(opts.targetM), span = Math.max(1e-6, xR0 - xL - 2 * mrg);
                  if (Math.abs(Ft[1] - H0) < 0.9) {
                    const tf0 = Math.max(0, Math.min(1, (Ft[0] - (xL + mrg)) / span));
                    tfs.unshift(tf0, Math.max(0, tf0 - 0.08), Math.min(1, tf0 + 0.08));
                  }
                }
                const seenXm = new Set();
                for (const tf of tfs) {
                  const xm = r4(xL + mrg + (xR0 - xL - 2 * mrg) * tf), Mw = F.bw([xm, H0]);
                  if (seenXm.has(xm)) continue; seenXm.add(xm);
                  if (!opts.midWall && onPoly(Mw, zp)) continue;
                  const Pm = HG.clean([[xm - b / 2, y0]].concat(P.slice(1, nL), [[xR0, y1], [xR0, y0], [xm + b / 2, y0]]), 1e-7), pathM = Pm.map(F.bw).map(q => [r4(q[0]), r4(q[1])]);
                  if (!selfCheck(pathM, p, null, sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * sp.gMin / p) : 0.85) && (!opts.b64Mode || !hasBadHairpin(pathM, b))) {
                    const sLenM = r4(sp.sLen - (sp.path[0][0] - (xm - b / 2)));
                    out.push({ code, b, e, eW: eS, qat: eW != null, isEz: !!sp.isEz, hasExt: partHasExt, path: pathM, entry: pathM[0], exit: pathM[pathM.length - 1], vert: sp.vert, dIn: sp.dIn || 0, rings: sp.rings, sLen: sLenM, shrink: sh, out: outTop, mid: true, _sameOf: c0 });
                  }
                }
              }
            }
            ok = true; break;
          }
          if (ok) break;
        }
        if (ok) break;
        }
        if (ok) found++;
        if (found >= (opts.perCode || 3)) break;
      }
    }
    return out;
  }

  /* ---------- zona konturlari ----------
     opts: n — konturlar soni; access — podvodka keladigan nuqta [x, y] (eshik yoki kollektor); manifold — kollektor id */
  function zoneLoops(m, zone, opts) {
    opts = opts || {};
    const p = zone.pitch || 0.2, n = Math.max(1, opts.n || 1), zp = HG.cleanPoly(zone.polygon, 1e-9);
    const { pieces, obstacles: OBz } = zonePieces(m, zone); if (!pieces.length) return { error: 'noPiece' };
    // konturlar bo'laklarga yuzasi bo'yicha (har bo'lakka kamida bitta)
    const Atot = pieces.reduce((s, q) => s + q.area, 0);
    let cnt = pieces.map(q => Math.max(1, Math.round(n * q.area / Atot)));
    while (cnt.reduce((s, c) => s + c, 0) > n) { const i = cnt.reduce((bi, c, k) => (c > 1 && (bi < 0 || pieces[k].area / c < pieces[bi].area / cnt[bi]) ? k : bi), -1); if (i < 0) break; cnt[i]--; }
    while (cnt.reduce((s, c) => s + c, 0) < n) { const i = cnt.reduce((bi, c, k) => (bi < 0 || pieces[k].area / c > pieces[bi].area / cnt[bi] ? k : bi), -1); cnt[i]++; }
    const access = opts.access || HG.centroid(zp), lid = HM.levelOf(m, zone);
    const EW = r4(Math.max(0, DEVOR_E - (+zone.wallGap || 0)));   // ★ I584: zona chetidan truba o'qigacha (devordan DEVOR_E)
    // boshqa zonalarning konturlari (D1: ≥ 0,4 qadam) va kirish oldidagi joy (podvodka chetga tik yaqinlashadi: devor emas, xona yoki eshik)
    const others = (opts.others || []).map(l => ({ P: l.path, bb: HG.bbox(l.path) }));
    const walls = m.walls.filter(w => w.level === lid), doors = [];
    walls.forEach(w => m.openings.filter(o => o.wall === w.id && o.kind === 'door').forEach(o => { const f = HG.wallFrame(w), a0 = o.offset - o.width / 2, a1 = o.offset + o.width / 2, h = w.thick / 2 + 0.02; doors.push([[w.a[0] + f.ux * a0 + f.nx * h, w.a[1] + f.uy * a0 + f.ny * h], [w.a[0] + f.ux * a1 + f.nx * h, w.a[1] + f.uy * a1 + f.ny * h], [w.a[0] + f.ux * a1 - f.nx * h, w.a[1] + f.uy * a1 - f.ny * h], [w.a[0] + f.ux * a0 - f.nx * h, w.a[1] + f.uy * a0 - f.ny * h]]); }));
    const wallPolys = walls.map(w => HG.wallPoly(w)), rooms = m.rooms.filter(r => r.level === lid).map(r => r.polygon);
    /* ★ I584: zona chetining orqasida (wallGap … +4 sm) devor tanasi bo'lsa — devor tomoni (10 sm); bo'lmasa — chok (≈ b/2) */
    const wg = +zone.wallGap || 0, dvMemo = new Map(), devorBor = (q, n) => { const k = r4(q[0]) + ',' + r4(q[1]) + ',' + n[0].toFixed(3) + ',' + n[1].toFixed(3); if (dvMemo.has(k)) return dvMemo.get(k);
      let v = false; for (const t of [wg + 0.01, wg + 0.025, wg + 0.04]) { if (v) break; const p = [q[0] + n[0] * t, q[1] + n[1] * t]; v = wallPolys.some(W => HG.pip(p, W)); }
      dvMemo.set(k, v); return v; };   // devor yuzasi zona chetidan aynan wallGap da (platforma: xona − 0,1). Uzoqroq bo'lsa (eski loyiha) — 10 sm ga yetib bo'lmaydi, avvalgidek
    // podvodka yo'li: opts.reach(M, out) — kollektordan kirish oldidagi nuqtagacha yo'l narxi (m; Infinity — yetib bo'lmaydi)
    const approach = c => {
      const M = [(c.entry[0] + c.exit[0]) / 2, (c.entry[1] + c.exit[1]) / 2];
      if (opts.reach) { const r = opts.reach(M, c.out); c.inside = !!r.inside; return Number.isFinite(r.v) ? r.v : 2000; }
      const q = [M[0] + c.out[0] * 0.3, M[1] + c.out[1] * 0.3];   // 0 — yaxshi, 4 — devor (gilza), 8 — bino tashqarisi
      if (doors.some(d => HG.pip(q, d))) return 0; if (wallPolys.some(w => HG.pip(q, w))) return 4; return rooms.some(r => HG.pip(q, r)) ? 0 : 8; };
    // chok kesilmaydi (D1); bifilyarlik ≥ 80 % (D2; ho'l xona, tor zona yoki «snake» zonada talab yo'q)
    const jsegs = []; m.joints.filter(j => j.level === lid).forEach(j => { const P = j.polyline || []; for (let i = 1; i < P.length; i++) jsegs.push([P[i - 1], P[i]]); });
    const crossJ = P => { for (let i = 1; i < P.length; i++) for (const [a, b] of jsegs) if (crossPt(P[i - 1], P[i], a, b)) return true; return false; };
    const zbb = HG.bbox(zp), room = HM.get(m, zone.room), snakeOk = zone.pattern === 'snake' || Math.min(zbb[2] - zbb[0], zbb[3] - zbb[1]) < 1.5 || (room && WET.includes(room.type));
    // boshqa konturlar kesmalari katakchalarda (0,3 m): nomzod kesmasiga yaqinlari tekshiriladi (tezlik)
    const lim0 = 0.45 * p, CS = 0.3, segH = new Map(), segs = [], hk = (i, j) => i * 100003 + j;
    others.forEach(o => { for (let j = 1; j < o.P.length; j++) { const b0 = o.P[j - 1], b1 = o.P[j], si = segs.length; segs.push([b0, b1]);
      for (let i = Math.floor(Math.min(b0[0], b1[0]) / CS); i <= Math.floor(Math.max(b0[0], b1[0]) / CS); i++) for (let k = Math.floor(Math.min(b0[1], b1[1]) / CS); k <= Math.floor(Math.max(b0[1], b1[1]) / CS); k++) { const key = hk(i, k); if (!segH.has(key)) segH.set(key, []); segH.get(key).push(si); } } });
    const clash = c => {
      if (!segs.length) return false;
      for (let i = 1; i < c.path.length; i++) { const a0 = c.path[i - 1], a1 = c.path[i], seen = new Set();
        for (let x = Math.floor((Math.min(a0[0], a1[0]) - lim0) / CS); x <= Math.floor((Math.max(a0[0], a1[0]) + lim0) / CS); x++) for (let y = Math.floor((Math.min(a0[1], a1[1]) - lim0) / CS); y <= Math.floor((Math.max(a0[1], a1[1]) + lim0) / CS); y++) for (const si of (segH.get(hk(x, y)) || [])) {
          if (seen.has(si)) continue; seen.add(si); const [b0, b1] = segs[si];
          if (Math.min(HG.distPtSeg(a0, b0, b1), HG.distPtSeg(a1, b0, b1), HG.distPtSeg(b0, a0, a1), HG.distPtSeg(b1, a0, a1)) < lim0) return true; } }
      return false; };
    // har bo'lak uchun bo'linish variantlari (o'q bo'yicha teng yuzali qismlar)
    // ★ B56-1: ws(k) — teng bo'lmagan bo'linish og'irliklari (qadam qat'iy bo'lgani uchun: qism eni halqalarga sig'maganda chiziq suriladi)
    const mkOpts = ws => pieces.map((pc, pi) => {
      const k = cnt[pi], o = [];
      for (const axis of (k > 1 ? ['x', 'y'] : ['x'])) for (const w of (k > 1 && ws ? ws(k) : [null])) {
        const parts = splitEqual(pc.poly, k, axis, w); if (parts) o.push({ axis, w, parts: parts.map(q => q[0]) });
      }
      if (!PROTO && !ws && k > 1 && pc.poly.length > 4) {
        for (const dOpt of concaveRectDecomp(pc.poly, k)) o.push(dOpt);
      }
      return o;
    });
    let pieceOpts = mkOpts(null);
    // qism variantlari (qadam bo'yicha), baholangan: bo'shliq, kirish joyi, chetdan masofa
    const memo = new Map(), zpKey = JSON.stringify(zp);
    const ezSpec = edgeZoneSpec(m, zone, zp, p), ezKey = ezSpec ? '|ez:' + ezSpec.key : '';
    const b64Key = opts.b64Mode ? '|b64:' + (opts.targetM ? r4(opts.targetM[0]) + ',' + r4(opts.targetM[1]) : '') : '';
    const partCands = (part, pc, f) => {
      const fk = PROTO || f == null ? 'all' : String(f), pKey = JSON.stringify(part), key = fk + b64Key + ezKey + '|' + pKey;
      if (memo.has(key)) return memo.get(key);
      const raw = spirC(m, lid + '|' + wg + '|' + EW + '|' + p + '|' + fk + '|' + (opts.codes || '') + b64Key + ezKey + '|' + zpKey + '|' + pKey, () => {
        const sps = partSpirals(part, p, { bs: PROTO || f == null ? undefined : [f], perCode: 99, zp, codes: opts.codes, eW: EW, devor: devorBor, midWall: !!opts.b64Mode, targetM: opts.targetM, edgeSpec: ezSpec });
        sps.forEach(c => {
          c._outZp = c.path.some(q => !HG.pip(q, zp) && !onPoly(q, zp));
          if (!c._outZp) { c._hole = c._sameOf && c._sameOf._hole != null ? c._sameOf._hole : holes(zp, part, [c.path], p); c._eb = edgeOnBoundary(c.entry, c.exit, pc.poly, zp); c._bif = snakeOk ? 1 : (c._sameOf && c._sameOf._bif != null ? c._sameOf._bif : bifilar(c.path, c.b)); } delete c._sameOf;
        });
        return sps;
      });
      const res = raw.filter(c => !c._outZp && !clash(c) && !crossJ(c.path)).map(c => {
        const hole = c._hole != null ? c._hole : holes(zp, part, [c.path], p), eb = c._eb != null ? c._eb : edgeOnBoundary(c.entry, c.exit, pc.poly, zp), ap = approach(c);
        const acc = opts.reach ? 0 : Math.abs((c.entry[0] + c.exit[0]) / 2 - access[0]) + Math.abs((c.entry[1] + c.exit[1]) / 2 - access[1]);
        const bif = snakeOk ? 1 : (c._bif != null ? c._bif : bifilar(c.path, c.b)), inBad = c.inside && !eb ? 2000 : 0;   // ichkaridan kirish faqat zona chegarasida (qismlar kesigida — qo'shni kontur yaqin, D1)
        const keng = (c.dIn || 0) > Math.max(0, 2 * R_LOOP - c.b) + 1e-6 ? 25 : 0;   // ★ B56-2 · S2: ichki oraliq kengaytirilgan — oxirgi chora
        /* ★ I584: tashqi halqa devorda (zona chetida) — kirish zona burchagiga tushsa, juftni (podvodka) tortib bo'lmaydi: jarima (★ B64-5: to'p aynan o'sha burchakka kirsa — ruxsat) */
        const Mk = [(c.entry[0] + c.exit[0]) / 2, (c.entry[1] + c.exit[1]) / 2], nearTgt = opts.b64Mode && opts.targetM && Math.hypot(Mk[0] - opts.targetM[0], Mk[1] - opts.targetM[1]) < 0.75;
        const burchak = !PROTO && !nearTgt && c.qat && zp.some(q => Math.abs(q[0] - Mk[0]) + Math.abs(q[1] - Mk[1]) < 1.5 * c.b) ? 300 : 0;
        const midPen = c.mid ? (opts.b64Mode ? 0 : 40) : 0;
        const hpPen = (!PROTO && opts.b64Mode && hasBadHairpin(c.path, c.b)) ? 350 : 0;
        const ezPen = (ezSpec && c.hasExt && !c.isEz) ? 1500 : 0;
        return Object.assign({ sc: keng + burchak + midPen + hpPen + ezPen + hole * 400 + inBad + (eb ? 0 : 60) + ap * (opts.reach ? 1.5 : 1) + acc + Math.abs(c.e / c.b - 0.5) * 2 + (bif < 0.82 ? 50 + (0.82 - bif) * 200 : 0), hole, onEdge: eb, approach: ap, bif, part }, c);
      });
      memo.set(key, res);
      if (opts.debug) { const top = res.slice().sort((a, z) => a.sc - z.sc).slice(0, 6); opts.debug.push('part ' + JSON.stringify(HG.bbox(part).map(v => +v.toFixed(2))) + ' n=' + res.length + ': ' + top.map(c => c.code + ' b' + c.b + ' M' + [(c.entry[0] + c.exit[0]) / 2, (c.entry[1] + c.exit[1]) / 2].map(v => v.toFixed(2)) + ' sc' + c.sc.toFixed(1) + ' ap' + c.approach.toFixed(1) + (c.inside ? 'in' : '') + ' h' + c.hole.toFixed(3) + ' eb' + (c.onEdge ? 1 : 0) + ' bif' + c.bif.toFixed(2)).join(' | ')); }
      return res;
    };
    // umumiy qadam: zonaning hamma konturi bir xil qadamda (uzunliklar teng, D5)
    let fs = qadamF(p);   // ★ B56-1
    /* ★ B64: kirishdan to'pgacha truba yo'li (opts.reach.tail) shu zonaning boshqa konturini kesmasin (bo'lak ichida va butun zona bo'yicha) */
    const tailF = opts.reach && opts.reach.tail;
    const sibPen = ls => {
      let sib = 0;
      if (tailF && ls.length >= 2) {
        ls.forEach((l, i) => { const T = tailF([(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2]);
          ls.forEach((l2, j) => { if (i === j) return; for (let a = 1; a < T.length; a++) for (let b = 1; b < l2.path.length; b++) if (crossPt(T[a - 1], T[a], l2.path[b - 1], l2.path[b])) { sib += 3000; return; } }); });
      }
      if (opts.b64Mode && opts.targetM && ls.length >= 1) {
        const tm = opts.targetM;
        const sibCache = choose._sibC || (choose._sibC = new Map());
        const segXPath = (p0, p1, path, endPt) => {
          const ax0 = (p0[0] < p1[0] ? p0[0] : p1[0]) - 0.12, ax1 = (p0[0] > p1[0] ? p0[0] : p1[0]) + 0.12;
          const ay0 = (p0[1] < p1[1] ? p0[1] : p1[1]) - 0.12, ay1 = (p0[1] > p1[1] ? p0[1] : p1[1]) + 0.12;
          for (let b = 1; b < path.length; b++) {
            const q0 = path[b - 1], q1 = path[b];
            if ((q0[0] < ax0 && q1[0] < ax0) || (q0[0] > ax1 && q1[0] > ax1) || (q0[1] < ay0 && q1[1] < ay0) || (q0[1] > ay1 && q1[1] > ay1)) continue;
            if (HG.d2(endPt, q0) < 0.08 || HG.d2(endPt, q1) < 0.08) continue;
            if (HG.d2(tm, q0) < 0.08 || HG.d2(tm, q1) < 0.08) continue;
            if (crossPt(p0, p1, q0, q1)) return true;
            if (Math.min(HG.distPtSeg(p0, q0, q1), HG.distPtSeg(p1, q0, q1), HG.distPtSeg(q0, p0, p1), HG.distPtSeg(q1, p0, p1)) < 0.08) return true;
          }
          return false;
        };
        const polyXPath = (pts, path, endPt) => {
          for (let a = 1; a < pts.length; a++) if (segXPath(pts[a - 1], pts[a], path, endPt)) return true;
          return false;
        };
        const lidOf = l => l.code + ':' + r4(l.entry[0]) + ',' + r4(l.entry[1]) + ':' + r4(l.exit[0]) + ',' + r4(l.exit[1]);
        ls.forEach((l, i) => {
          const M = [(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2];
          if (HG.d2(tm, M) < 0.20) return;
          const kL = lidOf(l), lo = l.out || [0, 0], Mz = [r4(M[0] + lo[0] * 0.13), r4(M[1] + lo[1] * 0.13)];
          const cands = [[tm, M], [tm, [M[0], tm[1]], M], [tm, [tm[0], M[1]], M]];
          if (lo[0] || lo[1]) {
            cands.push([tm, [Mz[0], tm[1]], Mz, M], [tm, [tm[0], Mz[1]], Mz, M]);
          }
          let minOther = Infinity, minOwn = Infinity;
          for (let ci = 0; ci < cands.length; ci++) {
            const cp = cands[ci];
            let xO = 0, xS = 0;
            for (let j = 0; j < ls.length; j++) {
              const ck = ci + '|' + kL + '|' + lidOf(ls[j]);
              let hit = sibCache.get(ck);
              if (hit === undefined) { hit = polyXPath(cp, ls[j].path, M) ? 1 : 0; sibCache.set(ck, hit); }
              if (hit) { if (j === i) xS++; else xO++; }
              if (xO >= minOther && xS >= minOwn) break;
            }
            if (xO < minOther) minOther = xO;
            if (xS < minOwn) minOwn = xS;
            if (minOther === 0 && minOwn === 0) break;
          }
          if (minOther > 0) sib += 400 * minOther;
          if (minOwn > 0) sib += 120;
        });
      }
      return sib;
    };
    const holeOf = B => B ? B.sel.reduce((a, l) => a + l.hole, 0) : Infinity;
    const choose = () => { let best = null;
    for (const f of fs) {
      const b = r4(p * f), sel = [], pos = []; let tot = 0, ok = true;
      pieces.forEach((pc, pi) => {
        let bp = null;
        pieceOpts[pi].forEach(po => {
          // bo'shliqsiz (≤ 0,01 m²) variant bo'lsa — faqat shulardan (uzunlikni tenglash bo'shliq evaziga bo'lmasin, D4)
          /* ★ B64-3: dumi yetib boradigan kirish (opts.reach < 1e5) — teshiksizlikdan ham oldin: yetib bo'lmaydigan kirish trubalar kesishishi demak */
          const lowHole = l0 => { const r = l0.filter(q => !(q.approach >= 1e5)), l1 = r.length ? r : l0, e1 = ezSpec ? l1.filter(q => !q.hasExt || q.isEz) : l1, l = e1.length ? e1 : l1, k = l.filter(q => q.hole <= 0.01); return k.length ? k : l; };
          const order = po._ord || (po._ord = po.parts.map((_, qi) => qi).sort((a, b2) => {
            const pa = po.parts[a], pb = po.parts[b2];
            if ((pa.length > 4) !== (pb.length > 4)) return pa.length > 4 ? -1 : 1;
            const ba = HG.bbox(pa), bb2 = HG.bbox(pb);
            return Math.min(ba[2] - ba[0], ba[3] - ba[1]) - Math.min(bb2[2] - bb2[0], bb2[3] - bb2[1]);
          }));
          const cs = new Array(po.parts.length);
          for (let oi = 0; oi < order.length; oi++) {
            const qi = order[oi], c = lowHole(partCands(po.parts[qi], pc, f).filter(q => Math.abs(q.b - b) < 1e-4)).sort((a, z) => a.sc - z.sc);
            if (!c.length) return;
            cs[qi] = c;
          }
          const ls = cs.map(c => c[0]), len = l => l.len || (l.len = arcLen(l.path));
          // uzunliklar teng bo'lsin (D5): har qism boshqalarining o'rtachasiga yaqin variantni oladi
          for (let it = 0; it < 3 && ls.length > 1; it++) for (let i = 0; i < ls.length; i++) {
            const tgt = ls.filter((_, j) => j !== i).reduce((s, l) => s + len(l), 0) / (ls.length - 1);
            ls[i] = cs[i].reduce((bq, c) => { const v = c.sc + 60 * Math.abs(len(c) - tgt) / tgt; return !bq || v < bq.v ? { c, v } : bq; }, null).c;
          }
          /* ★ B56-2 · S2: qadam aynan bo'lgani uchun uzunliklar sakrab o'zgaradi — farq 10 % dan oshsa, har qismning yaxshi 12 nomzodidan
             uzunligi bir-biriga eng yaqin to'plam olinadi (D5) */
          const spr = l => { const L = l.map(len), mu = L.reduce((a, v) => a + v, 0) / L.length; return (Math.max(...L) - Math.min(...L)) / (mu || 1); };
          if (!PROTO && ls.length > 1 && spr(ls) > 0.1) {
            const top = cs.map(c => { const g = c.filter(q => q.hole <= 0.004 && !(q.approach >= 1e5)); return (g.length ? g : c).slice(0, 12); }); let bS = spr(ls), bL = null;
            top.forEach(ci => ci.forEach(c0 => { const T = len(c0), pick = top.map(cj => cj.reduce((b, c) => !b || Math.abs(len(c) - T) < Math.abs(len(b) - T) ? c : b, null)), s2 = spr(pick); if (s2 < bS - 1e-9) { bS = s2; bL = pick; } }));
            if (bL) for (let i = 0; i < ls.length; i++) ls[i] = bL[i];
          }
          /* ★ B64: kirishdan to'pgacha truba yo'li (opts.reach.tail) shu zonaning boshqa konturini kesmasin */
          const sc = ls.reduce((s, l) => s + l.sc, 0) + sibPen(ls);
          if (!bp || sc < bp.sc) bp = { sc, ls, po };
        });
        if (!bp) { ok = false; return; }
        sel.push(...bp.ls); tot += bp.sc; pos.push(bp.po);
      });
      if (!ok) continue;
      const L = sel.map(l => arcLen(l.path)), mean = L.reduce((a, v) => a + v, 0) / L.length, spread = (Math.max(...L) - Math.min(...L)) / (mean || 1);
      const d5 = !PROTO && spread > 0.1 && pieces.length === 1 ? 3000 : 0;   // ★ B56-1/B56-2: D5 — uzunliklar farqi > 10 % faqat boshqa iloj bo'lmasa (zona yotqizilmay qolishidan yaxshi)
      const hs = sel.reduce((a, l) => a + l.hole, 0); if (pieces.length > 1) tot += sibPen(sel);   // zonadagi bo'shliq (D4: ≤ 0,02 m²) — uzunliklar farqidan muhimroq
      tot += d5 + (!PROTO && Math.abs(f - 1) > 1e-9 ? 500 : Math.abs(f - 1) * 40 * sel.length) + (spread > 0.08 ? spread * 300 : 0) + (hs > 0.015 ? 1000 + hs * 4000 : 0);
      if (!best || tot < best.tot) best = { tot, sel, b, spread, pos };
      if (!PROTO && Math.abs(f - 1) < 1e-9 && best && holeOf(best) <= 0.01) {
        const apSum = best.sel.reduce((s, l) => s + l.approach * (opts.reach ? 1.5 : 1), 0);
        if (best.tot < 500 || (best.tot - apSum < 500 && best.sel.every(l => l.approach < 300 || partCands(l.part, pieces[0], 1).every(c => c.approach >= 2000)))) break;
      }
    }
    return best; };
    let best = choose();
    /* ★ B56-1: qadam ±2 % bo'lgani uchun ba'zi qism enida markaz teshigi (2R … 1,5 b) chiqmaydi — prototip qadamni ±14 % o'zgartirardi.
       Endi: tanlov bo'lmasa yoki bo'shliq qolsa, bo'linish chizig'i suriladi (qo'shni ikki qism yuzasi ±4 / ±8 / ±12 %; D5 — uzunliklar ≤ 10 %) */
    const shNeed = B => {
      if (!B) return true;
      if (holeOf(B) > 0.01 || Math.abs(B.b - p) > 1e-6) return true;
      if (B.tot < 1000) return false;
      const apSum = B.sel.reduce((s, l) => s + l.approach * (opts.reach ? 1.5 : 1), 0);
      if (B.tot - apSum < 500 && B.sel.every(l => l.approach < 500 || (l.approach >= 2000 && partCands(l.part, pieces[0], r4(B.b / p)).every(c => c.approach >= 2000)))) return false;
      return true;
    };
    if (!PROTO && cnt.some(k => k > 1) && shNeed(best)) {
      const fs0 = fs; fs = [1];
      const SH = k => { const o = []; for (let i = 0; i + 1 < k; i++) for (const d of [0.02, -0.02, 0.04, -0.04, 0.06, -0.06, 0.08, -0.08, 0.1, -0.1, 0.12, -0.12, 0.15, -0.15, 0.2, -0.2])   /* ★ B56-2 · S2: qadam aynan — uzunliklarni tenglash faqat chiziq bilan */ { const w = Array.from({ length: k }, () => 1); w[i] += d; w[i + 1] -= d; o.push(w); } return o; };
      const ext = mkOpts(SH); pieceOpts = pieceOpts.map((o, pi) => o.concat(ext[pi]));
      let b2 = choose(); if (b2 && (!best || b2.tot < best.tot)) best = b2;
      if (shNeed(best)) { fs = fs0.filter(f => f !== 1); b2 = choose(); if (b2 && (!best || b2.tot < best.tot)) best = b2; }
      fs = fs0;
    }
    /* ★ B64-3 (Muzaffar 23.10: «kontur L bo'ylab burchakdan burilib yotsin»): L bo'lakdagi spiral tik qo'lni faqat qo'l eni halqalarga mos
       kelganda to'ldiradi (teplovik 2-qavat 2-Xona: qo'l 1,34 m — 1,2 m² bo'sh, 1,10 m — 0,04 m²). Yuqoridagi surish bitta chiziqni suradi,
       qolganlari joyida — ikki chiziq ham noto'g'ri joyda bo'lsa yetmaydi. B64 oqimida bo'shlig'i bor qism chegarasidagi chiziqlar
       navbatma-navbat eng yaxshi joyiga suriladi (qolganlari tanlangan joyida, ikki aylanish) */
    if (!PROTO && opts.reach && best && best.pos && holeOf(best) > 0.01) {
      const fs0 = fs; fs = [r4(best.b / p)];
      const D = [0.04, -0.04, 0.08, -0.08, 0.12, -0.12, 0.16, -0.16, 0.2, -0.2, 0.25, -0.25, 0.3, -0.3];
      let off = 0;
      for (let pi = 0; pi < pieces.length; off += cnt[pi], pi++) { const k = cnt[pi]; if (k < 2 || !best.pos[pi]) continue;
        for (let rnd = 0; rnd < 2; rnd++) { let moved = false;
          for (let i = 0; i + 1 < k; i++) {
            const hl = j => best.sel[off + j] ? best.sel[off + j].hole : 0; if (hl(i) <= 0.01 && hl(i + 1) <= 0.01) continue;   // chiziqning ikki yonida bo'shliq yo'q
            const po0 = best.pos[pi], w0 = po0.w || Array.from({ length: k }, () => 1);
            for (const d of D) { const w = w0.slice(); w[i] += d; w[i + 1] -= d; if (w[i] < 0.3 || w[i + 1] < 0.3) continue;
              const parts = splitEqual(pieces[pi].poly, k, po0.axis, w); if (!parts) continue;
              pieceOpts = best.pos.map((po, j) => [j === pi ? { axis: po0.axis, w, parts: parts.map(q => q[0]) } : po]);
              const b3 = choose(); if (b3 && b3.tot < best.tot - 1e-6) { best = b3; moved = true; } }
          }
          if (!moved) break; }
      }
      fs = fs0;
      pieceOpts = mkOpts(null).map((o, pi) => best.pos[pi] ? o.concat([best.pos[pi]]) : o);
    }
    /* ★ B56-2 · S2 (Muzaffar 12.10.2026: «Аввал айнан, сиғмаса ±2 %»): aynan qadamda bo'shliq, uzunliklar farqi > 10 % yoki tanlov
       yo'q bo'lsa — qadam ±2 % ichida (0,15 → 0,147…0,153); natijada `moslandi` */
    /* ★ B56-2: to'siqli zonada qismlar alohida o'lchanadi — to'siq burchagidagi bo'shliq ko'rinmaydi. Tanlangan natija butun zona bo'yicha
       (tekshiruvchi D4 dagidek: to'siq chiqarilgan, chetdan qadamdan uzoq nuqta 0,75 qadam ichida trubaga ega) o'lchanadi; > 0,02 m² bo'lsa
       ±2 % qadamlar alohida sinaladi va bo'shlig'i kami olinadi (Muzaffar 12.10: «Аввал айнан, сиғмаса ±2 %») */
    const zonaBosh = B => {
      const H = 0.05, p0 = B.b, bb = HG.bbox(zp), sg = [];
      B.sel.forEach(l => { for (let i = 1; i < l.path.length; i++) sg.push([l.path[i - 1], l.path[i]]); });
      let n = 0;
      for (let y = bb[1] + H / 2; y < bb[3]; y += H) for (let x = bb[0] + H / 2; x < bb[2]; x += H) {
        const q = [x, y]; if (!HG.pip(q, zp) || (OBz || []).some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3])) continue;
        let d = Infinity; for (let i = 0; i < zp.length; i++) d = Math.min(d, HG.distPtSeg(q, zp[i], zp[(i + 1) % zp.length])); if (d < p0) continue;
        let ok = false; for (const [a, c] of sg) if (HG.distPtSeg(q, a, c) <= d4R(p0)) { ok = true; break; } if (!ok) n++;
      }
      return n * H * H;
    };
    if (!PROTO && best && OBz && OBz.length) {
      let bh = zonaBosh(best);
      if (bh > 0.02) for (const f of [0.99, 1.01, 0.98, 1.02]) { fs = [f]; const b4 = choose(); if (!b4) continue; const h4 = zonaBosh(b4); if (h4 < bh - 1e-9) { best = b4; bh = h4; } if (bh <= 0.02) break; }
    }
    /* ★ B64-3: dumi yetib bormaydigan kirish qoldi (opts.reach ≥ 1e5) — kontur soni bo'laklar orasida bittaga suriladi va qayta tanlanadi
       (teplovik 2-qavat 2-Xona: L-xonaning tor uzun tasmasi bitta kontur — kirishi faqat uchlarida, ikkalasi boshqa to'plar ortida) */
    const yetmas = B => B ? B.sel.filter(l => l.approach >= 1e5).length : Infinity;
    if (!PROTO && opts.reach && best && yetmas(best) && pieces.length > 1) {
      const cnt0 = cnt.slice(); let cntB = cnt0;
      sur: for (let i = 0; i < pieces.length; i++) for (let j = 0; j < pieces.length; j++) { if (i === j || cnt0[i] < 2) continue;
        cnt = cnt0.slice(); cnt[i]--; cnt[j]++; pieceOpts = mkOpts(null); const b2 = choose();
        if (b2 && yetmas(b2) < yetmas(best)) { best = b2; cntB = cnt.slice(); if (!yetmas(best)) break sur; } }
      cnt = cntB; pieceOpts = mkOpts(null);
    }
    if (!best) return { error: 'spiral', zone: zone.id };
    // uzunliklar teng bo'lmasa (> 6 %) — qismlar truba zichligi bo'yicha qayta bo'linadi (shu qadam bilan, 2 marta)
    for (let it = 0; it < 2 && best.spread > 0.06; it++) {
      let off = 0, changed = false; const sel2 = best.sel.slice();
      pieces.forEach((pc, pi) => {
        const k = cnt[pi], mine = best.sel.slice(off, off + k); off += k; if (k < 2) return;
        const ax = mine.axis || (pieceOpts[pi][0] || {}).axis, rho = mine.map(l => HG.plen2(l.path) / Math.abs(HG.area(l.part))), Lm = mine.reduce((s, l) => s + HG.plen2(l.path), 0) / k;
        for (const axis of ['x', 'y']) {
          const parts = splitEqual(pc.poly, k, axis, rho.map(r => 1 / r)); if (!parts) continue;
          const bf = r4(best.b / p), ls = []; for (const pp of parts) { const all = partCands(pp[0], pc, bf).filter(q => Math.abs(q.b - best.b) < 1e-4), low = all.filter(q => q.hole <= 0.01), c = (low.length ? low : all).sort((a, z) => a.sc - z.sc)[0]; if (!c) { ls.length = 0; break; } ls.push(c); }
          if (ls.length !== k) continue;
          const L = ls.map(l => HG.plen2(l.path)), sp = (Math.max(...L) - Math.min(...L)) / (L.reduce((a, v) => a + v, 0) / k);
          const L0 = mine.map(l => HG.plen2(l.path)), sp0 = (Math.max(...L0) - Math.min(...L0)) / Lm;
          const hN = ls.reduce((a, l) => a + l.hole, 0), h0 = mine.reduce((a, l) => a + (l.hole || 0), 0);   // ★ I584: tenglash bo'shliq evaziga emas (D4)
          const yN = ls.filter(l => l.approach >= 1e5).length, y0 = mine.filter(l => l.approach >= 1e5).length;   // ★ B64-3: dumi yetmaydigan kirish kiritilmaydi
          if (sp < sp0 - 1e-6 && (PROTO || hN <= h0 + 1e-3) && yN <= y0 && (!opts.b64Mode || sibPen(ls) <= sibPen(mine))) { sel2.splice(off - k, k, ...ls); changed = true; break; }
        }
      });
      if (!changed) break;
      const L = sel2.map(l => HG.plen2(l.path)); best = { tot: best.tot, sel: sel2, b: best.b, spread: (Math.max(...L) - Math.min(...L)) / (L.reduce((a, v) => a + v, 0) / L.length), pos: best.pos };
    }
    /* ★ B64-6 · ko'p konturli L/T-simon xonada (b64ZoneWeave sig'magan) uzoq bo'lak podvodkasi yaqin spiral ustidan o'tayotgan bo'lsa
       (sibPen >= 120, masalan teplovik 2-qavat 2-Xona) — yaqin bo'lak(lar)ning devor chetidan yoki targetM yo'lidan 25–34 sm pog'onali
       yo'lak (step-aside, [1.04]/[1.05]/[1.11] etalonidek) kesib, 0-kesishuvli to'qishni tanlaymiz */
    if (!PROTO && opts.b64Mode && opts.targetM && pieces.length === 1 && cnt[0] >= 2 && best && sibPen(best.sel) >= 120) {
      const kC = cnt[0], tm = opts.targetM;
      const subtractBox = (poly, rx0, ry0, rx1, ry1) => {
        const C = cellsOf(poly, [rx0, rx1], [ry0, ry1]), mk = new Uint8Array(C.nx * C.ny);
        for (let jj = 0; jj < C.ny; jj++) for (let ii = 0; ii < C.nx; ii++) {
          if (!C.mask[jj * C.nx + ii]) continue;
          const cx = (C.xs[ii] + C.xs[ii + 1]) / 2, cy = (C.ys[jj] + C.ys[jj + 1]) / 2;
          if (cx > rx0 + 1e-6 && cx < rx1 - 1e-6 && cy > ry0 + 1e-6 && cy < ry1 - 1e-6) continue;
          mk[jj * C.nx + ii] = 1;
        }
        const ps = cellsToPolys(C.xs, C.ys, mk);
        return ps.length === 1 ? ps[0] : null;
      };
      const fs0 = fs; fs = [r4(best.b / p)];
      const bf = r4(best.b / p), bbZ = HG.bbox(zp);
      const tryPo = (partsCand, baseSc, keepNear) => {
        const cs = [];
        for (let qi = 0; qi < partsCand.length; qi++) {
          if (keepNear && qi === 0 && best.sel[0]) { cs.push([best.sel[0]]); continue; }
          const allB = partCands(partsCand[qi], pieces[0], bf);
          const allExact = allB.filter(q => Math.abs(q.b - best.b) < 1e-4);
          const baseAll = allExact.length ? allExact : partCands(partsCand[qi], pieces[0], null);
          const all = qi === 0 ? baseAll.filter(q => !(q.approach >= 1e5)) : baseAll;
          const useAll = all.length ? all : baseAll;
          const low = useAll.filter(q => q.hole <= 0.03), c = (low.length ? low : useAll).sort((a, z) => a.sc - z.sc);
          if (!c.length) return;
          cs.push(c.slice(0, 6));
        }
        const picks = cs.map(c => c[0]);
        const pathsX = lsArr => {
          for (let ii = 0; ii < lsArr.length; ii++) for (let jj = ii + 1; jj < lsArr.length; jj++) {
            const pa = lsArr[ii].path || [], pb = lsArr[jj].path || [];
            for (let a = 1; a < pa.length; a++) for (let b = 1; b < pb.length; b++) if (crossPt(pa[a - 1], pa[a], pb[b - 1], pb[b])) return true;
          }
          return false;
        };
        let bestPick = pathsX(picks) ? null : picks, bestSb = sibPen(picks), bestScSum = picks.reduce((s, l) => s + l.sc, 0);
        if ((!bestPick || bestSb > 0) && cs.length <= 4) {
          const searchP = (idx, cur) => {
            if (idx === cs.length) {
              if (pathsX(cur)) return;
              const s = sibPen(cur), scS = cur.reduce((a, l) => a + l.sc, 0);
              if (!bestPick || s < bestSb || (s === bestSb && scS < bestScSum)) { bestSb = s; bestScSum = scS; bestPick = cur.slice(); }
              return;
            }
            for (const cand of cs[idx]) { cur[idx] = cand; searchP(idx + 1, cur); }
          };
          searchP(0, picks.slice());
        }
        if (!bestPick) return;
        if (bestSb < sibPen(best.sel)) {
          const L2 = bestPick.map(l => arcLen(l.path)), m2 = L2.reduce((a, v) => a + v, 0) / L2.length;
          const sp2 = (Math.max(...L2) - Math.min(...L2)) / (m2 || 1);
          const hs2 = bestPick.reduce((a, l) => a + l.hole, 0);
          const tot2 = baseSc + bestScSum + bestSb + (sp2 > 0.14 ? 2500 : 0);
          if (bestSb < sibPen(best.sel) - 60 && hs2 <= 0.05 && sp2 <= 0.16) {
            best = { tot: tot2, sel: bestPick, b: best.b, spread: sp2, pos: [{ axis: best.pos && best.pos[0] ? best.pos[0].axis : 'y', w: best.pos && best.pos[0] ? best.pos[0].w : null, parts: partsCand }] };
          }
        }
      };
      const basePos = (pieceOpts[0] || []).slice(0, 4);
      const wLane = Math.min(0.16, Math.max(0.13, 2 * Math.max(1, kC - 1) * TOP_D + 0.04));
      for (const po of basePos) {
        const P0 = po.parts;
        const dists = P0.map(pt => { const c = HG.centroid(pt); return Math.hypot(c[0] - tm[0], c[1] - tm[1]); });
        const nearIdx = dists.reduce((bi, d, i) => d < dists[bi] ? i : bi, 0);
        const farIdx = dists.reduce((bi, d, i) => d > dists[bi] ? i : bi, 0);
        const nearP = P0[nearIdx], nBb = HG.bbox(nearP);
        const farC = HG.centroid(P0[farIdx]);
        const toFarX = farC[0] - tm[0], toFarY = farC[1] - tm[1];
        const boxes = [];
        if (Math.abs(toFarY) >= Math.abs(toFarX)) {
          const yA = toFarY >= 0 ? tm[1] - 0.10 : nBb[1] - 0.01, yB = toFarY >= 0 ? nBb[3] + 0.01 : tm[1] + 0.10;
          boxes.push([tm[0] - wLane / 2, yA, tm[0] + wLane / 2, yB]);
          boxes.push([bbZ[0] - 0.01, bbZ[1] - 0.01, bbZ[0] + wLane, bbZ[3] + 0.01]);
          boxes.push([bbZ[2] - wLane, bbZ[1] - 0.01, bbZ[2] + 0.01, bbZ[3] + 0.01]);
          const xU = Array.from(new Set(zp.map(q => q[0])));
          xU.forEach(xv => {
            if (xv > bbZ[0] + 0.2 && xv < bbZ[2] - 0.2) {
              boxes.push([xv - 0.01, bbZ[1] - 0.01, xv + wLane, bbZ[3] + 0.01]);
              boxes.push([xv - wLane, bbZ[1] - 0.01, xv + 0.01, bbZ[3] + 0.01]);
            }
          });
        } else {
          const xA = toFarX >= 0 ? tm[0] - 0.10 : nBb[0] - 0.01, xB = toFarX >= 0 ? nBb[2] + 0.01 : tm[0] + 0.10;
          boxes.push([xA, tm[1] - wLane / 2, xB, tm[1] + wLane / 2]);
          boxes.push([bbZ[0] - 0.01, bbZ[1] - 0.01, bbZ[2] + 0.01, bbZ[1] + wLane]);
          boxes.push([bbZ[0] - 0.01, bbZ[3] - wLane, bbZ[2] + 0.01, bbZ[3] + 0.01]);
        }
        const applyBox = (cand, bx, onlyIdx) => cand.map((pt, qi) => {
          if (qi === farIdx) return pt;
          if (onlyIdx != null && qi !== onlyIdx) return pt;
          const sub = subtractBox(pt, bx[0], bx[1], bx[2], bx[3]);
          return sub && Math.abs(HG.area(sub)) >= 0.5 * Math.abs(HG.area(pt)) ? sub : pt;
        });
        for (const bx of boxes) {
          const candP = applyBox(P0, bx, null);
          if (candP.some((pt, qi) => pt !== P0[qi])) tryPo(candP, 0, false);
          if (sibPen(best.sel) === 0) break;
        }
        if (sibPen(best.sel) > 0 && P0.length >= 3) {
          for (const bx of boxes) {
            const candP = P0.map((pt, qi) => (qi === nearIdx || qi === farIdx) ? pt : (applyBox([pt], bx, null)[0] || pt));
            if (candP.some((pt, qi) => pt !== P0[qi])) tryPo(candP, 0, true);
            if (sibPen(best.sel) === 0) break;
          }
        }
        if (sibPen(best.sel) === 0) break;
      }
      fs = fs0;
    }
    return { pitch: best.b, moslandi: Math.abs(best.b - p) > 1e-6, spread: best.spread, extra: Math.max(0, best.sel.length - n), loops: best.sel.map(l => ({ path: l.path, entry: l.entry, exit: l.exit, out: l.out, pattern: 'spiral', pitch: l.b, part: l.part, holes: l.hole, onEdge: l.onEdge, approach: l.approach, inside: l.inside, bif: l.bif, code: l.code, sLen: l.sLen })) };
  }
  function onPoly(q, poly) { for (let i = 0; i < poly.length; i++) if (HG.distPtSeg(q, poly[i], poly[(i + 1) % poly.length]) <= 0.002) return true; return false; }
  // kirish va chiqish zona chegarasida (chok yoki qismlar orasidagi kesik emas)
  function edgeOnBoundary(a, b, piece, zp) { return onPoly(a, zp) && onPoly(b, zp); }

  /* =================== Podvodka va radiator juftlari (routeLevel) ===================
     - Juft — ikki truba, oralig'i 50 mm (kirish.json pairSpacing). Juftlar 0,1 m li to'rda (markazlar orasi 0,1 m: tutamda trubalar
       orasi bir xil 50 mm) A* bilan; ikki burilish orasida kamida 3 katak (ichki truba ≥ 0,25 m: burilishga joy, B2).
     - Kollektor oldi («yelpig'ich»): chiqishlardan to'g'ri xonaga, trubalar 45° bilan to'r ustunlarigacha yoyiladi (qaytish chiqish
       o'qida, borish 25 mm yonida — o'ngda). Tartib chiqishlar tartibiga teng, shuning uchun kollektor yonida kesishish yo'q (C3).
     - Juftlar tartibi (chiqish raqamlari): kollektordan hamma manzilga to'siqsiz yo'llar daraxti, chapdan o'ngga (C3, planar).
     - Bir kollektor juftlari bir-birini kesmaydi; boshqa kollektor juftini faqat tik, burilmasdan kesib o'tadi (keyin deklaratsiya).
     - Uchida: radiator portlariga devorga tik; kontur kirish-chiqishiga zona chetiga tik, 45° bilan qadam kengligiga ochiladi.
     - Podvodka o'z zonasi ichidan yurmaydi (D7), boshqa zonalar ostidan XPS da o'tadi; ichki devordan gilza bilan (qimmat), tashqi
       devordan hech qachon. */
  let GP = 0.1, HP = 0.025;
  /* ★ B64 (Muzaffar aka 22.10.2026: podvodka «ревитдаги каби хақиқий»): to'r parametrlari o'zgaruvchi — B64 rejimida juft katagi =
     ikki truba tegib (gofra tashqi diametri), burilishlar orasi ≥ 0,25 m (RUNMIN katak), devordan ≥ 0,10 m (WALL_NEAR). Boshqa
     rejimlar (prototip paritet, B56-3/4) — 0,1 / 0,025 / 3 / 0,075 avvalgidek; withGrid faqat chaqiruv davomida o'rnatadi */
  let RUNMIN = 3, WALL_NEAR = 0.075;
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const dirOf = v => Math.abs(v[0]) >= Math.abs(v[1]) ? (v[0] >= 0 ? 0 : 2) : (v[1] >= 0 ? 1 : 3);
  const COST = { step: GP, turn: 2.0, wall: 2.0, own: 3.0, cross: 0.3, same: 1.5, att: 0.03 };
  function withGrid(o, fn) {
    const old = [GP, HP, RUNMIN, WALL_NEAR, COST.step];
    GP = o.gp; HP = o.hp; RUNMIN = o.runMin; WALL_NEAR = o.wallNear; COST.step = GP;
    try { return fn(); } finally { [GP, HP, RUNMIN, WALL_NEAR, COST.step] = old; }
  }

  function levelGrid(m, lid) {
    const rooms = m.rooms.filter(r => r.level === lid), walls = m.walls.filter(w => w.level === lid);
    const pts = [].concat(...rooms.map(r => r.polygon), ...walls.map(w => HG.wallPoly(w)));
    const gp = GP;   // ★ B64: to'r o'z qadamini saqlaydi (withGrid dan keyin ham to'g'ri)
    const bb = HG.bbox(pts), x0 = Math.floor(bb[0] / gp) * gp - gp, y0 = Math.floor(bb[1] / gp) * gp - gp;
    const nx = Math.ceil((bb[2] - x0) / gp) + 2, ny = Math.ceil((bb[3] - y0) / gp) + 2, N = nx * ny;
    const cx = i => x0 + (i + 0.5) * gp, cy = j => y0 + (j + 0.5) * gp;
    const kind = new Uint8Array(N), wdir = new Int8Array(N).fill(-1), zone = new Int16Array(N).fill(-1), band = new Uint8Array(N);
    // devorning eshiksiz bo'laklari (truba ulardan 50 mm dan yaqin yurmaydi) va eshik o'yiqlari
    const solids = [], doorPolys = [];
    walls.forEach(w => {
      const f = HG.wallFrame(w), ops = m.openings.filter(o => o.wall === w.id && o.kind === 'door').map(o => [o.offset - o.width / 2, o.offset + o.width / 2]).sort((a, b) => a[0] - b[0]);
      const rectAt = (a, b, h) => [[w.a[0] + f.ux * a + f.nx * h, w.a[1] + f.uy * a + f.ny * h], [w.a[0] + f.ux * b + f.nx * h, w.a[1] + f.uy * b + f.ny * h], [w.a[0] + f.ux * b - f.nx * h, w.a[1] + f.uy * b - f.ny * h], [w.a[0] + f.ux * a - f.nx * h, w.a[1] + f.uy * a - f.ny * h]];
      let t = 0;
      ops.forEach(([a, b]) => { if (a - t > 1e-6) solids.push({ w, poly: rectAt(t, a, w.thick / 2) }); doorPolys.push(rectAt(a, b, w.thick / 2 + 0.02)); t = b; });
      if (f.L - t > 1e-6) solids.push({ w, poly: rectAt(t, f.L, w.thick / 2) });
    });
    const obs = m.obstacles.filter(o => { const r = HM.get(m, o.room); return r && r.level === lid && o.kind !== 'zina' && !(o.kind === 'b64yo' && /_(P|L)\d+$/.test(o.id || '')); }).map(o => o.polygon);
    const zones = m.ufhZones.filter(z => HM.levelOf(m, z) === lid);
    const dPoly = (p, P) => { let mn = Infinity; for (let i = 0; i < P.length; i++) mn = Math.min(mn, HG.distPtSeg(p, P[i], P[(i + 1) % P.length])); return mn; };
    // har ko'pburchak faqat o'z chegaraviy to'rtburchagidagi kataklarda tekshiriladi (tezlik)
    const cellsIn = (P, pad, fn) => { const b = HG.bbox(P), i0 = Math.max(0, Math.floor((b[0] - pad - x0) / GP)), i1 = Math.min(nx - 1, Math.floor((b[2] + pad - x0) / GP)), j0 = Math.max(0, Math.floor((b[1] - pad - y0) / GP)), j1 = Math.min(ny - 1, Math.floor((b[3] + pad - y0) / GP)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nx + i, [cx(i), cy(j)]); };
    const inRoom = new Uint8Array(N), inDoor = new Uint8Array(N), solidOf = new Int32Array(N).fill(-1);
    const nearList = new Map();   // katak → yaqin (75 mm) devor bo'laklari
    rooms.forEach(r => cellsIn(r.polygon, 0, (q, p) => { if (!inRoom[q] && HG.pip(p, r.polygon)) inRoom[q] = 1; }));
    doorPolys.forEach(d => cellsIn(d, 0, (q, p) => { if (!inDoor[q] && HG.pip(p, d)) inDoor[q] = 1; }));
    solids.forEach((sw, si) => cellsIn(sw.poly, WALL_NEAR + 0.005, (q, p) => { if (HG.pip(p, sw.poly)) { if (solidOf[q] < 0) solidOf[q] = si; } else if (dPoly(p, sw.poly) < WALL_NEAR) { if (!nearList.has(q)) nearList.set(q, []); nearList.get(q).push(sw);
      /* ★ B64: devor uchi (yon yuzasi) yonida — har ikki yo'nalishda to'siq (to'p devor uchiga tegib o'tmasin) */
      if (GP < 0.1) { const f = HG.wallFrame(sw.w), t = (p[0] - sw.poly[0][0]) * f.ux + (p[1] - sw.poly[0][1]) * f.uy, Lp = HG.d2(sw.poly[0], sw.poly[1]); if (t < -1e-6 || t > Lp + 1e-6) nearList.get(q).push({ w: sw.w, uch: true }); } } }));
    for (let q = 0; q < N; q++) {
      if (inDoor[q]) { kind[q] = 3; continue; }
      if (solidOf[q] >= 0) { const sw = solids[solidOf[q]]; if (sw.w.kind === 'ext') kind[q] = 1; else { kind[q] = 2; const f = HG.wallFrame(sw.w); wdir[q] = Math.abs(f.ux) >= Math.abs(f.uy) ? 1 : 0;
          /* ★ B64: teshik tik devor yuzasidan ham ≥ WALL_NEAR (T-tutashuv yonida devorga tegib o'tmasin) */
          if (GP < 0.1 && (nearList.get(q) || []).some(s2 => { if (s2.w === sw.w) return false; const f2 = HG.wallFrame(s2.w); return (Math.abs(f2.ux) >= Math.abs(f2.uy) ? 1 : 0) !== wdir[q]; })) kind[q] = 1; } continue; }
      if (!inRoom[q]) { kind[q] = 1; continue; }
      const nr = nearList.get(q);   // devor yuzasidan 75 mm dan yaqin: bo'ylab yurilmaydi (juftning chetki trubasi devorga tegadi); ichki devor oldida — faqat tik kesib o'tish
      if (nr && nr.length) { const ax = new Set(nr.map(sw => { const f = HG.wallFrame(sw.w); return Math.abs(f.ux) >= Math.abs(f.uy) ? 1 : 0; })); if (nr.some(sw => sw.w.kind === 'ext' || sw.uch) || ax.size > 1) kind[q] = 1; else { kind[q] = 2; wdir[q] = [...ax][0]; band[q] = 1; } }
    }
    obs.forEach(o => cellsIn(o, 0.09, (q, p) => { if (kind[q] !== 1 && (HG.pip(p, o) || dPoly(p, o) < 0.08)) kind[q] = 1; }));
    zones.forEach((z, zi) => cellsIn(z.polygon, 0, (q, p) => { if (zone[q] < 0 && HG.pip(p, z.polygon)) zone[q] = zi; }));
    return { lid, x0, y0, nx, ny, N, cx, cy, kind, wdir, zone, band, zones, doorPolys, solids,
      gp, cell: p => { const i = Math.floor((p[0] - x0) / gp), j = Math.floor((p[1] - y0) / gp); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; },
      center: q => { const i = q % nx; return [cx(i), cy((q - i) / nx)]; } };
  }

  /* manzil oldidagi nuqta: M dan tashqi normal bo'yicha birinchi bo'sh katak (≥ LA0). Ichki devor tik kesib o'tiladi (gilza, walls),
     tashqi devor, to'siq va bino tashqarisi — yo'q (null). avoid — band kataklar (kollektor oldi) */
  function approachOf(G, M, out, LA0, avoid, skip) {
    const ax = Math.abs(out[0]) >= Math.abs(out[1]) ? 0 : 1; let walls = 0, inW = false;
    for (let LA = 0.05; LA <= 1.3 + 1e-9; LA += 0.05) {
      const A = [M[0] + out[0] * LA, M[1] + out[1] * LA], q = G.cell(A); if (q < 0) return null;
      const k = G.kind[q];
      if (k === 1) { if (LA <= (skip || 0) + 1e-9) continue; return null; }   // radiator: portlar tashqi devor yonida (devor oldi kataklari o'tkaziladi)
      if (k === 2) { if (G.wdir[q] !== ax) return null; if (!G.band[q] && !inW) { walls++; inW = true; } continue; }
      inW = false;
      if (LA >= LA0 - 1e-9 && !(avoid && avoid.has(q))) return { LA: r4(LA), A, q, walls };
    }
    return null;
  }
  /* masofa maydoni: kollektor oldidan har katakkacha eng arzon yo'l (m), to'siqlarsiz; ichki devor — gilza narxi, o'z zonasi — qimmat */
  function distField(G, srcs, ownZone) {
    const { nx, ny, N, kind, wdir, zone, band } = G, D = new Float64Array(N).fill(Infinity), done = new Uint8Array(N), H = Heap();
    srcs.forEach(q => { if (q >= 0 && kind[q] !== 1 && D[q] > 0) { D[q] = 0; H.push(q, 0); } });
    while (H.size) {
      const q = H.pop(); if (done[q]) continue; done[q] = 1;
      const i = q % nx, j = (q / nx) | 0, dq = D[q];
      for (let d = 0; d < 4; d++) {
        if (kind[q] === 2 && (d & 1) !== wdir[q]) continue;
        const ni = i + DX[d], nj = j + DY[d]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const nq = nj * nx + ni, k = kind[nq]; if (k === 1 || (k === 2 && (d & 1) !== wdir[nq])) continue;
        const c = dq + GP + (k === 2 ? (band[nq] ? 0.1 : COST.wall) : 0) + (ownZone >= 0 && zone[nq] === ownZone ? COST.own : 0);
        if (c < D[nq]) { D[nq] = c; H.push(nq, c); }
      }
    }
    return D;
  }
  // kollektor oldidagi kataklar (masofa maydoni manbai): old tomonda 0,45–0,8 m, kollektor eni bo'ylab
  function frontCells(m, G, man) {
    const F = HM.manFrame(man), w = Math.max(0.3, ((man.members || []).length + 1) * GP / 2), out = [];
    for (let s = 0.45; s <= 0.8 + 1e-9 && !out.length; s += GP / 2) for (let t = -w; t <= w + 1e-9; t += GP) { const q = G.cell([F.o[0] + F.n[0] * s + F.u[0] * t, F.o[1] + F.n[1] * s + F.u[1] * t]); if (q >= 0 && (G.kind[q] === 0 || G.kind[q] === 3)) out.push(q); }
    return out;
  }
  // yaqinlashish yo'lagi kataklari (M → A): o'q chizig'i, konturda oxirgi 0,3 m — uch katak eni
  function corridorCells(G, M, out, LA, wide) {
    const h = [-out[0], -out[1]], cs = new Set();
    for (let s = -0.05; s <= LA + 1e-9; s += GP / 2) { const p = [M[0] + out[0] * s, M[1] + out[1] * s]; (wide && s < 0.3 ? [-1, 0, 1] : [0]).forEach(k => { const q = G.cell([p[0] - h[1] * k * GP, p[1] + h[0] * k * GP]); if (q >= 0) cs.add(q); }); }
    return cs;
  }
  /* zona konturlari uchun podvodka narxi: reach(M, out) — kollektordan kirish oldidagi nuqtagacha (m), gilza +6 m; yo'q — Infinity.
     taken — boshqa manzillarning yaqinlashish yo'laklari (ustma-ust tushsa +50) */
  // kollektor shu zona ustiga qarab turibdi (oldi zona ichida): podvodkalar baribir zona ustidan chiqadi (D7) — o'z zonasi jarimasi yo'q,
  // kontur kirishiga ichkaridan ham yaqinlashish mumkin
  const homeZone = (m, man, zone) => { const F = HM.manFrame(man); return HG.pip([F.o[0] + F.n[0] * 0.3, F.o[1] + F.n[1] * 0.3], zone.polygon); };
  function reachFn(m, G, man, zone, taken) {
    const home = homeZone(m, man, zone), zi = G.zones.indexOf(zone), D = distField(G, frontCells(m, G, man), home ? -1 : zi);
    const fn = (M, out) => {
      let a = approachOf(G, M, out, 0.45), inside = false;
      if (a && !home && G.zone[a.q] === zi) a = null;   // tashqaridan yaqinlashish o'z zonasi ichidan bo'lmaydi (qismlar orasidagi kesik)
      // ichkaridan (podvodka o'z zonasi ustidan, D7 ogohlantirish): kollektor zonasida — oddiy, boshqa zonada — faqat boshqa yo'l bo'lmasa (+15)
      const pin = home ? 1.5 : 15, b = approachOf(G, M, [-out[0], -out[1]], 0.45);
      if (b && G.zone[b.q] === zi && (!a || D[b.q] + pin < D[a.q] + a.walls * 6)) { a = b; inside = true; out = [-out[0], -out[1]]; }
      if (!a) return { v: Infinity };
      let v = D[a.q] + a.walls * 6 + (inside ? pin : 0);
      if (taken && taken.size) {   // yo'lak va A dan oldingi 0,3 m (juft shu yerdan to'g'ri keladi) — boshqa yo'laklardan bir katak uzoqda
        const cs = corridorCells(G, M, out, a.LA, true); for (let k = 1; k <= 3; k++) { const q = G.cell([a.A[0] + out[0] * GP * k, a.A[1] + out[1] * GP * k]); if (q >= 0) cs.add(q); }
        const nx = G.nx; outer: for (const q of cs) for (const r of [q, q + 1, q - 1, q + nx, q - nx]) if (taken.has(r)) { v += 500; break outer; }
      }
      return { v, inside };
    };
    return fn;
  }
  // qavatdagi radiatorlar va joylashgan konturlarning yaqinlashish yo'laklari
  function takenCells(m, G, loops) {
    const t = new Set(), add = cs => cs.forEach(q => t.add(q));
    // kollektor oldi va orqasi (yelpig'ich, devor) — kontur kirishi yo'lagi bu yerdan o'tmaydi
    m.manifolds.filter(x => x.level === G.lid).forEach(x => { const nOut = Math.max(1, (x.members || []).length, m.ufhZones.reduce((s2, z) => s2 + ((z.manifoldK || z.manifold) === x.id ? (z.loopsN || 1) : 0), 0)), F = HM.manFrame(x), w = Math.max(0.46, nOut * 0.05 / 2 + 0.25);
      for (let a = -w; a <= w + 1e-9; a += GP / 2) for (let b = -0.45; b <= 0.7 + 1e-9; b += GP / 2) { const q = G.cell([F.o[0] + F.u[0] * a + F.n[0] * b, F.o[1] + F.u[1] * a + F.n[1] * b]); if (q >= 0) t.add(q); } });
    m.radiators.filter(r => HM.levelOf(m, r) === G.lid).forEach(r => { const F = HM.radFrame(m, r), rp = HM.radPorts(m, r); if (rp.length < 2) return; const M = [(rp[0].pos[0] + rp[1].pos[0]) / 2, (rp[0].pos[1] + rp[1].pos[1]) / 2], a = approachOf(G, M, F.n, 0.3, null, 0.2); if (a) add(corridorCells(G, M, F.n, a.LA, false)); });
    (loops || []).forEach(l => { const M = [(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2], o = l.out && (l.inside ? [-l.out[0], -l.out[1]] : l.out), a = o && approachOf(G, M, o, 0.4); if (a) add(corridorCells(G, M, o, a.LA, true)); });
    return t;
  }

  /* A*: holat — (katak, yo'nalish, oxirgi burilishdan beri kataklar 1..3). opts: man, circ, ownZone, occ, allowSame, attract */
  /* ★ B64 · «аввал йўлак, кейин контур»: har xona uchun podvodka TO'PI (kengligi w = 2·n·TOP_D, n — xona konturlari) kollektordan
     xonagacha. To'p o'q chizig'i to'rda: devordan va boshqa to'pdan ≥ w/2 (+ katak), ichki devordan faqat tik (bitta katta teshik),
     tranzitda devor bo'ylab (xona o'rtasi qimmat), burilishlar orasi ≥ RUNMIN katak. Natija — to'p yo'lagi kataklari (keyin konturlar
     uchun to'siq) va o'q chizig'i. distOf — BFS masofa maydoni (m) berilgan manba kataklaridan */
  function distOf(G, isSrc) {
    const { nx, ny, N } = G, D = new Int32Array(N).fill(-1), qu = [];
    for (let q = 0; q < N; q++) if (isSrc(q)) { D[q] = 0; qu.push(q); }
    for (let h = 0; h < qu.length; h++) { const q = qu[h], i = q % nx, j = (q / nx) | 0;
      for (let d = 0; d < 4; d++) { const ni = i + DX[d], nj = j + DY[d]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue; const r = nj * nx + ni; if (D[r] >= 0) continue; D[r] = D[q] + 1; qu.push(r); } }
    const gp = G.gp || GP; return Float32Array.from(D, v => v < 0 ? 1e9 : v * gp);
  }
  // to'p o'q chizig'i A* (holat: katak, yo'nalish, yugurish). ok(q, d) — kirish mumkinmi; extra(q) — qo'shimcha narx; goal(q) — manzil
  let FAB = null;   // fatAstar buferlari: har chaqiriqda 80 MB ajratilmasin — avlod belgisi bilan qayta ishlatiladi
  function fatAstar(G, start, ok, extra, goal, opts) {
    opts = opts || {}; const { nx, ny, N } = G, S = N * 32;
    if (!FAB || FAB.S < S || FAB.gen > 4e9) FAB = { S, g: new Float64Array(S), came: new Int32Array(S), sg: new Uint32Array(S), sc: new Uint32Array(S), gen: 0 };
    const gen = ++FAB.gen, gA = FAB.g, came = FAB.came, sg = FAB.sg, sc = FAB.sc, EX = opts.E || null;
    const g = { get: x => sg[x] === gen ? gA[x] : Infinity }, gs = (x, v, c) => { sg[x] = gen; gA[x] = v; came[x] = c; };
    const heap = [], hv = [], push = (x, f) => { heap.push(x); hv.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hv[p] <= hv[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hv[p], hv[i]] = [hv[i], hv[p]]; i = p; } };
    const pop = () => { const t = heap[0], lk = heap.pop(), lv = hv.pop(); if (heap.length) { heap[0] = lk; hv[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let k = i; if (l < heap.length && hv[l] < hv[k]) k = l; if (r < heap.length && hv[r] < hv[k]) k = r; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; [hv[k], hv[i]] = [hv[i], hv[k]]; i = k; } } return t; };
    const hfn = opts.h || (() => 0), st = (q, d, r) => (q * 4 + d) * 8 + r, gp = G.gp || GP;
    const RM = Math.min(7, opts.runMin || RUNMIN);   // ★ B64: keng to'pda ichki truba U-burilishda qisqaradi — burilishlar orasi to'p eniga qarab
    const s0 = st(start.q, start.d, opts.r0 != null ? Math.min(opts.r0, RM) : RM); gs(s0, 0, -1); push(s0, hfn(start.q)); let goalS = -1, it = 0;
    while (heap.length && it++ < 4e6) {
      const s2 = pop(); if (sc[s2] === gen) continue; sc[s2] = gen; const r = s2 & 7, d = (s2 >> 3) & 3, q = s2 >> 5, g2 = gA[s2];
      if (goal(q, d)) { goalS = s2; break; }   // ★ B64-3: goal(q, d) — kirish yo'nalishi ham (podvodka dumi)
      for (const nd of [d, (d + 1) & 3, (d + 3) & 3]) {
        if (nd !== d && (r < RM || (opts.turn && !opts.turn(q)))) continue;
        const i = q % nx, j = (q / nx) | 0, ni = i + DX[nd], nj = j + DY[nd]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const nq = nj * nx + ni; if (!ok(nq, nd)) continue;
        let c = gp + (nd !== d ? 2.0 : 0) + (EX ? EX[nq] : extra(nq, nd)); if (opts.tree) { const tm = opts.tree.get(nq); if (tm && (tm & (1 << nd))) c -= opts.treeBonus; }
        const nr = nd !== d ? 1 : Math.min(RM, r + 1), ns = st(nq, nd, nr);
        if (g2 + c < g.get(ns)) { gs(ns, g2 + c, s2); push(ns, g2 + c + hfn(nq)); }
      }
    }
    if (goalS < 0) return null;
    const seq = []; for (let x = goalS; x >= 0; x = came[x]) seq.push({ q: x >> 5, d: (x >> 3) & 3 }); seq.reverse(); return { seq, cost: gA[goalS] };
  }
  // to'p yo'lagi kataklari: o'q chizig'idan yon tomonga ≤ h (burilishda — kvadrat)
  function bandCells(G, seq, k) {   // k — o'q chizig'idan har tomonga katak soni (to'p eni 2k+1 katak)
    const { nx, ny } = G, out = new Set();
    seq.forEach((c, t) => { const i = c.q % nx, j = (c.q / nx) | 0, turn = t + 1 < seq.length && seq[t + 1].d !== c.d;
      for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) { if (!turn && ((c.d & 1) ? b !== 0 : a !== 0)) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; out.add(jj * nx + ii); } });
    return out;
  }
  function bundleRoutes(m, lid, opts) {
    opts = opts || {}; const G = levelGrid(m, lid), { kind, wdir, zone, nx, ny, N } = G, gp = G.gp;
    const wall = distOf(G, q => kind[q] === 1 || kind[q] === 2), out = { G, wall, bundles: [], failed: [], order: {} };
    const occ = new Int32Array(N).fill(-1);   // to'p yo'lagi egasi
    /* yo'nalishli yon bo'shliq: x bo'ylab yurganda y bo'yicha (to'siq — tashqi/to'siq, yotiq devor/oldi va boshqa to'p), y bo'ylab — x bo'yicha.
       Devordan tik o'tishda yondagi o'sha devor — teshikning bir qismi (to'siq emas) */
    const latX = new Float32Array(N), latY = new Float32Array(N);
    /* yelpig'ich qutilari: har kollektor oldida (chiqishlar qatoridan darvoza qatorigacha, tarak eni + 1 katak) — hech bir to'p kirmaydi */
    const fanB = new Uint8Array(N), fanBox = {}, combOwn = new Int32Array(N).fill(-1);
    /* kirish oldi (stub): to'p tugagan joydan xona ichkarisiga (oxirgi yo'nalishda, to'p eni) — konturlar shu tomonda; boshqa to'p bu yerdan
       o'tsa, xonaning trubalari uni kesadi. A* da qimmat, natijada «to'siq» sanaladi */
    const stubOwn = new Int32Array(N).fill(-1);
    const rayCells = (seq, k, room) => { const E = seq[seq.length - 1], de = E.d, out2 = []; if (!room) return out2; const i0 = E.q % nx, j0 = (E.q / nx) | 0;
      for (let t = 1; t <= 40; t++) { let any = false; for (let o = -k; o <= k; o++) { const ii = i0 + DX[de] * t + (DX[de] ? 0 : o), jj = j0 + DY[de] * t + (DY[de] ? 0 : o); if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
          const q = jj * nx + ii; if (kind[q] !== 0 || !HG.pip(G.center(q), room.polygon)) continue; any = true; out2.push(q); } if (!any) break; }
      return out2; };
    m.manifolds.filter(x => x.level === lid && x.kind === 'ufh').forEach(man => { const F = HM.manFrame(man), cg = G.cell([F.o[0] + F.n[0] * 0.35, F.o[1] + F.n[1] * 0.35]); if (cg < 0) return;
      const zs = m.ufhZones.filter(z => HM.levelOf(m, z) === lid && (z.manifoldK === man.id || z.manifold === man.id)), tc = zs.reduce((a, z) => a + 2 * Math.ceil((Math.max(1, Math.round(z.loopsN || 1)) - 1) / 2) + 1, 0);
      const cO = G.center(cg), half = (tc / 2 + 1) * gp, lnG = (cO[0] - F.o[0]) * F.n[0] + (cO[1] - F.o[1]) * F.n[1]; fanBox[man.id] = { cO, half, F };
      const cz = fanBox[man.id].cz = [];
      for (let q = 0; q < N; q++) { const c = G.center(q), w = [c[0] - cO[0], c[1] - cO[1]], ln = w[0] * F.n[0] + w[1] * F.n[1], lu = w[0] * F.u[0] + w[1] * F.u[1]; if (Math.abs(lu) > half) continue;
        if (ln < -gp / 2 && ln > -lnG - gp) fanB[q] = 1; else if (ln >= -gp / 2 && ln < 2.5 * gp) { combOwn[q] = -2; cz.push(q); } } });
    /* tarak zonasi (darvoza qatori + 2 qator): har ustun — o'z to'pining joyi; to'p darvozadan to'g'ri chiqadi, boshqasining ustunidan o'tmaydi */
    /* kollektor oldi (darvozadan 0,75 m gacha, tarak ± 0,5 m): to'plar shu yerda burilib tarqaladi — kollektor turgan xonaning to'pi bu yerda
       tugamaydi (tarqatish yo'lagi boshqa to'plar burilishidan narida bo'lsin, aks holda xona trubalari ularni kesadi) */
    const inFront = q => { const c = G.center(q); for (const id in fanBox) { const b = fanBox[id], w = [c[0] - b.cO[0], c[1] - b.cO[1]], ln = w[0] * b.F.n[0] + w[1] * b.F.n[1], lu = w[0] * b.F.u[0] + w[1] * b.F.u[1];
      if (ln > -gp && ln < 0.75 && Math.abs(lu) <= b.half + 0.5) return true; } return false; };
    const lat = (skip, rows, cols) => {   // skip — shu to'pning o'z kataklari to'siq emas; rows/cols berilsa faqat o'sha qator/ustunlar yangilanadi
      const oc = q => (occ[q] >= 0 && occ[q] !== skip) || fanB[q] === 1, blkY = q => kind[q] === 1 || (kind[q] === 2 && wdir[q] === 0) || oc(q), blkX = q => kind[q] === 1 || (kind[q] === 2 && wdir[q] === 1) || oc(q);
      const doRow = j => { let last = -1e9; for (let i = 0; i < nx; i++) { const q = j * nx + i; if (blkY(q)) last = i; latX[q] = (i - last) * gp; }
        last = 1e9; for (let i = nx - 1; i >= 0; i--) { const q = j * nx + i; if (blkY(q)) last = i; latX[q] = Math.min(latX[q], (last - i) * gp); } };
      const doCol = i => { let last = -1e9; for (let j = 0; j < ny; j++) { const q = j * nx + i; if (blkX(q)) last = j; latY[q] = (j - last) * gp; }
        last = 1e9; for (let j = ny - 1; j >= 0; j--) { const q = j * nx + i; if (blkX(q)) last = j; latY[q] = Math.min(latY[q], (last - j) * gp); } };
      if (rows) rows.forEach(doRow); else for (let j = 0; j < ny; j++) doRow(j);
      if (cols) cols.forEach(doCol); else for (let i = 0; i < nx; i++) doCol(i);
    };
    const latBand = (cells, skip) => { const rows = new Set(), cols = new Set(); cells.forEach(q => { cols.add(q % nx); rows.add((q / nx) | 0); }); lat(skip, rows, cols); };
    /* ★ B64-2 · kirish devori: ichki devor yonidagi (≤ 0,35 m) katak → devorning narigi tomonidagi zona. Hali tortilmagan xonaning devori
       bo'ylab yurgan to'p uning yagona kirishini to'sib qo'yadi (k1: 6-Xona to'pi 4-Xona devori bo'ylab) — ikkinchi bosqichda shu kataklar qimmat */
    let OPP = null; const oppOf = () => { if (OPP) return OPP; OPP = new Int16Array(N).fill(-1);
      for (let q = 0; q < N; q++) { if (wall[q] > 0.35 || !(kind[q] === 0 || (kind[q] === 2 && G.band[q]))) continue; const i = q % nx, j = (q / nx) | 0;
        for (let d = 0; d < 4 && OPP[q] < 0; d++) { let sw = false;
          for (let t = 1; t < 40; t++) { const ii = i + DX[d] * t, jj = j + DY[d] * t; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) break; const r = jj * nx + ii, k = kind[r];
            if (k === 1) break; if (k === 2 && !G.band[r]) { if ((d & 1) !== wdir[r]) break; sw = true; continue; }
            if (!sw) { if (t * gp > 0.35) break; continue; } if (k === 0) { if (zone[r] >= 0 && zone[r] !== zone[q]) OPP[q] = zone[r]; break; } } } }
      return OPP; };
    const mans = m.manifolds.filter(x => x.level === lid && x.kind === 'ufh');
    mans.forEach(man => {
      const F = HM.manFrame(man), zs = m.ufhZones.filter(z => HM.levelOf(m, z) === lid && (z.manifoldK === man.id || z.manifold === man.id)), d0 = dirOf(F.n);
      const sameWallMans = mans.length > 1 && mans.every(x => x.rot === man.rot);
      const multiMans = sameWallMans || (mans.length > 1 && !opts.kirishYoq);
      const homeZi = sameWallMans ? new Set(G.zones.map((z2, i2) => homeZone(m, man, z2) ? i2 : -1).filter(i2 => i2 >= 0)) : null;
      const otherZi = multiMans ? new Set(G.zones.map((z2, i2) => (z2.manifoldK || z2.manifold) !== man.id && !(homeZi && homeZi.has(i2)) ? i2 : -1).filter(i2 => i2 >= 0)) : null;
      const otherFr = multiMans ? (() => { const a = new Uint8Array(N); for (let q = 0; q < N; q++) { const c = G.center(q); for (const id in fanBox) { if (id === man.id) continue; const b = fanBox[id], w0 = c[0] - b.cO[0], w1 = c[1] - b.cO[1], ln = w0 * b.F.n[0] + w1 * b.F.n[1], lu = w0 * b.F.u[0] + w1 * b.F.u[1]; if (ln > -gp && ln < 0.65 && Math.abs(lu) <= b.half + 0.25) { a[q] = 1; break; } } } return a; })() : null;
      const c0 = G.cell([F.o[0] + F.n[0] * 0.35, F.o[1] + F.n[1] * 0.35]), axU = Math.abs(F.u[0]) >= Math.abs(F.u[1]) ? 0 : 1, sU = Math.sign(axU ? F.u[1] : F.u[0]) || 1;
      const gate = off => { if (c0 < 0) return -1; const i = c0 % nx, j = (c0 / nx) | 0, ii = i + (axU ? 0 : off * sU), jj = j + (axU ? off * sU : 0); return ii < 0 || jj < 0 || ii >= nx || jj >= ny ? -1 : jj * nx + ii; };
      /* yelpig'ich qutisi: tarak oldi (to'g'ri chiqish + yelpig'ich) — hech qaysi to'p shu yerda tugamaydi (kollektor turgan xonaning to'pi ham
         undan chiqib, o'z yo'lagini oladi) */
      let fanHalf = 0; const cO = c0 >= 0 ? G.center(c0) : F.o, inFan = q => { const c = G.center(q), w = [c[0] - cO[0], c[1] - cO[1]], ln = w[0] * F.n[0] + w[1] * F.n[1], lu = w[0] * F.u[0] + w[1] * F.u[1]; return ln < (singleHome ? 0.5 * gp : (RUNMIN + 0.5) * gp) && Math.abs(lu) <= fanHalf; };
      let occDist = new Int32Array(N).fill(1e9), curPend = null, curOp = null;
      const singleHome = zs.length === 1 && mans.length === 1 && homeZone(m, man, zs[0]);
      const job = z => { const n = Math.max(1, Math.round(z.loopsN || 1)), k = Math.ceil((n - 1) / 2), h = (k + 1) * gp, zi = G.zones.indexOf(z), room = HM.get(m, z.room), adjLim = h + 1.5 * gp;   // h — yon bo'shliq (k+1 katak)
        const isSplit = m.ufhZones.filter(z2 => z2.room === z.room).length > 1;
        /* statik qism bir marta: manzil niqobi (o'z xonasi, yelpig'ich / kollektor oldi emas; bo'lingan xonada o'z zonasi) */
        let base = null, rm = null; const mk = () => { base = new Uint8Array(N); rm = [];
          if (room) { const polyTgt = isSplit ? z.polygon : room.polygon, bb = HG.bbox(polyTgt), i0 = Math.max(0, Math.floor((bb[0] - G.x0) / gp)), i1 = Math.min(nx - 1, Math.floor((bb[2] - G.x0) / gp)), j0 = Math.max(0, Math.floor((bb[1] - G.y0) / gp)), j1 = Math.min(ny - 1, Math.floor((bb[3] - G.y0) / gp));
            for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const q = jj * nx + ii; if (kind[q] !== 0 || !HG.pip(G.center(q), polyTgt)) continue; rm.push(q); if (!inFan(q) && (singleHome || !inFront(q))) base[q] = 1; }
            if (isSplit && !rm.length) { const bbR = HG.bbox(room.polygon), r0 = Math.max(0, Math.floor((bbR[0] - G.x0) / gp)), r1 = Math.min(nx - 1, Math.floor((bbR[2] - G.x0) / gp)), s0 = Math.max(0, Math.floor((bbR[1] - G.y0) / gp)), s1 = Math.min(ny - 1, Math.floor((bbR[3] - G.y0) / gp));
              for (let jj = s0; jj <= s1; jj++) for (let ii = r0; ii <= r1; ii++) { const q = jj * nx + ii; if (kind[q] !== 0 || !HG.pip(G.center(q), room.polygon)) continue; rm.push(q); if (!inFan(q) && (singleHome || !inFront(q))) base[q] = 1; } } } };
        const stAt = q => Math.fround((kind[q] === 2 ? 0.3 : 0) + (otherFr && otherFr[q] ? 3.0 : 0) + (kind[q] === 0 && zone[q] !== zi ? Math.max(0, wall[q] - h - 0.15) * (zone[q] < 0 ? 2.2 : (homeZi && homeZi.has(zone[q]) ? 0.4 : 2.2)) + (otherZi && otherZi.has(zone[q]) ? 1.5 : 0) : 0));
        const J0 = { z, n, k, h, zi, room, rm: () => { if (!base) mk(); return rm; }, goal: q => { if (!base) mk(); return base[q] === 1 && latX[q] >= h - 1e-9 && latY[q] >= h - 1e-9 && occ[q] < 0; },
          ok: (q, d) => { const k = kind[q]; if (k === 1 || occ[q] >= 0 || fanB[q] || (combOwn[q] !== -1 && combOwn[q] !== zi)) return false; if (k === 2 && (d & 1) !== wdir[q]) return false; return ((d & 1) ? latX[q] : latY[q]) >= h - 1e-9; },
          okTurn: q => { if (!(latX[q] >= h - 1e-9 && latY[q] >= h - 1e-9 && kind[q] !== 2)) return false;   /* burilish kvadrati (2k+1)² — burchak kataklari ham devor oldi emas */
            const i = q % nx, jj = (q / nx) | 0; for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) { const ii = i + a, j2 = jj + b; if (ii < 0 || j2 < 0 || ii >= nx || j2 >= ny) return false; const r2 = j2 * nx + ii; if (kind[r2] === 1 || (n >= 3 && occ0[r2] >= 0)) return false; } return true; },
          extra: q => stAt(q) + (stubOwn[q] >= 0 && stubOwn[q] !== zi ? 3 : 0) - (occDist[q] < 1e8 && Math.fround(occDist[q] * gp) <= adjLim ? 0.02 : 0),
          extraP: q => Math.fround(stAt(q) + (stubOwn[q] >= 0 && stubOwn[q] !== zi ? 3 : 0) - (occDist[q] < 1e8 && Math.fround(occDist[q] * gp) <= adjLim ? 0.02 : 0) + (curOp && curOp[q] >= 0 && curOp[q] !== zi && curPend.has(curOp[q]) ? KIRISH_P : 0)) }; return J0; };
      // 1) tartib (routeLevel dagidek): o'rta darvozadan ingichka yo'llar daraxti — avval yaqinlari, keyingilari mavjud tana bo'ylab (arzon);
      //    ikki yo'l ajralgan qadamdagi burilish bo'yicha (chapga — chapda); biri ikkinchisining yo'lida tugasa — manzili qaysi tomonda
      lat(); const J = zs.map(job), mid = gate(0), tree = new Map(); fanHalf = (J.reduce((s2, j) => s2 + 2 * j.k + 1, 0) / 2 + 1) * gp;
      const thinOk = (q, d) => { const k = kind[q]; if (k === 1 || fanB[q]) return false; if (k === 2 && (d & 1) !== wdir[q]) return false; return true; };
      J.forEach(j => { const r = fatAstar(G, { q: mid, d: d0 }, thinOk, j.extra, j.goal, {}); j.len = r ? r.seq.length : 1e9; });
      J.slice().sort((a, b) => a.len - b.len).forEach(j => {
        const r = fatAstar(G, { q: mid, d: d0 }, thinOk, q2 => j.extra(q2), j.goal, { tree, treeBonus: gp * 0.6 });
        j.pre = r ? r.seq : null; if (r) r.seq.forEach(x => tree.set(x.q, (tree.get(x.q) || 0) | (1 << x.d))); });
      const turnAt = (sq, k) => { if (k <= 0 || k >= sq.length || sq[k].d === sq[k - 1].d) return 0; return ((sq[k].d - sq[k - 1].d + 4) % 4) === 1 ? -1 : 1; };
      const firstTurn = sq => { if (!sq) return 0; for (let k = 1; k < sq.length; k++) { const t = turnAt(sq, k); if (t) return t; } return 0; };
      const cmp = (A, B) => { const a = A.pre, b = B.pre; if (!a || !b) return (a ? 0 : 1) - (b ? 0 : 1);
        let k = 0; while (k < a.length && k < b.length && a[k].q === b[k].q && a[k].d === b[k].d) k++;
        if (k >= a.length || k >= b.length) { const endA = k >= a.length, Sx = endA ? A : B, Lx = endA ? b : a, jj = Math.min(k, Lx.length - 1), v = [DX[Lx[jj].d], DY[Lx[jj].d]], pq = G.center(Lx[Math.max(0, k - 1)].q), e = G.center(Sx.pre[Sx.pre.length - 1].q), w = [e[0] - pq[0], e[1] - pq[1]];
          const left = v[0] * w[1] - v[1] * w[0] > 0; return endA ? (left ? -1 : 1) : (left ? 1 : -1); }
        return turnAt(a, k) - turnAt(b, k); };
      J.sort(cmp); J.forEach(j => { j.side = firstTurn(j.pre); });
      // chap (yo'nalish d0 ga nisbatan) → u ning qaysi tomoni
      const uSign = (DX[d0] * F.u[1] - DY[d0] * F.u[0]) > 0 ? -1 : 1;
      const totC = J.reduce((s2, j) => s2 + 2 * j.k + 1, 0);   // tarak: har xona 2k+1 katak, chapdan o'ngga
      const c0i = c0 % nx, c0j = (c0 / nx) | 0, cz = (fanBox[man.id] || {}).cz || [];
      const setOff = JJ => { let acc = 0; JJ.forEach(j => { j.off = uSign * (acc + j.k - Math.floor(totC / 2)); acc += 2 * j.k + 1; });
        cz.forEach(q => { const co = (axU ? ((q / nx) | 0) - c0j : (q % nx) - c0i) * sU, o = JJ.find(j => Math.abs(co - j.off) <= j.k); combOwn[q] = o ? o.zi : -2; }); };
      // 2) ichkaridagisi oldin: chapga buriladiganlar chapdan, o'ngga — o'ngdan, to'g'ri ketadiganlar oxirida (ichma-ich L)
      const seqOf = JJ => { const Lq = [], Rq = [], Sq = []; JJ.forEach(j => (j.side < 0 ? Lq : j.side > 0 ? Rq : Sq).push(j)); return Lq.concat(Rq.reverse(), Sq); };
      /* ketma-ket tortish; tortilmagan to'p tartibda oldinga o'tib, hammasi qayta (≤ 6 urinish) — eng kam yiqilgan, keyin eng qisqa */
      const occ0 = occ.slice(), base = out.bundles.length, stub0 = stubOwn.slice(), latX0 = latX.slice(), latY0 = latY.slice();
      const maxSteps = Math.max(4, ...J.map(j => Math.ceil((j.h + 1.5 * gp) / gp) + 1));
      const occDist0 = new Int32Array(N).fill(1e9);
      const addOccDist = (D, seeds) => { const qu = []; seeds.forEach(q => { if (D[q] > 0) { D[q] = 0; qu.push(q); } });
        for (let h = 0; h < qu.length; h++) { const q = qu[h], d = D[q]; if (d >= maxSteps) continue; const i = q % nx, jj = (q / nx) | 0;
          for (let dir = 0; dir < 4; dir++) { const ni = i + DX[dir], nj = jj + DY[dir]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue; const r = nj * nx + ni; if (D[r] > d + 1) { D[r] = d + 1; qu.push(r); } } } };
      if (base > 0) { const s0 = []; for (let q = 0; q < N; q++) if (occ0[q] >= 0) s0.push(q); addOccDist(occDist0, s0); }
      const seenJ = new Uint32Array(N); let genJ = 0, best = null;
      const tryOrder = (ord, kd, limBad) => { occ.set(occ0); stubOwn.set(stub0); latX.set(latX0); latY.set(latY0); occDist.set(occDist0);
        const got = [], bad = [], pend = kd ? new Set(ord.map(x => x.zi)) : null;
        for (let oi = 0; oi < ord.length; oi++) {
          const j = ord[oi]; if (pend) pend.delete(j.zi); curPend = pend; curOp = pend && pend.size ? oppOf() : null;
          // kollektordan ≥ 0,25 m to'g'ri — yelpig'ichga joy; sig'masa qisqaroq to'g'ri bilan
          /* burilishlar orasi: U-burilishda ichki truba 2·o ga qisqaradi — 0,16 m (ikki 90°, R = 80 mm) + 2·o; sig'masa — asosiy RUNMIN (egilish tekshiruvi ko'rsatadi) */
          const oMax = (2 * j.n - 1) / 2 * TOP_D, rmJ = Math.max(RUNMIN, Math.ceil((2 * EGIL_R + 2 * oMax) / gp - 1e-9));
          const q0 = gate(j.off), rOpts = rmJ === RUNMIN ? [[0, rmJ], [2, rmJ], [rmJ, rmJ]] : [[0, rmJ], [2, rmJ], [rmJ, rmJ], [0, RUNMIN], [2, RUNMIN], [RUNMIN, RUNMIN]];
          let r = null;
          if (q0 >= 0 && j.rm().some(j.goal)) {
            const gJ = ++genJ, quJ = [q0]; seenJ[q0] = gJ; let hitJ = false;
            for (let hJ = 0; hJ < quJ.length && !hitJ; hJ++) { const cq = quJ[hJ], ci = cq % nx, cj = (cq / nx) | 0;
              for (let dd = 0; dd < 4; dd++) { const ni = ci + DX[dd], nj = cj + DY[dd]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
                const nq = nj * nx + ni; if (seenJ[nq] !== gJ && j.ok(nq, dd)) { if (j.goal(nq)) { hitJ = true; break; } seenJ[nq] = gJ; quJ.push(nq); } } }
            if (hitJ) for (const [r0, rm] of rOpts) { r = fatAstar(G, { q: q0, d: d0 }, j.ok, j.extraP, j.goal, { turn: j.okTurn, r0, runMin: rm }); if (r && new Set(r.seq.map(x => x.q)).size < r.seq.length) r = null; if (r) break; }
          }   // o'zini kesgan yo'l — rad
          if (!r) { bad.push(j); if (bad.length > limBad) return { got, bad, len: 1e9, cf: [], conf: 99, occ: occ0, stub: stub0 }; continue; }
          const band = bandCells(G, r.seq, j.k), id = base + got.length; band.forEach(q => { if (occ[q] < 0) occ[q] = id; }); latBand(band); addOccDist(occDist, band); const ray = rayCells(r.seq, j.k, j.room); ray.forEach(q => { if (stubOwn[q] < 0) stubOwn[q] = j.zi; });
          got.push({ j, man: man.id, zone: j.z.id, n: j.n, k: j.k, h: j.h, room: j.room, w: (2 * j.k + 1) * gp, off: j.off, seq: r.seq, line: r.seq.map(x => G.center(x.q)), band, ray });
        }
        return confOf({ got, bad, len: got.reduce((a, b) => a + b.seq.length, 0), occ: occ.slice(), stub: stubOwn.slice() }, kd); };
      /* to'qnashuv: (a) kirish oldini boshqa to'p kesgan; (b) boshqa to'plar xonani bo'lib, to'p oxiridan xonaning > 10 % iga o'tib bo'lmaydi.
         ★ B64-2 · fine — faqat devordan > 0,3 m kataklar sanaladi: devor bo'ylab o'tgan tranzit to'p ortidagi ingichka tasma «bo'linish» emas
         (k1: «6-Xona» to'pi «3-Xona» ning tashqi devorlari bo'ylab — trubalar kesishmaydi, lekin eski o'lchov 81 % deb rad etardi) */
      /* ★ B64-3: kollektor xonasining bitta juftli to'pi tarak o'rtasida (ikki tomonida qo'shni to'p) — dumi konturga chiqolmaydi: to'qnashuv ('u') */
      const sandwich = j => j.n === 1 && homeZone(m, man, j.z) && J.some(x => x.off < j.off) && J.some(x => x.off > j.off);
      const confOf = (R, fine) => { const oc = R.occ;
        const cut = (B, id) => { const R0 = B.j.rm(), R2 = fine ? R0.filter(q => wall[q] > 0.3) : R0; if (R2.length < 10) return false; const inR = new Set(R0), seen = new Set(), E0 = B.seq[B.seq.length - 1].q, st = [E0]; seen.add(E0);
          while (st.length) { const q = st.pop(), i = q % nx, jj = (q / nx) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, j2 = jj + b; if (ii < 0 || j2 < 0 || ii >= nx || j2 >= ny) continue; const r2 = j2 * nx + ii; if (seen.has(r2) || !inR.has(r2) || (sameWallMans && fanB[r2]) || (oc[r2] >= 0 && oc[r2] !== id)) continue; seen.add(r2); st.push(r2); } }
          let n2 = 0; R2.forEach(q => { if (seen.has(q)) n2++; }); return n2 < 0.9 * R2.length; };
        R.cf = R.got.map((B, i) => (B.ray.some(q => oc[q] >= 0 && oc[q] !== base + i) ? 'r' : '') + (!((fine || sameWallMans) && homeZone(m, man, B.j.z)) && cut(B, base + i) ? 'c' : '') + (sandwich(B.j) ? 'u' : '')); R.conf = R.cf.reduce((a, x) => a + x.length, 0); return R; };
      const score = A2 => A2.bad.length * 1e6 + A2.conf * 1e3 + A2.len, better = (A2, B2) => !B2 || score(A2) < score(B2);
      const evalComb = (JJ, tries, kd) => { setOff(JJ); let ord = seqOf(JJ), b = null;
        for (let t = 0; t < tries; t++) {
          const limBad = Math.min(b ? b.bad.length : Infinity, best ? best.bad.length : Infinity);
          const R2 = tryOrder(ord, kd, limBad);
          if (better(R2, b)) b = R2; if (!R2.bad.length) break; const f = R2.bad[0]; ord = [f].concat(ord.filter(j => j !== f));
        }
        b.comb = JJ.slice(); b.offs = JJ.map(j => j.off); return b; };
      /* tarak tartibi: ingichka yo'llardan boshlab, qo'shni ikkitasini almashtirib (≤ 2 aylanish) — kam yiqilgan, keyin qisqa */
      best = evalComb(J, 6);
      /* yiqilgan yoki kirish oldini kesgan to'p qolsa — tarakning boshqa tartiblari (≤ 60 ta, kichik o'zgarishdan boshlab), birinchi toza chiqqani olinadi */
      const permsOf = P0 => { const perms = [], rec = (pre, rest) => { if (perms.length > 400) return; if (!rest.length) { perms.push(pre); return; } rest.forEach((x, i) => rec(pre.concat([x]), rest.filter((_, k) => k !== i))); };
        rec([], P0); const dis = p => p.reduce((a2, x, i) => a2 + Math.abs(P0.indexOf(x) - i), 0); return perms.sort((p, q) => dis(p) - dis(q)); };
      if ((best.bad.length || best.conf) && J.length > 2) {
        for (const p of permsOf(best.comb).slice(1, 61)) { const R2 = evalComb(p, 2); if (better(R2, best)) best = R2; if (!best.bad.length && !best.conf) break; } }
      for (let pass = 0; pass < 2 && J.length > 1; pass++) { let imp = false;
        for (let i = 0; i + 1 < J.length; i++) { const JJ = best.comb.slice(); [JJ[i], JJ[i + 1]] = [JJ[i + 1], JJ[i]]; const R2 = evalComb(JJ, 3); if (better(R2, best)) { best = R2; imp = true; } }
        if (!imp) break; }
      /* ★ B64-2 · hammasidan keyin ham to'qnashuv qoldi (k1: «3-Xona» to'pi «6-Xona» kirishini to'sdi) — uchinchi bosqich «kirish devori» narxi bilan
         (KIRISH_P: hali tortilmagan xona devori bo'ylab yurish qimmat) va aniq o'lchov bilan (confOf fine: devor bo'yidagi tasma va kollektor turgan
         xona — bo'linish emas): boshlang'ich tartib, keyin eng yaxshisiga yaqin ≤ 60 tartib, toza chiqqanda to'xtaydi. Toza chiqqan kollektorda
         ishlamaydi — natija va vaqt avvalgidek (bayt-ba-bayt). opts.kirishYoq — o'chirish (t503 D dagi ataylab buzish) */
      if ((best.bad.length || best.conf) && !opts.kirishYoq) { confOf(best, true);
        for (const p of [J].concat(permsOf(best.comb).slice(0, 61))) { if (!best.bad.length && !best.conf) break; const R2 = evalComb(p, p === J ? 6 : 2, true); if (better(R2, best)) best = R2; } }
      /* ★ Stage 1 (v2): agar biron zona qo'shni to'plar orasida qisilib qolsa — burchak/tsiklik tartib va chetlarga ko'chirish
         orqali faqat `bad.length` HAQIQATAN kamaysagina qabul qilinadi (conf evaziga boshqa zonani yiqitmaydi!) */
      if (best.bad.length && best.comb && best.comb.length > 1) {
        const strictlyFewerBad = (A2, B2) => A2.bad.length < B2.bad.length || (A2.bad.length === B2.bad.length && better(A2, B2) && A2.bad.every(x => B2.bad.includes(x)));
        const trySet = [];
        trySet.push(J.slice());
        const candsAng = zs.map(z => {
          const jObj = J.find(x => x.z === z);
          const preP = jObj && jObj.pre && jObj.pre.length ? G.center(jObj.pre[jObj.pre.length - 1].q) : HG.centroid(z.polygon);
          const w = [preP[0] - F.o[0], preP[1] - F.o[1]];
          return { j: jObj, ang: Math.atan2(w[0] * F.u[0] + w[1] * F.u[1], w[0] * F.n[0] + w[1] * F.n[1]) };
        }).filter(x => x.j).sort((a, b) => a.ang - b.ang).map(x => x.j);
        trySet.push(candsAng);
        const ordJ0 = J.slice().sort((a, b) => (a.side - b.side));
        trySet.push(ordJ0);
        for (let sh = 1; sh < best.comb.length; sh++) trySet.push(best.comb.slice(sh).concat(best.comb.slice(0, sh)));
        for (const cand of trySet) {
          const R2 = evalComb(cand, 4, !opts.kirishYoq);
          if (strictlyFewerBad(R2, best)) { best = R2; if (!best.bad.length) break; }
        }
        if (best.bad.length) {
          for (const jb of best.bad.slice()) {
            if (!best.bad.includes(jb)) continue;
            const rest = best.comb.filter(x => x !== jb);
            for (let pos = 0; pos <= rest.length; pos++) {
              const R2 = evalComb(rest.slice(0, pos).concat([jb], rest.slice(pos)), 3, !opts.kirishYoq);
              if (strictlyFewerBad(R2, best)) { best = R2; if (!best.bad.length) break; }
            }
          }
        }
      }
      setOff(best.comb); out.order[man.id] = best.comb.map(j => j.z.id);
      occ.set(best.occ); stubOwn.set(best.stub); out.bundles.push(...best.got); best.bad.forEach(j => out.failed.push(j.z.id));
      if (opts.diag) best.bad.forEach(j => (out.why = out.why || []).push({ zone: j.z.id, n: j.n, pre: !!j.pre }));
    });
    /* ikkinchi o'tish — xona ichidagi tarqatish yo'lagi (spine): to'p kirgan joydan devor bo'ylab (oxirgi yo'nalishga tik) ikki tomonga
       bo'sh joygacha (boshqa to'p, devor, xona chegarasi); xonaning har konturi kirishi shu yo'lak tomonida */
    lat(-1);
    out.bundles.forEach((B, id) => {
      latBand(B.band, id); const E = B.seq[B.seq.length - 1], de = E.d, alongX = (de & 1) === 1, lt = alongX ? latY : latX, sp = { a: [], b: [] };
      for (const sg of [-1, 1]) { let q = E.q; for (let t = 0; t < 2000; t++) { const i = q % nx, jj = (q / nx) | 0, ni = i + (alongX ? sg : 0), nj = jj + (alongX ? 0 : sg); if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) break;
          const nq = nj * nx + ni; if (kind[nq] !== 0 || (occ[nq] >= 0 && occ[nq] !== id) || lt[nq] < B.h - 1e-9 || !(B.room && HG.pip(G.center(nq), B.room.polygon))) break; (sg < 0 ? sp.a : sp.b).push(nq); q = nq; } }
      B.spine = sp.a.reverse().concat([E.q], sp.b); B.spineAxis = alongX ? 0 : 1; B.de = de; B.sband = new Set();
      B.spine.forEach(q => { const i = q % nx, jj = (q / nx) | 0; for (let o = -B.k; o <= B.k; o++) { const ii = i + (alongX ? 0 : o), j2 = jj + (alongX ? o : 0); if (ii >= 0 && j2 >= 0 && ii < nx && j2 < ny) B.sband.add(j2 * nx + ii); } });
      B.sband.forEach(q => { if (occ[q] < 0) occ[q] = id; });
      const touched = new Set(B.band); B.sband.forEach(q => touched.add(q)); latBand(touched, -1);
    });
    return out;
  }
  /* ★ B64 · trubalar (Muzaffar aka 22.10: «ораси очиқ бўлмасин», «кесишмайдиган тартиб», «бир хонанинг веткалари кетма-кет»):
     har kontur — ikki truba, to'p o'q chizig'idan TOP_D oraliqda (tegib). Xonada to'p tarqatish yo'lagiga bo'linadi: chap / o'ng guruh,
     chetdagi truba — eng uzoq konturga (yo'lakning devorga yaqin chizig'i), ichkaridagisi — eng yaqiniga: kesishmaydi. Kontur kirishi va
     chiqishiga to'g'ri (uzluksiz). Kollektorda — chiqishlar tarakdagi tartibda (u bo'yicha), har juft o'z chiqishiga: chiqishdan pastga,
     keyin 45° bilan to'pdagi o'rniga. Izolyatsiya (gofra) — o'z xonasidan tashqaridagi qism va kollektor oldi (0,5 m). Teshik — har to'p
     har ichki devordan bitta (eni = to'p eni + TESHIK_ZAXIRA) */
  const TESHIK_ZAXIRA = 0.05, KOLLEKTOR_OLDI = 0.5, KIRISH_P = 0.15;   // ★ B64-2 · katakka (5 sm) — 3 / m
  /* ★ B64-6 · I834 · podvodka × kontur kesishish / parallel ustma-ust yopishish va tashqi "quloq" (hairpin) nazorati */
  function segOverlapLen(a, b, c, d, distTol) {
    const rx = b[0] - a[0], ry = b[1] - a[1], Lr = Math.hypot(rx, ry);
    const sx = d[0] - c[0], sy = d[1] - c[1], Ls = Math.hypot(sx, sy);
    if (Lr < 0.02 || Ls < 0.02) return 0;
    const ux = rx / Lr, uy = ry / Lr, vx = sx / Ls, vy = sy / Ls;
    if (Math.abs(ux * vy - uy * vx) > 0.05) return 0;
    if (Math.abs((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) > distTol) return 0;
    const p0 = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy;
    const p1 = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy;
    const lo = Math.max(0, Math.min(p0, p1)), hi = Math.min(Lr, Math.max(p0, p1));
    return hi > lo ? hi - lo : 0;
  }
  function loopCrossStats(ptsList, loops, ownLoop, ownTrimPts) {
    let cross = 0, overlap = 0;
    const endEps = 0.022;
    const sameLoop = (a, b) => !!a && !!b && (a === b || (a.id && a.id === b.id));
    const nearOwnEnd = pt => {
      if (ownLoop && (HG.d2(pt, ownLoop.entry) < endEps || HG.d2(pt, ownLoop.exit) < endEps)) return true;
      if (ownTrimPts && ownTrimPts.some(tp => HG.d2(pt, tp) < endEps)) return true;
      return false;
    };
    for (const pts of ptsList) {
      if (!pts || pts.length < 2) continue;
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        const ax0 = Math.min(p0[0], p1[0]) - 0.04, ax1 = Math.max(p0[0], p1[0]) + 0.04;
        const ay0 = Math.min(p0[1], p1[1]) - 0.04, ay1 = Math.max(p0[1], p1[1]) + 0.04;
        for (const lp of loops) {
          const isOwn = sameLoop(lp, ownLoop);
          const path = lp.path || [];
          for (let j = 1; j < path.length; j++) {
            const q0 = path[j - 1], q1 = path[j];
            if ((q0[0] < ax0 && q1[0] < ax0) || (q0[0] > ax1 && q1[0] > ax1) || (q0[1] < ay0 && q1[1] < ay0) || (q0[1] > ay1 && q1[1] > ay1)) continue;
            const x = crossPt(p0, p1, q0, q1);
            if (x && !(isOwn && nearOwnEnd(x))) { cross++; continue; }
            const ov = segOverlapLen(p0, p1, q0, q1, 0.035);
            if (ov > 0.04) {
              const isOwnEndSeg = isOwn && ((j === 1 && nearOwnEnd(q0)) || (j === path.length - 1 && nearOwnEnd(q1)) || nearOwnEnd(p1));
              if (isOwnEndSeg && i === pts.length - 1) {
                const vx = p0[0] - p1[0], vy = p0[1] - p1[1], qx = q1[0] - q0[0], qy = q1[1] - q0[1];
                const endPt = (j === 1) ? q0 : q1, otherPt = (j === 1) ? q1 : q0;
                const dAlong = (p0[0] - endPt[0]) * (otherPt[0] - endPt[0]) + (p0[1] - endPt[1]) * (otherPt[1] - endPt[1]);
                if (dAlong <= 0 || (vx * qx + vy * qy !== 0 && ov < 0.14)) continue;
              }
              overlap++;
            }
          }
        }
      }
    }
    return { cross, overlap, tot: cross + overlap };
  }
  function hasBadHairpin(path, b) {
    if (!path || path.length < 5) return false;
    const n = path.length;
    for (let i = 1; i + 2 < n; i++) {
      if (i > 2 && i < n - 4) continue;
      const a = path[i - 1], p = path[i], c = path[i + 1], d = path[i + 2];
      const L1 = HG.d2(a, p), L2 = HG.d2(p, c), L3 = HG.d2(c, d);
      if (L1 < 1e-4 || L2 < 1e-4 || L3 < 1e-4) continue;
      const dot13 = ((p[0] - a[0]) * (d[0] - c[0]) + (p[1] - a[1]) * (d[1] - c[1])) / (L1 * L3);
      if (dot13 < -0.7 && L2 < 1.15 * b && L1 < 0.75 && L3 < 0.75) return true;
    }
    return false;
  }

  /* egilish radiusi (B56: Ø16 — 80 mm). qiyaH(du) — yon siljish du uchun eng qisqa bo'yi h: qiya kesma ikki burilish tangensiga sig'adi (D·(D+h) ≥ 2R·du) */
  const EGIL_R = 0.08, qiyaH = du => { const u = Math.abs(du); if (u < 1e-6) return 0; let h = u; for (let t = 0; t < 60; t++) { const D2 = Math.hypot(u, h); if (D2 * (D2 + h) >= 2 * EGIL_R * u) break; h += 0.005; } return h; };
  function pipesFromBundles(m, lid, BR) {
    const G = BR.G, d = TOP_D, zX = HM.XPS_Z, out = { pipes: [], fail: [], holes: [], bundles: [], tier2: [] };
    const cline = seq => { const P = [G.center(seq[0].q)]; for (let k = 1; k < seq.length; k++) if (seq[k].d !== seq[k - 1].d) P.push(G.center(seq[k - 1].q)); P.push(G.center(seq[seq.length - 1].q)); return HG.clean(P, 1e-9); };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const WP = m.walls.filter(w => w.level === lid).map(w => HG.wallPoly(w));
    const wallParOk = (p, q) => {
      const L = HG.d2(p, q); if (L < 1e-5) return true;
      const n2 = Math.max(1, Math.ceil(L / 0.04)), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
      for (let t = 0; t <= n2; t++) {
        const x = [p[0] + (q[0] - p[0]) * t / n2, p[1] + (q[1] - p[1]) * t / n2];
        if (WP.some(Wp => HG.pip(x, Wp))) continue;
        let dw = Infinity, par = false;
        for (let wi = 0; wi < WP.length; wi++) { const Wp = WP[wi]; for (let k = 0; k < Wp.length; k++) { const a = Wp[k], b = Wp[(k + 1) % Wp.length], dd = HG.distPtSeg(x, a, b); if (dd < dw) { dw = dd; const el = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; par = Math.abs(ux * (b[1] - a[1]) / el - uy * (b[0] - a[0]) / el) < 0.1; } } }
        if (par && dw < 0.1 + d / 2) return false;
      }
      return true;
    };
    const pairs = [];
    /* ★ B64-4 · qayta chaqiruvlarda kontur uchlari o'z holiga qaytariladi (to'g'ridan-to'g'ri 90° kesish idempotent bo'lsin) */
    m.ufhLoops.filter(l => HM.levelOf(m, l) === lid && l.path && l.path.length >= 2).forEach(l => {
      if (!l._origEnds) l._origEnds = { p0: l.path[0].slice(), pN: l.path[l.path.length - 1].slice(), sLen: l.sLen };
      else { l.path[0] = l._origEnds.p0.slice(); l.entry = l.path[0].slice(); l.path[l.path.length - 1] = l._origEnds.pN.slice(); l.exit = l.path[l.path.length - 1].slice(); l.sLen = l._origEnds.sLen; HM.regenPorts(m, l); }
    });
    /* ★ B64-3 · dumlar to'ri: hamma to'plar tasmasi band (dum to'pni kesmaydi); qurilgan dumlar ham band bo'lib boradi */
    const hasLaneObs = zid => (m.obstacles || []).some(o => o.kind === 'b64yo' && o.level === lid && (!o.keepMan || /_L\d+$/.test(o.id)) && o.zoneId === zid);
    let blkT = new Uint8Array(G.N);
    BR.bundles.forEach(B2 => {
      const man2 = HM.get(m, B2.man), z2 = HM.get(m, B2.zone);
      const trimHome = man2 && z2 && homeZone(m, man2, z2) && hasLaneObs(B2.zone) && BR.bundles.filter(bx => bx.man === B2.man).length === 1;
      const Fm2 = trimHome ? HM.manFrame(man2) : null;
      B2.band.forEach(q => {
        if (trimHome) {
          const c2 = G.center(q);
          if (dot([c2[0] - Fm2.o[0], c2[1] - Fm2.o[1]], Fm2.n) > 0.16) return;
        }
        blkT[q] = 1;
      });
    });
    /* kollektor oldi (yelpig'ich: trubalar chiqishlarga tarqaladi) va orqasi — dum kirmaydi (singleHome xonada 0.25 m dan narisi ochiq; _L yo'lagida 0.14 m dan narisi ochiq) */
    m.manifolds.filter(x => x.level === lid && x.kind === 'ufh').forEach(x => { const F = HM.manFrame(x), hw = ((x.members || []).length + 1) * TOP_D + 0.15;
      const manBs = BR.bundles.filter(b2 => b2.man === x.id);
      const anyHomeLane = manBs.length === 1 && manBs.some(b2 => { const z2 = HM.get(m, b2.zone); return z2 && homeZone(m, x, z2) && hasLaneObs(b2.zone); });
      const maxEndD = manBs.reduce((mx, b2) => { const e2 = G.center(b2.seq[b2.seq.length - 1].q); return Math.max(mx, dot([e2[0] - F.o[0], e2[1] - F.o[1]], F.n)); }, 0);
      const bLim = anyHomeLane ? 0.12 : (maxEndD > 0 && maxEndD < 0.58 ? Math.max(0.22, maxEndD - 0.06) : 0.6);
      for (let a = -hw; a <= hw + 1e-9; a += G.gp / 2) for (let b = -0.2; b <= bLim + 1e-9; b += G.gp / 2) { const c = G.cell([F.o[0] + F.u[0] * a + F.n[0] * b, F.o[1] + F.u[1] * a + F.n[1] * b]); if (c >= 0) blkT[c] = 1; } });
    BR.bundles.forEach(B => {
      const loops = m.ufhLoops.filter(l => l.zone === B.zone); if (!loops.length) { out.fail.push({ zone: B.zone, why: 'kontur yo\'q' }); return; }
      const manObj = HM.get(m, B.man), zObj = HM.get(m, B.zone);
      const manBCount = BR.bundles.filter(bx => bx.man === B.man).length;
      const laneObs = (manBCount === 1 && manObj && zObj && homeZone(m, manObj, zObj)) ? (m.obstacles || []).filter(o => o.kind === 'b64yo' && o.level === lid && (!o.keepMan || /_L\d+$/.test(o.id)) && o.zoneId === B.zone) : [];
      let line = cline(B.seq); if (line.length < 2) { const c = line[0], de0 = B.seq[0].d; line = [[c[0] - DX[de0] * 0.05, c[1] - DY[de0] * 0.05], c]; }
      let homeEq = null, homeDe0 = null;
      if (laneObs.length) {
        const Fm = HM.manFrame(manObj);
        let pGate = null;
        for (const dG of [0.18, 0.22, 0.26, 0.14]) {
          const cand = [Fm.o[0] + Fm.n[0] * dG, Fm.o[1] + Fm.n[1] * dG];
          const cq = G.cell(cand);
          if (cq >= 0 && G.kind[cq] !== 1) { pGate = cand; homeEq = cq; homeDe0 = dirOf(Fm.n); break; }
        }
        if (pGate) line = [[Fm.o[0] + Fm.n[0] * 0.03, Fm.o[1] + Fm.n[1] * 0.03], pGate];
      } else {
        /* to'p kollektor qatoridan boshlanadi: darvozagacha n bo'ylab (darvozada darhol burilsa — ichma-ich burchak, offsetPolyline o'zi) */
        const Fm = HM.manFrame(manObj), g0 = line[0], lnG = dot([g0[0] - Fm.o[0], g0[1] - Fm.o[1]], Fm.n), V = [g0[0] - Fm.n[0] * (lnG - 0.03), g0[1] - Fm.n[1] * (lnG - 0.03)];
        const v1 = [line[1][0] - g0[0], line[1][1] - g0[1]]; if (Math.abs(v1[0] * Fm.n[1] - v1[1] * Fm.n[0]) < 1e-9 && dot(v1, Fm.n) > 0) line[0] = V; else line.unshift(V);
      }
      const E = line[line.length - 1], de = homeDe0 != null ? homeDe0 : B.seq[B.seq.length - 1].d, D = [DX[de], DY[de]], Lf = [-D[1], D[0]];
      /* trubalar tartibi (chapdan o'ngga): har truba manzili (kirish/chiqish) to'p oxiriga nisbatan yon tomonda t; chapdagilar (t > 0) eng uzog'idan,
         o'ngdagilar yaqinidan. Juftlar yonma-yon (kollektorda bitta chiqish): chap konturlar, ikki tomonga ochiladigan bittasi, o'ng konturlar */
      const tOf = p => dot([p[0] - E[0], p[1] - E[1]], Lf);
      /* kirish yondan ochilsa (kontur out to'p yo'nalishiga tik): truba kirish oldidagi nuqtaga (T + out·δ) keladi, keyin out ga teskari T ga.
         Juftda chuqurroq manzil — δ kattaroq (tik qismlari TOP_D oralig'ida, kesishmaydi) */
      /* bir chetga yondan kiradigan bir necha kontur (podvodka yo'lagi): uzoqrog'i tashqi qatorda (δ katta) — yo'lak ichida ustma-ust tushmaydi */
      const yonL = loops.filter(l => l.out && Math.abs(dot(l.out, D)) <= 0.5), rnk = l => yonL.filter(x => dot(x.out, l.out) > 0.9 && dot([(x.entry[0] + x.exit[0]) / 2 - E[0], (x.entry[1] + x.exit[1]) / 2 - E[1]], D) < dot([(l.entry[0] + l.exit[0]) / 2 - E[0], (l.entry[1] + l.exit[1]) / 2 - E[1]], D) - 1e-6).length;
      const via = {}; loops.forEach(l => { const o2 = l.out; if (!o2 || Math.abs(dot(o2, D)) > 0.5) return; const b0 = 0.08 + rnk(l) * 2 * d; const dE = dot([l.entry[0] - E[0], l.entry[1] - E[1]], D), dX = dot([l.exit[0] - E[0], l.exit[1] - E[1]], D);
        /* δ kattasi: odatda chuqurrog'iga; biri to'p chizig'idan orqada bo'lsa — u sayozroq yo'lakda yurishi kerak (out to'pdan uzoqqa qarasa δ katta, yaqinga — kichik) */
        const away = dot(o2, Lf) * tOf(l.entry) > 0, key = v => v < 0 ? (away ? 1e9 : -1e9) : v, dl = key(dE) >= key(dX) ? [b0 + d, b0] : [b0, b0 + d]; /* δ ≥ R: 90° burilishdan keyin konturga to'g'ri kiradi */ via[l.id] = { entry: [l.entry[0] + o2[0] * dl[0], l.entry[1] + o2[1] * dl[0]], exit: [l.exit[0] + o2[0] * dl[1], l.exit[1] + o2[1] * dl[1]] }; });
      const tgt = (l, to) => via[l.id] ? via[l.id][to] : l[to];
      const info = loops.map(l => { const te = tOf(tgt(l, 'entry')), tx = tOf(tgt(l, 'exit')); return { l, te, tx, m: (te + tx) / 2, side: te > 0 && tx > 0 ? 0 : te <= 0 && tx <= 0 ? 2 : 1 }; });
      /* ★ B64-3: konturlar endi devordan 10 sm gacha (yo'lak yo'q) — kirishlar to'p oxiridan sayozroq ham bo'lishi mumkin, eski tartib (chetdagi truba —
         eng uzoq konturga) ba'zan kesishadi. Tartib variantlari (yon tomon, so'ng t yoki chuqurlik bo'yicha, o'sib / kamayib) quriladi va eng kam
         kesishishli (o'z to'pi ichida + shu qavatda oldin qurilgan to'plar bilan; tegib turgandan yaqin — ham) olinadi. Birinchisi — B64 tartibi */
      const sd = (a, b, c, e) => crossPt(a, b, c, e) ? 0 : Math.min(HG.distPtSeg(a, c, e), HG.distPtSeg(b, c, e), HG.distPtSeg(c, a, b), HG.distPtSeg(e, a, b));
      const kes2 = (P2, Q2) => { for (let a2 = 1; a2 < P2.length; a2++) for (let b2 = 1; b2 < Q2.length; b2++) if (sd(P2[a2 - 1], P2[a2], Q2[b2 - 1], Q2[b2]) < d - 1e-4) return true; return false; };   // kesmasin va tegib turgandan yaqin kelmasin
      const kesN = (P2, Q2) => { let n = 0; for (let a2 = 1; a2 < P2.length; a2++) for (let b2 = 1; b2 < Q2.length; b2++) if (crossPt(P2[a2 - 1], P2[a2], Q2[b2 - 1], Q2[b2])) n++; return n; };
      /* ★ B64-5 · agar konturlar pog'onali xona to'qilishi (b64ZoneWeave) bilan tayyorlangan bo'lsa — ularning aniq va kesishmasiz LEAD izlari olinadi */
      if (loops.every(l => l._b64Lead && HG.d2(l._b64Lead.ptsS[l._b64Lead.ptsS.length - 1], l.entry) < 1e-3 && HG.d2(l._b64Lead.ptsR[l._b64Lead.ptsR.length - 1], l.exit) < 1e-3)) {
        const ordW = loops.slice().sort((a, b) => Math.min(a._b64Lead.idxS, a._b64Lead.idxR) - Math.min(b._b64Lead.idxS, b._b64Lead.idxR));
        let clashPrev = false;
        const tailIdx = Math.max(1, line.length - 1);
        for (const l of ordW) for (const pts of [l._b64Lead.ptsS, l._b64Lead.ptsR]) {
          const ptsTail = pts.slice(tailIdx);
          for (const P of pairs) for (const pp of P.pipes) {
            const pp1 = pp.pts.slice(1);
            if (kesN(ptsTail, pp1) || kes2(ptsTail, pp1)) clashPrev = true;
          }
        }
        if (!clashPrev) {
          ordW.forEach(l => {
            const ls = l._b64Lead, pipes = ls.idxS < ls.idxR
              ? [{ role: 's', pts: ls.ptsS.map(q => q.slice()) }, { role: 'r', pts: ls.ptsR.map(q => q.slice()) }]
              : [{ role: 'r', pts: ls.ptsR.map(q => q.slice()) }, { role: 's', pts: ls.ptsS.map(q => q.slice()) }];
            pairs.push({ loop: l, man: B.man, zone: B.zone, pipes });
            if (B.room) {
              pipes.forEach(pp => { for (let k2 = Math.max(1, line.length); k2 < pp.pts.length; k2++) { const a = pp.pts[k2 - 1], b = pp.pts[k2], L = HG.d2(a, b), ns = Math.max(1, Math.ceil(L / 0.02));
                for (let t = 0; t <= ns; t++) { const px = a[0] + (b[0] - a[0]) * t / ns, py = a[1] + (b[1] - a[1]) * t / ns;
                  if (!HG.pip([px, py], B.room.polygon)) continue;
                  for (const [ox, oy] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) { const c = G.cell([px + ox, py + oy]); if (c >= 0) blkT[c] = 1; } } } });
            }
          });
          const n2W = 2 * ordW.length;
          let inWW = false; B.seq.forEach(c => { const w = G.kind[c.q] === 2 && !G.band[c.q]; if (w && !inWW) out.holes.push({ zone: B.zone, at: G.center(c.q), eni: Math.round((n2W * d + TESHIK_ZAXIRA) * 1000) / 1000 }); inWW = w; });
          out.bundles.push({ zone: B.zone, man: B.man, n: ordW.length, eni: n2W * d });
          return;
        }
      }
      const dep0 = x => dot([(tgt(x.l, 'entry')[0] + tgt(x.l, 'exit')[0]) / 2 - E[0], (tgt(x.l, 'entry')[1] + tgt(x.l, 'exit')[1]) / 2 - E[1]], D);
      /* ★ B64-3 (Muzaffar aka 23.10: «подводка ... пенопласт ичида, ўзи ҳам изоляцияда ... контурлар унинг устидан»): to'p xonaga kirgach har juft
         (borish + qaytish, 2 × 25 mm = 1 katak) o'z konturi kirishigacha B64 to'rida alohida tortiladi — konturlar ostidan, devordan ≥ 10 sm
         (devor oldi kataklari faqat tik), boshqa to'p va qurilgan dumlarni kesmay. Kirishga ichkaridan, kirish chetining normali (out) bo'ylab
         keladi va o'sha nuqtada penopleksdan ko'tariladi (rejadagi burchak — tik tirsakda). Oxirida har truba o'z nuqtasiga qiya bilan (R = 80 mm).
         Tortilmagan juft — eski geometriya, natijada «kirish yo'lakdan sayoz» */
      const gpT = G.gp, S0 = order0Len => order0Len % 2 ? 0 : -gpT / 2;
      const roomT = (() => { const R = new Uint8Array(G.N), room = B.room; if (!room) return R; const bb = HG.bbox(room.polygon), i0 = Math.max(0, Math.floor((bb[0] - G.x0) / gpT) - 1), i1 = Math.min(G.nx - 1, Math.floor((bb[2] - G.x0) / gpT) + 1), j0 = Math.max(0, Math.floor((bb[1] - G.y0) / gpT) - 1), j1 = Math.min(G.ny - 1, Math.floor((bb[3] - G.y0) / gpT) + 1);
        for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const q = jj * G.nx + ii; if (G.kind[q] !== 1 && HG.pip(G.center(q), room.polygon)) R[q] = 1; } return R; })();
      /* ★ B64-5 · DUM avval xona konturlarini kesmaydigan yo'l qidiradi (loopMask); oxirgi chora sifatida yuqori jarima bilan o'tadi */
      const roomLoops = B.room ? m.ufhLoops.filter(l => { const zx = HM.get(m, l.zone); return zx && zx.room === B.room.id; }) : loops;
      const loopMask = (() => { const M = new Uint8Array(G.N);
        roomLoops.forEach(l => {
          const P = l.path || [];
          for (let k2 = 1; k2 < P.length; k2++) {
            const a = P[k2 - 1], b = P[k2], L = HG.d2(a, b), ns = Math.max(1, Math.ceil(L / 0.025));
            for (let t = 0; t <= ns; t++) {
              const pt = [a[0] + (b[0] - a[0]) * t / ns, a[1] + (b[1] - a[1]) * t / ns];
              if ((k2 === 1 && HG.d2(pt, l.entry) < 0.13) || (k2 === P.length - 1 && HG.d2(pt, l.exit) < 0.13)) continue;
              const c = G.cell(pt); if (c >= 0) M[c] = 1;
            }
          }
        });
        return M; })();
      const tozaLoop = (p, T, ownL) => loopCrossStats([[p, T]], roomLoops, ownL, [T]).tot === 0;
      const yoMask = laneObs.length ? (() => {
        const M = new Uint8Array(G.N);
        laneObs.forEach(ob => {
          const bb = HG.bbox(ob.polygon), i0 = Math.max(0, Math.floor((bb[0] - G.x0) / gpT)), i1 = Math.min(G.nx - 1, Math.ceil((bb[2] - G.x0) / gpT)), j0 = Math.max(0, Math.floor((bb[1] - G.y0) / gpT)), j1 = Math.min(G.ny - 1, Math.ceil((bb[3] - G.y0) / gpT));
          for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const q = jj * G.nx + ii; if (G.kind[q] !== 1 && HG.pip(G.center(q), ob.polygon)) M[q] = 1; }
        });
        return M;
      })() : null;
      const DUM = (order, lanes, blk) => {
        const res = { ok: new Set(), yiq: 0, fail: [], trims: [], tier2: [] }, n = order.length, s0 = S0(n), Eq = homeEq != null ? homeEq : B.seq[B.seq.length - 1].q, de0 = homeDe0 != null ? homeDe0 : B.seq[B.seq.length - 1].d, nxG = G.nx;
        const cOf = (q, k) => { const i = q % nxG + DX[(de0 + 1) & 3] * k, j = ((q / nxG) | 0) + DY[(de0 + 1) & 3] * k; return i < 0 || j < 0 || i >= nxG || j >= G.ny ? -1 : j * nxG + i; };   // chapga k katak
        /* burilishlar orasi: ikki 90° (R = 80 mm) + ichki/tashqi truba farqi — bitta juftda to'pdagi 0,25 m (RUNMIN) shart emas */
        const RMT = Math.min(7, Math.ceil((2 * EGIL_R + 2 * (Math.abs(s0) + d / 2)) / gpT - 1e-9));
        const jobs = order.map((x, j) => { const l = x.l, u = l.out ? [Math.round(l.out[0]), Math.round(l.out[1])] : null, Tm = [(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2];
          return { j, l, u, Tm, z2: [lanes[2 * j], lanes[2 * j + 1]], kk: Math.round((((n - 1) / 2 - j) * gpT - s0) / gpT), q0: cOf(Eq, Math.round((((n - 1) / 2 - j) * gpT - s0) / gpT)), dist: Math.abs(Tm[0] - G.center(Eq)[0]) + Math.abs(Tm[1] - G.center(Eq)[1]) }; });
        /* bir juft: band (bk) kataklarni chetlab; natija — truba nuqtalari va band qilinadigan kataklar (bk o'zgartirilmaydi) */
        const baseCache = new Map();
        const bir = (J, bk, isBase) => {
          if (J.q0 < 0 || baseCache.get(J.j) === null) return null;
          if (isBase && baseCache.has(J.j)) return baseCache.get(J.j);
          const Te = J.l.entry, Tx = J.l.exit, s0a = Math.abs(s0) + d / 2;
          const P0l = J.l.path, dSv = P0l && P0l.length >= 2 ? [P0l[1][0] - P0l[0][0], P0l[1][1] - P0l[0][1]] : [0, 0], LSv = Math.hypot(dSv[0], dSv[1]);
          const dRv = P0l && P0l.length >= 2 ? [P0l[P0l.length - 2][0] - P0l[P0l.length - 1][0], P0l[P0l.length - 2][1] - P0l[P0l.length - 1][1]] : [0, 0], LRv = Math.hypot(dRv[0], dRv[1]);
          const vS = LSv > 1e-6 ? [dSv[0] / LSv, dSv[1] / LSv] : (J.l.out ? [-J.l.out[0], -J.l.out[1]] : [1, 0]);
          const vR = LRv > 1e-6 ? [dRv[0] / LRv, dRv[1] / LRv] : vS;
          const parSR = !J.l.mid && LSv >= 0.40 && LRv >= 0.40 && dot(vS, vR) > 0.98;
          const sCap = parSR ? Math.min(0.165, 0.95 * (J.l.pitch || 0.15), LSv - 0.20, LRv - 0.20) : -1;
          const pc = (q, dd) => { const c = G.center(q), lv = [-DY[dd], DX[dd]]; return [c[0] + lv[0] * s0, c[1] + lv[1] * s0]; };
          const fit = (p, dd) => { const u2 = [DX[dd], DY[dd]], lv2 = [-u2[1], u2[0]], A2 = [Te, Tx].map(T => { const w = [T[0] - p[0], T[1] - p[1]]; return [w[0] * u2[0] + w[1] * u2[1], w[0] * lv2[0] + w[1] * lv2[1]]; });
            const la = Math.max(Math.abs(A2[0][1]), Math.abs(A2[1][1])) + s0a, need = 0.04 + qiyaH(la) + 0.01, alMin = Math.min(A2[0][0], A2[1][0]); return la <= 0.3 + s0a && alMin >= need - 1e-9 && alMin < need + 2 * gpT; };
          const toza = (p, T) => { const L = HG.d2(p, T), n2 = Math.max(1, Math.ceil(L / 0.02)); for (let t = 1; t <= n2; t++) { const c = G.cell([p[0] + (T[0] - p[0]) * t / n2, p[1] + (T[1] - p[1]) * t / n2]); if (c >= 0 && bk[c]) return false; }
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = G.cell([T[0] + a * gpT / 2, T[1] + b * gpT / 2]); if (c >= 0 && bk[c]) return false; }
            return true; };
          const konJ = (p, dd) => { const u2 = [DX[dd], DY[dd]], lv2 = [-u2[1], u2[0]], pp = [d / 2, -d / 2].map(o2 => [p[0] + lv2[0] * o2, p[1] + lv2[1] * o2]);
            const k1 = (P0, T) => { const w = [T[0] - P0[0], T[1] - P0[1]], al = w[0] * u2[0] + w[1] * u2[1], la = w[0] * lv2[0] + w[1] * lv2[1], h = qiyaH(Math.abs(la)); return [P0, [P0[0] + u2[0] * (al - h), P0[1] + u2[1] * (al - h)], T]; };
            return [[Te, Tx], [Tx, Te]].some(([A2, B2]) => !kesN(k1(pp[0], A2), k1(pp[1], B2))); };
          const goalRaw = (q, dd) => { const p = pc(q, dd); return fit(p, dd) && toza(p, Te) && toza(p, Tx) && konJ(p, dd); };
          const goalRawClean = (q, dd) => { const p = pc(q, dd); return fit(p, dd) && toza(p, Te) && toza(p, Tx) && tozaLoop(p, Te, J.l) && tozaLoop(p, Tx, J.l) && konJ(p, dd); };
          /* ★ B64-4 · Mode A: yon tomondan to'g'ridan-to'g'ri 90° silliq kirish (135°–159° teskari V-bukilishsiz, GalfDesign/Revit uslubi) */
          const evalModeA = (q, dd, checkLoop) => {
            if (sCap <= 0.03) return null;
            const u2 = [DX[dd], DY[dd]]; if (Math.abs(dot(u2, vS)) >= 0.1) return null;
            const lv2 = [-u2[1], u2[0]], p = pc(q, dd), pp = [d / 2, -d / 2].map(o2 => [p[0] + lv2[0] * o2, p[1] + lv2[1] * o2]);
            const alE = dot([Te[0] - p[0], Te[1] - p[1]], u2), alX = dot([Tx[0] - p[0], Tx[1] - p[1]], u2), alMin = Math.min(alE, alX);
            if (alMin < EGIL_R + 0.02 - 1e-9 || alMin >= EGIL_R + 0.02 + 2.5 * gpT) return null;
            const se0 = dot([pp[0][0] - Te[0], pp[0][1] - Te[1]], vS), se1 = dot([pp[1][0] - Te[0], pp[1][1] - Te[1]], vS);
            const sx0 = dot([pp[0][0] - Tx[0], pp[0][1] - Tx[1]], vR), sx1 = dot([pp[1][0] - Tx[0], pp[1][1] - Tx[1]], vR);
            const kIn = se0 >= se1 ? 0 : 1, nearE = alE <= alX;
            const tosA = nearE ? (kIn === 0 ? ['entry', 'exit'] : ['exit', 'entry']) : (kIn === 0 ? ['exit', 'entry'] : ['entry', 'exit']);
            const eIdx = tosA[0] === 'entry' ? 0 : 1, xIdx = 1 - eIdx;
            const seUse = eIdx === 0 ? se0 : se1, sxUse = xIdx === 0 ? sx0 : sx1;
            if (seUse < -1e-9 || seUse > sCap || sxUse < -1e-9 || sxUse > sCap) return null;
            const TeN = [Te[0] + vS[0] * Math.max(0, seUse), Te[1] + vS[1] * Math.max(0, seUse)];
            const TxN = [Tx[0] + vR[0] * Math.max(0, sxUse), Tx[1] + vR[1] * Math.max(0, sxUse)];
            const T2 = tosA[0] === 'entry' ? [TeN, TxN] : [TxN, TeN];
            if (!toza(pp[0], T2[0]) || !toza(pp[1], T2[1]) || !wallParOk(pp[0], T2[0]) || !wallParOk(pp[1], T2[1])) return null;
            if (checkLoop && (!tozaLoop(pp[0], T2[0], J.l) || !tozaLoop(pp[1], T2[1], J.l))) return null;
            return { tos: tosA, T2, trim: { entry: [r4(TeN[0]), r4(TeN[1])], exit: [r4(TxN[0]), r4(TxN[1])], se: Math.max(0, seUse) } };
          };
          /* 1-bosqich: faqat oldinga kirish (Mode A: 90° yon + Mode B: 0° to'g'ri). Yo'l umuman bo'lmasagina 2-bosqich zaxira, va oxirgi zaxira 3-bosqich (penopleks ostidan xona ichida) */
          const solveTier = (tier, cellPen, avoidMask) => {
            const isT3 = tier === 3;
            const goalSet = new Set(), modeAMap = new Map();
            const roomBandT = isT3 ? (() => { const R3 = new Uint8Array(roomT); B.band.forEach(q => { if (G.kind[q] !== 1) R3[q] = 1; }); if (B.sband) B.sband.forEach(q => { if (G.kind[q] !== 1) R3[q] = 1; }); return R3; })() : roomT;
            const fit3 = (p, dd) => { const u2 = [DX[dd], DY[dd]], lv2 = [-u2[1], u2[0]], A2 = [Te, Tx].map(T => { const w = [T[0] - p[0], T[1] - p[1]]; return [w[0] * u2[0] + w[1] * u2[1], w[0] * lv2[0] + w[1] * lv2[1]]; });
              const la = Math.max(Math.abs(A2[0][1]), Math.abs(A2[1][1])) + s0a, alMin = Math.min(A2[0][0], A2[1][0]); return la <= 0.65 + s0a && alMin >= 0.04 && alMin < 0.70; };
            const toza3 = (p, T) => { const L = HG.d2(p, T), n2 = Math.max(1, Math.ceil(L / 0.02)); for (let t = 1; t < n2; t++) { const pt = [p[0] + (T[0] - p[0]) * t / n2, p[1] + (T[1] - p[1]) * t / n2], c = G.cell(pt); if (c >= 0 && G.kind[c] === 1) return false; if (c >= 0 && bk[c] && HG.d2(pt, T) > 0.14) return false; } return true; };
            let startQ = J.q0;
            if (isT3 && (startQ < 0 || bk[startQ] || G.kind[startQ] === 1 || !roomBandT[startQ])) {
              let bestSq = -1, bestSd = 1e9;
              const ec = G.center(Eq);
              for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
                const ii = (Eq % nxG) + di, jj = ((Eq / nxG) | 0) + dj;
                if (ii < 0 || jj < 0 || ii >= nxG || jj >= G.ny) continue;
                const cq = jj * nxG + ii;
                if (!bk[cq] && G.kind[cq] !== 1 && roomBandT[cq]) {
                  const cp = G.center(cq), sd2 = Math.hypot(cp[0] - ec[0], cp[1] - ec[1]);
                  if (sd2 < bestSd) { bestSd = sd2; bestSq = cq; }
                }
              }
              if (bestSq >= 0) startQ = bestSq;
            }
            if (startQ < 0) return null;
            const pad = isT3 ? 1.25 : 0.75, gi0 = Math.max(0, Math.floor((Math.min(Te[0], Tx[0]) - pad - G.x0) / gpT)), gi1 = Math.min(nxG - 1, Math.ceil((Math.max(Te[0], Tx[0]) + pad - G.x0) / gpT));
            const gj0 = Math.max(0, Math.floor((Math.min(Te[1], Tx[1]) - pad - G.y0) / gpT)), gj1 = Math.min(G.ny - 1, Math.ceil((Math.max(Te[1], Tx[1]) + pad - G.y0) / gpT));
            const okShort = (q, dd) => {
              const p = pc(q, dd), u2 = [DX[dd], DY[dd]], lv2 = [-u2[1], u2[0]];
              return [d / 2, -d / 2].every(o2 => {
                const P0 = [p[0] + lv2[0] * o2, p[1] + lv2[1] * o2];
                return [Te, Tx].every(T => {
                  const la = Math.abs((T[0] - P0[0]) * lv2[0] + (T[1] - P0[1]) * lv2[1]);
                  return la <= 0.03 || Math.hypot(qiyaH(la), la) < 0.355;
                });
              });
            };
            for (let gj = gj0; gj <= gj1; gj++) for (let gi = gi0; gi <= gi1; gi++) {
              const gq = gj * nxG + ii_fix(gi); if (!roomBandT[gq] && gq !== startQ) continue;
              const checkLp = !!(avoidMask || !cellPen);
              for (let dd = 0; dd < 4; dd++) {
                const key = (gq << 2) | dd, u2 = [DX[dd], DY[dd]];
                if (tier === 1) {
                  const mA = evalModeA(gq, dd, checkLp);
                  if (mA) { goalSet.add(key); modeAMap.set(key, mA); continue; }
                  if (dot(u2, vS) > 0.5 && dot(u2, vR) > 0.5 && okShort(gq, dd) && (checkLp ? goalRawClean(gq, dd) : goalRaw(gq, dd))) goalSet.add(key);
                } else if (tier === 2) {
                  if (okShort(gq, dd) && (goalRawClean(gq, dd) || (!checkLp && goalRaw(gq, dd)))) goalSet.add(key);
                } else {
                  const p = pc(gq, dd);
                  if (fit3(p, dd) && toza3(p, Te) && toza3(p, Tx) && konJ(p, dd)) goalSet.add(key);
                }
              }
            }
            if (!goalSet.size) return null;
            const ok0 = (q, dd) => { if (!roomBandT[q] || bk[q] || G.kind[q] === 1) return false; if (avoidMask && avoidMask[q] && q !== startQ && !goalSet.has((q << 2) | dd)) return false; if (G.kind[q] === 2 && (dd & 1) !== G.wdir[q]) return false;
              if (!isT3 && !goalSet.has((q << 2) | dd) && HG.distPtSeg(G.center(q), Te, Tx) < 0.12) return false;
              if (!isT3 && s0) { const sd = s0 > 0 ? (dd + 1) & 3 : (dd + 3) & 3, i = q % nxG + DX[sd], j = ((q / nxG) | 0) + DY[sd], nb = i < 0 || j < 0 || i >= nxG || j >= G.ny ? -1 : j * nxG + i;
                if (nb < 0 || G.kind[nb] === 1 || (G.kind[nb] === 2 && G.wdir[nb] !== (dd & 1))) return false; } return true; };
            for (const gd of Array.from(goalSet)) { const gq = gd >> 2, dd = gd & 3; if (gq !== startQ && !ok0(gq, dd)) { goalSet.delete(gd); modeAMap.delete(gd); } }
            if (!goalSet.size) return null;
            const distQ = new Int32Array(G.N).fill(-1), quR = [];
            goalSet.forEach(gd => { const gq = gd >> 2; if (distQ[gq] < 0) { distQ[gq] = 0; quR.push(gq); } });
            for (let hR = 0; hR < quR.length; hR++) { const cq = quR[hR], cd = distQ[cq] + 1, ci = cq % nxG, cj = (cq / nxG) | 0;
              for (let dd = 0; dd < 4; dd++) { if (!ok0(cq, dd) && !goalSet.has((cq << 2) | dd)) continue;
                const pi = ci - DX[dd], pj = cj - DY[dd]; if (pi < 0 || pj < 0 || pi >= nxG || pj >= G.ny) continue;
                const pq = pj * nxG + pi; if (distQ[pq] < 0 && (pq === startQ || (roomBandT[pq] && !bk[pq] && G.kind[pq] !== 1 && !(avoidMask && avoidMask[pq])))) { distQ[pq] = cd; quR.push(pq); } } }
            if (distQ[startQ] < 0) return null;
            const goal = (q, dd) => goalSet.has((q << 2) | dd);
            const ok = (q, dd) => distQ[q] >= 0 && ok0(q, dd);
            const hf = q => distQ[q] * gpT * 0.95;
            const extraCell = cellPen || (() => 0);
            let r = null, tan = null;
            const rmCands = isT3 ? [RMT, 1] : [RMT];
            for (const rmTry of rmCands) {
              for (const r0 of [0, 1, 2, 3, 4, rmTry]) {
                const r1 = fatAstar(G, { q: startQ, d: de0 }, ok, extraCell, goal, { turn: q => isT3 ? G.kind[q] !== 1 : G.kind[q] === 0, r0, runMin: rmTry, h: hf });
                if (!r1 || new Set(r1.seq.map(x => x.q)).size < r1.seq.length) continue;
                const cl = [G.center(r1.seq[0].q)]; for (let k = 1; k < r1.seq.length; k++) if (r1.seq[k].d !== r1.seq[k - 1].d) cl.push(G.center(r1.seq[k - 1].q)); cl.push(G.center(r1.seq[r1.seq.length - 1].q));
                const baseOff = HG.offsetPolyline(line, J.kk * gpT);
                const C1 = HG.clean(startQ === J.q0 ? baseOff.concat(cl.slice(1)) : baseOff.concat(cl), 1e-9), dl1 = r1.seq[r1.seq.length - 1].d, u = [DX[dl1], DY[dl1]], lv = [-u[1], u[0]];
                const Qs = [s0 + d / 2, s0 - d / 2].map(off => HG.offsetPolyline(C1, off));
                const gKey = (r1.seq[r1.seq.length - 1].q << 2) | dl1, mA = modeAMap.get(gKey);
                const selfX2 = pts => { for (let i = 1; i < pts.length; i++) for (let j = i + 2; j < pts.length; j++) if (HG.segInt(pts[i - 1], pts[i], pts[j - 1], pts[j], -1e-6)) return true; return false; };
                const revB2 = pts => { let c = 0; for (let i = 1; i + 1 < pts.length; i++) { const dx1 = pts[i][0] - pts[i - 1][0], dy1 = pts[i][1] - pts[i - 1][1], L1 = Math.hypot(dx1, dy1), dx2 = pts[i + 1][0] - pts[i][0], dy2 = pts[i + 1][1] - pts[i][1], L2 = Math.hypot(dx2, dy2); if (L1 > 1e-4 && L2 > 1e-4 && (dx1 * dx2 + dy1 * dy2) / (L1 * L2) < -0.55) c++; } return c; };
                const lastDiag2 = pts => { if (pts.length < 2) return 0; const a = pts[pts.length - 2], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return (L >= 0.35 && Math.abs(dx) > 0.03 && Math.abs(dy) > 0.03) ? 1 : 0; };
                const baseScOf = P2 => (kesN(P2[0], P2[1]) * 10 + (kes2(P2[0], P2[1]) ? 1 : 0)) + ((selfX2(P2[0]) || selfX2(P2[1])) ? 50 : 0) + (revB2(P2[0]) + revB2(P2[1])) * 60;
                const scOf = P2 => baseScOf(P2) + loopCrossStats(P2, roomLoops, J.l, [Te, Tx, P2[0][P2[0].length - 1], P2[1][P2[1].length - 1]]).tot * 120 + (lastDiag2(P2[0]) + lastDiag2(P2[1])) * 300;
                let t1 = null;
                if (mA) {
                  const P2 = [Qs[0].concat([[mA.T2[0][0], mA.T2[0][1]]]), Qs[1].concat([[mA.T2[1][0], mA.T2[1][1]]])];
                  const x = scOf(P2), bx = baseScOf(P2);
                  t1 = { tos: mA.tos, P2, x, bx, trim: mA.trim };
                } else {
                  const kon = (Pp, T) => { const w = [T[0] - Pp[0], T[1] - Pp[1]], al = w[0] * u[0] + w[1] * u[1], la = w[0] * lv[0] + w[1] * lv[1], h = qiyaH(Math.abs(la)); return Math.abs(la) < 1e-4 ? [[T[0], T[1]]] : [[Pp[0] + u[0] * (al - h), Pp[1] + u[1] * (al - h)], [T[0], T[1]]]; };
                  for (const QsTry of [Qs, Qs[0].length >= 3 && Qs[1].length >= 3 ? Qs.map(Q => Q.slice(0, -1)) : null].filter(Boolean)) {
                    for (const tos of [['entry', 'exit'], ['exit', 'entry']]) { const P2 = QsTry.map((Q, k) => Q.concat(kon(Q[Q.length - 1], J.l[tos[k]]))), x = scOf(P2), bx = baseScOf(P2); if (!t1 || x < t1.x) t1 = { tos, P2, x, bx, trim: null }; }
                  }
                }
                if (t1 && t1.bx < (isT3 ? 45 : 10)) {
                  if (tier === 1 && (lastDiag2(t1.P2[0]) || lastDiag2(t1.P2[1]))) continue;
                  const wOk = isT3 || t1.P2.every(P2k => { for (let k = Math.max(1, P2k.length - 3); k < P2k.length; k++) if (!wallParOk(P2k[k - 1], P2k[k])) return false; return true; });
                  if (!wOk) continue;
                  r = r1; tan = t1; break;
                }
              }
              if (r) break;
            }
            return r ? { r, tan, tier } : null;
          };
          const ii_fix = v => v;
          const yoCost = yoMask ? (q => yoMask[q] ? 0 : 10) : null;
          let solved = solveTier(1, yoCost, loopMask) || solveTier(2, yoCost, loopMask);
          if (!solved) {
            const loopPen = q => (loopMask[q] ? 250 : 0) + (yoMask && !yoMask[q] ? 6 : 0);
            solved = solveTier(1, loopPen) || solveTier(2, loopPen) || solveTier(3, loopPen);
          }
          if (!solved) { if (isBase) baseCache.set(J.j, null); return null; }
          const { r, tan, tier } = solved; if (tier > 1) tan.tier2 = true;
          const cells = r.seq.map(x => x.q); tan.P2.forEach(P2 => { for (let k = Math.max(1, P2.length - 2); k < P2.length; k++) { const a = P2[k - 1], b = P2[k], L = HG.d2(a, b), n2 = Math.max(1, Math.ceil(L / 0.02)); for (let t = 0; t <= n2; t++) { const px = a[0] + (b[0] - a[0]) * t / n2, py = a[1] + (b[1] - a[1]) * t / n2; for (const [ox, oy] of [[0,0],[d,0],[-d,0],[0,d],[0,-d]]) { const c = G.cell([px + ox, py + oy]); if (c >= 0) cells.push(c); } } } });
          const outR = { J, tan, cells }; if (isBase) baseCache.set(J.j, outR); return outR; };
        const yaqin = (R, got) => got.some(G2 => G2.tan.P2.some(P => R.tan.P2.some(Q => kes2(P, Q))));
        const sinash = seq => { const bk = blk.slice(), got = [], yiq = []; seq.forEach(J => { const bkJ = bk.slice(); jobs.forEach(J2 => { if (J2 !== J && J2.q0 >= 0) bkJ[J2.q0] = 1; }); const R = bir(J, bkJ, false); if (!R || yaqin(R, got)) { yiq.push(J); return; } R.cells.forEach(c => { bk[c] = 1; }); got.push(R); }); return { bk, got, yiq }; };
        const s1 = jobs.slice().sort((a, b) => a.dist - b.dist); let best = sinash(s1);
        if (best.yiq.length && jobs.length > 1) for (const seq of [best.yiq.concat(s1.filter(J => !best.yiq.includes(J))), s1.slice().reverse()]) { const R = sinash(seq); if (R.yiq.length < best.yiq.length) best = R; if (!best.yiq.length) break; }
        best.got.forEach(({ J, tan }) => { J.z2.forEach((z, k) => { const to = tan.tos[k];
          z.to = to; z.pp.role = to === 'entry' ? 's' : 'r'; z.pp.pts = HG.clean(tan.P2[k].map(p => [r4(p[0]), r4(p[1])]), 1e-7); }); if (tan.trim) res.trims.push({ l: J.l, trim: tan.trim }); if (tan.tier2) res.tier2.push(J.l.id); res.ok.add(J.l.id); });
        best.yiq.forEach(J => { res.yiq++; res.fail.push({ zone: B.zone, loop: J.l.id, why: 'dum tortilmadi' }); }); blk.set(best.bk);
        return res; };
      const kur = order => {
        const lanes = [], fails = [], Ps = []; order.forEach(x => { const P = { loop: x.l, man: B.man, zone: B.zone, pipes: [] }; Ps.push(P);
          (x.te >= x.tx ? [['entry', x.te], ['exit', x.tx]] : [['exit', x.tx], ['entry', x.te]]).forEach(([to, t]) => lanes.push({ P, to, t })); });
        const n2 = lanes.length, Lp = lanes.filter(z => z.t > 0).length, Rp = n2 - Lp;
        lanes.forEach((z, idx) => {
          const a = z.t > 0 ? Lf : [-Lf[0], -Lf[1]], o = ((n2 - 1) / 2 - idx) * d, dep = idx < Lp ? (idx - (Lp - 1) / 2) * d : ((n2 - 1 - idx) - (Rp - 1) / 2) * d;
          z.o = o;
          const L = HG.offsetPolyline(line, o); const last = L[L.length - 1]; L[L.length - 1] = [last[0] + D[0] * dep, last[1] + D[1] * dep];
          const P1 = L[L.length - 1], T0 = z.P.loop[z.to], T = tgt(z.P.loop, z.to), P2 = [P1[0] + a[0] * dot([T[0] - P1[0], T[1] - P1[1]], a), P1[1] + a[1] * dot([T[0] - P1[0], T[1] - P1[1]], a)];
          const deep = dot([T[0] - P2[0], T[1] - P2[1]], D); if (deep < -1e-6) fails.push({ zone: B.zone, loop: z.P.loop.id, why: 'kirish yo\'lakdan sayoz' });
          /* yon yurish 16 sm dan qisqa — ikki 90° burilish R = 80 mm ga sig'maydi: bitta qiya (burchagi R ga mos, B56) */
          let tail = [P2, [T[0], T[1]], [T0[0], T0[1]]]; const dl2 = Math.abs(dot([P2[0] - P1[0], P2[1] - P1[1]], a));
          /* variantlar: burilish nuqtasi atrofida teng, keyin — burilish nuqtasidan oldinga (qo'shni trubalar burilib bo'lgan joyda) */
          if (dl2 > 1e-6 && dl2 < 2 * EGIL_R - 1e-6) { const h = qiyaH(dl2); z.alts = [];
            for (const [b1, b2] of [[h / 2, h / 2], [0, h], [0, h * 1.5]]) { const A2 = [P1[0] - D[0] * b1, P1[1] - D[1] * b1], B2 = [P2[0] + D[0] * b2, P2[1] + D[1] * b2];
              if (dot([T[0] - B2[0], T[1] - B2[1]], D) > EGIL_R * 0.5) z.alts.push(HG.clean(L.slice(0, -1).concat([A2, B2, [T[0], T[1]], [T0[0], T0[1]]]).map(p => [r4(p[0]), r4(p[1])]), 1e-7)); } }
          z.pp = { role: z.to === 'entry' ? 's' : 'r', pts: HG.clean(L.concat(tail).map(p => [r4(p[0]), r4(p[1])]), 1e-7) }; z.P.pipes.push(z.pp);
        });
        // qiya varianti: shu to'pning boshqa trubalarini kesmasa (aks holda ikki 90° qoladi — egilish tekshiruvi ko'rsatadi)
        const sd = (a, b, c, e) => crossPt(a, b, c, e) ? 0 : Math.min(HG.distPtSeg(a, c, e), HG.distPtSeg(b, c, e), HG.distPtSeg(c, a, b), HG.distPtSeg(e, a, b));
        const kes2 = (P2, Q2) => { for (let a2 = 1; a2 < P2.length; a2++) for (let b2 = 1; b2 < Q2.length; b2++) if (sd(P2[a2 - 1], P2[a2], Q2[b2 - 1], Q2[b2]) < d - 1e-4) return true; return false; };   // kesmasin va tegib turgandan yaqin kelmasin
        lanes.forEach(z => { const ok = (z.alts || []).find(al => !lanes.some(w => w !== z && kes2(al, w.pp.pts))); if (ok) z.pp.pts = ok; });
        const blk = blkT.slice(), yol = DUM(order, lanes, blk);
        let kes = 0, ownLP = 0, yolLoopX = 0;
        for (let a2 = 0; a2 < lanes.length; a2++) {
          for (let b2 = a2 + 1; b2 < lanes.length; b2++) kes += kesN(lanes[a2].pp.pts, lanes[b2].pp.pts) * 2 + (kes2(lanes[a2].pp.pts, lanes[b2].pp.pts) ? 1 : 0);
          for (const P of pairs) for (const pp of P.pipes) kes += kesN(lanes[a2].pp.pts, pp.pts) * 2;
          const ptsA = lanes[a2].pp.pts;
          ownLP += loopCrossStats([ptsA], roomLoops, lanes[a2].P.loop).tot;
        }
        Ps.forEach(P => {
          if (!yol.ok.has(P.loop.id)) return;
          yolLoopX += loopCrossStats(P.pipes.map(pp => pp.pts), roomLoops, P.loop).tot;
        });
        kes = (yol.yiq * 1000 + kes) * 100 + yolLoopX * 50 + yol.tier2.length * 0.5 + ownLP * 2;   // truba×truba va podvodka×kontur 0-kesishish ustuvor
        return { order, lanes, fails: fails.filter(x => !yol.ok.has(x.loop)).concat(yol.fail), ok: yol.ok, Ps, n2: lanes.length, kes, blk, trims: yol.trims, tier2: yol.tier2 }; };
      const VAR = [(a, b) => b.m - a.m, (a, b) => a.m - b.m, (a, b) => dep0(a) - dep0(b), (a, b) => dep0(b) - dep0(a), (a, b) => b.m - a.m || dep0(a) - dep0(b), (a, b) => a.m - b.m || dep0(b) - dep0(a)];
      let best = null; const seenOrd = new Set();
      for (const cmp of VAR) { const ord = info.slice().sort((a, b) => a.side - b.side || cmp(a, b)), kOrd = ord.map(x => x.l.id).join(','); if (seenOrd.has(kOrd)) continue; seenOrd.add(kOrd); const R = kur(ord); if (!best || R.kes < best.kes) best = R; if (!best.kes) break; }
      const { order, lanes, n2 } = best;
      /* ★ B64-6 · agar biron juftda DUM A* 1/2/3-bosqichlarda ham tortilmagan bo'lsa — xom kur L-chizig'i qoldirmasdan devor/eshik ichidan
         (band kataklarni chetlab, bo'lmasa xona ichidan) entry/exit ga aniq ulanadigan yo'l quriladi */
      const fbBlk = (best.blk ? best.blk.slice() : new Uint8Array(G.N));
      best.Ps.forEach(P => {
        if (best.ok && best.ok.has(P.loop.id)) return;
        const l = P.loop, Te = l.entry, Tx = l.exit, Tm = [(Te[0] + Tx[0]) / 2, (Te[1] + Tx[1]) / 2];
        const nxG = G.nx, Eq = B.seq[B.seq.length - 1].q;
        const inScope = q => q >= 0 && G.kind[q] !== 1 && (B.band.has(q) || (B.sband && B.sband.has(q)) || (B.room && HG.pip(G.center(q), B.room.polygon)) || (G.kind[q] === 2));
        let qStart = Eq;
        if (!inScope(qStart)) {
          for (let k = B.seq.length - 1; k >= 0; k--) if (inScope(B.seq[k].q)) { qStart = B.seq[k].q; break; }
        }
        const runBfs = (avoidBlk, avoidLoop) => {
          const tgtC0 = G.cell(Tm), prev = new Int32Array(G.N).fill(-1), vis = new Uint8Array(G.N);
          const qu = [qStart]; vis[qStart] = 1; let qEnd = qStart, bestD = 1e9;
          for (let h = 0; h < qu.length; h++) {
            const cq = qu[h], cp = G.center(cq), dc = Math.hypot(cp[0] - Tm[0], cp[1] - Tm[1]);
            if (dc < bestD) { bestD = dc; qEnd = cq; }
            if (cq === tgtC0 || dc < gpT * 1.1) { qEnd = cq; bestD = dc; break; }
            const ci = cq % nxG, cj = (cq / nxG) | 0;
            for (let dd = 0; dd < 4; dd++) {
              const ni = ci + DX[dd], nj = cj + DY[dd];
              if (ni < 0 || nj < 0 || ni >= nxG || nj >= G.ny) continue;
              const nq = nj * nxG + ni;
              if (vis[nq] || !inScope(nq)) continue;
              if (avoidBlk && fbBlk[nq] && nq !== qStart) continue;
              if (avoidLoop && loopMask[nq] && nq !== qStart) continue;
              if (G.kind[nq] === 2 && (dd & 1) !== G.wdir[nq]) continue;
              vis[nq] = 1; prev[nq] = cq; qu.push(nq);
            }
          }
          const cells = [];
          for (let x = qEnd; x >= 0; x = prev[x]) cells.push(x);
          cells.reverse();
          return { cells, bestD };
        };
        let bfsRes = runBfs(true, true);
        if (bfsRes.bestD > 0.35) {
          const fb2 = runBfs(true, false);
          if (fb2.bestD + 0.05 < bfsRes.bestD) bfsRes = fb2;
        }
        if (bfsRes.bestD > 0.35) {
          const fb3 = runBfs(false, false);
          if (fb3.bestD + 0.05 < bfsRes.bestD) bfsRes = fb3;
        }
        const cells = bfsRes.cells;
        cells.forEach(cq => { if (cq >= 0 && cq < fbBlk.length) fbBlk[cq] = 1; });
        const cl = [];
        if (cells.length) {
          cl.push(G.center(cells[0]));
          for (let k = 1; k < cells.length - 1; k++) {
            const p0 = G.center(cells[k - 1]), p1 = G.center(cells[k]), p2 = G.center(cells[k + 1]);
            if (Math.abs((p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0])) > 1e-6) cl.push(p1);
          }
          if (cells.length > 1) cl.push(G.center(cells[cells.length - 1]));
        }
        const pLanes = (best.lanes || []).filter(w => w.P === P);
        const o0 = pLanes[0] && pLanes[0].o != null ? pLanes[0].o : d / 2;
        const o1 = pLanes[1] && pLanes[1].o != null ? pLanes[1].o : -d / 2;
        const joinOff = (pOff, cOff) => {
          if (pOff.length >= 2 && cOff.length >= 2) {
            const a0 = pOff[pOff.length - 2], a1 = pOff[pOff.length - 1], b0 = cOff[0], b1 = cOff[1];
            const aH = Math.abs(a1[1] - a0[1]) < 1e-4 && Math.abs(a1[0] - a0[0]) > 1e-4;
            const aV = Math.abs(a1[0] - a0[0]) < 1e-4 && Math.abs(a1[1] - a0[1]) > 1e-4;
            const bH = Math.abs(b1[1] - b0[1]) < 1e-4 && Math.abs(b1[0] - b0[0]) > 1e-4;
            const bV = Math.abs(b1[0] - b0[0]) < 1e-4 && Math.abs(b1[1] - b0[1]) > 1e-4;
            if (aH && bV) return pOff.slice(0, -1).concat([[b0[0], a0[1]]]).concat(cOff.slice(1));
            if (aV && bH) return pOff.slice(0, -1).concat([[a0[0], b0[1]]]).concat(cOff.slice(1));
          }
          return pOff.concat(cOff.slice(1));
        };
        const base0 = HG.clean(joinOff(HG.offsetPolyline(line, o0), HG.offsetPolyline(cl, d / 2)), 1e-7);
        const base1 = HG.clean(joinOff(HG.offsetPolyline(line, o1), HG.offsetPolyline(cl, -d / 2)), 1e-7);
        const orthoCands = (bPts, tgt) => {
          const outC = [], srcs = [bPts, bPts.length >= 3 ? bPts.slice(0, -1) : null, bPts.length >= 4 ? bPts.slice(0, -2) : null, bPts.length >= 5 ? bPts.slice(0, -3) : null];
          for (let i = Math.max(2, bPts.length - 5); i + 1 < bPts.length; i++) {
            const dx1 = bPts[i][0] - bPts[i - 1][0], dy1 = bPts[i][1] - bPts[i - 1][1], L1 = Math.hypot(dx1, dy1);
            const dx2 = bPts[i + 1][0] - bPts[i][0], dy2 = bPts[i + 1][1] - bPts[i][1], L2 = Math.hypot(dx2, dy2);
            if (L1 > 1e-6 && L2 > 1e-6 && (dx1 * dx2 + dy1 * dy2) / (L1 * L2) < -0.05) srcs.push(bPts.slice(0, i));
          }
          srcs.forEach(bp => {
            if (!bp || !bp.length) return;
            const e = bp[bp.length - 1];
            if (Math.abs(e[0] - tgt[0]) < 1e-4 || Math.abs(e[1] - tgt[1]) < 1e-4) {
              outC.push(HG.clean(bp.concat([[tgt[0], tgt[1]]]), 1e-7));
            } else {
              outC.push(HG.clean(bp.concat([[tgt[0], e[1]], [tgt[0], tgt[1]]]), 1e-7));
              outC.push(HG.clean(bp.concat([[e[0], tgt[1]], [tgt[0], tgt[1]]]), 1e-7));
            }
            if (bp.length >= 2) {
              const pr = bp[bp.length - 2];
              if (Math.abs(e[0] - pr[0]) < 1e-4 && Math.abs(e[1] - pr[1]) > 0.16) {
                for (const dy of [-0.115, 0.115, -0.14, 0.14]) {
                  const yM = r4(tgt[1] + dy);
                  if ((yM - pr[1]) * (e[1] - yM) > 1e-4 || Math.abs(yM - e[1]) < 0.14) {
                    outC.push(HG.clean(bp.slice(0, -1).concat([[e[0], yM], [tgt[0], yM], [tgt[0], tgt[1]]]), 1e-7));
                  }
                }
              } else if (Math.abs(e[1] - pr[1]) < 1e-4 && Math.abs(e[0] - pr[0]) > 0.16) {
                for (const dx of [-0.115, 0.115, -0.14, 0.14]) {
                  const xM = r4(tgt[0] + dx);
                  if ((xM - pr[0]) * (e[0] - xM) > 1e-4 || Math.abs(xM - e[0]) < 0.14) {
                    outC.push(HG.clean(bp.slice(0, -1).concat([[xM, e[1]], [xM, tgt[1]], [tgt[0], tgt[1]]]), 1e-7));
                  }
                }
              }
            }
          });
          return outC;
        };
        const wallPenPair = pts => {
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i], ns = Math.max(1, Math.ceil(HG.d2(a, b) / 0.04));
            for (let t = 0; t <= ns; t++) {
              const c = G.cell([a[0] + (b[0] - a[0]) * t / ns, a[1] + (b[1] - a[1]) * t / ns]);
              if (c < 0 || G.kind[c] === 1) return 1;
            }
          }
          return 0;
        };
        const badBendsSelf = pts => {
          let rev = 0, sx = 0;
          for (let i = 1; i + 1 < pts.length; i++) {
            const dx1 = pts[i][0] - pts[i - 1][0], dy1 = pts[i][1] - pts[i - 1][1], L1 = Math.hypot(dx1, dy1);
            const dx2 = pts[i + 1][0] - pts[i][0], dy2 = pts[i + 1][1] - pts[i][1], L2 = Math.hypot(dx2, dy2);
            if (L1 > 1e-6 && L2 > 1e-6 && (dx1 * dx2 + dy1 * dy2) / (L1 * L2) < -0.05) rev++;
          }
          for (let i = 1; i < pts.length; i++) for (let j = i + 2; j < pts.length; j++) {
            if (HG.segInt(pts[i - 1], pts[i], pts[j - 1], pts[j], -1e-6)) sx++;
          }
          return sx * 1000 + rev * 500;
        };
        const ownLoopCross = pts => loopCrossStats([pts], roomLoops, l).tot;
        const egilPen = pts => {
          let c = 0;
          const tg = k => { if (k <= 0 || k >= pts.length - 1) return 0; const a = [pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]], b = [pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]], cv = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1); return EGIL_R * Math.tan(Math.acos(Math.max(-1, Math.min(1, cv))) / 2); };
          for (let k = 0; k + 1 < pts.length; k++) { const L = HG.d2(pts[k], pts[k + 1]); if (L > 1e-4 && L + 1e-3 < tg(k) + tg(k + 1)) c++; }
          return c;
        };
        const devorPen = pts => {
          const wallF = m.walls.filter(w => w.level === lid), WP = wallF.map(w => HG.wallPoly(w));
          let acc = 0;
          for (let k = 1; k < pts.length; k++) {
            const p = pts[k - 1], q = pts[k], L = HG.d2(p, q); if (L < 1e-5) continue;
            const ns = Math.max(1, Math.ceil(L / 0.05)), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
            for (let t = 0; t <= ns; t++) {
              const x = [p[0] + (q[0] - p[0]) * t / ns, p[1] + (q[1] - p[1]) * t / ns];
              if (acc + L * t / ns < 0.3 || WP.some(Wp => HG.pip(x, Wp))) continue;
              let dw = Infinity, par = false;
              WP.forEach(Wp => { for (let j = 0; j < Wp.length; j++) { const a = Wp[j], b = Wp[(j + 1) % Wp.length], dd = HG.distPtSeg(x, a, b); if (dd < dw) { dw = dd; const el = HG.d2(a, b) || 1; par = Math.abs(ux * (b[1] - a[1]) / el - uy * (b[0] - a[0]) / el) < 0.1; } } });
              if (par && dw < 0.1 + d / 2 - 0.002) return 1;
            }
            acc += L;
          }
          return 0;
        };
        const prevPipes = pairs.flatMap(Px => Px.pipes.map(pp => pp.pts.slice(1)));
        const otherLoopCross = pts => {
          const pTail = pts.slice(Math.max(1, line.length - 1));
          let c = 0;
          for (const pp of prevPipes) if (kesN(pTail, pp)) c++;
          return c;
        };
        const pickPair = (bA, tA, bB, tB) => {
          let bestP = null, bestSc = Infinity;
          for (const cA of orthoCands(bA, tA)) for (const cB of orthoCands(bB, tB)) {
            const sc = (wallPenPair(cA) + wallPenPair(cB)) * 10000 + (otherLoopCross(cA) + otherLoopCross(cB)) * 5000 + (ownLoopCross(cA) + ownLoopCross(cB)) * 3000 + kesN(cA, cB) * 1000 + (devorPen(cA) + devorPen(cB)) * 500 + (egilPen(cA) + egilPen(cB)) * 200 + (kes2(cA, cB) ? 200 : 0) + badBendsSelf(cA) + badBendsSelf(cB) + (HG.plen2(cA) + HG.plen2(cB)) * 0.01;
            if (sc < bestSc) { bestSc = sc; bestP = [cA, cB]; }
          }
          return { pair: bestP || [bA.concat([[tA[0], tA[1]]]), bB.concat([[tB[0], tB[1]]])], sc: bestSc };
        };
        const rE = pickPair(base0, Te, base1, Tx), rX = pickPair(base0, Tx, base1, Te);
        const useFlip = rX.sc < rE.sc;
        const fin = useFlip ? rX.pair : rE.pair, roles = useFlip ? ['r', 's'] : ['s', 'r'];
        P.pipes.forEach((pp, k) => { pp.role = roles[k]; pp.pts = HG.clean(fin[k].map(p => [r4(p[0]), r4(p[1])]), 1e-7); });
        const cleanBfs = !wallPenPair(fin[0]) && !wallPenPair(fin[1]) && !kesN(fin[0], fin[1]) && !otherLoopCross(fin[0]) && !otherLoopCross(fin[1]) && loopCrossStats(fin, roomLoops, P.loop, [Te, Tx]).tot === 0;
        if (cleanBfs) {
          if (best.ok) best.ok.add(P.loop.id);
          if (best.fails) best.fails = best.fails.filter(f => f.loop !== P.loop.id);
        }
      });
      (best.trims || []).forEach(({ l, trim }) => { l.path[0] = trim.entry.slice(); l.entry = trim.entry.slice(); l.path[l.path.length - 1] = trim.exit.slice(); l.exit = trim.exit.slice(); if (l.sLen != null) l.sLen = r4(l.sLen - trim.se); HM.regenPorts(m, l); });
      pairs.push(...best.Ps); out.fail.push(...best.fails); if (best.tier2 && best.tier2.length) out.tier2.push(...best.tier2); blkT = best.blk;
      if (!(laneObs.length && !best.fails.length) && order.filter(x => x.side === 1).length > 1) out.fail.push({ zone: B.zone, why: 'ikki tomonga ochiladigan kontur > 1' });
      // teshiklar: to'p o'q chizig'i devor tanasidan o'tgan har joy
      let inW = false; B.seq.forEach(c => { const w = G.kind[c.q] === 2 && !G.band[c.q]; if (w && !inW) out.holes.push({ zone: B.zone, at: G.center(c.q), eni: Math.round((n2 * d + TESHIK_ZAXIRA) * 1000) / 1000 }); inW = w; });
      out.bundles.push({ zone: B.zone, man: B.man, n: order.length, eni: n2 * d });
    });
    // kollektor: chiqishlar u bo'yicha tartibda (tarakdagi joyi), har juft o'z chiqishiga
    m.manifolds.filter(x => x.level === lid && x.kind === 'ufh').forEach(man => {
      const F = HM.manFrame(man), ps = pairs.filter(P => P.man === man.id); if (!ps.length) return;
      const uOf = P => { const a = P.pipes[0].pts[0], b = P.pipes[1].pts[0]; return dot([(a[0] + b[0]) / 2 - F.o[0], (a[1] + b[1]) / 2 - F.o[1]], F.u); };
      ps.sort((A2, B2) => uOf(A2) - uOf(B2));
      man.members = ps.map(P => P.loop.id).concat((man.members || []).filter(id => !ps.some(P => P.loop.id === id)));
      ps.forEach((P, i) => { P.loop.outlet = i + 1; P.loop.manifold = man.id; }); HM.touch(m); HM.regenPorts(m, man);
      const mp = HM.manPorts(m, man), loc = p => [dot([p[0] - F.o[0], p[1] - F.o[1]], F.u), dot([p[0] - F.o[0], p[1] - F.o[1]], F.n)], W = (lu, ln) => [F.o[0] + F.u[0] * lu + F.n[0] * ln, F.o[1] + F.u[1] * lu + F.n[1] * ln];
      /* yelpig'ich: juftning ikki trubasi chiqish o'qidan ±TOP_D/2 ga (to'pdagi tartibida), keyin 45° bilan to'pdagi o'rniga. Chapga
         siljiydiganlar — chapdagisi oldin (sayozroq), o'ngga — o'ngdagisi oldin: qo'shni qiyalar parallel, kesishmaydi */
      const FP = [];
      ps.forEach((P, i) => { const port = { s: mp.find(q => q.id === man.id + '.o' + (i + 1) + '.s'), r: mp.find(q => q.id === man.id + '.o' + (i + 1) + '.r') };
        if (!port.s || !port.r) { out.fail.push({ loop: P.loop.id, why: 'port' }); return; }
        const xo = loc(port.r.pos)[0], sorted = P.pipes.slice().sort((a2, b2) => loc(a2.pts[0])[0] - loc(b2.pts[0])[0]);
        sorted.forEach((pp, k) => { pp.loopId = P.loop.id; FP.push({ pp, port: port[pp.role], x0: xo + (k === 0 ? -1 : 1) * d / 2, S: loc(pp.pts[0])[0] }); }); });
      FP.sort((a2, b2) => a2.x0 - b2.x0);
      /* egilish R = 80 mm (B56): siljish burchagi θ — qiya kesma ikki burilishga sig'adigan (D·(D+h) ≥ 2R·|du|), pastki burilishga ham joy
         (a ≥ 0,02 + R·tan θ/2). Bir tomonga siljiydiganlar chetdagisidan: qiya boshi (a) ham, oxiri (dz) ham kamida ST ga chuqurroq — kesishmaydi */
      const A0 = 0.04, ST = 0.0125, RB = EGIL_R, hOf = qiyaH;
      const stag = list => { let pa = -Infinity, pz = -Infinity; list.forEach(f => { const h = hOf(f.du), D2 = Math.hypot(f.du, h), tq = RB * Math.abs(f.du) / (D2 + h); f.a = Math.max(A0, 0.02 + tq, pa + ST); f.dz = Math.max(f.a + h, pz + ST); pa = f.a; pz = f.dz; }); };
      FP.forEach(f => { f.du = f.S - f.x0; }); stag(FP.filter(f => f.du < -1e-6)); stag(FP.filter(f => f.du > 1e-6).reverse()); FP.forEach(f => { if (f.a == null) { f.a = A0; f.dz = A0; } });
      FP.forEach(f => { const pp = f.pp, a = f.a, dz = f.dz;
        // yo'lak boshi (kollektor qatori) o'rniga yelpig'ich; sayoz bo'lsa a/dz ni qisib 180° mikro-sirtmoq chiqarmaymiz
        const pts0 = pp.pts.slice(1);
        let pts = pts0, aUse = a, dzUse = dz;
        if (pts.length) {
          const ln0 = loc(pts[0])[1];
          if (ln0 < dz + 0.005) {
            if (pts.length >= 2 && Math.abs(loc(pts[0])[0] - f.S) < 0.02 && loc(pts[1])[1] >= dz + 0.005) {
              pts = pts.slice(1);
            } else {
              if (ln0 < dz + 0.01) out.fail.push({ loop: pp.loopId, why: 'yelpig\'ich sayoz', dz: r4(dz) });
              const lim = Math.max(0.025, ln0 - 0.005);
              if (lim < dzUse) {
                const sc = dzUse > 0.02 ? Math.max(0.15, (lim - 0.02) / (dzUse - 0.02)) : 0.5;
                aUse = 0.02 + (a - 0.02) * sc;
                dzUse = lim;
              }
            }
          }
        } else {
          out.fail.push({ loop: pp.loopId, why: 'yelpig\'ich sayoz', dz: r4(dz) });
        }
        const Q0 = W(f.x0, 0.02), Q1 = W(f.x0, aUse), Q2 = W(f.S, dzUse);
        const rawPlan = [Q0, Q1, Q2].concat(pts);
        if (rawPlan.length >= 4) {
          const pA = rawPlan[1], pB = rawPlan[2], pC = rawPlan[3];
          const v1 = [pB[0] - pA[0], pB[1] - pA[1]], v2 = [pC[0] - pB[0], pC[1] - pB[1]];
          const L1 = Math.hypot(v1[0], v1[1]), L2 = Math.hypot(v2[0], v2[1]);
          if (L1 > 1e-4 && L2 > 1e-4 && L2 < 0.06 && (v1[0] * v2[0] + v1[1] * v2[1]) / (L1 * L2) < -0.3) {
            rawPlan.splice(2, 1);
          }
        }
        const plan = HG.clean(rawPlan.map(p => [r4(p[0]), r4(p[1])]), 1e-7);
        pp.p3 = [[r4(f.port.pos[0]), r4(f.port.pos[1]), r4(f.port.pos[2])], [plan[0][0], plan[0][1], r4(f.port.pos[2])]].concat(plan.map(p => [p[0], p[1], zX]));
        pp.plan = plan; pp.port = f.port.id; });
    });
    // uzunlik va izolyatsiya (o'z xonasidan tashqari + kollektor oldi)
    pairs.forEach(P => { const room = HM.get(m, HM.get(m, P.zone).room);
      P.pipes.forEach(pp => { if (!pp.plan) return; let L = 0, ins = 0, s0 = null; const iv = [];
        for (let k = 1; k < pp.plan.length; k++) { const a = pp.plan[k - 1], b = pp.plan[k], l = HG.d2(a, b), n = Math.max(1, Math.ceil(l / 0.025));
          for (let t = 0; t < n; t++) { const pa = [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], pb = [a[0] + (b[0] - a[0]) * (t + 1) / n, a[1] + (b[1] - a[1]) * (t + 1) / n], mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], ll = l / n;
            const iz = L + ll / 2 <= KOLLEKTOR_OLDI || !(room && HG.pip(mid, room.polygon));
            if (iz) { ins += ll; if (s0 == null) s0 = L; } else if (s0 != null) { iv.push([r4(s0), r4(L)]); s0 = null; } L += ll; } }
        if (s0 != null) iv.push([r4(s0), r4(L)]);
        const drop = pp.p3 ? pp.p3[0][2] - zX : 0; pp.L = r4(L + drop); pp.ins = r4(ins + drop); pp.insIv = iv; });
      out.pipes.push(P); });
    return out;
  }
  /* ★ B64: har katakdan eng yaqin devor / tashqari katagigacha masofa (m, to'r bo'ylab BFS), to'rda kesh */
  const WALL_HUG = 0.6, WALL_HUG_D = 0.25;
  function wallDist(G) {
    if (G._wd) return G._wd;
    const { nx, ny, N, kind } = G, D = new Int32Array(N).fill(-1), qu = [];
    for (let q = 0; q < N; q++) if (kind[q] === 1 || kind[q] === 2) { D[q] = 0; qu.push(q); }
    for (let h = 0; h < qu.length; h++) { const q = qu[h], i = q % nx, j = (q / nx) | 0;
      for (let d = 0; d < 4; d++) { const ni = i + DX[d], nj = j + DY[d]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue; const r = nj * nx + ni; if (D[r] >= 0) continue; D[r] = D[q] + 1; qu.push(r); } }
    const gp = G.gp || GP; G._wd = Float32Array.from(D, v => v < 0 ? 0 : v * gp); return G._wd;
  }
  function astar(G, start, goals, opts) {
    const { nx, ny, N, kind, wdir, zone } = G, occ = opts.occ, S = N * 32;   // ★ B64: holat (q, d, run 0…7)
    // buferlar to'r bilan qayta ishlatiladi (har chaqiriqda 6 MB ajratilmaydi): seen/cl — avlod raqami
    const B = G._ab || (G._ab = { g: new Float64Array(S), came: new Int32Array(S), seen: new Int32Array(S), cl: new Int32Array(S), gen: 0 });
    const gen = ++B.gen, gb = B.g, came = B.came, seen = B.seen, cl = B.cl;
    const g = { get: s2 => seen[s2] === gen ? gb[s2] : Infinity };
    const heap = [], hv = [];
    const push = (s, f) => { heap.push(s); hv.push(f); let i = heap.length - 1; while (i > 0) { const pp = (i - 1) >> 1; if (hv[pp] <= hv[i]) break; [heap[pp], heap[i]] = [heap[i], heap[pp]]; [hv[pp], hv[i]] = [hv[i], hv[pp]]; i = pp; } };
    const pop = () => { const top = heap[0], ls = heap.pop(), lv = hv.pop(); if (heap.length) { heap[0] = ls; hv[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let k = i; if (l < heap.length && hv[l] < hv[k]) k = l; if (r < heap.length && hv[r] < hv[k]) k = r; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; [hv[k], hv[i]] = [hv[i], hv[k]]; i = k; } } return top; };
    // evristika: manzildan to'rdagi qadamlar soni (BFS, devor yo'nalishi va bandlik hisobga olinmaydi — pastki baho), manzil bo'yicha kesh
    const hf = (G._hf || (G._hf = new Map())), fields = [];
    goals.forEach((v, q) => { let f = hf.get(q); if (!f) { f = new Int32Array(N).fill(-1); f[q] = 0; const qu = [q]; for (let h = 0; h < qu.length; h++) { const c = qu[h], i = c % nx, j = (c / nx) | 0; for (let d = 0; d < 4; d++) { const ni = i + DX[d], nj = j + DY[d]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue; const nc = nj * nx + ni; if (f[nc] >= 0 || kind[nc] === 1) continue; f[nc] = f[c] + 1; qu.push(nc); } } if (hf.size > 400) hf.clear(); hf.set(q, f); } fields.push(f); });
    const hstep = GP - COST.att, gl = []; goals.forEach((ds, q) => gl.push({ i: q % nx, j: (q / nx) | 0, ds }));
    // eng kam burilishlar (to'siqsiz to'rda): oxirgi yo'nalish boshqa bo'lsa — 1; bir xil, lekin manzil to'g'ri oldinda emas — 2 (pastki baho)
    const minTurns = (q, d) => { const i = q % nx, j = (q / nx) | 0; let best = 2;
      for (const g of gl) for (const gd of g.ds) { if (gd !== d) { best = Math.min(best, 1); continue; } const di = g.i - i, dj = g.j - j, ahead = (d === 0 && dj === 0 && di >= 0) || (d === 2 && dj === 0 && di <= 0) || (d === 1 && di === 0 && dj >= 0) || (d === 3 && di === 0 && dj <= 0); if (ahead) return 0; }
      return best; };
    const tcost = opts.tree ? 0 : COST.turn;   // tartib daraxtida (arzon tana) baho ishlatilmaydi
    const hfn = (q, d) => { let best = Infinity; for (const f of fields) { const v = f[q]; if (v >= 0 && v < best) best = v; } return best === Infinity ? Infinity : best * hstep + (d == null ? 0 : minTurns(q, d) * tcost); };
    const st = (q, d, r) => (q * 4 + d) * 8 + r;
    // run 3 — darrov burilish mumkin (B64: RUNMIN katak)
    const s0 = st(start.q, start.d, start.run >= 3 ? RUNMIN : Math.max(0, RUNMIN - (3 - start.run))); gb[s0] = 0; seen[s0] = gen; came[s0] = -1; push(s0, hfn(start.q, start.d));
    // opts.soft — boshqa juftlar bilan mos kelmaslik ham mumkin (jarima soft + hist), faqat qulflanganlari (opts.locked) va band joylar yo'q
    const softPen = (o, q) => (opts.soft && o.path && !o.fixed && !(opts.locked && opts.locked.has(o.circ))) ? opts.soft : -1;
    // manzil o'qi katak markazidan > 20 mm farq qilsa, oxirgi to'g'ri kesma suriladi: shu chiziqda yon katakda parallel juft bo'lmasin
    const lineBad = (nq, nd) => { if (!opts.line || nd !== opts.lineDir || !opts.line.has(nq)) return false; const os2 = occ.get(opts.line.get(nq)); return !!(os2 && os2.some(o => o.path && o.circ !== opts.circ && (o.dirs === 3 || o.dirs === ((nd & 1) ? 2 : 1)))); };
    const occPen = (q, d) => {   // katakka kirish: -1 — mumkin emas, aks holda jarima
      const os = occ.get(q); if (!os) return 0;
      let pen = 0;
      for (const o of os) {
        if (o.circ && o.circ === opts.circ) { if (o.corr && !goals.has(q)) return -1; continue; }   // o'z yaqinlashish yo'lagiga faqat manzil katagidan kiriladi
        if (o.hard) return -1;
        const perp = o.dirs === ((d & 1) ? 1 : 2);   // o.dirs: 1 — x bo'ylab, 2 — y bo'ylab, 3 — burchak
        let bad = !perp || !!opts.strict;   // ★ B64: podvodkalar o'zaro kesishmaydi (tik ham)
        if (!bad && o.man === opts.man) { if (!opts.allowSame || (opts.near && opts.near.has(q))) bad = true; else pen += COST.same; }
        else if (!bad) pen += COST.cross;
        if (bad) { const sp = softPen(o, q); if (sp < 0) return -1; pen += sp; }
      }
      return pen;
    };
    const turnPen = q => {   // band katakda burilish: oddiy rejimda yo'q, soft da — jarima
      const os = occ.get(q); if (!os) return 0; let pen = 0;
      for (const o of os) { if (o.circ && o.circ === opts.circ) { if (o.hard && !o.path) return -1; continue; } if (o.hard) return -1; const sp = softPen(o, q); if (sp < 0) return -1; pen += sp; }
      return pen;
    };
    let goal = -1, it = 0;
    while (heap.length && it++ < 6e6) {
      const s = pop(); if (cl[s] === gen) continue; cl[s] = gen;
      const r = s & 7, d = (s >> 3) & 3, q = s >> 5;
      if (goals.has(q) && goals.get(q).includes(d)) { goal = s; break; }
      const tp = r >= RUNMIN && kind[q] !== 2 ? turnPen(q) : -1;
      for (const nd of [d, (d + 1) & 3, (d + 3) & 3]) {
        if (nd !== d && tp < 0) continue;
        const i = q % nx, j = (q / nx) | 0, ni = i + DX[nd], nj = j + DY[nd]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const nq = nj * nx + ni, k = kind[nq]; if (k === 1) continue;
        if (k === 2 && (nd & 1) !== wdir[nq]) continue;
        const op = occPen(nq, nd); if (op < 0 || lineBad(nq, nd)) continue;
        if (nd !== d && opts.line && nd === opts.lineDir && opts.line.has(q) && lineBad(q, nd)) continue;   // oxirgi to'g'ri kesmaga burilish katagi ham suriladi
        let c = COST.step + (nd !== d ? COST.turn + tp : 0) + (k === 2 ? (G.band[nq] ? 0.1 : COST.wall) : 0) + op + (opts.ownZone >= 0 && zone[nq] === opts.ownZone ? COST.own : 0);
        if (opts.attract) { const nb = [nq + 1, nq - 1, nq + nx, nq - nx]; if (nb.some(b => { const os = occ.get(b); return os && os.some(o => o.man === opts.man && !o.hard && o.dirs === (nd & 1 ? 2 : 1)); })) c -= COST.att; }
        if (opts.tree) { const tm = opts.tree.get(nq); if (tm && (tm & (1 << nd))) c -= COST.step * 0.6; }   // tartib daraxti: mavjud tana bo'ylab arzon
        if (opts.wallHug && zone[nq] !== opts.ownZone) { const wd = wallDist(G)[nq]; if (wd > WALL_HUG_D) c += opts.wallHug * (wd - WALL_HUG_D); }   // ★ B64: to'p devor bo'ylab, xona o'rtasidan emas
        if (opts.hist) c += opts.hist[nq];   // tirbandlik tarixi: ko'p talashilgan kataklar qimmatlashadi (muqobil yo'li borlar ketadi)
        if (opts.pen) { const x = opts.pen.get(nq); if (x) c += x; }   // ★ B56-1: uncross — shu juftni kesish qimmat
        const nr = nd !== d ? 1 : Math.min(RUNMIN, r + 1), ns = st(nq, nd, nr), ng = gb[s] + c;
        if (ng < g.get(ns)) { const hv2 = hfn(nq, nd); if (hv2 === Infinity) continue; gb[ns] = ng; seen[ns] = gen; came[ns] = s; push(ns, ng + hv2); }
      }
    }
    if (HT_STATS) { HT_STATS.calls++; HT_STATS.pops += it; if (goal < 0) HT_STATS.fails++; if (opts.tree) HT_STATS.tree += it; if (opts.soft) HT_STATS.soft += it; }
    if (goal < 0) return null;
    const seq = []; for (let s = goal; s >= 0; s = came[s]) seq.push({ q: s >> 5, d: (s >> 3) & 3 });
    seq.reverse();
    return { seq, cost: gb[goal] };
  }
  // katak ketma-ketligi → markaz chizig'i (burilish nuqtalari)
  function seqLine(G, seq) {
    const P = [G.center(seq[0].q)];
    for (let k = 1; k < seq.length; k++) if (seq[k].d !== seq[k - 1].d) P.push(G.center(seq[k - 1].q));
    P.push(G.center(seq[seq.length - 1].q));
    return HG.clean(P.map(p => [r4(p[0]), r4(p[1])]), 1e-7);
  }
  function occMark(occ, seq, info) {
    seq.forEach((c, k) => {
      const turnHere = k + 1 < seq.length && seq[k + 1].d !== c.d, dirs = turnHere ? 3 : (c.d & 1 ? 2 : 1);
      if (!occ.has(c.q)) occ.set(c.q, []); occ.get(c.q).push(Object.assign({ dirs, path: true }, info));
    });
  }
  function occUnmark(occ, seq, circ) {
    seq.forEach(c => { const os = occ.get(c.q); if (!os) return; const k = os.filter(o => !(o.path && o.circ === circ)); if (k.length) occ.set(c.q, k); else occ.delete(c.q); });
  }
  // yo'l qaysi juftlar bilan mos kelmaydi (ustma-ust, burchakda, bir kollektor juftini kollektor yonida kesish)
  function conflicts(occ, seq, opts) {
    const out = new Set();
    seq.forEach((c, k) => {
      const os = occ.get(c.q); if (!os) return;
      const turnHere = (k + 1 < seq.length && seq[k + 1].d !== c.d) || (k > 0 && seq[k - 1].d !== c.d && false);
      for (const o of os) {
        if (!o.path || o.fixed || o.circ === opts.circ) continue;
        const perp = o.dirs === ((c.d & 1) ? 1 : 2);
        if (turnHere || !perp || opts.strict || (o.man === opts.man && (!opts.allowSame || (opts.near && opts.near.has(c.q))))) out.add(o.circ);
      }
    });
    return out;
  }

  /* kollektor oldi: chiqishlar → to'r ustunlari (har juft uchun ikki truba nuqtalari) */
  function fanOf(m, man, N, G) {
    const F = HM.manFrame(man), u = F.u, n = F.n, o = F.o, mp = HM.manPorts(m, man);
    const loc = p => [(p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1], (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1]];
    const W = (lu, ln) => [r4(o[0] + u[0] * lu + n[0] * ln), r4(o[1] + u[1] * lu + n[1] * ln)];
    const ax = Math.abs(u[0]) > 0.5 ? 0 : 1, us = ax === 0 ? Math.sign(u[0]) : Math.sign(u[1]), nax = 1 - ax, ns = nax === 0 ? Math.sign(n[0]) : Math.sign(n[1]);
    const gridC = (v, a) => { const base = a === 0 ? G.x0 : G.y0; return base + (Math.round((v - base) / GP - 0.5) + 0.5) * GP; };
    const lu0 = (1 - (N + 1) / 2) * GP, w0 = o[ax] + us * lu0, s = gridC(w0, ax) - w0;
    const out = { pairs: [], u, n, o, cells: [] }, xs = [];
    for (let i = 1; i <= N; i++) {
      const ps = mp.find(q => q.id === man.id + '.o' + i + '.s'), pr = mp.find(q => q.id === man.id + '.o' + i + '.r');
      if (!ps || !pr) throw new Error('fanOf: ' + man.id + ' chiqish ' + i + ' porti topilmadi (chiqishlar ' + mp.filter(q => /\.o\d+\.s$/.test(q.id)).length + ', kerak ' + N + ')');
      const xi = loc(ps.pos)[0];
      xs.push({ i, role: 'r', x: xi, port: pr }, { i, role: 's', x: xi + HP, port: ps });   // qaytish chiqish o'qida, borish o'ngda (+u)
    }
    // ustunlar katak markazidan ε ga suriladi (|ε| ≤ 12,5 mm): har trubaning yon siljishi 0 yoki ≥ 20 mm bo'lsin (B4: mayda sakrash yo'q)
    const colsAt = e => { const t = []; for (let i = 1; i <= N; i++) { const gi = (i - (N + 1) / 2) * GP + us * s + e; t.push(gi - HP, gi + HP); } return t; };
    let eps = 0, best = Infinity;
    for (let e = 0; e <= 0.0125 + 1e-9; e += 0.0005) for (const ee of e ? [e, -e] : [0]) { const t = colsAt(ee), bad = xs.reduce((n, q, k) => { const d = Math.abs(t[k] - q.x); return n + (d > 0.0005 && d < 0.02 ? 1 : 0); }, 0); if (bad < best - 1e-9) { best = bad; eps = ee; } }
    const ts = colsAt(eps), g = Array.from({ length: N }, (_, i) => (ts[2 * i] + ts[2 * i + 1]) / 2);
    out.eps = eps;
    const K = xs.length, d = xs.map((q, k) => ts[k] - q.x), a = new Array(K).fill(null);
    const A0 = 0.04, ST = 0.0175;   // 45° yoyilish kollektordan 0,25 m ichida tugaydi (C4: undan narida trubalar ≥ 30 mm); qo'shni qiyalar orasi (25 + 17,5)/√2 ≈ 30 mm
    let r = 0; for (let k = 0; k < K; k++) if (d[k] < -1e-6) a[k] = A0 + ST * r++;
    r = 0; for (let k = K - 1; k >= 0; k--) if (d[k] > 1e-6) a[k] = A0 + ST * r++;
    let depth = 0.3; for (let k = 0; k < K; k++) if (a[k] != null) depth = Math.max(depth, a[k] + Math.abs(d[k]) + 0.05);
    const nGate = gridC(o[nax] + ns * depth + ns * GP * 0.49, nax), Dg = ns * (nGate - o[nax]);
    const zX = HM.XPS_Z;
    for (let i = 1; i <= N; i++) {
      const pipe = role => {
        const k = 2 * (i - 1) + (role === 'r' ? 0 : 1), q = xs[k], pl = loc(q.port.pos), pts = [];
        pts.push([q.port.pos[0], q.port.pos[1], q.port.pos[2]], [q.port.pos[0], q.port.pos[1], zX]);
        if (role === 's') pts.push([...W(q.x, pl[1]), zX]);   // borish: chiqishdan o'ngga 25 mm
        if (a[k] != null) pts.push([...W(q.x, a[k]), zX], [...W(ts[k], a[k] + Math.abs(d[k])), zX]);
        pts.push([...W(ts[k], Dg), zX]);
        return HG.clean(pts.map(p => [r4(p[0]), r4(p[1]), r4(p[2])]), 1e-7);
      };
      const gp = W(g[i - 1], Dg);
      out.pairs.push({ i, s: pipe('s'), r: pipe('r'), gate: gp, q: G.cell(gp), d: dirOf(n) });
    }
    const lo = Math.min(xs[0].x, ts[0]) - 0.08, hi = Math.max(xs[K - 1].x, ts[K - 1]) + 0.08;
    for (let qq = 0; qq < G.N; qq++) { const l = loc(G.center(qq)); if (l[0] >= lo && l[0] <= hi && l[1] >= -0.15 && l[1] < Dg - 0.01) out.cells.push(qq); }
    out.Dg = Dg;
    return out;
  }

  /* manzil: juft oxiri (kontur kirish-chiqishi yoki radiator portlari) */
  function outNormal(poly, p) {
    let best = null; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], d = HG.distPtSeg(p, a, b); if (!best || d < best.d) best = { d, a, b }; }
    const L = HG.d2(best.a, best.b) || 1, nx = (best.b[1] - best.a[1]) / L, ny = -(best.b[0] - best.a[0]) / L;
    return HG.pip([p[0] + nx * 0.05, p[1] + ny * 0.05], poly) ? [-nx, -ny] : [nx, ny];
  }
  function targetOf(m, G, circ, avoid) {
    const at = (M, out, LA0, skip) => approachOf(G, M, out, LA0, avoid, skip) || { LA: LA0, A: [M[0] + out[0] * LA0, M[1] + out[1] * LA0], q: G.cell([M[0] + out[0] * LA0, M[1] + out[1] * LA0]), walls: 0, bad: true };
    if (circ.kind === 'loop') {
      const l = circ.loop, M = [(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2];
      const o0 = l.out || outNormal(HM.get(m, l.zone).polygon, M), out = l.inside ? [-o0[0], -o0[1]] : o0, h = [-out[0], -out[1]];   // out — M dan A ga
      // juft o'qi kirish tomonga (b/2 − 25 mm) suriladi: borish trubasi kirishga to'g'ri boradi, faqat qaytish 45° bilan yoyiladi (burchak kam)
      const b = HG.d2(l.entry, l.exit), lat = [-h[1], h[0]], Mc = [M[0] - lat[0] * (b / 2 - HP), M[1] - lat[1] * (b / 2 - HP)];
      return Object.assign({ M, Mc, h, out, d: dirOf(h), b, inside: !!l.inside }, at(Mc, out, 0.45));
    }
    const r = circ.rad, F = HM.radFrame(m, r), rp = HM.radPorts(m, r), M = [(rp[0].pos[0] + rp[1].pos[0]) / 2, (rp[0].pos[1] + rp[1].pos[1]) / 2], out = F.n, h = [-out[0], -out[1]];
    const base = { M, h, out, d: dirOf(h), ps: rp[0].pos, pr: rp[1].pos }, a = approachOf(G, M, out, 0.3, avoid, 0.2);
    if (a) return Object.assign(base, a);
    // portlar devor ichida (radiator xona burchagida devorga kirib turibdi): juft yondan keladi — A' xonada, keyin port chizig'iga yon
    // kesma (devor ichida) va portlarga tik
    for (const dlt of [0.2, -0.2, 0.3, -0.3, 0.4, -0.4]) {
      const L = [M[0] + out[0] * 0.3, M[1] + out[1] * 0.3], A = [L[0] + F.u[0] * dlt, L[1] + F.u[1] * dlt], q = G.cell(A);
      if (q < 0 || !(G.kind[q] === 0 || G.kind[q] === 3) || (avoid && avoid.has(q))) continue;
      const Ac = G.center(q), LP = [Ac[0] + h[0] * 0 + F.u[0] * ((M[0] - Ac[0]) * F.u[0] + (M[1] - Ac[1]) * F.u[1]), Ac[1] + F.u[1] * ((M[0] - Ac[0]) * F.u[0] + (M[1] - Ac[1]) * F.u[1])];
      const v = [LP[0] - Ac[0], LP[1] - Ac[1]];
      return Object.assign(base, { LA: 0.3, A: Ac, q, walls: 0, lateral: true, LP, d: dirOf(v) });
    }
    return Object.assign(base, { LA: 0.3, A: [M[0] + out[0] * 0.3, M[1] + out[1] * 0.3], q: G.cell([M[0] + out[0] * 0.3, M[1] + out[1] * 0.3]), walls: 0, bad: true });
  }

  /* zonaga podvodka keladigan joy: kollektor oldidan zona ichidagi nuqtagacha to'siqsiz yo'l zonaga kirgan katak (eshik yoki chet) */
  function accessPoint(m, G, man, zone) {
    const F = HM.manFrame(man), front = [F.o[0] + F.n[0] * 0.45, F.o[1] + F.n[1] * 0.45], zp = zone.polygon;
    if (HG.pip(front, zp)) return front;
    let qs = G.cell(front); if (qs < 0 || G.kind[qs] === 1) { for (let k = 1; k < 8; k++) { const q = G.cell([F.o[0] + F.n[0] * (0.45 + k * GP), F.o[1] + F.n[1] * (0.45 + k * GP)]); if (q >= 0 && G.kind[q] !== 1) { qs = q; break; } } }
    const c = HG.centroid(zp); let best = -1, bd = Infinity;
    for (let q = 0; q < G.N; q++) { if (G.kind[q] !== 0) continue; const p = G.center(q); if (!HG.pip(p, zp)) continue; const d = Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]); if (d < bd) { bd = d; best = q; } }
    if (qs < 0 || best < 0) return c;
    const r = astar(G, { q: qs, d: dirOf(F.n), run: 3 }, new Map([[best, [0, 1, 2, 3]]]), { occ: new Map(), man: man.id, circ: '_', ownZone: -1 });
    if (!r) return c;
    for (let k = 0; k < r.seq.length; k++) { const p = G.center(r.seq[k].q); if (HG.pip(p, zp)) return k > 0 ? G.center(r.seq[k - 1].q) : p; }
    return c;
  }
  /* bitta qavat: hamma kollektor juftlari */
  function routeLevel(m, lid, opts) {
    opts = opts || {};
    const G = levelGrid(m, lid), occ = new Map(), mans = m.manifolds.filter(x => x.level === lid && (x.members || []).length);
    mans.forEach(x => HM.regenPorts(m, x)); HM.touch(m);   // chiqishlar soni a'zolar soniga mos (yangi kontur qo'shilgan bo'lishi mumkin)
    const res = { runs: [], failed: [], order: {} };
    const circsOf = man => man.members.map(id => { const o = HM.get(m, id), c = HM.collOf(m, id); return c === 'ufhLoops' ? { id, kind: 'loop', loop: o, man } : c === 'radiators' ? { id, kind: 'rad', rad: o, man } : null; }).filter(Boolean);
    const plan = mans.map(man => ({ man, circs: circsOf(man) }));
    const band = (q, rec) => { if (q < 0) return; if (!occ.has(q)) occ.set(q, []); occ.get(q).push(rec); };
    plan.forEach(P => { P.fan = fanOf(m, P.man, P.circs.length, G); P.fan.cells.forEach(q => band(q, { man: P.man.id, dirs: 3, hard: true })); });
    const fanSet = new Set(); plan.forEach(P => P.fan.cells.forEach(q => fanSet.add(q)));
    plan.forEach(P => P.circs.forEach(c => { c.t = targetOf(m, G, c, fanSet); }));
    // yaqinlashish yo'lagi (A → M) shu juftga band: o'q chizig'i, konturda oxirgi 0,3 m — uch katak eni (45° yoyilish)
    plan.forEach(P => P.circs.forEach(c => { const t = c.t; if (t.bad) return;
      // manzil oldi (ko'tarilish va yoyilish, oxirgi 0,35 m) — boshqalarga yopiq; undan narisi — kesib o'tish mumkin, bo'ylab yurish yo'q
      const hardRec = { man: P.man.id, circ: c.id, dirs: 3, hard: true, corr: true }, axc = (t.d & 1) ? 2 : 1, softRec = { man: P.man.id, circ: c.id, dirs: axc, path: true, fixed: true, corr: true };
      const put = (q, rec) => { if (q < 0) return; const os = occ.get(q); if (os && os.some(o => o.circ === c.id && o.corr && (o.hard || !rec.hard))) return; band(q, rec); };
      if (t.lateral) { const seg = (a, b) => { const L = HG.d2(a, b); for (let s = 0; s <= L + 1e-9; s += GP / 2) put(G.cell([a[0] + (b[0] - a[0]) * s / (L || 1), a[1] + (b[1] - a[1]) * s / (L || 1)]), hardRec); }; seg(t.A, t.LP); seg(t.LP, t.M); return; }
      const O = t.Mc || t.M;
      for (let s = -0.05; s <= t.LA + 1e-9; s += GP / 2) { const p = [O[0] + t.out[0] * s, O[1] + t.out[1] * s], near = s < 0.35; (c.kind === 'loop' && near ? [-1, 0, 1, 2] : [0]).forEach(k => put(G.cell([p[0] - t.h[1] * k * GP, p[1] + t.h[0] * k * GP]), near || c.kind !== 'loop' ? hardRec : softRec)); } }));
    // manzil o'qi (M) A katagi markazidan dl ga farq qiladi; |dl| > 20 mm bo'lsa oxirgi to'g'ri kesma o'sha tomonga suriladi —
    // yo'lak yonidagi kataklarda boshqa juft parallel yurmaydi (kesib o'tishi mumkin), A dan orqadagi chiziqda ham (lineBad)
    plan.forEach(P => P.circs.forEach(c => {
      const t = c.t; if (t.bad || t.lateral) return;
      const O = t.Mc || t.M, lat = [-t.h[1], t.h[0]], ac = G.center(t.q), dl = (O[0] - ac[0]) * lat[0] + (O[1] - ac[1]) * lat[1]; t.dl = dl;
      if (Math.abs(dl) <= 0.02) return;
      const sd = Math.sign(dl), side = p => G.cell([p[0] + lat[0] * sd * GP, p[1] + lat[1] * sd * GP]), axc = (t.d & 1) ? 2 : 1;
      for (let s2 = 0; s2 <= t.LA + 1e-9; s2 += GP / 2) { const sq = side([O[0] + t.out[0] * s2, O[1] + t.out[1] * s2]); if (sq >= 0 && !(occ.get(sq) || []).some(o => o.circ === c.id && o.fixed)) band(sq, { man: P.man.id, circ: c.id, dirs: axc, path: true, fixed: true }); }
      t.line = new Map(); for (let k = 1; k < 400; k++) { const p = [ac[0] - t.h[0] * GP * k, ac[1] - t.h[1] * GP * k], q = G.cell(p); if (q < 0 || G.kind[q] === 1) break; const sq = side(p); if (sq >= 0) t.line.set(q, sq); }
    }));
    // kollektor chiqishlaridan 0,75 m ichida bir kollektor juftlari kesishmaydi (C3, 0,6 m + katak)
    plan.forEach(P => { const mp = HM.manPorts(m, P.man).map(o => o.pos); P.near = new Set(); for (let q = 0; q < G.N; q++) { const p = G.center(q); if (mp.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 0.75)) P.near.add(q); } });
    const ownZ = c => { if (c.kind !== 'loop') return -1; const z = HM.get(m, c.loop.zone); return homeZone(m, c.man, z) ? -1 : G.zones.indexOf(z); };
    // chiqishlar tartibi: kollektor o'rtasidagi darvozadan to'siqsiz yo'llar; ikki yo'l ajralgan qadamdagi burilish bo'yicha
    // (chapga burilgan — chapda, to'g'ri — o'rtada, o'ngga — o'ngda); biri ikkinchisining yo'lida tugasa — manzili qaysi tomonda
    const turnAt = (s, k) => { if (k <= 0 || k >= s.length || s[k].d === s[k - 1].d) return 0; return ((s[k].d - s[k - 1].d + 4) % 4) === 1 ? -1 : 1; };
    const firstTurn = s => { if (!s) return 0; for (let k = 1; k < s.length; k++) { const t = turnAt(s, k); if (t) return t; } return 0; };
    plan.forEach(P => {
      // yo'llar daraxti: avval yaqin manzillar, keyingilari mavjud tana bo'ylab (arzon) — umumiy qismlar bir xil, tartib izchil
      const mid = P.fan.pairs[Math.floor((P.fan.pairs.length - 1) / 2)], free = new Map(), tree = new Map();
      const pre = P.circs.map(c => ({ c, r: c.t.bad ? null : astar(G, { q: mid.q, d: mid.d, run: 2 }, new Map([[c.t.q, [c.t.d]]]), { occ: free, man: P.man.id, circ: c.id, ownZone: ownZ(c) }) }));
      pre.sort((a, b) => (a.r ? a.r.cost : 1e9) - (b.r ? b.r.cost : 1e9));
      const paths = pre.map(({ c, r }) => {
        if (!r) return { c, seq: null };
        const r2 = astar(G, { q: mid.q, d: mid.d, run: 2 }, new Map([[c.t.q, [c.t.d]]]), { occ: free, man: P.man.id, circ: c.id, ownZone: ownZ(c), tree }) || r;
        r2.seq.forEach(x => tree.set(x.q, (tree.get(x.q) || 0) | (1 << x.d)));
        return { c, seq: r2.seq };
      });
      const cmp = (A, B) => {
        const a = A.seq, b = B.seq; if (!a || !b) return (a ? 0 : 1) - (b ? 0 : 1);
        let k = 0; while (k < a.length && k < b.length && a[k].q === b[k].q && a[k].d === b[k].d) k++;
        if (k >= a.length || k >= b.length) {
          const endA = k >= a.length, S = endA ? A : B, L = endA ? b : a, j = Math.min(k, L.length - 1), v = [DX[L[j].d], DY[L[j].d]], p = G.center(L[Math.max(0, k - 1)].q), w = [S.c.t.M[0] - p[0], S.c.t.M[1] - p[1]];
          const left = v[0] * w[1] - v[1] * w[0] > 0; return endA ? (left ? -1 : 1) : (left ? 1 : -1);
        }
        return turnAt(a, k) - turnAt(b, k);
      };
      paths.sort(cmp);
      /* ★ B64 (Muzaffar aka 22.10: «бир хонанинг веткалари коллекторга кетма-кет уланиши керак»): avval xonalar (vakil — guruhning o'rta
         yo'li, kesishmaydigan tartib), guruh ichida shu xona konturlari ketma-ket */
      if (opts.b64) { const byZ = new Map(); paths.forEach(p => { const z = p.c.kind === 'loop' ? p.c.loop.zone : p.c.id; if (!byZ.has(z)) byZ.set(z, []); byZ.get(z).push(p); });
        const grp = [...byZ.values()].map(g => g.sort(cmp)); grp.sort((g1, g2) => cmp(g1[(g1.length - 1) >> 1], g2[(g2.length - 1) >> 1]));
        paths.length = 0; grp.forEach(g => paths.push(...g)); }
      P.circs = paths.map(p => p.c); P.side = paths.map(p => firstTurn(p.seq)); P.man.members = P.circs.map(c => c.id);
      res.order[P.man.id] = P.man.members.slice();
    });
    plan.forEach(P => { P.circs.forEach((c, k) => { if (c.loop) { c.loop.manifold = P.man.id; c.loop.outlet = k + 1; } }); HM.touch(m); HM.regenPorts(m, P.man); P.fan = fanOf(m, P.man, P.circs.length, G); });
    // har chiqish darvozasidan keyingi katak — shu juftniki (boshqasi kollektor oldini to'smaydi)
    if (opts.lanes) plan.forEach(P => P.circs.forEach((c, k) => { const fp = P.fan.pairs[k]; for (let j = 1; j <= opts.lanes; j++) { const g = G.center(fp.q); band(G.cell([g[0] + DX[fp.d] * GP * j, g[1] + DY[fp.d] * GP * j]), { man: P.man.id, circ: c.id, dirs: 3, hard: true }); } }));
    // juftlar: ichkaridagisi oldin — chapga buriladiganlar chapdan, o'ngga buriladiganlar o'ngdan, to'g'ri ketadiganlar oxirida (ichma-ich L)
    const items = [];
    plan.forEach(P => {
      const Lq = [], Rq = [], Sq = []; P.side.forEach((sd, k) => (sd < 0 ? Lq : sd > 0 ? Rq : Sq).push(k));
      Lq.concat(Rq.reverse(), Sq).forEach(k => items.push({ P, k, c: P.circs[k], rip: 0 }));
    });
    const byId = new Map(items.map(it => [it.c.id, it]));
    const hist = new Float32Array(G.N);
    const goOf = it => ({ occ, man: it.P.man.id, circ: it.c.id, ownZone: ownZ(it.c), attract: true, near: it.P.near, allowSame: true, line: it.c.t.line, lineDir: it.c.t.d, hist, strict: !!opts.b64, wallHug: opts.b64 ? WALL_HUG : 0 });
    const startOf = it => { const fp = it.P.fan.pairs[it.k]; return { q: fp.q, d: fp.d, run: 2 }; };
    const commit = (it, r) => {
      occMark(occ, r.seq, { man: it.P.man.id, circ: it.c.id }); it.c.seq = r.seq; it.c.fp = it.P.fan.pairs[it.k]; it.shadow = [];
      const t = it.c.t; if (!t.line) return;   // oxirgi to'g'ri kesma suriladigan tomondagi kataklar — parallel yurish yo'q
      let k = r.seq.length - 1; for (; k >= 0 && r.seq[k].d === t.d; k--) { const sq = t.line.get(r.seq[k].q); if (sq == null) continue; band(sq, { man: it.P.man.id, circ: it.c.id, dirs: (t.d & 1) ? 2 : 1, path: true, shadow: true }); it.shadow.push(sq); }
      if (k >= 0) { const sq = t.line.get(r.seq[k].q); if (sq != null) { band(sq, { man: it.P.man.id, circ: it.c.id, dirs: 3, path: true, shadow: true }); it.shadow.push(sq); } }   // burilish katagi (burchak ham suriladi)
    };
    const unshadow = it => (it.shadow || []).forEach(q => { const os = occ.get(q); if (!os) return; const k = os.filter(o => !(o.shadow && o.circ === it.c.id)); if (k.length) occ.set(q, k); else occ.delete(q); });
    const tryHard = it => {
      const goals = new Map([[it.c.t.q, [it.c.t.d]]]), go = goOf(it);
      const r = astar(G, startOf(it), goals, go);
      if (r) commit(it, r);
      return !!r;
    };
    const queue = [];
    const runsOf = seq => { const rs = []; seq.forEach(x => { if (rs.length && rs[rs.length - 1][0] === x.d) rs[rs.length - 1][1]++; else rs.push([x.d, 1]); }); return rs.map(([d, n]) => 'ENWS'[d] + n).join(' '); };
    items.forEach(it => { if (it.c.t.bad) { it.bad = true; return; } const ok = tryHard(it); if (opts.debug) opts.debug.push(it.c.id + ' hard ' + (ok ? runsOf(it.c.seq) : 'FAIL')); if (!ok) queue.push(it); });
    // to'sib qolganlar: yumshoq A* (boshqa juftlar ustidan ham, jarima bilan) → to'sganlarini olib tashlab, shu juft qo'yiladi,
    // olib tashlanganlari qayta yo'naltiriladi (har juft ko'pi bilan 5 marta; tarix jarimasi bir joyda aylanib qolmaslik uchun)
    const locked = new Set(); let budget = opts.noRRR ? 0 : 4 * items.length;
    while (queue.length && budget-- > 0) {
      const it = queue.shift(); if (it.c.seq) continue;
      it.tries = (it.tries || 0) + 1; if (it.tries > 4) { it.fail = 'tries'; continue; }   // umidsiz juft — boshqalarni cheksiz siljitmaydi
      if (it.tries > 1 && tryHard(it)) continue;
      const goals = new Map([[it.c.t.q, [it.c.t.d]]]), go = Object.assign(goOf(it), { allowSame: true, soft: 25.0, hist, locked });
      const r = astar(G, startOf(it), goals, go);
      if (!r) { it.fail = 'soft'; continue; }
      const bl = conflicts(occ, r.seq, go);
      if (opts.debug) { const runs = []; r.seq.forEach(x => { if (runs.length && runs[runs.length - 1][0] === x.d) runs[runs.length - 1][1]++; else runs.push([x.d, 1]); }); opts.debug.push(it.c.id + ' soft ' + runs.map(([d, n]) => 'ENWS'[d] + n).join(' ') + ' cost ' + r.cost.toFixed(1) + ' rips ' + [...bl].join('+')); }
      r.seq.forEach(c => { const os = occ.get(c.q); if (os && os.some(o => o.path && bl.has(o.circ))) hist[c.q] += 1.0; });
      bl.forEach(id => { const b = byId.get(id); if (!b || !b.c.seq) return; occUnmark(occ, b.c.seq, id); unshadow(b); b.c.seq = null; b.rip++; if (b.rip >= 5) locked.add(id); queue.push(b); });
      commit(it, r); it.rip++; if (it.rip >= 5) locked.add(it.c.id);
      (res.rip = res.rip || []).push(it.c.id + '>' + [...bl].join('+'));
    }
    if (!PROTO && !opts.noUncross) uncross();
    /* ★ B56-1 · 2.3-band, 5-nuqson (ikki marta kesishish). Juftlar ketma-ket tortiladi: oldingisi joy olib qo'ygach keyingisi uni kesib,
       yana qaytib kesadi (masalan, eshik oldidagi «zina»da chapdagi juft pastroqdan buriladi). Endi hammasi tortilgach: o'zaro ≥ 2 marta
       kesishgan juftlardan biri olib tashlanib, ikkinchisini kesish qimmat (har katagi +1, ya'ni 1 m aylanish) bilan qayta tortiladi;
       qavat bo'yicha ikki marta kesishishlar soni kamaysa va yo'l ≤ 1,3 marta uzaymasa — qabul, aks holda eski yo'l qaytadi. */
    function uncross() {
      const R = items.filter(it => it.c.seq), ix = new Map(R.map((it, k) => [it, k]));
      const lv = seq => { const mp = new Map(); seq.forEach((c, k) => mp.set(c.q, k + 1 < seq.length && seq[k + 1].d !== c.d ? 3 : (c.d & 1 ? 2 : 1))); return mp; };
      const twice = (A, B) => { if (A.size > B.size) { const t = A; A = B; B = t; } let n = 0; A.forEach((ax, q) => { const bx = B.get(q); if (bx && ((ax === 1 && bx === 2) || (ax === 2 && bx === 1))) n++; }); return n; };
      const M = R.map(it => lv(it.c.seq)), K = R.map(() => new Uint16Array(R.length));
      for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) K[a][b] = K[b][a] = twice(M[a], M[b]);
      const total = () => { let n = 0; for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) if (K[a][b] >= 2) n++; return n; };
      const setRow = (x, mp) => { M[x] = mp; for (let b = 0; b < R.length; b++) if (b !== x) K[x][b] = K[b][x] = twice(mp, M[b]); };
      for (let pass = 0; pass < 4; pass++) {
        let best = total(); if (!best) break; let better = false;
        const bad = []; for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) if (K[a][b] >= 2) bad.push([R[a], R[b]]);
        for (const [A, B] of bad) for (const X of [B, A]) {
          const Y = X === A ? B : A, xi = ix.get(X), yi = ix.get(Y); if (K[xi][yi] < 2) continue;
          const old = X.c.seq, oldM = M[xi], pen = new Map();
          Y.c.seq.forEach(c => pen.set(c.q, 1.0));
          occUnmark(occ, old, X.c.id); unshadow(X); X.c.seq = null;
          const r = astar(G, startOf(X), new Map([[X.c.t.q, [X.c.t.d]]]), Object.assign(goOf(X), { pen }));
          if (r && r.seq.length <= old.length * 1.3 + 3) {
            commit(X, r); setRow(xi, lv(r.seq)); const n = total();
            if (n < best) { best = n; better = true; (res.uncross = res.uncross || []).push(X.c.id + '×' + Y.c.id); break; }
            occUnmark(occ, r.seq, X.c.id); unshadow(X); X.c.seq = null;
          }
          commit(X, { seq: old }); setRow(xi, oldM);
        }
        if (!better) break;
      }
    }
    items.forEach(it => {
      if (it.c.seq) { if (it.same) (res.same = res.same || []).push(it.c.id); return; }
      res.failed.push(it.c.id);
      const fp = it.P.fan.pairs[it.k], t = it.c.t;
      if (opts.diag && !it.bad) {   // tashxis: bo'sh to'rda / faqat qattiq band joylar bilan yetib boradimi
        const goals = new Map([[t.q, [t.d]]]), base = goOf(it), hardOnly = new Map(); occ.forEach((os, q) => { const h = os.filter(o => o.hard || o.fixed); if (h.length) hardOnly.set(q, h); });
        it.diag = { empty: !!astar(G, startOf(it), goals, Object.assign({}, base, { occ: new Map(), line: null })), hard: !!astar(G, startOf(it), goals, Object.assign({}, base, { occ: hardOnly })), hardNoLine: !!astar(G, startOf(it), goals, Object.assign({}, base, { occ: hardOnly, line: null })) };
      }
      (res.why = res.why || []).push(it.bad ? { id: it.c.id, target: 'bad', M: t.M, out: t.out } : { id: it.c.id, fail: it.fail || 'budget', gate: fp.q, goal: t.q, goalKind: G.kind[t.q], goalOcc: (occ.get(t.q) || []).map(o => o.circ || o.man), diag: it.diag });
    });
    plan.forEach(P => P.circs.forEach((c, k) => { if (!c.seq) return; const rr = buildPair(m, G, P, c, k + 1); if (rr) res.runs.push(...rr); else res.failed.push(c.id); }));
    res.grid = G; res.plan = plan;
    return res;
  }
  /* juft markaz chizig'i → ikki truba (borish o'ngda), yelpig'ich va oxiri bilan */
  function buildPair(m, G, P, c, i) {
    const t = c.t, zX = HM.XPS_Z;
    let C = seqLine(G, c.seq);
    C[0] = [c.fp.gate[0], c.fp.gate[1]];
    if (C.length >= 3) { const ax0 = Math.abs(C[1][0] - C[0][0]) >= Math.abs(C[1][1] - C[0][1]) ? 0 : 1; C[1] = C[1].slice(); C[1][1 - ax0] = C[0][1 - ax0]; }   // darvoza ε siljishi birinchi burilishgacha
    const lat = [-t.h[1], t.h[0]];
    if (t.lateral) C.push([t.LP[0], t.LP[1]]);   // yondan: port chizig'igacha, keyin portlarga tik
    const O = t.Mc || t.M;
    if (!t.lateral) {   // oxirgi to'g'ri kesma manzil o'qiga suriladi (yon siljish ≤ 5 sm; oldingi kesma uzayadi yoki qisqaradi)
      const n = C.length, Q = C[n - 1], dl = (O[0] - Q[0]) * lat[0] + (O[1] - Q[1]) * lat[1];
      if (Math.abs(dl) > 1e-6) { C[n - 1] = [Q[0] + lat[0] * dl, Q[1] + lat[1] * dl]; if (n >= 2) { const Pq = C[n - 2]; C[n - 2] = [Pq[0] + lat[0] * dl, Pq[1] + lat[1] * dl]; } }
    }
    C.push([O[0], O[1]]); C = HG.clean(C.map(p => [r4(p[0]), r4(p[1])]), 1e-7);
    const right = HG.offsetPolyline(C, -HP), left = HG.offsetPolyline(C, HP);
    if (c.kind === 'loop') {   // o'ng truba qaysi uchga to'g'ri kelsa — o'sha kirish (borish); kontur yo'nalishi shunga moslanadi
      const l = c.loop, sideOf = p => (p[0] - t.M[0]) * lat[0] + (p[1] - t.M[1]) * lat[1];
      if (sideOf(l.entry) > sideOf(l.exit)) { l.path = l.path.slice().reverse(); const e = l.entry; l.entry = l.exit; l.exit = e; if (l.sLen) l.sLen = r4(HG.plen2(l.path) - l.sLen); HM.regenPorts(m, l); }   // borish qismi endi yo'lning oxirida
    }
    const fin = (line, role) => {
      const L = line.slice(0, -1);
      if (c.kind === 'rad') { const pt = role === 's' ? t.ps : t.pr; L.push([pt[0], pt[1]]); return { pts: L, end: pt }; }
      // borish — o'z chizig'ida to'g'ri kirishga; qaytish — (b − 50 mm) ga 45° qiya bilan to'g'ri chiqishgacha (ko'tarilish qiyaning uchida:
      // qiya ≈ 0,21 m ≥ 33 + 80 mm, B2)
      const E = role === 's' ? c.loop.entry : c.loop.exit;
      if (role === 's') { L.push([E[0], E[1]]); return { pts: L, end: [E[0], E[1], HM.SCREED_Z] }; }
      const lam = Math.max(0, t.b - 2 * HP), P1 = [E[0] - t.h[0] * lam - lat[0] * lam, E[1] - t.h[1] * lam - lat[1] * lam];
      if (lam > 1e-4) L.push(P1); L.push([E[0], E[1]]); return { pts: L, end: [E[0], E[1], HM.SCREED_Z] };
    };
    const S = fin(right, 's'), R = fin(left, 'r');
    const mk = (fan, mid) => fan.concat(mid.pts.slice(1).map(p => [r4(p[0]), r4(p[1]), zX]));
    const sp = mk(c.fp.s, S); sp.push([r4(S.end[0]), r4(S.end[1]), r4(S.end[2])]);
    const rp = mk(c.fp.r, R); rp.push([r4(R.end[0]), r4(R.end[1]), r4(R.end[2])]);
    // yelpig'ich chegarasi (chiqishdan 0,24 m): kollektordan to'g'ri ketgan truba shu yerda nuqta oladi — yelpig'ichda qo'shni truba 25 mm
    // da, undan keyin ≥ 30 mm (C4 kesmaning o'rtasiga qaraydi)
    const tie = Q => {
      const o = Q[0];
      for (let k = 2; k < Q.length; k++) {
        const a = Q[k - 1], b = Q[k]; if (Math.abs(a[2] - zX) > 1e-6 || Math.abs(b[2] - zX) > 1e-6) continue;
        const da = Math.hypot(a[0] - o[0], a[1] - o[1]), db = Math.hypot(b[0] - o[0], b[1] - o[1]);
        if (db <= 0.3) continue; if (da >= 0.24) break;
        const v = [b[0] - a[0], b[1] - a[1]], w = [a[0] - o[0], a[1] - o[1]], A = v[0] * v[0] + v[1] * v[1], B = 2 * (v[0] * w[0] + v[1] * w[1]), C = w[0] * w[0] + w[1] * w[1] - 0.24 * 0.24;
        const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A), L = Math.sqrt(A);
        if (t * L >= 0.04 && (1 - t) * L >= 0.04) Q.splice(k, 0, [r4(a[0] + v[0] * t), r4(a[1] + v[1] * t), zX]);   // qo'shni uchidan ≥ 40 mm (B4)
        break;
      }
      return Q;
    };
    const man = P.man, lid = man.level;
    const sys = (m.systems.find(x => x.kind === (c.kind === 'loop' ? 'ufh' : 'rad') && x.level === lid) || {}).id;
    const pre = c.kind === 'loop' ? 'LEAD-' : 'P-', mat = c.kind === 'loop' ? (HM.get(m, c.loop.zone).pipe || 'PEX-AL-PEX') : 'Metallopolimer';
    return [
      { id: pre + c.id + '-s', system: sys, role: 'supply', from: man.id + '.o' + i + '.s', to: c.id + '.s', material: mat, size: '16×2', points: tie(HG.clean(sp, 1e-7)), laying: 'xps', level: lid, auto: 'trassa', center: C },   // ★ B56-1: center — juft o'q chizig'i (platformaga hop.path / K.leads)
      { id: pre + c.id + '-r', system: sys, role: 'return', from: c.id + '.r', to: man.id + '.o' + i + '.r', material: mat, size: '16×2', points: tie(HG.clean(rp, 1e-7)).reverse(), laying: 'xps', level: lid, auto: 'trassa' }
    ];
  }

  /* ★ B64 · podvodka to'ri: gofra (TOP_D) bilan ikki truba tegib — juft katagi 2·TOP_D; burilishlar orasi ≥ 0,25 m; devordan ≥ 0,10 m (truba o'qi) */
  const TOP_D = 0.025, B64_GRID = { gp: 2 * TOP_D, hp: TOP_D / 2, runMin: Math.ceil(0.25 / (2 * TOP_D) - 1e-9), wallNear: 0.10 + TOP_D / 2 };
  const b64 = fn => withGrid(B64_GRID, fn);
  const manHalfU = (m, mx, nFallback, physOnly) => {
    const zMem = mx ? (m.ufhZones || []).reduce((s, z) => s + ((z.manifoldK || z.manifold) === mx.id ? Math.max(1, Math.round(z.loopsN || 1)) : 0), 0) : 0;
    const nM = Math.max(2, (mx && mx.members && mx.members.length) || 0, zMem || nFallback || 4);
    return Math.max(physOnly ? 0.24 : 0.445, (nM * 0.05) / 2 + 0.06);
  };

  /* ★ B64-5 · GalfDesign / Revit MEP uslubidagi pog'onali xona to'qilishi (0 ichki kesishish):
     ko'p konturli (va 1 konturli) to'g'ri to'rtburchak zonalarda tashqi konturlarning u = 0..2m·b isitish chiziqlari
     devor bo'ylab to'g'ridan-to'g'ri to'p (B) qatorlariga tushadi; kollektor joylashgan xonalarda shkaf oldi va yon cho'ntak toza aylanib o'tiladi. */
  function b64ZoneWeave(m, zone, B, BR, opts) {
    opts = opts || {};
    if (PROTO || !B || !BR || !B.seq || !B.seq.length || opts.codes) return null;
    const lid = HM.levelOf(m, zone);
    const { pieces, obstacles, joints } = zonePieces(m, zone);
    const hasHardObs = obstacles.some(ob => !(m.obstacles || []).some(mo => {
      if (mo.kind !== 'b64yo' || HM.levelOf(m, mo) !== lid || mo.zoneId !== zone.id) return false;
      const mb = HG.bbox(mo.polygon);
      return Math.abs(mb[0] - ob[0]) < 0.15 && Math.abs(mb[1] - ob[1]) < 0.15 && Math.abs(mb[2] - ob[2]) < 0.15 && Math.abs(mb[3] - ob[3]) < 0.15;
    }));
    const useP = pieces.length === 1 && !hasHardObs ? HG.cleanPoly(pieces[0].poly, 1e-9) : null;
    if (!useP) return null;
    const zp = useP, rc = HG.asRect(zp);
    if (!rc) return null;
    const jsegsW = [];
    if (joints.length) joints.forEach(jb => jsegsW.push(jb));
    const k = Math.max(1, Math.round(opts.n || 1)), p = zone.pitch || 0.2, d = TOP_D;
    const EW = r4(Math.max(0, DEVOR_E - (+zone.wallGap || 0)));
    const room = HM.get(m, zone.room);
    const homeMan = room ? m.manifolds.find(x => {
      if (x.level !== lid || x.kind !== 'ufh') return false;
      if (HG.pip(x.pos, room.polygon)) return true;
      const Fx = HM.manFrame(x);
      return HG.pip([Fx.o[0] + Fx.n[0] * 0.12, Fx.o[1] + Fx.n[1] * 0.12], room.polygon);
    }) : null;

    const snapUV0 = (P, q0, toUV, toW) => {
      if (!P || P.length < 2) return P;
      const [u1, v1] = toUV(P[1]), [un, vn] = toUV(q0);
      if (Math.abs(un - u1) < 1e-4 || Math.abs(vn - v1) < 1e-4) { P[0] = q0; return P; }
      const [u0, v0] = toUV(P[0]);
      if (Math.abs(un - u0) < 1e-4 || Math.abs(vn - v0) < 1e-4) return [q0].concat(P);
      if (toW) {
        if (Math.abs(v1 - v0) < 1e-4) P[0] = toW(un, v0);
        else if (Math.abs(u1 - u0) < 1e-4) P[0] = toW(u0, vn);
      }
      return [q0].concat(P);
    };
    const snapUVN = (P, qN, toUV, toW) => {
      if (!P || P.length < 2) return P;
      const n = P.length, [u1, v1] = toUV(P[n - 2]), [un, vn] = toUV(qN);
      if (Math.abs(un - u1) < 1e-4 || Math.abs(vn - v1) < 1e-4) { P[n - 1] = qN; return P; }
      const [u0, v0] = toUV(P[n - 1]);
      if (Math.abs(un - u0) < 1e-4 || Math.abs(vn - v0) < 1e-4) return P.concat([qN]);
      if (toW) {
        if (Math.abs(v1 - v0) < 1e-4) P[n - 1] = toW(un, v0);
        else if (Math.abs(u1 - u0) < 1e-4) P[n - 1] = toW(u0, vn);
      }
      return P.concat([qN]);
    };
    const orthoUV = (P, toUV, toW) => {
      if (!P || P.length < 2) return P;
      const out = [P[0]];
      for (let i = 1; i < P.length; i++) {
        const a = out[out.length - 1], b2 = P[i];
        const [ua, va] = toUV(a), [ub, vb] = toUV(b2);
        if (Math.abs(ub - ua) > 5e-4 && Math.abs(vb - va) > 5e-4) {
          if (i + 1 < P.length) {
            const [uc, vc] = toUV(P[i + 1]);
            if (Math.abs(vc - vb) < 5e-4) { out.push(toW(ua, vb), b2); continue; }
            if (Math.abs(uc - ub) < 5e-4) { out.push(toW(ub, va), b2); continue; }
          }
          out.push(Math.abs(ub - ua) >= Math.abs(vb - va) ? toW(ub, va) : toW(ua, vb));
        }
        out.push(b2);
      }
      return HG.clean(out, 1e-7);
    };
    const G = BR.G, dot = (a, c) => a[0] * c[0] + a[1] * c[1];
    const cline = seq => { const P = [G.center(seq[0].q)]; for (let i = 1; i < seq.length; i++) if (seq[i].d !== seq[i - 1].d) P.push(G.center(seq[i - 1].q)); P.push(G.center(seq[seq.length - 1].q)); return HG.clean(P, 1e-9); };
    let line = cline(B.seq); if (line.length < 2) { const c = line[0], de0 = B.seq[0].d; line = [[c[0] - DX[de0] * 0.05, c[1] - DY[de0] * 0.05], c]; }
    const manObj = HM.get(m, B.man); if (!manObj) return null;
    const Fm = HM.manFrame(manObj);
    { const g0 = line[0], lnG = dot([g0[0] - Fm.o[0], g0[1] - Fm.o[1]], Fm.n), V0 = [g0[0] - Fm.n[0] * (lnG - 0.03), g0[1] - Fm.n[1] * (lnG - 0.03)];
      const v1 = [line[1][0] - g0[0], line[1][1] - g0[1]]; if (Math.abs(v1[0] * Fm.n[1] - v1[1] * Fm.n[0]) < 1e-9 && dot(v1, Fm.n) > 0) line[0] = V0; else line.unshift(V0); }
    const E = line[line.length - 1], Lprev = line[line.length - 2], de = B.seq[B.seq.length - 1].d, D = [DX[de], DY[de]], Lf = [-D[1], D[0]];
    const WP = m.walls.filter(w => w.level === lid).map(w => HG.wallPoly(w));
    const extW = m.walls.filter(w => w.level === lid && w.kind === 'ext');
    const otherBands = [];
    BR.bundles.forEach(B2 => {
      if (B2 === B) return;
      let l2 = cline(B2.seq); if (l2.length < 2) { const c2 = l2[0], d02 = B2.seq[0].d; l2 = [[c2[0] - DX[d02] * 0.05, c2[1] - DY[d02] * 0.05], c2]; }
      const m2 = HM.get(m, B2.man);
      if (m2) {
        const Fm2 = HM.manFrame(m2), g02 = l2[0], lnG2 = dot([g02[0] - Fm2.o[0], g02[1] - Fm2.o[1]], Fm2.n);
        const V02 = [g02[0] - Fm2.n[0] * (lnG2 - 0.03), g02[1] - Fm2.n[1] * (lnG2 - 0.03)];
        const v12 = [l2[1][0] - g02[0], l2[1][1] - g02[1]];
        if (Math.abs(v12[0] * Fm2.n[1] - v12[1] * Fm2.n[0]) < 1e-9 && dot(v12, Fm2.n) > 0) l2[0] = V02; else l2.unshift(V02);
      }
      const z2 = HM.get(m, B2.zone), k2 = Math.max(1, Math.round((z2 && z2.loopsN) || 1));
      const hw2 = Math.max(0, (k2 - 0.5) * d);
      const sgns = hw2 > 1e-6 ? [-1, 0, 1] : [0];
      for (const sgn of sgns) {
        const o2 = sgn ? HG.offsetPolyline(l2, sgn * hw2) : l2;
        for (let i = 1; i < o2.length; i++) otherBands.push({ a: o2[i - 1], b: o2[i] });
      }
    });

    const sd = (a, c, e, f) => crossPt(a, c, e, f) ? 0 : Math.min(HG.distPtSeg(a, e, f), HG.distPtSeg(c, e, f), HG.distPtSeg(e, a, c), HG.distPtSeg(f, a, c));
    const wallLeadOk = P2 => {
      let acc = 0;
      for (let i = 1; i < P2.length; i++) {
        const a = P2[i - 1], q = P2[i], L = HG.d2(a, q); if (L < 1e-6) continue;
        for (const w of extW) if (HG.segInt(a, q, w.a, w.b, -1e-6)) return false;
        const checkOB = line.length === 2 ? (i >= 2 || acc > 0.05) : (i >= P2.length - 2 && acc + L > 0.25);
        if (checkOB) {
          for (const ob of otherBands) if (sd(a, q, ob.a, ob.b) < d - 1e-3) return false;
        }
        const n2 = Math.max(1, Math.ceil(L / 0.04)), ux = (q[0] - a[0]) / L, uy = (q[1] - a[1]) / L;
        for (let t = 0; t <= n2; t++) {
          if (acc + L * t / n2 < 0.3) continue;
          const x = [a[0] + (q[0] - a[0]) * t / n2, a[1] + (q[1] - a[1]) * t / n2];
          if (WP.some(Wp => HG.pip(x, Wp))) continue;
          let dw = Infinity, par = false;
          for (let wi = 0; wi < WP.length; wi++) { const Wp = WP[wi]; for (let s = 0; s < Wp.length; s++) { const p0 = Wp[s], p1 = Wp[(s + 1) % Wp.length], dd = HG.distPtSeg(x, p0, p1); if (dd < dw) { dw = dd; const el = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; par = Math.abs(ux * (p1[1] - p0[1]) / el - uy * (p1[0] - p0[0]) / el) < 0.1; } } }
          if (par && dw < 0.1 + d / 2 - 0.002) return false;
        }
        acc += L;
      }
      return true;
    };
    const egilOk = Q2 => {
      const tg = idx => { if (idx <= 0 || idx >= Q2.length - 1) return 0; const a = [Q2[idx][0] - Q2[idx - 1][0], Q2[idx][1] - Q2[idx - 1][1]], c = [Q2[idx + 1][0] - Q2[idx][0], Q2[idx + 1][1] - Q2[idx][1]], cs = (a[0] * c[0] + a[1] * c[1]) / (Math.hypot(...a) * Math.hypot(...c) || 1); return EGIL_R * Math.tan(Math.acos(Math.max(-1, Math.min(1, cs))) / 2); };
      for (let i = 0; i + 1 < Q2.length; i++) if (HG.d2(Q2[i], Q2[i + 1]) + 1e-3 < tg(i) + tg(i + 1)) return false;
      return true;
    };
    const tegibOk = Ps => {
      let okN = 0, totN = 0;
      for (let i = 0; i < Ps.length; i++) {
        const Q = Ps[i], Lt = HG.plen2(Q); let acc = 0;
        for (let s = 1; s < Q.length; s++) {
          const a = Q[s - 1], q = Q[s], L = HG.d2(a, q), n2 = Math.max(1, Math.ceil(L / 0.05));
          for (let t = 0; t < n2; t++) {
            const pos = acc + L * (t + 0.5) / n2; if (pos < 0.6 || pos > Lt - 0.6) continue;
            const x = [a[0] + (q[0] - a[0]) * (t + 0.5) / n2, a[1] + (q[1] - a[1]) * (t + 0.5) / n2];
            let mn = Infinity;
            for (let j = 0; j < Ps.length; j++) if (j !== i) for (let u = 1; u < Ps[j].length; u++) mn = Math.min(mn, HG.distPtSeg(x, Ps[j][u - 1], Ps[j][u]));
            totN++; if (mn <= d + 0.001) okN++;
          }
          acc += L;
        }
      }
      return totN === 0 || okN / totN >= 0.99;
    };
    const qoplamaCheck = loops => {
      const T = 0.05, rPoly = (room && !zone.partial) ? room.polygon : zp, dGap = (room && !zone.partial) ? 0.1 - 1e-6 : -1e-6, bb = HG.bbox(rPoly), mans = m.manifolds.filter(x => x.level === lid);
      let n = 0, bosh = 0, maxd = 0;
      const dPoly = pt => { let mn = Infinity; for (let i = 0; i < rPoly.length; i++) mn = Math.min(mn, HG.distPtSeg(pt, rPoly[i], rPoly[(i + 1) % rPoly.length])); return mn; };
      for (let y = bb[1] + T / 2; y < bb[3]; y += T) for (let x = bb[0] + T / 2; x < bb[2]; x += T) {
        const pt = [x, y];
        if (!HG.pip(pt, rPoly) || dPoly(pt) < dGap) continue;
        if (mans.some(km => { const Fk = HM.manFrame(km), w = [pt[0] - Fk.o[0], pt[1] - Fk.o[1]], um = w[0] * Fk.u[0] + w[1] * Fk.u[1], nm = w[0] * Fk.n[0] + w[1] * Fk.n[1]; return Math.abs(um) <= 0.45 && nm > -0.3 && nm < 0.6; })) continue;
        n++; let dm = Infinity;
        for (const l of loops) for (let i = 1; i < l.path.length; i++) dm = Math.min(dm, HG.distPtSeg(pt, l.path[i - 1], l.path[i]));
        if (dm > p / 2 + 0.01) bosh++;
        if (dm > maxd) maxd = dm;
      }
      return { boshPct: n ? 100 * bosh / n : 0, maxd: maxd / p };
    };

    const frames = {
      W: { U: rc.x1 - rc.x0, V: rc.y1 - rc.y0, dirU: [1, 0], dirV: [0, 1], outW: [-1, 0], toW: (u, v) => [rc.x0 + u, rc.y0 + v], toUV: pt => [pt[0] - rc.x0, pt[1] - rc.y0] },
      E: { U: rc.x1 - rc.x0, V: rc.y1 - rc.y0, dirU: [-1, 0], dirV: [0, 1], outW: [1, 0], toW: (u, v) => [rc.x1 - u, rc.y0 + v], toUV: pt => [rc.x1 - pt[0], pt[1] - rc.y0] },
      S: { U: rc.y1 - rc.y0, V: rc.x1 - rc.x0, dirU: [0, 1], dirV: [1, 0], outW: [0, -1], toW: (u, v) => [rc.x0 + v, rc.y0 + u], toUV: pt => [pt[1] - rc.y0, pt[0] - rc.x0] },
      N: { U: rc.y1 - rc.y0, V: rc.x1 - rc.x0, dirU: [0, -1], dirV: [1, 0], outW: [0, 1], toW: (u, v) => [rc.x0 + v, rc.y1 - u], toUV: pt => [rc.y1 - pt[1], pt[0] - rc.x0] }
    };

    const ezSpecW = edgeZoneSpec(m, zone, zp, p);
    const makeRectSpiral = (W, u0, u1, v0, v1, vOpen, vFar, b, wide) => {
      if (u1 - u0 < 2 * R_LOOP + 1e-4 || v1 - v0 < 2 * R_LOOP + 1e-4) return null;
      const pA = W.toW(u0, v0), pB = W.toW(u1, v1);
      const bb = [Math.min(pA[0], pB[0]), Math.min(pA[1], pB[1]), Math.max(pA[0], pB[0]), Math.max(pA[1], pB[1])];
      const polyW = HG.rectPoly(bb[0], bb[1], bb[2], bb[3]);
      const tOpen = W.toW(u0, vOpen), tFar = W.toW(u0, vFar);
      let chosen = null;
      for (const code of CODES) {
        const F = frameFor(bb, code), qO = F.bw([F.W, F.H]), qF = F.bw([0, F.H]);
        if (HG.d2(qO, tOpen) < 1e-5 && HG.d2(qF, tFar) < 1e-5) { chosen = { code, F }; break; }
      }
      if (!chosen) return null;
      const cp = polyW.map(chosen.F.fw), cpw = HG.sarea(cp) < 0 ? cp.slice().reverse() : cp;
      const sp = spiralCanon(cpw, b, 0, null, wide, true, null, ezSpecW ? Object.assign({}, ezSpecW, { bw: chosen.F.bw }) : null);
      if (!sp) return null;
      const path = sp.path.map(chosen.F.bw).map(q => [r4(q[0]), r4(q[1])]);
      return { sp, path, code: chosen.code };
    };

    const makeSideOpenSpiral = (W, u0, u1, v0, v1, vSide, b, wide) => {
      if (u1 - u0 < 2 * R_LOOP + 1e-4 || v1 - v0 < 2 * R_LOOP + 1e-4) return null;
      const pA = W.toW(u0, v0), pB = W.toW(u1, v1);
      const bb = [Math.min(pA[0], pB[0]), Math.min(pA[1], pB[1]), Math.max(pA[0], pB[0]), Math.max(pA[1], pB[1])];
      const polyW = HG.rectPoly(bb[0], bb[1], bb[2], bb[3]);
      const tOpen = W.toW(u0, vSide), tFar = W.toW(u1, vSide);
      let chosen = null;
      for (const code of CODES) {
        const F = frameFor(bb, code), qO = F.bw([F.W, F.H]), qF = F.bw([0, F.H]);
        if (HG.d2(qO, tOpen) < 1e-5 && HG.d2(qF, tFar) < 1e-5) { chosen = { code, F }; break; }
      }
      if (!chosen) return null;
      const cp = polyW.map(chosen.F.fw), cpw = HG.sarea(cp) < 0 ? cp.slice().reverse() : cp;
      const sp = spiralCanon(cpw, b, 0, null, wide, true, null, ezSpecW ? Object.assign({}, ezSpecW, { bw: chosen.F.bw }) : null);
      if (!sp) return null;
      const path = sp.path.map(chosen.F.bw).map(q => [r4(q[0]), r4(q[1])]);
      return { sp, path, code: chosen.code };
    };

    const makeLSpiral = (W, polyUV, pTopL, pTopR, b, wide) => {
      const polyW = polyUV.map(q => W.toW(q[0], q[1]));
      const bb = HG.bbox(polyW);
      if (bb[2] - bb[0] < 2 * R_LOOP + 1e-4 || bb[3] - bb[1] < 2 * R_LOOP + 1e-4) return null;
      const tFar = W.toW(pTopL[0], pTopL[1]), tOpen = W.toW(pTopR[0], pTopR[1]);
      let chosen = null;
      for (const code of CODES) {
        const F = frameFor(bb, code), qO = F.bw([F.W, F.H]), qF = F.bw([0, F.H]);
        if (HG.d2(qO, tOpen) < 1e-5 && HG.d2(qF, tFar) < 1e-5) { chosen = { code, F }; break; }
      }
      if (!chosen) return null;
      const cp = HG.cleanPoly(polyW.map(chosen.F.fw), 1e-7), cpw = HG.sarea(cp) < 0 ? cp.slice().reverse() : cp;
      const sp = spiralCanon(cpw, b, 0, null, wide, true);
      if (!sp) return null;
      const path = sp.path.map(chosen.F.bw).map(q => [r4(q[0]), r4(q[1])]);
      return { sp, path, code: chosen.code, polyW };
    };

    const buildBounds = (V, wts, sPin, vPin) => {
      if (sPin != null && sPin > 0 && sPin < k) {
        const ws0 = wts.slice(0, sPin).reduce((a, x) => a + x, 0), ws1 = wts.slice(sPin).reduce((a, x) => a + x, 0);
        const bds = [0]; let a0 = 0, a1 = 0;
        for (let i = 0; i < sPin - 1; i++) { a0 += wts[i] / ws0; bds.push(r4(vPin * a0)); }
        bds.push(r4(vPin));
        for (let i = sPin; i < k - 1; i++) { a1 += wts[i] / ws1; bds.push(r4(vPin + (V - vPin) * a1)); }
        bds.push(V);
        return bds;
      }
      const ws = wts.reduce((a, x) => a + x, 0), bds = [0]; let acc = 0;
      for (let i = 0; i < k - 1; i++) { acc += wts[i] / ws; bds.push(r4(V * acc)); }
      bds.push(V);
      return bds;
    };

    const totMem = Math.max(k, (manObj.members && manObj.members.length) || 0, BR.bundles.filter(b2 => b2.man === manObj.id).reduce((s, b2) => {
      const z2 = HM.get(m, b2.zone);
      return s + Math.max(1, Math.round((z2 && z2.loopsN) || 1));
    }, 0));
    const minManLn = line.length === 2 ? (0.05 + qiyaH(Math.min(0.45, totMem * 0.6 * d)) + totMem * 0.014) : 0.12;

    const manBoxesW = m.manifolds.filter(x => x.level === lid && x.kind === 'ufh').map(mx => {
      const Fk = HM.manFrame(mx), hU = manHalfU(m, mx) + 0.006;
      return [[-hU, -0.106], [hU, -0.106], [hU, 0.306], [-hU, 0.306]].map(([lu, ln]) => [Fk.o[0] + Fk.u[0] * lu + Fk.n[0] * ln, Fk.o[1] + Fk.u[1] * lu + Fk.n[1] * ln]);
    });
    const hitBoxW = (path, bx) => path.some(q => HG.pip(q, bx)) || path.some((q, idx) => idx > 0 && [0, 1, 2, 3].some(s => HG.segInt(path[idx - 1], q, bx[s], bx[(s + 1) % 4], -1e-6)));

    const validateAll = (loops, leadSpec, b) => {
      const no = () => null;
      const allLeads = [];
      for (let i = 0; i < loops.length; i++) {
        const l = loops[i], sp = l._sp;
        l.path = HG.clean(orthoUV(l.path, frames.W.toUV, frames.W.toW).map(q => [r4(q[0]), r4(q[1])]), 1e-7);
        l.entry = l.path[0].slice(); l.exit = l.path[l.path.length - 1].slice();
        if (selfCheck(l.path, p, null, sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * sp.gMin / p) : 0.85)) return no('selfCheck_' + i);
        if (l.path.some(q => !HG.pip(q, zp) && !onPoly(q, zp))) return no('outZp_' + i);
        if (jsegsW.length) for (let a = 1; a < l.path.length; a++) for (const [ja, jb] of jsegsW) if (crossPt(l.path[a - 1], l.path[a], ja, jb)) return no('joint_' + i);
        for (const bx of manBoxesW) if (hitBoxW(l.path, bx)) return no('manBox_' + i);
        for (let j = 0; j < i; j++) {
          for (let a = 1; a < l.path.length; a++) for (let c = 1; c < loops[j].path.length; c++) {
            const stub = a === 1 || a === l.path.length - 1 || c === 1 || c === loops[j].path.length - 1;
            const minSep = stub ? d - 1e-4 : 0.45 * b - 1e-4;
            if (sd(l.path[a - 1], l.path[a], loops[j].path[c - 1], loops[j].path[c]) < minSep) return no('loop×loop_' + i + '_' + j);
          }
        }
        const ls = leadSpec[i];
        ls.ptsS = HG.clean(ls.ptsS.map(q => [r4(q[0]), r4(q[1])]), 1e-7);
        ls.ptsR = HG.clean(ls.ptsR.map(q => [r4(q[0]), r4(q[1])]), 1e-7);
        if (HG.d2(ls.ptsS[ls.ptsS.length - 1], l.entry) > 1e-3 || HG.d2(ls.ptsR[ls.ptsR.length - 1], l.exit) > 1e-3) return no('weld_' + i);
        for (const pts of [ls.ptsS, ls.ptsR]) {
          if (pts.length < 2) return no('ptsLen_' + i);
          if (!egilOk(pts)) return no('egil_' + i);
          if (!wallLeadOk(pts)) return no('wallLead_' + i);
          const ln1 = dot([pts[1][0] - Fm.o[0], pts[1][1] - Fm.o[1]], Fm.n);
          if (line.length === 2 && ln1 < minManLn) return no('minManLn_' + i + '_' + r4(ln1) + '<' + r4(minManLn));
          allLeads.push(pts);
        }
      }
      // LEAD × LEAD (kesishish 0 va ≥ TOP_D) hamda ownLead × ownLoop === 0
      for (let i = 0; i < allLeads.length; i++) {
        for (let j = i + 1; j < allLeads.length; j++) {
          for (let a = 1; a < allLeads[i].length; a++) for (let c = 1; c < allLeads[j].length; c++) {
            if (sd(allLeads[i][a - 1], allLeads[i][a], allLeads[j][c - 1], allLeads[j][c]) < d - 1e-4) return no('lead×lead_' + i + '_' + j);
          }
        }
        for (const l of loops) {
          for (let a = 1; a < allLeads[i].length; a++) for (let c = 1; c < l.path.length; c++) {
            const p0 = allLeads[i][a - 1], p1 = allLeads[i][a], q0 = l.path[c - 1], q1 = l.path[c];
            if (HG.d2(p1, q0) < 1e-4 || HG.d2(p1, q1) < 1e-4) continue;
            if (crossPt(p0, p1, q0, q1)) return no('ownLead×Loop_' + i);
          }
        }
      }
      if (!tegibOk(allLeads)) return no('tegib');
      const qp = qoplamaCheck(loops);
      if ((homeMan ? qp.maxd > 6.0 : qp.maxd > 1.14) || qp.boshPct > 11.5) return no('qoplama_' + r4(qp.boshPct) + '_' + r4(qp.maxd));
      const totLens = loops.map((l, i) => HG.plen2(l.path) + HG.plen2(leadSpec[i].ptsS) + HG.plen2(leadSpec[i].ptsR));
      if (Math.max(...totLens) > 99.5) return no('Lmax_' + r4(Math.max(...totLens)));
      const avgL = totLens.reduce((a, x) => a + x, 0) / k, spread = Math.max(...totLens) - Math.min(...totLens);
      return { loops, leadSpec, qp, totLens, avgL, spread };
    };

    const cands = [];
    for (const wName of ['W', 'E', 'S', 'N']) {
      const W = frames[wName], [uE, vE] = W.toUV(E), [uPrev] = W.toUV(Lprev);
      const dU = dot(D, W.dirU), dV = dot(D, W.dirV);
      if (dU > 0.9 && uE <= (homeMan ? 1.2 : 0.45)) cands.push({ wName, W, mode: 'P', uE, vE, uPrev });
      if (Math.abs(dV) > 0.9 && k >= 1 && uE <= (homeMan ? 1.45 : 0.45)) {
        const wE = dV > 0 ? vE : W.V - vE;
        if (wE <= (homeMan ? 2.2 : 0.65)) cands.push({ wName, W, mode: 'V', dV: dV > 0 ? 1 : -1, uE, vE, wE });
      }
    }
    if (!cands.length) return null;

    const tryModeP = (C, sSplit, b, wide) => {
      const { W, vE, uPrev } = C, n2 = 2 * k, sgnLf = dot(Lf, W.dirV) >= 0 ? 1 : -1;
      const idxOfSlot = sl => sgnLf > 0 ? (n2 - 1 - sl) : sl;
      const offOfSlot = sl => ((n2 - 1) / 2 - idxOfSlot(sl)) * d;
      const vSlot = sl => vE + (sl - (k - 0.5)) * d;
      const mkLeadP = (sl, uTarget, vTarget) => {
        const L = HG.offsetPolyline(line, offOfSlot(sl)), vSl = vSlot(sl);
        const vT = vTarget != null ? vTarget : vSl, dv = Math.abs(vT - vSl);
        const prev = L[L.length - 2];
        if (dv < 1e-4) {
          const endPt = W.toW(uTarget, vSl);
          if (dot([endPt[0] - prev[0], endPt[1] - prev[1]], D) < (L.length > 2 ? EGIL_R + 0.005 : 0.06)) return null;
          L[L.length - 1] = endPt; return L;
        }
        const h = Math.max(qiyaH(dv), 0.08), uTurn = r4(uTarget - h - 0.04);
        const pTurn = W.toW(uTurn, vSl), pJog = W.toW(r4(uTarget - 0.04), vT), endPt = W.toW(uTarget, vT);
        if (dot([pTurn[0] - prev[0], pTurn[1] - prev[1]], D) < (L.length > 2 ? EGIL_R + 0.005 : 0.05)) return null;
        L[L.length - 1] = pTurn; L.push(pJog, endPt); return L;
      };
      // Home kollektor xonasida shkaf oldini (apron) hisobga olish
      let uApron = EW, manV = null;
      const hasEzW = !!(zone.edgeZone && (+zone.edgeZone.area > 0 || +zone.edgeZone.width > 0) && +zone.edgeZone.pitch > 0.04);
      if (homeMan) {
        const [uM, vM] = W.toUV(homeMan.pos), [uFm] = W.toUV(Fm.o);
        if (uM < 0.6) {
          manV = vM;
          const uBase = line.length === 2 ? Math.max(EW, r4(Math.ceil((Math.max(uPrev, uFm) + minManLn + EGIL_R + 0.015) / 0.01) * 0.01)) : EW;
          uApron = hasEzW ? uBase : Math.max(uBase, r4(uM + 0.33));
        }
      }
      const vSplit = (sSplit > 0 && sSplit < k) ? r4(vE + (2 * sSplit - k) * d) : null;
      if (vSplit != null && (vSplit < sSplit * 3.1 * b || W.V - vSplit < (k - sSplit) * 3.1 * b)) return null;

      const stepAroundMan = (path, uStart, uEnd) => {
        if (manV == null || path.length < 3) return path;
        let P = path.slice();
        if (uStart != null && uStart - EW >= 2 * R_LOOP - 1e-4) {
          const [u0p, v0] = W.toUV(P[0]), [u1p, v1] = W.toUV(P[1]);
          if (Math.abs(u0p - uStart) < 1e-3 && Math.abs(u1p - uStart) < 1e-3) {
            const duS = r4(Math.min(uStart - EW, Math.max(2 * R_LOOP, b))), uSt = r4(uStart - duS), uMidS = r4((uStart + EW) / 2);
            if (v1 > v0 + 1e-3) {
              const vPast = r4(Math.max(v0 + 2 * R_LOOP + 0.01, manV + 0.46));
              if (uStart - EW >= 1.85 * b && v1 - vPast >= 2 * b) {
                P = [P[0], W.toW(uStart, v1 - b), W.toW(uMidS, v1 - b), W.toW(uMidS, vPast), W.toW(EW, vPast), W.toW(EW, v1)].concat(P.slice(2));
              } else if (v1 - vPast >= 2 * R_LOOP + 0.01) {
                P = [P[0], W.toW(uStart, vPast), W.toW(uSt, vPast), W.toW(uSt, v1)].concat(P.slice(2));
              }
            } else if (v0 > v1 + 1e-3) {
              const vPast = r4(Math.min(v0 - 2 * R_LOOP - 0.01, manV - 0.46));
              if (uStart - EW >= 1.85 * b && vPast - v1 >= 2 * b) {
                P = [P[0], W.toW(uStart, v1 + b), W.toW(uMidS, v1 + b), W.toW(uMidS, vPast), W.toW(EW, vPast), W.toW(EW, v1)].concat(P.slice(2));
              } else if (vPast - v1 >= 2 * R_LOOP + 0.01) {
                P = [P[0], W.toW(uStart, vPast), W.toW(uSt, vPast), W.toW(uSt, v1)].concat(P.slice(2));
              }
            }
          }
        }
        if (uEnd != null && uEnd - EW >= 2 * R_LOOP - 1e-4 && P.length >= 3) {
          const nP = P.length, [uN2, vN2] = W.toUV(P[nP - 2]), [uN1, vN1] = W.toUV(P[nP - 1]);
          if (Math.abs(uN2 - uEnd) < 1e-3 && Math.abs(uN1 - uEnd) < 1e-3) {
            const duE = r4(Math.min(uEnd - EW, Math.max(2 * R_LOOP, b))), uEn = r4(uEnd - duE), uMidE = r4((uEnd + EW) / 2);
            if (vN1 > vN2 + 1e-3) {
              const vPast = r4(Math.min(vN1 - 2 * R_LOOP - 0.01, manV - 0.46));
              if (uEnd - EW >= 1.85 * b && vPast - vN2 >= 2 * b) {
                P = P.slice(0, nP - 2).concat([W.toW(EW, vN2), W.toW(EW, vPast), W.toW(uMidE, vPast), W.toW(uMidE, vN2 + b), W.toW(uEnd, vN2 + b), P[nP - 1]]);
              } else if (vPast - vN2 >= 2 * R_LOOP + 0.01) {
                P = P.slice(0, nP - 2).concat([W.toW(uEn, vN2), W.toW(uEn, vPast), W.toW(uEnd, vPast), P[nP - 1]]);
              }
            } else if (vN2 > vN1 + 1e-3) {
              const vPast = r4(Math.max(vN1 + 2 * R_LOOP + 0.01, manV + 0.46));
              if (uEnd - EW >= 1.85 * b && vN2 - vPast >= 2 * b) {
                P = P.slice(0, nP - 2).concat([W.toW(EW, vN2), W.toW(EW, vPast), W.toW(uMidE, vPast), W.toW(uMidE, vN2 - b), W.toW(uEnd, vN2 - b), P[nP - 1]]);
              } else if (vN2 - vPast >= 2 * R_LOOP + 0.01) {
                P = P.slice(0, nP - 2).concat([W.toW(uEn, vN2), W.toW(uEn, vPast), W.toW(uEnd, vPast), P[nP - 1]]);
              }
            }
          }
        }
        return P;
      };
      let wts = Array.from({ length: k }, () => 1), bestIt = null;
      for (let it = 0; it < (k > 1 ? 3 : 1); it++) {
        const bds = buildBounds(W.V, wts, sSplit, vSplit);
        if (k === 1) {
          const vS0 = vSlot(0), vS1 = vSlot(1);
          const tries1 = [];
          const uB1 = manV != null ? uApron : EW;
          const near0 = vS0 <= EW + 0.85 * b, nearV = W.V - EW - vS1 <= 0.85 * b;
          if (near0) tries1.push({ u0: Math.max(uB1, EW), wrap: 'c0_0' });
          if (nearV) tries1.push({ u0: Math.max(uB1, EW), wrap: 'c0_V' });
          if (!near0 && !nearV) {
            tries1.push({ u0: uB1 + b, wrap: vE <= W.V / 2 ? 'mid_V' : 'mid_0' });
            tries1.push({ u0: uB1 + b, wrap: vE <= W.V / 2 ? 'mid_0' : 'mid_V' });
            if (manV != null) {
              const uWide = r4(Math.max(uB1 + b, EW + 3 * b));
              tries1.push({ u0: uWide, wrap: vE <= W.V / 2 ? 'mid_V' : 'mid_0' });
              tries1.push({ u0: uWide, wrap: vE <= W.V / 2 ? 'mid_0' : 'mid_V' });
            }
          }
          tries1.push({ u0: Math.max(uB1, EW), wrap: 'c0_0' });
          tries1.push({ u0: Math.max(uB1, EW), wrap: 'c0_V' });
          for (const tr of tries1) {
            let R0 = null, uT0 = 0, uT1 = 0, slotS = 0, slotR = 1;
            if (tr.wrap === 'c0_0') {
              if (W.V - EW - vS1 < 1.3 * b) continue;
              R0 = makeRectSpiral(W, tr.u0, W.U - EW, EW, W.V - EW, EW, W.V - EW, b, wide);
              if (!R0) continue;
              const dr0 = R0.sp.seR || b;
              R0.path = snapUVN(snapUV0(R0.path, W.toW(tr.u0, vS1), W.toUV, W.toW), W.toW(tr.u0 + dr0, vS0), W.toUV, W.toW);
              R0.path = orthoUV(stepAroundMan(R0.path, tr.u0, null), W.toUV, W.toW);
              uT0 = tr.u0 + dr0; uT1 = tr.u0; slotS = 1; slotR = 0;
            } else if (tr.wrap === 'c0_V') {
              if (vS0 - EW < 1.3 * b) continue;
              R0 = makeRectSpiral(W, tr.u0, W.U - EW, EW, W.V - EW, W.V - EW, EW, b, wide);
              if (!R0) continue;
              const dr0 = R0.sp.seR || b;
              R0.path = snapUVN(snapUV0(R0.path, W.toW(tr.u0, vS0), W.toUV, W.toW), W.toW(tr.u0 + dr0, vS1), W.toUV, W.toW);
              R0.path = orthoUV(stepAroundMan(R0.path, tr.u0, null), W.toUV, W.toW);
              uT0 = tr.u0; uT1 = tr.u0 + dr0; slotS = 0; slotR = 1;
            } else if (tr.wrap === 'mid_V') {
              R0 = makeRectSpiral(W, tr.u0, W.U - EW, EW, W.V - EW, W.V - EW, EW, b, wide);
              if (!R0) continue;
              const dr0 = R0.sp.seR || b;
              R0.path = snapUVN(snapUV0(R0.path, W.toW(tr.u0, vS0), W.toUV, W.toW), W.toW(tr.u0 + dr0, W.V - EW), W.toUV, W.toW);
              R0.path.push(W.toW(tr.u0 - b, W.V - EW), W.toW(tr.u0 - b, vS1));
              R0.path = orthoUV(stepAroundMan(R0.path, tr.u0, tr.u0 - b), W.toUV, W.toW);
              uT0 = tr.u0; uT1 = tr.u0 - b; slotS = 0; slotR = 1;
            } else {
              R0 = makeRectSpiral(W, tr.u0, W.U - EW, EW, W.V - EW, EW, W.V - EW, b, wide);
              if (!R0) continue;
              const dr0 = R0.sp.seR || b;
              R0.path = snapUVN(snapUV0(R0.path, W.toW(tr.u0, vS1), W.toUV, W.toW), W.toW(tr.u0 + dr0, EW), W.toUV, W.toW);
              R0.path.push(W.toW(tr.u0 - b, EW), W.toW(tr.u0 - b, vS0));
              R0.path = orthoUV(stepAroundMan(R0.path, tr.u0, tr.u0 - b), W.toUV, W.toW);
              uT0 = tr.u0 - b; uT1 = tr.u0; slotS = 1; slotR = 0;
            }
            const pts0 = mkLeadP(0, uT0), pts1 = mkLeadP(1, uT1);
            if (!pts0 || !pts1) continue;
            const lp = { path: R0.path, entry: R0.path[0], exit: R0.path[R0.path.length - 1], pattern: 'spiral', pitch: b, part: pieces[0].poly, out: W.outW, sLen: r4(HG.plen2(R0.path) / 2), _sp: R0.sp };
            const ls = [{ idxS: idxOfSlot(slotS), idxR: idxOfSlot(slotR), ptsS: slotS === 0 ? pts0 : pts1, ptsR: slotR === 0 ? pts0 : pts1 }];
            const Vres = validateAll([lp], ls, b);
            if (Vres) return Vres;
          }
          return null;
        }
        // k >= 2
        const loops = [], leadSpec = []; let okAll = true;
        for (let q = 0; q < k; q++) {
          let vLo = q === 0 ? EW : bds[q] + 0.5 * b, vHi = q === k - 1 ? W.V - EW : bds[q + 1] - 0.5 * b;
          const isLower = q < sSplit, mStep = isLower ? q : (k - 1 - q);
          const sl0 = 2 * q, sl1 = 2 * q + 1, vS0 = vSlot(sl0), vS1 = vSlot(sl1);
          const u1 = W.U - EW;
          let Rq = null, slotS = sl0, slotR = sl1, uTS = 0, uTR = 0, vTS = null, vTR = null;
          const nearManQ = manV != null && !(Math.max(vHi, vS1) < manV - 0.44 || Math.min(vLo, vS0) > manV + 0.44);
          const u0 = (nearManQ ? uApron : EW) + 2 * mStep * b;
          // GalfDesign [1.05]/[1.06]/[1.07] burchak U-cho'ntak va L-poligon o'rami (kesishish 0!)
          const uStopJog = (sl, vT) => {
            const Ltmp = HG.offsetPolyline(line, offOfSlot(sl)), [uPr] = W.toUV(Ltmp[Ltmp.length - 2]);
            const minAdv = Ltmp.length > 2 ? EGIL_R + 0.008 : 0.055;
            const hR = Math.max(qiyaH(Math.abs(vT - vSlot(sl))), 0.08);
            return r4(Math.max(EW + b, uPr + minAdv + hR + 0.04, EW + d + 0.015 + hR + 0.04));
          };
          if (sSplit === 0 && q === 0 && mStep >= 0 && manV == null) {
            if (mStep >= 2 && vS1 - vLo >= 2 * R_LOOP + b + 0.02 && vHi - vS1 >= b + 0.02) {
              const vCut = r4(vS1);
              const pUV = [[EW, vLo], [u1, vLo], [u1, vHi], [u0, vHi], [u0, vCut], [EW, vCut]];
              const Rtry = makeLSpiral(W, pUV, [EW, vLo], [EW, vHi], b, wide);
              if (Rtry) {
                Rtry.path = snapUVN(snapUV0(Rtry.path, W.toW(EW, vS0), W.toUV, W.toW), W.toW(EW + b, vS1), W.toUV, W.toW);
                if (!selfCheck(Rtry.path, p, null, Rtry.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rtry.sp.gMin / p) : 0.85)) {
                  Rq = Rtry; slotS = sl0; slotR = sl1; uTS = EW; uTR = EW + b;
                }
              }
            }
            if (!Rq && vS0 - vLo >= 2 * R_LOOP + 0.004 && vHi - (vLo + 2 * b) >= 2 * R_LOOP + 0.02) {
              const Rtry = makeSideOpenSpiral(W, u0, u1, vLo, vHi, vLo, b, wide);
              if (Rtry) {
                const tolSC = Rtry.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rtry.sp.gMin / p) : 0.85;
                if (vS1 - (vLo + b) >= 2 * R_LOOP + 0.004) {
                  const Ptry = HG.clean([W.toW(EW, vS0)].concat(snapUVN(snapUV0(Rtry.path.slice(), W.toW(EW, vLo), W.toUV, W.toW), W.toW(EW + b, vLo + b), W.toUV, W.toW), [W.toW(EW + b, vS1)]), 1e-7);
                  if (!selfCheck(Ptry, p, null, tolSC)) {
                    Rq = { sp: Rtry.sp, path: Ptry, code: Rtry.code }; slotS = sl0; slotR = sl1; uTS = EW; uTR = EW + b;
                  }
                } else {
                  const uSt = uStopJog(sl1, r4(vLo + b));
                  if (uSt <= (mStep === 0 ? EW + 1.5 * b : u0 + 0.5 * b)) {
                    const Ptry = HG.clean([W.toW(EW, vS0)].concat(snapUVN(snapUV0(Rtry.path.slice(), W.toW(EW, vLo), W.toUV, W.toW), W.toW(uSt, vLo + b), W.toUV, W.toW)), 1e-7);
                    if (!selfCheck(Ptry, p, null, tolSC)) {
                      Rq = { sp: Rtry.sp, path: Ptry, code: Rtry.code }; slotS = sl0; slotR = sl1; uTS = EW; uTR = uSt; vTR = r4(vLo + b);
                    }
                  }
                }
              }
            }
          } else if (sSplit === k && q === k - 1 && mStep >= 0 && manV == null) {
            if (mStep >= 2 && vHi - vS0 >= 2 * R_LOOP + b + 0.02 && vS0 - vLo >= b + 0.02) {
              const vCut = r4(vS0);
              const pUV = [[EW, vCut], [u0, vCut], [u0, vLo], [u1, vLo], [u1, vHi], [EW, vHi]];
              const Rtry = makeLSpiral(W, pUV, [EW, vHi], [EW, vLo], b, wide);
              if (Rtry) {
                Rtry.path = snapUVN(snapUV0(Rtry.path, W.toW(EW, vS1), W.toUV, W.toW), W.toW(EW + b, vS0), W.toUV, W.toW);
                if (!selfCheck(Rtry.path, p, null, Rtry.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rtry.sp.gMin / p) : 0.85)) {
                  Rq = Rtry; slotS = sl1; slotR = sl0; uTS = EW; uTR = EW + b;
                }
              }
            }
            if (!Rq && vHi - vS1 >= 2 * R_LOOP + 0.004 && (vHi - 2 * b) - vLo >= 2 * R_LOOP + 0.02) {
              const Rtry = makeSideOpenSpiral(W, u0, u1, vLo, vHi, vHi, b, wide);
              if (Rtry) {
                const tolSC = Rtry.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rtry.sp.gMin / p) : 0.85;
                if ((vHi - b) - vS0 >= 2 * R_LOOP + 0.004) {
                  const Ptry = HG.clean([W.toW(EW, vS1)].concat(snapUVN(snapUV0(Rtry.path.slice(), W.toW(EW, vHi), W.toUV, W.toW), W.toW(EW + b, vHi - b), W.toUV, W.toW), [W.toW(EW + b, vS0)]), 1e-7);
                  if (!selfCheck(Ptry, p, null, tolSC)) {
                    Rq = { sp: Rtry.sp, path: Ptry, code: Rtry.code }; slotS = sl1; slotR = sl0; uTS = EW; uTR = EW + b;
                  }
                } else {
                  const uSt = uStopJog(sl0, r4(vHi - b));
                  if (uSt <= (mStep === 0 ? EW + 1.5 * b : u0 + 0.5 * b)) {
                    const Ptry = HG.clean([W.toW(EW, vS1)].concat(snapUVN(snapUV0(Rtry.path.slice(), W.toW(EW, vHi), W.toUV, W.toW), W.toW(uSt, vHi - b), W.toUV, W.toW)), 1e-7);
                    if (!selfCheck(Ptry, p, null, tolSC)) {
                      Rq = { sp: Rtry.sp, path: Ptry, code: Rtry.code }; slotS = sl1; slotR = sl0; uTS = EW; uTR = uSt; vTR = r4(vHi - b);
                    }
                  }
                }
              }
            }
          }
          if (!Rq) {
            if (!isLower && mStep === 0 && nearManQ && vLo > manV + 0.46 && uApron > EW + 0.05) {
              const Rtry = makeRectSpiral(W, EW, u1, vLo, vHi, vLo, vHi, b, wide);
              if (Rtry) {
                const drQ = Rtry.sp.seR || b;
                const p0 = snapUVN(Rtry.path.slice(), W.toW(EW + drQ, vLo + b), W.toUV, W.toW);
                const Ptry = orthoUV(HG.clean([W.toW(uApron, vS1), W.toW(uApron, vLo)].concat(p0, [W.toW(uApron + drQ, vLo + b), W.toW(uApron + drQ, vS0)]), 1e-7), W.toUV, W.toW);
                if (!selfCheck(Ptry, p, null, Rtry.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rtry.sp.gMin / p) : 0.85)) {
                  Rq = { sp: Rtry.sp, path: Ptry, code: Rtry.code };
                  slotS = sl1; slotR = sl0; uTS = uApron; uTR = uApron + drQ;
                }
              }
            }
          }
          if (!Rq) {
            if (isLower) {
              if (vS0 < vLo + 1.4 * b) { okAll = false; break; }
              Rq = makeRectSpiral(W, u0, u1, vLo, vHi, vHi, vLo, b, wide);
              if (!Rq) { okAll = false; break; }
              const drQ = Rq.sp.seR || b;
              Rq.path = snapUVN(snapUV0(Rq.path, W.toW(u0, vS0), W.toUV, W.toW), W.toW(u0 + drQ, vS1), W.toUV, W.toW);
              if (mStep === 0 && nearManQ) Rq.path = orthoUV(stepAroundMan(Rq.path, u0, null), W.toUV, W.toW);
              slotS = sl0; slotR = sl1; uTS = u0; uTR = u0 + drQ;
            } else {
              if (vS1 > vHi - 1.4 * b) { okAll = false; break; }
              Rq = makeRectSpiral(W, u0, u1, vLo, vHi, vLo, vHi, b, wide);
              if (!Rq) { okAll = false; break; }
              const drQ = Rq.sp.seR || b;
              Rq.path = snapUVN(snapUV0(Rq.path, W.toW(u0, vS1), W.toUV, W.toW), W.toW(u0 + drQ, vS0), W.toUV, W.toW);
              if (mStep === 0 && nearManQ) Rq.path = orthoUV(stepAroundMan(Rq.path, u0, null), W.toUV, W.toW);
              slotS = sl1; slotR = sl0; uTS = u0; uTR = u0 + drQ;
            }
          }
          const ptsS = mkLeadP(slotS, uTS, vTS), ptsR = mkLeadP(slotR, uTR, vTR);
          if (!ptsS || !ptsR) { okAll = false; break; }
          const subPart = HG.rectPoly(...HG.bbox([W.toW(0, bds[q]), W.toW(W.U, bds[q + 1])]));
          loops.push({ path: Rq.path, entry: Rq.path[0], exit: Rq.path[Rq.path.length - 1], pattern: 'spiral', pitch: b, part: subPart, out: W.outW, sLen: r4(HG.plen2(Rq.path) / 2), _sp: Rq.sp });
          leadSpec.push({ idxS: idxOfSlot(slotS), idxR: idxOfSlot(slotR), ptsS, ptsR });
        }
        if (!okAll) break;
        const Vres = validateAll(loops, leadSpec, b);
        if (Vres) {
          if (!bestIt || Vres.spread < bestIt.spread) bestIt = Vres;
          wts = wts.map((wt, qi) => Math.max(0.55, Math.min(1.65, wt * Math.pow(Vres.avgL / Vres.totLens[qi], 0.6))));
        } else break;
      }
      return bestIt;
    };

    // Kalta devordan kirib uzun o'q bo'ylab bo'linadigan xonalar (masalan Sintetik Z0.s2: 5.05×2.55 m, k=3)
    const tryModePO = (C, side, b, wide) => {
      if (k < 2 || homeMan) return null;
      const { W } = C, n2 = 2 * k;
      const dirAway = side > 0 ? [-W.dirV[0], -W.dirV[1]] : W.dirV;
      const sgnLf = dot(Lf, dirAway) >= 0 ? 1 : -1;
      const idxOfSlot = sl => sgnLf > 0 ? (n2 - 1 - sl) : sl;
      const offOfSlot = sl => ((n2 - 1) / 2 - idxOfSlot(sl)) * d;
      const vE_PO = side > 0 ? W.V - C.vE : C.vE;
      const vSl = sl => vE_PO + (sl - (k - 0.5)) * d;
      const vBase = EW + 2 * (k - 1) * b;
      const vFloor0 = Math.max(vBase, r4(vSl(2 * k - 3) + d + 0.005));
      if (vSl(2 * k - 2) < EW + (2 * k - 3) * b + d - 1e-4 || W.V - EW - vFloor0 < 2 * R_LOOP + 2 * b) return null;
      const WL = { U: W.V, V: W.U, toW: (uL, vL) => W.toW(vL, side > 0 ? W.V - uL : uL) };
      const WPO = { U: W.U, V: W.V, toW: (u, v) => WL.toW(v, u) };
      const toUV_PO = pt => { const [u, v] = W.toUV(pt); return [u, side > 0 ? W.V - v : v]; };
      const p0PO = WPO.toW(0, 0);
      const uNeedSlot = sl => {
        const L = HG.offsetPolyline(line, offOfSlot(sl)), prev = L[L.length - 2];
        const uPr = dot([prev[0] - p0PO[0], prev[1] - p0PO[1]], W.dirU);
        return r4(uPr + (L.length > 2 ? EGIL_R + 0.005 : 0.06));
      };
      const u0R0 = r4(Math.max(EW, uNeedSlot(2 * k - 1), uNeedSlot(2 * k - 2) - b));
      if (u0R0 > EW + 0.95 * b) return null;
      const mkLeadPO = (sl, uTarget) => {
        const L = HG.offsetPolyline(line, offOfSlot(sl));
        const endPt = WPO.toW(uTarget, vSl(sl)), prev = L[L.length - 2];
        if (dot([endPt[0] - prev[0], endPt[1] - prev[1]], D) < (L.length > 2 ? EGIL_R + 0.004 : 0.06)) return null;
        L[L.length - 1] = endPt; return L;
      };
      let wts = Array.from({ length: k }, () => 1), bestIt = null;
      for (let it = 0; it < 3; it++) {
        const bds = buildBounds(W.U, wts);
        const loops = [], leadSpec = []; let okAll = true;
        // c = 0: kirish devori yonida [EW..bds[1]-0.5b] × [vFloor0..W.V-EW]
        {
          const uHi0 = bds[1] - 0.5 * b, slA = 2 * k - 2, slB = 2 * k - 1, vA = vSl(slA), vB = vSl(slB);
          let R0 = null, slS = slB, slR = slA, uSA = u0R0, uRA = r4(u0R0 + b);
          if (u0R0 > EW + 0.03 && W.V - EW - vB >= 2 * R_LOOP + 2 * b + 0.02 && uNeedSlot(slA) <= EW + b + 1e-4) {
            const uStepB = r4(Math.max(u0R0, EW + 2 * R_LOOP + 0.005)), vStepB = r4(Math.max(vFloor0, vB + 2 * R_LOOP + 0.005));
            if (W.V - EW - vStepB >= 2 * R_LOOP + 2 * b && uStepB < EW + b - 0.02) {
              const Rst = makeRectSpiral(WPO, EW, uHi0, vStepB, W.V - EW, vStepB, W.V - EW, b, wide);
              if (Rst) {
                Rst.path = [WPO.toW(uStepB, vB), WPO.toW(uStepB, vStepB)].concat(Rst.path);
                Rst.path = snapUVN(Rst.path, WPO.toW(EW + b, vA), toUV_PO, WPO.toW);
                if (!selfCheck(Rst.path, p, null, Rst.sp.gMin < b - 1e-9 ? Math.min(0.85, 0.97 * Rst.sp.gMin / p) : 0.85)) {
                  R0 = Rst; slS = slB; slR = slA; uSA = uStepB; uRA = EW + b;
                }
              }
            }
          }
          if (!R0 && W.V - EW - vB >= 1.1 * b) {
            R0 = makeRectSpiral(WPO, u0R0, uHi0, vFloor0, W.V - EW, vFloor0, W.V - EW, b, wide);
            if (R0) { R0.path = snapUVN(snapUV0(R0.path, WPO.toW(u0R0, vB), toUV_PO, WPO.toW), WPO.toW(u0R0 + b, vA), toUV_PO, WPO.toW); slS = slB; slR = slA; uSA = u0R0; uRA = r4(u0R0 + b); }
          }
          if (!R0 && vA - vFloor0 >= 1.1 * b) {
            R0 = makeRectSpiral(WPO, u0R0, uHi0, vFloor0, W.V - EW, W.V - EW, vFloor0, b, wide);
            if (R0) { R0.path = snapUVN(snapUV0(R0.path, WPO.toW(u0R0, vA), toUV_PO, WPO.toW), WPO.toW(u0R0 + b, vB), toUV_PO, WPO.toW); slS = slA; slR = slB; uSA = u0R0; uRA = r4(u0R0 + b); }
          }
          const ptsS = R0 ? mkLeadPO(slS, uSA) : null, ptsR = R0 ? mkLeadPO(slR, uRA) : null;
          if (!R0 || !ptsS || !ptsR) break;
          const sub0 = HG.rectPoly(...HG.bbox([WPO.toW(0, 0), WPO.toW(bds[1], W.V)]));
          loops.push({ path: R0.path, entry: R0.path[0], exit: R0.path[R0.path.length - 1], pattern: 'spiral', pitch: b, part: sub0, out: W.outW, sLen: r4(HG.plen2(R0.path) / 2), _sp: R0.sp });
          leadSpec.push({ idxS: idxOfSlot(slS), idxR: idxOfSlot(slR), ptsS, ptsR });
        }
        // c = 1 .. k - 1: L-burilish bilan uzun devor bo'ylab uL = EW + 2*mStep*b, EW + (2*mStep+1)*b
        for (let c = 1; c < k; c++) {
          const mStep = k - 1 - c, uL0 = EW + 2 * mStep * b, wLoC = bds[c] + 0.5 * b, wHiC = c === k - 1 ? W.U - EW : bds[c + 1] - 0.5 * b;
          const slS = 2 * mStep, slR = 2 * mStep + 1;
          if (vSl(slS) - uL0 < 2 * R_LOOP - 1e-4) { okAll = false; break; }
          const uTS = r4(Math.max(EW + 2 * mStep * b, uNeedSlot(slS)));
          const uTR = r4(Math.max(uTS + b, uNeedSlot(slR)));
          if (uTR > bds[1] - 0.5 * b) { okAll = false; break; }
          const Rc = makeRectSpiral(WL, uL0, W.V - EW, wLoC, wHiC, wLoC, wHiC, b, wide);
          if (!Rc) { okAll = false; break; }
          let tailR = [WL.toW(uL0 + b, uTR), WL.toW(vSl(slR), uTR)], uTRLead = uTR;
          if (c === 1 && vFloor0 - (uL0 + b) >= 1.9 * b) {
            const vJog0 = r4(uL0 + 2 * b), vJog1 = r4(Math.min((vJog0 + vFloor0) / 2, vSl(slR) - 2 * R_LOOP - 0.005));
            const wJog0 = r4(uTR + b), wJog1 = r4(bds[1] - 0.5 * b);
            if (vFloor0 - (uL0 + b) >= 2.5 * b && vJog1 - vJog0 >= 0.86 * b && wJog1 - wJog0 >= 2 * R_LOOP + 0.01) {
              tailR = [WL.toW(uL0 + b, wJog0), WL.toW(vJog0, wJog0), WL.toW(vJog0, wJog1), WL.toW(vJog1, wJog1), WL.toW(vJog1, uTR), WL.toW(vSl(slR), uTR)];
            } else {
              const vMid = r4(Math.max(uL0 + 1.9 * b, Math.min(vFloor0 - 0.88 * b, vSl(slR) - 2 * R_LOOP - 0.005)));
              if (vMid - (uL0 + b) >= 0.86 * b && vSl(slR) - vMid >= 2 * R_LOOP - 1e-4 && wJog1 - uTR >= 2 * R_LOOP + 0.02) {
                tailR = [WL.toW(uL0 + b, uTR), WL.toW(vMid, uTR), WL.toW(vMid, wJog1), WL.toW(vSl(slR), wJog1)];
                uTRLead = wJog1;
              }
            }
          }
          Rc.path = HG.clean([WL.toW(vSl(slS), uTS)].concat(snapUVN(snapUV0(Rc.path, WL.toW(uL0, uTS), toUV_PO, WPO.toW), tailR[0], toUV_PO, WPO.toW), tailR.slice(1)), 1e-7);
          const ptsS = mkLeadPO(slS, uTS), ptsR = mkLeadPO(slR, uTRLead);
          if (!ptsS || !ptsR) { okAll = false; break; }
          const subC = HG.rectPoly(...HG.bbox([WPO.toW(bds[c], 0), WPO.toW(bds[c + 1], W.V)]));
          loops.push({ path: Rc.path, entry: Rc.path[0], exit: Rc.path[Rc.path.length - 1], pattern: 'spiral', pitch: b, part: subC, out: W.outW, sLen: r4(HG.plen2(Rc.path) / 2), _sp: Rc.sp });
          leadSpec.push({ idxS: idxOfSlot(slS), idxR: idxOfSlot(slR), ptsS, ptsR });
        }
        if (!okAll) break;
        const Vres = validateAll(loops, leadSpec, b);
        if (Vres) {
          if (!bestIt || Vres.spread < bestIt.spread) bestIt = Vres;
          wts = wts.map((wt, qi) => Math.max(0.55, Math.min(1.65, wt * Math.pow(Vres.avgL / Vres.totLens[qi], 0.6))));
        } else break;
      }
      return bestIt;
    };

    const tryModeV = (C, b, wide) => {
      const { W, dV, uE, wE } = C, n2 = 2 * k;
      const toWV = (u, w) => W.toW(u, dV > 0 ? w : W.V - w);
      const sgnLf = dot(Lf, W.dirU) >= 0 ? 1 : -1;
      const idxOfSlot = sl => sgnLf > 0 ? (n2 - 1 - sl) : sl;
      const offOfSlot = sl => ((n2 - 1) / 2 - idxOfSlot(sl)) * d;
      const uLane = sl => uE + (sl - (k - 0.5)) * d;
      const [uPrev0, vPrev0] = W.toUV(Lprev), wPrev = dV > 0 ? vPrev0 : W.V - vPrev0;
      const clearHSeg = (uA, uB, wTest) => {
        if (Math.abs(uB - uA) < 1e-4) return true;
        const pA = toWV(uA, wTest), pB = toWV(uB, wTest), L = HG.d2(pA, pB);
        if (L < 1e-5) return true;
        for (const ob of otherBands) if (sd(pA, pB, ob.a, ob.b) < d - 1e-3) return false;
        const ux = (pB[0] - pA[0]) / L, uy = (pB[1] - pA[1]) / L, nS = Math.max(1, Math.ceil(L / 0.05));
        for (let t = 0; t <= nS; t++) {
          const x = [pA[0] + (pB[0] - pA[0]) * t / nS, pA[1] + (pB[1] - pA[1]) * t / nS];
          if (WP.some(Wp => HG.pip(x, Wp))) continue;
          let dw = Infinity, par = false;
          for (const Wp of WP) for (let s = 0; s < Wp.length; s++) {
            const p0 = Wp[s], p1 = Wp[(s + 1) % Wp.length], dd = HG.distPtSeg(x, p0, p1);
            if (dd < dw) { dw = dd; const el = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; par = Math.abs(ux * (p1[1] - p0[1]) / el - uy * (p1[0] - p0[0]) / el) < 0.1; }
          }
          if (par && dw < 0.1 + d / 2 - 0.002) return false;
        }
        return true;
      };
      const findClearW = (uA, uB, wStart, nP) => {
        if (Math.abs(uB - uA) < 1e-4) return wStart;
        const cnt = nP || 1;
        for (let wT = wStart; wT <= W.V * 0.72; wT = r4(wT + 0.03)) {
          let ok = true;
          for (let j = 0; j < cnt; j++) if (!clearHSeg(uA, uB, r4(wT + j * d))) { ok = false; break; }
          if (ok) return wT;
        }
        return null;
      };

      // Home kollektor burchak/devorda joylashganmi (masalan Dars uyi Z0.r1, Z1.r5, Z2.r19, Teplovik Z0.r4)
      let isHomeWall = false, uMan = 0, wMan = 0, wFmHome = 0;
      if (homeMan) {
        const [um, vm] = W.toUV(homeMan.pos), [uFm, vFm] = W.toUV(Fm.o);
        uMan = um; wMan = dV > 0 ? vm : W.V - vm;
        wFmHome = dV > 0 ? vFm : W.V - vFm;
        if ((wMan < 0.6 || wFmHome < 0.6) && k >= 2) isHomeWall = true;
      }

      const hUHome = manHalfU(m, homeMan, totMem);
      const uClearOwn = isHomeWall ? r4(uLane(n2 - 1) + EGIL_R + 0.02) : 0;
      const uCombEdge = isHomeWall ? r4(uMan + hUHome + 0.015) : 0;
      const uClearHome = isHomeWall ? (uCombEdge > uClearOwn && uCombEdge - uClearOwn < 2 * R_LOOP + 0.01 ? uCombEdge : uClearOwn) : 0;
      const wStartHome = Math.max(0.02, r4(wPrev + minManLn + 0.02));
      const wClearPlus = isHomeWall ? findClearW(uLane(n2 - 2), uClearHome + b, wStartHome, 2) : 0;
      const wClearMinus = isHomeWall ? findClearW(uLane(1), EW, wStartHome, 2) : 0;
      if (isHomeWall && (wClearPlus == null || wClearMinus == null)) return null;

      const minBds1 = isHomeWall ? Math.max(EW + 2 * R_LOOP + 2.55 * b, wClearPlus + 0.5 * b + d + 0.06) : 0;
      const wt0Tight = isHomeWall ? Math.max(0.22, ((k - 1) * minBds1) / Math.max(0.4, W.V - minBds1)) : 1;
      const wt0Bal = isHomeWall ? Math.max(0.92, Math.min(1.85, (k * minBds1) / Math.max(0.5, W.V))) : 1;
      const homeConfigs = isHomeWall
        ? (k === 2 ? [['bot', wt0Bal], ['bot', wt0Tight], ['top', wt0Bal], ['top', wt0Tight], ['top_plain', wt0Bal]] : [['top', wt0Bal], ['top_plain', wt0Bal], ['bot', wt0Bal], ['bot', wt0Tight]])
        : [['top', 1]];

      let bestIt = null;
      for (const [openModeRaw, wt0Start] of homeConfigs) {
        if (openModeRaw === 'top_plain' && bestIt) continue;
        const openMode0 = openModeRaw === 'top_plain' ? 'top' : openModeRaw, allowCombStep = openModeRaw === 'top';
        const lock0 = isHomeWall && wt0Start === wt0Tight;
        let wts = Array.from({ length: k }, (_, qi) => qi === 0 ? wt0Start : 1);
        for (let it = 0; it < (k > 1 && !lock0 ? 3 : 1); it++) {
          const bds = buildBounds(W.V, wts);
          const loops = [], slotTarget = new Array(n2);
          let okAll = true;

        if (!isHomeWall) {
          // Burchakdan kirish (Crop 1 Galf Z0.r3, Crop 3 Dars uyi Z0.r2, Sintetik Z0.s4, Teplovik Z0.r2)
          const wRaw0 = Math.max(0.02, r4(wPrev + (line.length === 2 ? minManLn : 2 * EGIL_R + (k - 0.5) * d + 0.015)));
          const sideBlocked = uLane(0) > EW + 1e-4 && otherBands.some(ob => sd(toWV(uLane(0), wRaw0 + 0.15), toWV(EW, wRaw0 + 0.15), ob.a, ob.b) < d - 1e-3);
          const wSidePast = sideBlocked ? findClearW(uLane(0), EW, r4(wRaw0 + 0.25), 2) : null;
          const uBase = sideBlocked ? r4(Math.max(EW, uLane(0))) : EW;
          const trySideModes = (sideBlocked && wSidePast != null && uBase - EW >= 2 * R_LOOP - 1e-4) ? [false, true] : [false];
          let gotSideV = null;
          for (const useSideDetour of trySideModes) {
            let okSide = true;
            const sLoops = [], sTarget = new Array(n2);
            for (let c = 0; c < k; c++) {
              const wLo = c === 0 ? EW : bds[c] + 0.5 * b, wHi = c === k - 1 ? W.V - EW : bds[c + 1] - 0.5 * b;
              const mStep = k - 1 - c, u0 = r4(((mStep === 0 && useSideDetour) ? EW : uBase) + 2 * mStep * b), u1 = W.U - EW;
              const slOuter = 2 * mStep, slInner = 2 * mStep + 1;
              const Rc = makeRectSpiral(W, u0, u1, dV > 0 ? wLo : W.V - wHi, dV > 0 ? wHi : W.V - wLo, dV > 0 ? wLo : W.V - wLo, dV > 0 ? wHi : W.V - wHi, b, wide);
              if (!Rc) { okSide = false; break; }
              let uTS0 = u0, uTR0 = r4(u0 + (Rc.sp.seR || b));
              if (mStep === 0 && useSideDetour) {
                if (wSidePast + 2 * R_LOOP + 0.04 >= wHi) { okSide = false; break; }
                const nP = Rc.path.length;
                uTS0 = uBase; uTR0 = Math.max(uBase, r4(EW + b));
                const tailDet = uTR0 > EW + b + 0.02 ? [toWV(EW + b, wSidePast), toWV(uTR0, wSidePast)] : [toWV(uTR0, wSidePast)];
                Rc.path = [toWV(uBase, wRaw0), toWV(uBase, wSidePast), toWV(EW, wSidePast)].concat(Rc.path.slice(1, nP - 1), tailDet);
              }
              sTarget[slOuter] = { uT: uTS0, cIdx: c, role: 's' };
              sTarget[slInner] = { uT: uTR0, cIdx: c, role: 'r' };
              const subPart = HG.rectPoly(...HG.bbox([toWV(0, bds[c]), toWV(W.U, bds[c + 1])]));
              sLoops[c] = { path: Rc.path, pattern: 'spiral', pitch: b, part: subPart, out: [-D[0], -D[1]], _sp: Rc.sp, _slS: slOuter, _slR: slInner, _wHi: wHi };
            }
            if (!okSide) continue;
            const wMinPos = findClearW(uLane(n2 - 1), sTarget[n2 - 1].uT, wRaw0);
            const wMinNeg = findClearW(uLane(0), sTarget[0].uT, wRaw0);
            if (wMinPos == null || wMinNeg == null) continue;
            let wPos = wMinPos, wNeg = wMinNeg;
            const leadPts = new Array(n2), endW = new Array(n2);
            for (let sl = n2 - 1; sl >= 0; sl--) {
              const du = sTarget[sl].uT - uLane(sl);
              if (du <= 0) continue;
              const L = HG.offsetPolyline(line, offOfSlot(sl));
              if (du >= EGIL_R + 0.005) {
                const p1 = toWV(uLane(sl), wPos), p2 = toWV(sTarget[sl].uT, wPos);
                L[L.length - 1] = p1; L.push(p2);
                leadPts[sl] = L; endW[sl] = wPos; wPos = r4(wPos + d);
              } else {
                const h = Math.max(qiyaH(du), 0.06), w0d = wPos;
                L[L.length - 1] = toWV(uLane(sl), w0d); L.push(toWV(sTarget[sl].uT, w0d + h));
                leadPts[sl] = L; endW[sl] = r4(w0d + h); wPos = r4(w0d + d + 0.01);
              }
            }
            for (let sl = 0; sl < n2; sl++) {
              const du = sTarget[sl].uT - uLane(sl);
              if (du > 0) continue;
              const L = HG.offsetPolyline(line, offOfSlot(sl)), adu = Math.abs(du);
              if (adu < 1e-4) {
                L[L.length - 1] = toWV(sTarget[sl].uT, r4(wNeg + 0.04));
                leadPts[sl] = L; endW[sl] = r4(wNeg + 0.04); wNeg = r4(wNeg + d);
              } else if (adu >= EGIL_R + 0.005 && sTarget[sl].uT >= -1e-6) {
                L[L.length - 1] = toWV(uLane(sl), wNeg); L.push(toWV(sTarget[sl].uT, wNeg));
                leadPts[sl] = L; endW[sl] = wNeg; wNeg = r4(wNeg + d);
              } else {
                const h = Math.max(qiyaH(adu), 0.08), w0d = wNeg;
                L[L.length - 1] = toWV(uLane(sl), w0d); L.push(toWV(sTarget[sl].uT, w0d + h));
                leadPts[sl] = L; endW[sl] = r4(w0d + h); wNeg = r4(w0d + d + 0.015);
              }
            }
            const leadSpec = [];
            for (let c = 0; c < k; c++) {
              const lp = sLoops[c], slS = lp._slS, slR = lp._slR;
              const minMargin = k === 1 ? b + EGIL_R + 0.005 : 2 * b;
              if (endW[slS] > lp._wHi - minMargin || endW[slR] > lp._wHi - minMargin) { okSide = false; break; }
              lp.path = snapUVN(snapUV0(lp.path, toWV(sTarget[slS].uT, endW[slS]), W.toUV, W.toW), toWV(sTarget[slR].uT, endW[slR]), W.toUV, W.toW);
              lp.path = HG.clean(lp.path, 1e-7);
              lp.sLen = r4(HG.plen2(lp.path) / 2);
              leadSpec[c] = { idxS: idxOfSlot(slS), idxR: idxOfSlot(slR), ptsS: leadPts[slS], ptsR: leadPts[slR] };
            }
            if (!okSide) continue;
            const Vres = validateAll(sLoops, leadSpec, b);
            if (Vres) { gotSideV = Vres; break; }
          }
          if (gotSideV) {
            if (!bestIt || gotSideV.spread < bestIt.spread) bestIt = gotSideV;
            wts = wts.map((wt, qi) => Math.max(0.55, Math.min(1.65, wt * Math.pow(gotSideV.avgL / gotSideV.totLens[qi], 0.6))));
          } else break;
        } else {
          // Home kollektor xonasi (Crop 4 Dars uyi Z0.r1, Z1.r5, Z2.r19, Teplovik Z0.r4)
          const uClear = uClearHome;
          const uP3 = r4(Math.min(EW + 3 * b, uLane(0) - EGIL_R - 0.006));
          const manBlocksPocket = uMan - hUHome < uP3 + 0.02;
          const hasPocket = k >= 2 && !manBlocksPocket && uP3 >= EW + 2.86 * b;
          const hasMiniPocket = !hasPocket && k >= 2 && !(uMan - hUHome < EW + 2 * b + 0.02) && uLane(0) >= EW + 1.8 * b + EGIL_R + 0.005;
          const wLo0 = EW, wHi0 = bds[1] - 0.5 * b;
          const wComb0 = r4(Math.max(EW + 2 * R_LOOP + 0.01, wFmHome + 0.36));
          const wC0Step = r4(Math.min(wHi0 - d - 0.02, Math.max(wClearPlus, wComb0 + b - d + 2 * R_LOOP + 0.01, wHi0 - 0.25)));
          const useCombStep = allowCombStep && openMode0 === 'top' && uCombEdge - uClear >= 2 * R_LOOP + 0.008 &&
            W.U - EW - uCombEdge >= 2 * R_LOOP + 2.2 * b && wC0Step >= wComb0 + b - d + 2 * R_LOOP + 0.006 && wC0Step + d <= wHi0 - 0.02;
          const uStart0 = useCombStep ? uCombEdge : uClear;
          {
            if (wHi0 < wClearPlus + d + 0.02) { okAll = false; }
            const tOpen0 = openMode0 === 'bot' ? (dV > 0 ? wLo0 : W.V - wLo0) : (dV > 0 ? wHi0 : W.V - wHi0);
            const tFar0 = openMode0 === 'bot' ? (dV > 0 ? wHi0 : W.V - wHi0) : (dV > 0 ? wLo0 : W.V - wLo0);
            const R0 = okAll ? makeRectSpiral(W, uStart0, W.U - EW, dV > 0 ? wLo0 : W.V - wHi0, dV > 0 ? wHi0 : W.V - wLo0, tOpen0, tFar0, b, wide) : null;
            if (!R0) break;
            const sub0 = HG.rectPoly(...HG.bbox([toWV(uClear, 0), toWV(W.U, bds[1])]));
            loops[0] = { path: R0.path, pattern: 'spiral', pitch: b, part: sub0, out: [-W.dirU[0], -W.dirU[1]], _sp: R0.sp };
          }
          for (let c = 1; c < k; c++) {
            const wLo = bds[c] + 0.5 * b, wHi = c === k - 1 ? W.V - EW : bds[c + 1] - 0.5 * b;
            const mStep = k - 1 - c, slR = 2 * mStep + 1;
            let u0 = EW + 2 * mStep * b;
            if (!((hasPocket || hasMiniPocket) && c === k - 1) && u0 + b > uLane(slR) - 0.02 && u0 + b <= uLane(slR) + 0.35 * b && uLane(slR) - b >= EW + Math.max(0, 2 * mStep - 1) * b + 0.75 * b) {
              u0 = r4(uLane(slR) - b);
            }
            const Rc = makeRectSpiral(W, u0, W.U - EW, dV > 0 ? wLo : W.V - wHi, dV > 0 ? wHi : W.V - wLo, dV > 0 ? wLo : W.V - wLo, dV > 0 ? wHi : W.V - wHi, b, wide);
            if (!Rc) { okAll = false; break; }
            const subC = HG.rectPoly(...HG.bbox([toWV(0, bds[c]), toWV(W.U, bds[c + 1])]));
            loops[c] = { path: Rc.path, pattern: 'spiral', pitch: b, part: subC, out: [-D[0], -D[1]], _sp: Rc.sp, _mStep: mStep, _u0: u0, _wLo: wLo, _wHi: wHi };
          }
          if (!okAll) break;

          // Ulanish nuqtalari: sl = 0..2k-3 -> c = k-1..1; sl = 2k-2, 2k-1 -> c = 0
          const leadPts = new Array(n2), leadSpec = [];
          const sl0A = n2 - 2, sl0B = n2 - 1;
          const wC0 = openMode0 === 'bot' ? wClearPlus : (useCombStep ? wC0Step : r4(Math.min(wHi0 - d - 0.02, Math.max(wClearPlus, wHi0 - 0.25))));
          const extendTopRet0 = openMode0 === 'bot' && wC0 >= EW + b + 0.04 && loops[0].path.length >= 6 && wHi0 - (wC0 + Math.max(d, 0.86 * b) + 2 * R_LOOP + 0.02) >= 2 * R_LOOP + 0.02;
          const wB0 = wC0, wA0 = r4(wC0 + (extendTopRet0 ? Math.max(d, 0.86 * b) : d));
          {
            const LB = HG.offsetPolyline(line, offOfSlot(sl0B)), LA = HG.offsetPolyline(line, offOfSlot(sl0A));
            if (wB0 < wClearPlus - 1e-4 || uClear - uLane(sl0B) < EGIL_R + 0.01) break;
            if (openMode0 === 'bot') {
              const uRet0 = extendTopRet0 ? uClear : r4(uClear + b);
              LB[LB.length - 1] = toWV(uLane(sl0B), wB0); LB.push(toWV(uRet0, wB0));
              LA[LA.length - 1] = toWV(uLane(sl0A), wA0); LA.push(toWV(uClear, wA0));
              loops[0].path = snapUV0(loops[0].path, toWV(uClear, wA0), W.toUV, W.toW);
              if (extendTopRet0) {
                loops[0].path = snapUVN(loops[0].path, toWV(uClear + b, EW), W.toUV, W.toW);
                loops[0].path.push(toWV(uClear, EW), toWV(uClear, wB0));
              } else {
                loops[0].path = snapUVN(loops[0].path, toWV(uRet0, wB0), W.toUV, W.toW);
              }
              loops[0].path = HG.clean(loops[0].path, 1e-7);
              loops[0].sLen = r4(HG.plen2(loops[0].path) / 2);
              leadPts[sl0A] = LA; leadPts[sl0B] = LB;
              leadSpec[0] = { idxS: idxOfSlot(sl0A), idxR: idxOfSlot(sl0B), ptsS: LA, ptsR: LB };
            } else {
              const [uEndR0] = W.toUV(loops[0].path[loops[0].path.length - 2]);
              const uWeldR0 = useCombStep ? r4(uClear + b) : r4(uEndR0);
              LB[LB.length - 1] = toWV(uLane(sl0B), wB0); LB.push(toWV(uClear, wB0));
              LA[LA.length - 1] = toWV(uLane(sl0A), wA0); LA.push(toWV(uWeldR0, wA0));
              if (useCombStep) {
                const wRetSt = r4(Math.max(wComb0 + b, wA0 - 2 * R_LOOP - 0.005));
                loops[0].path = [toWV(uClear, wB0), toWV(uClear, wComb0)].concat(
                  snapUVN(snapUV0(loops[0].path, toWV(uCombEdge, wComb0), W.toUV, W.toW), toWV(r4(uEndR0), wRetSt), W.toUV, W.toW),
                  [toWV(uWeldR0, wRetSt), toWV(uWeldR0, wA0)]
                );
              } else {
                loops[0].path = snapUVN(snapUV0(loops[0].path, toWV(uClear, wB0), W.toUV, W.toW), toWV(uWeldR0, wA0), W.toUV, W.toW);
              }
              loops[0].path = HG.clean(loops[0].path, 1e-7);
              loops[0].sLen = r4(HG.plen2(loops[0].path) / 2);
              leadPts[sl0A] = LA; leadPts[sl0B] = LB;
              leadSpec[0] = { idxS: idxOfSlot(sl0B), idxR: idxOfSlot(sl0A), ptsS: LB, ptsR: LA };
            }
          }
          // 2) c = 1..k-1: sl = 2*mStep, 2*mStep + 1 (-u tomon, sl = 2k-2..2k-1 dan mustaqil!)
          let wCurNeg = wClearMinus;
          if (hasPocket) {
            const lpP = loops[k - 1], nLP = lpP.path.length - 1;
            const w0P = findClearW(uLane(1), EW, r4(Math.max(wCurNeg, EW + b + 0.04)), 2);
            if (w0P == null) break;
            const w1P = r4(w0P + d);
            lpP.path = [toWV(uP3, w0P), toWV(uP3, EW), toWV(EW, EW)].concat(lpP.path.slice(1, nLP), [toWV(EW + b, EW + b), toWV(EW + 2 * b, EW + b), toWV(EW + 2 * b, w1P)]);
            lpP.sLen = r4(HG.plen2(lpP.path) / 2);
            const L0 = HG.offsetPolyline(line, offOfSlot(0)), L1 = HG.offsetPolyline(line, offOfSlot(1));
            const du0 = uP3 - uLane(0), du1 = (EW + 2 * b) - uLane(1);
            if (du0 >= -EGIL_R - 0.005 || du1 >= -EGIL_R - 0.005) break;
            L0[L0.length - 1] = toWV(uLane(0), w0P); L0.push(toWV(uP3, w0P));
            L1[L1.length - 1] = toWV(uLane(1), w1P); L1.push(toWV(EW + 2 * b, w1P));
            leadPts[0] = L0; leadPts[1] = L1;
            leadSpec[k - 1] = { idxS: idxOfSlot(0), idxR: idxOfSlot(1), ptsS: L0, ptsR: L1 };
            wCurNeg = r4(w1P + d + 0.02);
          } else if (hasMiniPocket) {
            const lpP = loops[k - 1], nLP = lpP.path.length - 1;
            const uP0 = r4(Math.min(uLane(0) - EGIL_R - 0.008, EW + 2 * b));
            const w0P = findClearW(uLane(1), EW, r4(Math.max(wCurNeg, EW + b + 0.04)), 2);
            if (w0P == null) break;
            const w1P = r4(w0P + Math.max(0.88 * b, d + 0.02));
            if (uP0 - (EW + b) < 0.86 * b || w1P > lpP._wHi - 2 * b) break;
            lpP.path = [toWV(uP0, w0P), toWV(uP0, EW), toWV(EW, EW)].concat(lpP.path.slice(1, nLP), [toWV(EW + b, w1P)]);
            lpP.sLen = r4(HG.plen2(lpP.path) / 2);
            const L0 = HG.offsetPolyline(line, offOfSlot(0)), L1 = HG.offsetPolyline(line, offOfSlot(1));
            if (uP0 - uLane(0) >= -EGIL_R - 0.005 || (EW + b) - uLane(1) >= -EGIL_R - 0.005) break;
            L0[L0.length - 1] = toWV(uLane(0), w0P); L0.push(toWV(uP0, w0P));
            L1[L1.length - 1] = toWV(uLane(1), w1P); L1.push(toWV(EW + b, w1P));
            leadPts[0] = L0; leadPts[1] = L1;
            leadSpec[k - 1] = { idxS: idxOfSlot(0), idxR: idxOfSlot(1), ptsS: L0, ptsR: L1 };
            wCurNeg = r4(w1P + d + 0.02);
          }
          const remSlots = [];
          for (let c = k - 1; c >= 1; c--) {
            if ((hasPocket || hasMiniPocket) && c === k - 1) continue;
            const mStep = k - 1 - c, u0 = loops[c]._u0;
            remSlots.push({ c, slS: 2 * mStep, uTS: u0, slR: 2 * mStep + 1, uTR: r4(u0 + b) });
          }
          let wStep = wCurNeg;
          for (const item of remSlots) {
            const { c, slS, uTS, slR, uTR } = item;
            if (uTR > uLane(slR) + 1e-4) continue;
            const w0 = findClearW(uLane(slR), uTS, r4(wStep), 2);
            if (w0 == null) { okAll = false; break; }
            const w1 = r4(w0 + d);
            if (w1 > loops[c]._wHi - 2 * b) { okAll = false; break; }
            const LS = HG.offsetPolyline(line, offOfSlot(slS)), LR = HG.offsetPolyline(line, offOfSlot(slR));
            const routeNeg = (L, uLn, uT, wS) => {
              const adu = Math.abs(uT - uLn);
              if (adu < 1e-4) { L[L.length - 1] = toWV(uT, r4(wS + 0.04)); return r4(wS + 0.04); }
              if (adu >= EGIL_R + 0.005) { L[L.length - 1] = toWV(uLn, wS); L.push(toWV(uT, wS)); return wS; }
              const h = Math.max(qiyaH(adu), 0.08); L[L.length - 1] = toWV(uLn, wS); L.push(toWV(uT, wS + h)); return r4(wS + h);
            };
            const wEndS = routeNeg(LS, uLane(slS), uTS, w0);
            const wEndR = routeNeg(LR, uLane(slR), uTR, Math.max(w1, wEndS > w0 ? r4(w0 + d + 0.015) : w1));
            loops[c].path = HG.clean(snapUVN(snapUV0(loops[c].path, toWV(uTS, wEndS), W.toUV, W.toW), toWV(uTR, wEndR), W.toUV, W.toW), 1e-7);
            loops[c].sLen = r4(HG.plen2(loops[c].path) / 2);
            leadSpec[c] = { idxS: idxOfSlot(slS), idxR: idxOfSlot(slR), ptsS: LS, ptsR: LR };
            wStep = r4(Math.max(wEndS, wEndR) + d + 0.02);
          }
          if (!okAll) break;
          if (openMode0 === 'bot') {
            const allNegRouted = loops.slice(1).every((_, idx) => !!leadSpec[idx + 1]);
            const uLeftBar = allNegRouted ? r4(loops[1]._u0 + b) : (hasPocket ? uP3 : r4(loops[1]._u0 + b));
            const uStOnly = r4(uClear - b);
            const clearOfPocket = hasPocket && uStOnly >= uP3 + 2 * R_LOOP + 0.01 && wHi0 - (wA0 + 2 * R_LOOP + 0.02) >= 2 * R_LOOP + 0.02;
            const wSt0 = clearOfPocket
              ? r4(Math.max(wA0 + 2 * R_LOOP + 0.02, 0.65))
              : r4(Math.max(wA0 + 2 * R_LOOP + 0.02, wStep + Math.max(d + 0.02, 0.5 * b), 0.65));
            const minLeg = Math.max(2 * R_LOOP + 0.005, 0.88 * p);
            const uStSerp = r4(uLeftBar + Math.max(b, 0.88 * p));
            const manClrSt = (uSt0, wSt) => !(uSt0 >= uMan - hUHome - 0.02 && uSt0 <= uMan + hUHome + 0.02 && wSt <= wMan + 0.32);
            if (allNegRouted && !clearOfPocket && uClear - uStSerp >= 2 * minLeg && wHi0 - wSt0 >= b + minLeg && manClrSt(uStSerp, wSt0)) {
              const uMid0 = r4((uClear + uStSerp) / 2);
              loops[0].path = [toWV(uClear, wA0), toWV(uClear, wHi0 - b), toWV(uMid0, wHi0 - b), toWV(uMid0, wSt0), toWV(uStSerp, wSt0), toWV(uStSerp, wHi0)].concat(loops[0].path.slice(2));
              loops[0].sLen = r4(HG.plen2(loops[0].path) / 2);
            } else if (allNegRouted) {
              const uLimL = clearOfPocket ? uP3 : uLeftBar;
              const du0 = r4(Math.min(b, uClear - uLimL - Math.max(0.88 * p, 0.9 * b))), uSt0 = r4(uClear - du0);
              if (du0 >= 2 * R_LOOP - 1e-4 && wHi0 - wSt0 >= 2 * R_LOOP + 0.02 && manClrSt(uSt0, wSt0)) {
                loops[0].path = [toWV(uClear, wA0), toWV(uClear, wSt0), toWV(uSt0, wSt0), toWV(uSt0, wHi0)].concat(loops[0].path.slice(2));
                loops[0].sLen = r4(HG.plen2(loops[0].path) / 2);
              }
            }
          }
          let wPosH = Math.max(wStep, r4(Math.max(wC0 + 2 * d, wHi0 + d + 0.02)));
          for (let ri = remSlots.length - 1; ri >= 0; ri--) {
            const { c, slS, uTS, slR, uTR } = remSlots[ri];
            if (leadSpec[c]) continue;
            const LS = HG.offsetPolyline(line, offOfSlot(slS)), LR = HG.offsetPolyline(line, offOfSlot(slR));
            const duS = uTS - uLane(slS), duR = uTR - uLane(slR);
            const routeOne = (L, uLn, uT, wStart) => {
              const du = uT - uLn;
              if (Math.abs(du) < 1e-4) { L[L.length - 1] = toWV(uT, wStart + 0.06); return { L, wEnd: wStart + 0.06, nextW: r4(wStart + d) }; }
              if (Math.abs(du) >= EGIL_R + 0.005) { L[L.length - 1] = toWV(uLn, wStart); L.push(toWV(uT, wStart)); return { L, wEnd: wStart, nextW: r4(wStart + d) }; }
              const h = Math.max(qiyaH(Math.abs(du)), 0.08); L[L.length - 1] = toWV(uLn, wStart); L.push(toWV(uT, wStart + h)); return { L, wEnd: wStart + h, nextW: r4(wStart + d + 0.02) };
            };
            let rR, rS;
            if (duS < 0 && duR >= 0) {
              rS = routeOne(LS, uLane(slS), uTS, wPosH);
              rR = routeOne(LR, uLane(slR), uTR, wPosH);
              wPosH = Math.max(rS.nextW, rR.nextW);
            } else {
              rR = routeOne(LR, uLane(slR), uTR, wPosH);
              rS = routeOne(LS, uLane(slS), uTS, rR.nextW);
              wPosH = rS.nextW;
            }
            if (rS.wEnd > loops[c]._wHi - 2 * b || rR.wEnd > loops[c]._wHi - 2 * b) { okAll = false; break; }
            loops[c].path = HG.clean(snapUVN(snapUV0(loops[c].path, toWV(uTS, rS.wEnd), W.toUV, W.toW), toWV(uTR, rR.wEnd), W.toUV, W.toW), 1e-7);
            loops[c].sLen = r4(HG.plen2(loops[c].path) / 2);
            leadSpec[c] = { idxS: idxOfSlot(slS), idxR: idxOfSlot(slR), ptsS: rS.L, ptsR: rR.L };
          }
          if (!okAll) break;
          const Vres = validateAll(loops, leadSpec, b);
          if (Vres) {
            if (!bestIt || Vres.spread < bestIt.spread) bestIt = Vres;
            if (!lock0) wts = wts.map((wt, qi) => Math.max(0.55, Math.min(1.65, wt * Math.pow(Vres.avgL / Vres.totLens[qi], 0.55))));
          } else break;
        }
        }
      }
      return bestIt;
    };

    const wIdx = opts && opts.weaveIdx != null ? opts.weaveIdx : null;
    const goods = [];
    let best = null;
    for (const f of qadamF(p)) {
      const b = r4(p * f);
      for (const wide of [false, true]) {
        for (const C of cands) {
          const subW = C.W.V / k, subH = C.W.U, aspect = Math.max(subW / subH, subH / subW);
          if (C.mode === 'P') {
            const splits = k === 1 ? [0] : Array.from({ length: k + 1 }, (_, s) => s).sort((a, z) => Math.abs((a / k) * C.W.V - C.vE) - Math.abs((z / k) * C.W.V - C.vE));
            for (const sSplit of splits) {
              const R = tryModeP(C, sSplit, b, wide);
              if (!R) continue;
              const sc = R.qp.boshPct * 8 + R.spread * 0.6 + aspect * 3 + (wide ? 8 : 0) + Math.abs(f - 1) * 40;
              if (wIdx != null) goods.push({ sc, R });
              if (!best || sc < best.sc) best = { sc, R };
            }
            if (k >= 2) {
              const aspectPO = Math.max((C.W.U / k) / C.W.V, C.W.V / (C.W.U / k));
              for (const side of C.vE >= C.W.V / 2 ? [1, -1] : [-1, 1]) {
                const R = tryModePO(C, side, b, wide);
                if (!R) continue;
                const sc = R.qp.boshPct * 8 + R.spread * 0.6 + aspectPO * 3 + (wide ? 8 : 0) + Math.abs(f - 1) * 40 + 1;
                if (wIdx != null) goods.push({ sc, R });
                if (!best || sc < best.sc) best = { sc, R };
              }
            }
          } else {
            const R = tryModeV(C, b, wide);
            if (!R) continue;
            const sc = R.qp.boshPct * 8 + R.spread * 0.6 + aspect * 3 + (wide ? 8 : 0) + Math.abs(f - 1) * 40 + 0.5;
            if (wIdx != null) goods.push({ sc, R });
            if (!best || sc < best.sc) best = { sc, R };
          }
        }
        if (best && !wide && wIdx == null) break;
      }
      if (best) break;
    }
    if (wIdx != null && goods.length > 1) {
      goods.sort((a, b) => a.sc - b.sc);
      const seenSig = new Set(), uniq = [];
      for (const g of goods) {
        const sig = g.R.loops.map(l => {
          const bb = HG.bbox(l.path), p0 = l.entry || l.path[0], p1 = l.path[1] || p0;
          return `${Math.round((bb[0] + bb[2]) * 2)},${Math.round((bb[1] + bb[3]) * 2)}:${Math.round(p0[0] * 2)},${Math.round(p0[1] * 2)}:${Math.sign(p1[0] - p0[0])},${Math.sign(p1[1] - p0[1])}`;
        }).join('|');
        if (!seenSig.has(sig)) { seenSig.add(sig); uniq.push(g); }
      }
      if (uniq.length) best = uniq[Math.abs(wIdx) % uniq.length];
    }
    if (!best && homeMan && k === 1) {
      const EWf = r4(Math.max(EW, 0.10));
      const hUK1 = manHalfU(m, homeMan);
      for (const wName of ['W', 'E', 'S', 'N']) {
        const W = frames[wName], [uM, vM] = W.toUV(homeMan.pos), [uP0, vP0] = W.toUV(line[0]);
        if (uM >= 0.6 || vM < 0.55 || W.V - vM < 0.55 || W.U < 1.05 || W.V < 1.35) continue;
        const flipV = vP0 > vM, fv = v => flipV ? W.V - v : v;
        const vL1 = line.length > 1 ? fv(W.toUV(line[1])[1]) : Math.min(fv(vP0) - 0.04, fv(vM) - 0.28);
        const vP = fv(vP0), sgnN = flipV ? -1 : 1;
        const vManLo = r4(fv(vM) - hUK1 - 0.02), vManHi = r4(fv(vM) + hUK1 + 0.02);
        const uMax = W.U - EWf, bF = r4(Math.max(0.18, Math.min(0.24, Math.min(p, (uMax - EWf) / 5))));
        const u3 = r4(EWf + bF), uL = r4(EWf + 2 * bF), uR = r4(EWf + 3 * bF), uR2 = r4(uMax - bF);
        if (uL <= EWf + 0.16 || uR - uL < 0.17 || uMax - uR < 2 * bF - 0.02 || vL1 > fv(vM) - 0.24 || vL1 < EWf + 0.26) continue;
        const uS1 = r4(Math.min(uL - 0.08, Math.max(uP0 + 0.10, EWf + 0.16)));
        const vA = r4(vL1 + d / 2), vB = r4(vL1 - d / 2);
        const vBot = r4(Math.min(EWf + 0.18, vB - 0.18, vManLo)), vTop = r4(Math.min(W.V - EWf - bF - 0.18, Math.max(fv(vM) + 0.26, vManHi)));
        if (vBot < EWf + 0.17 || vB - vBot < 0.175 || vTop - vA < 0.20 || vTop >= W.V - EWf - bF - 0.17) continue;
        const vMidHi = r4(Math.max(vA + 0.175, fv(vM) - 0.10));
        if (uR - u3 < 0.175 || uR2 - uR < 0.175) continue;
        const uvPath = [
          [uR, vA], [uR, vBot], [uR2, vBot], [uR2, W.V - EWf - bF], [uR, W.V - EWf - bF], [uR, vMidHi],
          [uL, vMidHi], [uL, W.V - EWf - bF], [u3, W.V - EWf - bF], [u3, vTop], [EWf, vTop],
          [EWf, W.V - EWf], [uMax, W.V - EWf], [uMax, EWf], [EWf, EWf], [EWf, vBot], [uL, vBot], [uL, vB]
        ];
        const path = orthoUV(uvPath.map(([u, v]) => W.toW(u, fv(v))), W.toUV, W.toW);
        const fL1 = line.length > 1 ? W.toUV(line[1])[0] : uS1 - 0.04;
        const uS0 = r4(Math.max(uP0 + 0.12, Math.min(uS1 - 0.04, fL1)));
        const mkF = (uEnd, vEnd, offV) => {
          const v00 = r4(vP + offV), v11 = vEnd, dh = Math.abs(v11 - v00), qh = dh > 1e-4 ? qiyaH(dh) : 0;
          const uT = r4(Math.max(uP0 + 0.09, Math.min(uEnd - qh - 0.05, uS0 - qh / 2)));
          const pts = [W.toW(uP0, fv(v00)), W.toW(uT, fv(v00))];
          if (dh > 1e-4) pts.push(W.toW(r4(uT + qh), fv(v11)));
          pts.push(W.toW(uEnd, fv(v11)));
          return pts;
        };
        const spF = spiralCanon(HG.rectPoly(rc.x0, rc.y0, rc.x1, rc.y1), bF, 0, null, false, true);
        if (!spF) continue;
        for (const sw of [false, true]) {
          const idx0 = sw ? 1 : 0, idx1 = 1 - idx0, off0 = sw ? -d / 2 : d / 2;
          const ptsS = mkF(uR, vA, off0 * sgnN), ptsR = mkF(uL, vB, -off0 * sgnN);
          const lpF = { path, entry: path[0], exit: path[path.length - 1], pattern: 'spiral', pitch: bF, part: zp, out: W.outW, sLen: r4(HG.plen2(path) / 2), _sp: spF };
          const Vres = validateAll([lpF], [{ idxS: idx0, idxR: idx1, ptsS, ptsR }], bF);
          if (Vres) { best = { sc: 0, R: Vres }; break; }
        }
        if (best) break;
      }
    }
    if (!best) return null;
    best.R.loops.forEach((l, i) => { delete l._sp; delete l._slS; delete l._slR; delete l._wHi; delete l._wLo; delete l._mStep; delete l._u0; l._b64Lead = best.R.leadSpec[i]; });
    return { loops: best.R.loops, extra: 0 };
  }

  return { proto: v => { if (v != null) PROTO = !!v; return PROTO; }, b64, b64ZoneWeave, manHalfU, TOP_D, B64_GRID, bundleRoutes, bandCells, distOf, fatAstar, pipesFromBundles, TESHIK_ZAXIRA, QADAM_F, stats: on => { if (on) HT_STATS = { calls: 0, pops: 0, fails: 0, tree: 0, soft: 0 }; return HT_STATS; }, orthoInset, cellsToPolys, zonePieces, splitEqual, spiralCanon, fitProtrusions, partSpirals, zoneLoops, selfCheck, holes, frameFor, bifilar, crossPt, loopCrossStats, hasBadHairpin, R_LOOP, levelGrid, astar, approachOf, distField, frontCells, reachFn, corridorCells, takenCells, fanOf, targetOf, routeLevel, buildPair, accessPoint, GP };
})();

/* ===================== AV · yurgizuvchi (src/80-ops.js dan, faqat dvigatelni chaqiradigan qismi) =====================
   trassaLoops — har qavat: zonalar tartibi (eshigi kami, keyin kichigi), har zona konturlari (HT.zoneLoops, kirish-chiqish — podvodka eng
   arzon keladigan chetda, HT.reachFn); trassaRoutes — har qavat: hamma kollektor juftlari birga (HT.routeLevel).
   Platformada konturlar soni va kollektor berilgan (zone.loopsN, zone.manifoldK) — prototipdagi `kirish` rejimi: son qat'iy, kollektor
   o'zgarmaydi. bends — kesishishlar va egilishlar (HvacBends.solve), kesh yo'q (har chaqiruvda qayta). */
const AV = (function () {
  function syncOutlets(m) {
    const I = HM.ix(m);
    m.manifolds.forEach(man => { man.members = (man.members || []).filter(id => I.byId.has(id)); });
    m.ufhLoops.forEach(l => { const man = l.manifold && I.byId.get(l.manifold); if (!man) { l.manifold = null; l.outlet = null; return; } const i = man.members.indexOf(l.id); if (i < 0) { man.members.push(l.id); } l.outlet = man.members.indexOf(l.id) + 1; });
  }
  function routeLevelOps(m, lid, opts) {
    m.runs = m.runs.filter(r => !(/^(LEAD|P)-/.test(r.id) && !r.manual && HM.levelOf(m, r) === lid));
    HM.touch(m);
    if (!m.manifolds.some(x => x.level === lid && (x.members || []).length)) return { runs: [], failed: [], order: {} };
    const R = HT.routeLevel(m, lid, opts || {});
    R.runs.forEach(r => m.runs.push(r));
    m.ufhLoops.forEach(l => { if (HM.levelOf(m, l) === lid) l.lead = l.manifold && m.runs.some(r => r.id === 'LEAD-' + l.id + '-s') ? ['LEAD-' + l.id + '-s', 'LEAD-' + l.id + '-r'] : []; });
    HM.touch(m); m.manifolds.filter(x => x.level === lid).forEach(x => HM.regenPorts(m, x)); m.ufhLoops.forEach(l => HM.regenPorts(m, l));
    return R;
  }
  function nearestUfh(m, z) { const c = HG.centroid(z.polygon), lid = HM.levelOf(m, z); return m.manifolds.filter(x => x.kind === 'ufh' && x.level === lid).sort((a, b) => (Math.abs(a.pos[0] - c[0]) + Math.abs(a.pos[1] - c[1])) - (Math.abs(b.pos[0] - c[0]) + Math.abs(b.pos[1] - c[1])))[0] || null; }
  function placeZoneLoops(m, zone, man, n, G, codes, reachFor, b64Ctx) {
    const lid = HM.levelOf(m, zone); G = G || HT.levelGrid(m, lid);
    const placed = m.ufhLoops.filter(l => l.zone !== zone.id && HM.levelOf(m, l) === lid);
    const baseReach = reachFor ? reachFor(zone, G) : HT.reachFn(m, G, man, zone, HT.takenCells(m, G, placed));   // ★ B64: kirish — tarqatish yo'lagi tomonida
    const reach = (!reachFor && zone.manualAccess) ? ((M, out) => { const ma = zone.manualAccess, base = baseReach(M, out), dM = Math.hypot(M[0] - ma[0], M[1] - ma[1]); return { v: (Number.isFinite(base.v) ? Math.min(base.v * 0.25, 40) : 40) + dM * 12, inside: base.inside }; }) : baseReach;
    let r = b64Ctx && b64Ctx.allowWeave && b64Ctx.allowWeave(zone) ? HT.b64ZoneWeave(m, zone, b64Ctx.bundleOf(zone), b64Ctx.BR, { n, others: placed, codes, weaveIdx: b64Ctx.weaveIdx && b64Ctx.weaveIdx(zone) }) : null;
    if (!r) {
      if (b64Ctx && b64Ctx.ensureWeaveManObs) b64Ctx.ensureWeaveManObs(zone);
      r = HT.zoneLoops(m, zone, { n, reach, others: placed, codes, b64Mode: !!b64Ctx, targetM: baseReach && baseReach._targetM, access: !reachFor ? zone.manualAccess : undefined });   // ★ B56-2: codes — kirish burchagi (foydalanuvchi tanlovi)
    }
    if (r.error) return r;
    const made = [];
    r.loops.forEach((x, k) => {
      let id = zone.id + ':' + (k + 1); while (HM.get(m, id)) id += "'";
      const loop = { id, zone: zone.id, manifold: man.id, outlet: null, entry: x.entry, exit: x.exit, path: x.path, lead: [], color: HU.COLORS[m.ufhLoops.length % HU.COLORS.length], pattern: x.pattern, pitch: HG.round(x.pitch, 4), area: x.part, out: x.out, sLen: HG.round(x.sLen || 0, 4) };
      if (x.inside) loop.inside = true;
      if (x._b64Lead) loop._b64Lead = x._b64Lead;
      m.ufhLoops.push(loop); made.push(loop); man.members.push(id); HM.touch(m); HM.regenPorts(m, loop);
      const sys = m.systems.find(s => s.kind === 'ufh' && s.level === lid); if (sys && !sys.members.includes(id)) sys.members.push(id);
    });
    return { ok: true, made, extra: r.extra || 0 };
  }
  // 1) zona konturlari (opts.level — faqat shu qavat; opts.zones — faqat shu zonalar)
  function trassaLoops(m, opts, out) {
    opts = opts || {}; out = out || { failed: [], zones: [] };
    const lvOK = o => !opts.level || HM.levelOf(m, o) === opts.level;
    const regen = m.ufhZones.filter(z => lvOK(z) && (!opts.zones || opts.zones.includes(z.id) || opts.zones.includes(z.id.replace(/@\d+$/, '')))), rz = new Set(regen.map(z => z.id));
    const dead = new Set(m.ufhLoops.filter(l => rz.has(l.zone)).map(l => l.id));
    m.runs = m.runs.filter(r => !(/^(LEAD|P)-/.test(r.id) && !r.manual && lvOK(r)));
    m.ufhLoops = m.ufhLoops.filter(l => !dead.has(l.id)); m.ports = m.ports.filter(pt => !dead.has(pt.owner));
    m.manifolds.forEach(x => { x.members = (x.members || []).filter(id => !dead.has(id)); });
    m.systems.forEach(sy => { if (sy.members) sy.members = sy.members.filter(id => !dead.has(id)); });
    HM.touch(m);
    m.levels.forEach(lv => {
      const lid = lv.id, zones = regen.filter(z => HM.levelOf(m, z) === lid); if (!zones.length) return;
      const G = HT.levelGrid(m, lid);
      // tanlovi kam zonalar oldin: xonasining eshiklari kam (berk xona — eshigi o'ziga qoladi), keyin kichigi
      const doorsOf = z => { const r = HM.get(m, z.room); if (!r) return 9; return G.doorPolys.filter(d => d.some(p => HG.pip(p, r.polygon) || r.polygon.some((a, i) => HG.distPtSeg(p, a, r.polygon[(i + 1) % r.polygon.length]) < 0.05))).length; };
      const key = new Map(zones.map(z => [z.id, doorsOf(z) * 1000 + Math.abs(HG.area(z.polygon))]));
      zones.sort((a, b) => key.get(a.id) - key.get(b.id));
      zones.forEach(z => {
        if (opts.onZone) opts.onZone(out.zones.length + out.failed.length, regen.length, z.id);   // ★ B56-2: jarayon ko'rsatkichi
        const want = z.manifoldK || z.manifold || null, man = want ? HM.get(m, want) : nearestUfh(m, z);
        const n = Math.max(1, Math.round(z.loopsN || 1));
        if (!man) { out.failed.push(z.id); return; }
        const r = placeZoneLoops(m, z, man, n, G, opts.codes && opts.codes[z.id], opts.reachFor, opts.b64Ctx);
        if (!r.ok) { out.failed.push(z.id); (out.why = out.why || []).push({ zone: z.id, error: r.error }); return; }
        if (r.extra) (out.extra = out.extra || []).push({ zone: z.id, n, made: r.made.length });   // to'siq zonani bo'ldi — kontur ko'p
        out.zones.push(z.id);
      });
      HM.touch(m); m.ufhLoops.forEach(l => HM.regenPorts(m, l)); m.manifolds.filter(x => x.level === lid).forEach(x => HM.regenPorts(m, x));
    });
    return out;
  }
  // 2) har qavat: hamma kollektor juftlari birga (chiqishlar tartibi, tutamlar, kesishishlar)
  function trassaRoutes(m, opts, out) {
    opts = opts || {}; out = out || { failed: [], zones: [] };
    syncOutlets(m);
    m.levels.forEach(lv => {
      const lid = lv.id; if (opts.level && lid !== opts.level) return; if (!m.manifolds.some(x => x.level === lid && (x.members || []).length)) return;
      const R = routeLevelOps(m, lid, opts);
      out.failed.push(...R.failed);
      (out.levels = out.levels || {})[lid] = { failed: R.failed, same: R.same || [], why: R.why || [], order: R.order };
    });
    syncOutlets(m);
    return out;
  }
  // opts.proto — prototip natijasi aynan (2.3-band nuqsonlari bilan; faqat paritet sinovi uchun, t405)
  function trassaAll(m, opts) {
    opts = opts || {}; const t0 = Date.now(), out = { failed: [], zones: [] }, was = HT.proto();
    HT.proto(!!opts.proto);
    try {
      if (!opts.noLoops) trassaLoops(m, opts, out); out.msLoops = Date.now() - t0;
      trassaRoutes(m, opts, out);
    } finally { HT.proto(was); }
    out.ms = Date.now() - t0;
    return out;
  }
  /* ---------- egilishlar: HvacBends (o'zgarishsiz) ----------
     kirish — 80-ops.js bendsInput dagidek: XPS dagi truba izolyatsiya bilan, kontur — styajkada, kollektor yonida magistral ustidan
     podvodka (C3 qulfi) */
  const bKind = id => /^LEAD-/.test(id) ? 'lead' : /^P-/.test(id) ? 'rad' : /^F-/.test(id) ? 'feed' : /^ST-/.test(id) ? 'riser' : 'other';
  const bUnit = id => String(id).replace(/-[sr]$/, '');
  const bR2 = v => Math.round(v * 100) / 100;
  const lockKey = c => c.key || [c.runA, c.runB].sort().join('|') + '@' + bR2(c.pos[0]) + ',' + bR2(c.pos[1]);
  function bendsInput(m) {
    const levels = m.levels.map(l => ({ id: l.id, elev: l.elev || 0 }));
    const planes = [{ name: 'screed', z: HM.SCREED_Z }, { name: 'xps', z: HM.XPS_Z }], extra = new Map(), pipes = [];
    m.runs.forEach(r => {
      if (r.laying === 'wall') return;
      const P = r.points || []; if (P.length < 2) return;
      const lid = HM.levelOf(m, r), e = HM.elev(m, lid), kind = bKind(r.id);
      if (r.laying === 'ceiling' || r.laying === 'plinth') for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (Math.abs((a[2] || 0) - (b[2] || 0)) < 1e-6 && HG.d2(a, b) > 1e-4) { if (!extra.has(r.laying)) extra.set(r.laying, new Set()); extra.get(r.laying).add(bR2(a[2] || 0)); } }
      const od0 = HM.pipeOD(r.size) / 1000, iso = r.laying === 'xps' ? 2 * HM.isoWall(m, lid, od0, r) / 1000 : 0;
      const mp = [r.from, r.to].find(q => q && /\.o\d+\.[sr]$/.test(q));
      const tree = kind === 'lead' ? (r.bundle ? r.bundle.replace(/^B-/, '') : mp ? mp.replace(/\.o\d+\.[sr]$/, '') : 'lead') : kind;
      pipes.push({ id: r.id, kind, flexible: HM.isFlex(r.material), od: +(od0 + iso).toFixed(4), unit: bUnit(r.id), tree, points: P.map(p => [p[0], p[1], +(e + (p[2] || 0)).toFixed(4)]) });
    });
    m.ufhLoops.forEach(l => { const zz = +(HM.elev(m, HM.levelOf(m, l)) + HM.SCREED_Z).toFixed(4); pipes.push({ id: l.id, kind: 'loop', flexible: true, od: 0.016, tree: 'loop', points: (l.path || []).map(p => [p[0], p[1], zz]) }); });
    extra.forEach((zs, lay) => { const arr = [...zs].sort((a, b) => a - b); arr.forEach(z => { if (!planes.some(q => Math.abs(q.z - z) < 0.015)) planes.push({ name: arr.length > 1 ? lay + '@' + z.toFixed(2) : lay, z }); }); });
    const lock = {}; (m.crossings || []).forEach(c => { if (c.userSet && c.over && c.runA && c.runB) lock[lockKey(c)] = c.over; });
    autoLocks(m, pipes, lock);
    return { levels, planes, pipes, opts: { lock } };
  }
  const segXY = (a, b, c, d) => { const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null; const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den; return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6 ? [a[0] + t * rx, a[1] + t * ry] : null; };
  function autoLocks(m, pipes, lock) {
    const user = new Set(Object.keys(lock).map(k => k.split('@')[0].split('|').map(bUnit).sort().join('~'))), done = new Set(), byMan = new Map();
    const mains = pipes.filter(p => p.kind === 'feed' || p.kind === 'riser');
    const near = (P, c, zc) => { const out = []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (Math.abs(a[2] - zc) > 0.015 || Math.abs(b[2] - zc) > 0.015) continue; if (HG.distPtSeg(c, a, b) < 1.0) out.push([a, b]); } return out; };
    pipes.forEach(L => {
      if (L.kind !== 'lead') return; const man = HM.get(m, L.tree); if (!man || HM.collOf(m, man.id) !== 'manifolds') return;
      let e = byMan.get(man.id);
      if (!e) { const zc = HM.elev(m, man.level) + HM.XPS_Z, c = man.pos; e = { c, zc, ms: mains.map(M => ({ M, segs: near(M.points, c, zc) })).filter(x => x.segs.length) }; byMan.set(man.id, e); }
      if (!e.ms.length) return; const ls = near(L.points, e.c, e.zc); if (!ls.length) return;
      e.ms.forEach(({ M, segs }) => {
        const pk = [bUnit(M.id), bUnit(L.id)].sort().join('~'); if (user.has(pk) || done.has(pk)) return;
        let hit = false; for (const [a, b] of ls) { for (const [q0, q1] of segs) { const x = segXY(a, b, q0, q1); if (x && HG.d2(x, e.c) < 1.0) { hit = true; break; } } if (hit) break; }
        if (hit) { lock[[M.id, L.id].sort().join('|') + '@C3'] = L.id; done.add(pk); }
      });
    });
  }
  function bends(m) {
    const inp = bendsInput(m), t0 = Date.now();
    const R = HvacBends.solve({ levels: inp.levels, planes: inp.planes, pipes: inp.pipes, opts: inp.opts });
    const crossings = [], humps = [];
    inp.levels.forEach(l => {
      const ren = new Map(), lid = l.id;
      R.crossings.filter(c => c.level === lid).forEach(c => { const n = Object.assign({}, c, { id: lid + ':' + c.id }); ren.set(c.id, n.id); crossings.push(n); });
      R.humps.filter(h => h.level === lid).forEach(h => humps.push(Object.assign({}, h, { xs: h.xs.map(id => ren.get(id) || id) })));
    });
    const byPipe = new Map(); humps.forEach(h => { (byPipe.get(h.pipe) || byPipe.set(h.pipe, []).get(h.pipe)).push(h); });
    return { crossings, humps, sequence: R.sequence, byPipe, pipes: new Map(inp.pipes.map(p => [p.id, p])), planes: inp.planes, levels: inp.levels, ms: Date.now() - t0,
      stats: { crossings: crossings.length, humps: humps.length, bridges: humps.filter(h => h.method === 'bridge').length, stacked: crossings.filter(c => c.stacked).length } };
  }
  /* 3D uchun: trubaning ko'tarilgan (absolyut z) chizig'i */
  function lifted(m, r, B) {
    B = B || bends(m); const e = HM.elev(m, HM.levelOf(m, r)), P = (r.points || []).map(p => [p[0], p[1], +(e + (p[2] || 0)).toFixed(4)]), hs = B.byPipe.get(r.id);
    return hs && hs.length ? HvacBends.lift(P, hs) : P;
  }
  /* ★ I572 · B56-3 · «β Avto trassa» — radiator trassasi bitta qavatda (Muzaffar aka, BUYRUQ B56 09.10.2026 §B56-3; 18.10.2026:
     «B56-3 ва B56-4 бошла»). Model koordinatasida (AD.toHM, y tepaga):
       q = { src: [x,y] — qozon / shaxta / kollektor nuqtasi (aynan), rads: [{ id, p: [x,y] }] — radiator markazi (platforma r.p),
             risers: [{ key, p: [x,y] }] — yuqoriga stoyak nuqtalari, luch: true — har radiatorga alohida nur (kollektordan), maxPer — shoxda
             radiatorlar ko'pi bilan (ikki quvurli, standart 6) }
       → { chains: [{ hops: [{ rad: id, path }] }], risers: [{ key, path }], failed: [{ rad|key, sabab }] }.
     Yo'l — B56-1 to'ri (HT.levelGrid, A*): tashqi devor va to'siq kesilmaydi, devor yuzasidan 75 mm ichida bo'ylab yurilmaydi, ichki
     devor faqat tik (gilza), eshikdan erkin. path — oraliq nuqtalar: boshi oldingi nuqta (qozon / radiator markazi) bilan bir o'qda,
     oxiri radiator markazi o'qida, undan 0,3 m oldinda (oxirgi tik kesma — platformada markazga). Hammasi to'g'ri burchak.
     Ikki quvurli: ochko'z zanjir — joriy nuqtadan to'r bo'yicha eng yaqin radiator; manbadan yaqinroq bo'lsa yoki maxPer to'lsa —
     yangi shox manbadan. */
  function radTrassa(m, lid, q) {
    q = q || {};
    const G = HT.levelGrid(m, lid), GP = HT.GP, r4 = v => Math.round(v * 10000) / 10000;
    const dirOf = v => Math.abs(v[0]) >= Math.abs(v[1]) ? (v[0] >= 0 ? 0 : 2) : (v[1] >= 0 ? 1 : 3);
    const free = c => c >= 0 && (G.kind[c] === 0 || G.kind[c] === 3);
    const nearFree = p => {   // nuqtaga eng yaqin bo'sh katak (BFS, 2 m gacha)
      const c0 = G.cell(p); if (free(c0)) return c0; if (c0 < 0) return -1;
      const seen = new Set([c0]), qu = [c0];
      for (let h = 0; h < qu.length && h < 2000; h++) { const c = qu[h], i = c % G.nx, j = (c / G.nx) | 0;
        for (let d = 0; d < 4; d++) { const ni = i + [1, 0, -1, 0][d], nj = j + [0, 1, 0, -1][d]; if (ni < 0 || nj < 0 || ni >= G.nx || nj >= G.ny) continue;
          const nc = nj * G.nx + ni; if (seen.has(nc)) continue; seen.add(nc); if (free(nc)) return nc; if (Math.hypot(G.center(nc)[0] - p[0], G.center(nc)[1] - p[1]) < 2.0) qu.push(nc); } }
      return -1;
    };
    const line = seq => { const P = [G.center(seq[0].q)]; for (let k = 1; k < seq.length; k++) if (seq[k].d !== seq[k - 1].d) P.push(G.center(seq[k - 1].q)); P.push(G.center(seq[seq.length - 1].q)); return HG.clean(P, 1e-7); };
    // uchlarni aniq nuqtaga keltirish: S — boshi, E — oxiri; qo'shni nuqta o'qi bo'yicha suriladi (to'g'ri burchak saqlanadi)
    const hz = (a, b) => Math.abs(a[1] - b[1]) < 1e-9;
    function fixEnds(P, S, E, eAx) {   // eAx — oxirgi (E dan radiatorga) kesma o'qi: 0 — x bo'ylab, 1 — y bo'ylab
      P = P.map(p => p.slice());
      if (P.length === 1) P = [P[0], P[0].slice()];
      const s1 = hz(P[0], P[1]); P[0] = S.slice(); if (s1) P[1][1] = S[1]; else P[1][0] = S[0];
      const n = P.length, e1 = hz(P[n - 2], P[n - 1]);
      if (n === 2) {   // bitta kesma: ikkala uchni bir vaqtda tuzatib bo'lmaydi — L burchak
        const c = eAx === 1 ? [E[0], S[1]] : eAx === 0 ? [S[0], E[1]] : (e1 ? [E[0], S[1]] : [S[0], E[1]]);   // siljish boshida — E ga radiator o'qida kiriladi
        return HG.clean([S.slice(), c, E.slice()], 1e-7);
      }
      P[n - 1] = E.slice(); if (e1) P[n - 2][1] = E[1]; else P[n - 2][0] = E[0];
      return HG.clean(P, 1e-7);
    }
    const orto = P => P.every((p, i) => !i || Math.abs(p[0] - P[i - 1][0]) < 1e-6 || Math.abs(p[1] - P[i - 1][1]) < 1e-6);
    // kesma to'rda yurish mumkinmi: tashqi devor / to'siq / bino tashqarisi yo'q; ichki devor va devor oldi — faqat tik kesib
    const segOk = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.abs(a[0] - b[0]) < 1e-9 ? 1 : 0;
      for (let s = 0; s <= L + 1e-9; s += 0.02) { const t = L ? s / L : 0, c = G.cell([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (c < 0) return false;
        const k = G.kind[c]; if (k === 1) return false; if (k === 2 && G.wdir[c] !== v) return false; } return true; };
    /* burilishlar orasi ≥ 0,3 m (B56-3 (b)): ikki burilish orasidagi qisqa «zinapoya» (oldingi va keyingi kesma bir yo'nalishda) —
       bir tomondagi kesma ikkinchisining chizig'iga suriladi (to'rda yo'l bo'lsa). P — to'liq chiziq (radiator markazlari bilan);
       fh / ft — boshida / oxirida qo'zg'almas nuqtalar soni (manba; radiator markazi va uning oldi E) */
    function dejog(P, fh, ft) {
      fh = fh || 1; ft = ft || 1;
      P = HG.clean(P.map(p => p.slice()), 1e-7);
      for (let guard = 0; guard < 40; guard++) {
        let did = false;
        for (let k = 1; k + 2 < P.length; k++) {
          const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L >= 0.3 - 1e-9) continue;
          const p0 = P[k - 1], p3 = P[k + 2], ax = Math.abs(a[1] - b[1]) < 1e-9 ? 0 : 1;   // ax — qisqa kesma o'qi (0: x bo'ylab)
          const s1 = Math.sign(ax ? a[0] - p0[0] : a[1] - p0[1]), s2 = Math.sign(ax ? p3[0] - b[0] : p3[1] - b[1]);
          if (!s1) continue;
          const ok = Q => { const C = HG.clean(Q, 1e-7); for (let i = 1; i < C.length; i++) if (!segOk(C[i - 1], C[i])) return null; return orto(C) ? C : null; };
          let R = null;
          if (s1 === s2) {   // zinapoya: bir tomondagi kesma ikkinchisining chizig'iga
            const n1 = P.length - 1 - ft;   // shu o'ringacha suriladi
            if (k + 2 <= n1) { const Q = P.map(p => p.slice()); Q[k + 2][ax] = a[ax]; Q.splice(k, 2); R = ok(Q); }
            if (!R && k - 1 >= fh) { const Q = P.map(p => p.slice()); Q[k - 1][ax] = b[ax]; Q.splice(k, 2); R = ok(Q); }
            if (!R && k - 1 === 0 && fh === 1) {   // boshi qo'zg'almas: siljish eng boshiga (manbadan chiqishdagi birinchi kesma — burilishlar orasi emas)
              const S2 = P[0].slice(); S2[ax] = b[ax]; R = ok([P[0].slice(), S2].concat(P.slice(k + 2).map(p => p.slice()))); }
            if (!R) {
              // Agar ikki uchi ham qo'zg'almas bo'lsa: birinchi kesmadan 0.35-0.45 m chetga U-burilish chiqarib, >= 0.3 m qadam yaratamiz
              const off = 0.40;
              for (const sgU of [-1, 1]) {
                if (R) break;
                const dShift = sgU * off;
                const Q = P.map(p => p.slice());
                const mA = a.slice(), mB = a.slice();
                mA[ax] = r4(a[ax] + dShift);
                mB[ax] = mA[ax];
                mB[1 - ax] = r4((a[1 - ax] + p0[1 - ax]) * 0.5);
                // agar birinchi kesma yetarli uzun bo'lsa (p0 dan a gacha >= 0.65 m), a va p0 orasida chetga chiqamiz
                const segPre = Math.abs(a[1 - ax] - p0[1 - ax]);
                if (segPre >= 0.65) {
                  const midV = r4(p0[1 - ax] + Math.sign(a[1 - ax] - p0[1 - ax]) * 0.32);
                  const u1 = p0.slice(); u1[1 - ax] = midV;
                  const u2 = u1.slice(); u2[ax] = r4(b[ax] + sgU * 0.32);
                  const u3 = a.slice(); u3[ax] = u2[ax];
                  const cand = P.slice(0, k).map(p => p.slice()).concat([u1, u2, u3], P.slice(k + 1).map(p => p.slice()));
                  if (Math.abs(u2[ax] - u1[ax]) >= 0.3 - 1e-6 && Math.abs(b[ax] - u3[ax]) >= 0.3 - 1e-6) R = ok(cand);
                }
                const segPost = Math.abs(p3[1 - ax] - b[1 - ax]);
                if (!R && segPost >= 0.65) {
                  const midV2 = r4(b[1 - ax] + Math.sign(p3[1 - ax] - b[1 - ax]) * 0.32);
                  const u1 = a.slice(); u1[ax] = r4(b[ax] + sgU * 0.32);
                  const u2 = u1.slice(); u2[1 - ax] = midV2;
                  const u3 = p3.slice(); u3[1 - ax] = midV2;
                  const cand = P.slice(0, k + 1).map(p => p.slice()).concat([u1, u2, u3], P.slice(k + 2).map(p => p.slice()));
                  if (Math.abs(u1[ax] - a[ax]) >= 0.3 - 1e-6 && Math.abs(u3[ax] - u2[ax]) >= 0.3 - 1e-6) R = ok(cand);
                }
              }
            }
          } else {   // U: o'rta kesma 0,3 m gacha uzaytiriladi — bir tomondagi kesma tashqariga suriladi
            const sg = Math.sign(b[ax] - a[ax]);
            if (k - 1 >= fh) { const Q = P.map(p => p.slice()); Q[k][ax] = Q[k - 1][ax] = r4(b[ax] - sg * 0.3); R = ok(Q); }
            if (!R && k + 2 <= P.length - 1 - ft) { const Q = P.map(p => p.slice()); Q[k + 1][ax] = Q[k + 2][ax] = r4(a[ax] + sg * 0.3); R = ok(Q); }
            if (!R) {
              const segPost = Math.abs(p3[1 - ax] - b[1 - ax]);
              if (segPost >= 0.65) {
                for (const midOff of [0.30, 0.34, 0.50, -0.34]) {
                  if (R) break;
                  for (const dExt of [0.32, 0.40, 0.50]) {
                    if (R) break;
                    const midV = r4(b[1 - ax] + Math.sign(p3[1 - ax] - b[1 - ax]) * midOff);
                    const u1 = a.slice(); u1[ax] = r4(b[ax] + sg * dExt);
                    const u2 = u1.slice(); u2[1 - ax] = midV;
                    const u3 = p3.slice(); u3[1 - ax] = midV;
                    const cand = P.slice(0, k + 1).map(p => p.slice()).concat([u1, u2, u3], P.slice(k + 2).map(p => p.slice()));
                    if (Math.abs(u1[ax] - a[ax]) >= 0.3 - 1e-6 && Math.abs(u3[ax] - u2[ax]) >= 0.3 - 1e-6) R = ok(cand);
                  }
                }
              }
            }
          }
          if (R) { P = R; did = true; break; }
        }
        if (!did) break;
      }
      return P;
    }
    /* d0 — boshlang'ich yo'nalish (radiatordan keyin — xonaga, devorga qaytmaydi); ban — manzilga shu yo'nalishda kelinmaydi
       (radiator tomondan kelib E da orqaga burilish — U) */
    const route = (c0, p0, c1, p1, d0, ban) => {
      const r = HT.astar(G, { q: c0, d: d0 != null ? d0 : dirOf([p1[0] - p0[0], p1[1] - p0[1]]), run: 3 }, new Map([[c1, [0, 1, 2, 3].filter(d => d !== ban)]]), { occ: new Map(), man: '_', circ: '_', ownZone: -1 });
      return r ? line(r.seq) : null;
    };
    const out = { chains: [], risers: [], failed: [] };
    const srcC = nearFree(q.src);
    if (srcC < 0) { out.failed.push({ sabab: 'manba bino ichida emas' }); return out; }   // qozon / shaxta nuqtasi shu qavat rejasidan tashqarida
    // radiator oldi: markazdan xonaga (radiator ramkasi n) 0,3 m — o'sha o'qda
    const T = [];
    (q.rads || []).forEach(t => {
      const r = m.radiators.find(x => x.id === t.id); if (!r) { out.failed.push({ rad: t.id, sabab: 'modelda yo\'q' }); return; }
      const F = HM.radFrame(m, r);
      let fn = F ? F.n : [0, 1], a = null;
      if (F) {
        for (const la0 of [0.3, 0.25, 0.20, 0.15, 0.10]) { a = HT.approachOf(G, t.p, fn, la0, null, 0.2); if (a) break; }
        if (!a) {
          const rfn = [-fn[0], -fn[1]];
          for (const la0 of [0.3, 0.25, 0.20, 0.15, 0.10]) { a = HT.approachOf(G, t.p, rfn, la0, null, 0.2); if (a) { fn = rfn; break; } }
        }
      }
      if (!a) {
        const fc = nearFree(t.p);
        if (fc < 0) { out.failed.push({ rad: t.id, sabab: 'radiator oldi band' }); return; }
        const E0 = G.center(fc).map(r4);
        T.push({ id: t.id, P: t.p, E: E0, c: fc, dn: dirOf([E0[0] - t.p[0], E0[1] - t.p[1]]), ax: Math.abs(fn[0]) >= Math.abs(fn[1]) ? 0 : 1 });
        return;
      }
      const E = [r4(t.p[0] + fn[0] * a.LA), r4(t.p[1] + fn[1] * a.LA)];
      T.push({ id: t.id, P: t.p, E, c: nearFree(E), dn: dirOf(fn), ax: Math.abs(fn[0]) >= Math.abs(fn[1]) ? 0 : 1 });
    });
    // yuqoriga stoyaklar — manbadan
    (q.risers || []).forEach(s => {
      const c = nearFree(s.p), P = c >= 0 && route(srcC, q.src, c, s.p);
      if (!P) { out.failed.push({ key: s.key, sabab: 'stoyakka yo\'l yo\'q' }); return; }
      const F = dejog(fixEnds(P, q.src, s.p)); F.pop(); out.risers.push({ key: s.key, path: F.slice(1) });   // shaxta nuqtasini platforma o'zi qo'yadi
    });
    const D0 = HT.distField(G, [srcC], -1);
    let left = T.filter(t => t.c >= 0 && isFinite(D0[t.c]));
    T.filter(t => !(t.c >= 0 && isFinite(D0[t.c]))).forEach(t => out.failed.push({ rad: t.id, sabab: 'yo\'l yo\'q' }));
    const maxPer = q.luch ? 1 : (q.maxPer || 6);
    while (left.length) {
      let cur = srcC, curP = q.src, curD = null, curC = null; const hops = [];
      for (;;) {
        const D = hops.length ? HT.distField(G, [cur], -1) : D0;
        let best = null; left.forEach(t => { if (!best || D[t.c] < D[best.c]) best = t; });
        if (!best || (hops.length && (hops.length >= maxPer || D[best.c] > D0[best.c] + 1e-9))) break;
        const P = route(cur, curP, best.c, best.E, curD, best.dn);
        left = left.filter(t => t !== best);
        if (!P) { out.failed.push({ rad: best.id, sabab: 'yo\'l yo\'q' }); if (!hops.length) break; continue; }
        const full = (hops.length ? [curC] : []).concat(fixEnds(P, hops.length ? curP : q.src, best.E, best.ax), [best.P]);
        const path = dejog(full, hops.length ? 2 : 1, 2).slice(hops.length ? 1 : 0, -1);
        if (!orto(path)) { out.failed.push({ rad: best.id, sabab: "qiya yo'l" }); continue; }
        hops.push({ rad: best.id, path: hops.length ? path : path.slice(1) });   // birinchi hop boshi — manbaning o'zi (platforma qo'yadi)
        cur = best.c; curP = best.E; curD = best.dn; curC = best.P;
      }
      if (hops.length) out.chains.push({ hops }); else if (!left.length) break;
    }
    out.chains.forEach(ch => ch.hops.forEach(h => { h.path = h.path.map(p => [r4(p[0]), r4(p[1])]); }));
    out.risers.forEach(s => { s.path = s.path.map(p => [r4(p[0]), r4(p[1])]); });
    return out;
  }
  /* ★ I573 · B56-4 · issiq pol PODVODKASI (Muzaffar aka, BUYRUQ B56 §B56-4; S3, 18.10.2026: «Подводка ички девордан … ҳам ўтади ва
     эшик орқали айланиб ҳам ўтади»; tuzatish, 18.10.2026 kechqurun: «Гильза керак эмас, девордан оддий тешик очиб ўтказилади одатда»). Kollektor kirishidan xonadagi kontur kirishigacha (XPS qatlamida) — markaz chizig'i.
       q = { inlet: [x,y], out: [nx,ny] — kollektordan xonaga, targets: [{ rid, E: [x,y] }], modes: { rid: 'auto'|'devor'|'eshik' } }
       → { leads: [{ rid, path, L, v: 'devor'|'eshik', teshik, Ld, Le }], failed: [{ rid, sabab }], kesish }
     Har podvodka uchun ikki yo'l: «devor» — ichki devor tik kesib o'tiladi (oddiy teshik, gilza yo'q); «eshik» — devor tanasi yopiq, faqat eshik o'yig'i.
     Tashqi devor hech qachon kesilmaydi (to'rda tashqi devor — to'siq). 'auto': qisqasi; teng (≤ 5 sm) — eshik (devor teshilmaydi);
     devor teshigi uchun jarima yo'q (S3: ikkalasi teng). kesish — podvodkalarning bir-birini kesishi (metallopolimer / PERT — egilish). */
  function ufhLeads(m, lid, q) {
    q = q || {};
    const G = HT.levelGrid(m, lid), r4 = v => Math.round(v * 10000) / 10000, modes = q.modes || {};
    const dirOf = v => Math.abs(v[0]) >= Math.abs(v[1]) ? (v[0] >= 0 ? 0 : 2) : (v[1] >= 0 ? 1 : 3);
    const isWall = c => G.kind[c] === 2 && !G.band[c];   // devor tanasi (devor oldi 75 mm yo'lagi emas)
    // «eshik» to'ri: devor tanasi yopiq
    const GE = Object.assign({}, G, { kind: Uint8Array.from(G.kind, (k, c) => (k === 2 && !G.band[c]) ? 1 : k), _ab: null, _hf: null });
    const free = (Gx, c) => c >= 0 && (Gx.kind[c] === 0 || Gx.kind[c] === 3);
    const nearFree = (Gx, p) => { let c0 = Gx.cell(p); if (free(Gx, c0)) return c0; if (c0 < 0) return -1;
      const seen = new Set([c0]), qu = [c0];
      for (let h = 0; h < qu.length && h < 2000; h++) { const c = qu[h], i = c % Gx.nx, j = (c / Gx.nx) | 0;
        for (let d = 0; d < 4; d++) { const ni = i + [1, 0, -1, 0][d], nj = j + [0, 1, 0, -1][d]; if (ni < 0 || nj < 0 || ni >= Gx.nx || nj >= Gx.ny) continue;
          const nc = nj * Gx.nx + ni; if (seen.has(nc)) continue; seen.add(nc); if (free(Gx, nc)) return nc; if (Math.hypot(Gx.center(nc)[0] - p[0], Gx.center(nc)[1] - p[1]) < 2.0) qu.push(nc); } }
      return -1; };
    const line = seq => { const P = [G.center(seq[0].q)]; for (let k = 1; k < seq.length; k++) if (seq[k].d !== seq[k - 1].d) P.push(G.center(seq[k - 1].q)); P.push(G.center(seq[seq.length - 1].q)); return HG.clean(P, 1e-7); };
    const plen = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
    const fix = (P, S, E) => { P = P.map(p => p.slice()); if (P.length === 1) P.push(P[0].slice());
      const h1 = Math.abs(P[0][1] - P[1][1]) < 1e-9; P[0] = S.slice(); if (h1) P[1][1] = S[1]; else P[1][0] = S[0];
      const n = P.length, h2 = Math.abs(P[n - 2][1] - P[n - 1][1]) < 1e-9;
      if (n === 2) return HG.clean([S.slice(), h2 ? [E[0], S[1]] : [S[0], E[1]], E.slice()], 1e-7);
      P[n - 1] = E.slice(); if (h2) P[n - 2][1] = E[1]; else P[n - 2][0] = E[0]; return HG.clean(P, 1e-7); };
    const out = { leads: [], failed: [], kesish: 0 };
    const yol = (Gx, E) => {
      const c0 = nearFree(Gx, q.inlet), c1 = nearFree(Gx, E); if (c0 < 0 || c1 < 0) return null;
      const r = HT.astar(Gx, { q: c0, d: dirOf([E[0] - q.inlet[0], E[1] - q.inlet[1]]), run: 3 }, new Map([[c1, [0, 1, 2, 3]]]), { occ: new Map(), man: '_', circ: '_', ownZone: -1 });
      if (!r) return null;
      let gz = 0, inW = false; r.seq.forEach(s => { const w = isWall(s.q); if (w && !inW) gz++; inW = w; });   // devor tanasiga har kirish — bitta teshik (juft bitta teshikdan o'tadi)
      const P = fix(line(r.seq), q.inlet, E); return { P, L: plen(P), gz };
    };
    (q.targets || []).forEach(t => {
      const g = yol(G, t.E), e = yol(GE, t.E), md = modes[t.rid] || 'auto';
      let pick = null;
      if (md === 'devor') pick = g ? { r: g, v: g.gz ? 'devor' : 'eshik' } : null;
      else if (md === 'eshik') pick = e ? { r: e, v: 'eshik' } : null;
      else if (g && e) pick = (e.L <= g.L + 0.05) ? { r: e, v: 'eshik' } : { r: g, v: g.gz ? 'devor' : 'eshik' };
      else if (g || e) pick = g ? { r: g, v: g.gz ? 'devor' : 'eshik' } : { r: e, v: 'eshik' };
      if (!pick) { out.failed.push({ rid: t.rid, sabab: md === 'eshik' ? 'eshikdan yo\'l yo\'q' : 'yo\'l yo\'q' }); return; }
      out.leads.push({ rid: t.rid, path: pick.r.P.map(p => [r4(p[0]), r4(p[1])]), L: r4(pick.r.L), v: pick.v, teshik: pick.v === 'devor' ? pick.r.gz : 0,
        Ld: g ? r4(g.L) : null, Le: e ? r4(e.L) : null });
    });
    // podvodkalar o'zaro kesishishi (umumiy boshi — kollektor oldi — hisobga kirmaydi)
    const segs = out.leads.map(l => { const S = []; for (let i = 1; i < l.path.length; i++) S.push([l.path[i - 1], l.path[i]]); return S; });
    for (let a = 0; a < segs.length; a++) for (let b = a + 1; b < segs.length; b++) {
      let n = 0; segs[a].forEach(([p, r]) => segs[b].forEach(([s, u]) => { const x = HT.crossPt(p, r, s, u); if (x && Math.hypot(x[0] - q.inlet[0], x[1] - q.inlet[1]) > 0.5) n++; }));
      out.kesish += n;
    }
    return out;
  }
  /* ★ B64 · issiq pol podvodkasi «ревитдаги каби»: B64 to'rida (HT.b64) juftlar kollektorning o'z chiqishlariga */
  function ufhPodvodka(m, opts) { return HT.b64(() => trassaRoutes(m, Object.assign({ b64: true }, opts || {}))); }
  /* ★ B64 quvuri (bitta qavat yoki hammasi): 1) xonalar to'pi va tarqatish yo'laklari (HT.bundleRoutes); 2) konturlar — butun zonaga
     (kirish — o'z to'pi oxiri tomonida); 3) trubalar (HT.pipesFromBundles).
     ★ B64-3 (Muzaffar aka 23.10): podvodka xonalargacha penopleks qatlami ichida, o'zi izolyatsiyada — pol yuzasidan joy olmaydi, konturlar
     uning ustidan to'liq yotqiziladi. B64 dagi yo'lak (zona chetini surish, chuqur yo'lak — to'siq, «uzoq konturlar» cheti) olib tashlandi:
     u har xonada 20–40 sm tasmani bo'sh qoldirardi (teplovik 23 %, Dars uyi 28 % qoplanmagan) */
  function ufhB64(m, opts) {
    opts = opts || {}; const res = { levels: {}, failed: [], loopFail: [] };
    return HT.b64(() => {
      const runLv = (lv, reLane) => {
        const lid = lv.id; if (opts.level && lid !== opts.level) return; if (!m.ufhZones.some(z => HM.levelOf(m, z) === lid)) return;
        m.obstacles = (m.obstacles || []).filter(o => !(o.kind === 'b64yo' && HM.levelOf(m, o) === lid));
        let BR = HT.bundleRoutes(m, lid, opts); res.levels[lid] = BR; res.failed.push(...BR.failed);
        const G = BR.G, rooms = m.rooms.filter(r => r.level === lid), { nx, ny, N } = G, gp = G.gp;
        /* ★ B64-3: zona — asl (avvalgi yotqizishdan qisqargan bo'lsa ham) */
        m.ufhZones.filter(z => HM.levelOf(m, z) === lid).forEach(z => { if (z._poly0) { z.polygon = z._poly0.map(p => p.slice()); delete z._poly0; } delete z._qisqardi; delete z._uzoq; });
        HM.touch(m);
        /* ★ B64-3 · kontur kirishi narxi — dum haqiqatda to'rda tortiladi (HT.pipesFromBundles): to'p oxiridan kirish ichkarisigacha xona ichida, hech
           bir to'p tasmasidan o'tmay BFS masofa (m) × 50; yetib bo'lmaydigan kirish (boshqa to'p xonani devor bo'ylab bo'lgan — kirish uning ortida) —
           1e5; to'p oxiridan 0,3 m dan yaqin — +200 (oxirgi qiya ulanishga joy). Avvalgi «L shaklidagi dum» narxi (yo'lak bo'ylab) olib tashlandi */
        const bandOtherMap = new Map();
        const bandOtherOf = B => {
          if (bandOtherMap.has(B)) return bandOtherMap.get(B);
          const bo = new Uint8Array(N);
          BR.bundles.forEach(B2 => { if (B2 === B) return; B2.band.forEach(q => { bo[q] = 1; }); });
          bandOtherMap.set(B, bo);
          return bo;
        };
        const masofa = new Map();
        const masofaOf = B => { if (masofa.has(B)) return masofa.get(B); const K2 = new Int32Array(N).fill(-1), D2 = { at: q => K2[q] < 0 ? Infinity : K2[q] * gp }, room = B.room; masofa.set(B, D2); if (!room) return D2;
          const bo = bandOtherOf(B);
          const inR = new Uint8Array(N), bb = HG.bbox(room.polygon), i0 = Math.max(0, Math.floor((bb[0] - G.x0) / gp) - 1), i1 = Math.min(nx - 1, Math.floor((bb[2] - G.x0) / gp) + 1), j0 = Math.max(0, Math.floor((bb[1] - G.y0) / gp) - 1), j1 = Math.min(ny - 1, Math.floor((bb[3] - G.y0) / gp) + 1);
          for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) { const q = jj * nx + ii; if (G.kind[q] === 0 && !bo[q] && HG.pip(G.center(q), room.polygon)) inR[q] = 1; }
          /* juft (1 katak) boshqa to'pga tegib o'tsa ham — burilishlar uchun yon bo'shliq: boshqa to'plar tasmasi yonidagi 1 katak ham yopiq;
             devor oldi kataklari (faqat tik) — yopiq (dum devor bo'ylab yura olmaydi) */
          BR.bundles.forEach(B2 => { if (B2 === B) return; B2.band.forEach(q => { const i = q % nx, j = (q / nx) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) inR[jj * nx + ii] = 0; } }); });
          const E0 = B.seq[B.seq.length - 1].q;
          const qu = [E0]; K2[E0] = 0;
          for (let h = 0; h < qu.length; h++) { const q = qu[h], i = q % nx, j = (q / nx) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const r = jj * nx + ii; if (!inR[r] || K2[r] >= 0) continue; K2[r] = K2[q] + 1; qu.push(r); } }
          return D2; };
        const taqiq = [];   // ★ B64-3 · tuzatish halqasi: dumi tortilmagan kirishlar (zona, o'rta nuqta, out)
        const reachFor = zone => { const B = BR.bundles.find(b => b.zone === zone.id); if (!B) return () => ({ v: 0 });
          const D2 = masofaOf(B), bandOther = bandOtherOf(B), E0p = G.center(B.seq[B.seq.length - 1].q);
          const ownManId = B.man;
          const otherMansR = m.manifolds.filter(mx => mx.level === lid && mx.kind === 'ufh' && mx.id !== ownManId);
          const otherBandsR = BR.bundles.filter(B2 => B2.man !== ownManId).map(B2 => B2.seq.map(x => G.center(x.q)));
          const crossOtherCost = (A, P) => {
            let add = 0;
            for (const mx of otherMansR) {
              const F2 = HM.manFrame(mx), p1 = [F2.o[0] + F2.n[0] * 1.6, F2.o[1] + F2.n[1] * 1.6];
              if (HT.crossPt(A, P, mx.pos, p1) || HG.distPtSeg(mx.pos, A, P) < 0.45) { add += 3500; break; }
            }
            for (const lineB of otherBandsR) {
              for (let bi = 1; bi < lineB.length; bi += 3) {
                const bn = lineB[Math.min(lineB.length - 1, bi + 2)];
                if (HT.crossPt(A, P, lineB[bi - 1], bn)) { add += 2500; return add; }
              }
            }
            return add;
          };
          /* juft kirishdan 0,15–0,3 m narida tugaydi (oxirgi qiyaga joy; kirishga istalgan yo'nalishdan — tik tirsak) — 4 yo'nalishdagi shunday kataklardan
             eng yaqini, kirish bilan orasida to'p tasmasi bo'lmasa. Taxmin xato bo'lsa — tuzatish halqasi (taqiq) */
          const mansR = m.manifolds.filter(mx => mx.level === lid && mx.kind === 'ufh').map(mx => ({ Fm: HM.manFrame(mx), hU: HT.manHalfU(m, mx), multi: m.ufhZones.filter(z2 => (z2.manifoldK || z2.manifold) === mx.id).length > 1 }));
          const f = (M, out) => { const o = out || [0, 0]; if (taqiq.some(t => t.zone === zone.id && Math.abs(t.M[0] - M[0]) + Math.abs(t.M[1] - M[1]) < 0.3)) return { v: 1e5 + Math.min(2500, HG.d2(E0p, M) * 15) + crossOtherCost(E0p, M) };
            if (mansR.some(({ Fm, hU, multi }) => { const dx = M[0] - Fm.o[0], dy = M[1] - Fm.o[1], lu = dx * Fm.u[0] + dy * Fm.u[1], ln = dx * Fm.n[0] + dy * Fm.n[1]; return (Math.abs(lu) < hU + 0.02 && ln > -0.12 && ln < 0.28) || (multi && ln > -0.12 && ln < 0.15 && Math.abs(lu) < hU + 0.35); })) return { v: 1e4 };
            let best = Infinity;
            const dirs = [
              { v: [o[0], o[1]], pen: 0, sOffs: [0] },
              { v: [o[1], -o[0]], pen: 0.08, sOffs: [0, 1, 2, 3] },
              { v: [-o[1], o[0]], pen: 0.08, sOffs: [0, 1, 2, 3] },
              { v: [-o[0], -o[1]], pen: 0.70, sOffs: [0, 1, 2] }
            ];
            for (const { v, pen, sOffs } of dirs) {
              const ks = G.kind[G.cell([M[0] - v[0] * gp * 3, M[1] - v[1] * gp * 3])] === 2 ? [3, 4, 5, 6, 7, 8, 9] : [3, 4, 5, 6];
              for (const sOff of sOffs) {
                const M0 = [M[0] - o[0] * gp * sOff, M[1] - o[1] * gp * sOff];
                const cNear = G.cell([M0[0] + v[0] * gp, M0[1] + v[1] * gp]), dNear = cNear >= 0 ? D2.at(cNear) : Infinity;
                for (const k of ks) {
                  const c = G.cell([M0[0] + v[0] * gp * k, M0[1] + v[1] * gp * k]);
                  if (c < 0) continue;
                  const dVal = D2.at(c); if (!isFinite(dVal)) continue;
                  const uPen = (isFinite(dNear) && dVal > dNear + 0.02) ? 0.55 : 0;
                  const cand = 50 * (dVal + pen + uPen) + (dVal < 0.05 ? 30 : 0);
                  if (!(cand < best)) continue;
                  let ochiq = true; for (let t = 0; t < k && ochiq; t++) { const c2 = G.cell([M0[0] + v[0] * gp * t, M0[1] + v[1] * gp * t]); if (c2 >= 0 && bandOther[c2]) ochiq = false; }
                  if (ochiq) best = cand;
                }
              }
            }
            return { v: isFinite(best) ? best : (1e5 + Math.min(2500, HG.d2(E0p, M) * 15) + crossOtherCost(E0p, M)) }; };
          f._targetM = E0p;
          return f; };
        /* ★ B64-3: tranzit to'p (B2.zone !== z.id) xona devorining chetidan (wall <= 0.58 m, uzunlik >= 0.55 m) yurganda xona spirali
           haqiqiy tutam kengligi + 0.04 m (maks 0.58 m) chekinadi (b64yo); shuningdek oddiy zoneLoops xonalarida kollektor shkafi + old yelpig'ichi ham cheklanadi */
        const wallB = BR.wall;
        const zonesLv = m.ufhZones.filter(z => HM.levelOf(m, z) === lid);
        const manApronRect = (mx, zbb, zPoly, deep) => {
          let edP = 1e9;
          for (let i = 0; i < zPoly.length; i++) {
            const a = zPoly[i], b = zPoly[(i + 1) % zPoly.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
            const t = l2 > 1e-12 ? Math.max(0, Math.min(1, ((mx.pos[0] - a[0]) * dx + (mx.pos[1] - a[1]) * dy) / l2)) : 0;
            edP = Math.min(edP, Math.hypot(mx.pos[0] - a[0] - t * dx, mx.pos[1] - a[1] - t * dy));
          }
          if (edP > 0.25) return null;
          const Fm2 = HM.manFrame(mx);
          const halfU = HT.manHalfU(m, mx);
          const physU = HT.manHalfU(m, mx, null, true);
          let uMinZ = 1e9, uMaxZ = -1e9;
          for (const pz of zPoly) { const u = (pz[0] - Fm2.o[0]) * Fm2.u[0] + (pz[1] - Fm2.o[1]) * Fm2.u[1]; uMinZ = Math.min(uMinZ, u); uMaxZ = Math.max(uMaxZ, u); }
          const loU = -uMinZ < halfU + 0.24 ? Math.min(halfU, physU) : halfU;
          const hiU = uMaxZ < halfU + 0.24 ? Math.min(halfU, physU) : halfU;
          // deep=true (willWeave zaxirasi) yelpig'ich chiqishi uchun 0.45 m qoldiradi; tor koridorda (< 1.6m) 0.305 m qatorni saqlaydi
          const maxLn = deep ? (Math.min(zbb[2] - zbb[0], zbb[3] - zbb[1]) < 1.6 ? 0.305 : 0.45) : 0.24;
          const corners = [[-loU, -0.12], [hiU, -0.12], [hiU, maxLn], [-loU, maxLn]].map(([lu, ln]) => [Fm2.o[0] + Fm2.u[0] * lu + Fm2.n[0] * ln, Fm2.o[1] + Fm2.u[1] * lu + Fm2.n[1] * ln]);
          const mb2 = HG.bbox(corners);
          const cx0 = Math.max(zbb[0], mb2[0]), cy0 = Math.max(zbb[1], mb2[1]), cx1 = Math.min(zbb[2], mb2[2]), cy1 = Math.min(zbb[3], mb2[3]);
          return (cx1 - cx0 > 0.10 && cy1 - cy0 > 0.10) ? [cx0, cy0, cx1, cy1] : null;
        };
        const weaveManByZone = new Map();
        if (wallB) {
          zonesLv.forEach(z => {
            const zbb = HG.bbox(z.polygon), zW = zbb[2] - zbb[0], zH = zbb[3] - zbb[1];
            const zRects = [];
            const rmZ = HM.get(m, z.room), polyH = (rmZ && rmZ.polygon) || z.polygon;
            const ownB = BR.bundles.find(b => b.zone === z.id);
            const hasOwnBundle = !z._qisqardi && !taqiq.some(t => t.zone === z.id) && !!ownB && !!(ownB.seq && ownB.seq.length);
            const Eown = ownB && ownB.seq && ownB.seq.length ? G.center(ownB.seq[ownB.seq.length - 1].q) : null;
            const zpClean = HG.cleanPoly(z.polygon, 1e-9);
            const nonYoObs = (m.obstacles || []).some(o => o.kind !== 'b64yo' && HM.levelOf(m, o) === lid && (o.zoneId === z.id || o.room === z.room));
            const optsCodesZ = opts.codes && opts.codes[z.id];
            const willWeave = hasOwnBundle && !nonYoObs && !optsCodesZ && !!HG.asRect(zpClean);
            const homeMxs = m.manifolds.filter(mx => mx.level === lid && mx.kind === 'ufh' && (HG.pip(mx.pos, polyH) || HG.pip([HM.manFrame(mx).o[0] + HM.manFrame(mx).n[0] * 0.12, HM.manFrame(mx).o[1] + HM.manFrame(mx).n[1] * 0.12], polyH)));
            const isHomeManZ = hasOwnBundle && homeMxs.length > 0;
            if (willWeave && homeMxs.length) weaveManByZone.set(z.id, homeMxs[0]);
            if (isHomeManZ) {
              if (!willWeave) {
                homeMxs.forEach((mx, mi) => {
                  const rcM = manApronRect(mx, zbb, z.polygon, false);
                  if (rcM) m.obstacles.push({ id: 'B64YO_' + z.id + '_HM' + mi, level: lid, room: z.room, kind: 'b64yo', zoneId: z.id, keepMan: true, polygon: HG.rectPoly(rcM[0], rcM[1], rcM[2], rcM[3]) });
                });
              }
              return;
            }
            if (Math.min(zW, zH) >= 1.6) BR.bundles.forEach((B2) => {
              if (B2.zone === z.id) return;
              const nB2 = Math.max(1, (m.ufhLoops.filter(l => l.zone === B2.zone).length || Math.round((HM.get(m, B2.zone) || {}).loopsN || 1)));
              const capW = Math.min(0.58, Math.max(0.18, 2 * nB2 * HT.TOP_D + 0.04));
              const hit = [];
              B2.band.forEach(q => {
                if (G.kind[q] !== 0 || wallB[q] > 0.58) return;
                const cp = G.center(q);
                if (cp[0] < zbb[0] || cp[0] > zbb[2] || cp[1] < zbb[1] || cp[1] > zbb[3]) return;
                if (HG.pip(cp, z.polygon)) hit.push(q);
              });
              if (!hit.length) return;
              const hSet = new Set(hit), hVis = new Set();
              hit.forEach(q0 => {
                if (hVis.has(q0)) return;
                const st = [q0], comp = []; hVis.add(q0);
                while (st.length) {
                  const q = st.pop(); comp.push(q);
                  const qi = q % nx, qj = (q / nx) | 0;
                  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => {
                    const ni = qi + di, nj = qj + dj; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) return;
                    const nq = nj * nx + ni; if (hSet.has(nq) && !hVis.has(nq)) { hVis.add(nq); st.push(nq); }
                  });
                }
                let rx0 = 1e9, ry0 = 1e9, rx1 = -1e9, ry1 = -1e9;
                comp.forEach(q => { const cp = G.center(q); rx0 = Math.min(rx0, cp[0] - gp / 2); rx1 = Math.max(rx1, cp[0] + gp / 2); ry0 = Math.min(ry0, cp[1] - gp / 2); ry1 = Math.max(ry1, cp[1] + gp / 2); });
                const cw = rx1 - rx0, ch = ry1 - ry0;
                if (Math.max(cw, ch) < 0.55 || Math.min(cw, ch) > 0.58) return;
                const x0 = Math.max(zbb[0], rx0 - 0.04), y0 = Math.max(zbb[1], ry0 - 0.04);
                const x1 = Math.min(zbb[2], rx1 + 0.04), y1 = Math.min(zbb[3], ry1 + 0.04);
                const dL = Math.abs(x0 - zbb[0]), dR = Math.abs(zbb[2] - x1), dB = Math.abs(y0 - zbb[1]), dT = Math.abs(zbb[3] - y1);
                const mnEdge = Math.min(dL, dR, dB, dT);
                if (mnEdge > 0.25) return;
                const nearOwnEntry = Eown && Math.abs(cw >= ch ? ((dB <= dT ? zbb[1] : zbb[3]) - Eown[1]) : ((dL <= dR ? zbb[0] : zbb[2]) - Eown[0])) < 0.35;
                if (nearOwnEntry) return;
                if (cw >= ch) {
                  if (dB <= dT && y1 - zbb[1] <= 0.65) zRects.push([x0, zbb[1], x1, Math.min(zbb[1] + capW, y1 + 0.04)]);
                  else if (zbb[3] - y0 <= 0.65) zRects.push([x0, Math.max(zbb[3] - capW, y0 - 0.04), x1, zbb[3]]);
                } else {
                  if (dL <= dR && x1 - zbb[0] <= 0.65) zRects.push([zbb[0], y0, Math.min(zbb[0] + capW, x1 + 0.04), y1]);
                  else if (zbb[2] - x0 <= 0.65) zRects.push([Math.max(zbb[2] - capW, x0 - 0.04), y0, zbb[2], y1]);
                }
              });
            });
            zRects.forEach((rc2, ri2) => {
              if (rc2[2] - rc2[0] > 0.05 && rc2[3] - rc2[1] > 0.05) {
                m.obstacles.push({ id: 'B64YO_' + z.id + '_' + ri2, level: lid, room: z.room, kind: 'b64yo', zoneId: z.id, polygon: HG.rectPoly(rc2[0], rc2[1], rc2[2], rc2[3]) });
              }
            });
          });
          HM.touch(m);
        }
        const loopHitsMan = (path, mx) => {
          const Fm = HM.manFrame(mx), hU = HT.manHalfU(m, mx);
          for (let i = 1; i < path.length; i++) {
            const a = path[i - 1], b = path[i], ns = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
            for (let st = 0; st <= ns; st++) {
              const t = st / ns, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
              const dx = px - Fm.o[0], dy = py - Fm.o[1], lu = dx * Fm.u[0] + dy * Fm.u[1], ln = dx * Fm.n[0] + dy * Fm.n[1];
              if (Math.abs(lu) < hU + 0.005 && ln > -0.105 && ln < 0.305) return true;
            }
          }
          return false;
        };
        const tryDeflectLoop = (l, mx) => {
          const Fm = HM.manFrame(mx), hU = HT.manHalfU(m, mx);
          const toUV = p => { const dx = p[0] - Fm.o[0], dy = p[1] - Fm.o[1]; return [dx * Fm.u[0] + dy * Fm.u[1], dx * Fm.n[0] + dy * Fm.n[1]]; };
          const toXY = (u, n) => [+(Fm.o[0] + Fm.u[0] * u + Fm.n[0] * n).toFixed(4), +(Fm.o[1] + Fm.u[1] * u + Fm.n[1] * n).toFixed(4)];
          const uvs = l.path.map(toUV), segs = [];
          for (let i = 1; i < uvs.length; i++) {
            const [u0, n0] = uvs[i - 1], [u1, n1] = uvs[i];
            if (Math.abs(n0 - n1) < 0.015 && n0 >= -0.12 && n0 <= 1.0 && Math.max(u0, u1) > -hU - 0.02 && Math.min(u0, u1) < hU + 0.02 && Math.abs(u1 - u0) > 0.05) {
              segs.push({ i, u0, u1, n: (n0 + n1) / 2 });
            }
          }
          const nVals = [];
          segs.forEach(sg => { if (!nVals.some(v => Math.abs(v - sg.n) < 0.03)) nVals.push(sg.n); });
          nVals.sort((a, b) => a - b);
          if (!nVals.length || nVals[0] >= 0.308) return false;
          const zL = HM.get(m, l.zone);
          const hasEz = !!(zL && zL.edgeZone && (+zL.edgeZone.area > 0 || +zL.edgeZone.width > 0) && +zL.edgeZone.pitch > 0.04);
          const minDefSep = hasEz ? 0.088 : 0.045;
          const targets = []; let minAllowed = 0.308;
          for (let k = 0; k < nVals.length; k++) {
            if (nVals[k] >= minAllowed) break;
            targets.push({ nv: nVals[k], targetN: minAllowed });
            minAllowed += hasEz ? 0.095 : 0.048;
          }
          const padStep = 0.035;
          for (let k = 0; k < targets.length; k++) {
            const uLim = hU + 0.015 + k * padStep;
            for (const ts of segs.filter(sg => Math.abs(sg.n - targets[k].nv) < 0.03)) {
              if (Math.min(ts.u0, ts.u1) > -uLim || Math.max(ts.u0, ts.u1) < uLim) return false;
            }
          }
          const out = [];
          const pushPt = xy => { if (!out.length || Math.hypot(xy[0] - out[out.length - 1][0], xy[1] - out[out.length - 1][1]) > 1e-4) out.push(xy); };
          for (let i = 0; i < uvs.length; i++) {
            const [u, n] = uvs[i];
            if (i > 0) {
              const [up, np] = uvs[i - 1];
              const kIdx = Math.abs(np - n) < 0.015 ? targets.findIndex(x => Math.abs(x.nv - n) < 0.025) : -1;
              if (kIdx >= 0) {
                const tg = targets[kIdx], uLim = hU + 0.015 + kIdx * padStep, lo = -uLim, hi = uLim;
                if (Math.max(up, u) > hi && Math.min(up, u) < lo) {
                  const sgn = u > up ? 1 : -1;
                  pushPt(toXY(sgn > 0 ? lo : hi, n));
                  pushPt(toXY(sgn > 0 ? lo : hi, tg.targetN));
                  pushPt(toXY(sgn > 0 ? hi : lo, tg.targetN));
                  pushPt(toXY(sgn > 0 ? hi : lo, n));
                }
              }
            }
            pushPt(toXY(u, n));
          }
          for (let i = 1; i < out.length; i++) {
            if (Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]) < 0.005) return false;
          }
          for (let i = 1; i < out.length; i++) for (let j = i + 2; j < out.length; j++) {
            if (i === 1 && j === out.length - 1) continue;
            if (HG.segInt(out[i - 1], out[i], out[j - 1], out[j], -1e-6)) return false;
            if (hasEz && HG.d2(out[i - 1], out[i]) > 0.01 && HG.d2(out[j - 1], out[j]) > 0.01) {
              const a = out[i - 1], c = out[i], e = out[j - 1], f = out[j];
              const h1 = Math.abs(a[1] - c[1]) < 1e-4, h2 = Math.abs(e[1] - f[1]) < 1e-4;
              const v1 = Math.abs(a[0] - c[0]) < 1e-4, v2 = Math.abs(e[0] - f[0]) < 1e-4;
              if (h1 && h2 && Math.min(Math.max(a[0], c[0]), Math.max(e[0], f[0])) - Math.max(Math.min(a[0], c[0]), Math.min(e[0], f[0])) > 0.04 && Math.abs(a[1] - e[1]) < minDefSep) return false;
              if (v1 && v2 && Math.min(Math.max(a[1], c[1]), Math.max(e[1], f[1])) - Math.max(Math.min(a[1], c[1]), Math.min(e[1], f[1])) > 0.04 && Math.abs(a[0] - e[0]) < minDefSep) return false;
            }
          }
          if (zL) {
            const onZ = q => { for (let i = 0; i < zL.polygon.length; i++) if (HG.distPtSeg(q, zL.polygon[i], zL.polygon[(i + 1) % zL.polygon.length]) < 1e-3) return true; return false; };
            if (out.some(q => !HG.pip(q, zL.polygon) && !onZ(q))) return false;
          }
          for (const l2 of m.ufhLoops.filter(x => x !== l && HM.levelOf(m, x) === lid)) {
            for (let i = 1; i < out.length; i++) for (let j = 1; j < l2.path.length; j++) {
              if (HG.segInt(out[i - 1], out[i], l2.path[j - 1], l2.path[j], -1e-6)) return false;
            }
          }
          if (loopHitsMan(out, mx)) return false;
          l.path = out; l.entry = out[0]; l.exit = out[out.length - 1];
          HM.regenPorts(m, l);
          return true;
        };
        const fixManHitsOnLevel = () => {
          const badZones = new Set();
          const mansL = m.manifolds.filter(x => x.level === lid && x.kind === 'ufh');
          for (const l of m.ufhLoops.filter(x => HM.levelOf(m, x) === lid)) {
            if (l._b64Lead) continue;
            const zLoop = HM.get(m, l.zone), zpL = zLoop && zLoop.polygon;
            for (const mx of mansL) {
              if (zpL) {
                let edP = 1e9;
                for (let i = 0; i < zpL.length; i++) {
                  const a = zpL[i], b = zpL[(i + 1) % zpL.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
                  const t = l2 > 1e-12 ? Math.max(0, Math.min(1, ((mx.pos[0] - a[0]) * dx + (mx.pos[1] - a[1]) * dy) / l2)) : 0;
                  edP = Math.min(edP, Math.hypot(mx.pos[0] - a[0] - t * dx, mx.pos[1] - a[1] - t * dy));
                }
                if (edP > 0.25) continue;
              }
              if (loopHitsMan(l.path, mx) && !tryDeflectLoop(l, mx)) badZones.add(l.zone);
            }
          }
          return [...badZones];
        };
        const weaveIdxMap = {};
        const b64Ctx = { BR, bundleOf: z => BR.bundles.find(b => b.zone === z.id), allowWeave: z => !z._qisqardi && !taqiq.some(t => t.zone === z.id), weaveIdx: z => weaveIdxMap[z.id] != null ? weaveIdxMap[z.id] : null };
        const codesOpt = opts.codes || undefined;
        const o2 = { failed: [], zones: [] }; trassaLoops(m, { level: lid, reachFor, b64Ctx, codes: codesOpt, onZone: opts.onZone }, o2);
        /* ★ B64-3 · himoya: b64yo chekinishi tufayli kontur sig'may qolgan tor xonalarda faqat shu xonaning tranzit b64yo sini olib tashlab qayta yotqiziladi (kollektor shkafi saqlanadi) */
        const yoFailed = o2.failed.filter(zid => (m.obstacles || []).some(o => o.kind === 'b64yo' && !o.keepMan && o.zoneId === zid));
        if (yoFailed.length) {
          const ySet = new Set(yoFailed);
          m.obstacles = (m.obstacles || []).filter(o => !(o.kind === 'b64yo' && !o.keepMan && ySet.has(o.zoneId)));
          HM.touch(m);
          const oYo = { failed: [], zones: [] };
          trassaLoops(m, { level: lid, zones: yoFailed, reachFor, b64Ctx, codes: codesOpt, onZone: opts.onZone }, oYo);
          o2.failed = o2.failed.filter(id => !ySet.has(id) || oYo.failed.includes(id));
          if (oYo.zones) o2.zones = (o2.zones || []).concat(oYo.zones);
        }
        const needManObsZones = fixManHitsOnLevel();
        if (needManObsZones.length) {
          let addedM = false;
          needManObsZones.forEach(zid => {
            const z = HM.get(m, zid); if (!z) return;
            const zbb = HG.bbox(z.polygon);
            m.manifolds.filter(mx => mx.level === lid && mx.kind === 'ufh').forEach((mx, mi) => {
              const Fm2 = HM.manFrame(mx), tip = [Fm2.o[0] + Fm2.n[0] * 0.25, Fm2.o[1] + Fm2.n[1] * 0.25];
              if (!HG.pip(mx.pos, z.polygon) && !HG.pip(tip, z.polygon)) return;
              const isWm = weaveManByZone.has(zid) && weaveManByZone.get(zid) === mx;
              const rcM = manApronRect(mx, zbb, z.polygon, isWm);
              if (rcM) {
                m.obstacles.push({ id: 'B64YO_' + zid + '_M' + mi, level: lid, room: z.room, kind: 'b64yo', zoneId: zid, keepMan: true, polygon: HG.rectPoly(rcM[0], rcM[1], rcM[2], rcM[3]) });
                addedM = true;
              }
            });
          });
          if (addedM) {
            HM.touch(m);
            const oMan = { failed: [], zones: [] };
            trassaLoops(m, { level: lid, zones: needManObsZones, reachFor, b64Ctx, codes: codesOpt, onZone: opts.onZone }, oMan);
            o2.failed = o2.failed.filter(id => !needManObsZones.includes(id) || oMan.failed.includes(id));
            fixManHitsOnLevel();
          }
        }
        /* yotqizilmagan zona (tor qanot / o'yiq): ichidagi eng katta to'rtburchakda yana bir marta — tor qism konturisiz qoladi (natija kartasi
           qoplanmagan qismni ko'rsatadi); asl zona _poly0 da — keyingi yotqizishda qaytariladi */
        const again = o2.failed.filter(id => { const z = HM.get(m, id), mr = z && HU.mainRect(z.polygon); if (!mr || (mr.x1 - mr.x0) < 0.8 || (mr.y1 - mr.y0) < 0.8) return false;
          z._poly0 = z.polygon.map(p => p.slice()); z.polygon = HG.rectPoly(mr.x0, mr.y0, mr.x1, mr.y1); z._qisqardi = true; return true; });
        if (again.length) { const o3 = { failed: [], zones: [] }; HM.touch(m); trassaLoops(m, { level: lid, zones: again, reachFor, b64Ctx, codes: codesOpt }, o3); o2.failed = o2.failed.filter(id => !again.includes(id) || o3.failed.includes(id)); if (o3.why) o2.why = (o2.why || []).concat(o3.why); }
        res.loopFail.push(...o2.failed); if (o2.why) (res.loopWhy = res.loopWhy || []).push(...o2.why);
        /* ★ B64-3 · tuzatish halqasi: juft dumi to'rda tortilmasa (narx taxmini router'dan farq qilgan) — o'sha kirish taqiqlanadi, zona konturlari
           qayta yotqiziladi, trubalar qayta quriladi (≤ 6 marta; taqiq — joy bo'yicha, 0,3 m). Zona umuman yotqizilmay qolsa — oxirgi taqiq qaytariladi (avvalgi yotqizish) */
        const pipeX = PPl => {
          let kx = 0; const S = [];
          PPl.pipes.forEach(P => P.pipes.forEach(pp => {
            const q = pp.p3 || pp.pts || [], sg = [];
            let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
            for (let i = 1; i < q.length; i++) if (Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) > 1e-6) {
              sg.push([q[i - 1], q[i]]);
              bx0 = Math.min(bx0, q[i - 1][0], q[i][0]); by0 = Math.min(by0, q[i - 1][1], q[i][1]);
              bx1 = Math.max(bx1, q[i - 1][0], q[i][0]); by1 = Math.max(by1, q[i - 1][1], q[i][1]);
            }
            if (sg.length) S.push({ sg, bx0, by0, bx1, by1 });
          }));
          for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
            if (S[i].bx1 < S[j].bx0 - 1e-5 || S[j].bx1 < S[i].bx0 - 1e-5 || S[i].by1 < S[j].by0 - 1e-5 || S[j].by1 < S[i].by0 - 1e-5) continue;
            for (const [a, b] of S[i].sg) for (const [c, d] of S[j].sg) if (HG.segInt(a, b, c, d, -1e-6)) kx++;
          }
          return kx;
        };
        const pipeLoopX = PPl => {
          let cross = 0, overlap = 0;
          const allLoops = m.ufhLoops.filter(l => HM.levelOf(m, l) === lid);
          const badZones = new Set(), badLoops = [];
          PPl.pipes.forEach(P => {
            const l = P.loop;
            if (!l || l._b64Lead) return;
            const z = HM.get(m, l.zone);
            const rmLoops = z ? allLoops.filter(x => { const zx = HM.get(m, x.zone); return zx && zx.room === z.room; }) : [l];
            const st = HT.loopCrossStats(P.pipes.map(pp => pp.pts || []), rmLoops, l);
            if (st.tot > 0) {
              cross += st.cross; overlap += st.overlap;
              badZones.add(l.zone);
              badLoops.push({ l, cnt: st.tot, ptsList: P.pipes.map(pp => pp.pts || []) });
            }
          });
          return { cross, overlap, tot: cross + overlap, badZones: [...badZones], badLoops };
        };
        const clonePipesArr = ps => (ps || []).map(P => ({
          loop: P.loop,
          man: P.man,
          zone: P.zone,
          pipes: (P.pipes || []).map(pp => Object.assign({}, pp, {
            pts: pp.pts ? pp.pts.map(q => q.slice()) : pp.pts,
            plan: pp.plan ? pp.plan.map(q => q.slice()) : pp.plan,
            p3: pp.p3 ? pp.p3.map(q => q.slice()) : pp.p3,
            insIv: pp.insIv ? pp.insIv.map(q => q.slice()) : pp.insIv
          }))
        }));
        const snapState = PPl => ({
          PP: Object.assign({}, PPl, { pipes: clonePipesArr(PPl && PPl.pipes), fail: (PPl && PPl.fail ? PPl.fail.slice() : []) }),
          loops: JSON.parse(JSON.stringify(m.ufhLoops)),
          mans: new Map(m.manifolds.map(x => [x.id, (x.members || []).slice()])),
          obs: (m.obstacles || []).slice(),
          tq: taqiq.length
        });
        const restoreSnap = st => {
          taqiq.length = st.tq; m.ufhLoops = st.loops;
          if (st.obs) m.obstacles = st.obs.slice();
          m.manifolds.forEach(x => { if (st.mans.has(x.id)) x.members = st.mans.get(x.id); });
          HM.touch(m); m.ufhLoops.filter(l => HM.levelOf(m, l) === lid).forEach(l => HM.regenPorts(m, l));
          const lpById = new Map(m.ufhLoops.map(l => [l.id, l]));
          const ppRest = Object.assign({}, st.PP, { pipes: clonePipesArr(st.PP && st.PP.pipes), fail: (st.PP && st.PP.fail ? st.PP.fail.slice() : []) });
          ppRest.pipes.forEach(P => { if (P.loop && P.loop.id && lpById.has(P.loop.id)) P.loop = lpById.get(P.loop.id); });
          return ppRest;
        };
        const isBadFail = f => f.loop && (f.why === 'dum tortilmadi' || f.why === 'kirish yo\'lakdan sayoz');
        const manHitsCount = () => {
          let mh = 0;
          const mansL = m.manifolds.filter(x => x.level === lid && x.kind === 'ufh');
          if (!mansL.length) return 0;
          for (const l of m.ufhLoops.filter(x => HM.levelOf(m, x) === lid && !x._b64Lead)) {
            const zLoop = HM.get(m, l.zone), zpL = zLoop && zLoop.polygon;
            for (const mx of mansL) {
              if (zpL) {
                let edP = 1e9;
                for (let i = 0; i < zpL.length; i++) {
                  const a = zpL[i], b = zpL[(i + 1) % zpL.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
                  const t = l2 > 1e-12 ? Math.max(0, Math.min(1, ((mx.pos[0] - a[0]) * dx + (mx.pos[1] - a[1]) * dy) / l2)) : 0;
                  edP = Math.min(edP, Math.hypot(mx.pos[0] - a[0] - t * dx, mx.pos[1] - a[1] - t * dy));
                }
                if (edP > 0.25) continue;
              }
              if (loopHitsMan(l.path, mx)) mh++;
            }
          }
          return mh;
        };
        const ppKey = PPl => [pipeX(PPl), pipeLoopX(PPl).tot, PPl.fail.length, manHitsCount(), PPl.fail.filter(isBadFail).length];
        const betterPPKey = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
        let PP = HT.pipesFromBundles(m, lid, BR);
        let bestSt = snapState(PP), bestKey = ppKey(PP);
        for (let it = 0; it < (reLane ? 2 : 6); it++) { const bad = PP.fail.filter(isBadFail); if (!bad.length) break;
          const zs = new Set(), yangi = []; bad.forEach(f => { const l = m.ufhLoops.find(x => x.id === f.loop); if (!l || zs.has(l.zone + l.id)) return; const M = [(l.entry[0] + l.exit[0]) / 2, (l.entry[1] + l.exit[1]) / 2]; if (reachFor(HM.get(m, l.zone))(M, l.out).v >= 1e5) return; zs.add(l.zone); zs.add(l.zone + l.id); yangi.push({ zone: l.zone, M, out: l.out }); });
          if (!yangi.length) break;
          const Z = [...new Set(yangi.map(t => t.zone))]; taqiq.push(...yangi); const o6 = { failed: [], zones: [] }; trassaLoops(m, { level: lid, zones: Z, reachFor, b64Ctx, codes: codesOpt }, o6);
          if (o6.failed.length) { yangi.forEach(t => { if (o6.failed.includes(t.zone)) taqiq.splice(taqiq.indexOf(t), 1); }); trassaLoops(m, { level: lid, zones: o6.failed, reachFor, b64Ctx, codes: codesOpt }, { failed: [], zones: [] }); }
          PP = HT.pipesFromBundles(m, lid, BR);
          if (!o6.failed.length) {
            const kCur = ppKey(PP);
            if (betterPPKey(kCur, bestKey)) { bestSt = snapState(PP); bestKey = kCur; }
          }
        }
        if (betterPPKey(bestKey, ppKey(PP))) PP = restoreSnap(bestSt);
        /* ★ B64-4 · agar biron konturda teskari U-kirish (tier2) qolgan bo'lsa — xavfsiz snapshot bilan boshqa burchakka ko'chirib ko'riladi */
        for (let it = 0; it < (reLane ? 1 : 3) && PP.tier2 && PP.tier2.length; it++) {
          const zs = new Set(), yangi = [];
          PP.tier2.forEach(lid2 => { const l = m.ufhLoops.find(x => x.id === lid2); if (!l || zs.has(l.zone + l.id)) return;
            const e0 = l._origEnds ? l._origEnds.p0 : l.entry, x0 = l._origEnds ? l._origEnds.pN : l.exit, M = [(e0[0] + x0[0]) / 2, (e0[1] + x0[1]) / 2];
            if (reachFor(HM.get(m, l.zone))(M, l.out).v >= 1e5) return; zs.add(l.zone + l.id); yangi.push({ zone: l.zone, M, out: l.out }); });
          if (!yangi.length) break;
          const Z = [...new Set(yangi.map(t => t.zone))], st7 = snapState(PP), k7 = ppKey(PP), t20 = PP.tier2.length;
          taqiq.push(...yangi); const o7 = { failed: [], zones: [] }; trassaLoops(m, { level: lid, zones: Z, reachFor, b64Ctx, codes: codesOpt }, o7);
          if (o7.failed.length) { PP = restoreSnap(st7); break; }
          const PP2 = HT.pipesFromBundles(m, lid, BR), k72 = ppKey(PP2);
          if (k72[0] <= k7[0] && k72[1] <= k7[1] && k72[2] <= k7[2] && (PP2.tier2 ? PP2.tier2.length : 0) < t20) PP = PP2;
          else { PP = restoreSnap(st7); break; }
        }
        /* ★ I824 · I834 · B64-6 · podvodka × kontur kesishish / ustma-ust yopishishni 0 ga tushirish:
           1) avval kirish burchagini o'zgartirib ko'rish (taqiq);
           2) kollektor/perimetr devori bo'ylab toza podvodka yo'lagi (b64yo) ajratish;
           3) ko'p konturli xonada majburiy codes kesishuv bersa — eng toza burchak/weave ga moslash */
        const lvLoopsN = m.ufhLoops.filter(l => HM.levelOf(m, l) === lid).length;
        if (!reLane) {
          const isSlowZone = zb => zb && ((!b64Ctx.bundleOf(zb) && (zb.loopsN || 1) >= 3) || ((zb.loopsN || 1) >= 4 && Math.abs(HG.area(zb.polygon)) > 35));
          let curPLX = pipeLoopX(PP);
          const skipToReLane = lvLoopsN >= 14 && curPLX.tot >= 16 && !codesOpt && !opts.zones;
          if (curPLX.tot > 0 && !skipToReLane) {
              const stAllT = snapState(PP);
              curPLX.badLoops.sort((a, b) => b.cnt - a.cnt);
              const tqRaw = curPLX.badLoops.filter(x => !isSlowZone(HM.get(m, x.l.zone)));
              if (codesOpt) tqRaw.sort((a, b) => (codesOpt[b.l.zone] ? 1 : 0) - (codesOpt[a.l.zone] ? 1 : 0));
              const tqList = (codesOpt ? tqRaw.filter(x => !!codesOpt[x.l.zone]) : tqRaw).slice(0, lvLoopsN >= 8 ? 3 : 4);
              for (const { l } of tqList) {
                const e0 = l._origEnds ? l._origEnds.p0 : l.entry, x0 = l._origEnds ? l._origEnds.pN : l.exit, M = [(e0[0] + x0[0]) / 2, (e0[1] + x0[1]) / 2];
                if (reachFor(HM.get(m, l.zone))(M, l.out).v >= 1e5) continue;
                const Z = [l.zone], st8 = snapState(PP), k0 = ppKey(PP);
                taqiq.push({ zone: l.zone, M, out: l.out }); const o8 = { failed: [], zones: [] }; trassaLoops(m, { level: lid, zones: Z, reachFor, b64Ctx, codes: codesOpt }, o8);
                if (o8.failed.length) { PP = restoreSnap(st8); continue; }
                const PP2 = HT.pipesFromBundles(m, lid, BR), k2 = ppKey(PP2);
                if (betterPPKey(k2, k0) && k2[0] <= k0[0] && k2[2] <= k0[2]) {
                  PP = PP2;
                  curPLX = pipeLoopX(PP);
                  if (curPLX.tot === 0) break;
                } else {
                  PP = restoreSnap(st8);
                }
              }
              if (curPLX.tot > 0 && curPLX.tot >= pipeLoopX(stAllT.PP).tot) PP = restoreSnap(stAllT);
            }
            if (curPLX.tot > 0 && !skipToReLane) {
              const badZonesTry = codesOpt
                ? curPLX.badZones.filter(z2 => !!codesOpt[z2]).concat(curPLX.badZones.filter(z2 => !codesOpt[z2]).slice(0, 1))
                : (lvLoopsN >= 14 ? curPLX.badZones.slice(0, 2) : curPLX.badZones);
              for (const zid of badZonesTry) {
                const z = HM.get(m, zid);
                if (!z || z._qisqardi || (!codesOpt && z.edgeZone && (+z.edgeZone.area > 0 || +z.edgeZone.width > 0) && +z.edgeZone.pitch > 0.04)) continue;
                const zbb = HG.bbox(z.polygon), zW = zbb[2] - zbb[0], zH = zbb[3] - zbb[1];
                if (Math.min(zW, zH) < 0.75) continue;
                const nBad = Math.max(1, curPLX.badLoops.filter(x => x.l.zone === zid).length);
                const nZ = Math.max(1, Math.round(z.loopsN || 1));
                const isSlowAuto = isSlowZone(z) || (lvLoopsN >= 14 && !codesOpt);
                const wHalf = Math.min(0.25, Math.max(0.15, ...m.walls.filter(w => w.level === lid && z.polygon.some(q => HG.distPtSeg(q, w.a, w.b) < 0.35)).map(w => (w.thick || 0.25) / 2)));
                const wBase = Math.min(0.36, Math.max(0.24, 2 * Math.max(nBad, Math.min(2, nZ)) * HT.TOP_D + 0.14));
                const wWall = Math.min(0.48, Math.max(wBase + 0.12, Math.min(zW, zH) >= 2.2 ? 0.42 : 0.34));
                const ptsAll = curPLX.badLoops.filter(x => x.l.zone === zid).flatMap(x => x.ptsList).flat();
                const edgeScore = (side, w) => {
                  let near = 0;
                  for (const pt of ptsAll) {
                    if (side === 'S' && Math.abs(pt[1] - zbb[1]) < w + 0.2) near++;
                    if (side === 'N' && Math.abs(pt[1] - zbb[3]) < w + 0.2) near++;
                    if (side === 'W' && Math.abs(pt[0] - zbb[0]) < w + 0.2) near++;
                    if (side === 'E' && Math.abs(pt[0] - zbb[2]) < w + 0.2) near++;
                  }
                  return near;
                };
                const sideRect = (side, w) => {
                  if (side === 'S') return [zbb[0], zbb[1], zbb[2], zbb[1] + w];
                  if (side === 'N') return [zbb[0], zbb[3] - w, zbb[2], zbb[3]];
                  if (side === 'W') return [zbb[0], zbb[1], zbb[0] + w, zbb[3]];
                  return [zbb[2] - w, zbb[1], zbb[2], zbb[3]];
                };
                const sides = ['S', 'N', 'W', 'E'].sort((a, b) => edgeScore(b, wBase) - edgeScore(a, wBase));
                const laneCands = [];
                // Podvodka yo'li xona/qanot ichidan o'tsa (masalan T/L-shakl), asosiy magistral o'qi bo'ylab toza yo'lak (birinchi o'rinda)
                const badLsZ = curPLX.badLoops.filter(x => x.l.zone === zid);
                const vSegs = [], hSegs = [];
                badLsZ.forEach(x => x.ptsList.forEach(pts => {
                  for (let i = 1; i < pts.length; i++) {
                    const dx = Math.abs(pts[i][0] - pts[i - 1][0]), dy = Math.abs(pts[i][1] - pts[i - 1][1]);
                    if (dx < 0.02 && dy > 0.65) vSegs.push({ c: (pts[i][0] + pts[i - 1][0]) / 2, len: dy, lo: Math.min(pts[i][1], pts[i - 1][1]), hi: Math.max(pts[i][1], pts[i - 1][1]) });
                    if (dy < 0.02 && dx > 0.65) hSegs.push({ c: (pts[i][1] + pts[i - 1][1]) / 2, len: dx, lo: Math.min(pts[i][0], pts[i - 1][0]), hi: Math.max(pts[i][0], pts[i - 1][0]) });
                  }
                }));
                const addBandCands = (segs, isV) => {
                  if (!segs.length) return;
                  segs.sort((a, b) => b.len - a.len);
                  const c0 = segs[0].c, nearS = segs.filter(s => Math.abs(s.c - c0) <= 0.45 && s.len >= segs[0].len * 0.45), near = nearS.map(s => s.c);
                  const m0 = Math.min(...near), m1 = Math.max(...near), cm = (m0 + m1) / 2, hw = Math.max(0.18, (m1 - m0) / 2 + 0.06);
                  const l0 = Math.min(...nearS.map(s => s.lo)), l1 = Math.max(...nearS.map(s => s.hi));
                  const mk = (a, b, a2, b2) => isV
                    ? [HG.round(Math.max(zbb[0], a), 4), a2 != null ? a2 : zbb[1], HG.round(Math.min(zbb[2], b), 4), b2 != null ? b2 : zbb[3]]
                    : [a2 != null ? a2 : zbb[0], HG.round(Math.max(zbb[1], a), 4), b2 != null ? b2 : zbb[2], HG.round(Math.min(zbb[3], b), 4)];
                  laneCands.push([mk(m0 - 0.16, m1 + 0.07)], [mk(cm - hw, cm + hw)]);
                  if (z.polygon.length > 4) laneCands.push([mk(cm - 0.2, cm + 0.2, HG.round(Math.max(isV ? zbb[1] : zbb[0], l0 - 0.1), 4), HG.round(Math.min(isV ? zbb[3] : zbb[2], l1 + 0.1), 4))]);
                };
                addBandCands(vSegs, true);
                addBandCands(hSegs, false);
                const codeZ = codesOpt && codesOpt[zid] ? (Array.isArray(codesOpt[zid]) ? codesOpt[zid][0] : codesOpt[zid]) : null;
                if (codeZ) {
                  const wLean = Math.min(wBase, 0.30);
                  const wS = Math.min(0.42, Math.max(wBase, 0.35));
                  const manZ = HM.get(m, z.manifoldK || z.manifold) || m.manifolds.find(mx => mx.level === lid && mx.kind === 'ufh' && (mx.members || []).some(id => id === zid || id.startsWith(zid + ':')));
                  const hUm = manZ ? HT.manHalfU(m, manZ) : 0.22;
                  const sideRectGap = (side, w) => {
                    const rc = sideRect(side, w);
                    if (!manZ) return rc;
                    const [mx, my] = manZ.pos;
                    if (side === 'S' && Math.abs(my - zbb[1]) < 0.35) {
                      return mx <= (zbb[0] + zbb[2]) / 2
                        ? [Math.min(zbb[2] - 0.5, HG.round(mx + hUm + 0.16, 4)), zbb[1], zbb[2], zbb[1] + w]
                        : [zbb[0], zbb[1], Math.max(zbb[0] + 0.5, HG.round(mx - hUm - 0.16, 4)), zbb[1] + w];
                    }
                    if (side === 'N' && Math.abs(zbb[3] - my) < 0.35) {
                      return mx <= (zbb[0] + zbb[2]) / 2
                        ? [Math.min(zbb[2] - 0.5, HG.round(mx + hUm + 0.16, 4)), zbb[3] - w, zbb[2], zbb[3]]
                        : [zbb[0], zbb[3] - w, Math.max(zbb[0] + 0.5, HG.round(mx - hUm - 0.16, 4)), zbb[3]];
                    }
                    if (side === 'W' && Math.abs(mx - zbb[0]) < 0.35) {
                      return my <= (zbb[1] + zbb[3]) / 2
                        ? [zbb[0], Math.min(zbb[3] - 0.5, HG.round(my + hUm + 0.16, 4)), zbb[0] + w, zbb[3]]
                        : [zbb[0], zbb[1], zbb[0] + w, Math.max(zbb[1] + 0.5, HG.round(my - hUm - 0.16, 4))];
                    }
                    if (side === 'E' && Math.abs(zbb[2] - mx) < 0.35) {
                      return my <= (zbb[1] + zbb[3]) / 2
                        ? [zbb[2] - w, Math.min(zbb[3] - 0.5, HG.round(my + hUm + 0.16, 4)), zbb[2], zbb[3]]
                        : [zbb[2] - w, zbb[1], zbb[2], Math.max(zbb[1] + 0.5, HG.round(my - hUm - 0.16, 4))];
                    }
                    return rc;
                  };
                  const mSide = !manZ ? null
                    : Math.abs(manZ.pos[1] - zbb[1]) < 0.35 ? 'S'
                    : Math.abs(zbb[3] - manZ.pos[1]) < 0.35 ? 'N'
                    : Math.abs(manZ.pos[0] - zbb[0]) < 0.35 ? 'W'
                    : Math.abs(zbb[2] - manZ.pos[0]) < 0.35 ? 'E' : null;
                  const adjW = mSide === 'S' || mSide === 'N' ? (manZ.pos[0] <= (zbb[0] + zbb[2]) / 2 ? 'W' : 'E')
                    : (mSide === 'W' || mSide === 'E' ? (manZ.pos[1] <= (zbb[1] + zbb[3]) / 2 ? 'S' : 'N') : 'W');
                  const oppOf = { S: 'N', N: 'S', W: 'E', E: 'W' };
                  const mkGap = (s, w) => s === mSide ? sideRectGap(s, w) : sideRect(s, w);
                  const c0Side = codeZ[0], c1Side = codeZ[1];
                  const rotSpecs = [];
                  if (mSide) {
                    const adjOpp = oppOf[adjW], mOpp = oppOf[mSide];
                    if (c0Side === adjW || c1Side === adjW) rotSpecs.push([[adjW, wLean]]);
                    if (c0Side === mSide || c1Side === mSide) rotSpecs.push([[adjW, wLean], [mSide, wS]]);
                    if (c0Side === mOpp || c1Side === mOpp) rotSpecs.push([[adjW, wLean], [mOpp, wLean]]);
                    if (c0Side === adjOpp || c1Side === adjOpp) {
                      rotSpecs.push([[adjW, wLean], [mOpp, wLean], [adjOpp, wLean]]);
                      rotSpecs.push([[adjW, wLean], [mSide, wS], [adjOpp, wLean]]);
                    }
                  }
                  const codeLanes = {
                    NW: [['W', wLean], ['W', wBase], ['W', wWall]],
                    WN: [['W', wLean], ['W', wBase], ['W', wWall]],
                    SW: [['W', wLean], ['W', wBase], ['S', wWall]],
                    SE: [['S', wS, 'W', wLean], ['S', wWall]],
                    ES: [['W', wLean, 'S', wS, 'E', wLean], ['S', wWall, 'E', wBase]],
                    NE: [['W', wLean, 'N', wLean], ['S', wS, 'E', wLean]],
                    EN: [['W', wLean, 'N', wLean, 'E', wLean], ['W', wLean, 'N', wLean], ['S', wS, 'E', wLean]]
                  }[codeZ] || [];
                  const allC = rotSpecs.map(sp => sp.map(([s, w]) => mkGap(s, w)))
                    .concat(codeLanes.map(sp => { const arr = []; for (let si2 = 0; si2 < sp.length; si2 += 2) arr.push(mkGap(sp[si2], sp[si2 + 1])); return arr; }));
                  for (let ci2 = allC.length - 1; ci2 >= 0; ci2--) {
                    const arr = allC[ci2].filter(rc => rc[2] - rc[0] > 0.12 && rc[3] - rc[1] > 0.12);
                    if (arr.length) laneCands.unshift(arr);
                  }
                }
                if ((isSlowAuto && !codeZ) || (codesOpt && !codeZ)) {
                  if (laneCands.length > 2) laneCands.length = 2;
                  if (!laneCands.length) laneCands.push([sideRect(sides[0], wBase)]);
                } else {
                  for (const s1 of sides.slice(0, 3)) laneCands.push([sideRect(s1, wBase)]);
                  if (!((sides[0] === 'S' && sides[1] === 'N') || (sides[0] === 'N' && sides[1] === 'S') || (sides[0] === 'W' && sides[1] === 'E') || (sides[0] === 'E' && sides[1] === 'W'))) {
                    laneCands.push([sideRect(sides[0], wBase), sideRect(sides[1], wBase)]);
                  }
                  if (sides.length >= 4 && !vSegs.length && !hSegs.length) laneCands.push([sideRect(sides[3], wBase)]);
                  if (wWall > wBase + 0.02) laneCands.push([sideRect(sides[0], wWall)]);
                }
                const seenLane = new Set(), uniqLanes = [];
                for (const rcs of laneCands) {
                  const keyL = rcs.map(r => r.map(v => v.toFixed(2)).join(',')).join('|');
                  if (!seenLane.has(keyL)) { seenLane.add(keyL); uniqLanes.push(rcs); }
                }
                const isMultiLv = zonesLv.length > 2 && lvLoopsN >= 6;
                const runLanes = isMultiLv ? uniqLanes.slice(0, 4) : uniqLanes;
                let bestLane = { st: snapState(PP), k: ppKey(PP) };
                for (const rects of runLanes) {
                  const stL = snapState(PP);
                  const idTag = codeZ ? '_P' : '_L';
                  rects.forEach((rcL, rIdx) => {
                    m.obstacles.push({ id: 'B64YO_' + zid + idTag + rIdx, level: lid, room: z.room, kind: 'b64yo', zoneId: zid, keepMan: true, polygon: HG.rectPoly(rcL[0], rcL[1], rcL[2], rcL[3]) });
                  });
                  HM.touch(m);
                  const oL = { failed: [], zones: [] };
                  trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: codesOpt }, oL);
                  if (!oL.failed.length) {
                    fixManHitsOnLevel();
                    const BR_L = idTag === '_P' ? HT.bundleRoutes(m, lid) : BR;
                    const PPL = HT.pipesFromBundles(m, lid, BR_L), kL = ppKey(PPL);
                    if (betterPPKey(kL, bestLane.k)) {
                      bestLane = { st: snapState(PPL), k: kL, br: BR_L };
                      if (kL[0] === 0 && kL[1] === 0 && kL[2] === 0) break;
                    }
                  }
                  PP = restoreSnap(stL);
                }
                if (betterPPKey(bestLane.k, ppKey(PP))) {
                  PP = restoreSnap(bestLane.st);
                  if (bestLane.br) { BR = bestLane.br; res.levels[lid] = BR; }
                }
              }
              curPLX = pipeLoopX(PP);
            }
            if ((curPLX.tot > 0 || PP.fail.length > 0) && !codesOpt && lvLoopsN < 14 && !(curPLX.tot >= 8 && lvLoopsN > 12)) {
              const K_AUTO = lvLoopsN >= 8 ? ['SW', 'SE', 'NW', 'WS'] : ['SW', 'SE', 'NW', 'NE', 'WS', 'WN', 'ES', 'EN'];
              const badAutoZ = new Set(curPLX.badZones);
              PP.fail.forEach(f => {
                if (f.zone) badAutoZ.add(f.zone);
                if (f.loop) { const lpF = m.ufhLoops.find(x => x.id === f.loop); if (lpF && lpF.zone) badAutoZ.add(lpF.zone); }
              });
              const badAutoList = lvLoopsN >= 8 ? [...badAutoZ].slice(0, 2) : [...badAutoZ];
              for (const zid of badAutoList) {
                const z = HM.get(m, zid);
                if (!z || z._qisqardi) continue;
                if ((z.loopsN || 1) >= 4 && Math.abs(HG.area(z.polygon)) > 35) continue;
                if (!b64Ctx.bundleOf(z) && (z.loopsN || 1) >= 3) continue;
                const hasEzZ = !!(z.edgeZone && (+z.edgeZone.area > 0 || +z.edgeZone.width > 0) && +z.edgeZone.pitch > 0.04);
                if (hasEzZ) continue;
                let bestAlt = { st: snapState(PP), k: ppKey(PP) };
                for (const kc of K_AUTO) {
                  const stA = snapState(PP);
                  taqiq.length = 0;
                  m.obstacles = (m.obstacles || []).filter(o => !(o.kind === 'b64yo' && o.zoneId === zid && /_(L|HM)\d+$/.test(o.id)));
                  HM.touch(m);
                  const oA = { failed: [], zones: [] };
                  trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: { [zid]: [kc] } }, oA);
                  if (!oA.failed.length) {
                    fixManHitsOnLevel();
                    const PPA = HT.pipesFromBundles(m, lid, BR), kA = ppKey(PPA);
                    if (betterPPKey(kA, bestAlt.k)) {
                      bestAlt = { st: snapState(PPA), k: kA };
                      if (kA[0] === 0 && kA[1] === 0 && kA[2] === 0) break;
                    }
                  }
                  PP = restoreSnap(stA);
                }
                if (betterPPKey(bestAlt.k, ppKey(PP))) PP = restoreSnap(bestAlt.st);
              }
              curPLX = pipeLoopX(PP);
            }
            if ((curPLX.tot > 0 || PP.fail.length > 0) && codesOpt) {
              const badCodeZ = new Set(curPLX.badZones);
              PP.fail.forEach(f => {
                if (f.zone) badCodeZ.add(f.zone);
                if (f.loop) { const lpF = m.ufhLoops.find(x => x.id === f.loop); if (lpF && lpF.zone) badCodeZ.add(lpF.zone); }
              });
              const K_ORDER = ['EN', 'ES', 'WN', 'WS', 'NE', 'NW', 'SE', 'SW'];
              for (const zid of badCodeZ) {
                if (!codesOpt[zid]) continue;
                const stC = snapState(PP), kC0 = ppKey(PP);
                taqiq.length = 0;
                m.obstacles = (m.obstacles || []).filter(o => !(o.kind === 'b64yo' && o.zoneId === zid && /_(L|HM)\d+$/.test(o.id)));
                HM.touch(m);
                const oldC = Array.isArray(codesOpt[zid]) ? codesOpt[zid][0] : codesOpt[zid];
                const wi = K_ORDER.indexOf(oldC);
                const wi0 = wi >= 0 ? wi : 0;
                weaveIdxMap[zid] = wi0;
                let bestC = { st: stC, k: kC0 };
                const codesClean = Object.assign({}, codesOpt);
                delete codesClean[zid];
                const oC = { failed: [], zones: [] };
                trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: Object.keys(codesClean).length ? codesClean : undefined }, oC);
                if (!oC.failed.length) {
                  fixManHitsOnLevel();
                  const PPC = HT.pipesFromBundles(m, lid, BR), kC = ppKey(PPC);
                  if (betterPPKey(kC, bestC.k)) bestC = { st: snapState(PPC), k: kC };
                }
                delete weaveIdxMap[zid];
                if (!(bestC.k[0] === 0 && bestC.k[1] === 0 && bestC.k[2] === 0)) {
                  PP = restoreSnap(stC);
                  m.obstacles = (m.obstacles || []).filter(o => !(o.kind === 'b64yo' && o.zoneId === zid));
                  HM.touch(m);
                  const oC2 = { failed: [], zones: [] };
                  trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: Object.keys(codesClean).length ? codesClean : undefined }, oC2);
                  if (!oC2.failed.length) {
                    fixManHitsOnLevel();
                    const PPC2 = HT.pipesFromBundles(m, lid, BR), kC2 = ppKey(PPC2);
                    if (betterPPKey(kC2, bestC.k)) bestC = { st: snapState(PPC2), k: kC2 };
                  }
                }
                if (!(bestC.k[0] === 0 && bestC.k[1] === 0 && bestC.k[2] === 0)) {
                  PP = restoreSnap(stC);
                  const maxOff = (zonesLv.length > 2 && lvLoopsN >= 6) ? 4 : K_ORDER.length;
                  for (let off = 1; off < maxOff; off++) {
                    const kc = K_ORDER[(wi0 + off) % K_ORDER.length];
                    const stK = snapState(PP);
                    const cTry = Object.assign({}, codesOpt, { [zid]: [kc] });
                    const oK = { failed: [], zones: [] };
                    trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: cTry }, oK);
                    if (!oK.failed.length) {
                      fixManHitsOnLevel();
                      const PPK = HT.pipesFromBundles(m, lid, BR), kK = ppKey(PPK);
                      if (betterPPKey(kK, bestC.k)) {
                        bestC = { st: snapState(PPK), k: kK };
                        if (kK[0] === 0 && kK[1] === 0 && kK[2] === 0) break;
                      }
                    }
                    PP = restoreSnap(stK);
                  }
                }
                if (betterPPKey(bestC.k, kC0)) PP = restoreSnap(bestC.st);
                else PP = restoreSnap(stC);
              }
            }
          }
        fixManHitsOnLevel();
        let finalPLX = pipeLoopX(PP);
        const needRe = pipeX(PP) > 0 || PP.fail.length > 0 || !(zonesLv.length > 3 && lvLoopsN >= 8);
        if (!reLane && !codesOpt && finalPLX.tot > 0 && needRe && !opts.zones && lvLoopsN < 14) {
          const saveSt = {
            PP,
            loops: JSON.parse(JSON.stringify(m.ufhLoops)),
            mans: new Map(m.manifolds.map(x => [x.id, (x.members || []).slice()])),
            obs: (m.obstacles || []).slice(),
            loopFail: res.loopFail.slice(),
            failed: res.failed.slice(),
            zones: new Map(m.ufhZones.map(z => [z.id, { poly: z.polygon.map(p => p.slice()), poly0: z._poly0 ? z._poly0.map(p => p.slice()) : null, qisq: !!z._qisqardi }])),
            k0: ppKey(PP)
          };
          const candZones = finalPLX.badZones.slice(0, 1);
          let wonRe = false;
          for (const zid of candZones) {
            const z = HM.get(m, zid);
            if (!z || z._qisqardi) continue;
            if ((z.loopsN || 1) >= 4 && Math.abs(HG.area(z.polygon)) > 35) continue;
            if (!b64Ctx.bundleOf(z) && (z.loopsN || 1) >= 3) continue;
            if (z.edgeZone && (+z.edgeZone.area > 0 || +z.edgeZone.width > 0) && +z.edgeZone.pitch > 0.04) continue;
            const zbb = HG.bbox(z.polygon);
            const badLsZ = finalPLX.badLoops.filter(x => x.l.zone === zid);
            const vSegs = [], hSegs = [];
            badLsZ.forEach(x => x.ptsList.forEach(pts => {
              for (let i = 1; i < pts.length; i++) {
                const dx = Math.abs(pts[i][0] - pts[i - 1][0]), dy = Math.abs(pts[i][1] - pts[i - 1][1]);
                if (dx < 0.02 && dy > 0.65) vSegs.push({ c: (pts[i][0] + pts[i - 1][0]) / 2, len: dy, lo: Math.min(pts[i][1], pts[i - 1][1]), hi: Math.max(pts[i][1], pts[i - 1][1]) });
                if (dy < 0.02 && dx > 0.65) hSegs.push({ c: (pts[i][1] + pts[i - 1][1]) / 2, len: dx, lo: Math.min(pts[i][0], pts[i - 1][0]), hi: Math.max(pts[i][0], pts[i - 1][0]) });
              }
            }));
            const laneRects = [];
            const pushBand = (segs, isV) => {
              if (!segs.length) return;
              segs.sort((a, b) => b.len - a.len);
              const c0 = segs[0].c, near = segs.filter(s => Math.abs(s.c - c0) <= 0.45 && s.len >= segs[0].len * 0.45).map(s => s.c);
              const m0 = Math.min(...near), m1 = Math.max(...near), cm = (m0 + m1) / 2;
              const mk = (a, b) => isV
                ? [HG.round(Math.max(zbb[0], a), 4), zbb[1], HG.round(Math.min(zbb[2], b), 4), zbb[3]]
                : [zbb[0], HG.round(Math.max(zbb[1], a), 4), zbb[2], HG.round(Math.min(zbb[3], b), 4)];
              laneRects.push(mk(m0 - 0.16, m1 + 0.07), mk(cm - 0.18, cm + 0.18));
            };
            pushBand(vSegs, true);
            pushBand(hSegs, false);
            for (const rcL of laneRects.slice(0, 1)) {
              if (rcL[2] - rcL[0] < 0.2 || rcL[3] - rcL[1] < 0.2) continue;
              m.ufhLoops = JSON.parse(JSON.stringify(saveSt.loops));
              m.manifolds.forEach(x => { if (saveSt.mans.has(x.id)) x.members = saveSt.mans.get(x.id).slice(); });
              m.ufhZones.forEach(z2 => { const sv = saveSt.zones.get(z2.id); if (sv) { z2.polygon = sv.poly.map(p => p.slice()); if (sv.poly0) z2._poly0 = sv.poly0.map(p => p.slice()); else delete z2._poly0; if (sv.qisq) z2._qisqardi = true; else delete z2._qisqardi; } });
              m.obstacles = saveSt.obs.filter(o => !(o.kind === 'b64yo' && HM.levelOf(m, o) === lid));
              m.obstacles.push({ id: 'B64LANE_' + zid, level: lid, room: z.room, kind: 'furniture', polygon: HG.rectPoly(rcL[0], rcL[1], rcL[2], rcL[3]) });
              res.loopFail = saveSt.loopFail.slice(); res.failed = saveSt.failed.slice();
              HM.touch(m);
              const sub = runLv(lv, true);
              m.obstacles = (m.obstacles || []).filter(o => !/^B64LANE_/.test(o.id));
              HM.touch(m);
              if (sub && res.failed.length <= saveSt.failed.length && res.loopFail.length <= saveSt.loopFail.length && betterPPKey(sub.k, saveSt.k0) && sub.k[0] === 0 && sub.k[2] === 0 && (sub.k[1] === 0 || sub.k[0] < saveSt.k0[0] || sub.k[2] < saveSt.k0[2])) {
                PP = sub.PP;
                wonRe = true;
                break;
              }
            }
            if (wonRe) break;
          }
          if (!wonRe) {
            m.ufhLoops = saveSt.loops;
            m.manifolds.forEach(x => { if (saveSt.mans.has(x.id)) x.members = saveSt.mans.get(x.id); });
            m.ufhZones.forEach(z2 => { const sv = saveSt.zones.get(z2.id); if (sv) { z2.polygon = sv.poly; if (sv.poly0) z2._poly0 = sv.poly0; else delete z2._poly0; if (sv.qisq) z2._qisqardi = true; else delete z2._qisqardi; } });
            m.obstacles = saveSt.obs;
            res.levels[lid] = BR; res.loopFail = saveSt.loopFail; res.failed = saveSt.failed;
            HM.touch(m);
            m.ufhLoops.filter(l => HM.levelOf(m, l) === lid).forEach(l => HM.regenPorts(m, l));
            const lpByIdRe = new Map(m.ufhLoops.map(l => [l.id, l]));
            if (PP && PP.pipes) PP.pipes.forEach(P => { if (P.loop && P.loop.id && lpByIdRe.has(P.loop.id)) P.loop = lpByIdRe.get(P.loop.id); });
          }
        }
        if (!reLane) {
          /* ★★ STAGE 2: ICHKI OTK NAZORATCHI (`ufhOtkTekshirVaTuzat`) — tepadan har bir kontur 1..N ni tekshirib,
             podvodka×podvodka (silliqlangan `ufhPlavniy` burchaklari bilan ham!), uzilish, podvodka×kontur va port
             teskarilanishlarini 2-opt port almashinuvi + A* qayta tortish + koridor/burchak bilan 0 ga tushiradi */
          const plavniy68 = pts => {
            if (!pts || pts.length < 3) return pts ? pts.slice() : [];
            const R0 = 0.068, N0 = 8, outS = [pts[0].slice()];
            for (let i = 1; i < pts.length - 1; i++) {
              const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
              const v1x = p0[0] - p1[0], v1y = p0[1] - p1[1], L1 = Math.hypot(v1x, v1y);
              const v2x = p2[0] - p1[0], v2y = p2[1] - p1[1], L2 = Math.hypot(v2x, v2y);
              if (L1 < 0.015 || L2 < 0.015) { outS.push(p1.slice()); continue; }
              const u1x = v1x / L1, u1y = v1y / L1, u2x = v2x / L2, u2y = v2y / L2;
              const dt = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y)), th = Math.acos(dt);
              if (th > 2.96 || th < 0.15) { outS.push(p1.slice()); continue; }
              const tD = Math.min(R0, L1 * 0.48, L2 * 0.48);
              const ax = p1[0] + u1x * tD, ay = p1[1] + u1y * tD, bx = p1[0] + u2x * tD, by = p1[1] + u2y * tD;
              const tanH = Math.tan(th / 2), rArc = tD * tanH, bx0 = u1x + u2x, by0 = u1y + u2y, bL = Math.hypot(bx0, by0);
              const Np = Math.max(4, Math.round(N0 * (Math.PI - th) / (Math.PI / 2)));
              if (bL > 1e-6 && rArc > 1e-4) {
                const dC = Math.hypot(tD, rArc), Cx = p1[0] + (bx0 / bL) * dC, Cy = p1[1] + (by0 / bL) * dC;
                const a0 = Math.atan2(ay - Cy, ax - Cx), a1 = Math.atan2(by - Cy, bx - Cx);
                let da = a1 - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
                for (let k = 0; k <= Np; k++) { const ang = a0 + da * (k / Np); outS.push([Cx + Math.cos(ang) * rArc, Cy + Math.sin(ang) * rArc]); }
              } else {
                for (let k = 0; k <= Np; k++) { const t = k / Np, mt = 1 - t; outS.push([mt * mt * ax + 2 * mt * t * p1[0] + t * t * bx, mt * mt * ay + 2 * mt * t * p1[1] + t * t * by]); }
              }
            }
            outS.push(pts[pts.length - 1].slice());
            return outS;
          };
          const otkAudit = PPl => {
            const nr = (a, b, r2) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r2;
            const list = [];
            let missing = 0;
            (PPl.pipes || []).forEach(P => {
              if (!P.pipes || P.pipes.length < 2 || P.pipes.some(pp => !(pp.plan || pp.pts) || (pp.plan || pp.pts).length < 2)) { missing++; return; }
              P.pipes.forEach(pp => {
                const raw = pp.plan || pp.pts || [];
                list.push({ P, pp, man: P.man, raw, sm: plavniy68(raw), a0: raw[0], aN: raw[raw.length - 1] });
              });
            });
            const expLoops = m.ufhLoops.filter(l => HM.levelOf(m, l) === lid && (l.manifold || (HM.get(m, l.zone) && (HM.get(m, l.zone).manifoldK || HM.get(m, l.zone).manifold))));
            const gotIds = new Set((PPl.pipes || []).map(P => P.loop && P.loop.id).filter(Boolean));
            expLoops.forEach(l => { if (!gotIds.has(l.id)) missing++; });
            let pxRaw = 0, pxSm = 0;
            const pxPairs = [], badCircSet = new Set();
            for (let a = 0; a < list.length; a++) {
              const A = list[a];
              for (let b = a + 1; b < list.length; b++) {
                const B = list[b];
                let hit = false;
                for (let i = 1; i < A.raw.length && !hit; i++) for (let j = 1; j < B.raw.length; j++) {
                  if ((nr(A.raw[i - 1], A.a0, 0.03) || nr(A.raw[i], A.aN, 0.03)) && (nr(B.raw[j - 1], B.a0, 0.03) || nr(B.raw[j], B.aN, 0.03))) continue;
                  if (HG.segInt(A.raw[i - 1], A.raw[i], B.raw[j - 1], B.raw[j], -1e-5)) { pxRaw++; hit = true; break; }
                }
                for (let i = 1; i < A.sm.length; i++) for (let j = 1; j < B.sm.length; j++) {
                  if ((nr(A.sm[i - 1], A.a0, 0.03) || nr(A.sm[i], A.aN, 0.03)) && (nr(B.sm[j - 1], B.a0, 0.03) || nr(B.sm[j], B.aN, 0.03))) continue;
                  if (HG.segInt(A.sm[i - 1], A.sm[i], B.sm[j - 1], B.sm[j], -1e-5)) { pxSm++; if (!hit) { hit = true; } }
                }
                if (hit) {
                  badCircSet.add(A.P); badCircSet.add(B.P);
                  pxPairs.push([A.P, B.P]);
                }
              }
            }
            const px = Math.max(pxRaw, pxSm);
            const plx = pipeLoopX(PPl);
            plx.badLoops.forEach(x => { const fP = (PPl.pipes || []).find(P => P.loop && P.loop.id === x.l.id); if (fP) badCircSet.add(fP); });
            const resolvedOk = new Set((PPl.pipes || []).filter(P => P.loop && P.pipes && P.pipes.length >= 2 && P.pipes.every(pp => (pp.plan || pp.pts || []).length >= 2)).map(P => P.loop.id));
            const unresolvedFails = (PPl.fail || []).filter(f => isBadFail(f) && !resolvedOk.has(f.loop));
            const badFails = unresolvedFails.length;
            unresolvedFails.forEach(f => { const fP = (PPl.pipes || []).find(P => P.loop && P.loop.id === f.loop); if (fP) badCircSet.add(fP); });
            const mh = manHitsCount();
            let totLen = 0; (PPl.pipes || []).forEach(P => P.pipes.forEach(pp => { totLen += pp.L || 0; }));
            return { missing, px, sibPlx: 0, plx, badFails, mh, key: [missing, px, plx.cross, plx.overlap, badFails, mh, Math.round(totLen * 10)], pxPairs, badCircs: [...badCircSet] };
          };
          const otkBetter = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
          const r4o = v => Math.round(v * 10000) / 10000;
          const rebuildManFanAndLens = (PPl, onlyManId, keepOrder) => {
            const zX = HM.XPS_Z, dT = HT.TOP_D, KO = 0.5, dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
            m.manifolds.filter(x => x.level === lid && x.kind === 'ufh' && (!onlyManId || x.id === onlyManId)).forEach(man => {
              const F = HM.manFrame(man), ps = (PPl.pipes || []).filter(P => P.man === man.id); if (!ps.length) return;
              if (keepOrder && man.members && man.members.length) {
                const rank = new Map(man.members.map((id, i) => [id, i]));
                ps.sort((a, b) => (rank.has(a.loop.id) ? rank.get(a.loop.id) : 1e9) - (rank.has(b.loop.id) ? rank.get(b.loop.id) : 1e9));
              } else {
                const uOf = P => { const a = P.pipes[0].pts[0], b = P.pipes[1].pts[0]; return dot2([(a[0] + b[0]) / 2 - F.o[0], (a[1] + b[1]) / 2 - F.o[1]], F.u); };
                ps.sort((a, b) => uOf(a) - uOf(b));
                man.members = ps.map(P => P.loop.id).concat((man.members || []).filter(id => !ps.some(P => P.loop.id === id)));
              }
              ps.forEach((P, i) => { P.loop.outlet = i + 1; P.loop.manifold = man.id; });
              HM.touch(m); HM.regenPorts(m, man);
              const mp = HM.manPorts(m, man), loc = p => [dot2([p[0] - F.o[0], p[1] - F.o[1]], F.u), dot2([p[0] - F.o[0], p[1] - F.o[1]], F.n)];
              const W = (lu, ln) => [F.o[0] + F.u[0] * lu + F.n[0] * ln, F.o[1] + F.u[1] * lu + F.n[1] * ln];
              const FP = [];
              ps.forEach((P, i) => {
                const port = { s: mp.find(q => q.id === man.id + '.o' + (i + 1) + '.s'), r: mp.find(q => q.id === man.id + '.o' + (i + 1) + '.r') };
                if (!port.s || !port.r) return;
                const xo = loc(port.r.pos)[0], sorted = P.pipes.slice().sort((a2, b2) => loc(a2.pts[0])[0] - loc(b2.pts[0])[0]);
                sorted.forEach((pp, k) => { pp.loopId = P.loop.id; FP.push({ pp, port: port[pp.role], x0: xo + (k === 0 ? -1 : 1) * dT / 2, S: loc(pp.pts[0])[0] }); });
              });
              FP.sort((a2, b2) => a2.x0 - b2.x0);
              const A0 = 0.04, ST = 0.0125, RB = 0.08;
              const qiyaHo = du => { const u = Math.abs(du); if (u < 1e-6) return 0; let h = u; for (let t = 0; t < 60; t++) { const D2 = Math.hypot(u, h); if (D2 * (D2 + h) >= 2 * RB * u) break; h += 0.005; } return h; };
              const stag = list => { let pa = -Infinity, pz = -Infinity; list.forEach(f => { const h = qiyaHo(f.du), D2 = Math.hypot(f.du, h), tq = RB * Math.abs(f.du) / (D2 + h); f.a = Math.max(A0, 0.02 + tq, pa + ST); f.dz = Math.max(f.a + h, pz + ST); pa = f.a; pz = f.dz; }); };
              FP.forEach(f => { f.du = f.S - f.x0; }); stag(FP.filter(f => f.du < -1e-6)); stag(FP.filter(f => f.du > 1e-6).reverse());
              FP.forEach(f => { if (f.a == null) { f.a = A0; f.dz = A0; } });
              FP.forEach(f => {
                const pp = f.pp, a = f.a, dz = f.dz, pts0 = pp.pts.slice(1);
                let pts = pts0, aUse = a, dzUse = dz;
                if (pts.length) {
                  const ln0 = loc(pts[0])[1];
                  if (ln0 < dz + 0.005) {
                    if (pts.length >= 2 && Math.abs(loc(pts[0])[0] - f.S) < 0.02 && loc(pts[1])[1] >= dz + 0.005) pts = pts.slice(1);
                    else { const lim = Math.max(0.025, ln0 - 0.005); if (lim < dzUse) { const sc = dzUse > 0.02 ? Math.max(0.15, (lim - 0.02) / (dzUse - 0.02)) : 0.5; aUse = 0.02 + (a - 0.02) * sc; dzUse = lim; } }
                  }
                }
                const Q0 = W(f.x0, 0.02), Q1 = W(f.x0, aUse), Q2 = W(f.S, dzUse), rawPlan = [Q0, Q1, Q2].concat(pts);
                if (rawPlan.length >= 4) {
                  const pA = rawPlan[1], pB = rawPlan[2], pC = rawPlan[3], v1 = [pB[0] - pA[0], pB[1] - pA[1]], v2 = [pC[0] - pB[0], pC[1] - pB[1]], L1 = Math.hypot(...v1), L2 = Math.hypot(...v2);
                  if (L1 > 1e-4 && L2 > 1e-4 && L2 < 0.06 && (v1[0] * v2[0] + v1[1] * v2[1]) / (L1 * L2) < -0.3) rawPlan.splice(2, 1);
                }
                const plan = HG.clean(rawPlan.map(p => [r4o(p[0]), r4o(p[1])]), 1e-7);
                pp.p3 = [[r4o(f.port.pos[0]), r4o(f.port.pos[1]), r4o(f.port.pos[2])], [plan[0][0], plan[0][1], r4o(f.port.pos[2])]].concat(plan.map(p => [p[0], p[1], zX]));
                pp.plan = plan; pp.port = f.port.id;
              });
            });
            (PPl.pipes || []).forEach(P => {
              const room = HM.get(m, HM.get(m, P.zone).room);
              P.pipes.forEach(pp => {
                if (!pp.plan) return; let L = 0, ins = 0, s0 = null; const iv = [];
                for (let k = 1; k < pp.plan.length; k++) {
                  const a = pp.plan[k - 1], b = pp.plan[k], l = HG.d2(a, b), ns = Math.max(1, Math.ceil(l / 0.025));
                  for (let t = 0; t < ns; t++) {
                    const pa = [a[0] + (b[0] - a[0]) * t / ns, a[1] + (b[1] - a[1]) * t / ns], pb = [a[0] + (b[0] - a[0]) * (t + 1) / ns, a[1] + (b[1] - a[1]) * (t + 1) / ns], mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], ll = l / ns;
                    const iz = L + ll / 2 <= KO || !(room && HG.pip(mid, room.polygon));
                    if (iz) { ins += ll; if (s0 == null) s0 = L; } else if (s0 != null) { iv.push([r4o(s0), r4o(L)]); s0 = null; } L += ll;
                  }
                }
                if (s0 != null) iv.push([r4o(s0), r4o(L)]);
                const drop = pp.p3 ? pp.p3[0][2] - zX : 0; pp.L = r4o(L + drop); pp.ins = r4o(ins + drop); pp.insIv = iv;
              });
            });
          };
          const otkReroutePair = (P, PPl, avoidLoops, forceGatePts) => {
            const man = HM.get(m, P.man), l = P.loop; if (!man || !l) return false;
            const Fm = HM.manFrame(man), g0 = BR.G, gp2 = g0.gp, dT = HT.TOP_D, dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
            const locM = p => [dot2([p[0] - Fm.o[0], p[1] - Fm.o[1]], Fm.u), dot2([p[0] - Fm.o[0], p[1] - Fm.o[1]], Fm.n)];
            const WM = (lu, ln) => [Fm.o[0] + Fm.u[0] * lu + Fm.n[0] * ln, Fm.o[1] + Fm.u[1] * lu + Fm.n[1] * ln];
            const Te = l.entry, Tx = l.exit, Tm = [(Te[0] + Tx[0]) / 2, (Te[1] + Tx[1]) / 2];
            const blkQ = new Uint8Array(g0.N);
            const markPt = (pt, radCells) => {
              const c = g0.cell(pt); if (c < 0) return;
              const ci = c % g0.nx, cj = (c / g0.nx) | 0;
              for (let dj = -radCells; dj <= radCells; dj++) for (let di = -radCells; di <= radCells; di++) {
                const ii = ci + di, jj = cj + dj; if (ii >= 0 && jj >= 0 && ii < g0.nx && jj < g0.ny) blkQ[jj * g0.nx + ii] = 1;
              }
            };
            const markSegs = (pts, radCells, skipStart) => {
              for (let k = 1; k < pts.length; k++) {
                const a = pts[k - 1], b = pts[k], L = HG.d2(a, b), ns = Math.max(1, Math.ceil(L / 0.025));
                for (let t = 0; t <= ns; t++) {
                  const pt = [a[0] + (b[0] - a[0]) * t / ns, a[1] + (b[1] - a[1]) * t / ns];
                  if (skipStart && HG.d2(pt, pts[0]) < skipStart) continue;
                  markPt(pt, radCells);
                }
              }
            };
            (PPl.pipes || []).forEach(Px => {
              if (Px === P) return;
              const PxMan = HM.get(m, Px.man), Fpx = PxMan ? HM.manFrame(PxMan) : null;
              Px.pipes.forEach(pp => {
                const pts = pp.plan || pp.pts || [];
                markSegs(pts, 1, Fpx ? 0.01 : 0);
              });
            });
            m.manifolds.filter(mx => mx.level === lid && mx.kind === 'ufh').forEach(mx => {
              const F2 = HM.manFrame(mx), hU = HT.manHalfU(m, mx) + 0.04;
              for (let u = -hU; u <= hU + 1e-9; u += gp2 / 2) for (let ln = -0.14; ln <= 0.14; ln += gp2 / 2) markPt([F2.o[0] + F2.u[0] * u + F2.n[0] * ln, F2.o[1] + F2.u[1] * u + F2.n[1] * ln], 0);
            });
            const allLoops = m.ufhLoops.filter(lx => HM.levelOf(m, lx) === lid);
            if (avoidLoops) {
              allLoops.forEach(lx => {
                const pts = lx.path || [], isOwn = lx === l || lx.id === l.id;
                for (let k = 1; k < pts.length; k++) {
                  const a = pts[k - 1], b = pts[k], L = HG.d2(a, b), ns = Math.max(1, Math.ceil(L / 0.025));
                  for (let t = 0; t <= ns; t++) {
                    const pt = [a[0] + (b[0] - a[0]) * t / ns, a[1] + (b[1] - a[1]) * t / ns];
                    if (isOwn && (HG.d2(pt, Te) < 0.14 || HG.d2(pt, Tx) < 0.14)) continue;
                    markPt(pt, 0);
                  }
                }
              });
            }
            const curS = P.pipes.find(pp => pp.role === 's') || P.pipes[0];
            const curR = P.pipes.find(pp => pp.role === 'r') || P.pipes[1];
            const uGate0 = forceGatePts ? locM(forceGatePts)[0] : (locM(curS.pts[0])[0] + locM(curR.pts[0])[0]) / 2;
            let qStart = -1, uStart = uGate0, lnStart = 0.25;
            for (const duTry of [0, -0.05, 0.05, -0.10, 0.10]) {
              for (const lnTry of [0.24, 0.30, 0.36, 0.42, 0.18]) {
                const ptTry = WM(uGate0 + duTry, lnTry), cq = g0.cell(ptTry);
                if (cq >= 0 && g0.kind[cq] !== 1 && !blkQ[cq]) { qStart = cq; uStart = uGate0 + duTry; lnStart = lnTry; break; }
              }
              if (qStart >= 0) break;
            }
            if (qStart < 0) return false;
            const d0 = [Math.round(Fm.n[0]), Math.round(Fm.n[1])];
            const dInit = Math.abs(d0[0]) >= Math.abs(d0[1]) ? (d0[0] >= 0 ? 0 : 2) : (d0[1] >= 0 ? 1 : 3);
            const occMap = new Map();
            for (let q = 0; q < g0.N; q++) if (blkQ[q] && q !== qStart) occMap.set(q, [{ dirs: 3, hard: true }]);
            const gi0 = Math.max(0, Math.floor((Math.min(Te[0], Tx[0]) - 0.55 - g0.x0) / gp2)), gi1 = Math.min(g0.nx - 1, Math.ceil((Math.max(Te[0], Tx[0]) + 0.55 - g0.x0) / gp2));
            const gj0 = Math.max(0, Math.floor((Math.min(Te[1], Tx[1]) - 0.55 - g0.y0) / gp2)), gj1 = Math.min(g0.ny - 1, Math.ceil((Math.max(Te[1], Tx[1]) + 0.55 - g0.y0) / gp2));
            const goals = new Map(), dArr = [0, 1, 2, 3];
            const DXa = [1, 0, -1, 0], DYa = [0, 1, 0, -1];
            const zLoop = HM.get(m, l.zone);
            const rmLoops = zLoop ? allLoops.filter(x => { const zx = HM.get(m, x.zone); return zx && zx.room === zLoop.room; }) : [l];
            for (let gj = gj0; gj <= gj1; gj++) for (let gi = gi0; gi <= gi1; gi++) {
              const gq = gj * g0.nx + gi; if (g0.kind[gq] !== 0 || occMap.has(gq)) continue;
              const gc = g0.center(gq), dg = HG.d2(gc, Tm); if (dg < 0.14 || dg > 0.52) continue;
              const dsOk = dArr.filter(dd => {
                const u = [DXa[dd], DYa[dd]], w = [Tm[0] - gc[0], Tm[1] - gc[1]];
                return w[0] * u[0] + w[1] * u[1] > 0.08;
              });
              if (dsOk.length) goals.set(gq, dsOk);
            }
            if (!goals.size) return false;
            const rA = HT.astar(g0, { q: qStart, d: dInit, run: 2 }, goals, { occ: occMap, man: P.man, circ: 'otk_' + l.id, ownZone: -1, strict: true, wallHug: 0.45 });
            if (!rA || !rA.seq || rA.seq.length < 2) return false;
            const cl = [WM(uStart, 0.22)];
            for (let k = 1; k < rA.seq.length; k++) if (rA.seq[k].d !== rA.seq[k - 1].d) cl.push(g0.center(rA.seq[k - 1].q));
            cl.push(g0.center(rA.seq[rA.seq.length - 1].q));
            const clClean = HG.clean(cl, 1e-7);
            if (clClean.length < 2) return false;
            const offs = [HG.offsetPolyline(clClean, dT / 2), HG.offsetPolyline(clClean, -dT / 2)];
            const segClear = (pA, pB) => {
              const L = HG.d2(pA, pB), ns = Math.max(1, Math.ceil(L / 0.02));
              for (let t = 1; t < ns; t++) { const cq = g0.cell([pA[0] + (pB[0] - pA[0]) * t / ns, pA[1] + (pB[1] - pA[1]) * t / ns]); if (cq >= 0 && (g0.kind[cq] === 1 || blkQ[cq])) return false; }
              return true;
            };
            const qiyaH2 = du => { const u = Math.abs(du); if (u < 1e-6) return 0; let h = u; for (let t = 0; t < 60; t++) { const D2 = Math.hypot(u, h); if (D2 * (D2 + h) >= 2 * 0.08 * u) break; h += 0.005; } return h; };
            const dlEnd = rA.seq[rA.seq.length - 1].d, uE = [DXa[dlEnd], DYa[dlEnd]], lvE = [-uE[1], uE[0]];
            const konTo = (Pp, T) => { const w = [T[0] - Pp[0], T[1] - Pp[1]], al = w[0] * uE[0] + w[1] * uE[1], la = w[0] * lvE[0] + w[1] * lvE[1], h = qiyaH2(Math.abs(la)); return Math.abs(la) < 1e-4 ? [[T[0], T[1]]] : [[Pp[0] + uE[0] * (al - h), Pp[1] + uE[1] * (al - h)], [T[0], T[1]]]; };
            let bestFin = null;
            for (const candsOff of [offs, offs[0].length >= 3 && offs[1].length >= 3 ? offs.map(o2 => o2.slice(0, -1)) : null].filter(Boolean)) {
              for (const tos of [['entry', 'exit'], ['exit', 'entry']]) {
                const P2 = candsOff.map((Q, k) => Q.concat(konTo(Q[Q.length - 1], l[tos[k]])));
                if (HT.crossPt && P2[0].some((_, i) => i > 0 && P2[1].some((__, j) => j > 0 && HT.crossPt(P2[0][i - 1], P2[0][i], P2[1][j - 1], P2[1][j])))) continue;
                const scB = !segClear(P2[0][P2[0].length - 2], P2[0][P2[0].length - 1]) || !segClear(P2[1][P2[1].length - 2], P2[1][P2[1].length - 1]) ? 5000 : 0;
                const scLp = HT.loopCrossStats(P2, rmLoops, l, [Te, Tx]).tot * 200;
                const totSc = scB + scLp + HG.plen2(P2[0]) + HG.plen2(P2[1]);
                if (!bestFin || totSc < bestFin.sc) bestFin = { tos, P2, sc: totSc };
              }
            }
            if (!bestFin) return false;
            bestFin.tos.forEach((to, k) => {
              const role = to === 'entry' ? 's' : 'r';
              const targetPp = P.pipes.find(pp => pp.role === role) || P.pipes[k];
              targetPp.role = role;
              targetPp.pts = HG.clean(bestFin.P2[k].map(p => [r4o(p[0]), r4o(p[1])]), 1e-7);
            });
            P.pipes.sort((a, b) => locM(a.pts[0])[0] - locM(b.pts[0])[0]);
            rebuildManFanAndLens(PPl, P.man, true);
            return true;
          };

          const otkRunPairFix = (PPl, curAudit) => {
            let bestA = curAudit || otkAudit(PPl), curPP = PPl;
            const saveManSnap = manId => {
              const man = HM.get(m, manId);
              return { man, members: man && man.members ? man.members.slice() : null, pipes: clonePipesArr(curPP.pipes) };
            };
            const restoreManSnap = sv => {
              if (sv.man && sv.members) sv.man.members = sv.members;
              curPP.pipes = sv.pipes;
              if (sv.man) { HM.touch(m); HM.regenPorts(m, sv.man); }
            };
            for (let pass = 0; pass < 3; pass++) {
              if (bestA.px === 0 && bestA.plx.tot === 0 && bestA.badFails === 0) break;
              let improved = false;
              for (const [Pa, Pb] of bestA.pxPairs) {
                if (Pa.man === Pb.man) {
                  const man = HM.get(m, Pa.man);
                  if (man && man.members) {
                    const iA = man.members.indexOf(Pa.loop.id), iB = man.members.indexOf(Pb.loop.id);
                    if (iA >= 0 && iB >= 0 && iA !== iB) {
                      const sv = saveManSnap(man.id);
                      const gateA = Pa.pipes[0].pts[0].slice(), gateB = Pb.pipes[0].pts[0].slice();
                      [man.members[iA], man.members[iB]] = [man.members[iB], man.members[iA]];
                      rebuildManFanAndLens(curPP, man.id, true);
                      const aTest = otkAudit(curPP);
                      if (otkBetter(aTest.key, bestA.key)) { bestA = aTest; improved = true; break; }
                      otkReroutePair(Pa, curPP, true, gateB);
                      otkReroutePair(Pb, curPP, true, gateA);
                      const aTest2 = otkAudit(curPP);
                      if (otkBetter(aTest2.key, bestA.key)) { bestA = aTest2; improved = true; break; }
                      restoreManSnap(sv);
                    }
                  }
                }
              }
              if (improved) continue;
              const candidates = bestA.badCircs.slice(0, 12);
              for (const avoidLp of [true, false]) {
                if (!avoidLp && bestA.px === 0 && bestA.badFails === 0) break;
                for (const Pc of candidates) {
                  const sv = saveManSnap(Pc.man);
                  const PcRef = curPP.pipes.find(x => x.loop && Pc.loop && x.loop.id === Pc.loop.id) || Pc;
                  if (otkReroutePair(PcRef, curPP, avoidLp, null)) {
                    const aNew = otkAudit(curPP);
                    if (otkBetter(aNew.key, bestA.key) && aNew.px <= bestA.px) {
                      bestA = aNew; improved = true; break;
                    }
                  }
                  restoreManSnap(sv);
                }
                if (improved) break;
              }
              if (!improved) break;
            }
            return { PP: curPP, audit: bestA };
          };

          // Run Stage 2 OTK Inspector + Auto-Fixer!
          let otkSt = snapState(PP), otkA = otkAudit(PP);
          const otkAccept = (candA, refA) => candA.missing <= refA.missing && candA.px <= refA.px && otkBetter(candA.key, refA.key);
          if (otkA.px > 0 || otkA.plx.tot > 0 || otkA.badFails > 0) {
            const fx1 = otkRunPairFix(PP, otkA);
            if (otkAccept(fx1.audit, otkA)) { PP = fx1.PP; otkA = fx1.audit; otkSt = snapState(PP); }
            else PP = restoreSnap(otkSt);
            if (!codesOpt && (otkA.px > 0 || otkA.badFails > 0 || otkA.plx.cross >= 2)) {
              const badZoneIds = [...new Set([
                ...otkA.pxPairs.flatMap(([a, b]) => [a.zone, b.zone]),
                ...otkA.plx.badZones,
                ...(PP.fail || []).filter(isBadFail).map(f => f.zone).filter(Boolean)
              ])];
              badZoneIds.sort((a, b) => {
                const za = HM.get(m, a), zb = HM.get(m, b);
                return ((zb && zb.loopsN) || 1) - ((za && za.loopsN) || 1);
              });
              for (const zid of badZoneIds.slice(0, 2)) {
                const z = HM.get(m, zid);
                if (!z || z._qisqardi) continue;
                const nZ = Math.max(1, Math.round(z.loopsN || 1));
                if (z.edgeZone && (+z.edgeZone.area > 0 || +z.edgeZone.width > 0) && +z.edgeZone.pitch > 0.04) continue;
                const zbb = HG.bbox(z.polygon);
                const manZ = HM.get(m, z.manifoldK || z.manifold) || m.manifolds.find(mx => mx.level === lid && mx.kind === 'ufh' && (mx.members || []).some(id => id.startsWith(zid + ':')));
                const codeTries = nZ >= 2
                  ? [['SE', 'SW', 'SW'], ['WS', 'SW', 'SW'], ['SE', 'SE', 'SW'], ['SW'], ['SE'], ['WS']]
                  : [['SW'], ['SE'], ['WS'], ['NW'], ['EN']];
                const tryCodeWithOptionalCorridor = (cArr, rcStrips) => {
                  const stZ = snapState(PP);
                  const brSave = res.levels[lid];
                  (rcStrips || []).forEach((rcS, ri) => {
                    if (rcS && rcS[2] - rcS[0] >= 0.16 && rcS[3] - rcS[1] >= 0.16) {
                      m.obstacles.push({ id: 'B64YO_' + zid + '_OTK' + ri, level: lid, room: z.room, kind: 'b64yo', zoneId: zid, keepMan: true, polygon: HG.rectPoly(rcS[0], rcS[1], rcS[2], rcS[3]) });
                    }
                  });
                  HM.touch(m);
                  const cOpt = cArr ? { [zid]: cArr.length > 1 ? cArr.slice(0, nZ) : cArr } : undefined;
                  const oZ = { failed: [], zones: [] };
                  trassaLoops(m, { level: lid, zones: [zid], reachFor, b64Ctx, codes: cOpt }, oZ);
                  if (!oZ.failed.length) {
                    fixManHitsOnLevel();
                    const BR_Z = (rcStrips && rcStrips.length) ? HT.bundleRoutes(m, lid) : BR;
                    const PPz = HT.pipesFromBundles(m, lid, BR_Z), az = otkAudit(PPz);
                    if (otkAccept(az, otkA)) {
                      BR = BR_Z; res.levels[lid] = BR_Z;
                      PP = PPz; otkA = az; otkSt = snapState(PP);
                      return cOpt || null;
                    }
                  }
                  res.levels[lid] = brSave;
                  PP = restoreSnap(stZ);
                  return undefined;
                };
                const corrSets = [];
                if (manZ) {
                  const hUm = HT.manHalfU(m, manZ) + 0.16;
                  const dS = Math.abs(manZ.pos[1] - zbb[1]), dN = Math.abs(zbb[3] - manZ.pos[1]);
                  const dW = Math.abs(manZ.pos[0] - zbb[0]), dE = Math.abs(zbb[2] - manZ.pos[0]);
                  const mSide = dS < 0.35 ? 'S' : dN < 0.35 ? 'N' : dW < 0.35 ? 'W' : dE < 0.35 ? 'E' : null;
                  const sideR = (s, w) => s === 'S' ? [zbb[0], zbb[1], zbb[2], zbb[1] + w]
                    : s === 'N' ? [zbb[0], zbb[3] - w, zbb[2], zbb[3]]
                    : s === 'W' ? [zbb[0], zbb[1], zbb[0] + w, zbb[3]]
                    : [zbb[2] - w, zbb[1], zbb[2], zbb[3]];
                  const sideGapR = (s, w) => {
                    if (s === 'S') return manZ.pos[0] <= (zbb[0] + zbb[2]) / 2 ? [Math.min(zbb[2] - 0.5, manZ.pos[0] + hUm), zbb[1], zbb[2], zbb[1] + w] : [zbb[0], zbb[1], Math.max(zbb[0] + 0.5, manZ.pos[0] - hUm), zbb[1] + w];
                    if (s === 'N') return manZ.pos[0] <= (zbb[0] + zbb[2]) / 2 ? [Math.min(zbb[2] - 0.5, manZ.pos[0] + hUm), zbb[3] - w, zbb[2], zbb[3]] : [zbb[0], zbb[3] - w, Math.max(zbb[0] + 0.5, manZ.pos[0] - hUm), zbb[3]];
                    return sideR(s, w);
                  };
                  if (mSide === 'S' || mSide === 'N') {
                    const adjW = manZ.pos[0] <= (zbb[0] + zbb[2]) / 2 ? 'W' : 'E';
                    corrSets.push([sideR(adjW, 0.29), sideGapR(mSide, 0.35)]);
                    corrSets.push([sideGapR(mSide, 0.35)]);
                  } else if (mSide) {
                    corrSets.push([sideR(mSide, 0.34)]);
                  }
                }
                let wonZOpt = null;
                for (const cArr of codeTries) {
                  const r0 = tryCodeWithOptionalCorridor(cArr, null);
                  if (r0 !== undefined) wonZOpt = r0;
                  if (otkA.px === 0 && otkA.plx.tot === 0 && otkA.badFails === 0) break;
                  if ((otkA.px > 0 || otkA.plx.cross >= 4) && corrSets.length) {
                    for (const cs of corrSets) {
                      const r1 = tryCodeWithOptionalCorridor(cArr, cs);
                      if (r1 !== undefined) { wonZOpt = r1; break; }
                    }
                    if (otkA.px === 0 && otkA.plx.tot === 0) break;
                  }
                }
                if (otkA.px === 0 && otkA.plx.tot > 0 && Math.min(zbb[2] - zbb[0], zbb[3] - zbb[1]) >= 1.2) {
                  for (const cs of corrSets.slice(0, 2)) {
                    if (tryCodeWithOptionalCorridor(wonZOpt ? wonZOpt[zid] : null, cs) !== undefined && otkA.plx.tot === 0) break;
                  }
                }
                if (otkA.px === 0 && otkA.plx.cross === 0 && otkA.plx.overlap === 0 && otkA.badFails === 0) break;
              }
              if (otkA.px > 0 || otkA.plx.tot > 0) {
                const fxEnd = otkRunPairFix(PP, otkA);
                if (otkAccept(fxEnd.audit, otkA)) { PP = fxEnd.PP; otkA = fxEnd.audit; otkSt = snapState(PP); }
                else PP = restoreSnap(otkSt);
              }
            }
          }
          PP.fail = (PP.fail || []).filter(f => !isBadFail(f) || !PP.pipes.some(P => P.loop && P.loop.id === f.loop && P.pipes.every(pp => (pp.plan || pp.pts || []).length >= 2)));
        }
        const kFinal = ppKey(PP);
        if (reLane) return { PP, k: kFinal };
        res.levels[lid].pipes = PP; (res.pipeFail = res.pipeFail || []).push(...PP.fail);
        m.b64 = m.b64 || {}; m.b64[lid] = { holes: PP.holes, bundles: PP.bundles, loopFail: o2.failed.slice() };   // chizma / smeta / natija kartasi uchun
        // runs (LEAD-…-s / -r) — chizma, 3D, gidravlika uchun
        m.runs = (m.runs || []).filter(r => !(/^LEAD-/.test(r.id) && r.level === lid));
        const sys = (m.systems.find(x => x.kind === 'ufh' && x.level === lid) || {}).id;
        PP.pipes.forEach(P => P.pipes.forEach(pp => { if (!pp.p3) return; const man = HM.get(m, P.man);
          m.runs.push({ id: 'LEAD-' + P.loop.id + '-' + pp.role, system: sys, role: pp.role === 's' ? 'supply' : 'return', from: pp.role === 's' ? pp.port : P.loop.id + '.r', to: pp.role === 's' ? P.loop.id + '.s' : pp.port,
            material: 'PEX-AL-PEX', size: '16×2', points: pp.role === 's' ? pp.p3 : pp.p3.slice().reverse(), laying: 'xps', level: lid, auto: 'b64', L: pp.L, ins: pp.ins, insIv: pp.insIv }); }));
        HM.touch(m);
      };
      m.levels.forEach(lv => runLv(lv, false));
      return res;
    });
  }
  /* ★ B64 · natija kartasi: trubalar soni, uzunlik (borish / qaytish), izolyatsiya, teshiklar, kesishishlar (truba×truba — 0 bo'lishi
     kerak), eng keng to'p. Kesishish — rejada, bir qavatda (B64 talabi: 0). ★ B64-3: truba × kontur hisoblanmaydi (podvodka konturlar ostida) */
  function ufhB64Hisobot(m, onlyLid) {
    const o = { n: 0, Ls: 0, Lr: 0, insS: 0, insR: 0, teshik: 0, teshikEni: 0, kesish: 0, kesishK: 0, kesishLoop: 0, kesXona: {}, enKeng: 0, enKengN: 0, yolak: [], erkin: [] };
    /* devor yonida turmagan kollektor (orqasida 0,45 m gacha devor yo'q): to'plar xona o'rtasidan chiqadi, o'z xonasi bo'linadi —
       natija kartasi «devorga surish» ni taklif qiladi */
    m.manifolds.filter(x => x.kind === 'ufh' && (!onlyLid || x.level === onlyLid)).forEach(x => { const F = HM.manFrame(x), W = m.walls.filter(w => w.level === x.level).map(w => HG.wallPoly(w));
      if (![0.05, 0.15, 0.25, 0.35, 0.45].some(t => { const b = [x.pos[0] - F.n[0] * t, x.pos[1] - F.n[1] * t]; return W.some(P => HG.pip(b, P)); })) o.erkin.push(x.id); });   // orqasida 0,45 m gacha devor yo'q
    const sg = Q => { const a = []; for (let i = 1; i < Q.length; i++) if (Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) > 1e-6) a.push([Q[i - 1], Q[i]]); return a; };
    m.levels.forEach(lv => { if (onlyLid && lv.id !== onlyLid) return; const rs = m.runs.filter(r => r.level === lv.id && r.auto === 'b64'); if (!rs.length) return;
      rs.forEach(r => { o.n++; if (r.role === 'supply') { o.Ls += r.L || 0; o.insS += r.ins || 0; } else { o.Lr += r.L || 0; o.insR += r.ins || 0; } });
      const zOf = id => id.replace(/^LEAD-/, '').replace(/-[sr]$/, '').replace(/:\d+$/, ''), qo = (z, n) => { o.kesXona[z] = (o.kesXona[z] || 0) + n; };   // ★ B64 · kesishishda qatnashgan xonalar (natija kartasi)
      const S = rs.map(r => sg(r.points)); for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { let n = 0; for (const [a, b] of S[i]) for (const [c, d] of S[j]) if (HG.segInt(a, b, c, d, -1e-6)) n++; if (n) { o.kesish += n; qo(zOf(rs[i].id), n); if (zOf(rs[j].id) !== zOf(rs[i].id)) qo(zOf(rs[j].id), n); } }
      const lpsLv = m.ufhLoops.filter(l => HM.levelOf(m, l) === lv.id);
      if (lpsLv.length) {
        const roomOfZ = new Map(m.ufhZones.map(z => [z.id, z.room]));
        rs.forEach(r => {
          const rPts = (r.points || []).map(p => [p[0], p[1]]);
          const rPtsFwd = r.role === 'return' ? rPts.slice().reverse() : rPts;
          const ownId = r.role === 'supply' ? r.to.replace(/\.s$/, '') : r.from.replace(/\.r$/, '');
          const ownL = lpsLv.find(l => l.id === ownId);
          const ownRoom = ownL ? roomOfZ.get(ownL.zone) : null;
          if (!ownL || !ownRoom) return;
          const rmLoops = lpsLv.filter(l => roomOfZ.get(l.zone) === ownRoom);
          const stK = HT.loopCrossStats([rPtsFwd], rmLoops, ownL);
          if (stK.cross > 0) o.kesishLoop += stK.cross;
        });
      }
      const I = (m.b64 || {})[lv.id]; if (I) { o.teshik += I.holes.length; I.holes.forEach(h => { o.teshikEni = Math.max(o.teshikEni, h.eni); }); I.bundles.forEach(b => { if (b.eni > o.enKeng) { o.enKeng = b.eni; o.enKengN = b.n; } }); } });   // ★ B64-3: yolak — bo'sh (xonada podvodka yo'lagi yo'q)
    ['Ls', 'Lr', 'insS', 'insR'].forEach(k => { o[k] = Math.round(o[k] * 10) / 10; }); return o;
  }
  return { CODES: ['EN', 'ES', 'WN', 'WS', 'NE', 'NW', 'SE', 'SW'], trassaAll, trassaLoops, trassaRoutes, ufhPodvodka, routeLevelOps, placeZoneLoops, syncOutlets, bendsInput, bends, lifted, bendUnit: bUnit, radTrassa, ufhLeads, ufhB64, ufhB64Hisobot };
})();

/* ============================================================
   _zina_iz.js — ★ B64-3 · ZINAPOYA IZI (Muzaffar aka, 23.10.2026: «uy3d dagi o'lcham/joy qoidasidan zinapoya izini hisoblaydigan kichik
   toza funksiya — uy3d ham, avto ham shu bitta funksiyani ishlatadi; 3D ochilishi shart emas, 484 KB yuklanmaydi»)

   3D dvigatelsiz (THREE yo'q): zina3d.js dvigatelidagi zinapoya modellarining gabariti (`buildStairsModel`, hvac_3d_equipment_engine_ext.js) —
   pog'onalar soni va eni H dan (QMQ 2.08.01-19: 2h + b = 615 mm, h ≈ 158 mm); natija — Box3 bilan bir xil (t513 da dvigatel bilan
   solishtiriladi). ★ B62-4a (24.10.2026): dvigatel 3.4.4 — balandlik 2000…5000 mm, gabarit pad/plita bilan aniq (ikki marshli
   2,1 × (n₁·b + 1,4) m, burilishli 2,0 × 2,65 m, bir marshli 1,05 × ((n − 1)·b + 0,6) m), model gabarit markazida (cz = 0).
   Joy, tur va burilish qoidasi — o'zgarmagan. Tur, joy va yo'nalish — uy3d `zinaQur` qoidasi (I605): xonaga sig'adigan birinchi tur (ikki
   marshli → burilishli → bir marshli), hech biri sig'masa — ikki marshli (`sig: false`); joy — xona qutisi markazi; sukut — uzun tomoni
   bo'ylab, foydalanuvchi burishi P.zina3d['fid|rid'] (90° qadam). Qavat balandligi H — chaqiruvchidan (uy3d: up.elev − q.elev; issiq pol
   oynasi va avto: shu qavat `height` — 3D oynasidagi `byY` kabi).

   Bu fayl ikki to'plamga kiradi (build_avto.cjs → avto.js `HZ`, build_lod400.cjs → lod400.js `HvacZinaIz`) — manba bitta.
   ============================================================ */
const HvacZinaIz = (function () {
  'use strict';
  const TUR = ['st_two_flight_rc', 'st_u_turn_winder', 'st_single_flight'], ZINA = /zina|лестниц/i;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* pog'onalar: 3.4.4 dvigatelidagidek (dn = round(H·1000) mm, 2000…5000 ichida; kamida 6 pog'ona) */
  function pog(H) { const Hm = clamp(Math.round(H * 1000) || 3000, 2000, 5000), n = Math.max(6, Math.round(Hm / 158)); return { n, tB: Math.round(615 - 2 * (Hm / n)) / 1000 }; }
  /* gabarit: sx — eni (model x), sz — uzunligi (model z), cz — model markazining z siljishi (uy3d modelni −c ga suradi); m */
  function gabarit(tur, H) {
    const { n, tB } = pog(H);
    if (tur === 'st_two_flight_rc') return { sx: 2.1, sz: Math.floor(n / 2) * tB + 1.4, cz: 0 };   // 2 marsh + oraliq maydoncha 1,0 + boshlash pad 0,4
    if (tur === 'st_u_turn_winder') return { sx: 2.0, sz: 2.65, cz: 0 };                          // asos ramasi
    if (tur === 'st_single_flight') return { sx: 1.05, sz: (n - 1) * tB + 0.6, cz: 0 };            // pastki va yuqori plita
    return null;
  }
  /* izi: xona (pts — reja koordinatasi), H, burish (0/90/180/270) → { tur, sig, sx, sz, rot, poly } yoki null (zina xonasi emas).
     rot — umumiy burilish (sukut 90°, agar xona x bo'ylab uzun bo'lsa); poly — rejadagi to'rtburchak (xona qutisi markazida) */
  function izi(nom, pts, H, bur) {
    if (!ZINA.test(String(nom || '')) || !pts || pts.length < 3 || !(H > 0)) return null;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const dx = x1 - x0, dy = y1 - y0, uzun = Math.max(dx, dy), qisqa = Math.min(dx, dy), qo = ((+bur || 0) % 360 + 360) % 360;
    let tur = null, g = null, bir = null;
    TUR.forEach(t => { if (tur) return; const o = gabarit(t, H); if (!o) return; if (o.sx <= qisqa + 0.005 && o.sz <= uzun + 0.005) { tur = t; g = o; return; } if (!bir) bir = { t, o }; });
    let sig = !!tur; if (!tur) { tur = bir.t; g = bir.o; }
    if (sig && qo % 180 === 90) sig = g.sz <= qisqa + 0.005 && g.sx <= uzun + 0.005;   // ko'ndalang burilgan — sig'adimi
    const rot = ((dx > dy ? 90 : 0) + qo) % 360, ox = rot % 180 === 0 ? g.sx : g.sz, oy = rot % 180 === 0 ? g.sz : g.sx, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return { tur, sig, sx: g.sx, sz: g.sz, cz: g.cz, rot, olcham: [Math.round(g.sx * 1000), Math.round(g.sz * 1000)], xona: [Math.round(qisqa * 1000), Math.round(uzun * 1000)],
      poly: [[cx - ox / 2, cy - oy / 2], [cx + ox / 2, cy - oy / 2], [cx + ox / 2, cy + oy / 2], [cx - ox / 2, cy + oy / 2]] };
  }
  return { TUR, ZINA, pog, gabarit, izi };
})();

/* ★ B56-1 · AVTO DVIGATEL — adapter (UI siz)
   AD.kirish(K)      — birlashtirish/trassa/kirish.json → dvigatel modeli (prototip-v3 tools/trassa_natija.js buildModel dagidek)
   AD.natija(m, K)   — dvigatel modeli → natija.json (FORMAT.md 3-bo'lim; tekshiruv-trassa.js shu faylni o'lchaydi)
   AD.toHM(...) / AD.fromHM(...) — platforma ↔ dvigatel (pastda) */
const AD = (function () {
  const r4 = v => Math.round(v * 10000) / 10000;

  /* ---------- kirish.json → model ----------
     Kirish va platforma portlarining farqi (kirish.json o'zgartirilmaydi):
     - kollektor: kirish.json da ramka boshi man.pos, modelda man.pos + 6 mm · n (Q24) — man.pos 6 mm orqaga olinadi;
     - radiator: kirish.json da port tananing pastida, modelda H-blok dumining uchida, 50 mm pastda (Q28) — natijada truba oxiri
       kirish.json portiga qo'yiladi (natija()). */
  function kirish(K) {
    const m = HM.empty(K.project && K.project.name || 'trassa');
    m.project.t_out = (K.project && K.project.t_out) != null ? K.project.t_out : -14;
    m.levels = K.levels.map(l => ({ id: l.id, name: l.name, elev: l.elev, height: l.height, clear: l.height - 0.3, floorType: l.elev > 0 ? 'slab' : 'ground', ufh: { styT: 5, styLam: 1.74 }, pol: { layers: {}, izol: { Penopleks: l.xpsCm || 3 } } }));
    m.walls = K.walls.map(w => ({ id: w.id, level: w.level, a: w.a.slice(), b: w.b.slice(), thick: w.thick, kind: w.kind, h: 3 }));
    m.openings = K.openings.map(o => ({ id: o.id, wall: o.wall, kind: o.kind, offset: o.offset, width: o.width, height: o.kind === 'door' ? 2.1 : 1.5 }));
    m.rooms = K.rooms.map(r => ({ id: r.id, level: r.level, name: r.name, type: r.type, polygon: r.polygon.map(p => p.slice()), t_in: 20 }));
    m.obstacles = (K.obstacles || []).map(o => ({ id: o.id, room: o.room, kind: o.kind || 'nopipe', name: o.name, polygon: o.polygon.map(p => p.slice()) }));
    m.joints = (K.joints || []).map(j => ({ id: j.id, level: j.level, polyline: j.polyline.map(p => p.slice()), reason: j.reason, zone: j.zone || null }));
    m.ufhZones = K.ufhZones.map(z => ({ id: z.id, room: z.room, polygon: z.polygon.map(p => p.slice()), pitch: z.pitch, pattern: z.pattern || 'spiral', pipe: z.pipe || 'PEX-AL-PEX', bendK: z.bendK || 5, wallGap: z.wallGap, edgeZone: z.edgeZone || { width: 0, pitch: 0.1 }, parent: z.parent || undefined, loopsN: z.loops, manifoldK: z.manifold }));
    m.systems = [];
    K.levels.forEach(l => { m.systems.push({ id: 'S' + l.id + 'U', kind: 'ufh', scheme: 'luch', level: l.id, members: [] }, { id: 'S' + l.id + 'R', kind: 'rad', scheme: 'luch', level: l.id, members: [] }); });
    HM.touch(m);
    // radiatorlar: devor bo'ylab joy (pos) va devordan masofa (gaps.wall) kirish.json dagi tana to'rtburchagidan
    K.radiators.forEach(rk => {
      const w = m.walls.find(q => q.id === rk.wall), f = HG.wallFrame(w), c = HG.centroid(rk.rect);
      const r = { id: rk.id, room: rk.room, wall: rk.wall, pos: 0, family: rk.family, catalog: null, size: JSON.parse(JSON.stringify(rk.size || {})), connection: rk.connection || 'bottomVK', valves: rk.valves || 'hblock', head: false, gaps: { floor: Math.round((rk.z0 || 0.1) * 1000), sill: 100, wall: 40 } };
      const t = (c[0] - w.a[0]) * f.ux + (c[1] - w.a[1]) * f.uy, d = Math.abs((c[0] - w.a[0]) * f.nx + (c[1] - w.a[1]) * f.ny);
      r.pos = r4(t); r.gaps.wall = Math.round((d - w.thick / 2 - HM.radDims(r).D / 2) * 1000);
      m.radiators.push(r);
      const sys = m.systems.find(s => s.kind === 'rad' && s.level === rk.level); if (sys && rk.manifold) sys.members.push(rk.id);
    });
    HM.touch(m);
    K.manifolds.forEach(xk => {
      const a = (xk.rot || 0) * Math.PI / 180, n = [-Math.sin(a), Math.cos(a)];
      const man = { id: xk.id, name: xk.name || xk.id, kind: xk.kind, level: xk.level, pos: [r4(xk.pos[0] - n[0] * HM.KOL_Y0), r4(xk.pos[1] - n[1] * HM.KOL_Y0), xk.pos[2] != null ? xk.pos[2] : 0.4], rot: xk.rot || 0, inlet: xk.inlet === 'L' ? 'L' : 'R', mixing: 'none', cabinet: 'none', members: xk.kind === 'rad' ? xk.circuits.slice() : [], feed: [] };
      m.manifolds.push(man);
    });
    HM.touch(m);
    m.radiators.forEach(r => HM.regenPorts(m, r));
    m.manifolds.forEach(x => HM.regenPorts(m, x));
    return m;
  }

  /* ---------- model → natija.json ---------- */
  const crossPt = (a, b, c, d) => {   // tekshiruvchidagidek: ikkala kesmaning ichki nuqtasi (uchidan 1 mm dan uzoq), parallel emas
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0], la = Math.hypot(r[0], r[1]), lc = Math.hypot(s[0], s[1]);
    if (la < 1e-9 || lc < 1e-9 || Math.abs(den) < 1e-9 * la * lc) return null;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    if (t <= 0.001 / la || t >= 1 - 0.001 / la || u <= 0.001 / lc || u >= 1 - 0.001 / lc) return null;
    return [a[0] + t * r[0], a[1] + t * r[1]];
  };
  const planOf = P => { const out = []; for (const p of P) if (!out.length || Math.hypot(out[out.length - 1][0] - p[0], out[out.length - 1][1] - p[1]) > 1e-4) out.push([p[0], p[1]]); return out; };
  function natija(m, K, B) {
    const port = new Map(((K && K.ports) || []).map(p => [p.id, p]));
    const manOf = pid => { const x = /^(.+)\.o(\d+)\.[sr]$/.exec(pid || ''); return x ? { man: x[1], out: +x[2] } : null; };
    const runs = m.runs.filter(r => /^(LEAD|P)-/.test(r.id)).map(r => {
      const lead = /^LEAD-/.test(r.id), mp = manOf(r.role === 'supply' ? r.from : r.to), circuit = r.id.replace(/^(LEAD|P)-/, '').replace(/-[sr]$/, '');
      const P = r.points.map(p => [r4(p[0]), r4(p[1]), r4(p[2])]);
      const fix = (i, pid) => { const q = port.get(pid); if (!q) return; P[i] = q.pos.map(r4); };
      if (r.role === 'supply') { fix(0, r.from); if (!lead) fix(P.length - 1, r.to); } else { fix(P.length - 1, r.to); if (!lead) fix(0, r.from); }
      return { id: r.id, kind: lead ? 'lead' : 'radPair', role: r.role, circuit, manifold: mp && mp.man, outlet: mp && mp.out, material: r.material, size: r.size, laying: r.laying || 'xps', level: r.level || HM.levelOf(m, r), points: P };
    });
    const loops = m.ufhLoops.map(l => ({ id: l.id, zone: l.zone, manifold: l.manifold, outlet: l.outlet, pattern: l.pattern === 'meander' ? 'snake' : (l.pattern || 'spiral'), pitch: l.pitch, entry: l.entry.map(r4), exit: l.exit.map(r4), path: l.path.map(p => [r4(p[0]), r4(p[1])]) }));
    // kesishishlar: rejadagi har kesishish, ustidan o'tadigan truba — egilish hisobi (HvacBends) tanlagani
    B = B || AV.bends(m); const overOf = new Map();
    (B.humps || []).forEach(h => (h.under || []).forEach(u => { overOf.set(h.pipe + '|' + u, h); }));
    const crossings = [], byLv = new Map();
    runs.forEach(r => { if (!byLv.has(r.level)) byLv.set(r.level, []); byLv.get(r.level).push({ r, P: planOf(r.points) }); });
    for (const [, arr] of byLv) for (let a = 0; a < arr.length; a++) for (let b = a + 1; b < arr.length; b++) {
      const A = arr[a], Bq = arr[b], found = [];
      for (let i = 1; i < A.P.length; i++) for (let j = 1; j < Bq.P.length; j++) { const x = crossPt(A.P[i - 1], A.P[i], Bq.P[j - 1], Bq.P[j]); if (x && !found.some(f => Math.hypot(f[0] - x[0], f[1] - x[1]) < 0.05)) found.push(x); }
      found.forEach(x => {
        const over = overOf.has(A.r.id + '|' + Bq.r.id) ? A.r.id : overOf.has(Bq.r.id + '|' + A.r.id) ? Bq.r.id : (A.r.kind === 'radPair' && Bq.r.kind !== 'radPair' ? A.r.id : Bq.r.kind === 'radPair' && A.r.kind !== 'radPair' ? Bq.r.id : (A.r.id > Bq.r.id ? A.r.id : Bq.r.id));
        crossings.push({ runA: A.r.id, runB: Bq.r.id, over, pos: [r4(x[0]), r4(x[1])] });
      });
    }
    return { schema: 'hvacpro-trassa-natija/1', author: 'claude-code', runs, ufhLoops: loops, crossings };
  }

  /* ================= platforma ↔ dvigatel =================
     Platforma (index.html trassaFloorsForDraw / ufhFloorsForDraw, P.ufh[fi].kollektors): metr, Y PASTGA, nuqta [x, y].
     Dvigatel: metr, Y TEPAGA — y ishorasi almashtiriladi (fy). Burchak: platforma K.rot radian (y pastga) → dvigatel −rot gradus.
     toHM({ tr, uf, pitch }) → { m, map }:
       tr    — trassaFloorsForDraw() natijasi (devorlar, eshiklar, xonalar, radiatorlar rads[].k, qozon, shaxta);
       uf    — ufhFloorsForDraw() yoki P.ufh (xonalar rid bilan, ufh, loops = I393 dagi n; kollektors[]: p, rot, conn, rids);
       pitch — rid → qadam, m (platformada r.pitch sm / 100; berilmasa 0,2);
       tosiq — [{ fid, pts }] quvursiz joylar (ustun va h.k.; platformada hozircha obyekt yo'q — B56-2 sinovi uchun).
     Qavat fi: daraja 'L<fi+1>', balandligi — avvalgi qavatlar stoyakH yig'indisi. Radiator kollektori (luch) — qozon, bo'lmasa shaxta
     nuqtasida, eng yaqin devorga qo'yiladi ('K<fi>.R'); har radiator — bitta juft (platformada har biri alohida tarmoq).
     fromHM(m, map) → { [fid]: { branches, kollektors } } — hisob maydonlariga TEGMAYDI, faqat chizma uchun:
       branches[]         — { from, hops: [{ rad, k, path }] } (rad — o'sha qavat rads indeksi, k bilan tekshiriladi);
       kollektors[ki]     — { leads: { rid: path }, halqa: { rid: [{ path, pitch, L }] } } (K.halqa — yangi, hisobga kirmaydi). */
  const fy = p => [r4(p[0]), r4(-p[1])];
  const dSeg = (p, a, b) => HG.distPtSeg(p, a, b);
  function toHM(src) {
    src = src || {}; const TR = src.tr || [], UF = src.uf || [], pitchOf = typeof src.pitch === 'function' ? src.pitch : ((rid, fid) => (src.pitch && ((fid != null && src.pitch[fid + '|' + rid]) || src.pitch[rid])) || 0.2);
    const maOf = (rid, fid, fiIdx) => (src.ma && ((fid != null && src.ma[fid + '|' + rid]) || src.ma['f' + fiIdx + '|' + rid] || src.ma[rid])) || null;
    const edgeOf = (rid, fid, fiIdx) => {
      const me = maOf(rid, fid, fiIdx);
      return (me && me.chekka && +me.edgeArea > 0) ? { area: +me.edgeArea, pitch: +me.pE || 0.1, width: +me.edgeWidth || 0 } : { width: 0, pitch: 0.1 };
    };
    const m = HM.empty(src.name || 'loyiha'), map = { floors: [], why: [] };
    let elev = 0;
    const nF = Math.max(TR.length, UF.length);
    for (let fi = 0; fi < nF; fi++) {
      const T = TR[fi] || null, U = UF[fi] || null, B = T || U, lid = 'L' + (fi + 1), F = { fi, fid: B.fid, lid, rads: [], zones: {}, mans: {}, radMan: null, src: null };
      map.floors.push(F);
      const h = +B.height || 3;
      m.levels.push({ id: lid, name: B.name || lid, elev: r4(elev), height: h, clear: h - 0.3, ufh: { styT: 5, styLam: 1.74 }, pol: { layers: {}, izol: { Penopleks: 3 } } });
      elev += +B.stoyakH || (h + 0.3);
      // xonalar: issiq pol qavatidan (rid bor), bo'lmasa trassa qavatidan
      const rooms = (U && U.rooms && U.rooms.length ? U.rooms : (T && T.rooms) || []);
      rooms.forEach((r, i) => { if (!r || !Array.isArray(r.pts) || r.pts.length < 3) return; const id = 'X' + fi + '.' + (r.rid != null ? r.rid : 'n' + i); m.rooms.push({ id, level: lid, name: r.name || id, type: r.type || '', polygon: HG.cleanPoly(r.pts.map(fy), 1e-9), t_in: 20, rid: r.rid != null ? String(r.rid) : null }); });
      // devorlar va teshiklar (eshik/oyna — o'q chizig'i shu devorda yotgan eng yaqin devorga)
      let rawWalls = (B.walls && B.walls.length) ? B.walls : [];
      if (!rawWalls.length && rooms.length) {
        const syn = [];
        rooms.forEach(r => {
          const pts = r && r.pts; if (!Array.isArray(pts) || pts.length < 3) return;
          for (let e = 0; e < pts.length; e++) {
            const a = pts[e], b = pts[(e + 1) % pts.length], L = HG.d2(a, b);
            if (L < 0.05) continue;
            const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
            const dup = syn.some(w => {
              const wl = HG.d2(w.a, w.b) || 1, wx = (w.b[0] - w.a[0]) / wl, wy = (w.b[1] - w.a[1]) / wl;
              return Math.abs(ux * wx + uy * wy) > 0.98 && dSeg(mid, w.a, w.b) <= 0.12;
            });
            if (!dup) syn.push({ a: a.slice(), b: b.slice(), thick: 0.2, ext: false });
          }
        });
        rawWalls = syn;
      }
      rawWalls.forEach((w, i) => { m.walls.push({ id: 'W' + fi + '.' + i, level: lid, a: fy(w.a), b: fy(w.b), thick: +w.thick || 0.2, kind: w.ext ? 'ext' : 'int', h }); });
      const wallsF = m.walls.filter(w => w.level === lid);
      const opn = (o, kind, i) => {
        const a = fy(o.a), b = fy(o.b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], wd = HG.d2(a, b); if (wd < 0.05) return;
        let best = null;
        wallsF.forEach(w => { const f = HG.wallFrame(w), par = Math.abs(((b[0] - a[0]) * f.ux + (b[1] - a[1]) * f.uy) / wd); if (par < 0.98) return; const d = dSeg(mid, w.a, w.b); if (d <= w.thick / 2 + 0.06 && (!best || d < best.d)) best = { w, f, d }; });
        if (!best) wallsF.forEach(w => { const f = HG.wallFrame(w), par = Math.abs(((b[0] - a[0]) * f.ux + (b[1] - a[1]) * f.uy) / wd); if (par < 0.95) return; const d = dSeg(mid, w.a, w.b); if (d <= w.thick / 2 + 0.22 && (!best || d < best.d)) best = { w, f, d }; });
        if (!best) { map.why.push({ fid: B.fid, teshik: kind + i }); return; }
        const t = (mid[0] - best.w.a[0]) * best.f.ux + (mid[1] - best.w.a[1]) * best.f.uy;
        m.openings.push({ id: 'O' + fi + '.' + kind[0] + i, wall: best.w.id, kind, offset: r4(t), width: r4(wd), height: kind === 'door' ? 2.1 : 1.5 });
      };
      (B.doors || []).forEach((o, i) => opn(o, 'door', i));
      (B.windows || []).forEach((o, i) => opn(o, 'window', i));
      const roomAt = p => m.rooms.find(r => r.level === lid && HG.pip(p, r.polygon)) || null;
      /* devor turi xonalardan: ikki tomonida xona bo'lgan joyi bor — ichki (truba gilza bilan kesib o'tadi), aks holda tashqi.
         Platformada `ext` ba'zan hamma devorga qo'yilgan (teplovik_loyiha_2: 49 devorning 49 tasi) — unda xonalar uzilib qoladi. */
      wallsF.forEach(w => { const f = HG.wallFrame(w), h2 = w.thick / 2 + 0.1; let ins = false;
        for (const t of [0.15, 0.3, 0.5, 0.7, 0.85]) { const c = [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t]; if (roomAt([c[0] + f.nx * h2, c[1] + f.ny * h2]) && roomAt([c[0] - f.nx * h2, c[1] - f.ny * h2])) { ins = true; break; } }
        w.kind = ins ? 'int' : 'ext'; });
      if (!wallsF.some(w => w.kind === 'int') && m.rooms.filter(r => r.level === lid).length > 1) {
        wallsF.forEach(w => { const f = HG.wallFrame(w), h2 = Math.max(w.thick / 2 + 0.1, 0.25); let ins = m.openings.some(o => o.wall === w.id && o.kind === 'door');
          for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) { if (ins) break; const c = [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t], rA = roomAt([c[0] + f.nx * h2, c[1] + f.ny * h2]), rB = roomAt([c[0] - f.nx * h2, c[1] - f.ny * h2]); if (rA && rB && rA !== rB) { ins = true; break; } }
          w.kind = ins ? 'int' : 'ext'; });
      }
      m.systems.push({ id: 'S' + lid + 'U', kind: 'ufh', scheme: 'luch', level: lid, members: [] }, { id: 'S' + lid + 'R', kind: 'rad', scheme: 'luch', level: lid, members: [] });
      (src.tosiq || []).forEach((o, i) => { if (o.fid !== B.fid || !o.pts || o.pts.length < 3) return; const P = HG.cleanPoly(o.pts.map(fy), 1e-9), r = roomAt(HG.centroid(P)); if (r) m.obstacles.push({ id: 'US' + fi + '.' + i, room: r.id, kind: 'nopipe', name: o.name || 'Ustun', polygon: P }); });
      HM.touch(m);
      // ----- issiq pol: kollektorlar va zonalar -----
      const kols = (U && U.kollektors) || [];
      const wallPolys = wallsF.map(w => HG.wallPoly(w));
      const inWallF = pt => wallPolys.some(Wp => HG.pip(pt, Wp));
      const roomsF = m.rooms.filter(r => r.level === lid);
      kols.forEach((K, ki) => {
        if (!K || !K.p) return;
        const id = 'K' + fi + '.' + (ki + 1);
        let pos = fy(K.p);
        let rot = -(+K.rot || 0) * 180 / Math.PI, inlet = (K.conn || -1) > 0 ? 'L' : 'R';
        const nOf = r => { const a = r * Math.PI / 180; return [-Math.sin(a), Math.cos(a)]; };
        let n = nOf(rot);
        if (!roomAt([pos[0] + n[0] * 0.3, pos[1] + n[1] * 0.3]) && roomAt([pos[0] - n[0] * 0.3, pos[1] - n[1] * 0.3])) {
          rot += 180; inlet = inlet === 'L' ? 'R' : 'L'; n = nOf(rot);
        }
        // Agar kollektor devor ichida, tashqarisida yoki burchak uchida tiqilib turgan bo'lsa — xona ichkarisiga surib, n ni ichkariga qaratamiz
        const nKolL = (K.rids && K.rids.length) || +K.nloop || 4;
        const mrgCorner = Math.max(0.45, nKolL * 0.028 + 0.22);
        const nearCornerF = pt => roomsF.some(rm => (rm.polygon || []).some(v => HG.d2(pt, v) < 0.26));
        const okPos = (pt, nv) => !inWallF(pt) && !nearCornerF(pt) && !!roomAt(pt) && (!!roomAt([pt[0] + nv[0] * 0.25, pt[1] + nv[1] * 0.25]) || !!roomAt([pt[0] + nv[0] * 0.35, pt[1] + nv[1] * 0.35]));
        if (!okPos(pos, n)) {
          let fixed = null;
          for (const dTry of [0.08, 0.14, 0.20, 0.28, 0.36, 0.45, 0.55]) {
            for (const sgn of [1, -1]) {
              const cand = [pos[0] + n[0] * sgn * dTry, pos[1] + n[1] * sgn * dTry];
              const nv = [n[0] * sgn, n[1] * sgn];
              if (okPos(cand, nv)) { fixed = { pos: cand, sgn }; break; }
            }
            if (fixed) break;
          }
          if (!fixed && roomsF.length) {
            let bestPt = null, bestD = 1e9, bestN = n;
            roomsF.forEach(rm => {
              const poly = rm.polygon; if (!poly || poly.length < 3) return;
              for (let ei = 0; ei < poly.length; ei++) {
                const a = poly[ei], b = poly[(ei + 1) % poly.length];
                const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-6) continue;
                const Le = Math.sqrt(L2), mrgE = Math.min(Le * 0.45, mrgCorner);
                const tRaw = ((pos[0] - a[0]) * dx + (pos[1] - a[1]) * dy) / L2;
                const t = Le > 2 * mrgE + 0.04 ? Math.max(mrgE / Le, Math.min(1 - mrgE / Le, tRaw)) : Math.max(0, Math.min(1, tRaw));
                const cp = [a[0] + t * dx, a[1] + t * dy], d = HG.d2(pos, cp);
                if (d < bestD) {
                  const c1 = [-dy / Le, dx / Le], c2 = [dy / Le, -dx / Le];
                  const nv = HG.pip([cp[0] + c1[0] * 0.15, cp[1] + c1[1] * 0.15], poly) ? c1 : c2;
                  const cand = [cp[0] + nv[0] * 0.08, cp[1] + nv[1] * 0.08];
                  if (okPos(cand, nv)) { bestD = d; bestPt = cand; bestN = nv; }
                }
              }
            });
            if (bestPt && bestD < 1.2) {
              pos = [r4(bestPt[0]), r4(bestPt[1])];
              const rotPrev = rot;
              rot = Math.atan2(-bestN[0], bestN[1]) * 180 / Math.PI;
              if (Math.cos((rot - rotPrev) * Math.PI / 180) < 0) inlet = inlet === 'L' ? 'R' : 'L';
            }
          } else if (fixed) {
            pos = [r4(fixed.pos[0]), r4(fixed.pos[1])];
            if (fixed.sgn < 0) { rot += 180; inlet = inlet === 'L' ? 'R' : 'L'; }
          }
        }
        rot = ((Math.round(rot * 1e6) / 1e6) % 360 + 360) % 360;
        m.manifolds.push({ id, name: id, kind: 'ufh', level: lid, pos: [pos[0], pos[1], 0.4], rot, inlet, mixing: 'none', cabinet: 'none', members: [], feed: [] });
        F.mans[id] = ki;
      });
      rooms.forEach(r => {
        /* ★ I611 · B64-3b: β avto «kontur sig'madi» deb belgilagan zina xonasi hisobda 0 kontur (loops = 0) — qayta yotqizishda formula soni
           (nAvto) bilan yana sinaladi (zinapoya burilsa sig'ishi mumkin) */
        const nL = +r.loops > 0 ? +r.loops : (+r.nAvto > 0 ? +r.nAvto : 0);
        if (!r.ufh || !(nL > 0) || r.rid == null) return;
        const room = m.rooms.find(x => x.level === lid && x.rid === String(r.rid)); if (!room) return;
        const ks = [];
        kols.forEach((K, idx) => { if (K && (K.rids || []).map(String).includes(String(r.rid))) ks.push(idx); });
        if (!ks.length) { map.why.push({ fid: B.fid, rid: r.rid, sabab: 'kollektorsiz' }); return; }
        const ins = HT.orthoInset(room.polygon, 0.1);   // devordan 0,1 m (prototip zoneFromRoom dagidek)
        if (ins.length !== 1) { map.why.push({ fid: B.fid, rid: r.rid, sabab: 'zona' }); return; }
        const uA = +(src.ufhArea && (src.ufhArea[(B.fid || String(fi)) + '|' + r.rid] ?? src.ufhArea[String(fi) + '|' + r.rid] ?? src.ufhArea[String(r.rid)])) || 0;
        const roomA = Math.abs(HG.area(room.polygon));
        const insA = Math.abs(HG.area(ins[0]));
        let zonePoly = ins[0], isPartial = false;
        if (uA > 0 && uA < roomA - 0.05 && insA > 0.6) {
          const man = m.manifolds.find(x => x.id === 'K' + fi + '.' + (ks[0] + 1));
          const pMin = Math.max(0.45, 2 * (+pitchOf(String(r.rid), B.fid) || 0.2));
          const bb = HG.bbox(ins[0]), dx = bb[2] - bb[0], dy = bb[3] - bb[1];
          const axes = dx >= dy ? ['x', 'y'] : ['y', 'x'];
          let bestCand = null;
          for (const ax of axes) {
            const mc = man ? (ax === 'x' ? man.pos[0] : man.pos[1]) : -Infinity;
            const cm = ax === 'x' ? (bb[0] + bb[2]) / 2 : (bb[1] + bb[3]) / 2;
            const firstSide = mc <= cm;
            const sides = [firstSide, !firstSide];
            for (const s of sides) {
              const parts = HT.splitEqual(ins[0], 2, ax, s ? [uA, roomA - uA] : [roomA - uA, uA]);
              const cand = parts ? parts[s ? 0 : 1] : null;
              if (cand && cand.length === 1) {
                const cbb = HG.bbox(cand[0]), cw = cbb[2] - cbb[0], ch = cbb[3] - cbb[1];
                if (Math.min(cw, ch) >= pMin) {
                  bestCand = cand[0];
                  break;
                }
              }
            }
            if (bestCand) break;
          }
          if (bestCand) {
            zonePoly = bestCand;
            isPartial = true;
          }
        }
        const N = Math.round(nL);
        let counts;
        if (ks.length === 1) {
          counts = [{ ki: ks[0], n: N }];
        } else {
          let xom = ks.map(k0 => {
            const K0 = kols[k0], uObj = K0 && K0.ulush;
            const raw = uObj ? (uObj[r.rid] != null ? +uObj[r.rid] : (uObj[String(r.rid)] != null ? +uObj[String(r.rid)] : NaN)) : NaN;
            return (isFinite(raw) && raw >= 0) ? raw : null;
          });
          if (xom.some(v => v == null) || xom.reduce((a, b) => a + b, 0) <= 0) xom = ks.map(() => 1);
          const S = xom.reduce((a, b) => a + b, 0);
          let acc = 0;
          counts = ks.map((k0, i) => {
            let v = (i === ks.length - 1) ? (N - acc) : Math.round(N * xom[i] / S);
            if (v < 0) v = 0;
            if (v > N - acc) v = N - acc;
            acc += v;
            return { ki: k0, n: v };
          }).filter(c => c.n > 0);
          if (!counts.length) counts = [{ ki: ks[0], n: N }];
        }
        const manualEntryOf = (ki0, poly) => {
          const K0 = kols[ki0], rk = String(r.rid), ld = K0 && K0.leads && (K0.leads[rk] || K0.leads[r.rid]);
          if (!Array.isArray(ld) || ld.length < 2 || (K0.leadVar && K0.leadVar[rk])) return null;
          if (src.b64 && !(K0.leadQol && K0.leadQol[rk])) return null;
          const pts = ld.map(fy), p0 = pts[0], startsIn = HG.pip(p0, poly);
          if (!startsIn) {
            for (let si = 1; si < pts.length; si++) {
              const a = pts[si - 1], b = pts[si], n = Math.max(1, Math.ceil(HG.d2(a, b) / 0.05));
              for (let t = 0; t <= n; t++) {
                const pt = [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n];
                if (HG.pip(pt, poly)) return [r4(pt[0]), r4(pt[1])];
              }
            }
          }
          return [r4(pts[pts.length - 1][0]), r4(pts[pts.length - 1][1])];
        };
        if (counts.length === 1) {
          const ki = counts[0].ki, zid = 'Z' + fi + '.' + r.rid, manAcc = manualEntryOf(ki, room.polygon);
          m.ufhZones.push({ id: zid, room: room.id, polygon: zonePoly, partial: isPartial, pitch: +pitchOf(String(r.rid), B.fid) || 0.2, pattern: 'spiral', pipe: 'PEX-AL-PEX', bendK: 5, wallGap: 0.1, edgeZone: edgeOf(String(r.rid), B.fid, fi), loopsN: counts[0].n, manifoldK: 'K' + fi + '.' + (ki + 1), ...(manAcc ? { manualAccess: manAcc } : {}) });
          F.zones[zid] = String(r.rid);
        } else {
          const bb = HG.bbox(zonePoly), dx = bb[2] - bb[0], dy = bb[3] - bb[1];
          const axes = dx >= dy ? ['x', 'y'] : ['y', 'x'];
          let splitRes = null;
          for (const ax of axes) {
            const ord = counts.slice().sort((a, b) => {
              const ma = m.manifolds.find(x => x.id === 'K' + fi + '.' + (a.ki + 1));
              const mb = m.manifolds.find(x => x.id === 'K' + fi + '.' + (b.ki + 1));
              const pa = ma ? (ax === 'x' ? ma.pos[0] : ma.pos[1]) : 0;
              const pb = mb ? (ax === 'x' ? mb.pos[0] : mb.pos[1]) : 0;
              return pa - pb || a.ki - b.ki;
            });
            const parts = HT.splitEqual(zonePoly, ord.length, ax, ord.map(c => c.n));
            if (parts && parts.length === ord.length && parts.every(p => p && p.length === 1)) {
              splitRes = ord.map((c, idx) => ({ ki: c.ki, n: c.n, poly: parts[idx][0] }));
              break;
            }
          }
          if (!splitRes) {
            const mr = HU.mainRect(zonePoly);
            if (mr) {
              const rectP = HG.rectPoly(mr.x0, mr.y0, mr.x1, mr.y1);
              const ax = (mr.x1 - mr.x0) >= (mr.y1 - mr.y0) ? 'x' : 'y';
              const ord = counts.slice().sort((a, b) => {
                const ma = m.manifolds.find(x => x.id === 'K' + fi + '.' + (a.ki + 1));
                const mb = m.manifolds.find(x => x.id === 'K' + fi + '.' + (b.ki + 1));
                const pa = ma ? (ax === 'x' ? ma.pos[0] : ma.pos[1]) : 0;
                const pb = mb ? (ax === 'x' ? mb.pos[0] : mb.pos[1]) : 0;
                return pa - pb || a.ki - b.ki;
              });
              const parts = HT.splitEqual(rectP, ord.length, ax, ord.map(c => c.n));
              if (parts && parts.length === ord.length && parts.every(p => p && p.length === 1)) {
                splitRes = ord.map((c, idx) => ({ ki: c.ki, n: c.n, poly: parts[idx][0] }));
              }
            }
          }
          if (splitRes) {
            splitRes.forEach(sp => {
              const zid = 'Z' + fi + '.' + r.rid + '@' + sp.ki, manAcc = manualEntryOf(sp.ki, sp.poly);
              m.ufhZones.push({ id: zid, room: room.id, polygon: sp.poly, partial: true, pitch: +pitchOf(String(r.rid), B.fid) || 0.2, pattern: 'spiral', pipe: 'PEX-AL-PEX', bendK: 5, wallGap: 0.1, edgeZone: edgeOf(String(r.rid), B.fid, fi), loopsN: sp.n, manifoldK: 'K' + fi + '.' + (sp.ki + 1), ...(manAcc ? { manualAccess: manAcc } : {}) });
              F.zones[zid] = String(r.rid);
            });
          } else {
            const ki = counts[0].ki, zid = 'Z' + fi + '.' + r.rid, manAcc = manualEntryOf(ki, room.polygon);
            m.ufhZones.push({ id: zid, room: room.id, polygon: zonePoly, partial: isPartial, pitch: +pitchOf(String(r.rid), B.fid) || 0.2, pattern: 'spiral', pipe: 'PEX-AL-PEX', bendK: 5, wallGap: 0.1, edgeZone: edgeOf(String(r.rid), B.fid, fi), loopsN: N, manifoldK: 'K' + fi + '.' + (ki + 1), ...(manAcc ? { manualAccess: manAcc } : {}) });
            F.zones[zid] = String(r.rid);
          }
        }
      });
      // ----- radiatorlar va radiator kollektori -----
      const rads = (T && T.rads) || [];
      if (rads.length) {
        const sp = T.kotel && T.kotel.p ? { p: T.kotel.p, from: { type: 'kotel' } } : T.shaft ? { p: T.shaft, from: { type: 'shaft' } } : (T.shafts && T.shafts[0]) ? { p: T.shafts[0].p, from: { type: 'shaft', sid: T.shafts[0].id } } : null;
        if (!sp) map.why.push({ fid: B.fid, sabab: 'manbasiz' });
        else {
          const s0 = fy(sp.p); let bw = null;   // manbaga eng yaqin devor yuzasi
          wallsF.forEach(w => { const d = dSeg(s0, w.a, w.b); if (!bw || d < bw.d) bw = { w, d }; });
          if (bw) {
            // 12 chiqishdan ko'p bo'lsa (MAX_OUT) — devor bo'ylab yonma-yon bir nechta kollektor: K<fi>.R, K<fi>.R2 …
            const f = HG.wallFrame(bw.w), t0 = (s0[0] - bw.w.a[0]) * f.ux + (s0[1] - bw.w.a[1]) * f.uy, side = ((s0[0] - bw.w.a[0]) * f.nx + (s0[1] - bw.w.a[1]) * f.ny) >= 0 ? 1 : -1;
            const n = [f.nx * side, f.ny * side], off = bw.w.thick / 2 + 0.04, rot = ((Math.atan2(-n[0], n[1]) * 180 / Math.PI) + 360) % 360;   // n = (−sin, cos)
            const G = Math.ceil(rads.length / HM.MAX_OUT), dir = t0 + 0.8 * (G - 1) <= f.L - 0.4 ? 1 : -1;
            F.radMans = [];
            for (let g = 0; g < G; g++) {
              const t = Math.max(0.4, Math.min(f.L - 0.4, t0 + dir * 0.8 * g)), pos = [r4(bw.w.a[0] + f.ux * t + n[0] * off), r4(bw.w.a[1] + f.uy * t + n[1] * off)];
              const id = 'K' + fi + '.R' + (g ? g + 1 : '');
              m.manifolds.push({ id, name: id, kind: 'rad', level: lid, pos: [pos[0], pos[1], 0.4], rot: r4(rot), inlet: 'R', mixing: 'none', cabinet: 'none', members: [], feed: [] });
              F.radMans.push(id);
            }
            F.radMan = F.radMans[0]; F.src = sp.from;
          }
        }
        const roomsL = m.rooms.filter(r => r.level === lid);
        const findRoomNear = (p, bw) => {
          let rm = roomAt(p); if (rm) return rm;
          if (bw) {
            for (const s of [1, -1]) {
              for (const d of [0.15, 0.30, 0.45, 0.60]) {
                rm = roomAt([p[0] + bw.f.nx * s * d, p[1] + bw.f.ny * s * d]);
                if (rm) return rm;
              }
            }
          }
          let bestR = null, bd = 0.60 + 1e-6;
          roomsL.forEach(r => {
            const poly = r.polygon;
            for (let e = 0; e < poly.length; e++) {
              const d = dSeg(p, poly[e], poly[(e + 1) % poly.length]);
              if (d < bd) { bd = d; bestR = r; }
            }
          });
          return bestR;
        };
        rads.forEach((R, idx) => {
          const p = fy(R.p); let bw = null;
          wallsF.forEach(w => { const f = HG.wallFrame(w), hz = Math.abs(f.ux) >= Math.abs(f.uy); if (!!R.horiz !== hz) return; const d = dSeg(p, w.a, w.b); if (!bw || d < bw.d) bw = { w, f, d }; });
          if (!bw) wallsF.forEach(w => { const f = HG.wallFrame(w), d = dSeg(p, w.a, w.b); if (!bw || d < bw.d) bw = { w, f, d }; });
          const room = findRoomNear(p, bw);
          if (!bw || (!room && roomsL.length)) { map.why.push({ fid: B.fid, rad: idx, sabab: !room ? 'xonasiz' : 'devorsiz' }); return; }
          const id = 'R' + fi + '.' + idx, t = (p[0] - bw.w.a[0]) * bw.f.ux + (p[1] - bw.w.a[1]) * bw.f.uy;
          const r = { id, room: room ? room.id : null, wall: bw.w.id, pos: r4(t), family: 'panel', catalog: null, size: { h: 500, L: 700 }, connection: 'bottomVK', valves: 'hblock', head: false, gaps: { floor: 100, sill: 100, wall: Math.max(20, Math.round((bw.d - bw.w.thick / 2 - 0.05) * 1000)) }, k: R.k };
          m.radiators.push(r); F.rads.push({ id, idx, k: R.k });
          if (F.radMan) {   // kollektorga: manbaga yaqinlari birinchisiga (12 tadan)
            const mid = F.radMans[Math.min(F.radMans.length - 1, Math.floor((F.rads.length - 1) / HM.MAX_OUT))]; F.rads[F.rads.length - 1].man = mid;
            m.manifolds.find(x => x.id === mid).members.push(id); m.systems.find(s => s.id === 'S' + lid + 'R').members.push(id); }
        });
      }
      HM.touch(m);
    }
    m.radiators.forEach(r => HM.regenPorts(m, r));
    m.manifolds.forEach(x => HM.regenPorts(m, x));
    return { m, map };
  }
  function fromHM(m, map) {
    const out = {}, back = P => (P || []).map(p => [r4(p[0]), r4(-p[1])]);
    map.floors.forEach(F => {
      const o = out[F.fid] = { branches: [], kollektors: {} };
      F.rads.forEach(R => {
        const run = m.runs.find(r => r.id === 'P-' + R.id + '-s'); if (!run) return;
        const rad = m.radiators.find(r => r.id === R.id); if (!rad || rad.k !== R.k) return;   // kalit mos kelmasa — yozilmaydi
        o.branches.push({ from: Object.assign({}, F.src), hops: [{ rad: R.idx, k: R.k, path: back(run.center || run.points) }] });
      });
      Object.keys(F.zones).forEach(zid => {
        const rid = F.zones[zid], ls = m.ufhLoops.filter(l => l.zone === zid); if (!ls.length) return;
        const ki = F.mans[ls[0].manifold]; if (ki == null) return;
        const K = o.kollektors[ki] || (o.kollektors[ki] = { leads: {}, halqa: {} });
        const lead = m.runs.find(r => r.id === 'LEAD-' + ls[0].id + '-s'); if (lead) K.leads[rid] = back(lead.center || lead.points);
        K.halqa[rid] = ls.map(l => ({ path: back(l.path), pitch: l.pitch, L: r4(HG.plen2(l.path)), sLen: l.sLen ? r4(l.sLen) : undefined }));
        /* ★ B64 · ikki trubali podvodka (dvigatel `ufhB64`): har kontur (K.halqa tartibida) — borish (s) va qaytish (r): rejada nuqtalar
           (kollektor chiqishidan kontur kirishigacha), 3D nuqtalar (z bilan), uzunlik (tushish bilan), izolyatsiya (m va oraliqlar), chiqish */
        const pv = ls.map(l => { const o = {}; ['s', 'r'].forEach(k => { const run = m.runs.find(r => r.id === 'LEAD-' + l.id + '-' + k && r.auto === 'b64'); if (!run) return;
          const P = k === 's' ? run.points : run.points.slice().reverse();
          o[k] = { plan: back(HG.clean(P.slice(1).map(p => [p[0], p[1]]), 1e-7)), p3: P.map(p => [r4(p[0]), r4(-p[1]), r4(p[2])]), L: run.L, ins: run.ins, insIv: run.insIv, port: k === 's' ? run.from : run.to }; });
          return o.s && o.r ? o : null; });
        if (pv.some(Boolean)) { K.podv = K.podv || {}; K.podv[rid] = pv;
          const I = (m.b64 || {})[m.ufhZones.find(z => z.id === zid) ? HM.levelOf(m, HM.get(m, zid)) : ''] || null, B = I && I.bundles.find(b => b.zone === zid);
          K.podvTop = K.podvTop || {}; K.podvTop[rid] = { n: B ? B.n : ls.length, eni: B ? r4(B.eni) : null, teshik: I ? I.holes.filter(h => h.zone === zid).map(h => ({ at: back([h.at])[0], eni: h.eni })) : [] }; }
      });
    });
    return out;
  }
  /* model → kirish.json (FORMAT.md 2-bo'lim) — platforma loyihasini ham tekshiruv-trassa.js bilan o'lchash uchun.
     Zonadagi konturlar soni — dvigatel yotqizgani (to'siq zonani bo'lsa n dan ko'p bo'lishi mumkin). */
  function kirishOf(m) {
    const K = { schema: 'hvacpro-trassa-kirish/1', source: 'avto adapter', units: 'm', constants: { XPS_Z: HM.XPS_Z, SCREED_Z: HM.SCREED_Z, pipeOD: 0.016, pipeIso: 0.006, bendK: 5, pairSpacing: 0.05, loopRecMax: 80, gridForDetour: 0.1 }, project: { name: m.project.name, t_out: m.project.t_out } };
    K.levels = m.levels.map(l => ({ id: l.id, name: l.name, elev: l.elev, height: l.height, xpsCm: 3 }));
    K.walls = m.walls.map(w => ({ id: w.id, level: w.level, a: w.a, b: w.b, thick: w.thick, kind: w.kind }));
    K.openings = m.openings.map(o => ({ id: o.id, wall: o.wall, kind: o.kind, offset: o.offset, width: o.width }));
    K.rooms = m.rooms.map(r => ({ id: r.id, level: r.level, name: r.name, type: r.type || '', polygon: r.polygon }));
    K.obstacles = m.obstacles.map(o => ({ id: o.id, room: o.room, level: HM.levelOf(m, o), kind: o.kind, name: o.name, polygon: o.polygon }));
    K.joints = m.joints.map(j => ({ id: j.id, level: j.level, polyline: j.polyline }));
    K.manifolds = m.manifolds.map(x => { const F = HM.manFrame(x); return { id: x.id, name: x.name, kind: x.kind, level: x.level, pos: [r4(F.o[0]), r4(F.o[1]), F.z], rot: x.rot, inlet: x.inlet, outlets: HM.manOutlets(m, x), frame: { u: F.u.map(r4), n: F.n.map(r4) }, circuits: (x.members || []).slice(), ports: m.ports.filter(p => p.owner === x.id).map(p => p.id) }; });
    K.radiators = m.radiators.map(r => { const F = HM.radFrame(m, r), hl = F.dm.L / 2, hd = F.dm.D / 2, c = F.c, u = F.u, n = F.n, P = (a, b) => [r4(c[0] + u[0] * a + n[0] * b), r4(c[1] + u[1] * a + n[1] * b)];
      const man = m.manifolds.find(x => (x.members || []).includes(r.id));
      return { id: r.id, room: r.room, level: HM.levelOf(m, r), wall: r.wall, family: r.family, size: r.size, connection: r.connection, valves: r.valves, manifold: man ? man.id : null, rect: [P(-hl, -hd), P(hl, -hd), P(hl, hd), P(-hl, hd)], z0: F.z0, height: F.dm.H, ports: [r.id + '.s', r.id + '.r'] }; });
    const roomOf = new Map(m.rooms.map(r => [r.id, r]));
    K.ufhZones = m.ufhZones.map(z => { const ls = m.ufhLoops.filter(l => l.zone === z.id); return { id: z.id, room: z.room, level: HM.levelOf(m, z), polygon: z.polygon, pitch: z.pitch, pattern: z.pattern, pipe: z.pipe, bendK: z.bendK, wallGap: z.wallGap, manifold: (ls[0] || {}).manifold || z.manifoldK, loops: ls.length || z.loopsN, roomType: (roomOf.get(z.room) || {}).type || '' }; });
    K.ports = m.ports.filter(p => { const c = HM.collOf(m, p.owner); return c === 'manifolds' || c === 'radiators'; }).map(p => ({ id: p.id, owner: p.owner, role: p.role, dn: p.dn, pos: p.pos.map(r4), dir: p.dir || [0, 0, -1] }));
    return K;
  }

  return { kirish, natija, toHM, fromHM, kirishOf, fy };
})();

const HvacAvto = { versiya: 'B56-1', manba: '3b00be8e31', HG, HM, HU, HT, AV, AD, HvacBends, HZ: HvacZinaIz };
if (typeof module === 'object' && module.exports) module.exports = HvacAvto; else root.HvacAvto = HvacAvto;
})(typeof self !== 'undefined' ? self : this);
