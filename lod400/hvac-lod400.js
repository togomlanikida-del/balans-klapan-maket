/**
 * HVAC PRO 2 BIM Platform — Parametric LOD 300/400 3D Geometry Module
 * Version: 3.3.0
 * (C) 2026 HVAC PRO Team. All rights reserved.
 * 
 * Standards & Contracts:
 * - Units: Metres
 * - Coordinate System: Z-up, right-handed (+X right, +Y toward wall / room, +Z up)
 * - Detail Levels: 'coarse' | 'medium' | 'fine' (LOD 400)
 * - Roles: 'body' | 'valve' | 'head' | 'fitting' | 'bracket' | 'accessory' | 'pipe' | 'portMarker' | 'cabinet' | 'bar'
 * - Clean defaults: No port markers, no risers unless explicitly requested.
 * - Memory & Cleanup: disposeObject(object) and dispose() supported.
 * - Compatibility: UMD (Browser global HvacLOD400, Node.js module.exports)
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacLOD400 = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // --- PLATFORM STANDARD GEOMETRY CONSTANTS & FORMULAS ---
  const QK_MODELS = {
    nano: { w: 165, h: 70 },
    '190': { w: 190, h: 112 },
    '215': { w: 215, h: 112 }
  };

  function round(v, d) {
    const k = Math.pow(10, d);
    return Math.round(v * k) / k;
  }

  function radDims(r) {
    const s = r.size || {};
    const fam = r.family === 'sectional' ? 'section' : (r.family === 'tubular' ? 'vertical' : r.family);
    if (fam === 'panel') {
      const hVal = s.h || s.H || 500;
      return {
        L: (s.L || 1000) / 1000,
        H: hVal / 1000,
        D: 0.1,
        cd: hVal / 1000 - 0.08
      };
    }
    if (fam === 'section') {
      const n = Math.max(1, s.sections || 8);
      const rawH = s.h || (s.H === 570 || s.H === 572 ? 500 : s.H);
      const hNom = rawH || 500;
      const H = (hNom === 500 || !rawH) ? 0.572 : (hNom === 350 ? 0.422 : (hNom === 600 ? 0.672 : (hNom / 1000 + 0.072)));
      return {
        L: n * 0.08,
        H: H,
        D: 0.08,
        cd: (rawH || 500) / 1000
      };
    }
    if (fam === 'vertical') {
      const el = s.el || s.sections || 8;
      const rawH = s.h || s.H;
      const hNom = (rawH || 1800) / 1000;
      const isT3 = s.series === 'T3' || (!s.series && s.tubes === 3);
      return {
        L: el * 0.045,
        H: hNom,
        D: isT3 ? 0.1 : 0.065,
        cd: rawH ? rawH / 1000 - 0.05 : 1.75
      };
    }
    if (fam === 'convector') {
      if ((s.model || '190') === 'nk') {
        return {
          L: (s.L || 1200) / 1000,
          H: (s.hh || 92) / 1000,
          D: (s.w || 182) / 1000,
          cd: 0.05,
          floor: true
        };
      }
      const md = QK_MODELS[s.model || '190'] || QK_MODELS['190'];
      return {
        L: (s.L || 1200) / 1000,
        H: md.h / 1000,
        D: md.w / 1000,
        cd: md.h / 1000 - 0.04
      };
    }
    // towel rail
    return {
      L: (s.W || 500) / 1000,
      H: (s.h || 800) / 1000,
      D: 0.05,
      cd: (s.h || 800) / 1000 - 0.1
    };
  }

  function radPortsLocal(r) {
    const dm = radDims(r);
    const hL = dm.L / 2;
    const rawConn = r.connection || 'bottomVK';
    const conn = rawConn === 'bottom' ? 'bottomVK' : rawConn;
    const isWall = r.mount === 'wall';
    const z0 = dm.floor ? -dm.H : ((r.gaps && r.gaps.floor) || 100) / 1000;
    const wallY = isWall ? ((r.gaps && r.gaps.wall !== undefined) ? (dm.D / 2 + r.gaps.wall / 1000) : 0.088) : 0;
    const P = (o, z) => [round(o, 4), round(wallY, 4), round(z - z0, 4)];
    let s, q;
    if (r.family === 'convector' && dm.floor) {
      s = P(hL - 0.05, 0.0);
      q = P(hL - 0.1, 0.0);
    } else if (conn === 'bottomVK') {
      s = P(hL - 0.025, z0);
      q = P(hL - 0.075, z0);
    } else if (conn === 'diagonal') {
      s = P(-(hL + 0.02), z0 + 0.04 + dm.cd);
      q = P(hL + 0.02, z0 + 0.04);
    } else if (conn === 'bottom2' || conn === 'saddle') {
      s = P(-(hL + 0.02), z0 + 0.04);
      q = P(hL + 0.02, z0 + 0.04);
    } else {
      // side connection
      s = P(-(hL + 0.02), z0 + 0.04 + dm.cd);
      q = P(-(hL + 0.02), z0 + 0.04);
    }
    return [
      { role: 'supply', pos: s },
      { role: 'return', pos: q }
    ];
  }

  function manPortsLocal(man, pitch) {
    const P0 = pitch || 0.1;
    const n = Math.max(1, man.outlets || 1);
    const flip = man.flip || [];
    const half = (n + 1) / 2;
    const isLeft = man.inlet === 'L';
    const at = (o, fwd, dz) => [round(o, 4), round(fwd, 4), round(dz, 3)];
    const inO = isLeft ? half * P0 : -half * P0;
    const out = [
      {
        id: 'in.s',
        role: 'supply',
        dn: man.kind === 'ufh' ? 25 : 20,
        pos: at(inO + (isLeft ? 0.025 : -0.025), 0.05, 0.07)
      },
      {
        id: 'in.r',
        role: 'return',
        dn: man.kind === 'ufh' ? 25 : 20,
        pos: at(inO + (isLeft ? -0.025 : 0.025), 0.05, -0.08)
      }
    ];
    for (let i = 1; i <= n; i++) {
      const c = (i - half) * P0;
      const fl = flip[i - 1] ? -1 : 1;
      out.push({
        id: 'o' + i + '.s',
        role: 'supply',
        dn: 16,
        pos: at(c - 0.025 * fl, 0.05, 0.07)
      });
      out.push({
        id: 'o' + i + '.r',
        role: 'return',
        dn: 16,
        pos: at(c + 0.025 * fl, 0.05, -0.08)
      });
    }
    return out;
  }

  // --- GENERIC MANIFOLD (ROUND 3 PLATFORM GEOMETRY) ---
  const KOL = {
    pitch: 0.05,
    over: 0.08,
    barD: 0.036,
    nut: 0.009,
    zS: 0.105,
    zR: -0.105,
    yR: 0.04,
    drop: 0.045,
    valveLen: 0.082,
    endLen: 0.051,
    railY: -0.046,
    flowTop: 0.096,
    capTop: 0.071,
    maxOutlets: 12
  };

  function kollektorDims(man) {
    const n = Math.max(1, Math.min(KOL.maxOutlets, (man && man.outlets) || 1));
    const L = round((n - 1) * KOL.pitch + 2 * KOL.over, 4);
    const overall = round(L + 2 * KOL.nut + KOL.valveLen + KOL.endLen, 4);
    return Object.assign({ n, L, overall }, KOL);
  }

  function kollektorPortsLocal(man) {
    const d = kollektorDims(man);
    const s = man && man.inlet === 'L' ? 1 : -1;
    const half = (d.n + 1) / 2;
    const xin = s * (d.L / 2 + d.nut + d.valveLen);
    const dnIn = man && man.kind === 'ufh' ? 25 : 20;
    const at = (x, y, z) => [round(x, 4), round(y, 4), round(z, 4)];
    const out = [
      { id: 'in.s', role: 'supply', dn: dnIn, pos: at(xin, 0, d.zS), dir: [s, 0, 0] },
      { id: 'in.r', role: 'return', dn: dnIn, pos: at(xin, d.yR, d.zR), dir: [s, 0, 0] }
    ];
    for (let i = 1; i <= d.n; i++) {
      const x = (i - half) * d.pitch;
      out.push({ id: 'o' + i + '.s', role: 'supply', dn: 16, pos: at(x, 0, d.zS - d.drop), dir: [0, 0, -1] });
      out.push({ id: 'o' + i + '.r', role: 'return', dn: 16, pos: at(x, d.yR, d.zR - d.drop), dir: [0, 0, -1] });
    }
    return out;
  }

  // --- CREASE-ANGLE SMOOTH NORMALS (1:1 Blender EdgeSplit 32° equivalent, 0 extra vertices) ---
  function computeCreaseNormals(geo, creaseDeg, THREE) {
    if (!geo || !geo.attributes || !geo.attributes.position) return geo;
    const posAttr = geo.attributes.position;
    const vCount = posAttr.count;
    if (vCount < 3 || vCount % 3 !== 0) {
      geo.computeVertexNormals();
      return geo;
    }
    const nTris = vCount / 3;
    const fnX = new Float32Array(nTris);
    const fnY = new Float32Array(nTris);
    const fnZ = new Float32Array(nTris);
    const buckets = new Map();

    for (let t = 0; t < nTris; t++) {
      const i0 = t * 3, i1 = i0 + 1, i2 = i0 + 2;
      const x0 = posAttr.getX(i0), y0 = posAttr.getY(i0), z0 = posAttr.getZ(i0);
      const x1 = posAttr.getX(i1), y1 = posAttr.getY(i1), z1 = posAttr.getZ(i1);
      const x2 = posAttr.getX(i2), y2 = posAttr.getY(i2), z2 = posAttr.getZ(i2);
      const ux = x1 - x0, uy = y1 - y0, uz = z1 - z0;
      const vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-12) {
        nx /= len; ny /= len; nz /= len;
      }
      fnX[t] = nx; fnY[t] = ny; fnZ[t] = nz;

      const k0 = Math.round(x0 * 20000) + ',' + Math.round(y0 * 20000) + ',' + Math.round(z0 * 20000);
      const k1 = Math.round(x1 * 20000) + ',' + Math.round(y1 * 20000) + ',' + Math.round(z1 * 20000);
      const k2 = Math.round(x2 * 20000) + ',' + Math.round(y2 * 20000) + ',' + Math.round(z2 * 20000);
      let b0 = buckets.get(k0); if (!b0) { b0 = []; buckets.set(k0, b0); } b0.push(i0);
      let b1 = buckets.get(k1); if (!b1) { b1 = []; buckets.set(k1, b1); } b1.push(i1);
      let b2 = buckets.get(k2); if (!b2) { b2 = []; buckets.set(k2, b2); } b2.push(i2);
    }

    const cosThresh = Math.cos(((creaseDeg !== undefined ? creaseDeg : 32) * Math.PI) / 180);
    const outNorm = new Float32Array(vCount * 3);

    for (const list of buckets.values()) {
      const m = list.length;
      for (let a = 0; a < m; a++) {
        const vi = list[a];
        const ta = (vi / 3) | 0;
        const nax = fnX[ta], nay = fnY[ta], naz = fnZ[ta];
        let sx = nax, sy = nay, sz = naz;
        const usedTris = [ta];
        for (let b = 0; b < m; b++) {
          if (a === b) continue;
          const tb = (list[b] / 3) | 0;
          const nbx = fnX[tb], nby = fnY[tb], nbz = fnZ[tb];
          const dot = nax * nbx + nay * nby + naz * nbz;
          if (dot >= cosThresh) {
            let dup = false;
            for (let u = 0; u < usedTris.length; u++) {
              const tu = usedTris[u];
              if (nbx * fnX[tu] + nby * fnY[tu] + nbz * fnZ[tu] > 0.9995) {
                dup = true;
                break;
              }
            }
            if (!dup) {
              usedTris.push(tb);
              sx += nbx; sy += nby; sz += nbz;
            }
          }
        }
        const sl = Math.hypot(sx, sy, sz);
        const o3 = vi * 3;
        if (sl > 1e-12) {
          outNorm[o3] = sx / sl;
          outNorm[o3 + 1] = sy / sl;
          outNorm[o3 + 2] = sz / sl;
        } else {
          outNorm[o3] = nax;
          outNorm[o3 + 1] = nay;
          outNorm[o3 + 2] = naz;
        }
      }
    }

    geo.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
    return geo;
  }

  // Mirror BufferGeometry across X = 0 while preserving CCW triangle winding & outward normals
  function mirrorGeoX(srcGeo, THREE) {
    const cloned = srcGeo.clone();
    const pos = cloned.attributes.position;
    if (!pos) return cloned;
    const arr = pos.array;
    for (let i = 0; i < pos.count; i += 3) {
      const i0 = i * 3, i1 = (i + 1) * 3, i2 = (i + 2) * 3;
      arr[i0] = -arr[i0];
      const x1 = -arr[i1], y1 = arr[i1 + 1], z1 = arr[i1 + 2];
      const x2 = -arr[i2], y2 = arr[i2 + 1], z2 = arr[i2 + 2];
      arr[i1] = x2; arr[i1 + 1] = y2; arr[i1 + 2] = z2;
      arr[i2] = x1; arr[i2 + 1] = y1; arr[i2 + 2] = z1;
    }
    pos.needsUpdate = true;
    computeCreaseNormals(cloned, 32, THREE);
    cloned.computeBoundingBox();
    return cloned;
  }

  // --- SYNCHRONOUS LIGHTWEIGHT OBJ PARSER ---
  function parseObjToGeometry(objText, THREE) {
    if (!objText || !THREE) return null;
    const lines = objText.split('\n');
    const rawV = [];
    const rawVN = [];
    const positions = [];
    const normals = [];

    for (let i = 0; i < lines.length; i++) {
      const l = lines[i].trim();
      if (!l || l[0] === '#') continue;
      const parts = l.split(/\s+/);
      const cmd = parts[0];
      if (cmd === 'v') {
        rawV.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
      } else if (cmd === 'vn') {
        rawVN.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
      } else if (cmd === 'f') {
        const poly = [];
        for (let j = 1; j < parts.length; j++) {
          const tok = parts[j].split('/');
          poly.push({
            v: parseInt(tok[0], 10) - 1,
            vn: tok[2] ? parseInt(tok[2], 10) - 1 : null
          });
        }
        for (let j = 1; j < poly.length - 1; j++) {
          const tri = [poly[0], poly[j], poly[j + 1]];
          for (let k = 0; k < 3; k++) {
            const pt = tri[k];
            const v = rawV[pt.v];
            if (v) positions.push(v[0], v[1], v[2]);
            if (pt.vn !== null && rawVN[pt.vn]) {
              const vn = rawVN[pt.vn];
              normals.push(vn[0], vn[1], vn[2]);
            }
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    computeCreaseNormals(geo, 35, THREE);
    geo.computeBoundingBox();
    return geo;
  }

  // --- FACTORY FUNCTION ---
  function create(THREE, assets, factoryOpts) {
    if (!THREE) {
      throw new Error('HvacLOD400: THREE.js library instance is required.');
    }
    if (!assets && typeof self !== 'undefined' && self && self.HvacLOD400_ASSETS) {
      assets = self.HvacLOD400_ASSETS;
    } else if (!assets && typeof window !== 'undefined' && window && window.HvacLOD400_ASSETS) {
      assets = window.HvacLOD400_ASSETS;
    }

    const parsedGeometries = {};
    const createdResources = {
      geometries: new Set(),
      materials: new Set()
    };
    const sharedGeos = new Map(); // key -> { geo, key, refCount: number, lastUsed: number }
    const MAX_UNUSED_SHARED = 300;
    let currentBuildingGroup = null;

    // Parse pre-loaded OBJ assets if provided
    if (assets && typeof assets === 'object') {
      for (const [name, text] of Object.entries(assets)) {
        if (typeof text === 'string') {
          const geo = parseObjToGeometry(text, THREE);
          if (geo) {
            parsedGeometries[name] = geo;
            createdResources.geometries.add(geo);
          }
        }
      }
    }

    // Geometry sharing helper with reference counting & LRU bound
    function getSharedGeo(key, factoryFn) {
      let entry = sharedGeos.get(key);
      if (!entry) {
        const geo = factoryFn();
        if (!geo.boundingBox) geo.computeBoundingBox();
        entry = { geo, key, refCount: 0, lastUsed: Date.now() };
        sharedGeos.set(key, entry);
        createdResources.geometries.add(geo);
      }
      entry.lastUsed = Date.now();
      entry.refCount++;
      if (currentBuildingGroup) {
        if (!currentBuildingGroup.userData) currentBuildingGroup.userData = {};
        if (!currentBuildingGroup.userData.sharedKeys) currentBuildingGroup.userData.sharedKeys = [];
        currentBuildingGroup.userData.sharedKeys.push(key);
      }
      return entry.geo;
    }

    function cleanUnusedSharedGeos() {
      const unused = [];
      for (const [key, entry] of sharedGeos.entries()) {
        if (entry.refCount <= 0) {
          unused.push(entry);
        }
      }
      if (unused.length > MAX_UNUSED_SHARED) {
        unused.sort((a, b) => a.lastUsed - b.lastUsed);
        const countToRemove = unused.length - MAX_UNUSED_SHARED;
        for (let i = 0; i < countToRemove; i++) {
          const entry = unused[i];
          if (entry.geo && typeof entry.geo.dispose === 'function') {
            entry.geo.dispose();
            createdResources.geometries.delete(entry.geo);
          }
          sharedGeos.delete(entry.key);
        }
      }
    }

    // Object-scoped geometry tracking
    function trackObjGeo(geo, grp) {
      if (geo) {
        geo.computeBoundingBox();
        createdResources.geometries.add(geo);
        if (grp) {
          if (!grp.userData) grp.userData = {};
          if (!grp.userData.disposables) grp.userData.disposables = [];
          grp.userData.disposables.push(geo);
        }
      }
      return geo;
    }

    // Procedural normal texture (DOM-free, network-free)
    let proceduralNormalMap = null;
    function getProceduralNormalMap() {
      if (!proceduralNormalMap) {
        const size = 64;
        const data = new Uint8Array(size * size * 4);
        for (let i = 0; i < size * size; i++) {
          const noise = Math.sin(i * 0.7) * 4;
          data[i * 4 + 0] = Math.max(0, Math.min(255, 128 + Math.round(noise)));
          data[i * 4 + 1] = 128;
          data[i * 4 + 2] = 255;
          data[i * 4 + 3] = 255;
        }
        proceduralNormalMap = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
        proceduralNormalMap.wrapS = THREE.RepeatWrapping;
        proceduralNormalMap.wrapT = THREE.RepeatWrapping;
        proceduralNormalMap.needsUpdate = true;
      }
      return proceduralNormalMap;
    }

    // HERZ Classic 1 7260 06 printed scale texture (❄ 1 2 3 4 5 MAX)
    let herzScaleTexture = null;
    function getHerzScaleTexture() {
      if (herzScaleTexture) return herzScaleTexture;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 64;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, 512, 64);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, 0, 512, 3);
        ctx.fillRect(0, 61, 512, 3);
        ctx.font = 'bold 26px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const marks = ['❄', '1', '2', '3', '4', '5', 'MAX'];
        marks.forEach((m, i) => {
          const x = 36 + i * 70;
          ctx.fillStyle = m === '❄' ? '#0284c7' : (m === 'MAX' ? '#dc2626' : '#0f172a');
          ctx.fillText(m, x, 33);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 35, 16, 2, 12);
        });
        herzScaleTexture = new THREE.CanvasTexture(c);
        herzScaleTexture.wrapS = THREE.RepeatWrapping;
        herzScaleTexture.needsUpdate = true;
        return herzScaleTexture;
      } catch (_) {
        return null;
      }
    }

    // 1:1 Kampmann Katherm QK / NK Procedural Canvas Textures (Rating Plate, Warning Triangle, PSU Label, KaControl PCB, Spring Coil)
    let kampmannPlateTex = null;
    let kampmannWarnTex = null;
    let kampmannPsuTex = null;
    let kampmannPcbTex = null;
    let kampmannSpringTex = null;

    function getKampmannRatingPlateTexture() {
      if (kampmannPlateTex) return kampmannPlateTex;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 256;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const grad = ctx.createLinearGradient(0, 0, 512, 256);
        grad.addColorStop(0.0, '#cbd5e1');
        grad.addColorStop(0.25, '#f8fafc');
        grad.addColorStop(0.70, '#94a3b8');
        grad.addColorStop(1.0, '#cbd5e1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, 500, 244);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 34px Arial, sans-serif';
        ctx.fillText('KAMPMANN', 32, 48);
        ctx.fillStyle = '#0284c7';
        ctx.font = 'bold 18px Arial, sans-serif';
        ctx.fillText('Genau mein Klima.', 275, 46);
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 20px Arial, sans-serif';
        ctx.fillText('Katherm QK In-Floor Convector (Unterflurkonvektor)', 32, 82);
        ctx.fillStyle = '#334155';
        ctx.font = '13px monospace';
        ctx.fillText('Typ: Katherm QK 24V EC       | Art.-Nr.: 142000-01', 32, 114);
        ctx.fillText('Q_N (75/65/20°C): 1420 W    | p_max: PN 10 (1.0 MPa)', 32, 134);
        ctx.fillText('T_max: 105 °C               | U_mot: 24 V DC (0-10 V EC)', 32, 154);
        ctx.fillText('P_el: 12 W  | L_pA: 20-27 dB(A) | Schutzart: IP 54', 32, 174);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 26px Arial, sans-serif';
        ctx.fillText('CE', 32, 222);
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.fillText('DIN EN 16430', 88, 220);
        ctx.fillStyle = '#059669';
        ctx.fillText('MADE IN GERMANY', 215, 220);
        kampmannPlateTex = new THREE.CanvasTexture(c);
        kampmannPlateTex.needsUpdate = true;
        return kampmannPlateTex;
      } catch (_) {
        return null;
      }
    }

    function getKampmannWarningTriangleTexture() {
      if (kampmannWarnTex) return kampmannWarnTex;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, 0, 256, 256);
        ctx.beginPath();
        ctx.moveTo(128, 48);
        ctx.lineTo(206, 185);
        ctx.lineTo(50, 185);
        ctx.closePath();
        ctx.fillStyle = '#eab308';
        ctx.fill();
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#0f172a';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(132, 75);
        ctx.lineTo(110, 126);
        ctx.lineTo(130, 126);
        ctx.lineTo(120, 172);
        ctx.lineTo(150, 118);
        ctx.lineTo(130, 118);
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        kampmannWarnTex = new THREE.CanvasTexture(c);
        kampmannWarnTex.needsUpdate = true;
        return kampmannWarnTex;
      } catch (_) {
        return null;
      }
    }

    function getKampmannPsuLabelTexture() {
      if (kampmannPsuTex) return kampmannPsuTex;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 128;
        const pctx = c.getContext('2d');
        if (!pctx) return null;
        pctx.fillStyle = '#f8fafc';
        pctx.fillRect(0, 0, 256, 128);
        pctx.strokeStyle = '#0284c7';
        pctx.lineWidth = 6;
        pctx.strokeRect(4, 4, 248, 120);
        pctx.fillStyle = '#0f172a';
        pctx.font = 'bold 21px sans-serif';
        pctx.fillText('KAMPMANN 24V DC', 14, 36);
        pctx.font = 'bold 17px monospace';
        pctx.fillStyle = '#0284c7';
        pctx.fillText('PRI: 230V~ 50/60Hz', 14, 66);
        pctx.fillStyle = '#dc2626';
        pctx.fillText('SEC: 24V= 1.5A 36W', 14, 92);
        pctx.fillStyle = '#475569';
        pctx.font = '15px sans-serif';
        pctx.fillText('CE  VDE  IP20  SELV', 14, 114);
        kampmannPsuTex = new THREE.CanvasTexture(c);
        kampmannPsuTex.needsUpdate = true;
        return kampmannPsuTex;
      } catch (_) {
        return null;
      }
    }

    function getKampmannPcbTexture() {
      if (kampmannPcbTex) return kampmannPcbTex;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 128;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        for (let i = 12; i < 248; i += 22) {
          ctx.beginPath();
          ctx.moveTo(i, 8);
          ctx.lineTo(i + 10, 32);
          ctx.lineTo(i + 10, 88);
          ctx.lineTo(i + 20, 120);
          ctx.stroke();
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(96, 32, 64, 64);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.strokeRect(96, 32, 64, 64);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('KaControl', 101, 60);
        ctx.fillText('24V EC', 106, 73);
        kampmannPcbTex = new THREE.CanvasTexture(c);
        kampmannPcbTex.needsUpdate = true;
        return kampmannPcbTex;
      } catch (_) {
        return null;
      }
    }

    function getKampmannSpringCoilTexture() {
      if (kampmannSpringTex) return kampmannSpringTex;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 64;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, 0, 128, 64);
        for (let sx = 0; sx < 128; sx += 8) {
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(sx, 0, 3, 64);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(sx + 4, 0, 3, 64);
        }
        kampmannSpringTex = new THREE.CanvasTexture(c);
        kampmannSpringTex.wrapS = kampmannSpringTex.wrapT = THREE.RepeatWrapping;
        kampmannSpringTex.repeat.set(3, 1);
        kampmannSpringTex.needsUpdate = true;
        return kampmannSpringTex;
      } catch (_) {
        return null;
      }
    }

    // 1:1 True 3D Spherical Studio Softbox Reflection CubeMap (seam-free across all 6 cube faces, matches Blender 4.2 Nickel & Stainless PBR)
    let studioEnvCubeMap = null;
    function getStudioEnvCubeMap() {
      if (studioEnvCubeMap) return studioEnvCubeMap;
      if (typeof document === 'undefined' || !THREE.CubeTexture) return null;
      try {
        const S = 128;
        const makeFace = (faceIdx) => {
          const c = document.createElement('canvas');
          c.width = S; c.height = S;
          const ctx = c.getContext('2d');
          if (!ctx) return c;
          const img = ctx.createImageData(S, S);
          const data = img.data;
          for (let py = 0; py < S; py++) {
            const v = ((py + 0.5) / S) * 2 - 1;
            for (let px = 0; px < S; px++) {
              const u = ((px + 0.5) / S) * 2 - 1;
              let rx = 0, ry = 0, rz = 0;
              if (faceIdx === 0)      { rx =  1; ry = -v; rz = -u; } // +X
              else if (faceIdx === 1) { rx = -1; ry = -v; rz =  u; } // -X
              else if (faceIdx === 2) { rx =  u; ry =  1; rz =  v; } // +Y
              else if (faceIdx === 3) { rx =  u; ry = -1; rz = -v; } // -Y
              else if (faceIdx === 4) { rx =  u; ry = -v; rz =  1; } // +Z
              else                    { rx = -u; ry = -v; rz = -1; } // -Z
              const invL = 1 / Math.hypot(rx, ry, rz);
              const dx = rx * invL, dy = ry * invL, dz = rz * invL;

              // Smooth 3D spherical HDR-scaled studio softbox field (matches Blender 4.2 dual-softbox nickel & stainless steel reflection profile 1:1)
              // 1) Horizontal cylindrical reflection profile (dx) for vertical cylinders (air vents, Eurocones, flowmeter nuts, caps):
              //    dark left rim (-0.86) -> bright left softbox (-0.38) -> satin center (0.0) -> bright right softbox (+0.42) -> dark right rim (+0.86)
              const frontHemi = Math.max(0, Math.min(1, (-dy + 0.12) / 0.32));
              const backDamp = Math.max(0, dy) * 54;
              const vCylMask = Math.exp(-(dz * dz) / 0.24);
              const keyL = Math.exp(-((dx + 0.38) * (dx + 0.38)) / 0.036) * frontHemi * vCylMask;
              const keyR = Math.exp(-((dx - 0.42) * (dx - 0.42)) / 0.038) * frontHemi * vCylMask;
              const rimDarkL = Math.exp(-((dx + 0.86) * (dx + 0.86)) / 0.070) * frontHemi;
              const rimDarkR = Math.exp(-((dx - 0.86) * (dx - 0.86)) / 0.070) * frontHemi;

              // 2) Vertical elevation reflection profile (dz & dy) for horizontal cylinders (C-clamps, bar necks, valve bodies) & chamfers:
              const xCenterMask = Math.exp(-(dx * dx) / 0.18);
              const frontMask = Math.max(0, -dy);
              const xCenterDip = Math.exp(-((dz + 0.08) * (dz + 0.08)) / 0.120) * 32 * frontMask * xCenterMask;
              const hStripeWhite = Math.exp(-((dz - 0.34) * (dz - 0.34)) / 0.012) * 145 * frontMask * xCenterMask;
              const hClampTopDark = Math.exp(-((dz - 0.64) * (dz - 0.64)) / 0.022) * 112 * frontMask * xCenterMask;
              const hClampBotDark = Math.exp(-((dz + 0.50) * (dz + 0.50)) / 0.055) * 96 * frontMask * xCenterMask;

              const bevelMask = Math.max(0, 1 - Math.abs(dy + 0.25) * 1.15);
              const bevelTopGlow = Math.exp(-((dz - 0.88) * (dz - 0.88)) / 0.045) * 135 * bevelMask;
              const bevelBotDark = Math.exp(-((dz + 0.88) * (dz + 0.88)) / 0.055) * 95 * bevelMask;

              // Perceptual studio brightness [0..255] -> convert to linear light (gamma 2.05) for Three.js LinearEncoding CubeTexture
              const pVal = Math.max(16, Math.min(255,
                134 - backDamp + keyL * 126 + keyR * 118 - rimDarkL * 84 - rimDarkR * 84
                - xCenterDip + hStripeWhite - hClampTopDark - hClampBotDark
                + bevelTopGlow - bevelBotDark
              ));
              const lin = Math.pow(pVal / 255, 2.05) * 255;
              const r = Math.max(8, Math.min(255, Math.round(lin * 0.97)));
              const g = Math.max(9, Math.min(255, Math.round(lin * 1.00)));
              const b = Math.max(11, Math.min(255, Math.round(lin * 1.04)));

              const idx = (py * S + px) * 4;
              data[idx] = r;
              data[idx + 1] = g;
              data[idx + 2] = b;
              data[idx + 3] = 255;
            }
          }
          ctx.putImageData(img, 0, 0);
          return c;
        };
        studioEnvCubeMap = new THREE.CubeTexture([
          makeFace(0), makeFace(1),
          makeFace(2), makeFace(3),
          makeFace(4), makeFace(5)
        ]);
        studioEnvCubeMap.needsUpdate = true;
        return studioEnvCubeMap;
      } catch (_) {
        return null;
      }
    }

    // 1:1 Collector 0-80 °C Analog Thermometer Dial CanvasTexture (matches Blender 4.2 ThermometerDial_0_80C)
    let thermoDialTexture = null;
    function getThermoDialTexture() {
      if (thermoDialTexture) return thermoDialTexture;
      if (typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const cx = 256, cy = 256;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 512, 512);

        // Subtle outer bezel shadow ring
        ctx.beginPath();
        ctx.arc(cx, cy, 244, 0, Math.PI * 2);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 10;
        ctx.stroke();

        // Inner circular arc around center
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Degree ticks: 0°C at 225° (bottom-left) clockwise to 80°C at -45° (bottom-right)
        // Note: on 2D canvas, +Y is down, so math angle `ang` has `y = cy - Math.sin(ang) * r`
        for (let deg = 0; deg <= 80; deg += 2) {
          const frac = deg / 80;
          const ang = (225 - frac * 270) * (Math.PI / 180);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const isMajor = (deg % 10 === 0);
          const rOut = 224;
          const rIn = isMajor ? 190 : 204;
          ctx.beginPath();
          ctx.moveTo(cx + ca * rIn, cy - sa * rIn);
          ctx.lineTo(cx + ca * rOut, cy - sa * rOut);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = isMajor ? 7 : 3.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Numbers 0, 10, 20, 30, 40, 50, 60, 70, 80
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 38px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let deg = 0; deg <= 80; deg += 10) {
          const frac = deg / 80;
          const ang = (225 - frac * 270) * (Math.PI / 180);
          const rTxt = 152;
          ctx.fillText(String(deg), cx + Math.cos(ang) * rTxt, cy - Math.sin(ang) * rTxt);
        }

        // °C label in upper center
        ctx.font = 'bold 42px Arial, sans-serif';
        ctx.fillText('°C', cx, cy - 54);

        // Black pointer needle pointing to ~21°C (matching Blender 4.2 render)
        const nAng = (225 - (21 / 80) * 270) * (Math.PI / 180);
        const nca = Math.cos(nAng), nsa = Math.sin(nAng);
        const pca = -nsa, psa = nca;
        ctx.beginPath();
        ctx.moveTo(cx - nca * 42 + pca * 9, cy + nsa * 42 - psa * 9);
        ctx.lineTo(cx - nca * 42 - pca * 9, cy + nsa * 42 + psa * 9);
        ctx.lineTo(cx + nca * 195, cy - nsa * 195);
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Center pivot boss
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#64748b';
        ctx.fill();

        thermoDialTexture = new THREE.CanvasTexture(c);
        thermoDialTexture.needsUpdate = true;
        return thermoDialTexture;
      } catch (_) {
        return null;
      }
    }

    // Material generator & style state
    let currentStyle = 'realistic';

    function buildMaterialSet(mode) {
      if (mode === 'drawing') {
        const lineMat = new THREE.LineBasicMaterial({ color: 0x1e293b, linewidth: 1.5 });
        const fillMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        createdResources.materials.add(lineMat);
        createdResources.materials.add(fillMat);
        return {
          radiatorWhite: fillMat,
          capWhite: fillMat,
          thermoDial: fillMat,
          nickel: fillMat,
          brass: fillMat,
          stainless: fillMat,
          red: fillMat,
          blue: fillMat,
          glass: fillMat,
          cabinet: fillMat,
          rubber: fillMat,
          black: fillMat,
          white: fillMat,
          silicone: fillMat,
          slotDark: fillMat,
          darkMetal: fillMat,
          herzScale: fillMat,
          pilsaWhite: fillMat,
          pilsaGreen: fillMat,
          chrome: fillMat,
          copper: fillMat,
          anthracite: fillMat,
          bronze: fillMat,
          wood: fillMat,
          galvanized: fillMat,
          foamCore: fillMat,
          superProtectRed: fillMat,
          superProtectBlue: fillMat,
          tapeRed: fillMat,
          tapeBlue: fillMat,
          convTroughOuter: fillMat,
          convCasing: fillMat,
          convPipesCoated: fillMat,
          convWarningCover: fillMat,
          convPsuLabel: fillMat,
          convPcb: fillMat,
          convRatingPlate: fillMat,
          convSpringCoil: fillMat,
          convFanBlade: fillMat,
          convFanGuard: fillMat,
          convCapBlue: fillMat,
          convOrangeLever: fillMat,
          convGreenLed: fillMat,
          convAmberLed: fillMat,
          convFinA: fillMat,
          convFinB: fillMat,
          edgeLine: lineMat
        };
      }

      if (mode === 'shaded') {
        const makeLambert = (color, opacity = 1) => {
          const m = new THREE.MeshLambertMaterial({
            color,
            transparent: opacity < 1,
            opacity
          });
          createdResources.materials.add(m);
          return m;
        };
        return {
          radiatorWhite: makeLambert(0xf8fafc),
          capWhite: makeLambert(0xdce1e8),
          thermoDial: makeLambert(0xf8fafc),
          nickel: makeLambert(0x94a3b8),
          brass: makeLambert(0xd97706),
          stainless: makeLambert(0xcbd5e1),
          red: makeLambert(0xef4444),
          blue: makeLambert(0x3b82f6),
          glass: makeLambert(0xe0f2fe, 0.35),
          cabinet: makeLambert(0xe2e8f0),
          rubber: makeLambert(0x334155),
          black: makeLambert(0x18181b),
          white: makeLambert(0xf8fafc),
          silicone: makeLambert(0xf1f5f9),
          slotDark: makeLambert(0x0f172a),
          darkMetal: makeLambert(0x27272a),
          herzScale: makeLambert(0xf1f5f9),
          pilsaWhite: makeLambert(0xf8fafc),
          pilsaGreen: makeLambert(0x16a34a),
          chrome: makeLambert(0xe2e8f0),
          copper: makeLambert(0xdc6e38),
          anthracite: makeLambert(0x2e333d),
          bronze: makeLambert(0xa97c50),
          wood: makeLambert(0xb57338),
          galvanized: makeLambert(0xc8d0db),
          foamCore: makeLambert(0x475569),
          superProtectRed: makeLambert(0xdc2626),
          superProtectBlue: makeLambert(0x1d4ed8),
          tapeRed: makeLambert(0x991b1b),
          tapeBlue: makeLambert(0x1e3a8a),
          convTroughOuter: makeLambert(0x434852),
          convCasing: makeLambert(0x262a32),
          convPipesCoated: makeLambert(0x17191e),
          convWarningCover: makeLambert(0xd8e0ea),
          convPsuLabel: makeLambert(0xf8fafc),
          convPcb: makeLambert(0x064e3b),
          convRatingPlate: makeLambert(0xcbd5e1),
          convSpringCoil: makeLambert(0x94a3b8),
          convFanBlade: makeLambert(0xdde4ec),
          convFanGuard: makeLambert(0x9aa4b2),
          convCapBlue: makeLambert(0x0284c7),
          convOrangeLever: makeLambert(0xea580c),
          convGreenLed: makeLambert(0x22c55e),
          convAmberLed: makeLambert(0xf59e0b),
          convFinA: makeLambert(0x94a3b8),
          convFinB: makeLambert(0x7c8aa0)
        };
      }

      // Realistic (PBR MeshStandardMaterial — matched 1:1 to Blender 4.2 Studio & 3d_bolim/index.html)
      const normMap = getProceduralNormalMap();
      const envCube = getStudioEnvCubeMap();
      const thermoTex = getThermoDialTexture();
      const scaleTex = getHerzScaleTexture();
      const plateTex = getKampmannRatingPlateTexture();
      const warnTex = getKampmannWarningTriangleTexture();
      const psuTex = getKampmannPsuLabelTexture();
      const pcbTex = getKampmannPcbTexture();
      const springTex = getKampmannSpringCoilTexture();
      const makeSmooth = (cfg) => {
        const m = new THREE.MeshStandardMaterial(cfg);
        createdResources.materials.add(m);
        return m;
      };
      const makeBrushed = (cfg) => {
        const m = new THREE.MeshStandardMaterial(Object.assign(
          {}, envCube ? { envMap: envCube, envMapIntensity: 2.05 } : {}, cfg
        ));
        createdResources.materials.add(m);
        return m;
      };

      return {
        radiatorWhite: makeSmooth({ color: 0xf8fafc, roughness: 0.34, metalness: 0.04 }),
        capWhite: makeSmooth({ color: 0xdfe4ec, roughness: 0.30, metalness: 0.03 }),
        thermoDial: makeSmooth(Object.assign({ color: 0xf8fafc, roughness: 0.30, metalness: 0.02 }, thermoTex ? { map: thermoTex } : {})),
        nickel: makeBrushed({ color: 0xe6ecf3, roughness: 0.062, metalness: 0.84 }),
        brass: makeBrushed({ color: 0xf2b438, roughness: 0.068, metalness: 0.84 }),
        stainless: makeBrushed({ color: 0xedf2f8, roughness: 0.058, metalness: 0.86 }),
        red: makeSmooth({ color: 0xe03a2b, roughness: 0.28, metalness: 0.06 }),
        blue: makeSmooth({ color: 0x327cd2, roughness: 0.28, metalness: 0.06 }),
        glass: makeSmooth(Object.assign({ color: 0xe8f2fc, roughness: 0.05, metalness: 0.14, transparent: true, opacity: 0.32 }, envCube ? { envMap: envCube, envMapIntensity: 1.45 } : {})),
        cabinet: makeSmooth({ color: 0xe2e8f0, roughness: 0.34, metalness: 0.22 }),
        rubber: makeSmooth({ color: 0x18181b, roughness: 0.72, metalness: 0.05 }),
        black: makeSmooth({ color: 0x1c2026, roughness: 0.38, metalness: 0.08 }),
        white: makeSmooth({ color: 0xf8fafc, roughness: 0.28, metalness: 0.02 }),
        silicone: makeSmooth({ color: 0xf8fafc, roughness: 0.35, metalness: 0.0 }),
        slotDark: makeSmooth({ color: 0x0f172a, roughness: 0.90, metalness: 0.05 }),
        darkMetal: makeSmooth({ color: 0x27272a, roughness: 0.36, metalness: 0.25 }),
        herzScale: makeSmooth(Object.assign({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.04 }, scaleTex ? { map: scaleTex } : {})),
        pilsaWhite: makeSmooth({ color: 0xf8fafc, roughness: 0.34, metalness: 0.06 }),
        pilsaGreen: makeSmooth({ color: 0x16a34a, roughness: 0.30, metalness: 0.05 }),
        chrome: makeSmooth(Object.assign({ color: 0xf1f5fa, roughness: 0.050, metalness: 0.90 }, envCube ? { envMap: envCube, envMapIntensity: 2.15 } : {})),
        copper: makeBrushed({ color: 0xdc6e38, roughness: 0.075, metalness: 0.76 }),
        anthracite: makeSmooth({ color: 0x282d36, roughness: 0.42, metalness: 0.35 }),
        bronze: makeBrushed({ color: 0xa97c50, roughness: 0.080, metalness: 0.72 }),
        wood: makeSmooth({ color: 0xb57338, roughness: 0.48, metalness: 0.05 }),
        galvanized: makeBrushed({ color: 0xeaf0f7, roughness: 0.068, metalness: 0.76 }),
        foamCore: makeSmooth({ color: 0x475569, roughness: 0.88, metalness: 0.02 }),
        superProtectRed: makeSmooth({ color: 0xdc2626, roughness: 0.42, metalness: 0.05 }),
        superProtectBlue: makeSmooth({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.05 }),
        tapeRed: makeSmooth({ color: 0x991b1b, roughness: 0.26, metalness: 0.12 }),
        tapeBlue: makeSmooth({ color: 0x1e3a8a, roughness: 0.26, metalness: 0.12 }),
        convTroughOuter: makeSmooth({ color: 0x434852, roughness: 0.54, metalness: 0.30 }),
        convCasing: makeSmooth({ color: 0x262a32, roughness: 0.58, metalness: 0.30 }),
        convPipesCoated: makeSmooth({ color: 0x17191e, roughness: 0.46, metalness: 0.34 }),
        convWarningCover: makeSmooth(Object.assign({ color: 0xd8e0ea, roughness: 0.32, metalness: 0.80 }, warnTex ? { map: warnTex } : {})),
        convPsuLabel: makeSmooth(Object.assign({ color: 0xf8fafc, roughness: 0.28, metalness: 0.04 }, psuTex ? { map: psuTex } : {})),
        convPcb: makeSmooth(Object.assign({ color: 0x064e3b, roughness: 0.32, metalness: 0.25 }, pcbTex ? { map: pcbTex } : {})),
        convRatingPlate: makeSmooth(Object.assign({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.45 }, plateTex ? { map: plateTex } : {})),
        convSpringCoil: makeSmooth(Object.assign({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 }, springTex ? { map: springTex } : {})),
        convFanBlade: makeBrushed({ color: 0xdde4ec, roughness: 0.20, metalness: 0.90 }),
        convFanGuard: makeBrushed({ color: 0x9aa4b2, roughness: 0.30, metalness: 0.78 }),
        convCapBlue: makeSmooth({ color: 0x0284c7, roughness: 0.28, metalness: 0.20 }),
        convOrangeLever: makeSmooth({ color: 0xea580c, roughness: 0.35, metalness: 0.05 }),
        convGreenLed: makeSmooth({ color: 0x22c55e, roughness: 0.20, metalness: 0.05 }),
        convAmberLed: makeSmooth({ color: 0xf59e0b, roughness: 0.20, metalness: 0.05 }),
        convFinA: makeBrushed({ color: 0x94a3b8, roughness: 0.22, metalness: 0.32 }),
        convFinB: makeBrushed({ color: 0x7c8aa0, roughness: 0.25, metalness: 0.30 })
      };
    }

    let activeMaterials = buildMaterialSet(currentStyle);

    function setStyle(style) {
      if (style === 'shaded' || style === 'drawing' || style === 'realistic') {
        currentStyle = style;
        activeMaterials = buildMaterialSet(currentStyle);
      }
    }

    // Helper: attach mesh to group with standard Contract A metadata
    function attachMesh(grp, mesh, role, partName) {
      mesh.userData.role = role;
      mesh.userData.part = partName;
      mesh.name = partName;
      grp.add(mesh);

      // In drawing style, attach edge lines
      if (currentStyle === 'drawing' && activeMaterials.edgeLine && mesh.geometry) {
        const edgeGeo = trackObjGeo(new THREE.EdgesGeometry(mesh.geometry), grp);
        const line = new THREE.LineSegments(edgeGeo, activeMaterials.edgeLine);
        line.userData.role = role;
        line.userData.part = partName + '.line';
        line.name = partName + '.line';
        mesh.add(line);
      }
      return mesh;
    }

    // Helper: append transformed BufferGeometry vertices into a flat position array
    function appendGeo(outPos, srcGeo, opts) {
      if (!srcGeo || !srcGeo.attributes || !srcGeo.attributes.position) return;
      const o = opts || {};
      const sx = o.sx !== undefined ? o.sx : 1;
      const sy = o.sy !== undefined ? o.sy : 1;
      const sz = o.sz !== undefined ? o.sz : 1;
      const rx = o.rx || 0;
      const ry = o.ry || 0;
      const rz = o.rz || 0;
      const tx = o.tx || 0;
      const ty = o.ty || 0;
      const tz = o.tz || 0;
      const cx = Math.cos(rx), snx = Math.sin(rx);
      const cy = Math.cos(ry), sny = Math.sin(ry);
      const cz = Math.cos(rz), snz = Math.sin(rz);
      const flipWinding = (sx * sy * sz) < 0;

      const pos = srcGeo.attributes.position;
      const idx = srcGeo.index;
      const vCount = idx ? idx.count : pos.count;

      const xform = (vi) => {
        let x = pos.getX(vi) * sx;
        let y = pos.getY(vi) * sy;
        let z = pos.getZ(vi) * sz;
        if (rx !== 0) {
          const y1 = y * cx - z * snx;
          const z1 = y * snx + z * cx;
          y = y1; z = z1;
        }
        if (ry !== 0) {
          const x1 = x * cy + z * sny;
          const z1 = -x * sny + z * cy;
          x = x1; z = z1;
        }
        if (rz !== 0) {
          const x1 = x * cz - y * snz;
          const y1 = x * snz + y * cz;
          x = x1; y = y1;
        }
        return [x + tx, y + ty, z + tz];
      };

      for (let i = 0; i < vCount; i += 3) {
        const i0 = idx ? idx.getX(i) : i;
        const i1 = idx ? idx.getX(i + 1) : i + 1;
        const i2 = idx ? idx.getX(i + 2) : i + 2;
        const p0 = xform(i0);
        const p1 = xform(flipWinding ? i2 : i1);
        const p2 = xform(flipWinding ? i1 : i2);
        outPos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      }
    }

    function appendBox(outPos, w, d, h, tx, ty, tz) {
      const x0 = tx - w / 2, x1 = tx + w / 2;
      const y0 = ty - d / 2, y1 = ty + d / 2;
      const z0 = tz - h / 2, z1 = tz + h / 2;
      outPos.push(
        // Front (-Y)
        x0, y0, z0,  x1, y0, z0,  x1, y0, z1,  x0, y0, z0,  x1, y0, z1,  x0, y0, z1,
        // Back (+Y)
        x1, y1, z0,  x0, y1, z0,  x0, y1, z1,  x1, y1, z0,  x0, y1, z1,  x1, y1, z1,
        // Left (-X)
        x0, y1, z0,  x0, y0, z0,  x0, y0, z1,  x0, y1, z0,  x0, y0, z1,  x0, y1, z1,
        // Right (+X)
        x1, y0, z0,  x1, y1, z0,  x1, y1, z1,  x1, y0, z0,  x1, y1, z1,  x1, y0, z1,
        // Top (+Z)
        x0, y0, z1,  x1, y0, z1,  x1, y1, z1,  x0, y0, z1,  x1, y1, z1,  x0, y1, z1,
        // Bottom (-Z)
        x0, y1, z0,  x1, y1, z0,  x1, y0, z0,  x0, y1, z0,  x1, y0, z0,  x0, y0, z0
      );
    }

    function appendCylZ(outPos, rTop, rBot, len, tx, ty, tz, segs, openEnds) {
      const n = segs || 12;
      const z0 = tz - len / 2, z1 = tz + len / 2;
      const hasTop = openEnds !== true && openEnds !== 'top';
      const hasBot = openEnds !== true && openEnds !== 'bot';
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const x0b = tx + c0 * rBot, y0b = ty + s0 * rBot;
        const x1b = tx + c1 * rBot, y1b = ty + s1 * rBot;
        const x0t = tx + c0 * rTop, y0t = ty + s0 * rTop;
        const x1t = tx + c1 * rTop, y1t = ty + s1 * rTop;
        outPos.push(
          x0b, y0b, z0,  x1b, y1b, z0,  x1t, y1t, z1,
          x0b, y0b, z0,  x1t, y1t, z1,  x0t, y0t, z1
        );
        if (hasTop) {
          outPos.push(tx, ty, z1,  x0t, y0t, z1,  x1t, y1t, z1);
        }
        if (hasBot) {
          outPos.push(tx, ty, z0,  x1b, y1b, z0,  x0b, y0b, z0);
        }
      }
    }

    function appendCylY(outPos, r, len, tx, ty, tz, segs) {
      const n = segs || 12;
      const y0 = ty - len / 2, y1 = ty + len / 2;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const x0 = tx + Math.cos(a0) * r, z0 = tz + Math.sin(a0) * r;
        const x1 = tx + Math.cos(a1) * r, z1 = tz + Math.sin(a1) * r;
        outPos.push(
          x0, y0, z0,  x0, y1, z0,  x1, y1, z1,
          x0, y0, z0,  x1, y1, z1,  x1, y0, z1,
          tx, y1, tz,  x1, y1, z1,  x0, y1, z0,
          tx, y0, tz,  x0, y0, z0,  x1, y0, z1
        );
      }
    }

    function appendCylX(outPos, r, len, tx, ty, tz, segs) {
      const n = segs || 12;
      const x0 = tx - len / 2, x1 = tx + len / 2;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const y0 = ty + Math.cos(a0) * r, z0 = tz + Math.sin(a0) * r;
        const y1 = ty + Math.cos(a1) * r, z1 = tz + Math.sin(a1) * r;
        outPos.push(
          x0, y0, z0,  x0, y1, z1,  x1, y1, z1,
          x0, y0, z0,  x1, y1, z1,  x1, y0, z0,
          x1, ty, tz,  x1, y0, z0,  x1, y1, z1,
          x0, ty, tz,  x0, y1, z1,  x0, y0, z0
        );
      }
    }

    function posToGeo(posArr) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      computeCreaseNormals(g, 32, THREE);
      g.computeBoundingBox();
      return g;
    }

    function posGroupsToGeo(groups, withHeadUV) {
      const allPos = [];
      const g = new THREE.BufferGeometry();
      let offset = 0;
      for (let i = 0; i < groups.length; i++) {
        const arr = groups[i];
        const vCount = Math.floor(arr.length / 3);
        if (vCount > 0) {
          for (let k = 0; k < vCount * 3; k++) allPos.push(arr[k]);
          g.addGroup(offset, vCount, i);
          offset += vCount;
        }
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3));
      if (withHeadUV) {
        const uvs = new Float32Array(offset * 2);
        for (let i = 0; i < offset; i++) {
          const vx = allPos[i * 3];
          const vy = allPos[i * 3 + 1];
          const vz = allPos[i * 3 + 2];
          uvs[i * 2] = (Math.atan2(vx, vz) / (Math.PI * 2)) + 0.5;
          uvs[i * 2] = Math.max(0, Math.min(1, uvs[i * 2]));
          uvs[i * 2 + 1] = Math.max(0, Math.min(1, (vy + 0.031) / 0.009));
        }
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      }
      computeCreaseNormals(g, 32, THREE);
      g.computeBoundingBox();
      return g;
    }

    function appendSmoothCylZ(outPos, outNorm, rTop, rBot, len, tx, ty, tz, segs, openEnds) {
      const n = segs || 20;
      const z0 = tz - len / 2, z1 = tz + len / 2;
      const hasTop = openEnds !== true && openEnds !== 'top';
      const hasBot = openEnds !== true && openEnds !== 'bot';
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const x0b = tx + c0 * rBot, y0b = ty + s0 * rBot;
        const x1b = tx + c1 * rBot, y1b = ty + s1 * rBot;
        const x0t = tx + c0 * rTop, y0t = ty + s0 * rTop;
        const x1t = tx + c1 * rTop, y1t = ty + s1 * rTop;
        outPos.push(
          x0b, y0b, z0,  x1b, y1b, z0,  x1t, y1t, z1,
          x0b, y0b, z0,  x1t, y1t, z1,  x0t, y0t, z1
        );
        outNorm.push(
          c0, s0, 0,  c1, s1, 0,  c1, s1, 0,
          c0, s0, 0,  c1, s1, 0,  c0, s0, 0
        );
        if (hasTop) {
          outPos.push(tx, ty, z1,  x0t, y0t, z1,  x1t, y1t, z1);
          outNorm.push(0, 0, 1,    0, 0, 1,       0, 0, 1);
        }
        if (hasBot) {
          outPos.push(tx, ty, z0,  x1b, y1b, z0,  x0b, y0b, z0);
          outNorm.push(0, 0, -1,   0, 0, -1,      0, 0, -1);
        }
      }
    }

    function posNormToGeo(posArr, normArr) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
      g.computeBoundingBox();
      return g;
    }

    // --- STRETCHED SECTION GEOMETRY GENERATOR (REVIT SECTION: BOTH MEDIUM & FINE) ---
    function getSectionGeometry(h, detail) {
      const hNom = h || 500;
      const cd = hNom / 1000;
      const H = (hNom === 500 || !h) ? 0.572 : (hNom === 350 ? 0.422 : (hNom === 600 ? 0.672 : cd + 0.072));
      const W = 0.080;
      const D = 0.080;

      return getSharedGeo('section_revit_' + hNom + '_' + H, () => {
        const base = parsedGeometries['radiator_section_revit.obj'];
        if (base) {
          const cloned = base.clone();
          const pos = cloned.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            let x = pos.getX(i);
            let y = pos.getY(i);
            let z = pos.getZ(i);

            if (y > 0) y = y * (0.040 / 0.038);

            let zNew;
            if (z <= 0.0125) zNew = 1.4 * z;
            else if (z <= 0.060) zNew = z + 0.005;
            else if (z < 0.510) zNew = 0.065 + (z - 0.060) * (cd - 0.050) / 0.450;
            else if (z <= 0.5575) zNew = z + cd - 0.495;
            else {
              const maxZ = 0.570;
              zNew = cd + 0.0625 + (H - cd - 0.0625) / (maxZ - 0.5575) * (z - 0.5575);
            }
            pos.setXYZ(i, x, y, zNew);
          }
          cloned.computeVertexNormals();
          cloned.computeBoundingBox();
          return cloned;
        }

        // Fallback procedural section with >= 500 tris
        const geo = new THREE.BoxGeometry(W, D, H, 8, 8, 12);
        geo.translate(0, 0, H / 2);
        return geo;
      });
    }

    // --- PANEL TYPE 22 GEOMETRIES (1:1 WITH 3D_BOLIM/INDEX.HTML IN BOTH MEDIUM & FINE) ---
    function getPanel22Geometries(L, H, D, detail) {
      const key = 'panel22_v2_' + detail + '_' + Math.round(L * 1000) + '_' + Math.round(H * 1000);
      const pitch = 0.03333;
      const endMargin = 0.025;
      const usableW = Math.max(0.10, L - 2 * endMargin);
      const nFlutes = Math.max(6, Math.round(usableW / pitch));
      const actualPitch = usableW / nFlutes;
      const topZ = H - 0.040;
      const botZ = 0.040;

      const frontGeo = getSharedGeo(key + '_front', () => {
        const frontPos = [];
        const fY_base = -D / 2 + 0.0055; // wet panel sheet outer face (-0.0445)
        const fY_peak = -D / 2;          // outer flute peak (-0.050)
        // Exact 14-vertex 45°-chamfered pyramidal end-cap flute profile (createStampedFluteGeometry 1:1)
        const z0 = 0.026;
        const z1 = 0.048;
        const z2 = H - 0.048;
        const z3 = H - 0.026;
        const wb = 0.011; // half-width at base (22mm total)
        const wc = 0.007; // half-width at crest (14mm flat crest)

        // Main wet panel sheet + top & bottom rolled hem seams + horizontal water collector channels
        appendBox(frontPos, L, 0.007, H - 0.008, 0, -D / 2 + 0.009, H / 2);
        appendBox(frontPos, L - 0.002, 0.004, 0.0035, 0, -D / 2 + 0.0075, H - 0.002);
        appendBox(frontPos, L - 0.002, 0.004, 0.0035, 0, -D / 2 + 0.0075, 0.002);
        appendCylX(frontPos, 0.0095, L - 0.010, 0, -D / 2 + 0.0105, botZ, 12);
        appendCylX(frontPos, 0.0095, L - 0.010, 0, -D / 2 + 0.0105, topZ, 12);

        // Stamped vertical water flutes (33.3 mm pitch, 14-vertex pyramidal chamfered ends — 1:1 createStampedFluteGeometry)
        for (let i = 0; i < nFlutes; i++) {
          const cx = -L / 2 + endMargin + (i + 0.5) * actualPitch;
          // 14 vertices in local flute coords mapped to world (X = cx + x, Y = fY_base / fY_peak, Z = z)
          const V = [
            [cx - wb, fY_base, z0], // 0: bot-left tip
            [cx,      fY_base, z0], // 1: bot-center tip
            [cx + wb, fY_base, z0], // 2: bot-right tip
            [cx - wb, fY_base, z1], // 3: bot-left base
            [cx - wc, fY_peak, z1], // 4: bot-left crest
            [cx + wc, fY_peak, z1], // 5: bot-right crest
            [cx + wb, fY_base, z1], // 6: bot-right base
            [cx - wb, fY_base, z2], // 7: top-left base
            [cx - wc, fY_peak, z2], // 8: top-left crest
            [cx + wc, fY_peak, z2], // 9: top-right crest
            [cx + wb, fY_base, z2], // 10: top-right base
            [cx - wb, fY_base, z3], // 11: top-left tip
            [cx,      fY_base, z3], // 12: top-center tip
            [cx + wb, fY_base, z3]  // 13: top-right tip
          ];
          const tris = [
            // Bottom pyramidal chamfered cap (3 facets)
            [0, 1, 4], [1, 5, 4], [1, 2, 5],
            [0, 4, 3],
            [2, 6, 5],
            // Main vertical stamped body (3 facets)
            [3, 4, 8], [3, 8, 7],
            [4, 5, 9], [4, 9, 8],
            [5, 6, 10], [5, 10, 9],
            // Top pyramidal chamfered cap (3 facets)
            [8, 12, 11], [8, 9, 12], [9, 13, 12],
            [7, 8, 11],
            [9, 10, 13]
          ];
          for (let t = 0; t < tris.length; t++) {
            const a = V[tris[t][0]], b = V[tris[t][1]], c = V[tris[t][2]];
            frontPos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
          }
        }
        return posToGeo(frontPos);
      });

      const backGeo = getSharedGeo(key + '_back', () => {
        const fPos = frontGeo.attributes.position.array;
        const backPos = [];
        for (let i = 0; i < fPos.length; i += 9) {
          backPos.push(
            fPos[i],     -fPos[i + 1], fPos[i + 2],
            fPos[i + 6], -fPos[i + 7], fPos[i + 8],
            fPos[i + 3], -fPos[i + 4], fPos[i + 5]
          );
        }
        return posToGeo(backPos);
      });

      const finGeo = getSharedGeo(key + '_fins', () => {
        const finPos = [];
        const finStep = detail === 'fine' ? 0.014 : 0.022;
        const nFins = Math.max(detail === 'fine' ? 54 : 28, Math.floor((L - 0.040) / finStep));
        const zFin0 = 0.036;
        const zFin1 = H - 0.036;
        const span = (L - 0.040) / nFins;
        for (let row = 0; row < 2; row++) {
          const yInner = row === 0 ? -0.005 : 0.005;
          const yOuter = row === 0 ? -0.036 : 0.036;
          for (let f = 0; f < nFins; f++) {
            const xA = -L / 2 + 0.020 + f * span;
            const xB = xA + span * 0.5;
            const xC = xA + span;
            finPos.push(
              xA, yInner, zFin0,  xB, yOuter, zFin0,  xB, yOuter, zFin1,
              xA, yInner, zFin0,  xB, yOuter, zFin1,  xA, yInner, zFin1,
              xB, yOuter, zFin0,  xC, yInner, zFin0,  xC, yInner, zFin1,
              xB, yOuter, zFin0,  xC, yInner, zFin1,  xB, yOuter, zFin1
            );
          }
        }
        // 4 corner internal collector bridge tubes + 4 horizontal cross-pipes to side ports
        for (const bx of [-L / 2 + 0.025, L / 2 - 0.025]) {
          appendCylY(finPos, 0.014, D - 0.024, bx, 0, topZ, 12);
          appendCylY(finPos, 0.014, D - 0.024, bx, 0, botZ, 12);
        }
        for (const sgn of [-1, 1]) {
          for (const bz of [topZ, botZ]) {
            appendCylX(finPos, 0.0125, 0.026, sgn * (L / 2 - 0.015), 0, bz, 14);
          }
        }
        return posToGeo(finPos);
      });

      const nSlots = Math.max(8, Math.floor((L - 0.040) / 0.020));
      const slotPitch = 0.020;
      const slotW = 0.008;
      const bridgeW = slotPitch - slotW;

      const grlGeo = getSharedGeo(key + '_grl', () => {
        const grlPos = [];
        // Front & back longitudinal top grille rails + left/right top end caps (1:1 createSolidPanelRadiatorMesh)
        appendBox(grlPos, L, 0.010, 0.006, 0, -D / 2 + 0.005, H - 0.003);
        appendBox(grlPos, L, 0.010, 0.006, 0,  D / 2 - 0.005, H - 0.003);
        appendBox(grlPos, 0.022, D - 0.012, 0.006, -L / 2 + 0.011, 0, H - 0.003);
        appendBox(grlPos, 0.022, D - 0.012, 0.006,  L / 2 - 0.011, 0, H - 0.003);
        // Transverse stamped louver bridges between 20mm-pitch air slots
        for (let i = 0; i <= nSlots; i++) {
          const bx = -L / 2 + 0.020 + i * slotPitch;
          appendBox(grlPos, bridgeW, D - 0.016, 0.006, bx, 0, H - 0.003);
        }
        return posToGeo(grlPos);
      });

      const grlSlotsGeo = getSharedGeo(key + '_grl_slots', () => {
        const slotPos = [];
        const slotD = D - 0.020;
        for (let i = 0; i < nSlots; i++) {
          const sx = -L / 2 + 0.020 + (i + 0.5) * slotPitch;
          appendBox(slotPos, slotW, slotD, 0.004, sx, 0, H - 0.005);
        }
        return posToGeo(slotPos);
      });

      // 1:1 Side Cover Cheeks with 2 real Ø31mm circular cutouts (THREE.ShapeGeometry + TorusGeometry rolled lip bezels)
      const makeSideCover = (sgn) => {
        const covPos = [];
        const scD = D - 0.004;
        const scH = H - 0.004;
        const holeR = 0.0155; // Ø31mm circular cutout around 1/2" boss
        const shape = new THREE.Shape();
        shape.moveTo(-scD / 2, 0.002);
        shape.lineTo(scD / 2, 0.002);
        shape.lineTo(scD / 2, scH + 0.002);
        shape.lineTo(-scD / 2, scH + 0.002);
        shape.closePath();

        const topHole = new THREE.Path();
        topHole.absarc(0, topZ, holeR, 0, Math.PI * 2, false);
        shape.holes.push(topHole);

        const botHole = new THREE.Path();
        botHole.absarc(0, botZ, holeR, 0, Math.PI * 2, false);
        shape.holes.push(botHole);

        const shapeGeo = new THREE.ShapeGeometry(shape, 24);
        // ShapeGeometry is in XY plane (X -> Y depth, Y -> Z height). Rotate to YZ plane (rx: PI/2, rz: +/-PI/2) at x = sgn * (L/2 - 0.001)
        // Add both outer face and inner face so it renders solid from any angle without needing DoubleSide
        appendGeo(covPos, shapeGeo, { rx: Math.PI / 2, rz: sgn * Math.PI / 2, tx: sgn * (L / 2 - 0.001) });
        appendGeo(covPos, shapeGeo, { rx: Math.PI / 2, rz: -sgn * Math.PI / 2, tx: sgn * (L / 2 - 0.0025) });

        // Folded front & rear wrap-around flanges + top cap lip
        appendBox(covPos, 0.014, 0.003, scH, sgn * (L / 2 - 0.007), -D / 2 + 0.002, H / 2);
        appendBox(covPos, 0.014, 0.003, scH, sgn * (L / 2 - 0.007),  D / 2 - 0.002, H / 2);
        appendBox(covPos, 0.006, scD, 0.003, sgn * (L / 2 - 0.003), 0, H - 0.002);

        // Rolled circular Torus bezels around the 2 Ø31mm side cutouts
        const ringGeo = new THREE.TorusGeometry(holeR, 0.0012, 8, 24);
        for (const bz of [topZ, botZ]) {
          appendGeo(covPos, ringGeo, { ry: Math.PI / 2, tx: sgn * (L / 2 - 0.001), tz: bz });
        }
        return posToGeo(covPos);
      };

      const coverLGeo = getSharedGeo(key + '_covL', () => makeSideCover(-1));
      const coverRGeo = getSharedGeo(key + '_covR', () => makeSideCover(1));

      // 4 Corner G 1/2" Hollow Female Bosses + Internal Bore + Silicone Sealing Rings (visible inside Ø31mm side cover cutouts)
      const bossGeo = getSharedGeo(key + '_bosses', () => {
        const gNkl = [], gDark = [], gSil = [];
        const ringGeo = new THREE.TorusGeometry(0.0118, 0.0022, 8, 20);
        for (const sgn of [-1, 1]) {
          for (const bz of [topZ, botZ]) {
            // Outer machined nickel boss sleeve inside cutout
            appendCylX(gNkl, 0.0142, 0.010, sgn * (L / 2 - 0.005), 0, bz, 18);
            // Hollow front bevel ring around G 1/2" female port
            appendGeo(gNkl, ringGeo, { ry: Math.PI / 2, tx: sgn * (L / 2 - 0.0005), tz: bz });
            // Dark internal G 1/2" threaded bore
            appendCylX(gDark, 0.0098, 0.011, sgn * (L / 2 - 0.005), 0, bz, 14);
            // White silicone gasket ring seated behind boss rim
            appendCylX(gSil, 0.0150, 0.002, sgn * (L / 2 - 0.0025), 0, bz, 18);
          }
        }
        return posGroupsToGeo([gNkl, gDark, gSil]);
      });

      return { frontGeo, backGeo, finGeo, grlGeo, grlSlotsGeo, coverLGeo, coverRGeo, bossGeo };
    }

    // Helper: create 3D HERZ Heart Shape (1:1 with createHerzHeartShape in 3d_bolim/index.html)
    function createHerzHeartShape() {
      const heartShape = new THREE.Shape();
      const hs = 0.0007;
      heartShape.moveTo(0 * hs, 1.8 * hs);
      heartShape.bezierCurveTo(0 * hs, 3.2 * hs, -1.6 * hs, 4.5 * hs, -3.2 * hs, 4.5 * hs);
      heartShape.bezierCurveTo(-5.0 * hs, 4.5 * hs, -5.0 * hs, 1.8 * hs, -5.0 * hs, 1.8 * hs);
      heartShape.bezierCurveTo(-5.0 * hs, -0.5 * hs, -2.2 * hs, -3.2 * hs, 0 * hs, -5.0 * hs);
      heartShape.bezierCurveTo(2.2 * hs, -3.2 * hs, 5.0 * hs, -0.5 * hs, 5.0 * hs, 1.8 * hs);
      heartShape.bezierCurveTo(5.0 * hs, 1.8 * hs, 5.0 * hs, 4.5 * hs, 3.2 * hs, 4.5 * hs);
      heartShape.bezierCurveTo(1.6 * hs, 4.5 * hs, 0 * hs, 3.2 * hs, 0 * hs, 1.8 * hs);
      return heartShape;
    }

    // Helper: merge a list of scene-space items [{ geo, matIdx, pos, rot, scale }] into a single module-space multi-material BufferGeometry
    // Scene space in 3d_bolim/index.html: x_s in [-L/2, L/2], y_s in [-H, 0], z_s in [-W/2, W/2]
    // Module space in hvac-lod400.js:     x_mod = x_s, y_mod = -z_s, z_mod = y_s + H (via rotateX(PI/2) + translate(0, 0, H))
    function mergeSceneItemsToModGeo(items, H, numMats) {
      const bucketsPos = Array.from({ length: numMats }, () => []);
      const bucketsNorm = Array.from({ length: numMats }, () => []);
      const bucketsUv = Array.from({ length: numMats }, () => []);

      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        if (!it || !it.geo) continue;
        const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
        if (it.scale) {
          g.scale(it.scale[0], it.scale[1], it.scale[2]);
        }
        if (it.rot) {
          const eul = new THREE.Euler(it.rot[0] || 0, it.rot[1] || 0, it.rot[2] || 0, it.rot[3] || 'XYZ');
          g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(eul));
        }
        if (it.pos) {
          g.translate(it.pos[0] || 0, it.pos[1] || 0, it.pos[2] || 0);
        }
        if (H !== null && H !== undefined) {
          g.rotateX(Math.PI / 2);
          g.translate(0, 0, H);
        }
        if (!g.attributes.normal) {
          g.computeVertexNormals();
        }
        const pAttr = g.attributes.position;
        const nAttr = g.attributes.normal;
        const uAttr = g.attributes.uv;
        const mIdx = Math.max(0, Math.min(numMats - 1, it.matIdx || 0));
        const bP = bucketsPos[mIdx];
        const bN = bucketsNorm[mIdx];
        const bU = bucketsUv[mIdx];
        for (let v = 0; v < pAttr.count; v++) {
          bP.push(pAttr.getX(v), pAttr.getY(v), pAttr.getZ(v));
          bN.push(nAttr ? nAttr.getX(v) : 0, nAttr ? nAttr.getY(v) : 0, nAttr ? nAttr.getZ(v) : 1);
          bU.push(uAttr ? uAttr.getX(v) : 0, uAttr ? uAttr.getY(v) : 0);
        }
      }

      const allPos = [];
      const allNorm = [];
      const allUv = [];
      const outGeo = new THREE.BufferGeometry();
      let vOffset = 0;
      for (let m = 0; m < numMats; m++) {
        const bP = bucketsPos[m];
        const bN = bucketsNorm[m];
        const bU = bucketsUv[m];
        const vCount = Math.floor(bP.length / 3);
        if (vCount > 0) {
          for (let k = 0; k < bP.length; k++) {
            allPos.push(bP[k]);
            allNorm.push(bN[k]);
          }
          for (let k = 0; k < bU.length; k++) {
            allUv.push(bU[k]);
          }
          outGeo.addGroup(vOffset, vCount, m);
          vOffset += vCount;
        }
      }
      outGeo.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3));
      outGeo.setAttribute('normal', new THREE.Float32BufferAttribute(allNorm, 3));
      outGeo.setAttribute('uv', new THREE.Float32BufferAttribute(allUv, 2));
      outGeo.computeBoundingBox();
      return outGeo;
    }

    // --- CONVECTOR GEOMETRIES (KAMPMANN KATHERM QK / NK 1:1 EXACT MATCH TO 3D_BOLIM/INDEX.HTML) ---
    function getConvectorGeometries(L, D, H, detail, opts) {
      const o = opts || {};
      const W = D;
      const gStyle = o.grilleStyle || 'rollup';
      const gMode = o.grilleMode || 'closed';
      const isQK = o.isQK !== undefined ? !!o.isQK : true;
      const rawConn = o.connType || 'twopipe';
      const normConnMode = (rawConn === 'rigid' || rawConn === 'luchevoy') ? 'luchevoy' : ((rawConn === 'factory') ? 'factory' : 'twopipe');

      const wallThick = 0.0018;
      const frameLip = 0.012;
      const frameHeight = 0.018;
      const endInset = 0.010;

      const leftChamberLen = 0.220;
      const rightChamberLen = isQK ? 0.170 : 0.052;
      const hexLen = Math.max(0.450, L - leftChamberLen - rightChamberLen);
      const hexCenterX = -L / 2 + leftChamberLen + hexLen / 2;
      const baffleX = hexCenterX - hexLen / 2 - 0.002;

      const winMargin = Math.max(0.010, W * 0.065);
      const roomMargin = Math.max(0.010, W * 0.065);
      const hexWidth = isQK
        ? Math.min(0.115, Math.max(0.052, (W - 0.036) * 0.48))
        : Math.min(W * 0.64, 0.156);
      const maxAllowedHexH = Math.max(0.038, H - frameHeight - 0.020);
      const hexHeight = Math.min(maxAllowedHexH, 0.042 + (H - 0.090) * 0.35);
      const hexZ = isQK ? (-W / 2 + winMargin + hexWidth / 2) : 0;
      const hexY = -H + 0.014 + hexHeight / 2;
      const pipeR = Math.min(0.0068, Math.max(0.0048, hexWidth * 0.088));

      const vY_pipes = -H + 0.039;
      const vY_sup = -H + (normConnMode === 'luchevoy' ? 0.041 : 0.052);
      const vY_ret = -H + (normConnMode === 'luchevoy' ? 0.028 : 0.020);
      const vZ_return = Math.min(-0.004, W / 2 - 0.088);
      const vZ_supply = vZ_return - Math.min(0.042, Math.max(0.033, W * 0.20));
      // 1:1 3-part convector hydraulic connection chain along X (right -> left):
      // [baffleX] -> konvektordan chiqqan mis trubka ichki rezbali [cuSocketFaceX] -> nikel kran o'zining nikel rakkori bilan [valveInletFaceX] -> tashqi rezbali latun adaptor [adapterEndX]
      const cuSegs = detail === 'coarse' ? 6 : 12;
      const dTag = detail === 'coarse' ? '_c' : '_f';
      const cuPipeR = 0.0078;
      const cuSocketBackX = baffleX - 0.040;
      const cuSocketStepX = baffleX - 0.045;
      const cuSocketFaceX = baffleX - 0.058;
      const valveUnionEndX = baffleX - 0.0645;
      const valveUnionBackX = baffleX - 0.0750;
      const valveBodyRightX = baffleX - 0.0805;
      const valveBodyLeftX = baffleX - 0.1060;
      const valveCenterX = (valveBodyRightX + valveBodyLeftX) / 2;
      const valveInletFaceX = baffleX - 0.118;
      const adapterHexRightX = baffleX - 0.1255;
      const adapterHexLeftX = baffleX - 0.1355;
      const adapterEndX = baffleX - 0.153;
      const connPortX = (normConnMode === 'factory') ? (cuSocketFaceX + 0.002) : (adapterEndX + 0.003);

      const key = 'conv1to1_v14_' + Math.round(L * 1000) + '_' + Math.round(D * 1000) + '_' + Math.round(H * 1000) + '_' + gStyle + '_' + gMode + '_' + (isQK ? 'qk' : 'nk') + '_' + normConnMode;

      function createCaplessBarGeo(dx, dy, dz, bothSides, includeFrontZ) {
        const hx = dx / 2, hy = dy / 2, hz = dz / 2;
        const pos = [], norm = [], uv = [];
        function addQuad(ax, ay, az, bx, by, bz, cx, cy, cz, ex, ey, ez, nx, ny, nz) {
          pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, ex, ey, ez);
          for (let i = 0; i < 6; i++) norm.push(nx, ny, nz);
          uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        }
        addQuad(-hx, hy, hz, hx, hy, hz, hx, hy, -hz, -hx, hy, -hz, 0, 1, 0);
        addQuad(-hx, -hy, -hz, -hx, -hy, hz, -hx, hy, hz, -hx, hy, -hz, -1, 0, 0);
        if (bothSides) {
          addQuad(hx, -hy, hz, hx, -hy, -hz, hx, hy, -hz, hx, hy, hz, 1, 0, 0);
        }
        if (includeFrontZ) {
          addQuad(-hx, -hy, hz, hx, -hy, hz, hx, hy, hz, -hx, hy, hz, 0, 0, 1);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return g;
      }

      function create5FaceBarGeo(dx, dy, dz) {
        const hx = dx / 2, hy = dy / 2, hz = dz / 2;
        const pos = [], norm = [], uv = [];
        function addQuad(ax, ay, az, bx, by, bz, cx, cy, cz, ex, ey, ez, nx, ny, nz) {
          pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, ex, ey, ez);
          for (let i = 0; i < 6; i++) norm.push(nx, ny, nz);
          uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        }
        // Top (+Y), Left (-X), Right (+X), Front (+Z), Back (-Z)
        addQuad(-hx, hy, hz, hx, hy, hz, hx, hy, -hz, -hx, hy, -hz, 0, 1, 0);
        addQuad(-hx, -hy, -hz, -hx, -hy, hz, -hx, hy, hz, -hx, hy, -hz, -1, 0, 0);
        addQuad(hx, -hy, hz, hx, -hy, -hz, hx, hy, -hz, hx, hy, hz, 1, 0, 0);
        addQuad(-hx, -hy, hz, hx, -hy, hz, hx, hy, hz, -hx, hy, hz, 0, 0, 1);
        addQuad(hx, -hy, -hz, -hx, -hy, -hz, -hx, hy, -hz, hx, hy, -hz, 0, 0, -1);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return g;
      }

      function createIBeamSlatGeo(slatW, slatWebW, slatH, flH, slatSpan) {
        const hx = slatW / 2, wx = slatWebW / 2, hy = slatH / 2, fy = hy - flH, hz = slatSpan / 2;
        const pos = [], norm = [], uv = [];
        function addQuad(ax, ay, az, bx, by, bz, cx, cy, cz, ex, ey, ez, nx, ny, nz) {
          pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, ex, ey, ez);
          for (let i = 0; i < 6; i++) norm.push(nx, ny, nz);
          uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        }
        // Top flange upper face (+Y)
        addQuad(-hx, hy, hz, hx, hy, hz, hx, hy, -hz, -hx, hy, -hz, 0, 1, 0);
        // Left & right top flange vertical sides (±X)
        addQuad(-hx, fy, -hz, -hx, fy, hz, -hx, hy, hz, -hx, hy, -hz, -1, 0, 0);
        addQuad(hx, fy, hz, hx, fy, -hz, hx, hy, -hz, hx, hy, hz, 1, 0, 0);
        // Left & right central web vertical sides (±X)
        addQuad(-wx, -fy, -hz, -wx, -fy, hz, -wx, fy, hz, -wx, fy, -hz, -1, 0, 0);
        addQuad(wx, -fy, hz, wx, -fy, -hz, wx, fy, -hz, wx, fy, hz, 1, 0, 0);
        // Left & right bottom flange upper ledges (+Y) & vertical sides (±X)
        addQuad(-hx, -fy, hz, -wx, -fy, hz, -wx, -fy, -hz, -hx, -fy, -hz, 0, 1, 0);
        addQuad(wx, -fy, hz, hx, -fy, hz, hx, -fy, -hz, wx, -fy, -hz, 0, 1, 0);
        addQuad(-hx, -hy, -hz, -hx, -hy, hz, -hx, -fy, hz, -hx, -fy, -hz, -1, 0, 0);
        addQuad(hx, -hy, hz, hx, -hy, -hz, hx, -fy, -hz, hx, -fy, hz, 1, 0, 0);
        // Front (+Z) & Back (-Z) end caps
        addQuad(-hx, -hy, hz, hx, -hy, hz, hx, hy, hz, -hx, hy, hz, 0, 0, 1);
        addQuad(hx, -hy, -hz, -hx, -hy, -hz, -hx, hy, -hz, hx, hy, -hz, 0, 0, -1);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return g;
      }

      function createSpringRodGeo(radius, len, radialSegs) {
        const g = new THREE.CylinderGeometry(radius, radius, len, radialSegs || 6, 1, true);
        g.rotateZ(Math.PI / 2);
        const p = g.attributes.position;
        const u = g.attributes.uv;
        if (p && u) {
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i);
            u.setXY(i, (x + len / 2) / 0.032, u.getX(i));
          }
          u.needsUpdate = true;
        }
        return g;
      }

      // 1. CASING (role: 'body', strictly inside [-L/2, L/2] x [-D/2, D/2] x [0, H])
      // Materials: [0: convTroughOuter, 1: convCasing, 2: stainless, 3: slotDark, 4: convRatingPlate]
      const casingGeo = getSharedGeo(key + '_casing', () => {
        const items = [];
        items.push({ geo: new THREE.BoxGeometry(L, wallThick, W), matIdx: 0, pos: [0, -H + wallThick / 2, 0] });
        items.push({ geo: new THREE.BoxGeometry(L - 0.020, 0.0006, W - 2 * wallThick), matIdx: 1, pos: [0, -H + wallThick + 0.0003, 0] });

        const ribW = 0.014, ribH = 0.0022, ribL = L - 0.080;
        [-W * 0.22, W * 0.22].forEach(rz => {
          items.push({ geo: new THREE.BoxGeometry(ribL, ribH, ribW), matIdx: 1, pos: [0, -H + wallThick + ribH / 2, rz] });
        });

        const sideWallGeo = new THREE.BoxGeometry(L, H, wallThick);
        items.push({ geo: sideWallGeo, matIdx: 0, pos: [0, -H / 2, W / 2 - wallThick / 2] });
        items.push({ geo: new THREE.BoxGeometry(L - 0.020, H - wallThick, 0.0005), matIdx: 1, pos: [0, -H / 2, W / 2 - wallThick - 0.0003] });
        items.push({ geo: sideWallGeo, matIdx: 0, pos: [0, -H / 2, -W / 2 + wallThick / 2] });
        items.push({ geo: new THREE.BoxGeometry(L - 0.020, H - wallThick, 0.0005), matIdx: 1, pos: [0, -H / 2, -W / 2 + wallThick + 0.0003] });

        const endWallGeo = new THREE.BoxGeometry(wallThick, H - wallThick, W - 2 * wallThick);
        items.push({ geo: endWallGeo, matIdx: 0, pos: [-L / 2 + endInset, -H / 2, 0] });
        items.push({ geo: endWallGeo, matIdx: 0, pos: [L / 2 - endInset, -H / 2, 0] });
        // Left end-wall EPDM rubber knockout grommets for incoming T1/T2 pipes (strictly inside [-L/2, L/2])
        const koGromOuter = new THREE.CylinderGeometry(0.0130, 0.0130, wallThick + 0.0022, 8);
        koGromOuter.rotateZ(Math.PI / 2);
        [[vZ_supply, vY_ret], [vZ_return, vY_sup]].forEach(([gz, gy]) => {
          items.push({ geo: koGromOuter, matIdx: 3, pos: [-L / 2 + endInset, gy, gz] });
        });

        [-1, 1].forEach(endSgn => {
          const ex = endSgn * (L / 2 - endInset / 2);
          [1, -1].forEach(zSgn => {
            items.push({ geo: new THREE.BoxGeometry(endInset, H - 0.004, 0.0015), matIdx: 1, pos: [ex, -H / 2, zSgn * (W / 2 - wallThick - 0.0008)] });
          });
        });

        // Front-head knockouts at -L/2
        const zFrontOut = W / 2 - 0.0004;
        const rectKoX = -L / 2 + 0.195;
        const rectKoY = -H * 0.56;
        items.push({ geo: new THREE.BoxGeometry(0.080, 0.034, 0.0006), matIdx: 3, pos: [rectKoX, rectKoY, zFrontOut] });
        items.push({ geo: new THREE.BoxGeometry(0.077, 0.031, 0.0006), matIdx: 0, pos: [rectKoX, rectKoY, zFrontOut] });

        const kx = -L / 2 + 0.122, ky = -H * 0.56, kr = 0.0110;
        items.push({ geo: new THREE.CylinderGeometry(kr, kr, 0.0005, 8), matIdx: 3, rot: [Math.PI / 2, 0, 0], pos: [kx, ky, zFrontOut] });
        items.push({ geo: new THREE.CylinderGeometry(kr - 0.0012, kr - 0.0012, 0.0006, 8), matIdx: 0, rot: [Math.PI / 2, 0, 0], pos: [kx, ky, zFrontOut] });

        // Interior resting ledge for grille (step down 18mm)
        const ledgeLongGeo = new THREE.BoxGeometry(L - 2 * wallThick, 0.0028, 0.009);
        items.push({ geo: ledgeLongGeo, matIdx: 1, pos: [0, -frameHeight, W / 2 - 0.0045] });
        items.push({ geo: ledgeLongGeo, matIdx: 1, pos: [0, -frameHeight, -W / 2 + 0.0045] });

        // Official Kampmann Rating Plate on inside back wall of Front Chamber
        items.push({ geo: new THREE.PlaneGeometry(0.064, 0.030), matIdx: 4, pos: [baffleX - 0.095, -H * 0.42, -W / 2 + wallThick + 0.0015] });

        return mergeSceneItemsToModGeo(items, H, 5);
      });

      // 2. FRAME & LEGS (role: 'bracket', partName: 'frame.legs')
      // Materials: [0: grlMat, 1: convTroughOuter, 2: convCasing, 3: convPipesCoated, 4: white, 5: galvanized, 6: stainless, 7: rubber, 8: slotDark]
      const frameLegsGeo = getSharedGeo(key + '_frame_legs', () => {
        const items = [];
        const fThick = 0.0026;

        // 45-degree mitered F-profile perimeter bars
        const frontShape = new THREE.Shape();
        frontShape.moveTo(-(L / 2 + frameLip), -frameLip / 2);
        frontShape.lineTo(+(L / 2 + frameLip), -frameLip / 2);
        frontShape.lineTo(+(L / 2), +frameLip / 2);
        frontShape.lineTo(-(L / 2), +frameLip / 2);
        frontShape.closePath();
        const fFrontGeo = new THREE.ExtrudeGeometry(frontShape, { depth: fThick, bevelEnabled: false });
        fFrontGeo.center();
        items.push({ geo: fFrontGeo, matIdx: 0, rot: [Math.PI / 2, 0, 0], pos: [0, fThick / 2, W / 2 + frameLip / 2 - 0.001] });

        const backShape = new THREE.Shape();
        backShape.moveTo(-(L / 2 + frameLip), +frameLip / 2);
        backShape.lineTo(+(L / 2 + frameLip), +frameLip / 2);
        backShape.lineTo(+(L / 2), -frameLip / 2);
        backShape.lineTo(-(L / 2), -frameLip / 2);
        backShape.closePath();
        const fBackGeo = new THREE.ExtrudeGeometry(backShape, { depth: fThick, bevelEnabled: false });
        fBackGeo.center();
        items.push({ geo: fBackGeo, matIdx: 0, rot: [Math.PI / 2, 0, 0], pos: [0, fThick / 2, -W / 2 - frameLip / 2 + 0.001] });

        const leftShape = new THREE.Shape();
        leftShape.moveTo(-frameLip / 2, -(W / 2 + frameLip));
        leftShape.lineTo(-frameLip / 2, +(W / 2 + frameLip));
        leftShape.lineTo(+frameLip / 2, +(W / 2));
        leftShape.lineTo(+frameLip / 2, -(W / 2));
        leftShape.closePath();
        const fLeftGeo = new THREE.ExtrudeGeometry(leftShape, { depth: fThick, bevelEnabled: false });
        fLeftGeo.center();
        items.push({ geo: fLeftGeo, matIdx: 0, rot: [Math.PI / 2, 0, 0], pos: [-L / 2 - frameLip / 2 + 0.001, fThick / 2, 0] });

        const rightShape = new THREE.Shape();
        rightShape.moveTo(+frameLip / 2, -(W / 2 + frameLip));
        rightShape.lineTo(+frameLip / 2, +(W / 2 + frameLip));
        rightShape.lineTo(-frameLip / 2, +(W / 2));
        rightShape.lineTo(-frameLip / 2, -(W / 2));
        rightShape.closePath();
        const fRightGeo = new THREE.ExtrudeGeometry(rightShape, { depth: fThick, bevelEnabled: false });
        fRightGeo.center();
        items.push({ geo: fRightGeo, matIdx: 0, rot: [Math.PI / 2, 0, 0], pos: [L / 2 + frameLip / 2 - 0.001, fThick / 2, 0] });

        const fApronLong = new THREE.BoxGeometry(L - 0.004, frameHeight, 0.002);
        items.push({ geo: fApronLong, matIdx: 0, pos: [0, -frameHeight / 2 + 0.001, W / 2 - 0.001] });
        items.push({ geo: fApronLong, matIdx: 0, pos: [0, -frameHeight / 2 + 0.001, -W / 2 + 0.001] });
        const fApronShort = new THREE.BoxGeometry(0.002, frameHeight, W - 0.004);
        items.push({ geo: fApronShort, matIdx: 0, pos: [-L / 2 + 0.001, -frameHeight / 2 + 0.001, 0] });
        items.push({ geo: fApronShort, matIdx: 0, pos: [L / 2 - 0.001, -frameHeight / 2 + 0.001, 0] });

        // Perimeter rubber acoustic isolation strip & cushion tape
        const pThick = 0.0022, pWidth = 0.005;
        const pLongGeo = new THREE.BoxGeometry(L + 2 * frameLip, pThick, pWidth);
        items.push({ geo: pLongGeo, matIdx: 7, pos: [0, -pThick / 2, W / 2 + frameLip - pWidth / 2] });
        items.push({ geo: pLongGeo, matIdx: 7, pos: [0, -pThick / 2, -W / 2 - frameLip + pWidth / 2] });

        // 6 Black M8 Threaded Spindles with White Nylon Foot Caps (Left, Center, Right)
        const spindlePositionsX = [-L / 2 + 0.016, 0.015, L / 2 - 0.016];
        const spBrkGeo = createCaplessBarGeo(0.024, 0.0035, 0.022, true);
        const spRodGeo = createCaplessBarGeo(0.0075, 0.048, 0.0075, true);
        const spCapGeo = createCaplessBarGeo(0.015, 0.009, 0.015, true);
        spindlePositionsX.forEach(sx => {
          [1, -1].forEach(dir => {
            const sz = dir * (W / 2 + 0.012);
            items.push({ geo: spBrkGeo, matIdx: 1, pos: [sx, -H + 0.0018, dir * (W / 2 + 0.008)] });
            items.push({ geo: spRodGeo, matIdx: 3, pos: [sx, -H + 0.002, sz] });
            items.push({ geo: spCapGeo, matIdx: 4, pos: [sx, -H - 0.022, sz] });
          });
        });

        // 4 Bright Galvanized Slotted L-Brackets with Black EPDM Rubber Boots
        const lBracketPositionsX = isQK ? [-L / 2 + 0.138, L / 2 - 0.255] : [-L / 2 + 0.265, L / 2 - 0.255];
        lBracketPositionsX.forEach(bx => {
          [1, -1].forEach(dir => {
            const bz = dir * (W / 2 + 0.002);
            const brkH = H * 0.68;
            const brkY = -H + brkH / 2 - 0.006;
            items.push({ geo: new THREE.BoxGeometry(0.026, brkH, 0.0025), matIdx: 5, pos: [bx, brkY, bz + dir * 0.0015] });
            items.push({ geo: new THREE.BoxGeometry(0.0065, brkH * 0.56, 0.0032), matIdx: 8, pos: [bx, brkY + 0.004, bz + dir * 0.0016] });
            items.push({ geo: new THREE.BoxGeometry(0.008, 0.008, 0.0035), matIdx: 6, pos: [bx, brkY + 0.012, bz + dir * 0.005] });
            items.push({ geo: new THREE.BoxGeometry(0.030, 0.009, 0.026), matIdx: 7, pos: [bx, -H - 0.011, bz + dir * 0.014] });
          });
        });

        return mergeSceneItemsToModGeo(items, H, 9);
      });

      // 3. HEAT EXCHANGER FINS, SADDLES & 7-HOLE PERFORATED BAFFLE PARTITION (role: 'body', partName: 'exchanger')
      // Materials: [0: anthracite, 1: convCasing, 2: convTroughOuter, 3: rubber, 4: slotDark]
      const exGeo = getSharedGeo(key + '_ex_' + detail, () => {
        const items = [];
        const numSaddles = hexLen > 1.4 ? 3 : 2;
        for (let s = 0; s < numSaddles; s++) {
          const sx = hexCenterX - hexLen / 2 + 0.090 + s * ((hexLen - 0.180) / Math.max(1, numSaddles - 1));
          items.push({ geo: new THREE.BoxGeometry(0.026, 0.011, hexWidth + 0.010), matIdx: 2, pos: [sx, -H + 0.007, hexZ] });
          items.push({ geo: new THREE.BoxGeometry(0.028, 0.0035, hexWidth + 0.012), matIdx: 3, pos: [sx, -H + 0.013, hexZ] });
        }

        // Solid dark inner shadow core inside the fin pack so floor is never see-through between fins
        items.push({ geo: new THREE.BoxGeometry(hexLen - 0.006, hexHeight * 0.72, hexWidth * 0.80), matIdx: 4, pos: [hexCenterX, hexY - 0.001, hexZ] });

        // 1:1 PowerKon lamella fin plates (dense double-sided corrugated plates, matching 3d_bolim/index.html)
        const singleFinGeo = createCaplessBarGeo(0.0018, hexHeight, hexWidth, true, true);
        const numVisiblePlates = detail === 'coarse' ? 32 : (detail === 'medium'
          ? Math.min(54, Math.max(36, Math.round(hexLen / 0.0165)))
          : Math.min(114, Math.max(76, Math.round(hexLen / 0.0079))));
        const plateStep = hexLen / numVisiblePlates;
        for (let p = 0; p < numVisiblePlates; p++) {
          const px = -hexLen / 2 + (p + 0.5) * plateStep;
          items.push({ geo: singleFinGeo, matIdx: (p % 2 === 0) ? 0 : 1, pos: [hexCenterX + px, hexY, hexZ] });
        }

        // Signature 7-Hole Perforated Baffle Partition at baffleX
        const bWallH = H - frameHeight - 0.006;
        items.push({ geo: new THREE.BoxGeometry(0.0022, bWallH, W - 2 * wallThick - 0.002), matIdx: 2, pos: [baffleX, -H + wallThick + bWallH / 2, 0] });

        const bridgeW = 0.024;
        const bridgeSpan = W - 2 * wallThick - 0.002;
        items.push({ geo: new THREE.BoxGeometry(bridgeW, 0.0024, bridgeSpan), matIdx: 2, pos: [baffleX, -frameHeight - 0.003, 0] });
        const numHoles = 7;
        const holeSpan = bridgeSpan * 0.82;
        const holeW = 0.0075;
        const holeL = Math.min(0.014, (holeSpan / numHoles) * 0.56);
        const holeGeo = new THREE.BoxGeometry(holeW, 0.0028, holeL);
        for (let h = 0; h < numHoles; h++) {
          const hz = -holeSpan / 2 + (h + 0.5) * (holeSpan / numHoles);
          items.push({ geo: holeGeo, matIdx: 4, pos: [baffleX, -frameHeight - 0.003, hz] });
        }

        return mergeSceneItemsToModGeo(items, H, 5);
      });

      // 4. HEAT EXCHANGER TUBES & 180-DEGREE RETURN U-BENDS (role: 'body', partName: 'exchanger.tubes')
      // Materials: [0: copper, 1: convTroughOuter]
      const tubesGeo = getSharedGeo(key + '_tubes', () => {
        const items = [];
        const pipeOffsets = [
          [-hexHeight * 0.24, -hexWidth * 0.26],
          [ hexHeight * 0.24, -hexWidth * 0.26],
          [-hexHeight * 0.24,  hexWidth * 0.26],
          [ hexHeight * 0.24,  hexWidth * 0.26]
        ];
        const tubeCyl = new THREE.CylinderGeometry(pipeR, pipeR, hexLen + 0.012, detail === 'medium' ? 8 : 10);
        tubeCyl.rotateZ(Math.PI / 2);
        pipeOffsets.forEach(([py, pz]) => {
          items.push({ geo: tubeCyl, matIdx: 0, pos: [hexCenterX + 0.006, hexY + py, hexZ + pz] });
        });
        items.push({ geo: new THREE.BoxGeometry(0.002, hexHeight + 0.006, hexWidth + 0.006), matIdx: 1, pos: [hexCenterX - hexLen / 2 + 0.001, hexY, hexZ] });
        items.push({ geo: new THREE.BoxGeometry(0.002, hexHeight + 0.006, hexWidth + 0.006), matIdx: 1, pos: [hexCenterX + hexLen / 2 + 0.001, hexY, hexZ] });
        const bendTorus = new THREE.TorusGeometry(hexHeight * 0.24, pipeR, detail === 'medium' ? 6 : 8, detail === 'medium' ? 10 : 12, Math.PI);
        [-hexWidth * 0.26, hexWidth * 0.26].forEach(bz => {
          items.push({ geo: bendTorus, matIdx: 0, rot: [0, Math.PI / 2, 0], pos: [hexCenterX + hexLen / 2 + 0.012, hexY, hexZ + bz] });
        });
        return mergeSceneItemsToModGeo(items, H, 2);
      });

      // 5. 24V EC TANGENTIAL FAN & KACONTROL 24V BOX (only when isQK === true)
      let fanGeo = null;
      let ctrlBoxGeo = null;
      const maxFanR_W = Math.min(0.023, Math.max(0.0145, (W - 0.036) * 0.125));
      const maxFanR_H = Math.min(0.023, Math.max(0.0140, (H - frameHeight - 0.024) * 0.42));
      const fanR = Math.min(maxFanR_W, maxFanR_H);
      const gFrameW = fanR * 2 + 0.006;
      const motorLen = 0.054;
      const motorW = gFrameW;
      const motorH = Math.min(fanR * 2 + 0.004, H - frameHeight - 0.018);
      const fanLen = hexLen - motorLen - 0.008;
      const motorPosX = hexCenterX - hexLen / 2 + motorLen / 2 + 0.002;
      const fanCenterX = hexCenterX + (motorLen + 0.008) / 2;
      const fanZ = W / 2 - roomMargin - gFrameW / 2;
      const fanY = -H + 0.013 + fanR;

      if (isQK) {
        // fanGeo (role: 'body', partName: 'fan_ec')
        // Materials: [0: convCasing, 1: stainless, 2: convFanBlade, 3: convPipesCoated, 4: convFanGuard]
        fanGeo = getSharedGeo(key + '_fan_ec', () => {
          const items = [];
          items.push({ geo: new THREE.BoxGeometry(fanLen, 0.002, gFrameW), matIdx: 0, pos: [fanCenterX, fanY - fanR, fanZ] });

          const divZ = (hexZ + hexWidth / 2 + fanZ - gFrameW / 2) / 2;
          items.push({ geo: new THREE.BoxGeometry(hexLen, hexHeight + 0.006, 0.002), matIdx: 0, pos: [hexCenterX, hexY, divZ] });

          // Rotor shaft, 8 blades, and stiffening discs
          const shaftCyl = new THREE.CylinderGeometry(0.0030, 0.0030, fanLen, 6);
          shaftCyl.rotateZ(Math.PI / 2);
          items.push({ geo: shaftCyl, matIdx: 1, pos: [fanCenterX, fanY, fanZ] });

          const numBlades = 8;
          const bladeDepth = Math.max(0.0048, fanR * 0.34);
          const bladeBox = new THREE.BoxGeometry(fanLen, 0.0011, bladeDepth);
          for (let b = 0; b < numBlades; b++) {
            const angle = b * (2 * Math.PI / numBlades);
            items.push({
              geo: bladeBox,
              matIdx: 2,
              rot: [angle + 0.38, 0, 0],
              pos: [fanCenterX, fanY + (fanR - 0.0025) * Math.sin(angle), fanZ + (fanR - 0.0025) * Math.cos(angle)]
            });
          }

          const numDiscs = Math.max(3, Math.min(7, Math.floor(fanLen / 0.160)));
          const discCyl = new THREE.CylinderGeometry(fanR - 0.001, fanR - 0.001, 0.0018, 10);
          discCyl.rotateZ(Math.PI / 2);
          for (let d = 0; d <= numDiscs; d++) {
            const dx = -fanLen / 2 + d * (fanLen / numDiscs);
            items.push({ geo: discCyl, matIdx: 2, pos: [fanCenterX + dx, fanY, fanZ] });
          }

          // Left-mounted 24V Brushless EC Motor Housing & top spec sticker
          items.push({ geo: new THREE.BoxGeometry(motorLen, motorH, motorW), matIdx: 3, pos: [motorPosX, fanY, fanZ] });
          items.push({ geo: new THREE.PlaneGeometry(0.030, Math.min(0.016, motorW * 0.55)), matIdx: 1, rot: [-Math.PI / 2, 0, 0], pos: [motorPosX, fanY + motorH / 2 + 0.0006, fanZ] });

          // 1:1 Slotted silver-grey finger-guard & diffuser grille
          const gFrameH = 0.0030;
          const gFrameL = fanLen;
          const gFrameY = fanY + fanR + 0.0025;
          [-gFrameW / 2 + 0.002, 0, gFrameW / 2 - 0.002].forEach((rz, idx) => {
            const railW = (idx === 1) ? 0.0020 : 0.0036;
            items.push({ geo: new THREE.BoxGeometry(gFrameL, gFrameH, railW), matIdx: 4, pos: [fanCenterX, gFrameY, fanZ + rz] });
          });

          const numLouvers = detail === 'coarse' ? 24 : Math.min(64, Math.max(32, Math.floor(gFrameL / 0.0135)));
          const louverStep = gFrameL / numLouvers;
          const louverBarGeo = create5FaceBarGeo(0.0024, 0.0024, gFrameW - 0.002);
          for (let lv = 0; lv <= numLouvers; lv++) {
            const lx = fanCenterX - gFrameL / 2 + lv * louverStep;
            items.push({ geo: louverBarGeo, matIdx: 4, pos: [lx, gFrameY + 0.0004, fanZ] });
          }

          return mergeSceneItemsToModGeo(items, H, 5);
        });

        // ctrlBoxGeo (role: 'body', partName: 'control_box' — 1:1 KaControl 24V Automation Box)
        // Materials:
        // [0: galvanized, 1: convWarningCover, 2: stainless, 3: convPipesCoated, 4: convCasing,
        //  5: convPsuLabel, 6: copper, 7: brass, 8: convPcb, 9: convCapBlue, 10: nickel,
        //  11: pilsaGreen, 12: convGreenLed, 13: convAmberLed, 14: white, 15: slotDark,
        //  16: convOrangeLever, 17: red, 18: rubber]
        ctrlBoxGeo = getSharedGeo(key + '_ctrl_box', () => {
          const items = [];
          const cbL = 0.124;
          const cbH = Math.min(0.044, Math.max(0.034, H - frameHeight - 0.028));
          const cbW = Math.min(0.132, W - 2 * wallThick - 0.018);
          const cbX = L / 2 - endInset - 0.008 - cbL / 2;
          const cbY = -H + 0.006 + cbH / 2;
          const cbZ = 0.000;

          // Galvanized enclosure base & walls
          items.push({ geo: new THREE.BoxGeometry(cbL, 0.0022, cbW), matIdx: 0, pos: [cbX, cbY - cbH / 2 + 0.0011, cbZ] });
          items.push({ geo: new THREE.BoxGeometry(cbL, cbH, 0.002), matIdx: 0, pos: [cbX, cbY, cbZ + cbW / 2] });
          items.push({ geo: new THREE.BoxGeometry(cbL, cbH, 0.002), matIdx: 0, pos: [cbX, cbY, cbZ - cbW / 2] });
          items.push({ geo: new THREE.BoxGeometry(0.002, cbH, cbW), matIdx: 0, pos: [cbX + cbL / 2, cbY, cbZ] });

          // Cutaway Galvanized Lid on RIGHT edge (+X) with Yellow Warning Triangle
          const lidL = 0.034;
          items.push({ geo: new THREE.BoxGeometry(lidL, 0.0022, cbW), matIdx: 1, pos: [cbX + cbL / 2 - lidL / 2, cbY + cbH / 2, cbZ] });

          // 230V AC -> 24V DC Encapsulated Transformer (PSU), cooling ribs, and silkscreen label
          const psuL = 0.052, psuH = Math.min(0.024, cbH - 0.010), psuW = Math.min(0.044, cbW * 0.38);
          const psuX = cbX - 0.008;
          const psuY = cbY - cbH / 2 + 0.003 + psuH / 2;
          const psuZ = cbZ - cbW / 2 + 0.005 + psuW / 2;
          items.push({ geo: new THREE.BoxGeometry(psuL, psuH, psuW), matIdx: 3, pos: [psuX, psuY, psuZ] });
          for (let r = 0; r < 2; r++) {
            items.push({ geo: new THREE.BoxGeometry(0.002, 0.0022, psuW - 0.004), matIdx: 4, pos: [psuX - psuL / 2 + 0.012 + r * 0.024, psuY + psuH / 2 + 0.001, psuZ] });
          }
          items.push({ geo: new THREE.PlaneGeometry(psuL * 0.86, psuW * 0.74), matIdx: 5, rot: [-Math.PI / 2, 0, 0], pos: [psuX, psuY + psuH / 2 + 0.0024, psuZ] });

          // Copper-wound Toroidal EMI Filter Choke Coil
          items.push({ geo: new THREE.TorusGeometry(0.0068, 0.0028, 4, 5), matIdx: 6, rot: [Math.PI / 2, 0, 0], pos: [psuX + psuL / 2 + 0.007, psuY - 0.002, psuZ] });

          // Emerald-Green KaControl Microprocessor PCB
          const pcbL = 0.060, pcbW = Math.min(0.052, cbW * 0.46), pcbH = 0.0024;
          const pcbX = cbX - 0.004;
          const pcbY = cbY - cbH / 2 + 0.007;
          const pcbZ = cbZ + cbW / 2 - 0.006 - pcbW / 2;
          items.push({ geo: new THREE.BoxGeometry(pcbL, pcbH, pcbW), matIdx: 8, pos: [pcbX, pcbY, pcbZ] });
          items.push({ geo: new THREE.BoxGeometry(0.016, 0.003, 0.016), matIdx: 3, pos: [pcbX - 0.002, pcbY + 0.0025, pcbZ + 0.002] });
          items.push({ geo: new THREE.BoxGeometry(0.009, 0.0025, 0.006), matIdx: 3, pos: [pcbX - 0.016, pcbY + 0.0022, pcbZ - 0.008] });

          // 3 Blue Electrolytic Capacitors
          [[0.016, -0.012, 0.0042, 0.011], [0.016, 0.000, 0.0042, 0.011], [0.016, 0.011, 0.0036, 0.009]].forEach(([cx, cz, cr, ch]) => {
            items.push({ geo: new THREE.CylinderGeometry(cr, cr, ch, 5), matIdx: 9, pos: [pcbX + cx, pcbY + ch / 2 + 0.001, pcbZ + cz] });
          });

          // Omron Relay Cube, Micro-Fuse, Green Motor Header, and Green/Amber Status LEDs
          items.push({ geo: new THREE.BoxGeometry(0.012, 0.010, 0.009), matIdx: 3, pos: [pcbX - 0.016, pcbY + 0.006, pcbZ + 0.010] });
          items.push({ geo: new THREE.BoxGeometry(0.012, 0.004, 0.004), matIdx: 2, pos: [pcbX + 0.002, pcbY + 0.0042, pcbZ - pcbW * 0.34] });
          items.push({ geo: new THREE.BoxGeometry(0.007, 0.006, 0.014), matIdx: 11, pos: [pcbX + pcbL / 2 - 0.006, pcbY + 0.004, pcbZ + 0.005] });
          items.push({ geo: new THREE.BoxGeometry(0.0032, 0.0032, 0.0032), matIdx: 12, pos: [pcbX - 0.005, pcbY + 0.0025, pcbZ + pcbW * 0.34] });
          items.push({ geo: new THREE.BoxGeometry(0.0032, 0.0032, 0.0032), matIdx: 13, pos: [pcbX + 0.002, pcbY + 0.0025, pcbZ + pcbW * 0.34] });

          // White 8-Port WAGO Terminal Strip along Left Edge (-X) with Orange Levers & 4 Wire Bundles
          const stripW = cbW - 0.012;
          items.push({ geo: new THREE.BoxGeometry(0.015, cbH - 0.008, stripW), matIdx: 14, pos: [cbX - cbL / 2 + 0.006, cbY - 0.002, cbZ] });
          const wireMatIdxs = [6, 9, 12, 17];
          for (let tp = 0; tp < 6; tp++) {
            const tz = cbZ - (stripW - 0.014) / 2 + tp * ((stripW - 0.014) / 5);
            items.push({ geo: new THREE.BoxGeometry(0.0055, 0.0028, 0.0038), matIdx: 16, pos: [cbX - cbL / 2 + 0.005, cbY + (cbH - 0.008) / 2, tz] });
            if (tp < 4) {
              const wCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(cbX - cbL / 2 - 0.001, cbY + 0.002, tz),
                new THREE.Vector3(cbX - cbL / 2 - 0.012, -H * 0.56, 0.008)
              ]);
              items.push({ geo: new THREE.TubeGeometry(wCurve, 2, 0.0014, 3, false), matIdx: wireMatIdxs[tp], pos: [0, 0, 0] });
            }
          }

          // EC Motor Braided Cable Harness passing to right chamber
          const grommetZ = fanZ;
          const grommetY = fanY - 0.004;
          const motorCableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(motorPosX + motorLen / 2, grommetY, grommetZ),
            new THREE.Vector3(hexCenterX + hexLen / 2 + 0.004, grommetY, grommetZ),
            new THREE.Vector3(cbX - cbL / 2 - 0.004, cbY - 0.004, pcbZ + 0.005),
            new THREE.Vector3(pcbX - pcbL / 2 + 0.006, pcbY + 0.005, pcbZ + 0.005)
          ]);
          items.push({ geo: new THREE.TubeGeometry(motorCableCurve, 3, 0.0024, 3, false), matIdx: 18, pos: [0, 0, 0] });

          // Protective Earth (PE) Brass Stud & Ground Wire
          const peX = cbX - 0.018, peY = -H + 0.022, peZ = -W / 2 + wallThick + 0.002;
          items.push({ geo: new THREE.CylinderGeometry(0.0030, 0.0030, 0.007, 5), matIdx: 7, rot: [Math.PI / 2, 0, 0], pos: [peX, peY, peZ + 0.003] });

          return mergeSceneItemsToModGeo(items, H, 19);
        });
      }

      // 6. FRONT HYDRAULIC EXCHANGER OUTLET: KONVEKTORDAN CHIQQAN MIS TRUBKA ICHKI REZBALI (role: 'fitting', partName: 'hydraulics')
      // Materials: [0: copper, 1: brass, 2: slotDark, 3: nickel, 4: rubber, 5: chrome, 6: convPipesCoated, 7: white]
      const hydGeo = getSharedGeo(key + '_hyd' + dTag, () => {
        const items = [];
        const gromGeo = new THREE.CylinderGeometry(cuPipeR + 0.0036, cuPipeR + 0.0036, 0.0052, 6, 1, true);
        gromGeo.rotateZ(Math.PI / 2);

        if (isQK) {
          // Internal header block behind baffleX + 2 bright copper S-curved manifold tubes straightening into horizontal stubs
          items.push({ geo: new THREE.BoxGeometry(0.010, hexHeight * 0.78, hexWidth * 0.78), matIdx: 6, pos: [baffleX + 0.006, hexY, hexZ] });
          const straightJoinX = baffleX - 0.022;
          const sCurveRet = new THREE.CatmullRomCurve3([
            new THREE.Vector3(baffleX + 0.006, hexY + hexHeight * 0.20, hexZ - hexWidth * 0.22),
            new THREE.Vector3(baffleX - 0.006, (hexY + hexHeight * 0.20 + vY_ret) * 0.5, (hexZ - hexWidth * 0.22 + vZ_supply) * 0.5),
            new THREE.Vector3(straightJoinX + 0.006, vY_ret, vZ_supply),
            new THREE.Vector3(straightJoinX, vY_ret, vZ_supply)
          ]);
          const sCurveSup = new THREE.CatmullRomCurve3([
            new THREE.Vector3(baffleX + 0.006, hexY - hexHeight * 0.20, hexZ + hexWidth * 0.22),
            new THREE.Vector3(baffleX - 0.006, (hexY - hexHeight * 0.20 + vY_sup) * 0.5, (hexZ + hexWidth * 0.22 + vZ_return) * 0.5),
            new THREE.Vector3(straightJoinX + 0.006, vY_sup, vZ_return),
            new THREE.Vector3(straightJoinX, vY_sup, vZ_return)
          ]);
          items.push({ geo: new THREE.TubeGeometry(sCurveRet, 6, cuPipeR, 6, false), matIdx: 0, pos: [0, 0, 0] });
          items.push({ geo: new THREE.TubeGeometry(sCurveSup, 6, cuPipeR, 6, false), matIdx: 0, pos: [0, 0, 0] });
          items.push({ geo: gromGeo, matIdx: 4, pos: [baffleX, (hexY + hexHeight * 0.20 + vY_ret) * 0.5, (hexZ - hexWidth * 0.22 + vZ_supply) * 0.5] });
          items.push({ geo: gromGeo, matIdx: 4, pos: [baffleX, (hexY - hexHeight * 0.20 + vY_sup) * 0.5, (hexZ + hexWidth * 0.22 + vZ_return) * 0.5] });

          const cuStubLen = (straightJoinX - cuSocketBackX) + 0.003;
          const cuStubGeo = new THREE.CylinderGeometry(cuPipeR, cuPipeR, cuStubLen, cuSegs, 1, true);
          cuStubGeo.rotateZ(Math.PI / 2);
          [[vZ_supply, vY_ret], [vZ_return, vY_sup]].forEach(([pz, vy]) => {
            items.push({ geo: cuStubGeo, matIdx: 0, pos: [(straightJoinX + cuSocketBackX) / 2 + 0.001, vy, pz] });
          });
        } else {
          // NK: straight bright copper tubes emerging directly through EPDM grommets on baffleX
          const cuLen = (baffleX + 0.010) - cuSocketBackX;
          const hPipeGeo = new THREE.CylinderGeometry(cuPipeR, cuPipeR, cuLen, cuSegs, 1, true);
          hPipeGeo.rotateZ(Math.PI / 2);
          [[vZ_supply, vY_ret], [vZ_return, vY_sup]].forEach(([pz, vy]) => {
            items.push({ geo: hPipeGeo, matIdx: 0, pos: [(baffleX + 0.010 + cuSocketBackX) / 2, vy, pz] });
            items.push({ geo: gromGeo, matIdx: 4, pos: [baffleX - 0.0005, vy, pz] });
          });
        }

        // Anti-twist support bracket & rubber cushions around the two copper tubes + top Mayevskiy air-bleed valve
        const brkX = baffleX - 0.026;
        items.push({ geo: new THREE.BoxGeometry(0.0028, 0.040, Math.abs(vZ_return - vZ_supply) + 0.028), matIdx: 6, pos: [brkX, vY_pipes, (vZ_supply + vZ_return) / 2] });
        const cushGeo = new THREE.CylinderGeometry(cuPipeR + 0.0020, cuPipeR + 0.0020, 0.0055, 6, 1, true);
        cushGeo.rotateZ(Math.PI / 2);
        [[vZ_supply, vY_ret], [vZ_return, vY_sup]].forEach(([pz, vy]) => {
          items.push({ geo: cushGeo, matIdx: 4, pos: [brkX, vy, pz] });
        });
        // Vertical copper bleed tee + hexagonal chrome/white Mayevskiy air-vent on window-side copper header (1:1 Photo 3)
        items.push({ geo: new THREE.CylinderGeometry(0.0048, 0.0048, 0.014, 6, 1, true), matIdx: 0, pos: [brkX, vY_ret + 0.010, vZ_supply] });
        items.push({ geo: new THREE.CylinderGeometry(0.0080, 0.0080, 0.0055, 6), matIdx: 1, pos: [brkX, vY_ret + 0.018, vZ_supply] });
        items.push({ geo: new THREE.CylinderGeometry(0.0076, 0.0076, 0.0042, 6, 1, true), matIdx: 3, pos: [brkX, vY_ret + 0.0225, vZ_supply] });
        items.push({ geo: new THREE.CylinderGeometry(0.0064, 0.0064, 0.0026, 6), matIdx: 7, pos: [brkX, vY_ret + 0.0258, vZ_supply] });
        items.push({ geo: new THREE.CylinderGeometry(0.0030, 0.0030, 0.0022, 6), matIdx: 5, pos: [brkX, vY_ret + 0.0276, vZ_supply] });

        // Brazed 6-sided Golden Brass Female-Threaded Socket (ichki rezbali vtulka SW 24 ВР G 1/2") on BOTH copper tubes
        // NOTE: CylinderGeometry(rAtMinusX, rAtPlusX, len, ...).rotateZ(Math.PI/2) places radiusTop at -X and radiusBottom at +X!
        const brazeFilletGeo = new THREE.CylinderGeometry(0.0104, cuPipeR + 0.0003, 0.0022, cuSegs, 1, true);
        brazeFilletGeo.rotateZ(Math.PI / 2);
        const cuStepLen = (cuSocketBackX - cuSocketStepX) + 0.0008;
        const cuStepGeo = new THREE.CylinderGeometry(0.0104, 0.0104, cuStepLen, cuSegs, 1, true);
        cuStepGeo.rotateZ(Math.PI / 2);

        const femBevLen = 0.0014;
        const femHexR = 0.0142;
        const femBevL = new THREE.CylinderGeometry(0.0129, femHexR, femBevLen, 6);
        femBevL.rotateZ(Math.PI / 2);
        femBevL.rotateX(Math.PI / 6);
        const femMidLen = (cuSocketStepX - cuSocketFaceX) - 2 * femBevLen;
        const femHexMid = new THREE.CylinderGeometry(femHexR, femHexR, femMidLen, 6, 1, true);
        femHexMid.rotateZ(Math.PI / 2);
        femHexMid.rotateX(Math.PI / 6);
        const femBevR = new THREE.CylinderGeometry(femHexR, 0.0126, femBevLen, 6);
        femBevR.rotateZ(Math.PI / 2);
        femBevR.rotateX(Math.PI / 6);
        const femMouthCollar = new THREE.CylinderGeometry(0.0110, 0.0111, 0.0009, cuSegs);
        femMouthCollar.rotateZ(Math.PI / 2);
        const femBoreGeo = (normConnMode === 'factory') ? new THREE.CylinderGeometry(0.0102, 0.0102, 0.0014, cuSegs) : null;
        if (femBoreGeo) femBoreGeo.rotateZ(Math.PI / 2);

        [[vZ_supply, vY_ret], [vZ_return, vY_sup]].forEach(([pz, vy]) => {
          items.push({ geo: brazeFilletGeo, matIdx: 5, pos: [cuSocketBackX + 0.0011, vy, pz] });
          items.push({ geo: cuStepGeo, matIdx: 1, pos: [(cuSocketBackX + cuSocketStepX) / 2 - 0.0002, vy, pz] });
          items.push({ geo: femBevL, matIdx: 1, pos: [cuSocketFaceX + femBevLen / 2, vy, pz] });
          items.push({ geo: femHexMid, matIdx: 1, pos: [(cuSocketFaceX + cuSocketStepX) / 2, vy, pz] });
          items.push({ geo: femBevR, matIdx: 1, pos: [cuSocketStepX - femBevLen / 2, vy, pz] });
          items.push({ geo: femMouthCollar, matIdx: 1, pos: [cuSocketFaceX - 0.0003, vy, pz] });
          if (femBoreGeo) items.push({ geo: femBoreGeo, matIdx: 2, pos: [cuSocketFaceX - 0.0003, vy, pz] });
        });

        return mergeSceneItemsToModGeo(items, H, 8);
      });

      // CAD helpers for watertight 6-sided lathe-chamfered hex nuts & 60-deg external V-threads along X
      // (After .rotateZ(Math.PI/2): radiusTop sits at -X [left], radiusBottom sits at +X [right])
      const addHexNutX = (items, matIdx, xLeft, xRight, rCorner, bevLen, rLeftSmall, rRightSmall, vy, pz) => {
        const gL = new THREE.CylinderGeometry(rLeftSmall, rCorner, bevLen, 6);
        gL.rotateZ(Math.PI / 2);
        gL.rotateX(Math.PI / 6);
        const midLen = Math.max(0.001, (xRight - xLeft) - 2 * bevLen);
        const gM = new THREE.CylinderGeometry(rCorner, rCorner, midLen, 6, 1, true);
        gM.rotateZ(Math.PI / 2);
        gM.rotateX(Math.PI / 6);
        const gR = new THREE.CylinderGeometry(rCorner, rRightSmall, bevLen, 6);
        gR.rotateZ(Math.PI / 2);
        gR.rotateX(Math.PI / 6);
        items.push({ geo: gL, matIdx, pos: [xLeft + bevLen / 2, vy, pz] });
        items.push({ geo: gM, matIdx, pos: [(xLeft + xRight) / 2, vy, pz] });
        items.push({ geo: gR, matIdx, pos: [xRight - bevLen / 2, vy, pz] });
      };

      const addExternalThreadsX = (items, matIdx, xStart, xEnd, rRoot, rCrest, pitch, vy, pz) => {
        const coreLen = (xEnd - xStart) + 0.0038;
        const coreGeo = new THREE.CylinderGeometry(rRoot, rRoot, coreLen, cuSegs, 1, true);
        coreGeo.rotateZ(Math.PI / 2);
        items.push({ geo: coreGeo, matIdx, pos: [(xStart + xEnd) / 2, vy, pz] });

        const halfP = pitch * 0.5;
        const flankL = new THREE.CylinderGeometry(rRoot, rCrest, halfP, cuSegs, 1, true);
        flankL.rotateZ(Math.PI / 2);
        const flankR = new THREE.CylinderGeometry(rCrest, rRoot, halfP, cuSegs, 1, true);
        flankR.rotateZ(Math.PI / 2);
        for (let tx = xStart + halfP; tx <= xEnd - halfP + 1e-6; tx += pitch) {
          items.push({ geo: flankL, matIdx, pos: [tx - halfP * 0.5, vy, pz] });
          items.push({ geo: flankR, matIdx, pos: [tx + halfP * 0.5, vy, pz] });
        }
      };

      // 7. STRAIGHT IN-LINE VALVES (KRAN + INTEGRAL NIKEL RAKKOR): 100% Unified Satin-Nickel Body, Union Neck, SW 27 Rakkor Nut & R 1/2" Tailpiece
      // Materials: [0: nickel, 1: brass (unused -> 0 brass triangles!), 2: rubber, 3: slotDark, 4: chrome, 5: black]
      const buildStraightConvValveGeo = (pz, vy, vMode) => {
        const items = [];
        // +X Integral Satin-Nickel Rakkor Tailpiece / Sgon (НР R 1/2", matIdx: 0 = nickel) screwing coaxially into cuSocketFaceX
        const spudShoulder = new THREE.CylinderGeometry(0.0115, 0.0110, 0.0014, cuSegs, 1, true);
        spudShoulder.rotateZ(Math.PI / 2);
        items.push({ geo: spudShoulder, matIdx: 0, pos: [valveUnionEndX + 0.0007, vy, pz] });

        addExternalThreadsX(items, 0, valveUnionEndX + 0.0012, cuSocketFaceX + 0.0006, 0.0097, 0.0109, 0.00135, vy, pz);

        // +X Captive Satin-Nickel Rakkor Union Nut (SW 27, matIdx: 0 = nickel) — integral factory part of the HERZ valve
        addHexNutX(items, 0, valveUnionBackX, valveUnionEndX, 0.0155, 0.0016, 0.0139, 0.0136, vy, pz);

        // Integral Valve-to-Rakkor Union Neck & Machined Union Collar (smoothly stepping from valve barrel r=0.0112 -> captive nut)
        const flareLen = (valveUnionBackX - valveBodyRightX) + 0.0008;
        const flareNeckGeo = new THREE.CylinderGeometry(0.0112, 0.0119, flareLen, cuSegs, 1, true);
        flareNeckGeo.rotateZ(Math.PI / 2);
        items.push({ geo: flareNeckGeo, matIdx: 0, pos: [(valveUnionBackX + valveBodyRightX) / 2, vy, pz] });

        const uCollarL = new THREE.CylinderGeometry(0.0116, 0.0122, 0.0009, cuSegs, 1, true);
        uCollarL.rotateZ(Math.PI / 2);
        const uCollarR = new THREE.CylinderGeometry(0.0122, 0.0118, 0.0009, cuSegs, 1, true);
        uCollarR.rotateZ(Math.PI / 2);
        items.push({ geo: uCollarL, matIdx: 0, pos: [valveUnionBackX - 0.0019, vy, pz] });
        items.push({ geo: uCollarR, matIdx: 0, pos: [valveUnionBackX - 0.0010, vy, pz] });

        // Center Forged Satin-Nickel Straight Valve Barrel + Smooth Forged Center Saddle
        const bodyLen = (valveBodyRightX - valveBodyLeftX) + 0.0012;
        const bodyMainGeo = new THREE.CylinderGeometry(0.0112, 0.0112, bodyLen, cuSegs, 1, true);
        bodyMainGeo.rotateZ(Math.PI / 2);
        items.push({ geo: bodyMainGeo, matIdx: 0, pos: [valveCenterX, vy, pz] });

        const hubTapL = new THREE.CylinderGeometry(0.0112, 0.0122, 0.0020, cuSegs, 1, true);
        hubTapL.rotateZ(Math.PI / 2);
        const hubMid = new THREE.CylinderGeometry(0.0122, 0.0122, 0.0110, cuSegs, 1, true);
        hubMid.rotateZ(Math.PI / 2);
        const hubTapR = new THREE.CylinderGeometry(0.0122, 0.0112, 0.0020, cuSegs, 1, true);
        hubTapR.rotateZ(Math.PI / 2);
        items.push({ geo: hubTapL, matIdx: 0, pos: [valveCenterX - 0.0065, vy, pz] });
        items.push({ geo: hubMid, matIdx: 0, pos: [valveCenterX, vy, pz] });
        items.push({ geo: hubTapR, matIdx: 0, pos: [valveCenterX + 0.0065, vy, pz] });

        // -X 6-Sided Satin-Nickel Female-Threaded Inlet Boss (SW 26 ВР G 1/2")
        addHexNutX(items, 0, valveInletFaceX, valveBodyLeftX, 0.0146, 0.0015, 0.0130, 0.0131, vy, pz);

        if (vMode === 'lockshield') {
          // Return: Straight HERZ RL-5 Obratka Kran (Vertical Bonnet + Multi-Faceted Black Cap pointing UP +Y)
          items.push({ geo: new THREE.CylinderGeometry(0.0108, 0.0114, 0.012, cuSegs, 1, true), matIdx: 0, pos: [valveCenterX, vy + 0.011, pz] });
          items.push({ geo: new THREE.CylinderGeometry(0.0092, 0.0114, 0.014, 6), matIdx: 5, pos: [valveCenterX, vy + 0.022, pz] });
          // Side HERZ Heart Logo on RL-5 body
          const heartGeo = new THREE.ExtrudeGeometry(createHerzHeartShape(), {
            depth: 0.0010, curveSegments: 1, bevelEnabled: false
          });
          heartGeo.rotateZ(Math.PI);
          items.push({ geo: heartGeo, matIdx: 4, pos: [valveCenterX, vy + 0.0015, pz + 0.0118] });
        } else if (vMode === 'preset') {
          // Luchevoy Supply: Straight Forged Kran with 6-Sided Chrome/Nickel Presetting Cap (1:1 Photo 3)
          items.push({ geo: new THREE.CylinderGeometry(0.0108, 0.0114, 0.011, cuSegs, 1, true), matIdx: 0, pos: [valveCenterX, vy + 0.0105, pz] });
          items.push({ geo: new THREE.CylinderGeometry(0.0124, 0.0124, 0.0095, 6), matIdx: 4, pos: [valveCenterX, vy + 0.0190, pz] });
          const heartGeo = new THREE.ExtrudeGeometry(createHerzHeartShape(), {
            depth: 0.0010, curveSegments: 1, bevelEnabled: false
          });
          heartGeo.rotateZ(Math.PI);
          items.push({ geo: heartGeo, matIdx: 4, pos: [valveCenterX, vy + 0.0015, pz + 0.0118] });
        } else {
          // 2-Quvurli Supply: 1:1 HERZ TS-90 Podacha Kran Closed Forged T-Branch + M28x1.5 Neck + Top 3D HERZ Heart Boss
          const tBranchGeo = new THREE.CylinderGeometry(0.0114, 0.0118, 0.012, cuSegs);
          tBranchGeo.rotateX(Math.PI / 2);
          items.push({ geo: tBranchGeo, matIdx: 0, pos: [valveCenterX, vy, pz + 0.006] });

          const m28NeckGeo = new THREE.CylinderGeometry(0.0110, 0.0114, 0.009, cuSegs);
          m28NeckGeo.rotateX(Math.PI / 2);
          items.push({ geo: m28NeckGeo, matIdx: 0, pos: [valveCenterX, vy, pz + 0.015] });

          items.push({ geo: new THREE.CylinderGeometry(0.0046, 0.0054, 0.0020, cuSegs), matIdx: 0, pos: [valveCenterX, vy + 0.0118, pz] });
          const topHeartGeo = new THREE.ExtrudeGeometry(createHerzHeartShape(), {
            depth: 0.0009, curveSegments: 1, bevelEnabled: false
          });
          topHeartGeo.rotateX(-Math.PI / 2);
          items.push({ geo: topHeartGeo, matIdx: 4, pos: [valveCenterX, vy + 0.0128, pz + 0.0015] });
        }

        return mergeSceneItemsToModGeo(items, H, 6);
      };

      // 7B. TASHQI REZBALI ADAPTOR (Male-Threaded Brass Transition Adapter НР G 1/2" + SW 24 Hex + Press Sleeve)
      // Materials: [0: brass, 1: stainless, 2: chrome, 3: white, 4: slotDark]
      const buildMaleThreadAdapterGeo = (pz, vy) => {
        const items = [];
        const isLuch = (normConnMode === 'luchevoy');
        // +X External Male Thread (tashqi rezba НР G 1/2") screwing coaxially into valveInletFaceX
        addExternalThreadsX(items, 0, adapterHexRightX + 0.0002, valveInletFaceX + 0.0006, 0.0097, 0.0109, 0.00135, vy, pz);

        // Middle 6-Sided Golden Brass Wrench Shoulder (SW 24) with crisp 6-sided front/rear lathe chamfers
        addHexNutX(items, 0, adapterHexLeftX, adapterHexRightX, 0.0142, 0.0014, 0.0130, 0.0128, vy, pz);

        // -X Brass Collar Step + Inspection Window + Brushed Stainless Press-Sleeve receiving incoming T1/T2 pipe
        const stepEndX = adapterHexLeftX - 0.0035;
        const stepR = isLuch ? 0.0106 : 0.0111;
        const adStepGeo = new THREE.CylinderGeometry(stepR, stepR, 0.0038, cuSegs, 1, true);
        adStepGeo.rotateZ(Math.PI / 2);
        items.push({ geo: adStepGeo, matIdx: 0, pos: [(adapterHexLeftX + stepEndX) / 2, vy, pz] });

        const winR = isLuch ? 0.0102 : 0.0108;
        const winGeo = new THREE.CylinderGeometry(winR, winR, 0.0014, cuSegs, 1, true);
        winGeo.rotateZ(Math.PI / 2);
        items.push({ geo: winGeo, matIdx: 4, pos: [stepEndX - 0.0007, vy, pz] });

        const sleeveStartX = stepEndX - 0.0014;
        const sleeveLen = sleeveStartX - adapterEndX;
        const sleeveR = isLuch ? 0.0105 : 0.0120;
        const sleeveGeo = new THREE.CylinderGeometry(sleeveR, sleeveR, sleeveLen, cuSegs);
        sleeveGeo.rotateZ(Math.PI / 2);
        items.push({ geo: sleeveGeo, matIdx: 1, pos: [(sleeveStartX + adapterEndX) / 2, vy, pz] });

        const crimpGeo = new THREE.CylinderGeometry(sleeveR + 0.0006, sleeveR + 0.0006, 0.0016, cuSegs, 1, true);
        crimpGeo.rotateZ(Math.PI / 2);
        items.push({ geo: crimpGeo, matIdx: 2, pos: [sleeveStartX - sleeveLen * 0.32, vy, pz] });
        items.push({ geo: crimpGeo, matIdx: 2, pos: [sleeveStartX - sleeveLen * 0.72, vy, pz] });

        const pipeBoreR = isLuch ? 0.0086 : 0.0102;
        const pipeBoreGeo = new THREE.CylinderGeometry(pipeBoreR, pipeBoreR, 0.0014, 6);
        pipeBoreGeo.rotateZ(Math.PI / 2);
        items.push({ geo: pipeBoreGeo, matIdx: 4, pos: [adapterEndX + 0.0007, vy, pz] });

        return mergeSceneItemsToModGeo(items, H, 5);
      };

      const valveReturnGeo = (normConnMode !== 'factory')
        ? getSharedGeo(key + '_valve_ret' + dTag, () => buildStraightConvValveGeo(vZ_supply, vY_ret, 'lockshield'))
        : null;
      const valveSupplyGeo = (normConnMode !== 'factory')
        ? getSharedGeo(key + '_valve_sup' + dTag, () => buildStraightConvValveGeo(vZ_return, vY_sup, normConnMode === 'twopipe' ? 'thermo' : 'preset'))
        : null;
      const adapterReturnGeo = (normConnMode !== 'factory')
        ? getSharedGeo(key + '_adap_ret' + dTag, () => buildMaleThreadAdapterGeo(vZ_supply, vY_ret))
        : null;
      const adapterSupplyGeo = (normConnMode !== 'factory')
        ? getSharedGeo(key + '_adap_sup' + dTag, () => buildMaleThreadAdapterGeo(vZ_return, vY_sup))
        : null;
      const maxHeadScaleW = (W / 2 - vZ_return - 0.014) / 0.088;
      const maxHeadScaleH = (H - frameHeight - (vY_sup + H) - 0.002) / 0.021;
      const headScale = Math.min(0.84, Math.max(0.56, Math.min(maxHeadScaleW, maxHeadScaleH)));
      const convHeadPos = (normConnMode === 'twopipe')
        ? [valveCenterX, -(vZ_return + 0.006), vY_sup + H]
        : null;

      // 8. GRILLE (grlGeo: role 'body' inside [0, H]; grlRollGeo: role 'accessory' for 180-deg C-roll above floor level)
      // Materials: [0: grlMat, 1: convSpringCoil, 2: nickel]
      const buildGrilleGeos = () => {
        const flatItems = [];
        const rollItems = [];
        if (gStyle === 'linear') {
          const barCount = Math.max(6, Math.floor((W - 0.020) / 0.014));
          const barPitch = (W - 0.024) / Math.max(1, barCount - 1);
          const isHalfLin = (gMode === 'half');
          const linLeftX = isHalfLin ? (-L / 2 + Math.max(0.380, L * 0.36)) : (-L / 2 + 0.006);
          const linRightX = L / 2 - 0.006;
          const barLen = Math.max(0.20, linRightX - linLeftX);
          const barCenterX = (linLeftX + linRightX) / 2;
          const barGeo = create5FaceBarGeo(barLen, 0.016, 0.0045);
          for (let b = 0; b < barCount; b++) {
            const bz = -W / 2 + 0.012 + b * barPitch;
            flatItems.push({ geo: barGeo, matIdx: 0, pos: [barCenterX, -0.008, bz] });
          }
          const numCombs = Math.max(1, Math.floor(barLen / 0.220));
          const combGeo = create5FaceBarGeo(0.006, 0.012, W - 0.010);
          for (let c = 0; c <= numCombs; c++) {
            const cx = linLeftX + 0.040 + c * ((barLen - 0.080) / Math.max(1, numCombs));
            flatItems.push({ geo: combGeo, matIdx: 2, pos: [cx, -0.009, 0] });
          }
        } else {
          // 1:1 Kampmann Double-T (I-beam) Roll-Up Grille (6.2 x 16.5 mm, 8.2 mm gap -> 14.4 mm exact pitch)
          const slatW = 0.0062;
          const slatWebW = 0.0026;
          const slatH = 0.0165;
          const flH = 0.0032;
          const slatSpan = W - 0.008;
          const slatGap = 0.0082;
          const slatPitch = slatW + slatGap;
          const flatSlatGeo = createCaplessBarGeo(slatW, slatH, slatSpan, true);
          const springZOffsets = [-slatSpan * 0.34, slatSpan * 0.34];

          if (gMode !== 'half') {
            const spanRatio = (gMode === 'open') ? 0.32 : 1.0;
            const availL = (L - 0.012) * spanRatio;
            const maxSlats = (detail === 'coarse') ? 32 : (detail === 'medium' ? 80 : 220);
            const totalSlats = Math.min(maxSlats, Math.max(6, Math.floor(availL / slatPitch)));
            const effPitch = (totalSlats >= maxSlats) ? (availL / Math.max(1, totalSlats)) : slatPitch;
            const firstX = (gMode === 'open')
              ? (-L / 2 + 0.010)
              : (-((totalSlats - 1) * effPitch) / 2);
            const lastX = firstX + (totalSlats - 1) * effPitch;
            for (let s = 0; s < totalSlats; s++) {
              const sx = firstX + s * effPitch;
              flatItems.push({ geo: flatSlatGeo, matIdx: 0, pos: [sx, -slatH / 2, 0] });
            }
            const rodLen = Math.max(0.02, lastX - firstX + slatW + 0.004);
            const rodGeo = createSpringRodGeo(0.0038, rodLen, 6);
            const ferruleGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 6);
            ferruleGeo.rotateZ(Math.PI / 2);
            springZOffsets.forEach(sz => {
              flatItems.push({ geo: rodGeo, matIdx: 1, pos: [(firstX + lastX) / 2, -slatH / 2, sz] });
              flatItems.push({ geo: ferruleGeo, matIdx: 2, pos: [firstX - slatW / 2 - 0.002, -slatH / 2, sz] });
              flatItems.push({ geo: ferruleGeo, matIdx: 2, pos: [lastX + slatW / 2 + 0.002, -slatH / 2, sz] });
            });
          } else {
            // Half mode: flat bottom slats on right half + 180-deg C-curve rolled back on top
            const rollSlatGeo = createIBeamSlatGeo(slatW, slatWebW, slatH, flH, slatSpan);
            const rightmostSlatX = (L / 2 - 0.008) - slatW / 2;
            const X_split = -L / 2 + Math.max(0.380, L * 0.36);
            const flatSpan = Math.max(0.10, rightmostSlatX - X_split);
            const maxFlat = (detail === 'coarse') ? 26 : (detail === 'medium' ? 50 : 140);
            const numFlat = Math.min(maxFlat, Math.max(4, Math.floor(flatSpan / slatPitch)));
            const effPitch = (numFlat >= maxFlat) ? (flatSpan / Math.max(1, numFlat - 1)) : slatPitch;
            const actualRollX = rightmostSlatX - (numFlat - 1) * effPitch;

            for (let i = 0; i < numFlat; i++) {
              const sx = rightmostSlatX - i * effPitch;
              flatItems.push({ geo: flatSlatGeo, matIdx: 0, pos: [sx, -slatH / 2, 0] });
            }
            const flatRodLen = Math.max(0.02, rightmostSlatX - actualRollX);
            const flatRodGeo = createSpringRodGeo(0.0038, flatRodLen, 6);
            springZOffsets.forEach(sz => {
              flatItems.push({ geo: flatRodGeo, matIdx: 1, pos: [(rightmostSlatX + actualRollX) / 2, -slatH / 2, sz] });
            });

            const R_curve = 0.032;
            const curveSlats = 8;
            for (let c = 0; c < curveSlats; c++) {
              const theta = ((c + 0.5) / curveSlats) * Math.PI;
              const sx = actualRollX - R_curve * Math.sin(theta);
              const sy = -slatH / 2 + R_curve * (1 - Math.cos(theta));
              rollItems.push({ geo: rollSlatGeo, matIdx: 0, rot: [0, 0, -theta], pos: [sx, sy, 0] });
            }

            const topSlats = Math.min(20, Math.floor(numFlat * 0.65));
            const topY = -slatH / 2 + 2 * R_curve;
            for (let t = 0; t < topSlats; t++) {
              const sx = actualRollX + t * effPitch;
              rollItems.push({ geo: rollSlatGeo, matIdx: 0, pos: [sx, topY, 0] });
            }

            const topEndSlatX = actualRollX + (topSlats - 1) * effPitch;
            const topRodLen = Math.max(0.02, topEndSlatX - actualRollX);
            const topRodGeo = createSpringRodGeo(0.0038, topRodLen, 6);
            const ferruleGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 6);
            ferruleGeo.rotateZ(Math.PI / 2);
            springZOffsets.forEach(sz => {
              rollItems.push({ geo: topRodGeo, matIdx: 1, pos: [(actualRollX + topEndSlatX) / 2, topY, sz] });
              const springPathPts = [
                new THREE.Vector3(rightmostSlatX + slatW / 2 + 0.003, -slatH / 2, sz),
                new THREE.Vector3(actualRollX, -slatH / 2, sz)
              ];
              for (let a = 1; a <= 6; a++) {
                const ang = (a / 6) * Math.PI;
                springPathPts.push(new THREE.Vector3(
                  actualRollX - R_curve * Math.sin(ang),
                  -slatH / 2 + R_curve * (1 - Math.cos(ang)),
                  sz
                ));
              }
              springPathPts.push(new THREE.Vector3(topEndSlatX + slatW / 2 + 0.005, topY, sz));
              const springCurve = new THREE.CatmullRomCurve3(springPathPts);
              rollItems.push({ geo: new THREE.TubeGeometry(springCurve, 8, 0.0032, 5, false), matIdx: 1, pos: [0, 0, 0] });
              rollItems.push({ geo: ferruleGeo, matIdx: 2, pos: [topEndSlatX + slatW / 2 + 0.003, topY, sz] });
              flatItems.push({ geo: ferruleGeo, matIdx: 2, pos: [rightmostSlatX + slatW / 2 + 0.003, -slatH / 2, sz] });
            });
          }
        }
        return {
          flatGeo: mergeSceneItemsToModGeo(flatItems, H, 3),
          rollGeo: rollItems.length > 0 ? mergeSceneItemsToModGeo(rollItems, H, 3) : null
        };
      };

      const grlGeo = getSharedGeo(key + '_grl_' + detail, () => buildGrilleGeos().flatGeo);
      const grlRollGeo = (gMode === 'half' && gStyle !== 'linear')
        ? getSharedGeo(key + '_grl_roll', () => buildGrilleGeos().rollGeo)
        : null;

      return {
        casingGeo,
        grlGeo,
        grlRollGeo,
        exGeo,
        tubesGeo,
        frameLegsGeo,
        hydGeo,
        valveReturnGeo,
        valveSupplyGeo,
        adapterReturnGeo,
        adapterSupplyGeo,
        convHeadPos,
        headScale,
        fanGeo,
        ctrlBoxGeo,
        connSupplyPos: [connPortX, -vZ_return, vY_sup + H],
        connReturnPos: [connPortX, -vZ_supply, vY_ret + H]
      };
    }

    // --- RADIATOR BUILDER ---
    function buildRadiator(cfg) {
      const rawFam = cfg.family || 'panel';
      const family = rawFam === 'sectional' ? 'section' : (rawFam === 'tubular' ? 'vertical' : rawFam);
      const detail = cfg.detail || 'fine';
      const rawConn = cfg.connection || (family === 'vertical' ? 'diagonal' : 'bottomVK');
      const conn = rawConn === 'bottom' ? 'bottomVK' : rawConn;
      let valvesType = cfg.valves || (conn === 'bottomVK' ? 'hblock' : 'ts90+rl5');
      if (valvesType === 'ts90_rl5') valvesType = 'ts90+rl5';
      const mount = cfg.mount || 'floor';
      const isWall = mount === 'wall';
      const hasHead = cfg.head !== undefined ? cfg.head : true;

      const dm = radDims(cfg);
      const ports = radPortsLocal(cfg);
      const connectors = [];

      const grp = new THREE.Group();
      grp.name = 'Radiator_' + family;
      currentBuildingGroup = grp;

      const L = dm.L;
      const H = dm.H;
      const D = dm.D;
      const hL = L / 2;
      const radColKey = String(cfg.color || (cfg.size && cfg.size.color) || 'white').toLowerCase();
      const bodyMat = radColKey === 'anthracite' ? activeMaterials.anthracite
        : (radColKey === 'black' ? activeMaterials.black
        : (radColKey === 'chrome' ? activeMaterials.chrome
        : (radColKey === 'silver' ? activeMaterials.nickel
        : (radColKey === 'bronze' ? activeMaterials.bronze
        : (radColKey === 'wood' ? activeMaterials.wood : activeMaterials.radiatorWhite)))));

      // Helper: attach 4 corner futorkas (for section/vertical), Mayevsky bleed valve, and blanking plug (1:1 with createProceduralFutorka in 3d_bolim/index.html)
      const attachCornerHardware = (topZ, botZ, famMode) => {
        const leftX = -L / 2;
        const rightX = L / 2;
        const isSecFam = famMode === 'section' || famMode === false;
        const isVertFam = famMode === 'vertical';
        const isPanelFam = famMode === 'panel' || famMode === true;

        if (isSecFam) {
          // 1:1 Authentic Remkomplekt Futorkas at 4 corners (createProceduralFutorka in 3d_bolim/index.html)
          const futGeo = getSharedGeo('futorka_sec_1to1_v3', () => {
            const gWhite = [], gSil = [], gNkl = [];
            // 1. Silicone / Paronite Sealing Gasket (r = 0.0210, thick = 0.0020) at -0.0010
            appendCylX(gSil, 0.0210, 0.0020, -0.0010, 0, 0, 28);
            // 2. SW 32 Hexagonal Collar (White RAL 9016 powder-coated enamel, hexR = 0.0185, thick = 0.0075) at -0.00575
            const hexR = (0.032 / 2) / Math.cos(Math.PI / 6);
            appendCylX(gWhite, hexR, 0.0075, -0.00575, 0, 0, 6);
            // Beveled entry chamfer on front face of hex collar
            const chamf = new THREE.CylinderGeometry(0.0145, 0.0175, 0.0015, 24);
            appendGeo(gWhite, chamf, { rz: Math.PI / 2, tx: -0.01025 });
            // 3. 1/2" Female Threaded Internal Bore (nickel, r = 0.0105)
            appendCylX(gNkl, 0.0105, 0.0080, -0.0070, 0, 0, 20);
            return posGroupsToGeo([gWhite, gSil, gNkl]);
          });
          const futMats = [
            bodyMat,
            activeMaterials.silicone,
            activeMaterials.nickel
          ];
          const addFutorka = (x, z, isRight, name) => {
            const f = new THREE.Mesh(futGeo, futMats);
            f.position.set(x, 0, z);
            if (isRight) f.rotation.z = Math.PI;
            attachMesh(grp, f, 'fitting', name);
          };
          addFutorka(leftX, topZ, false, 'futorka.top.l');
          addFutorka(leftX, botZ, false, 'futorka.bot.l');
          addFutorka(rightX, topZ, true, 'futorka.top.r');
          addFutorka(rightX, botZ, true, 'futorka.bot.r');
        } else if (isVertFam) {
          // 1:1 Vertical Collector Embossed Circular Hub Collars + Silicone Seals (no hex futorkas or brass spigots)
          const vCollarGeo = getSharedGeo('futorka_vert_1to1_v3', () => {
            const gWhite = [], gSil = [], gNkl = [];
            appendCylX(gWhite, 0.0175, 0.0035, -0.00175, 0, 0, 24);
            const chamf = new THREE.CylinderGeometry(0.0125, 0.0175, 0.0015, 24);
            appendGeo(gWhite, chamf, { rz: Math.PI / 2, tx: -0.00425 });
            appendCylX(gSil, 0.0145, 0.0012, -0.0010, 0, 0, 24);
            appendCylX(gNkl, 0.0105, 0.0040, -0.0030, 0, 0, 20);
            return posGroupsToGeo([gWhite, gSil, gNkl]);
          });
          const vCollarMats = [
            bodyMat,
            activeMaterials.silicone,
            activeMaterials.nickel
          ];
          const addVCollar = (x, z, isRight, name) => {
            const f = new THREE.Mesh(vCollarGeo, vCollarMats);
            f.position.set(x, 0, z);
            if (isRight) f.rotation.z = Math.PI;
            attachMesh(grp, f, 'fitting', name);
          };
          addVCollar(leftX, topZ, false, 'futorka.top.l');
          addVCollar(leftX, botZ, false, 'futorka.bot.l');
          addVCollar(rightX, topZ, true, 'futorka.top.r');
          addVCollar(rightX, botZ, true, 'futorka.bot.r');
        }

        // Mayevsky air vent (1:1 addMayevsky in 3d_bolim/index.html)
        const mayGeo = getSharedGeo('mayevsky_multi_v3', () => {
          const gNkl = [], gWht = [], gBrs = [], gDark = [], gSil = [];
          const baseMay = parsedGeometries['mayevsky_valve.obj'];
          if (baseMay) {
            appendGeo(gNkl, baseMay, {});
          }
          appendCylX(gNkl, 0.0127, 0.0065, 0.0045, 0, 0, 6);
          appendCylX(gSil, 0.0120, 0.0020, 0.0010, 0, 0, 20);
          appendCylX(gWht, 0.0098, 0.0065, 0.0108, 0, 0, 20);
          appendCylZ(gWht, 0.0020, 0.0020, 0.0045, 0.0108, -0.002, -0.0105, 10);
          appendCylX(gBrs, 0.0045, 0.0032, 0.0148, 0, 0, 16);
          appendBox(gDark, 0.0015, 0.0076, 0.0014, 0.0160, 0, 0);
          return posGroupsToGeo([gNkl, gWht, gBrs, gDark, gSil]);
        });
        const accOff = isSecFam ? 0.010 : (isVertFam ? 0.004 : 0.002);
        const isBot2 = (conn === 'bottom2' || conn === 'saddle');
        const mvRight = (conn === 'side' || conn === 'diagonal' || isBot2);
        const mvX = mvRight ? (rightX + accOff) : (leftX - accOff);
        const mv = new THREE.Mesh(mayGeo, [
          activeMaterials.nickel,
          activeMaterials.white,
          activeMaterials.brass,
          activeMaterials.slotDark,
          activeMaterials.silicone
        ]);
        mv.position.set(mvX, 0, topZ);
        if (!mvRight) mv.rotation.z = Math.PI;
        attachMesh(grp, mv, 'accessory', 'mayevsky');

        // Blanking plug at unused corner (Top-Left for bottom2/saddle, Bottom-Left for diagonal/bottomVK, Bottom-Right for side)
        const plugGeo = parsedGeometries['radiator_plug.obj'] || getSharedGeo('plug_multi_v3', () => {
          const gNkl = [], gSil = [];
          appendCylX(gNkl, 0.01386, 0.0070, 0.0048, 0, 0, 6);
          const dome = new THREE.CylinderGeometry(0.0095, 0.0118, 0.0024, 18);
          appendGeo(gNkl, dome, { rz: -Math.PI / 2, tx: 0.0092 });
          appendCylX(gSil, 0.0120, 0.0020, 0.0010, 0, 0, 20);
          return posGroupsToGeo([gNkl, gSil]);
        });
        const plugRight = (conn === 'side');
        const plugX = plugRight ? (rightX + accOff) : (leftX - accOff);
        const plugZ = isBot2 ? topZ : botZ;
        const plugMat = parsedGeometries['radiator_plug.obj'] ? activeMaterials.nickel : [activeMaterials.nickel, activeMaterials.silicone];
        const plug = new THREE.Mesh(plugGeo, plugMat);
        plug.position.set(plugX, 0, plugZ);
        if (!plugRight) plug.rotation.z = Math.PI;
        attachMesh(grp, plug, 'accessory', 'plug');

        // For bottomVK (Nijniy 50mm H-Block), both bottom-left and bottom-right lateral ports have blanking plugs (1:1 with 3d_bolim/index.html line 8735)
        if (conn === 'bottomVK') {
          const plugR = new THREE.Mesh(plugGeo, plugMat);
          plugR.position.set(rightX + accOff, 0, botZ);
          attachMesh(grp, plugR, 'accessory', 'plug');
        }
      };

      // 1. BUILD BODY & FAMILY-SPECIFIC MOUNTING / HARDWARE
      let convCGeos = null;
      if (detail === 'coarse') {
        const boxGeo = trackObjGeo(new THREE.BoxGeometry(L, D, H), grp);
        const box = new THREE.Mesh(boxGeo, bodyMat);
        box.position.set(0, 0, H / 2);
        attachMesh(grp, box, 'body', 'body');
      } else if (family === 'section') {
        const s = cfg.size || {};
        const h = s.h || (s.H === 570 || s.H === 572 ? 500 : s.H) || 500;
        const nSec = Math.max(1, s.sections || 8);
        const secW = 0.080;
        const startX = -L / 2 + secW / 2;
        const topZ = 0.040 + dm.cd;
        const botZ = 0.040;

        const secGeo = getSectionGeometry(h, detail);
        const secInst = new THREE.InstancedMesh(secGeo, bodyMat, nSec);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < nSec; i++) {
          dummy.position.set(startX + i * secW, 0, 0);
          dummy.updateMatrix();
          secInst.setMatrixAt(i, dummy.matrix);
        }
        secInst.instanceMatrix.needsUpdate = true;
        attachMesh(grp, secInst, 'body', 'section');

        // Inter-section EPDM gaskets (1:1 with 3d_bolim/index.html line 6837: CylinderGeometry(0.021, 0.021, 0.002, 24))
        const gskGeo = getSharedGeo('section_gasket_ring_v3', () => {
          const g = new THREE.CylinderGeometry(0.0210, 0.0210, 0.0020, 24);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const nJoints = Math.max(0, nSec - 1);
        const totalGaskets = nJoints * 2;
        if (totalGaskets > 0) {
          const gskInst = new THREE.InstancedMesh(gskGeo, activeMaterials.rubber, totalGaskets);
          let gIdx = 0;
          for (let i = 0; i < nJoints; i++) {
            const jx = -L / 2 + (i + 1) * secW;
            dummy.position.set(jx, 0, topZ);
            dummy.updateMatrix();
            gskInst.setMatrixAt(gIdx++, dummy.matrix);
            dummy.position.set(jx, 0, botZ);
            dummy.updateMatrix();
            gskInst.setMatrixAt(gIdx++, dummy.matrix);
          }
          gskInst.instanceMatrix.needsUpdate = true;
          attachMesh(grp, gskInst, 'fitting', 'gasket.section');
        }

        // Corner futorkas, Mayevsky air bleed valve, and blanking plug
        attachCornerHardware(topZ, botZ, 'section');

        // Rear steel anchor wall brackets (radiator_wall_bracket.obj: 2 in medium, 3 in fine)
        const brkGeo = parsedGeometries['radiator_wall_bracket.obj'];
        if (brkGeo && nSec >= 2) {
          const bOffX = Math.min(secW * 2, (L / 2) * 0.65);
          const brkCoords = [
            [-L / 2 + bOffX, 0.088, topZ - 0.020],
            [ L / 2 - bOffX, 0.088, topZ - 0.020]
          ];
          if (detail === 'fine') {
            brkCoords.push([0, 0.088, botZ - 0.020]);
          }
          brkCoords.forEach((bp, idx) => {
            const bm = new THREE.Mesh(brkGeo, bodyMat);
            bm.position.set(bp[0], bp[1], bp[2]);
            attachMesh(grp, bm, 'bracket', 'bracket.wall.' + (idx + 1));
          });
        }
      } else if (family === 'panel') {
        const pGeos = getPanel22Geometries(L, H, D, detail);
        const fPanel = new THREE.Mesh(pGeos.frontGeo, bodyMat);
        attachMesh(grp, fPanel, 'body', 'panel.front');

        const bPanel = new THREE.Mesh(pGeos.backGeo, bodyMat);
        attachMesh(grp, bPanel, 'body', 'panel.back');

        const fins = new THREE.Mesh(pGeos.finGeo, activeMaterials.galvanized);
        attachMesh(grp, fins, 'body', 'fins');

        const grille = new THREE.Mesh(pGeos.grlGeo, bodyMat);
        attachMesh(grp, grille, 'body', 'grille');

        if (pGeos.grlSlotsGeo) {
          const grlSlots = new THREE.Mesh(pGeos.grlSlotsGeo, activeMaterials.slotDark);
          attachMesh(grp, grlSlots, 'body', 'grille.slots');
        }

        const coverL = new THREE.Mesh(pGeos.coverLGeo, bodyMat);
        attachMesh(grp, coverL, 'body', 'cover.left');

        const coverR = new THREE.Mesh(pGeos.coverRGeo, bodyMat);
        attachMesh(grp, coverR, 'body', 'cover.right');

        if (pGeos.bossGeo) {
          const bosses = new THREE.Mesh(pGeos.bossGeo, [
            bodyMat,
            activeMaterials.chrome,
            activeMaterials.silicone
          ]);
          attachMesh(grp, bosses, 'fitting', 'panel.boss');
        }

        // Mayevsky bleed valve & blanking plug at G 1/2" side ports (no external 1" sectional futorkas on panel)
        const topZ = 0.040 + dm.cd;
        const botZ = 0.040;
        attachCornerHardware(topZ, botZ, 'panel');

        // 1:1 Monclac L-Bracket & Rear Welded U-Lugs
        const monclacGeo = getSharedGeo('panel_monclac_v2_' + Math.round(H * 1000) + '_' + Math.round(L * 1000), () => {
          const gWhtLug = [], gGalv = [], gSlot = [], gNkl = [], gPom = [];
          const bxOff = Math.max(0.08, L / 2 - 0.12);
          const brkH = Math.max(0.18, H - 0.110);
          const yRear = D / 2;
          const yWall = 0.088;
          const depthSpan = Math.max(0.016, yWall - yRear);
          const zTopLug = H - 0.085;
          const zBotLug = 0.085;

          for (const bx of [-bxOff, bxOff]) {
            // 1. Rear welded white U-lugs on back panel (basePlate + 2 side cheeks + outer bridge bar)
            for (const lz of [zTopLug, zBotLug]) {
              appendBox(gWhtLug, 0.032, 0.0025, 0.050, bx, yRear + 0.0012, lz);
              appendBox(gWhtLug, 0.003, 0.014, 0.044, bx - 0.011, yRear + 0.008, lz);
              appendBox(gWhtLug, 0.003, 0.014, 0.044, bx + 0.011, yRear + 0.008, lz);
              appendBox(gWhtLug, 0.025, 0.0035, 0.044, bx, yRear + 0.0145, lz);
            }
            // 2. Galvanized steel wall plate + vertical stiffening upright flange + top/bottom J-cradle arms
            appendBox(gGalv, 0.036, 0.0035, brkH, bx, yWall - 0.0018, H / 2);
            appendBox(gGalv, 0.0035, 0.022, brkH - 0.012, bx - 0.012, yWall - 0.012, H / 2);
            appendBox(gGalv, 0.018, depthSpan, 0.022, bx, yRear + depthSpan / 2, zTopLug - 0.006);
            appendBox(gGalv, 0.018, depthSpan, 0.022, bx, yRear + depthSpan / 2, zBotLug - 0.006);

            // 3. Dark keyhole & obround mounting slots on wall plate
            appendBox(gSlot, 0.009, 0.004, 0.024, bx + 0.004, yWall - 0.0018, H / 2 + brkH * 0.22);
            appendBox(gSlot, 0.009, 0.004, 0.024, bx + 0.004, yWall - 0.0018, H / 2 - brkH * 0.22);

            // 4. Nickel M8 flat washers + SW10 hex bolt heads securing bracket to wall
            for (const bz of [zTopLug - 0.035, zBotLug + 0.035]) {
              appendCylY(gNkl, 0.0095, 0.0020, bx + 0.004, yWall - 0.0045, bz, 16);
              appendCylY(gNkl, 0.0068, 0.0055, bx + 0.004, yWall - 0.0075, bz, 6);
            }

            // 5. White POM plastic anti-vibration saddle clips on top & bottom J-cradles
            appendBox(gPom, 0.020, 0.014, 0.016, bx, yRear + 0.014, zTopLug - 0.004);
            appendBox(gPom, 0.020, 0.014, 0.016, bx, yRear + 0.014, zBotLug - 0.004);
          }
          return posGroupsToGeo([gWhtLug, gGalv, gSlot, gNkl, gPom]);
        });
        const monclac = new THREE.Mesh(monclacGeo, [
          bodyMat,
          activeMaterials.galvanized,
          activeMaterials.slotDark,
          activeMaterials.nickel,
          activeMaterials.white
        ]);
        attachMesh(grp, monclac, 'bracket', 'bracket.wall');
      } else if (family === 'vertical') {
        const el = (cfg.size && (cfg.size.el || cfg.size.sections)) || 8;
        const isT3 = Boolean(cfg.size && (cfg.size.series === 'T3' || (!cfg.size.series && cfg.size.tubes === 3)));
        const numRows = 3; // Always render 3 columns (front, middle, rear) as in createSolidVerticalRadiatorMesh
        const rowOff = isT3 ? 0.0375 : 0.020;
        const tubeR = 0.0125;
        const hdrR = 0.018;
        const hdrZBot = 0.0335;
        const hdrZTop = H - 0.0335;
        const elbowEndZ = 0.068;

        const hdrGeo = getSharedGeo('vertical_hdr_v3_' + Math.round(L * 1000) + '_' + detail, () => {
          const pos = [];
          const segs = detail === 'medium' ? 14 : 24;
          appendCylX(pos, hdrR, L, 0, 0, 0, segs);
          const seamTorus = new THREE.TorusGeometry(hdrR + 0.0005, 0.0012, 8, segs);
          const nSecV = Math.max(1, Math.round(L / 0.045));
          for (let i = 1; i < nSecV; i++) {
            const sx = -L / 2 + i * 0.045;
            appendGeo(pos, seamTorus, { ry: Math.PI / 2, tx: sx });
          }
          return posToGeo(pos);
        });

        const botHdr = new THREE.Mesh(hdrGeo, bodyMat);
        botHdr.position.set(0, 0, hdrZBot);
        attachMesh(grp, botHdr, 'body', 'header.bottom');

        const topHdr = new THREE.Mesh(hdrGeo, bodyMat);
        topHdr.position.set(0, 0, hdrZTop);
        attachMesh(grp, topHdr, 'body', 'header.top');

        const tubeLen = H - 2 * elbowEndZ;
        const tubeGeo = getSharedGeo('vertical_tube_v3_' + Math.round(tubeLen * 1000) + '_' + detail, () => {
          const g = new THREE.CylinderGeometry(tubeR, tubeR, tubeLen, detail === 'medium' ? 14 : 24);
          g.rotateX(Math.PI / 2);
          return g;
        });

        const totalTubes = el * numRows;
        const tubeInst = new THREE.InstancedMesh(tubeGeo, bodyMat, totalTubes);
        const dummy = new THREE.Object3D();
        const pitchX = 0.045;
        const startX = -L / 2 + pitchX / 2;
        let tIdx = 0;
        for (let i = 0; i < el; i++) {
          const cx = startX + i * pitchX;
          for (let r = 0; r < numRows; r++) {
            const cy = (r - 1) * rowOff;
            dummy.position.set(cx, cy, H / 2);
            dummy.updateMatrix();
            tubeInst.setMatrixAt(tIdx++, dummy.matrix);
          }
        }
        tubeInst.instanceMatrix.needsUpdate = true;
        attachMesh(grp, tubeInst, 'body', 'tube');

        // 1:1 Swept Column Heads (FrontElbowCurve & RearElbowCurve from createSolidVerticalRadiatorMesh in 3d_bolim/index.html)
        const crownGeo = getSharedGeo('vertical_crown_v3_' + (isT3 ? 'T3' : 'T2') + '_' + Math.round(H * 1000) + '_' + detail, () => {
          const pos = [];
          const rSegs = detail === 'fine' ? 18 : 12;
          const tSegs = detail === 'fine' ? 20 : 12;

          class FrontRearElbowCurve extends THREE.Curve {
            constructor(yStart, zStart, zEnd, sgnZ) {
              super();
              this.yStart = yStart;
              this.zStart = zStart;
              this.zEnd = zEnd;
              this.sgnZ = sgnZ;
            }
            getPoint(t, optionalTarget) {
              const pt = optionalTarget || new THREE.Vector3();
              const angle = t * (Math.PI / 2);
              const cy = this.yStart * (1 - Math.pow(1 - Math.cos(angle), 0.88));
              const dz = Math.abs(this.zEnd - this.zStart);
              const cz = this.zStart + this.sgnZ * Math.sin(angle) * dz;
              return pt.set(0, cy, Math.max(0.001, Math.min(H - 0.001, cz)));
            }
          }

          const addCurvedHead = (isTop) => {
            const zHdr = isTop ? hdrZTop : hdrZBot;
            const zCol = isTop ? (H - elbowEndZ) : elbowEndZ;
            const zTip = isTop ? (H - tubeR) : tubeR;
            const sgnZ = isTop ? 1 : -1;

            // Middle column head (r = 0, cy = 0) + hemispherical dome cap at zTip (so total height is strictly [0, H])
            const midLen = Math.abs(zTip - zCol);
            appendCylZ(pos, tubeR, tubeR, midLen, 0, 0, (zCol + zTip) / 2, rSegs);
            const domeCap = new THREE.SphereGeometry(tubeR, rSegs, 10);
            appendGeo(pos, domeCap, { tz: zTip });
            // Transverse collector bridge pipe
            appendCylY(pos, 0.0155, rowOff * 1.45, 0, 0, zHdr, rSegs);

            for (const cy of [-rowOff, rowOff]) {
              const curve = new FrontRearElbowCurve(cy, zCol, zTip, sgnZ);
              const tubeElbow = new THREE.TubeGeometry(curve, tSegs, tubeR, rSegs, false);
              appendGeo(pos, tubeElbow, {});
            }
          };
          addCurvedHead(false);
          addCurvedHead(true);
          return posToGeo(pos);
        });

        const crownInst = new THREE.InstancedMesh(crownGeo, bodyMat, el);
        for (let i = 0; i < el; i++) {
          dummy.position.set(startX + i * pitchX, 0, 0);
          dummy.updateMatrix();
          crownInst.setMatrixAt(i, dummy.matrix);
        }
        crownInst.instanceMatrix.needsUpdate = true;
        attachMesh(grp, crownInst, 'body', 'elbow');

        // Corner hub collars, Mayevsky bleed valve & blanking plug at collector centers
        attachCornerHardware(hdrZTop, hdrZBot, 'vertical');

        // 1:1 Wall Clamp Brackets (createSolidVerticalRadiatorMesh lines 4555-4594: chrome steel arm + white clamping plate)
        const irsapBrkGeo = getSharedGeo('vertical_irsap_bracket_v3_' + (isT3 ? 'T3' : 'T2'), () => {
          const pos = [];
          const rearTubeY = rowOff;
          const wallY = 0.088;
          const stemLen = Math.max(0.020, wallY - rearTubeY);
          appendBox(pos, 0.036, 0.004, 0.058, 0, wallY - 0.002, 0);
          appendCylY(pos, 0.009, stemLen, 0, rearTubeY + stemLen / 2, 0, 16);
          return posToGeo(pos);
        });
        const irsapClampGeo = getSharedGeo('vertical_irsap_clamp_v3_' + (isT3 ? 'T3' : 'T2'), () => {
          const pos = [];
          const rearTubeY = rowOff;
          appendBox(pos, 0.028, 0.016, 0.038, 0, rearTubeY + 0.004, 0);
          appendCylZ(pos, tubeR + 0.0025, tubeR + 0.0025, 0.020, 0, rearTubeY, 0, 16);
          return posToGeo(pos);
        });
        const brkInst = new THREE.InstancedMesh(irsapBrkGeo, activeMaterials.chrome, 4);
        const clampInst = new THREE.InstancedMesh(irsapClampGeo, bodyMat, 4);
        const bxOff = Math.max(0.0225, L / 2 - pitchX * 2);
        const bzBot = Math.min(0.240, H * 0.2);
        const bzTop = Math.max(H - 0.240, H * 0.8);
        const bPts = [[-bxOff, bzBot], [bxOff, bzBot], [-bxOff, bzTop], [bxOff, bzTop]];
        bPts.forEach((bp, idx) => {
          dummy.position.set(bp[0], 0, bp[1]);
          dummy.updateMatrix();
          brkInst.setMatrixAt(idx, dummy.matrix);
          clampInst.setMatrixAt(idx, dummy.matrix);
        });
        brkInst.instanceMatrix.needsUpdate = true;
        clampInst.instanceMatrix.needsUpdate = true;
        attachMesh(grp, brkInst, 'bracket', 'bracket.irsap');
        attachMesh(grp, clampInst, 'bracket', 'bracket.irsap.clamp');
      } else if (family === 'convector') {
        const s = cfg.size || {};
        const explicitType = String(cfg.convType || cfg.type || s.convType || s.model || '').toUpperCase();
        const isQK = explicitType ? (explicitType !== 'NK') : true;
        const convConnType = cfg.connType || s.connType || 'twopipe';
        const cGeos = getConvectorGeometries(L, D, H, detail, {
          grilleStyle: cfg.grilleStyle || s.grilleStyle || 'rollup',
          grilleMode: cfg.grilleMode || s.grilleMode || 'closed',
          connType: convConnType,
          isQK
        });
        convCGeos = cGeos;

        const colKey = String(cfg.color || s.color || 'silver').toLowerCase();
        const grlMat = colKey === 'wood' ? activeMaterials.wood
          : (colKey === 'bronze' ? activeMaterials.bronze
          : (colKey === 'anthracite' ? activeMaterials.anthracite
          : (colKey === 'black' ? activeMaterials.black : (activeMaterials.convSilverGrille || activeMaterials.nickel))));

        const casingMats = [
          activeMaterials.convTroughOuter,
          activeMaterials.convCasing,
          activeMaterials.stainless,
          activeMaterials.slotDark,
          activeMaterials.convRatingPlate
        ];
        const casing = new THREE.Mesh(cGeos.casingGeo, casingMats);
        attachMesh(grp, casing, 'body', 'casing');

        const grlMats = [grlMat, activeMaterials.convSpringCoil, activeMaterials.nickel];
        const grille = new THREE.Mesh(cGeos.grlGeo, grlMats);
        attachMesh(grp, grille, 'body', 'grille');

        if (cGeos.grlRollGeo) {
          const grilleRoll = new THREE.Mesh(cGeos.grlRollGeo, grlMats);
          attachMesh(grp, grilleRoll, 'accessory', 'grille.roll');
        }

        const exMats = [
          activeMaterials.convFinA || activeMaterials.anthracite,
          activeMaterials.convFinB || activeMaterials.convCasing,
          activeMaterials.convTroughOuter,
          activeMaterials.rubber,
          activeMaterials.slotDark
        ];
        const hex = new THREE.Mesh(cGeos.exGeo, exMats);
        attachMesh(grp, hex, 'body', 'exchanger');

        if (cGeos.tubesGeo) {
          const tubesMats = [activeMaterials.copper, activeMaterials.convTroughOuter];
          const tubes = new THREE.Mesh(cGeos.tubesGeo, tubesMats);
          attachMesh(grp, tubes, 'body', 'exchanger.tubes');
        }
        if (cGeos.frameLegsGeo && !cfg.noFrameLegs) {
          const frameMats = [
            grlMat,
            activeMaterials.convTroughOuter,
            activeMaterials.convCasing,
            activeMaterials.convPipesCoated,
            activeMaterials.white,
            activeMaterials.galvanized,
            activeMaterials.stainless,
            activeMaterials.rubber,
            activeMaterials.slotDark
          ];
          const frameLegs = new THREE.Mesh(cGeos.frameLegsGeo, frameMats);
          attachMesh(grp, frameLegs, 'bracket', 'frame.legs');
        }
        if (cGeos.hydGeo) {
          const hydMats = [
            activeMaterials.copper,
            activeMaterials.brass,
            activeMaterials.slotDark,
            activeMaterials.nickel,
            activeMaterials.rubber,
            activeMaterials.chrome,
            activeMaterials.convPipesCoated,
            activeMaterials.white
          ];
          const hyd = new THREE.Mesh(cGeos.hydGeo, hydMats);
          attachMesh(grp, hyd, 'fitting', 'hydraulics');
        }
        if (cGeos.valveReturnGeo) {
          const vMats = [
            activeMaterials.nickel,
            activeMaterials.brass,
            activeMaterials.rubber,
            activeMaterials.slotDark,
            activeMaterials.chrome,
            activeMaterials.black
          ];
          const vRet = new THREE.Mesh(cGeos.valveReturnGeo, vMats);
          attachMesh(grp, vRet, 'valve', 'valve.return');
        }
        if (cGeos.valveSupplyGeo) {
          const vMats = [
            activeMaterials.nickel,
            activeMaterials.brass,
            activeMaterials.rubber,
            activeMaterials.slotDark,
            activeMaterials.chrome,
            activeMaterials.black
          ];
          const vSup = new THREE.Mesh(cGeos.valveSupplyGeo, vMats);
          attachMesh(grp, vSup, 'valve', 'valve.supply');
        }
        if (cGeos.adapterReturnGeo) {
          const aMats = [
            activeMaterials.brass,
            activeMaterials.stainless,
            activeMaterials.chrome,
            activeMaterials.white,
            activeMaterials.slotDark
          ];
          const aRet = new THREE.Mesh(cGeos.adapterReturnGeo, aMats);
          attachMesh(grp, aRet, 'fitting', 'adapter.return');
        }
        if (cGeos.adapterSupplyGeo) {
          const aMats = [
            activeMaterials.brass,
            activeMaterials.stainless,
            activeMaterials.chrome,
            activeMaterials.white,
            activeMaterials.slotDark
          ];
          const aSup = new THREE.Mesh(cGeos.adapterSupplyGeo, aMats);
          attachMesh(grp, aSup, 'fitting', 'adapter.supply');
        }
        if (cGeos.fanGeo) {
          const fanMats = [
            activeMaterials.convCasing,
            activeMaterials.stainless,
            activeMaterials.convFanBlade,
            activeMaterials.convPipesCoated,
            activeMaterials.convFanGuard
          ];
          const fan = new THREE.Mesh(cGeos.fanGeo, fanMats);
          attachMesh(grp, fan, 'body', 'fan_ec');
        }
        if (cGeos.ctrlBoxGeo) {
          const ctrlMats = [
            activeMaterials.galvanized,
            activeMaterials.convWarningCover,
            activeMaterials.stainless,
            activeMaterials.convPipesCoated,
            activeMaterials.convCasing,
            activeMaterials.convPsuLabel,
            activeMaterials.copper,
            activeMaterials.brass,
            activeMaterials.convPcb,
            activeMaterials.convCapBlue,
            activeMaterials.nickel,
            activeMaterials.pilsaGreen,
            activeMaterials.convGreenLed,
            activeMaterials.convAmberLed,
            activeMaterials.white,
            activeMaterials.slotDark,
            activeMaterials.convOrangeLever,
            activeMaterials.red,
            activeMaterials.rubber
          ];
          const cbox = new THREE.Mesh(cGeos.ctrlBoxGeo, ctrlMats);
          attachMesh(grp, cbox, 'body', 'control_box');
        }
      } else if (family === 'towel') {
        // Towel rail
        const postR = 0.014;
        const postGeo = getSharedGeo('towel_post_' + H, () => {
          const g = new THREE.CylinderGeometry(postR, postR, H, 10);
          g.rotateX(Math.PI / 2);
          g.translate(0, 0, H / 2);
          return g;
        });

        const postL = new THREE.Mesh(postGeo, activeMaterials.radiatorWhite);
        postL.position.set(-L / 2 + postR, 0, 0);
        attachMesh(grp, postL, 'body', 'post.l');

        const postRMesh = new THREE.Mesh(postGeo, activeMaterials.radiatorWhite);
        postRMesh.position.set(L / 2 - postR, 0, 0);
        attachMesh(grp, postRMesh, 'body', 'post.r');

        const barLen = L - 2 * postR;
        const barGeo = getSharedGeo('towel_bar_' + Math.round(barLen * 1000), () => {
          const g = new THREE.CylinderGeometry(0.010, 0.010, barLen, 8);
          g.rotateZ(Math.PI / 2);
          return g;
        });

        const nBars = Math.max(3, Math.floor((H - 0.16) / 0.10) + 1);
        const rungInst = new THREE.InstancedMesh(barGeo, activeMaterials.radiatorWhite, nBars);
        const dummy = new THREE.Object3D();
        for (let b = 0; b < nBars; b++) {
          const bZ = 0.080 + b * ((H - 0.160) / (nBars - 1));
          dummy.position.set(0, 0, bZ);
          dummy.updateMatrix();
          rungInst.setMatrixAt(b, dummy.matrix);
        }
        rungInst.instanceMatrix.needsUpdate = true;
        attachMesh(grp, rungInst, 'body', 'rung');
      }

      // 2. VALVES & CONNECTORS (HERZ TS-90-V, RL-5, H-BLOCK MULTIFLEX, HERZ CLASSIC HEAD)
      const pSupply = ports[0].pos;
      const pReturn = ports[1].pos;

      // Multi-part HERZ Classic 1 7260 06 Thermostatic Head (1:1 with createHerzClassicHead in 3d_bolim/index.html)
      const attachHerzHead = (hx, hy, hz, rotZ, scaleVal) => {
        const rz = rotZ || 0;
        const headGeo = getSharedGeo('herz_head_multi_v4', () => {
          const gWhite = [], gNut = [], gScale = [], gPtr = [], gCap = [];
          // M28/M30 Knurled Base Ring (dark nut)
          appendCylY(gNut, 0.0160, 0.008, 0, -0.012, 0, 10);
          appendCylY(gNut, 0.0164, 0.0012, 0, -0.011, 0, 10);
          // White Polymer Collar Step
          appendCylY(gWhite, 0.0175, 0.007, 0, -0.0195, 0, 10);
          // Red Pointer Triangle above dial
          const ptrCone = new THREE.ConeGeometry(0.0018, 0.003, 3);
          appendGeo(gPtr, ptrCone, { ty: -0.022, tz: 0.0188 });
          // Setting Scale Ring (❄, 1, 2, 3, 4, 5, MAX)
          appendCylY(gScale, 0.0205, 0.013, 0, -0.0295, 0, 12);
          // Fluted Ergonomic Handle Body with 8 ribs
          const handleBodyLen = 0.042;
          const handleBodyMidY = -(0.038 + handleBodyLen / 2);
          const coreGeo = new THREE.CylinderGeometry(0.018, 0.0205, handleBodyLen, 12);
          appendGeo(gWhite, coreGeo, { ty: handleBodyMidY });
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const rMid = 0.0192 + 0.0016;
            const ribGeo = new THREE.BoxGeometry(0.0032, handleBodyLen - 0.004, 0.0020);
            appendGeo(gWhite, ribGeo, { ry: ang, tx: Math.cos(ang) * rMid, ty: handleBodyMidY, tz: Math.sin(ang) * rMid });
          }
          // Top Dome & Beveled End Plate
          const topDome = new THREE.CylinderGeometry(0.015, 0.018, 0.006, 10);
          appendGeo(gWhite, topDome, { ty: -(0.038 + handleBodyLen + 0.003) });
          appendCylY(gWhite, 0.0145, 0.0025, 0, -(0.038 + handleBodyLen + 0.007), 0, 10);
          // Central Dark Sensor Disc
          appendCylY(gCap, 0.0060, 0.0015, 0, -(0.038 + handleBodyLen + 0.0084), 0, 8);
          return posGroupsToGeo([gWhite, gNut, gScale, gPtr, gCap], true);
        });
        const headMats = [
          activeMaterials.white,
          activeMaterials.darkMetal,
          activeMaterials.herzScale,
          activeMaterials.red,
          activeMaterials.black
        ];
        const m = new THREE.Mesh(headGeo, headMats);
        m.position.set(hx, hy, hz);
        if (rz) m.rotation.z = rz;
        if (scaleVal && scaleVal !== 1) m.scale.set(scaleVal, scaleVal, scaleVal);
        attachMesh(grp, m, 'head', 'head');
      };

      const wallDist = (cfg.gaps && cfg.gaps.wall !== undefined) ? (D / 2 + cfg.gaps.wall / 1000) : 0.088;

      // Helper to attach 1:1 Stamped Deep Chrome Wall Rosette (D=65mm) & SW21 Chrome Extension Branch (createSolidWallConnectionBranch in 3d_bolim/index.html)
      const addWallBranch = (px, pz) => {
        const udStartZ = 0.005;
        const udEndZ = wallDist;
        const udLen = Math.max(0.010, udEndZ - udStartZ);
        const udMidY = (udStartZ + udEndZ) / 2;
        const branchGeo = getSharedGeo('wall_branch_stamped_v3_' + Math.round(wallDist * 1000), () => {
          const pos = [];
          // 1. Stamped Deep Chrome Wall Rosette at y = wallDist (1:1 createSolidWallConnectionBranch lines 7297-7319):
          // rosBase (r=0.0325, h=0.0016), rosRim (0.0305..0.0325, h=0.0028), rosDome (0.013..0.0305, h=0.008), rosNeck (0.011..0.013, h=0.0045)
          appendCylY(pos, 0.0325, 0.0016, 0, wallDist - 0.0008, 0, 36);
          const rimGeo = new THREE.CylinderGeometry(0.0305, 0.0325, 0.0028, 36);
          appendGeo(pos, rimGeo, { ty: wallDist - 0.0030 });
          const domeGeo = new THREE.CylinderGeometry(0.0130, 0.0305, 0.0080, 36);
          appendGeo(pos, domeGeo, { ty: wallDist - 0.0084 });
          const neckGeo = new THREE.CylinderGeometry(0.0110, 0.0130, 0.0045, 36);
          appendGeo(pos, neckGeo, { ty: wallDist - 0.0145 });

          // 2. Cylindrical mirror chrome extension tube (udlinitel, r = 0.0105) from y = 0.005 to y = wallDist
          appendCylY(pos, 0.0105, udLen, 0, udMidY, 0, 32);
          // Hexagonal tightening collar near valve SW 21
          const udHexR = 0.021 / Math.sqrt(3);
          appendCylY(pos, udHexR, 0.006, 0, udStartZ + 0.006, 0, 6);
          // Male thread ridges at valve entry
          for (let ry = udStartZ; ry <= udStartZ + 0.008; ry += 0.002) {
            appendCylY(pos, 0.0112, 0.001, 0, ry, 0, 24);
          }
          return posToGeo(pos);
        });
        const branch = new THREE.Mesh(branchGeo, activeMaterials.chrome);
        branch.position.set(px, 0, pz);
        attachMesh(grp, branch, 'fitting', 'wall_rozetka');
      };

      if (family === 'convector') {
        const sPos = convCGeos ? convCGeos.connSupplyPos : [pSupply[0], pSupply[1], pSupply[2]];
        const rPos = convCGeos ? convCGeos.connReturnPos : [pReturn[0], pReturn[1], pReturn[2]];
        connectors.push({
          pos: sPos,
          dir: isWall ? [0, 1, 0] : [0, 0, -1],
          dn: 15,
          part: 'valve.supply'
        });
        connectors.push({
          pos: rPos,
          dir: isWall ? [0, 1, 0] : [0, 0, -1],
          dn: 15,
          part: 'valve.return'
        });
        if (convCGeos && convCGeos.convHeadPos && hasHead) {
          attachHerzHead(convCGeos.convHeadPos[0], convCGeos.convHeadPos[1], convCGeos.convHeadPos[2], 0, convCGeos.headScale);
        }
      } else if (conn === 'bottomVK') {
        if (valvesType === 'hblock') {
          const sPart = 'valve.hblock.supply';
          const rPart = 'valve.hblock.return';
          const centerRefX = (pSupply[0] + pReturn[0]) / 2;

          // 1:1 LOD 400 HERZ-3000 / Oventrop Multiflex 50mm H-Block ("Binokl") tubular barrel + cylindrical radiator nozzle boss + SW30 union nut + brass spud + chrome ball shut-off screw
          const hblockChamberGeo = getSharedGeo('hblock_chamber_1to1_' + (isWall ? 'w' : 'f'), () => {
            const gNkl = [], gBrs = [], gChr = [], gBlk = [], gWht = [];
            // Clean Cylindrical Radiator Bottom G 1/2" / G 3/4" Nozzle Boss (White upper sleeve + Brass threaded spud + EPDM O-ring)
            appendCylZ(gWht, 0.0132, 0.0132, 0.018, 0, 0, 0.010, 20);
            appendCylZ(gBrs, 0.0122, 0.0122, 0.012, 0, 0, 0.002, 20);
            appendCylZ(gBlk, 0.0122, 0.0122, 0.0028, 0, 0, -0.001, 20);
            // Top Union Nut (SW 30 Amerikanka / Eurokonus Satin-Nickel) + lower collar
            appendCylZ(gNkl, 0.0155, 0.0155, 0.012, 0, 0, -0.008, 6);
            appendCylZ(gNkl, 0.0132, 0.0132, 0.004, 0, 0, -0.0155, 20);
            // Conical brass Eurokonus spud between H-block barrel and radiator nozzle
            appendCylZ(gBrs, 0.0104, 0.0114, 0.018, 0, 0, -0.006, 20);
            // Vertical Forged Satin-Nickel Valve Barrel + Bottom Hexagonal Collar (SW 26)
            appendCylZ(gNkl, 0.0128, 0.0128, 0.036, 0, 0, -0.025, 24);
            appendCylZ(gNkl, 0.0142, 0.0142, 0.0085, 0, 0, -0.041, 6);
            // Compact Flush Ball-Shutoff Screw on Front (-Y) with dark slot
            appendCylY(gChr, 0.0064, 0.0035, 0, -0.0132, -0.025, 18);
            appendBox(gBlk, 0.0080, 0.0018, 0.0016, 0, -0.0145, -0.025);
            if (isWall) {
              // Rear Horizontal Branch Boss + SW 30 Eurokonus Compression Nut on Wall Side (+Y)
              appendCylY(gNkl, 0.0114, 0.016, 0, 0.012, -0.025, 20);
              appendCylY(gNkl, 0.0148, 0.010, 0, 0.020, -0.025, 6);
            } else {
              appendCylZ(gBrs, 0.0115, 0.0115, 0.008, 0, 0, -0.045, 14);
              if (parsedGeometries['eurocone_fitting.obj']) {
                appendGeo(gNkl, parsedGeometries['eurocone_fitting.obj'], { rx: Math.PI, tz: -0.045 });
              } else {
                appendCylZ(gNkl, 0.0155, 0.0155, 0.010, 0, 0, -0.048, 6);
              }
            }
            return posGroupsToGeo([gNkl, gBrs, gChr, gBlk, gWht]);
          });
          const hbMats = [activeMaterials.nickel, activeMaterials.brass, activeMaterials.chrome, activeMaterials.black, bodyMat];

          // Central Forged H-Bridge + Raised Front Badge + 3D Extruded Chrome HERZ Heart Logo (♥) + Outer Right Lateral Bypass Hex Boss
          const hblockBridgeGeo = getSharedGeo('hblock_bridge_50mm_1to1', () => {
            const gNkl = [], gChr = [];
            appendBox(gNkl, 0.032, 0.018, 0.018, 0, 0, 0);
            appendBox(gNkl, 0.0095, 0.0024, 0.0095, 0, -0.0095, 0);
            // Lateral Shut-Off / Bypass Hex Screw Boss on the outer right barrel (+X side, matching diagram)
            appendCylX(gNkl, 0.0068, 0.008, 0.039, 0, 0, 6);
            // 3D Extruded HERZ Heart Logo (♥) facing front (-Y)
            const hHeartGeo = new THREE.ExtrudeGeometry(createHerzHeartShape(), {
              depth: 0.0012,
              curveSegments: 2,
              bevelEnabled: false
            });
            appendGeo(gChr, hHeartGeo, { rx: Math.PI / 2, ty: -0.0106 });
            return posGroupsToGeo([gNkl, gChr]);
          });

          const sChamber = new THREE.Mesh(hblockChamberGeo, hbMats);
          sChamber.position.set(pSupply[0], 0, 0);
          attachMesh(grp, sChamber, 'valve', sPart);

          const rChamber = new THREE.Mesh(hblockChamberGeo, hbMats);
          rChamber.position.set(pReturn[0], 0, 0);
          attachMesh(grp, rChamber, 'valve', rPart);

          const bridge = new THREE.Mesh(hblockBridgeGeo, [activeMaterials.nickel, activeMaterials.chrome]);
          bridge.position.set(centerRefX, 0, -0.025);
          attachMesh(grp, bridge, 'valve', 'valve.hblock.body');

          if (isWall) {
            // 1:1 Stadium/Oval Double Chrome Wall Rosette (Dvoynaya Ovalnaya Rozetka 114×62 mm — Zero Overlap!) + 2 Chrome Extension Pipes
            const ovalRosetteGeo = getSharedGeo('oval_double_rozetka_50mm_' + Math.round(wallDist * 1000), () => {
              const pos = [];
              const ovalW = 0.050;
              const ovalR = 0.028;
              const ovalShape = new THREE.Shape();
              ovalShape.absarc(-ovalW / 2, 0, ovalR, Math.PI / 2, Math.PI * 1.5, false);
              ovalShape.absarc(+ovalW / 2, 0, ovalR, -Math.PI / 2, Math.PI / 2, false);
              ovalShape.closePath();
              const ovalPlateGeo = new THREE.ExtrudeGeometry(ovalShape, {
                depth: 0.0040,
                curveSegments: 12,
                bevelEnabled: true,
                bevelThickness: 0.0015,
                bevelSize: 0.0015,
                bevelSegments: 2
              });
              appendGeo(pos, ovalPlateGeo, { rx: Math.PI / 2, ty: wallDist - 0.0015 });
              const extLen = Math.max(0.016, wallDist - 0.020);
              const extMidY = 0.020 + extLen / 2;
              for (const ox of [-0.025, 0.025]) {
                // Mirror-Chrome Horizontal Extension Pipe to Wall
                appendCylY(pos, 0.0092, extLen, ox, extMidY, 0, 20);
                // Chrome Collar Ring on Double Oval Wall Rosette
                const collarTorus = new THREE.TorusGeometry(0.0104, 0.0020, 10, 20);
                appendGeo(pos, collarTorus, { rx: Math.PI / 2, tx: ox, ty: wallDist - 0.0065 });
              }
              return posToGeo(pos);
            });
            const ovalRosette = new THREE.Mesh(ovalRosetteGeo, activeMaterials.chrome);
            ovalRosette.position.set(centerRefX, 0, -0.025);
            attachMesh(grp, ovalRosette, 'fitting', 'wall_rozetka');

            connectors.push({
              pos: [pSupply[0], wallDist, -0.025],
              dir: [0, 1, 0],
              dn: 15,
              part: sPart
            });
            connectors.push({
              pos: [pReturn[0], wallDist, -0.025],
              dir: [0, 1, 0],
              dn: 15,
              part: rPart
            });
          } else {
            connectors.push({
              pos: [pSupply[0], 0, -0.050],
              dir: [0, 0, -1],
              dn: 15,
              part: sPart,
              platformChange: true
            });
            connectors.push({
              pos: [pReturn[0], 0, -0.050],
              dir: [0, 0, -1],
              dn: 15,
              part: rPart,
              platformChange: true
            });
          }

          if (hasHead) {
            // 1:1 Top-Right Horizontal (+X Axial) Brass Ventil Insert (SW24 hex + brass neck + Red Kv Presetting Ring 1..6) + HERZ Termogolovka
            const topHubZ = family === 'vertical' ? (H - 0.0335) : (0.040 + dm.cd);
            const futOff = family === 'section' ? 0.0095 : (family === 'vertical' ? 0.00425 : 0.003);
            const vkHubX = hL + futOff;

            const vkInsertGeo = getSharedGeo('vk_top_right_insert_clean_' + family + '_' + Math.round(H * 1000) + '_' + Math.round(L * 1000), () => {
              const gBrs = [], gRed = [];
              // Straight Horizontal (+X Axial) Brass Ventil Thermostatic Valve Insert (SW24 hex + brass neck + Red Kv Presetting Ring 1..6)
              appendCylX(gBrs, 0.0146, 0.009, vkHubX + 0.002, 0, topHubZ, 6);
              appendCylX(gBrs, 0.0116, 0.010, vkHubX + 0.007, 0, topHubZ, 20);
              appendCylX(gRed, 0.0124, 0.0045, vkHubX + 0.010, 0, topHubZ, 20);
              return posGroupsToGeo([gBrs, gRed]);
            });
            const vkInsert = new THREE.Mesh(vkInsertGeo, [activeMaterials.brass, activeMaterials.red]);
            attachMesh(grp, vkInsert, 'valve', 'valve.vk.insert');
            // Position horizontal (+X) HERZ Classic head flush on the Brass Ventil Insert
            attachHerzHead(vkHubX - 0.001, 0, topHubZ, Math.PI / 2);
          }
        } else {
          // Bottom separate TS-90 + RL-5 valves
          const botValveGeo = getSharedGeo('bottom_ts90_rl5_' + (isWall ? 'w' : 'f'), () => {
            const pos = [];
            appendCylZ(pos, 0.015, 0.015, 0.011, 0, 0, 0.043, 6);
            appendCylZ(pos, 0.013, 0.013, 0.038, 0, 0, 0.022, 12);
            appendCylY(pos, 0.011, 0.020, 0, -0.010, 0.025, 10);
            if (isWall) {
              appendCylY(pos, 0.012, 0.024, 0, 0.012, 0.025, 10);
            } else {
              appendCylZ(pos, 0.015, 0.015, 0.010, 0, 0, 0.005, 6);
            }
            return posToGeo(pos);
          });

          const vS = new THREE.Mesh(botValveGeo, activeMaterials.nickel);
          vS.position.set(pSupply[0], 0, -0.050);
          attachMesh(grp, vS, 'valve', 'valve.supply');

          const vR = new THREE.Mesh(botValveGeo, activeMaterials.nickel);
          vR.position.set(pReturn[0], 0, -0.050);
          attachMesh(grp, vR, 'valve', 'valve.return');

          if (isWall) {
            addWallBranch(pSupply[0], -0.025);
            addWallBranch(pReturn[0], -0.025);
            connectors.push({
              pos: [pSupply[0], wallDist, -0.025],
              dir: [0, 1, 0],
              dn: 15,
              part: 'valve.supply'
            });
            connectors.push({
              pos: [pReturn[0], wallDist, -0.025],
              dir: [0, 1, 0],
              dn: 15,
              part: 'valve.return'
            });
          } else {
            connectors.push({
              pos: [pSupply[0], 0, -0.050],
              dir: [0, 0, -1],
              dn: 15,
              part: 'valve.supply',
              platformChange: true
            });
            connectors.push({
              pos: [pReturn[0], 0, -0.050],
              dir: [0, 0, -1],
              dn: 15,
              part: 'valve.return',
              platformChange: true
            });
          }

          if (hasHead) {
            attachHerzHead(pSupply[0], -0.018, -0.025, 0);
          }
        }
      } else {
        // Diagonal, Pastki 2-tomonda (bottom2 / saddle), or Side connection — 1:1 with createSolidHerzTS90V & createSolidHerzRL5 in 3d_bolim/index.html
        const isRetRight = (conn === 'diagonal' || conn === 'bottom2' || conn === 'saddle');
        const isBot2Conn = (conn === 'bottom2' || conn === 'saddle');
        const futOff = (family === 'section') ? 0.0095 : (family === 'vertical' ? 0.00425 : 0.003);
        const topHubZ = (family === 'vertical') ? (H - 0.0335) : (0.040 + dm.cd);
        const botHubZ = (family === 'vertical') ? 0.0335 : 0.040;

        const sEdgeX = -(hL + futOff);
        const rEdgeX = isRetRight ? (hL + futOff) : -(hL + futOff);
        const sBodyX = sEdgeX - 0.038;
        const rBodyX = isRetRight ? (rEdgeX + 0.038) : (rEdgeX - 0.038);
        const sBodyZ = isBot2Conn ? botHubZ : topHubZ;
        const rBodyZ = botHubZ;

        const makeSculptedValveGeo = (isSupply, isRightSide, mode) => {
          // 1:1 convention with createSolidHerzTS90V / createSolidHerzRL5:
          // sgn = +1 for left valve (inward is +X, outward bodyX is -0.038), -1 for right valve (inward is -X, outward bodyX is +0.038)
          const sgn = isRightSide ? -1 : 1;
          const bodyX = -0.038 * sgn;
          const gNkl = [], gBrs = [], gBlk = [], gCap = [];

          // 1. Conical Radiator Spud CW617N (Raw brass Amerikanka fitting, screws into futorka)
          const spudLen = 0.024;
          appendCylX(gBrs, 0.0090, spudLen, (spudLen / 2) * sgn, 0, 0, 24);
          for (let tx = 0.006; tx <= 0.020; tx += 0.0035) {
            appendCylX(gBrs, 0.0097, 0.0016, tx * sgn, 0, 0, 24);
          }
          const coneTip = new THREE.CylinderGeometry(0.0075, 0.0090, 0.003, 24);
          appendGeo(gBrs, coneTip, { rz: isRightSide ? Math.PI / 2 : -Math.PI / 2, tx: (spudLen + 0.0015) * sgn });
          const oRing = new THREE.TorusGeometry(0.0084, 0.0014, 12, 24);
          appendGeo(gBlk, oRing, { ry: Math.PI / 2, tx: 0.004 * sgn });

          // 2. Union Nut SW 30 (Satin nickel plated brass)
          const nutDepth = 0.012;
          const nutR = 0.030 / Math.sqrt(3);
          appendCylX(gNkl, nutR, nutDepth, (-nutDepth / 2) * sgn, 0, 0, 6);
          const nutRz = sgn < 0 ? -Math.PI / 2 : Math.PI / 2;
          const nutBev1 = new THREE.CylinderGeometry(0.0149, 0.0135, 0.0016, 24);
          appendGeo(gNkl, nutBev1, { rz: nutRz, tx: -0.0008 * sgn });
          const nutBev2 = new THREE.CylinderGeometry(0.0135, 0.0149, 0.0016, 24);
          appendGeo(gNkl, nutBev2, { rz: nutRz, tx: (-nutDepth + 0.0008) * sgn });

          // 3. Flaring Transition Neck
          const neckLen = 0.026;
          const neckMidX = ((-nutDepth - 0.038) / 2) * sgn;
          const neckCyl = new THREE.CylinderGeometry(
            isRightSide ? 0.0098 : 0.0120,
            isRightSide ? 0.0120 : 0.0098,
            neckLen,
            24
          );
          appendGeo(gNkl, neckCyl, { rz: Math.PI / 2, tx: neckMidX });

          if (isSupply) {
            // Embossed flow arrow on neck
            appendBox(gNkl, 0.008, 0.001, 0.0015, neckMidX - 0.001 * sgn, 0, 0.0125);
            const arrowHead = new THREE.ConeGeometry(0.0025, 0.004, 3);
            appendGeo(gNkl, arrowHead, { rz: isRightSide ? Math.PI / 2 : -Math.PI / 2, tx: neckMidX + 0.004 * sgn, tz: 0.0125 });
          } else {
            // Raised rectangular keyway on neck
            appendBox(gNkl, 0.008, 0.0016, 0.0018, neckMidX, 0, 0.0125);
          }

          // 4. Central Valve Body Hub & Cap/Neck (Angle vs Axial)
          const bodyHexR = 0.026 / Math.sqrt(3);
          const isAngle = (mode !== 'axial');

          // Rear brass spigot neck into wall udlinitel (+Y) or bottom eurocone union toward floor (-Z)
          if (isWall) {
            if (!isAngle && isSupply) {
              // 1:1 Rp 1/2" inlet barrel + SW 26 hex boss along +Y into wall udlinitel (0 mm gap)
              appendCylY(gNkl, 0.0128, 0.014, bodyX, 0.007, 0, 32);
              appendCylY(gNkl, bodyHexR, 0.010, bodyX, 0.014, 0, 6);
              appendCylY(gBrs, 0.0096, 0.004, bodyX, 0.0185, 0, 24);
            } else {
              appendCylY(gBrs, 0.0125, 0.010, bodyX, 0.005, 0, 24);
            }
          } else {
            if (!isAngle && isSupply) {
              // 1:1 Rp 1/2" inlet barrel + SW 26 hex boss + brass eurocone union along -Z toward floor (0 mm gap at -0.018)
              appendCylZ(gNkl, 0.0132, 0.0126, 0.011, bodyX, 0, -0.0065, 32);
              appendCylZ(gNkl, bodyHexR, bodyHexR, 0.0085, bodyX, 0, -0.0135, 6);
              appendCylZ(gBrs, 0.0102, 0.0102, 0.009, bodyX, 0, -0.0165, 24);
              appendCylZ(gNkl, 0.024 / Math.sqrt(3), 0.024 / Math.sqrt(3), 0.006, bodyX, 0, -0.019, 6);
            } else {
              appendCylZ(gBrs, 0.0105, 0.0105, 0.012, bodyX, 0, -0.012, 24);
              appendCylZ(gNkl, 0.0128, 0.0128, 0.008, bodyX, 0, -0.016, 6);
            }
          }

          if (isAngle) {
            // Angle body along Y (depth)
            appendCylY(gNkl, 0.0125, 0.020, bodyX, 0, 0, 32);
            const waistF = new THREE.CylinderGeometry(0.0112, 0.0125, 0.006, 32);
            appendGeo(gNkl, waistF, { ty: -0.010, tx: bodyX });
            const waistR = new THREE.CylinderGeometry(0.0125, 0.0112, 0.006, 32);
            appendGeo(gNkl, waistR, { ty: 0.010, tx: bodyX });
            appendCylY(gNkl, bodyHexR, 0.011, bodyX, 0, 0, 6);
            const hexBevF = new THREE.CylinderGeometry(0.0132, bodyHexR, 0.002, 6);
            appendGeo(gNkl, hexBevF, { ty: -0.0065, tx: bodyX });
            const hexBevR = new THREE.CylinderGeometry(bodyHexR, 0.0132, 0.002, 6);
            appendGeo(gNkl, hexBevR, { ty: 0.0065, tx: bodyX });
            // Top badge plate
            appendBox(gNkl, 0.0085, 0.0095, 0.0008, bodyX, 0, 0.0134);

            if (isSupply) {
              // Continuous collar bridging waistF (-0.013..-0.007) to M28x1.5 neck (-0.0255..-0.0175) -> 0 mm gap
              appendCylY(gNkl, 0.0112, 0.008, bodyX, -0.0145, 0, 32);
              // Front M28x1.5 threaded neck toward room (-Y)
              appendCylY(gNkl, 0.0138, 0.008, bodyX, -0.0215, 0, 32);
              appendCylY(gBrs, 0.0055, 0.0025, bodyX, -0.0270, 0, 6);
              appendCylY(gNkl, 0.0012, 0.006, bodyX, -0.0305, 0, 16);
            } else {
              // RL-5 Hex Cap SW 22 extending forward into room (-Y) in darkCapMat (black)!
              appendCylY(gNkl, 0.0110, 0.006, bodyX, -0.007, 0, 24);
              const capHexR = 0.022 / Math.sqrt(3);
              const capDepth = 0.014;
              appendCylY(gBlk, capHexR, capDepth, bodyX, -(0.010 + capDepth / 2), 0, 6);
              const capDome = new THREE.CylinderGeometry(0.008, capHexR, 0.004, 24);
              appendGeo(gBlk, capDome, { rx: Math.PI, tx: bodyX, ty: -(0.010 + capDepth + 0.002) });
              appendCylY(gBlk, 0.008, 0.0015, bodyX, -(0.010 + capDepth + 0.0045), 0, 24);
            }
          } else {
            // 1:1 HERZ TS-90-V Osevoy (Art. 1 7728 67) body along X (coaxial with radiator & head)
            appendCylX(gNkl, 0.0138, 0.018, bodyX, 0, 0, 32);
            const waistF = new THREE.CylinderGeometry(0.0140, 0.0138, 0.006, 32);
            appendGeo(gNkl, waistF, { rz: isRightSide ? -Math.PI / 2 : Math.PI / 2, tx: bodyX - 0.011 * sgn });
            const waistR = new THREE.CylinderGeometry(0.0138, 0.0114, 0.006, 32);
            appendGeo(gNkl, waistR, { rz: isRightSide ? -Math.PI / 2 : Math.PI / 2, tx: bodyX + 0.011 * sgn });
            // SW 26 body wrench hex + chamfers
            appendCylX(gNkl, bodyHexR, 0.0085, bodyX - 0.0125 * sgn, 0, 0, 6);
            const hexBevF = new THREE.CylinderGeometry(0.0138, bodyHexR, 0.0016, 6);
            appendGeo(gNkl, hexBevF, { rz: isRightSide ? -Math.PI / 2 : Math.PI / 2, tx: bodyX - 0.0175 * sgn });
            const hexBevR = new THREE.CylinderGeometry(bodyHexR, 0.0138, 0.0016, 6);
            appendGeo(gNkl, hexBevR, { rz: isRightSide ? -Math.PI / 2 : Math.PI / 2, tx: bodyX - 0.0075 * sgn });
            // Front (-Y) forged HERZ badge plate + 3D extruded HERZ heart emblem
            appendBox(gNkl, 0.011, 0.0014, 0.010, bodyX + 0.001 * sgn, -0.0138, 0);
            const hHeartAx = new THREE.ExtrudeGeometry(createHerzHeartShape(), {
              depth: 0.0010, curveSegments: 6, bevelEnabled: false
            });
            appendGeo(gNkl, hHeartAx, { rx: Math.PI / 2, tx: bodyX + 0.001 * sgn, ty: -0.0144 });

            if (isSupply) {
              // M28x1.5 threaded neck + thread ridges + red Kv presetting ring + SW 13 brass salnik + AISI 304 shtok
              appendCylX(gNkl, 0.0134, 0.0095, bodyX - 0.0235 * sgn, 0, 0, 32);
              for (let mx = 0.0205; mx <= 0.0275; mx += 0.0017) {
                appendCylX(gNkl, 0.0140, 0.0008, bodyX - mx * sgn, 0, 0, 24);
              }
              appendCylX(gCap, 0.0090, 0.0032, bodyX - 0.0292 * sgn, 0, 0, 24);
              const salnikHexR = 0.013 / Math.sqrt(3);
              appendCylX(gBrs, salnikHexR, 0.0044, bodyX - 0.0328 * sgn, 0, 0, 6);
              appendCylX(gBrs, 0.0050, 0.0022, bodyX - 0.0355 * sgn, 0, 0, 20);
              appendCylX(gNkl, 0.0013, 0.0055, bodyX - 0.0385 * sgn, 0, 0, 16);
            } else {
              const capHexR = 0.022 / Math.sqrt(3);
              const capDepth = 0.014;
              appendCylX(gBlk, capHexR, capDepth, bodyX - (0.010 + capDepth / 2) * sgn, 0, 0, 6);
              const capDome = new THREE.CylinderGeometry(0.008, capHexR, 0.004, 24);
              appendGeo(gBlk, capDome, { rz: isRightSide ? -Math.PI / 2 : Math.PI / 2, tx: bodyX - (0.010 + capDepth + 0.002) * sgn });
            }
          }

          return posGroupsToGeo([gNkl, gBrs, gBlk, gCap]);
        };

        const sPart = valvesType === 'herz_axial' ? 'valve.herz_axial.supply'
          : (valvesType === 'herz_angle' ? 'valve.herz_angle.supply' : 'valve.supply');
        const rPart = valvesType === 'herz_axial' ? 'valve.herz_axial.return'
          : (valvesType === 'herz_angle' ? 'valve.herz_angle.return' : 'valve.return');
        const sMode = valvesType === 'herz_axial' ? 'axial' : 'angle';
        const rMode = 'angle';   // Obratka (HERZ RL-5) HAR DOIM standart burchakli bo'lib qoladi

        const _mSuf = isWall ? '' : '_fl';
        const sGeo = getSharedGeo('herz_v4_' + sMode + _mSuf + '_supply', () => makeSculptedValveGeo(true, false, sMode));
        const rGeo = getSharedGeo('herz_v4_' + rMode + _mSuf + '_return_' + (isRetRight ? 'r' : 'l'), () => makeSculptedValveGeo(false, isRetRight, rMode));

        const sMats = [activeMaterials.nickel, activeMaterials.brass, activeMaterials.black, activeMaterials.red];
        const rMats = [activeMaterials.nickel, activeMaterials.brass, activeMaterials.black, activeMaterials.darkMetal];

        const sValve = new THREE.Mesh(sGeo, sMats);
        sValve.position.set(sEdgeX, 0, sBodyZ);
        attachMesh(grp, sValve, 'valve', sPart);

        const rValve = new THREE.Mesh(rGeo, rMats);
        rValve.position.set(rEdgeX, 0, rBodyZ);
        attachMesh(grp, rValve, 'valve', rPart);

        if (hasHead) {
          if (sMode === 'axial') {
            attachHerzHead(sBodyX - 0.017, 0, sBodyZ, -Math.PI / 2);
          } else {
            attachHerzHead(sBodyX, -0.017, sBodyZ, 0);
          }
        }

        if (isWall) {
          // Attach 1:1 chrome udlinitel & stamped 65mm chrome wall rosette behind supply and return valves
          addWallBranch(sBodyX, sBodyZ);
          addWallBranch(rBodyX, rBodyZ);
          connectors.push({ pos: [sBodyX, wallDist, sBodyZ], dir: [0, 1, 0], dn: 15, part: sPart });
          connectors.push({ pos: [rBodyX, wallDist, rBodyZ], dir: [0, 1, 0], dn: 15, part: rPart });
        } else {
          connectors.push({ pos: [sBodyX, 0, sBodyZ - 0.018], dir: [0, 0, -1], dn: 15, part: sPart });
          connectors.push({ pos: [rBodyX, 0, rBodyZ - 0.018], dir: [0, 0, -1], dn: 15, part: rPart });
        }
      }

      // Riser pipes: ONLY if cfg.risers === true
      if (cfg.risers === true) {
        connectors.forEach((c, idx) => {
          const pipeH = c.pos[2];
          if (pipeH > 0.02) {
            const pipeGeo = trackObjGeo(new THREE.CylinderGeometry(0.008, 0.008, pipeH, 8), grp);
            pipeGeo.rotateX(Math.PI / 2);
            const pipeMesh = new THREE.Mesh(pipeGeo, activeMaterials.nickel);
            pipeMesh.position.set(c.pos[0], c.pos[1], pipeH / 2);
            attachMesh(grp, pipeMesh, 'pipe', 'riser.' + idx);
          }
        });
      }

      // Port markers: ONLY if cfg.portMarkers === true
      if (cfg.portMarkers === true) {
        ports.forEach((p, idx) => {
          const mat = p.role === 'supply' ? activeMaterials.red : activeMaterials.blue;
          const dotGeo = getSharedGeo('port_marker_sphere', () => new THREE.SphereGeometry(0.008, 8, 8));
          const dot = new THREE.Mesh(dotGeo, mat);
          dot.position.set(p.pos[0], p.pos[1], p.pos[2]);
          attachMesh(grp, dot, 'portMarker', 'port_' + (p.id || p.role || idx));
        });
      }

      grp.updateMatrixWorld(true);

      return {
        object: grp,
        ports,
        connectors,
        dims: dm,
        bbox: { min: [-L / 2, -D / 2, 0], max: [L / 2, D / 2, H] }
      };
    }

    // --- GENERIC MANIFOLD BUILDER (ROUND 3 + 1:1 STATION SHOWCASE) ---
    function buildManifold(cfg) {
      const kind = cfg.kind || 'ufh';
      const outlets = Math.max(1, Math.min(12, cfg.outlets || 4));
      const inlet = cfg.inlet === 'L' ? 'L' : 'R';
      const detail = cfg.detail || 'fine';
      const isStation = !!cfg.station;
      const floorFront = isStation && cfg.floorInletDir === 'front';

      const dm = kollektorDims(cfg);
      const rawPorts = kollektorPortsLocal(cfg);
      const connectors = [];

      const grp = new THREE.Group();
      grp.name = 'Manifold_' + kind + '_' + outlets;

      const L = dm.L;
      const nut = dm.nut; // 0.009
      const zS = dm.zS;   // 0.105
      const zR = dm.zR;   // -0.105
      // In station mode (+Y into wall, -Y toward room):
      // Upper supply bar is at yS = +0.025 (closer to back wall) so red gofra drops BEHIND lower return bar!
      // Lower return bar is at yR = -0.025 (50 mm closer to room -Y) so white return valves & blue gofra sit in FRONT!
      const yS = isStation ? 0.025 : 0;
      const yR = isStation ? -0.025 : dm.yR;
      const drop = dm.drop; // 0.045
      const s = inlet === 'L' ? 1 : -1;
      const inletMethod = cfg.inletMethod || 'method2'; // 'method2' (2 angle + ext) | 'method1' (angle + straight) | 'method3' (2 straight + ext)
      const isSupplyAngle = isStation ? (inletMethod === 'method2') : false;
      const isReturnAngle = isStation ? (inletMethod !== 'method3') : false;
      const extS = (isStation && inletMethod !== 'method1') ? 0.050 : 0; // 1" Brass 50 mm extension on supply inlet in method2 & method3
      const vLenEffS = isStation ? (isSupplyAngle ? 0.060 : 0.080) : dm.valveLen;
      const vLenEffR = isStation ? (isReturnAngle ? 0.060 : 0.080) : dm.valveLen;
      const xinS = s * (L / 2 + nut + extS + vLenEffS);
      const xinR = s * (L / 2 + nut + vLenEffR);
      const half = (outlets + 1) / 2;
      const pipeMat = cfg.pipeMat || (kind === 'rad' ? 'mp' : 'ppr');
      const isPprInlet = (pipeMat === 'ppr');
      const zTrench = (isStation && kind === 'rad') ? -0.317 : -0.365; // ufh: -0.030 m trench; rad (luchevoy): +0.018 m single floor plane
      const stTag = isStation ? ('_st_' + kind + '_' + inletMethod + '_' + pipeMat + (floorFront ? '_ff' : '')) : '';

      // 1. MANIFOLD BARS (AISI 304 chamfered flat-front profile tube + turned cylindrical necks + 2 end nuts, ZERO brand markings)
      const makeChamferedBarGeo = (yC, zC) => {
        const pos = [];
        const hw = 0.018;
        const ch = 0.0055;
        const neckLen = 0.027;
        const bodyHalf = Math.max(0.02, L / 2 - neckLen);
        const rNeck = 0.0168;
        const rNut = 0.0225;
        const pts = [
          [ hw, -hw + ch], [ hw,  hw - ch], [ hw - ch,  hw], [-hw + ch,  hw],
          [-hw,  hw - ch], [-hw, -hw + ch], [-hw + ch, -hw], [ hw - ch, -hw]
        ];
        for (let i = 0; i < pts.length; i++) {
          const ni = (i + 1) % pts.length;
          const y0 = yC + pts[i][0], z0 = zC + pts[i][1];
          const y1 = yC + pts[ni][0], z1 = zC + pts[ni][1];
          pos.push(
            -bodyHalf, y0, z0,  -bodyHalf, y1, z1,  bodyHalf, y1, z1,
            -bodyHalf, y0, z0,  bodyHalf, y1, z1,  bodyHalf, y0, z0,
            -bodyHalf, yC, zC,  -bodyHalf, y1, z1,  -bodyHalf, y0, z0,
            bodyHalf, yC, zC,  bodyHalf, y0, z0,  bodyHalf, y1, z1
          );
        }
        // Turned cylindrical stainless steel necks at both ends [-L/2 - nut, -bodyHalf] and [bodyHalf, L/2 + nut] (matches Blender 4.2 1:1)
        const fullNeckLen = neckLen + nut;
        appendCylX(pos, rNeck, fullNeckLen, -(bodyHalf + fullNeckLen / 2), yC, zC, 28);
        appendCylX(pos, rNeck, fullNeckLen,  (bodyHalf + fullNeckLen / 2), yC, zC, 28);
        const g = posToGeo(pos);
        // Anisotropic normal profile on stainless steel bar so front face & bevels match Blender 4.2 satin stainless reflection 1:1
        const pAttr = g.attributes.position;
        const nAttr = g.attributes.normal;
        for (let vi = 0; vi < pAttr.count; vi++) {
          const vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
          const ny = nAttr.getY(vi), nz = nAttr.getZ(vi);
          if (Math.abs(vx) <= bodyHalf + 0.0005 && vy < yC - hw + 0.0005 && ny < -0.95 && Math.abs(nz) < 0.1) {
            const tx = (vx / bodyHalf) * 0.08;
            const uZ = (vz - zC) / (hw - ch); // -1 at bottom of front face, +1 at top of front face
            const tz = (zC < 0 ? 0.22 : 0.04) + uZ * 0.045;
            const ty = -Math.sqrt(Math.max(0.1, 1 - tx * tx - tz * tz));
            nAttr.setXYZ(vi, tx, ty, tz);
          }
        }
        return g;
      };

      const barGeoSupply = getSharedGeo('man_bar_supply_' + Math.round(L * 1000) + '_' + detail + stTag, () => makeChamferedBarGeo(yS, zS));
      const sBar = new THREE.Mesh(barGeoSupply, activeMaterials.stainless);
      attachMesh(grp, sBar, 'bar', 'bar.supply');

      const barGeoReturn = getSharedGeo('man_bar_return_' + Math.round(L * 1000) + '_' + detail + stTag, () => makeChamferedBarGeo(yR, zR));
      const rBar = new THREE.Mesh(barGeoReturn, activeMaterials.stainless);
      attachMesh(grp, rBar, 'bar', 'bar.return');

      // 2. REPEATED OUTLET PARTS (1:1 CNC-Machined Watertight Solid G 3/4" EK Nipples + SW30 Eurokonus Compression Cap Nuts)
      const appendMachinedHexNutZ = (outPos, outNorm, rFlat, zBot, zTop, yCenter, subSegs) => {
        const M = subSegs || 8;
        const rCh = rFlat * 0.965;
        const tanB = 0.57735027, sinB = 0.5, cosB = 0.8660254;
        for (let k = 0; k < 6; k++) {
          const thK = k * (Math.PI / 3) - Math.PI * 0.5;
          const nkx = Math.cos(thK), nky = Math.sin(thK);
          for (let j = 0; j < M; j++) {
            const al0 = -Math.PI / 6 + (j / M) * (Math.PI / 3);
            const al1 = -Math.PI / 6 + ((j + 1) / M) * (Math.PI / 3);
            const th0 = thK + al0, th1 = thK + al1;
            const c0 = Math.cos(th0), s0 = Math.sin(th0);
            const c1 = Math.cos(th1), s1 = Math.sin(th1);
            const rh0 = rFlat / Math.cos(al0), rh1 = rFlat / Math.cos(al1);
            const x0 = rh0 * c0, y0 = yCenter + rh0 * s0;
            const x1 = rh1 * c1, y1 = yCenter + rh1 * s1;
            const zt0 = zTop - (rh0 - rCh) * tanB, zt1 = zTop - (rh1 - rCh) * tanB;
            const zb0 = zBot + (rh0 - rCh) * tanB, zb1 = zBot + (rh1 - rCh) * tanB;
            const cx0 = rCh * c0, cy0 = yCenter + rCh * s0;
            const cx1 = rCh * c1, cy1 = yCenter + rCh * s1;

            // 1) Crisp flat hex wrench face (exact constant face normal — zero smearing/streaks)
            outPos.push(
              x0, y0, zb0,  x1, y1, zb1,  x1, y1, zt1,
              x0, y0, zb0,  x1, y1, zt1,  x0, y0, zt0
            );
            outNorm.push(
              nkx, nky, 0,  nkx, nky, 0,  nkx, nky, 0,
              nkx, nky, 0,  nkx, nky, 0,  nkx, nky, 0
            );

            // 2) Smooth lathe-turned 30° top conical chamfer + solid watertight top cap
            outPos.push(
              x0, y0, zt0,  x1, y1, zt1,  cx1, cy1, zTop,
              x0, y0, zt0,  cx1, cy1, zTop, cx0, cy0, zTop,
              0, yCenter, zTop, cx0, cy0, zTop, cx1, cy1, zTop
            );
            outNorm.push(
              c0 * sinB, s0 * sinB, cosB,  c1 * sinB, s1 * sinB, cosB,  c1 * sinB, s1 * sinB, cosB,
              c0 * sinB, s0 * sinB, cosB,  c1 * sinB, s1 * sinB, cosB,  c0 * sinB, s0 * sinB, cosB,
              0, 0, 1,  0, 0, 1,  0, 0, 1
            );

            // 3) Smooth lathe-turned 30° bottom conical chamfer + solid watertight bottom cap
            outPos.push(
              cx0, cy0, zBot,  cx1, cy1, zBot,  x1, y1, zb1,
              cx0, cy0, zBot,  x1, y1, zb1,     x0, y0, zb0,
              0, yCenter, zBot, cx1, cy1, zBot, cx0, cy0, zBot
            );
            outNorm.push(
              c0 * sinB, s0 * sinB, -cosB,  c1 * sinB, s1 * sinB, -cosB,  c1 * sinB, s1 * sinB, -cosB,
              c0 * sinB, s0 * sinB, -cosB,  c1 * sinB, s1 * sinB, -cosB,  c0 * sinB, s0 * sinB, -cosB,
              0, 0, -1,  0, 0, -1,  0, 0, -1
            );
          }
        }
      };

      const makeEuroconeNickelGeo = (zBar, yBar) => {
        const pos = [], norm = [];
        const cSeg = detail === 'coarse' ? 12 : (isStation ? 24 : 18);
        const hSubCollar = detail === 'coarse' ? 2 : (isStation ? 4 : 2);
        const hSubNut = detail === 'coarse' ? 3 : 6;
        // Seat washer penetrating 2 mm into stainless manifold bar [zBar - 0.0196, zBar - 0.0160]
        appendSmoothCylZ(pos, norm, 0.0148, 0.0148, 0.0036, 0, yBar, zBar - 0.0178, cSeg, 'top');
        // Upper SW24 CNC Hex Collar flush beneath bar [zBar - 0.0252, zBar - 0.0192]
        appendMachinedHexNutZ(pos, norm, 0.0124, zBar - 0.0252, zBar - 0.0192, yBar, hSubCollar);
        if (isStation) {
          // Solid G 3/4" nipple core extending deep inside the SW30 cap nut [zBar - 0.0340, zBar - 0.0245]
          appendSmoothCylZ(pos, norm, 0.0130, 0.0130, 0.0095, 0, yBar, zBar - 0.02925, cSeg, true);
          // Watertight CNC-machined SW30 Eurokonus Compression Cap Nut [zBar - 0.0435, zBar - 0.0288] (36-seg lathe chamfers + 6 flat wrench faces)
          appendMachinedHexNutZ(pos, norm, 0.0150, zBar - 0.0435, zBar - 0.0288, yBar, hSubNut);
          // Bottom compression sleeve collar [zBar - 0.0452, zBar - 0.0428]
          appendSmoothCylZ(pos, norm, 0.0122, 0.0122, 0.0024, 0, yBar, zBar - 0.0440, cSeg, 'top');
        } else {
          // Standalone G 3/4" EK male nipple [zBar - 0.0400, zBar - 0.0245] + conical Eurokonus seat down to zBar - 0.0450
          appendSmoothCylZ(pos, norm, 0.0122, 0.0122, 0.0155, 0, yBar, zBar - 0.03225, cSeg, true);
          appendSmoothCylZ(pos, norm, 0.0118, 0.0092, 0.0052, 0, yBar, zBar - 0.0424, cSeg, 'top');
        }
        return posNormToGeo(pos, norm);
      };

      const nippleGeoS = getSharedGeo('man_nipple_geo_supply_' + detail + stTag, () => makeEuroconeNickelGeo(zS, yS));
      const nippleGeoR = getSharedGeo('man_nipple_geo_return_' + detail + stTag, () => makeEuroconeNickelGeo(zR, yR));

      // Crisp horizontal G 3/4" male thread crests visible on exposed nipple neck
      const makeEuroconeBrassGeo = (zBar, yBar) => {
        const pos = [], norm = [];
        const cSeg = detail === 'coarse' ? 12 : (isStation ? 24 : 16);
        const nThreads = isStation ? 3 : 4;
        for (let t = 0; t < nThreads; t++) {
          const zt = isStation ? (zBar - 0.0258 - t * 0.0012) : (zBar - 0.0272 - t * 0.0032);
          const rTh = isStation ? 0.0135 : 0.0127;
          const hTh = isStation ? 0.0008 : 0.0014;
          appendSmoothCylZ(pos, norm, rTh, rTh, hTh, 0, yBar, zt, cSeg, true);
        }
        return posNormToGeo(pos, norm);
      };
      const euroBrassGeoS = getSharedGeo('man_euro_brass_s_' + detail + stTag, () => makeEuroconeBrassGeo(zS, yS));
      const euroBrassGeoR = getSharedGeo('man_euro_brass_r_' + detail + stTag, () => makeEuroconeBrassGeo(zR, yR));

      // Flowmeter 4 parts (ufh) centered at (0, yS, zS):
      // 1) flowmeterBaseGeo: Nickel-plated SW27 hex base nut flush on top of supply bar
      const flowmeterBaseGeo = getSharedGeo('man_fm_base_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0138, 0.0138, 0.009, 0, yS, zS + 0.0215, 6, 'bot');
        return posToGeo(pos);
      });

      // 2) flowmeterCapGeo: White polymer locking collar with 6 vertical ribs (sits right above hex base, zS + 0.026 .. zS + 0.037)
      const flowmeterCapGeo = getSharedGeo('man_fm_cap_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0130, 0.0130, 0.011, 0, yS, zS + 0.0315, 16, 'bot');
        for (let r = 0; r < 6; r++) {
          const ra = (r / 6) * Math.PI * 2;
          appendBox(pos, 0.0028, 0.0028, 0.010, Math.cos(ra) * 0.0128, yS + Math.sin(ra) * 0.0128, zS + 0.0315);
        }
        return posToGeo(pos);
      });

      // 3) flowmeterGlassGeo: Clear flat-top cylindrical sight glass (zS + 0.036 .. zS + 0.088, NO red cap on top!)
      const flowmeterGlassGeo = getSharedGeo('man_fm_glass_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0102, 0.0102, 0.044, 0, yS, zS + 0.058, 16, true);
        appendCylZ(pos, 0.0110, 0.0110, 0.005, 0, yS, zS + 0.0825, 16);
        appendCylZ(pos, 0.0080, 0.0080, 0.003, 0, yS, zS + 0.0865, 14, 'bot');
        return posToGeo(pos);
      });

      // 4) flowmeterFloatGeo: Red conical float disc strictly inside sight glass
      const flowmeterFloatGeo = getSharedGeo('man_fm_float_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0068, 0.0038, 0.0055, 0, yS, -0.0018, 12, 'top');
        appendCylZ(pos, 0.0072, 0.0072, 0.0038, 0, yS, 0.0022, 12);
        return posToGeo(pos);
      });

      // 5) flowmeterLockGeo: 6 dark vertical locking slots on white collar + black internal rod + 11 graduated 0..5 L/min scale ticks
      const flowmeterLockGeo = getSharedGeo('man_fm_lock_geo_' + detail + stTag, () => {
        const pos = [];
        // 6 dark vertical locking slots around white collar (matches Blender 4.2 fm_slot)
        for (let r = 0; r < 6; r++) {
          const ra = ((r + 0.5) / 6) * Math.PI * 2;
          appendBox(pos, 0.0020, 0.0020, 0.0082, Math.cos(ra) * 0.0124, yS + Math.sin(ra) * 0.0124, zS + 0.0315);
        }
        // Internal black indicator rod
        appendCylZ(pos, 0.0014, 0.0014, 0.042, 0, yS, zS + 0.059, 8, true);
        // 11 graduated 0..5 L/min horizontal scale ticks centered on front of sight glass (1:1 with Blender 4.2)
        for (let t = 0; t < 11; t++) {
          const isMaj = (t % 2 === 0);
          const tw = isMaj ? 0.0046 : 0.0028;
          const th = isMaj ? 0.0009 : 0.0006;
          appendBox(pos, tw, 0.0008, th, 0, yS - 0.0103, zS + 0.041 + t * 0.0034);
        }
        return posToGeo(pos);
      });

      // Return & Supply Valve multi-material parts (Nickel Hex Base + Visible Golden Brass Neck Ring + Wide Fluted White Cap)
      const returnNickelThreadGeo = getSharedGeo('man_ret_nickel_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0138, 0.0138, 0.008, 0, yR, zR + 0.021, 6, 'bot');
        return posToGeo(pos);
      });

      const returnBrassBaseGeo = getSharedGeo('man_ret_brass_geo_' + detail + stTag, () => {
        const pos = [];
        // Visible golden brass neck ring right beneath the white fluted cap (r = 0.0144, matching Blender 4.2)
        appendCylZ(pos, 0.0144, 0.0144, 0.0055, 0, yR, zR + 0.02725, 16, true);
        return posToGeo(pos);
      });

      const supplyNickelThreadGeo = getSharedGeo('man_sup_nickel_geo_' + detail + stTag, () => {
        const pos = [];
        appendCylZ(pos, 0.0138, 0.0138, 0.008, 0, yS, zS + 0.021, 6, 'bot');
        return posToGeo(pos);
      });

      const supplyBrassBaseGeo = getSharedGeo('man_sup_brass_geo_' + detail + stTag, () => {
        const pos = [];
        // Visible golden brass neck ring right beneath the upper white fluted cap (bez rasxodomer / rad mode)
        appendCylZ(pos, 0.0144, 0.0144, 0.0055, 0, yS, zS + 0.02725, 16, true);
        return posToGeo(pos);
      });

      const returnBlackDotGeo = getSharedGeo('man_ret_dot_geo_' + detail + stTag, () => {
        const pos = [];
        // Internal valve pin inside cap so top of white cap stays 100% clean white
        appendCylZ(pos, 0.0025, 0.0025, 0.004, 0, yR, zR + 0.035, 6, true);
        return posToGeo(pos);
      });

      const makeCapGeo = (zCenter, yCenter) => {
        const pos = [];
        // Internal stem touching bar [zCenter + 0.017, zCenter + 0.032] so gap check is 0.00 mm
        appendCylZ(pos, 0.006, 0.006, 0.016, 0, yCenter, zCenter + 0.025, 6, true);
        // 1:1 Blender Fluted White ABS Handwheel Cap: flared bottom skirt + tapered body + 12 vertical raised ribs + rounded top bevels
        appendCylZ(pos, 0.0186, 0.0186, 0.0040, 0, yCenter, zCenter + 0.0315, 18);
        appendCylZ(pos, 0.0170, 0.0178, 0.0210, 0, yCenter, zCenter + 0.0435, 18, true);
        for (let fl = 0; fl < 12; fl++) {
          const fa = (fl / 12) * Math.PI * 2;
          appendCylZ(pos, 0.0018, 0.0019, 0.0205, Math.cos(fa) * 0.0173, yCenter + Math.sin(fa) * 0.0173, zCenter + 0.0435, 5, 'bot');
        }
        appendCylZ(pos, 0.0142, 0.0170, 0.0030, 0, yCenter, zCenter + 0.0555, 18, true);
        appendCylZ(pos, 0.0105, 0.0142, 0.0018, 0, yCenter, zCenter + 0.0579, 16, 'bot');
        appendCylZ(pos, 0.0096, 0.0096, 0.0008, 0, yCenter, zCenter + 0.0592, 16, 'bot');
        return posToGeo(pos);
      };

      const capSupplyGeo = getSharedGeo('man_cap_supply_geo_' + detail + stTag, () => makeCapGeo(zS, yS));
      const capReturnGeo = getSharedGeo('man_cap_return_geo_' + detail + stTag, () => makeCapGeo(zR, yR));

      // 1:1 Energoflex Super Protect 18/6 mm Insulation Sleeves for station mode (upper glide between manifold bars + dead-straight alternating lower comb curtain)
      const makeSuperProtectGeo = (zTop, yCenter, zEnd, rOut, isCombSupply) => {
        const pos = [], norm = [];
        const segs = detail === 'coarse' ? 12 : 20;
        const zStart = zTop + 0.004;
        if (!isCombSupply) {
          const totalLen = Math.max(0.05, zStart - zEnd);
          appendSmoothCylZ(pos, norm, rOut, rOut, totalLen, 0, yCenter, (zStart + zEnd) / 2, segs);
          return posNormToGeo(pos, norm);
        }
        // 1:1 Reference Geometry:
        // 1) Dead-straight plumb vertical drop through the entire upper window, white cap & brass neck [zStart .. -0.096]
        // 2) Hidden X-glide (-s * 0.025 m) completely occluded behind the 36 mm stainless manifold bar [-0.096 .. -0.128]
        // 3) Dead-straight plumb vertical lower comb drop [-0.128 .. zEnd] at constant (dxComb, yCenter) — ZERO forward bow!
        const dxComb = -s * 0.025;
        const nG = detail === 'coarse' ? 10 : 16;
        const s5 = (t) => t * t * t * (10 - 15 * t + 6 * t * t);
        const pts = [[0, yCenter, zStart], [0, yCenter, -0.096]];
        for (let k = 1; k <= nG; k++) {
          const t = k / nG;
          pts.push([dxComb * s5(t), yCenter, -0.096 + (-0.128 + 0.096) * t]);
        }
        if (zEnd < -0.130) pts.push([dxComb, yCenter, zEnd]);

        // Compute smooth vertex tangents & parallel-transported cross-section frames
        const Np = pts.length;
        const tans = [];
        for (let i = 0; i < Np; i++) {
          const pA = pts[Math.max(0, i - 1)], pB = pts[Math.min(Np - 1, i + 1)];
          let tx = pB[0] - pA[0], ty = pB[1] - pA[1], tz = pB[2] - pA[2];
          const tl = Math.hypot(tx, ty, tz) || 1;
          tans.push([tx / tl, ty / tl, tz / tl]);
        }
        let ux = 1, uy = 0, uz = 0;
        const t0 = tans[0];
        const d0 = ux * t0[0] + uy * t0[1] + uz * t0[2];
        ux -= d0 * t0[0]; uy -= d0 * t0[1]; uz -= d0 * t0[2];
        let ul = Math.hypot(ux, uy, uz) || 1;
        ux /= ul; uy /= ul; uz /= ul;

        const framesU = [[ux, uy, uz]];
        const framesV = [[t0[1] * uz - t0[2] * uy, t0[2] * ux - t0[0] * uz, t0[0] * uy - t0[1] * ux]];
        for (let i = 1; i < Np; i++) {
          const ti = tans[i];
          const dt = ux * ti[0] + uy * ti[1] + uz * ti[2];
          ux -= dt * ti[0]; uy -= dt * ti[1]; uz -= dt * ti[2];
          ul = Math.hypot(ux, uy, uz) || 1;
          ux /= ul; uy /= ul; uz /= ul;
          framesU.push([ux, uy, uz]);
          framesV.push([ti[1] * uz - ti[2] * uy, ti[2] * ux - ti[0] * uz, ti[0] * uy - ti[1] * ux]);
        }

        for (let ri = 0; ri < Np - 1; ri++) {
          const p0 = pts[ri], p1 = pts[ri + 1];
          const u0 = framesU[ri], v0 = framesV[ri];
          const u1 = framesU[ri + 1], v1 = framesV[ri + 1];
          for (let j = 0; j < segs; j++) {
            const a0 = (j / segs) * Math.PI * 2, a1 = ((j + 1) / segs) * Math.PI * 2;
            const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            const n00x = u0[0] * c0 + v0[0] * s0, n00y = u0[1] * c0 + v0[1] * s0, n00z = u0[2] * c0 + v0[2] * s0;
            const n01x = u0[0] * c1 + v0[0] * s1, n01y = u0[1] * c1 + v0[1] * s1, n01z = u0[2] * c1 + v0[2] * s1;
            const n10x = u1[0] * c0 + v1[0] * s0, n10y = u1[1] * c0 + v1[1] * s0, n10z = u1[2] * c0 + v1[2] * s0;
            const n11x = u1[0] * c1 + v1[0] * s1, n11y = u1[1] * c1 + v1[1] * s1, n11z = u1[2] * c1 + v1[2] * s1;

            const x0t = p0[0] + n00x * rOut, y0t = p0[1] + n00y * rOut, z0t = p0[2] + n00z * rOut;
            const x1t = p0[0] + n01x * rOut, y1t = p0[1] + n01y * rOut, z1t = p0[2] + n01z * rOut;
            const x0b = p1[0] + n10x * rOut, y0b = p1[1] + n10y * rOut, z0b = p1[2] + n10z * rOut;
            const x1b = p1[0] + n11x * rOut, y1b = p1[1] + n11y * rOut, z1b = p1[2] + n11z * rOut;

            pos.push(
              x0b, y0b, z0b,  x1b, y1b, z1b,  x1t, y1t, z1t,
              x0b, y0b, z0b,  x1t, y1t, z1t,  x0t, y0t, z0t
            );
            norm.push(
              n10x, n10y, n10z,  n11x, n11y, n11z,  n01x, n01y, n01z,
              n10x, n10y, n10z,  n01x, n01y, n01z,  n00x, n00y, n00z
            );
            if (ri === 0) {
              pos.push(p0[0], p0[1], p0[2], x0t, y0t, z0t, x1t, y1t, z1t);
              norm.push(0, 0, 1, 0, 0, 1, 0, 0, 1);
            }
            if (ri === Np - 2) {
              pos.push(p1[0], p1[1], p1[2], x1b, y1b, z1b, x0b, y0b, z0b);
              norm.push(0, 0, -1, 0, 0, -1, 0, 0, -1);
            }
          }
        }
        return posNormToGeo(pos, norm);
      };

      const nippleInstS = new THREE.InstancedMesh(nippleGeoS, activeMaterials.nickel, outlets);
      const nippleInstR = new THREE.InstancedMesh(nippleGeoR, activeMaterials.nickel, outlets);
      const euroBrassInstS = new THREE.InstancedMesh(euroBrassGeoS, activeMaterials.nickel, outlets);
      const euroBrassInstR = new THREE.InstancedMesh(euroBrassGeoR, activeMaterials.nickel, outlets);
      const retBrassInst = new THREE.InstancedMesh(returnBrassBaseGeo, activeMaterials.brass, outlets);
      const retNickelInst = new THREE.InstancedMesh(returnNickelThreadGeo, activeMaterials.nickel, outlets);
      const retDotInst = new THREE.InstancedMesh(returnBlackDotGeo, activeMaterials.black, outlets);

      const capMat = activeMaterials.capWhite || activeMaterials.radiatorWhite;
      let fmBaseInst, fmGlassInst, fmFloatInst, fmCapInst, fmLockInst, capSupplyInst, supBrassInst, supNickelInst;
      let spInstS, spInstR;
      if (kind === 'ufh') {
        fmBaseInst = new THREE.InstancedMesh(flowmeterBaseGeo, activeMaterials.nickel, outlets);
        fmGlassInst = new THREE.InstancedMesh(flowmeterGlassGeo, activeMaterials.glass, outlets);
        fmFloatInst = new THREE.InstancedMesh(flowmeterFloatGeo, activeMaterials.red, outlets);
        fmCapInst = new THREE.InstancedMesh(flowmeterCapGeo, capMat, outlets);
        fmLockInst = new THREE.InstancedMesh(flowmeterLockGeo, activeMaterials.black, outlets);
      } else {
        supNickelInst = new THREE.InstancedMesh(supplyNickelThreadGeo, activeMaterials.nickel, outlets);
        supBrassInst = new THREE.InstancedMesh(supplyBrassBaseGeo, activeMaterials.brass, outlets);
        capSupplyInst = new THREE.InstancedMesh(capSupplyGeo, capMat, outlets);
      }
      if (isStation) {
        const spR = 0.0108;
        const spGeoS = getSharedGeo('man_sp_s_' + kind + '_' + inlet + '_' + detail, () => makeSuperProtectGeo(zS - drop, yS, zTrench, spR, true));
        const spGeoR = getSharedGeo('man_sp_r_' + kind + '_' + inlet + '_' + detail, () => makeSuperProtectGeo(zR - drop, yR, zTrench, spR, false));
        spInstS = new THREE.InstancedMesh(spGeoS, activeMaterials.superProtectRed, outlets);
        spInstR = new THREE.InstancedMesh(spGeoR, activeMaterials.superProtectBlue, outlets);
      }
      const capInstR = new THREE.InstancedMesh(capReturnGeo, capMat, outlets);

      const dummy = new THREE.Object3D();
      for (let i = 1; i <= outlets; i++) {
        const x = (i - half) * dm.pitch;
        dummy.position.set(x, 0, 0);
        dummy.updateMatrix();
        nippleInstS.setMatrixAt(i - 1, dummy.matrix);
        nippleInstR.setMatrixAt(i - 1, dummy.matrix);
        euroBrassInstS.setMatrixAt(i - 1, dummy.matrix);
        euroBrassInstR.setMatrixAt(i - 1, dummy.matrix);
        retBrassInst.setMatrixAt(i - 1, dummy.matrix);
        retNickelInst.setMatrixAt(i - 1, dummy.matrix);
        retDotInst.setMatrixAt(i - 1, dummy.matrix);
        capInstR.setMatrixAt(i - 1, dummy.matrix);
        if (isStation) {
          spInstS.setMatrixAt(i - 1, dummy.matrix);
          spInstR.setMatrixAt(i - 1, dummy.matrix);
        }

        if (kind === 'ufh') {
          fmBaseInst.setMatrixAt(i - 1, dummy.matrix);
          fmGlassInst.setMatrixAt(i - 1, dummy.matrix);
          fmCapInst.setMatrixAt(i - 1, dummy.matrix);
          fmLockInst.setMatrixAt(i - 1, dummy.matrix);

          const floatZ = zS + 0.073;
          dummy.position.set(x, 0, floatZ);
          dummy.updateMatrix();
          fmFloatInst.setMatrixAt(i - 1, dummy.matrix);
        } else {
          supNickelInst.setMatrixAt(i - 1, dummy.matrix);
          supBrassInst.setMatrixAt(i - 1, dummy.matrix);
          capSupplyInst.setMatrixAt(i - 1, dummy.matrix);
        }
      }

      nippleInstS.instanceMatrix.needsUpdate = true;
      nippleInstR.instanceMatrix.needsUpdate = true;
      euroBrassInstS.instanceMatrix.needsUpdate = true;
      euroBrassInstR.instanceMatrix.needsUpdate = true;
      retBrassInst.instanceMatrix.needsUpdate = true;
      retNickelInst.instanceMatrix.needsUpdate = true;
      retDotInst.instanceMatrix.needsUpdate = true;
      capInstR.instanceMatrix.needsUpdate = true;
      if (isStation) {
        spInstS.instanceMatrix.needsUpdate = true;
        spInstR.instanceMatrix.needsUpdate = true;
      }
      if (kind === 'ufh') {
        fmBaseInst.instanceMatrix.needsUpdate = true;
        fmGlassInst.instanceMatrix.needsUpdate = true;
        fmFloatInst.instanceMatrix.needsUpdate = true;
        fmCapInst.instanceMatrix.needsUpdate = true;
        fmLockInst.instanceMatrix.needsUpdate = true;
      } else {
        supNickelInst.instanceMatrix.needsUpdate = true;
        supBrassInst.instanceMatrix.needsUpdate = true;
        capSupplyInst.instanceMatrix.needsUpdate = true;
      }

      attachMesh(grp, nippleInstS, 'fitting', 'nipple.s');
      attachMesh(grp, nippleInstR, 'fitting', 'nipple.r');
      attachMesh(grp, euroBrassInstS, 'fitting', 'eurocone.brass.s');
      attachMesh(grp, euroBrassInstR, 'fitting', 'eurocone.brass.r');
      attachMesh(grp, retBrassInst, 'valve', 'valve.return.base');
      attachMesh(grp, retNickelInst, 'valve', 'valve.return.thread');
      attachMesh(grp, retDotInst, 'valve', 'valve.return.dot');
      if (isStation) {
        attachMesh(grp, spInstS, 'pipe', 'superprotect.s');
        attachMesh(grp, spInstR, 'pipe', 'superprotect.r');
      }
      if (kind === 'ufh') {
        attachMesh(grp, fmBaseInst, 'accessory', 'flowmeter.base');
        attachMesh(grp, fmGlassInst, 'accessory', 'flowmeter.glass');
        attachMesh(grp, fmFloatInst, 'accessory', 'flowmeter.float');
        attachMesh(grp, fmCapInst, 'accessory', 'flowmeter.cap');
        attachMesh(grp, fmLockInst, 'accessory', 'flowmeter.lock');
      } else {
        attachMesh(grp, supNickelInst, 'valve', 'valve.supply.thread');
        attachMesh(grp, supBrassInst, 'valve', 'valve.supply.base');
        attachMesh(grp, capSupplyInst, 'valve', 'cap.supply');
      }
      attachMesh(grp, capInstR, 'valve', 'cap');

      // 3. INLET BALL VALVES, 1" BRASS EXTENSION, HANDLES, FRONT THERMOMETERS, KOMBI MUFTA & INSULATED RISERS
      const makeBallValveGeo = (isLeft) => {
        const pos = [];
        const rBody = 0.0185;
        const vLen = dm.valveLen;
        const x0 = isLeft ? 0 : -vLen;
        const x1 = isLeft ? vLen : 0;
        const segs = 16;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
          const y0 = Math.cos(a0) * rBody, z0 = Math.sin(a0) * rBody;
          const y1 = Math.cos(a1) * rBody, z1 = Math.sin(a1) * rBody;
          pos.push(
            x0, y0, z0,  x0, y1, z1,  x1, y1, z1,
            x0, y0, z0,  x1, y1, z1,  x1, y0, z0
          );
        }
        const capX = isLeft ? vLen : -vLen;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
          pos.push(
            capX, 0, 0,
            capX, Math.cos(isLeft ? a0 : a1) * rBody, Math.sin(isLeft ? a0 : a1) * rBody,
            capX, Math.cos(isLeft ? a1 : a0) * rBody, Math.sin(isLeft ? a1 : a0) * rBody
          );
        }
        return posToGeo(pos);
      };

      const getBvGeo = (isLeft, isAngle) => {
        const key = (isAngle ? 'angle_' : '') + 'ball_valve_geo_' + (isLeft ? 'L' : 'R') + '_' + detail;
        return getSharedGeo(key, () => {
          const base = detail !== 'coarse' && parsedGeometries['collector_ball_valve.obj'];
          if (base) {
            const g = base.clone();
            if (isAngle) {
              // Convert 1:1 Blender straight ball valve into 1:1 90° angle ball valve:
              // 1) Compress outer horizontal socket beyond x = 0.0565 to exact 0.0600 cap length
              g.computeBoundingBox();
              const maxX0 = g.boundingBox.max.x || 0.072;
              const scaleCap = maxX0 > 0.0565 ? (0.0600 - 0.0565) / (maxX0 - 0.0565) : 0.14;
              const pAttr = g.attributes.position;
              for (let i = 0; i < pAttr.count; i++) {
                const vx = pAttr.getX(i);
                if (vx > 0.0565) {
                  pAttr.setX(i, 0.0565 + (vx - 0.0565) * scaleCap);
                }
              }
              pAttr.needsUpdate = true;
              computeCreaseNormals(g, 32, THREE);
              // 2) Append the downward forged angle-valve outlet neck + octagonal collar (extending down to z = -0.0320 so valve Z bbox is symmetric [-0.032, +0.032])
              const neckPos = [];
              appendCylZ(neckPos, 0.0195, 0.0195, 0.018, 0.035, 0, -0.023, 24);
              appendCylZ(neckPos, 0.0218, 0.0218, 0.006, 0.035, 0, -0.029, 8);
              const neckGeo = posToGeo(neckPos);
              const p1 = g.attributes.position.array, n1 = g.attributes.normal.array;
              const p2 = neckGeo.attributes.position.array, n2 = neckGeo.attributes.normal.array;
              const mp = new Float32Array(p1.length + p2.length);
              const mn = new Float32Array(n1.length + n2.length);
              mp.set(p1, 0); mp.set(p2, p1.length);
              mn.set(n1, 0); mn.set(n2, n1.length);
              const mg = new THREE.BufferGeometry();
              mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
              mg.setAttribute('normal', new THREE.BufferAttribute(mn, 3));
              mg.computeBoundingBox();
              return isLeft ? mg : mirrorGeoX(mg, THREE);
            }
            return isLeft ? g : mirrorGeoX(g, THREE);
          }
          return makeBallValveGeo(isLeft);
        });
      };

      const bvGeoS = getBvGeo(inlet === 'L', isSupplyAngle);
      const bvGeoR = getBvGeo(inlet === 'L', isReturnAngle);

      const vBaseX_S = s * (L / 2 + nut + extS);
      const vBaseX_R = s * (L / 2 + nut);

      const vSupply = new THREE.Mesh(bvGeoS, activeMaterials.nickel);
      vSupply.position.set(vBaseX_S, yS, zS);
      attachMesh(grp, vSupply, 'valve', 'ballvalve.in.s');

      const vReturn = new THREE.Mesh(bvGeoR, activeMaterials.nickel);
      vReturn.position.set(vBaseX_R, yR, zR);
      attachMesh(grp, vReturn, 'valve', 'ballvalve.in.r');

      const stemOffsetS = 0.035;
      const stemOffsetR = 0.035;
      const hX_S = vBaseX_S + s * stemOffsetS;
      const hX_R = vBaseX_R + s * stemOffsetR;
      const riserX_S = isSupplyAngle ? hX_S : (vBaseX_S + s * (isPprInlet ? 0.168 : 0.128));
      const riserX_R = isReturnAngle ? hX_R : (vBaseX_R + s * (isPprInlet ? 0.168 : 0.128));
      const zTopPipe_S = isSupplyAngle ? (zS - (isPprInlet ? 0.088 : 0.076)) : (zS - 0.038);
      const zTopPipe_R = isReturnAngle ? (zR - (isPprInlet ? 0.088 : 0.076)) : (zR - 0.038);

      const zTrenchS = (isStation && kind === 'ufh') ? -0.397 : zTrench;
      const zTrenchR = (isStation && kind === 'ufh') ? -0.397 : zTrench;
      const floorOutDx = isPprInlet ? 0.032 : 0.038;

      const ports = isStation ? [
        {
          id: 'in.s',
          role: 'supply',
          dn: kind === 'ufh' ? 25 : 20,
          pos: [round(xinS, 4), round(yS, 4), round(zS, 4)],
          dir: [s, 0, 0],
          floorPos: floorFront
            ? [round(riserX_S, 4), round(yS - floorOutDx, 4), round(zTrenchS, 4)]
            : [round(riserX_S + s * floorOutDx, 4), round(yS, 4), round(zTrenchS, 4)],
          ...(floorFront ? { floorDir: [0, -1, 0] } : {})
        },
        {
          id: 'in.r',
          role: 'return',
          dn: kind === 'ufh' ? 25 : 20,
          pos: [round(xinR, 4), round(yR, 4), round(zR, 4)],
          dir: [s, 0, 0],
          floorPos: floorFront
            ? [round(riserX_R, 4), round(yR - floorOutDx, 4), round(zTrenchR, 4)]
            : [round(riserX_R + s * floorOutDx, 4), round(yR, 4), round(zTrenchR, 4)],
          ...(floorFront ? { floorDir: [0, -1, 0] } : {})
        }
      ] : rawPorts;

      if (isStation) {
        for (let i = 1; i <= outlets; i++) {
          const x = (i - half) * dm.pitch;
          ports.push(
            { id: 'o' + i + '.s', pos: [round(x, 4), round(yS, 4), round(zS - drop, 4)], dir: [0, 0, -1], dn: 16 },
            { id: 'o' + i + '.r', pos: [round(x, 4), round(yR, 4), round(zR - drop, 4)], dir: [0, 0, -1], dn: 16 }
          );
        }
      }

      // INLET CONNECTORS MUST BE FIRST (to match ports[0] and ports[1] in kollektorPortsLocal)
      connectors.push({
        id: 'in.s',
        role: 'supply',
        dn: kind === 'ufh' ? 25 : 20,
        pos: [round(xinS, 4), round(yS, 4), round(zS, 4)],
        dir: [s, 0, 0],
        part: 'ballvalve.in.s'
      });
      connectors.push({
        id: 'in.r',
        role: 'return',
        dn: kind === 'ufh' ? 25 : 20,
        pos: [round(xinR, 4), round(yR, 4), round(zR, 4)],
        dir: [s, 0, 0],
        part: 'ballvalve.in.r'
      });

      // OUTLET CONNECTORS (o1.s, o1.r, ...)
      for (let i = 1; i <= outlets; i++) {
        const x = (i - half) * dm.pitch;
        connectors.push({
          id: 'o' + i + '.s',
          pos: [round(x, 4), round(yS, 4), round(zS - drop, 4)],
          dir: [0, 0, -1],
          dn: 16,
          part: 'nipple.s',
          instance: i - 1
        });
        connectors.push({
          id: 'o' + i + '.r',
          pos: [round(x, 4), round(yR, 4), round(zR - drop, 4)],
          dir: [0, 0, -1],
          dn: 16,
          part: 'nipple.r',
          instance: i - 1
        });
      }

      // Butterfly handles (touch top of valve stem, 32 mm above bar axis, 1:1 with Blender 4.2)
      const getHandleGeo = (isRightInlet) => {
        const key = 'handle_obj_' + (isRightInlet ? 'R' : 'L') + '_' + detail;
        return getSharedGeo(key, () => {
          const base = detail !== 'coarse' && parsedGeometries['ball_valve_butterfly_handle.obj'];
          if (base) {
            return isRightInlet ? base.clone() : mirrorGeoX(base, THREE);
          }
          const g = new THREE.BoxGeometry(0.052, 0.016, 0.016);
          g.translate(0, 0, 0.008);
          return g;
        });
      };
      const handleGeo = getHandleGeo(s === 1);

      const stemTopZ = 0.032;
      const hSupply = new THREE.Mesh(handleGeo, activeMaterials.red);
      hSupply.position.set(hX_S, yS, zS + stemTopZ);
      attachMesh(grp, hSupply, 'valve', 'handle.in.s');

      const hReturn = new THREE.Mesh(handleGeo, activeMaterials.blue);
      hReturn.position.set(hX_R, yR, zR + stemTopZ);
      attachMesh(grp, hReturn, 'valve', 'handle.in.r');

      // Front-facing Circular 0-80 °C Dial Thermometers (on front -Y face of valve body, with planar X-Z UV map)
      const thermoGeo = getSharedGeo('man_thermo_face_geo_' + detail, () => {
        const pos = [];
        const rDial = 0.0184;
        appendCylY(pos, rDial, 0.013, 0, -0.0010, 0, 28);
        const g = posToGeo(pos);
        const pAttr = g.attributes.position;
        const uvs = new Float32Array(pAttr.count * 2);
        for (let i = 0; i < pAttr.count; i++) {
          const vx = pAttr.getX(i);
          const vz = pAttr.getZ(i);
          uvs[i * 2] = Math.max(0, Math.min(1, 0.5 + vx / (2 * rDial)));
          uvs[i * 2 + 1] = Math.max(0, Math.min(1, 0.5 + vz / (2 * rDial)));
        }
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        return g;
      });
      const thermoCaseGeo = getSharedGeo('man_thermo_case_geo_' + detail, () => {
        const pos = [];
        appendCylY(pos, 0.0222, 0.011, 0, 0.001, 0, 28);
        // Hollow stepped front chrome bezel ring framing the 0-80 °C dial face (rIn = 0.0182, rOut = 0.0204, y = -0.0080 .. -0.0045)
        const n = 28, rIn = 0.0182, rOut = 0.0204, yF = -0.0080, yB = -0.0045;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
          const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const x0o = c0 * rOut, z0o = s0 * rOut, x1o = c1 * rOut, z1o = s1 * rOut;
          const x0i = c0 * rIn,  z0i = s0 * rIn,  x1i = c1 * rIn,  z1i = s1 * rIn;
          pos.push(
            // Outer cylinder wall
            x0o, yF, z0o,  x0o, yB, z0o,  x1o, yB, z1o,
            x0o, yF, z0o,  x1o, yB, z1o,  x1o, yF, z1o,
            // Front annulus face (-Y)
            x0i, yF, z0i,  x0o, yF, z0o,  x1o, yF, z1o,
            x0i, yF, z0i,  x1o, yF, z1o,  x1i, yF, z1i,
            // Inner bezel step wall
            x0i, yB, z0i,  x0i, yF, z0i,  x1i, yF, z1i,
            x0i, yB, z0i,  x1i, yF, z1i,  x1i, yB, z1i
          );
        }
        return posToGeo(pos);
      });
      const thermoNeedleGeo = getSharedGeo('man_thermo_needle_geo_' + detail, () => {
        const pos = [];
        // Center pivot boss on the front -Y face (y = -0.0079); pointer & 0..80°C numbers are rendered crisply by thermoDial texture
        appendCylY(pos, 0.0022, 0.0010, 0, -0.0079, 0, 12);
        // Also add top butterfly handle fixing screw heads at (0, +0.021, +0.0475) relative to thermometer center (hX, yBar - 0.021, zBar)
        appendCylZ(pos, 0.0046, 0.0046, 0.0020, 0, 0.021, 0.0475, 14);
        return posToGeo(pos);
      });

      const dialMat = activeMaterials.thermoDial || activeMaterials.white;
      const thSupply = new THREE.Mesh(thermoGeo, dialMat);
      thSupply.position.set(hX_S, yS - 0.021, zS);
      attachMesh(grp, thSupply, 'accessory', 'thermometer.in.s');

      const thReturn = new THREE.Mesh(thermoGeo, dialMat);
      thReturn.position.set(hX_R, yR - 0.021, zR);
      attachMesh(grp, thReturn, 'accessory', 'thermometer.in.r');

      const thCaseS = new THREE.Mesh(thermoCaseGeo, activeMaterials.chrome);
      thCaseS.position.set(hX_S, yS - 0.021, zS);
      attachMesh(grp, thCaseS, 'accessory', 'thermometer.case.s');

      const thCaseR = new THREE.Mesh(thermoCaseGeo, activeMaterials.chrome);
      thCaseR.position.set(hX_R, yR - 0.021, zR);
      attachMesh(grp, thCaseR, 'accessory', 'thermometer.case.r');

      const thNeedleS = new THREE.Mesh(thermoNeedleGeo, activeMaterials.black);
      thNeedleS.position.set(hX_S, yS - 0.021, zS);
      attachMesh(grp, thNeedleS, 'accessory', 'thermometer.needle.s');

      const thNeedleR = new THREE.Mesh(thermoNeedleGeo, activeMaterials.black);
      thNeedleR.position.set(hX_R, yR - 0.021, zR);
      attachMesh(grp, thNeedleR, 'accessory', 'thermometer.needle.r');

      // 1:1 Collector Inlet Plumbing Assembly (supports PPR Kombi Mufta & MP/Inox/Steel Brass Press-Axial Fittings)
      if (isStation) {
        // a) 1" Brass 50 mm Extension (Удлинитель) + SW 38 Brass Hex Collars (+ Forged Brass Transition / 90° Elbow Hubs for non-PPR)
        const inletBrassGeo = getSharedGeo('man_inlet_brass_' + inlet + '_' + Math.round(L * 1000) + stTag, () => {
          const pos = [];
          if (extS > 0.001) {
            const xStartS = s * (L / 2 + nut);
            const xMidExt = xStartS + s * (extS / 2);
            appendCylX(pos, 0.0172, extS + 0.004, xMidExt, yS, zS, 24);
            appendCylX(pos, 0.0220, 0.014, xMidExt, yS, zS, 6);
            appendCylX(pos, 0.0185, 0.006, xStartS + s * 0.008, yS, zS, 24);
            appendCylX(pos, 0.0185, 0.006, xStartS + s * (extS - 0.008), yS, zS, 24);
          }
          const addBrassAdapter = (vBaseX, hx, rx, hy, zBar, isAngle, zBotLine) => {
            if (isAngle) {
              appendCylZ(pos, 0.0218, 0.0218, 0.016, hx, hy, zBar - 0.041, 6);
              if (!isPprInlet) {
                appendCylZ(pos, 0.0174, 0.0174, 0.010, hx, hy, zBar - 0.052, 24);
              }
            } else {
              appendCylX(pos, 0.0218, 0.016, vBaseX + s * 0.082, hy, zBar, 6);
              if (!isPprInlet) {
                appendCylX(pos, 0.0162, 0.036, rx - s * 0.018, hy, zBar, 20);
                appendCylZ(pos, 0.0162, 0.0162, 0.024, rx, hy, zBar - 0.012, 20);
              }
            }
            if (!isPprInlet) {
              // Forged Brass 90° Press Elbow hub at zBotLine
              appendCylZ(pos, 0.0152, 0.0152, 0.022, rx, hy, zBotLine + 0.009, 20);
              if (floorFront) {
                appendCylY(pos, 0.0152, 0.022, rx, hy - 0.009, zBotLine, 20);
                appendCylX(pos, 0.0158, 0.029, rx, hy, zBotLine, 20);
              } else {
                appendCylX(pos, 0.0152, 0.022, rx + s * 0.009, hy, zBotLine, 20);
                appendCylY(pos, 0.0158, 0.029, rx, hy, zBotLine, 20);
              }
            }
          };
          addBrassAdapter(vBaseX_S, hX_S, riserX_S, yS, zS, isSupplyAngle, zTrenchS);
          addBrassAdapter(vBaseX_R, hX_R, riserX_R, yR, zR, isReturnAngle, zTrenchR);
          return posToGeo(pos);
        });
        attachMesh(grp, new THREE.Mesh(inletBrassGeo, activeMaterials.brass), 'fitting', 'inlet.brass');

        if (isPprInlet) {
          // b1) 1:1 Blender Wavin Pilsa PP-RCT D32 Kombi Mufta sockets + Upper 90° Toroidal Elbows + Riser pipes + Floor 90° Toroidal Elbows
          const inletPprGeo = getSharedGeo('man_inlet_ppr_' + inlet + '_' + Math.round(L * 1000) + stTag, () => {
            const pos = [];
            const baseKombi = detail !== 'coarse' && parsedGeometries['pilsa_kombi_mufta.obj'];
            const baseOtvod = detail !== 'coarse' && parsedGeometries['pilsa_otvod_90.obj'];

            const appendTransformedGeo = (srcGeo, rotY, flipX, flipZ, tx, ty, tz, rotZ) => {
              const g = srcGeo.clone();
              if (rotZ) g.rotateZ(rotZ);
              if (rotY) g.rotateY(rotY);
              const pAttr = g.attributes.position;
              const flipCount = (flipX ? 1 : 0) + (flipZ ? 1 : 0);
              const sx = flipX ? -1 : 1;
              const sz = flipZ ? -1 : 1;
              for (let i = 0; i < pAttr.count; i += 3) {
                const x0 = pAttr.getX(i) * sx + tx, y0 = pAttr.getY(i) + ty, z0 = pAttr.getZ(i) * sz + tz;
                const x1 = pAttr.getX(i + 1) * sx + tx, y1 = pAttr.getY(i + 1) + ty, z1 = pAttr.getZ(i + 1) * sz + tz;
                const x2 = pAttr.getX(i + 2) * sx + tx, y2 = pAttr.getY(i + 2) + ty, z2 = pAttr.getZ(i + 2) * sz + tz;
                if (flipCount === 1) {
                  pos.push(x0, y0, z0, x2, y2, z2, x1, y1, z1);
                } else {
                  pos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
                }
              }
            };

            const addLinePpr = (vBaseX, hx, rx, hy, zBar, isAngle, zTopPipe, zBotLine) => {
              if (isAngle) {
                if (baseKombi) {
                  appendTransformedGeo(baseKombi, 0, false, false, hx, hy, zBar - 0.060);
                } else {
                  appendCylZ(pos, 0.0232, 0.0232, 0.040, hx, hy, zBar - 0.068, 24);
                  appendCylZ(pos, 0.0245, 0.0245, 0.004, hx, hy, zBar - 0.088, 24);
                }
              } else {
                if (baseKombi && baseOtvod) {
                  appendTransformedGeo(baseKombi, s * (-Math.PI / 2), false, false, vBaseX + s * 0.102, hy, zBar);
                  appendCylX(pos, 0.0165, 0.024, vBaseX + s * 0.130, hy, zBar, 24);
                  appendTransformedGeo(baseOtvod, 0, s === 1, false, rx, hy, zBar);
                } else {
                  appendCylX(pos, 0.0232, 0.038, vBaseX + s * 0.108, hy, zBar, 24);
                  appendCylX(pos, 0.0228, 0.034, rx - s * 0.006, hy, zBar, 24);
                  appendCylZ(pos, 0.0228, 0.0228, 0.042, rx, hy, zBar - 0.021, 24);
                }
              }
              const pLen = zTopPipe - zBotLine;
              appendCylZ(pos, 0.0160, 0.0160, pLen, rx, hy, (zTopPipe + zBotLine) / 2, 16);
              if (baseOtvod) {
                if (floorFront) {
                  appendTransformedGeo(baseOtvod, 0, false, true, rx, hy, zBotLine, -Math.PI / 2);
                } else {
                  appendTransformedGeo(baseOtvod, 0, s === -1, true, rx, hy, zBotLine);
                }
              } else {
                appendCylZ(pos, 0.0225, 0.0225, 0.036, rx, hy, zBotLine + 0.018, 24);
                if (floorFront) {
                  appendCylY(pos, 0.0225, 0.036, rx, hy - 0.016, zBotLine, 24);
                } else {
                  appendCylX(pos, 0.0225, 0.036, rx + s * 0.016, hy, zBotLine, 24);
                }
              }
            };
            addLinePpr(vBaseX_S, hX_S, riserX_S, yS, zS, isSupplyAngle, zTopPipe_S, zTrenchS);
            addLinePpr(vBaseX_R, hX_R, riserX_R, yR, zR, isReturnAngle, zTopPipe_R, zTrenchR);
            const g = posToGeo(pos);
            computeCreaseNormals(g, 28, THREE);
            return g;
          });
          attachMesh(grp, new THREE.Mesh(inletPprGeo, activeMaterials.pilsaWhite), 'fitting', 'inlet.ppr');
        } else {
          // b2) 1:1 Stainless Steel Crimp Press Sleeves (Гильзы прессовые 26 мм) + Inner MP/Inox/Steel Riser Pipes
          const inletPressGeo = getSharedGeo('man_inlet_press_' + inlet + '_' + Math.round(L * 1000) + stTag, () => {
            const pos = [];
            const addPressSleeves = (rx, hy, zBar, isAngle, zBotLine) => {
              if (isAngle) {
                // Upper transition press sleeve + 2 radial crimp rings [zBar - 0.077 .. zBar - 0.055]
                appendCylZ(pos, 0.0158, 0.0158, 0.022, rx, hy, zBar - 0.066, 24);
                appendCylZ(pos, 0.0165, 0.0165, 0.003, rx, hy, zBar - 0.061, 24);
                appendCylZ(pos, 0.0165, 0.0165, 0.003, rx, hy, zBar - 0.071, 24);
              } else {
                appendCylZ(pos, 0.0158, 0.0158, 0.020, rx, hy, zBar - 0.028, 24);
              }
              // Floor 90° press elbow vertical & horizontal stainless sleeves + radial crimp rings
              appendCylZ(pos, 0.0158, 0.0158, 0.022, rx, hy, zBotLine + 0.029, 24);
              appendCylZ(pos, 0.0165, 0.0165, 0.003, rx, hy, zBotLine + 0.025, 24);
              appendCylZ(pos, 0.0165, 0.0165, 0.003, rx, hy, zBotLine + 0.034, 24);
              if (floorFront) {
                appendCylY(pos, 0.0158, 0.022, rx, hy - 0.029, zBotLine, 24);
                appendCylY(pos, 0.0165, 0.003, rx, hy - 0.025, zBotLine, 24);
                appendCylY(pos, 0.0165, 0.003, rx, hy - 0.034, zBotLine, 24);
              } else {
                appendCylX(pos, 0.0158, 0.022, rx + s * 0.029, hy, zBotLine, 24);
                appendCylX(pos, 0.0165, 0.003, rx + s * 0.025, hy, zBotLine, 24);
                appendCylX(pos, 0.0165, 0.003, rx + s * 0.034, hy, zBotLine, 24);
              }
            };
            addPressSleeves(riserX_S, yS, zS, isSupplyAngle, zTrenchS);
            addPressSleeves(riserX_R, yR, zR, isReturnAngle, zTrenchR);
            return posToGeo(pos);
          });
          attachMesh(grp, new THREE.Mesh(inletPressGeo, activeMaterials.nickel), 'fitting', 'inlet.press');

          const inletPipeGeo = getSharedGeo('man_inlet_mp_' + inlet + '_' + Math.round(L * 1000) + stTag, () => {
            const pos = [];
            const pLenS = Math.max(0.04, zTopPipe_S - zTrenchS);
            const pLenR = Math.max(0.04, zTopPipe_R - zTrenchR);
            appendCylZ(pos, 0.0130, 0.0130, pLenS, riserX_S, yS, (zTopPipe_S + zTrenchS) / 2, 16);
            appendCylZ(pos, 0.0130, 0.0130, pLenR, riserX_R, yR, (zTopPipe_R + zTrenchR) / 2, 16);
            return posToGeo(pos);
          });
          const rPipeMat = (pipeMat === 'mp') ? activeMaterials.white : activeMaterials.chrome;
          attachMesh(grp, new THREE.Mesh(inletPipeGeo, rPipeMat), 'pipe', 'inlet.pipe');
        }

        // d) Continuous Red & Blue Energoflex Super Protect Riser Insulation (flush all the way into fittings, zero exposed gap)
        const makeRiserInsGeo = (rx, hy, zTopPipe, zBotLine) => {
          const pos = [], norm = [];
          const zTopIns = zTopPipe + 0.002;
          const zBotIns = zBotLine + (isPprInlet ? 0.036 : 0.039);
          const rIns = isPprInlet ? 0.0215 : 0.0185;
          const insLen = Math.max(0.04, zTopIns - zBotIns);
          appendSmoothCylZ(pos, norm, rIns, rIns, insLen, rx, hy, (zTopIns + zBotIns) / 2, 24);
          return posNormToGeo(pos, norm);
        };
        const insSupplyGeo = getSharedGeo('man_riser_ins_s_' + inlet + '_' + Math.round(L * 1000) + stTag, () => makeRiserInsGeo(riserX_S, yS, zTopPipe_S, zTrenchS));
        const insReturnGeo = getSharedGeo('man_riser_ins_r_' + inlet + '_' + Math.round(L * 1000) + stTag, () => makeRiserInsGeo(riserX_R, yR, zTopPipe_R, zTrenchR));
        attachMesh(grp, new THREE.Mesh(insSupplyGeo, activeMaterials.superProtectRed), 'pipe', 'riser.ins.s');
        attachMesh(grp, new THREE.Mesh(insReturnGeo, activeMaterials.superProtectBlue), 'pipe', 'riser.ins.r');
      }

      // 4. AIR VENT & DRAIN END GROUPS (1" Nickel-Plated Automatic Air Vent & Swivel Drain Cock at opposite end from inlet)
      const makeEndGroupGeo = (isLeft) => {
        const pos = [];
        const eLen = dm.endLen;
        const x0 = isLeft ? 0 : -eLen;
        const x1 = isLeft ? eLen : 0;
        const midX = (x0 + x1) / 2;
        appendCylX(pos, 0.016, eLen, midX, 0, 0, 12);
        appendCylZ(pos, 0.0185, 0.0185, 0.052, midX, 0, 0.042, 16);
        appendCylZ(pos, 0.0125, 0.0125, 0.032, midX, 0, -0.022, 12);
        return posToGeo(pos);
      };

      const endGroupBaseX = -s * (L / 2 + nut);
      const isEndGroupRight = (s === -1);

      const getEgGeo = (isRight) => {
        const key = 'endgroup_obj_' + (isRight ? 'R' : 'L') + '_' + detail;
        return getSharedGeo(key, () => {
          const base = detail !== 'coarse' && parsedGeometries['air_vent_drain_group.obj'];
          if (base) {
            return isRight ? base.clone() : mirrorGeoX(base, THREE);
          }
          return makeEndGroupGeo(isRight);
        });
      };

      const egGeo = getEgGeo(isEndGroupRight);

      const egSupply = new THREE.Mesh(egGeo, activeMaterials.nickel);
      egSupply.position.set(endGroupBaseX, yS, zS);
      attachMesh(grp, egSupply, 'accessory', 'endgroup.supply');

      const egReturn = new THREE.Mesh(egGeo, activeMaterials.nickel);
      egReturn.position.set(endGroupBaseX, yR, zR);
      attachMesh(grp, egReturn, 'accessory', 'endgroup.return');

      const egCapGeo = getSharedGeo('man_eg_caps_' + inlet + '_' + Math.round(L * 1000) + stTag, () => {
        const pos = [];
        const xVent = endGroupBaseX - s * 0.021;
        const addBlackCapsAndLoop = (yBar, zBar) => {
          // Wide black knurled top cap cover on automatic air vent pot + 16 knurling ribs + off-center black stem cap
          appendCylZ(pos, 0.0204, 0.0204, 0.010, xVent, yBar, zBar + 0.074, 24);
          for (let kr = 0; kr < 16; kr++) {
            const ka = (kr / 16) * Math.PI * 2;
            appendBox(pos, 0.0020, 0.0020, 0.0095, xVent + Math.cos(ka) * 0.0202, yBar + Math.sin(ka) * 0.0202, zBar + 0.074);
          }
          appendCylZ(pos, 0.0050, 0.0050, 0.006, xVent - s * 0.0055, yBar, zBar + 0.082, 14);
          appendCylZ(pos, 0.0064, 0.0064, 0.009, xVent - s * 0.0055, yBar, zBar + 0.0895, 14);
          // Lower black knurled drain cock cap + 14 knurling ribs + bottom nozzle tip + retaining strap loop
          appendCylZ(pos, 0.0160, 0.0160, 0.010, xVent, yBar, zBar - 0.033, 20);
          for (let kr = 0; kr < 14; kr++) {
            const ka = (kr / 14) * Math.PI * 2;
            appendBox(pos, 0.0018, 0.0018, 0.0095, xVent + Math.cos(ka) * 0.0158, yBar + Math.sin(ka) * 0.0158, zBar - 0.033);
          }
          appendCylZ(pos, 0.0090, 0.0090, 0.007, xVent, yBar, zBar - 0.0415, 14);
          appendCylZ(pos, 0.0132, 0.0132, 0.0025, xVent, yBar, zBar - 0.025, 16);
          for (let li = 0; li < 18; li++) {
            const lt = -Math.PI * 0.5 + ((li + 0.5) / 18) * Math.PI;
            const lx = xVent - s * (0.014 + Math.cos(lt) * 0.021);
            const lz = zBar - 0.031 + Math.sin(lt) * 0.0085;
            appendBox(pos, 0.0038, 0.0030, 0.0026, lx, yBar, lz);
          }
        };
        addBlackCapsAndLoop(yS, zS);
        addBlackCapsAndLoop(yR, zR);
        return posToGeo(pos);
      });
      attachMesh(grp, new THREE.Mesh(egCapGeo, activeMaterials.black), 'accessory', 'endgroup.caps');

      // 5. MOUNTING BRACKETS (1:1 Double-Clamp Galvanized Brackets with Front Clamping Ears, Screw Heads, Mounting Holes & Black EPDM Rubber)
      const yBack = Math.max(yS, yR) + 0.032;
      const brkGeo = getSharedGeo('bracket_epdm_back_geo' + stTag, () => {
        const pos = [];
        const bW = 0.022;
        // Vertical galvanized steel mounting rail + top & bottom bent flanges (matches Blender 4.2 BracketRail)
        appendBox(pos, bW, 0.008, 0.320, 0, yBack, 0);
        appendBox(pos, bW, 0.018, 0.007, 0, yBack + 0.005, 0.160);
        appendBox(pos, bW, 0.018, 0.007, 0, yBack + 0.005, -0.160);
        // Subtle recessed mounting holes on vertical rail (matches Blender 4.2 BracketHole)
        const holeZList = [0.145, 0.048, -0.048, -0.145];
        for (let hi = 0; hi < holeZList.length; hi++) {
          appendCylY(pos, 0.0044, 0.0090, 0, yBack - 0.0004, holeZList[hi], 14);
        }
        // Supply bar stand-off arm + galvanized C-clamp strap + top tightening ear with front screw boss
        const armLenS = Math.max(0.010, Math.abs(yBack - yS));
        appendBox(pos, bW * 0.85, armLenS, 0.022, 0, (yBack + yS) / 2, zS);
        appendCylX(pos, 0.0230, bW * 0.72, 0, yS, zS, 28);
        appendBox(pos, bW * 0.72, 0.024, 0.014, 0, yS - 0.002, zS + 0.0245);
        appendCylY(pos, 0.0054, 0.004, 0, yS - 0.0145, zS + 0.025, 16);
        // Return bar stand-off arm + galvanized C-clamp strap + top tightening ear with front screw boss
        const armLenR = Math.max(0.010, Math.abs(yBack - yR));
        appendBox(pos, bW * 0.85, armLenR, 0.022, 0, (yBack + yR) / 2, zR);
        appendCylX(pos, 0.0230, bW * 0.72, 0, yR, zR, 28);
        appendBox(pos, bW * 0.72, 0.024, 0.014, 0, yR - 0.002, zR + 0.0245);
        appendCylY(pos, 0.0054, 0.004, 0, yR - 0.0145, zR + 0.025, 16);
        const g = posToGeo(pos);
        // Tilt flat vertical rail normals slightly upward so rail catches bright galvanized studio sheen while C-clamps show dark-white-dark bands
        const pAttr = g.attributes.position;
        const nAttr = g.attributes.normal;
        for (let vi = 0; vi < pAttr.count; vi++) {
          const vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
          const ny = nAttr.getY(vi), nz = nAttr.getZ(vi);
          if (vy > yBack - 0.006 && ny < -0.95 && Math.abs(nz) < 0.1) {
            const tz = 0.12 + (vz / 0.16) * 0.025;
            const ty = -Math.sqrt(Math.max(0.1, 1 - tz * tz));
            nAttr.setXYZ(vi, 0, ty, tz);
          }
        }
        return g;
      });

      // Positioned on the turned cylindrical clamping necks at both ends of the manifold bar
      const bX = Math.max(0.025, L / 2 - 0.014);

      const brk1 = new THREE.Mesh(brkGeo, activeMaterials.galvanized);
      brk1.position.set(-bX, 0, 0);
      attachMesh(grp, brk1, 'bracket', 'bracket.1');

      const brk2 = new THREE.Mesh(brkGeo, activeMaterials.galvanized);
      brk2.position.set(bX, 0, 0);
      attachMesh(grp, brk2, 'bracket', 'bracket.2');

      // Black EPDM sound-insulating rubber cushions + Phillips '+' screw slots
      const epdmGeo = getSharedGeo('bracket_epdm_rubber_geo' + stTag, () => {
        const pos = [];
        appendCylX(pos, 0.0216, 0.022, 0, yS, zS, 24);
        appendCylX(pos, 0.0216, 0.022, 0, yR, zR, 24);
        // Black Phillips '+' cross slots on both front clamp screws
        appendBox(pos, 0.0068, 0.0012, 0.0013, 0, yS - 0.0167, zS + 0.025);
        appendBox(pos, 0.0013, 0.0012, 0.0068, 0, yS - 0.0167, zS + 0.025);
        appendBox(pos, 0.0068, 0.0012, 0.0013, 0, yR - 0.0167, zR + 0.025);
        appendBox(pos, 0.0013, 0.0012, 0.0068, 0, yR - 0.0167, zR + 0.025);
        return posToGeo(pos);
      });
      const epdm1 = new THREE.Mesh(epdmGeo, activeMaterials.rubber);
      epdm1.position.set(-bX, 0, 0);
      attachMesh(grp, epdm1, 'bracket', 'bracket.epdm.1');

      const epdm2 = new THREE.Mesh(epdmGeo, activeMaterials.rubber);
      epdm2.position.set(bX, 0, 0);
      attachMesh(grp, epdm2, 'bracket', 'bracket.epdm.2');

      grp.updateMatrixWorld(true);

      return {
        object: grp,
        ports,
        connectors,
        dims: dm
      };
    }

    // --- CABINET BUILDER (Open-front hollow ShRN/ShRV collector cabinet with galvanized back plate, DIN rails & 3-sided portal bezel) ---
    function buildCabinet(cfg) {
      const type = cfg.type || 'inner';
      const detail = cfg.detail || 'fine';
      const members = Array.isArray(cfg.members) && cfg.members.length ? cfg.members : [0.71, 0.36];
      const sumOverall = members.reduce((a, b) => a + b, 0);
      const nOut = cfg.outlets != null ? Math.max(1, cfg.outlets | 0) : 0;
      const fitW = (nOut > 0 && (cfg.fitOutlets || nOut > KOL.maxOutlets))
        ? Math.max(0.56, round(((nOut - 1) * KOL.pitch + 2 * KOL.over) + 2 * KOL.nut + KOL.valveLen + KOL.endLen + 0.30, 3))
        : null;
      const calcW = fitW !== null ? fitW : Math.max(0.40, sumOverall + (members.length - 1) * 0.080 + 2 * 0.060);
      const W = cfg.W !== undefined ? cfg.W : calcW;
      const H = cfg.H !== undefined ? cfg.H : 0.65;
      const D = cfg.D !== undefined ? cfg.D : (type === 'inner' ? 0.12 : 0.14);

      const grp = new THREE.Group();
      grp.name = 'Cabinet_' + type;

      const addBox = (pos, x0, x1, y0, y1, z0, z1) => {
        pos.push(
          x0, y0, z0,  x1, y0, z0,  x1, y0, z1,
          x0, y0, z0,  x1, y0, z1,  x0, y0, z1,
          x1, y1, z0,  x0, y1, z0,  x0, y1, z1,
          x1, y1, z0,  x0, y1, z1,  x1, y1, z1,
          x0, y1, z0,  x0, y0, z0,  x0, y0, z1,
          x0, y1, z0,  x0, y0, z1,  x0, y1, z1,
          x1, y0, z0,  x1, y1, z0,  x1, y1, z1,
          x1, y0, z0,  x1, y1, z1,  x1, y0, z1,
          x0, y0, z1,  x1, y0, z1,  x1, y1, z1,
          x0, y0, z1,  x1, y1, z1,  x0, y1, z1,
          x0, y1, z0,  x1, y1, z0,  x1, y0, z0,
          x0, y1, z0,  x1, y0, z0,  x0, y0, z0
        );
      };

      // 1. White RAL 9016 Cabinet Housing (Side walls with stamped bottom pipe pass-through knockout, top wall, outer back shell)
      const cabGeo = getSharedGeo('cab_hollow_' + Math.round(W * 1000) + '_' + type, () => {
        const pos = [];
        const tW = 0.010, tB = 0.006, zKo = 0.052, yKo = Math.min(D - tB, 0.098);
        // Outer back shell at y in [D - tB, D]
        addBox(pos, -W / 2, W / 2, D - tB, D, 0, H);
        // Left & right side walls (clean bottom knockout y in [0, yKo], z in [0, zKo] for side floor magistral pipes!)
        addBox(pos, -W / 2, -W / 2 + tW, 0, D - tB, zKo, H);
        addBox(pos, W / 2 - tW, W / 2, 0, D - tB, zKo, H);
        if (yKo < D - tB - 0.002) {
          addBox(pos, -W / 2, -W / 2 + tW, yKo, D - tB, 0, zKo);
          addBox(pos, W / 2 - tW, W / 2, yKo, D - tB, 0, zKo);
        }
        // Top roof wall
        addBox(pos, -W / 2 + tW, W / 2 - tW, 0, D - tB, H - tW, H);
        // Open bottom pipe pass-through apron lips (leaves y in [0.008, D - 0.012] open for comb & risers!)
        addBox(pos, -W / 2 + tW, W / 2 - tW, D - 0.016, D - tB, 0, 0.014);
        return posToGeo(pos);
      });

      const cab = new THREE.Mesh(cabGeo, activeMaterials.cabinet);
      attachMesh(grp, cab, 'cabinet', 'cabinet.body');

      // 2. Recessed Galvanized Steel Back Mounting Plate + Perforated DIN Rails (provides rich interior depth contrast)
      const backPlateGeo = getSharedGeo('cab_backplate_' + Math.round(W * 1000) + '_' + type, () => {
        const pos = [];
        const tW = 0.012;
        // Galvanized mounting plate on interior back wall
        addBox(pos, -W / 2 + tW, W / 2 - tW, D - 0.014, D - 0.006, 0.014, H - tW);
        // Upper & lower horizontal galvanized DIN mounting rails (aligned with manifold brackets at z = 0.230 and z = 0.440)
        addBox(pos, -W / 2 + 0.024, W / 2 - 0.024, D - 0.022, D - 0.014, 0.215, 0.245);
        addBox(pos, -W / 2 + 0.024, W / 2 - 0.024, D - 0.022, D - 0.014, 0.425, 0.455);
        return posToGeo(pos);
      });
      const backPlate = new THREE.Mesh(backPlateGeo, activeMaterials.galvanized);
      attachMesh(grp, backPlate, 'cabinet', 'cabinet.backplate');

      if (detail === 'fine') {
        const frameGeo = getSharedGeo('cab_frame_hollow_' + Math.round(W * 1000), () => {
          const pos = [];
          const fW = W + 0.04;
          const bT = 0.028, zKo = 0.052;
          // 3-sided portal front bezel frame at y in [0, 0.012] (open across bottom center & side floor pipe knockouts)
          addBox(pos, -fW / 2, fW / 2, 0, 0.012, H + 0.02 - bT, H + 0.02);
          addBox(pos, -fW / 2, -fW / 2 + bT, 0, 0.012, zKo, H + 0.02 - bT);
          addBox(pos, fW / 2 - bT, fW / 2, 0, 0.012, zKo, H + 0.02 - bT);
          // Rear wall anchor flanges at y in [D, D + 0.015] (preserves exact 1310x135x690 mounting envelope)
          addBox(pos, -fW / 2, fW / 2, D, D + 0.015, H - 0.012, H);
          addBox(pos, -fW / 2, -fW / 2 + bT, D, D + 0.015, -0.02, 0.012);
          addBox(pos, fW / 2 - bT, fW / 2, D, D + 0.015, -0.02, 0.012);
          return posToGeo(pos);
        });
        const frame = new THREE.Mesh(frameGeo, activeMaterials.cabinet);
        attachMesh(grp, frame, 'cabinet', 'cabinet.frame');
      }

      grp.updateMatrixWorld(true);

      return {
        object: grp,
        ports: [],
        connectors: [],
        dims: { W, H, D }
      };
    }

    // --- VALVE BUILDER (5-modellar/model6.html: TS-90-V, RL-5, HERZ Axial/Angle, H-block, Ball Valve, Thermo Head) ---
    function buildValve(cfg = {}) {
      const type = cfg.type || 'ts90';
      const d = cfg.d || 15;
      const detail = cfg.detail || 'fine';
      const sc = d / 15;

      const grp = new THREE.Group();
      grp.name = 'Valve_' + type + '_d' + d;
      currentBuildingGroup = grp;

      let ports = [];
      const halfLen = 0.025 * sc;

      if (type === 'hblock' || type === 'hblock_straight' || type === 'hblock_angle') {
        const hbGeo = (detail === 'fine' && parsedGeometries['herz_hblock.obj']) || getSharedGeo('valve_hb_' + type + '_' + d, () => {
          const g = new THREE.BoxGeometry(0.068 * sc, 0.032 * sc, 0.050 * sc);
          g.translate(0, 0, -0.025 * sc);
          return g;
        });
        attachMesh(grp, new THREE.Mesh(hbGeo, activeMaterials.nickel), 'valve', 'valve.hblock');
        ports = [
          { role: 'supply_in', pos: [-0.025 * sc, 0, -0.050 * sc], dir: [0, 0, -1] },
          { role: 'return_out', pos: [0.025 * sc, 0, -0.050 * sc], dir: [0, 0, -1] },
          { role: 'rad_supply', pos: [-0.025 * sc, 0, 0], dir: [0, 0, 1] },
          { role: 'rad_return', pos: [0.025 * sc, 0, 0], dir: [0, 0, 1] }
        ];
      } else if (type === 'herz_axial' || type === 'ts90_angle' || type === 'rl5_angle' || type === 'herz_angle') {
        const bGeo = getSharedGeo('valve_angle_' + type + '_' + d, () => {
          const g = new THREE.CylinderGeometry(0.014 * sc, 0.014 * sc, 0.048 * sc, 12);
          return g;
        });
        attachMesh(grp, new THREE.Mesh(bGeo, activeMaterials.nickel), 'valve', 'valve.' + type);
        if (cfg.head !== false && type !== 'rl5_angle') {
          const hGeo = (detail === 'fine' && parsedGeometries['thermo_head.obj']) || getSharedGeo('valve_head_' + d, () => {
            const g = new THREE.CylinderGeometry(0.020 * sc, 0.020 * sc, 0.055 * sc, 12);
            g.rotateZ(Math.PI / 2);
            return g;
          });
          const hm = new THREE.Mesh(hGeo, activeMaterials.white);
          hm.position.set(0.035 * sc, 0, 0.010 * sc);
          attachMesh(grp, hm, 'head', 'head');
        }
        ports = [
          { role: 'inlet', pos: [0, 0, -0.024 * sc], dir: [0, 0, -1] },
          { role: 'outlet', pos: [-0.024 * sc, 0, 0], dir: [-1, 0, 0] }
        ];
      } else if (type === 'ball_valve') {
        const bvGeo = (detail === 'fine' && parsedGeometries['ball_valve_1_inch.obj']) || getSharedGeo('valve_ball_' + d, () => {
          const g = new THREE.CylinderGeometry(0.018 * sc, 0.018 * sc, 0.056 * sc, 12);
          g.rotateX(Math.PI / 2);
          return g;
        });
        attachMesh(grp, new THREE.Mesh(bvGeo, activeMaterials.nickel), 'valve', 'valve.ball');
        const hndGeo = getSharedGeo('valve_ball_handle_' + d, () => new THREE.BoxGeometry(0.046 * sc, 0.014 * sc, 0.012 * sc));
        const hnd = new THREE.Mesh(hndGeo, cfg.color === 'blue' ? activeMaterials.blue : activeMaterials.red);
        hnd.position.set(0, 0, 0.024 * sc);
        attachMesh(grp, hnd, 'valve', 'valve.handle');
        ports = [
          { role: 'inlet', pos: [0, 0, halfLen], dir: [0, 0, 1] },
          { role: 'outlet', pos: [0, 0, -halfLen], dir: [0, 0, -1] }
        ];
      } else {
        const vGeo = getSharedGeo('valve_unit_' + type + '_' + d + '_' + detail, () => {
          const g = new THREE.CylinderGeometry(0.015 * sc, 0.015 * sc, 0.050 * sc, 10);
          g.rotateX(Math.PI / 2);
          return g;
        });
        const valveMesh = new THREE.Mesh(vGeo, activeMaterials.nickel);
        attachMesh(grp, valveMesh, 'valve', 'valve.body');
        ports = [
          { role: 'inlet', pos: [0, 0, halfLen], dir: [0, 0, 1] },
          { role: 'outlet', pos: [0, 0, -halfLen], dir: [0, 0, -1] }
        ];
      }

      grp.updateMatrixWorld(true);

      return {
        object: grp,
        ports,
        connectors: ports.map(p => ({
          pos: p.pos,
          dir: p.dir,
          dn: d,
          part: 'valve.body'
        })),
        dims: { d, length: halfLen * 2 },
        bbox: { min: [-0.04 * sc, -0.04 * sc, -0.05 * sc], max: [0.06 * sc, 0.04 * sc, 0.05 * sc] }
      };
    }

    function buildValveSet(cfg = {}) {
      return buildValve(Object.assign({ type: cfg.model || cfg.type || 'herz_axial', head: true }, cfg));
    }

    // --- FITTING BUILDER (5-modellar/model5.html: All 16 Press / Compression / PP-RCT Fittings) ---
    function buildFitting(cfg = {}) {
      const type = cfg.type || 'elbow90';
      const d = cfg.d || 16;
      const scale = d / 16;
      const isPilsa = (cfg.material === 'pprct' || cfg.system === 'pilsa' || type.startsWith('pilsa_'));
      const fMat = isPilsa ? activeMaterials.pilsaWhite : (cfg.nickel ? activeMaterials.nickel : activeMaterials.brass);

      const grp = new THREE.Group();
      grp.name = 'Fitting_' + type + '_d' + d;
      currentBuildingGroup = grp;

      let ports = [];
      let connectors = [];

      if (type === 'tee' || type === 'reducingTee' || type === 'pilsa_troynik' || type === 'pilsa_inegal_te') {
        const L = 0.058 * scale;
        const H = 0.038 * scale;
        const r = 0.010 * scale;

        const mainGeo = getSharedGeo('fitting_tee_main_' + d + '_' + (isPilsa ? 'p' : 'b'), () => {
          const g = new THREE.CylinderGeometry(r, r, L, 8);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const branchGeo = getSharedGeo('fitting_tee_branch_' + d + '_' + (isPilsa ? 'p' : 'b'), () => {
          const g = new THREE.CylinderGeometry(r, r, H, 8);
          g.translate(0, H / 2, 0);
          return g;
        });

        const mMesh = new THREE.Mesh(mainGeo, fMat);
        attachMesh(grp, mMesh, 'fitting', isPilsa ? 'pilsa_troynik.main' : 'fitting.tee.main');

        const bMesh = new THREE.Mesh(branchGeo, fMat);
        attachMesh(grp, bMesh, 'fitting', isPilsa ? 'pilsa_troynik.branch' : 'fitting.tee.branch');

        ports = [
          { role: 'run1', pos: [-L / 2, 0, 0], dir: [-1, 0, 0] },
          { role: 'run2', pos: [L / 2, 0, 0], dir: [1, 0, 0] },
          { role: 'branch', pos: [0, H, 0], dir: [0, 1, 0] }
        ];
      } else if (type === 'elbow90' || type === 'elbowFemale' || type === 'elbowMale' || type === 'pilsa_otvod_90') {
        const arm = 0.033 * scale;
        const eGeo = getSharedGeo('fitting_elbow90_' + type + '_' + d + '_' + (isPilsa ? 'p' : 'b'), () => {
          const g = new THREE.BoxGeometry(arm, arm, arm);
          g.translate(arm / 2, arm / 2, 0);
          return g;
        });
        const eMesh = new THREE.Mesh(eGeo, fMat);
        attachMesh(grp, eMesh, 'fitting', isPilsa ? 'pilsa_otvod_90' : ('fitting.' + type));

        ports = [
          { role: 'in', pos: [0, arm / 2, 0], dir: [-1, 0, 0] },
          { role: 'out', pos: [arm / 2, arm, 0], dir: [0, 1, 0] }
        ];
      } else if (type === 'elbow45' || type === 'pilsa_otvod_45') {
        const arm = 0.030 * scale;
        const eGeo = getSharedGeo('fitting_elbow45_' + d, () => {
          const g = new THREE.BoxGeometry(arm, arm, arm * 0.8);
          g.translate(arm / 2, arm / 2, 0);
          return g;
        });
        const eMesh = new THREE.Mesh(eGeo, fMat);
        attachMesh(grp, eMesh, 'fitting', 'pilsa_otvod_45');

        ports = [
          { role: 'in', pos: [0, arm / 2, 0], dir: [-1, 0, 0] },
          { role: 'out', pos: [arm * 0.7, arm * 0.7, 0], dir: [0.707, 0.707, 0] }
        ];
      } else if (type === 'coupling' || type === 'redCoupling' || type === 'adapterFemale' || type === 'adapterMale' || type === 'union' || type === 'eurocone' || type === 'pilsa_manson') {
        const len = (type === 'union' ? 0.052 : (type === 'eurocone' ? 0.036 : 0.044)) * scale;
        const r = (type === 'union' || type === 'eurocone' ? 0.013 : 0.011) * scale;
        const cGeo = getSharedGeo('fitting_cpl_' + type + '_' + d + '_' + (isPilsa ? 'p' : 'b'), () => {
          const g = new THREE.CylinderGeometry(r, type === 'redCoupling' ? r * 0.8 : r, len, type === 'union' || type === 'eurocone' ? 6 : 10);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const cMesh = new THREE.Mesh(cGeo, type === 'eurocone' || type === 'union' ? activeMaterials.nickel : fMat);
        attachMesh(grp, cMesh, 'fitting', isPilsa ? 'pilsa_mufta' : ('fitting.' + type));

        ports = [
          { role: 'p1', pos: [-len / 2, 0, 0], dir: [-1, 0, 0] },
          { role: 'p2', pos: [len / 2, 0, 0], dir: [1, 0, 0] }
        ];
      } else if (type === 'wallplate' || type === 'vodorozetka') {
        const arm = 0.038 * scale;
        const wpGeo = getSharedGeo('fitting_wallplate_' + d, () => {
          const g = new THREE.BoxGeometry(arm * 1.3, arm, arm);
          return g;
        });
        const wpMesh = new THREE.Mesh(wpGeo, activeMaterials.brass);
        attachMesh(grp, wpMesh, 'fitting', 'fitting.wallplate');
        ports = [
          { role: 'in', pos: [0, -arm / 2, 0], dir: [0, -1, 0] },
          { role: 'out', pos: [0, 0, arm / 2], dir: [0, 0, 1] }
        ];
      } else if (type === 'radiatorLPipe' || type === 'l_pipe') {
        const hLen = 0.250;
        const lpGeo = getSharedGeo('fitting_lpipe_' + d, () => {
          const g = new THREE.CylinderGeometry(0.0075 * scale, 0.0075 * scale, hLen, 10);
          g.translate(0, 0, hLen / 2);
          return g;
        });
        const lpMesh = new THREE.Mesh(lpGeo, activeMaterials.chrome);
        attachMesh(grp, lpMesh, 'fitting', 'fitting.radiatorLPipe');
        ports = [
          { role: 'in', pos: [0, 0, 0], dir: [0, 0, -1] },
          { role: 'out', pos: [0, 0, hLen], dir: [0, 0, 1] }
        ];
      } else if (type === 'endcap' || type === 'zaglushka') {
        const len = 0.024 * scale;
        const ecGeo = getSharedGeo('fitting_endcap_' + d, () => {
          const g = new THREE.CylinderGeometry(0.011 * scale, 0.011 * scale, len, 10);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const ecMesh = new THREE.Mesh(ecGeo, fMat);
        attachMesh(grp, ecMesh, 'fitting', 'fitting.endcap');
        ports = [
          { role: 'p1', pos: [-len / 2, 0, 0], dir: [-1, 0, 0] }
        ];
      } else if (type === 'crossover' || type === 'pilsa_kavis_utka') {
        const len = 0.127 * scale;
        const r = 0.010 * scale;
        const crGeo = getSharedGeo('fitting_crossover_' + d + '_' + (isPilsa ? 'p' : 'b'), () => {
          const g = new THREE.CylinderGeometry(r, r, len, 8);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const crMesh = new THREE.Mesh(crGeo, fMat);
        attachMesh(grp, crMesh, 'fitting', isPilsa ? 'pilsa_kavis_utka' : 'fitting.crossover');

        ports = [
          { role: 'p1', pos: [-len / 2, 0, 0], dir: [-1, 0, 0] },
          { role: 'p2', pos: [len / 2, 0, 0], dir: [1, 0, 0] }
        ];
      } else if (type === 'pilsa_kombi_mufta') {
        const len = 0.050 * scale;
        const r = 0.016 * scale;
        const kmGeo = getSharedGeo('fitting_kombi_mufta_' + d, () => {
          const g = new THREE.CylinderGeometry(r, r, len, 12);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const kmMesh = new THREE.Mesh(kmGeo, activeMaterials.pilsaWhite);
        attachMesh(grp, kmMesh, 'fitting', 'pilsa_kombi_mufta');

        const thGeo = getSharedGeo('fitting_kombi_thread_' + d, () => {
          const g = new THREE.CylinderGeometry(r * 0.85, r * 0.85, len * 0.4, 12);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const thMesh = new THREE.Mesh(thGeo, activeMaterials.brass);
        thMesh.position.set(len * 0.3, 0, 0);
        attachMesh(grp, thMesh, 'fitting', 'pilsa_kombi_mufta.thread');

        ports = [
          { role: 'ppr', pos: [-len / 2, 0, 0], dir: [-1, 0, 0] },
          { role: 'thread', pos: [len / 2, 0, 0], dir: [1, 0, 0] }
        ];
      } else if (type === 'pilsa_klipsa' || type === 'pilsa_klipsa_d32') {
        const kGeo = getSharedGeo('pilsa_klipsa_d' + d, () => {
          const g = new THREE.BoxGeometry(0.040 * scale, 0.020 * scale, 0.045 * scale);
          return g;
        });
        const kMesh = new THREE.Mesh(kGeo, activeMaterials.pilsaWhite);
        attachMesh(grp, kMesh, 'accessory', 'pilsa_klipsa');
        ports = [
          { role: 'base', pos: [0, -0.010 * scale, 0], dir: [0, -1, 0] }
        ];
      } else {
        const len = 0.127 * scale;
        const r = 0.010 * scale;
        const xGeo = getSharedGeo('fitting_crossover_' + d, () => {
          const g = new THREE.CylinderGeometry(r, r, len, 8);
          g.rotateZ(Math.PI / 2);
          return g;
        });
        const xMesh = new THREE.Mesh(xGeo, activeMaterials.brass);
        attachMesh(grp, xMesh, 'fitting', 'fitting.crossover');

        ports = [
          { role: 'p1', pos: [-len / 2, 0, 0], dir: [-1, 0, 0] },
          { role: 'p2', pos: [len / 2, 0, 0], dir: [1, 0, 0] }
        ];
      }

      connectors = ports.map(p => ({
        pos: p.pos,
        dir: p.dir,
        dn: d,
        part: 'fitting.body'
      }));

      grp.updateMatrixWorld(true);

      return {
        object: grp,
        ports,
        connectors,
        dims: { d },
        bbox: { min: [-0.03 * scale, -0.03 * scale, -0.03 * scale], max: [0.03 * scale, 0.03 * scale, 0.03 * scale] }
      };
    }

    // --- CONVECTOR BUILDER (Kampmann Katherm QK / NK 1:1 Floor Trench Convector) ---
    function buildConvector(cfg = {}) {
      const convType = String(cfg.type || cfg.convType || (cfg.size && cfg.size.model) || 'QK').toUpperCase();
      const isQK = convType !== 'NK';
      const Lmm = cfg.L ? (cfg.L < 10 ? Math.round(cfg.L * 1000) : cfg.L) : ((cfg.size && cfg.size.L) || 1200);
      const Wmm = cfg.W ? (cfg.W < 10 ? Math.round(cfg.W * 1000) : cfg.W) : ((cfg.size && cfg.size.w) || 200);
      const Hmm = cfg.H ? (cfg.H < 10 ? Math.round(cfg.H * 1000) : cfg.H) : ((cfg.size && cfg.size.hh) || 110);
      return buildRadiator({
        family: 'convector',
        convType: isQK ? 'QK' : 'NK',
        grilleStyle: cfg.grilleStyle || 'rollup',
        grilleMode: cfg.grilleMode || 'closed',
        color: cfg.color || 'silver',
        connType: cfg.connType || 'twopipe',
        size: {
          model: 'nk',
          L: Lmm,
          w: Wmm,
          hh: Hmm
        },
        detail: cfg.detail || 'fine'
      });
    }

    // --- WALL SOCKET BUILDER (ROZETKA) ---
    function buildWallSocket(cfg = {}) {
      const d = cfg.d || 15;
      const wallDist = cfg.wallDist || 0.088;
      const grp = new THREE.Group();
      grp.name = 'WallSocket_d' + d;
      currentBuildingGroup = grp;

      const rosGeo = getSharedGeo('wall_rosette_geo', () => {
        const g = new THREE.CylinderGeometry(0.0325, 0.0325, 0.005, 16);
        g.rotateX(Math.PI / 2);
        return g;
      });
      const ros = new THREE.Mesh(rosGeo, activeMaterials.chrome);
      ros.position.set(0, wallDist, 0);
      attachMesh(grp, ros, 'fitting', 'wall_rozetka');

      const tubeGeo = getSharedGeo('wall_udlinitel_' + Math.round(wallDist * 1000), () => {
        const g = new THREE.CylinderGeometry(0.0105, 0.0105, wallDist, 12);
        g.rotateX(Math.PI / 2);
        return g;
      });
      const tube = new THREE.Mesh(tubeGeo, activeMaterials.chrome);
      tube.position.set(0, wallDist / 2, 0);
      attachMesh(grp, tube, 'fitting', 'branch_udlinitel');

      const ports = [
        { role: 'front', pos: [0, 0, 0], dir: [0, -1, 0] },
        { role: 'wall', pos: [0, wallDist, 0], dir: [0, 1, 0] }
      ];

      return {
        object: grp,
        ports,
        connectors: [{ pos: [0, wallDist, 0], dir: [0, 1, 0], dn: d, part: 'wall_rozetka' }],
        bbox: { min: [-0.0325, 0, -0.0325], max: [0.0325, wallDist, 0.0325] }
      };
    }

    // --- COLLECTOR STATION BUILDER ---
    function buildCollectorStation(cfg = {}) {
      const grp = new THREE.Group();
      grp.name = 'CollectorStation';
      currentBuildingGroup = grp;

      const nStOut = (cfg.manifold && cfg.manifold.outlets) || cfg.outlets || 4;
      const cabCfg = cfg.cabinet ? Object.assign({}, cfg.cabinet) : { outlets: nStOut, fitOutlets: true, W: cfg.W, H: cfg.H, D: cfg.D };
      const cab = buildCabinet(cabCfg);
      attachMesh(grp, cab.object, 'cabinet', 'station.cabinet');

      const man = buildManifold(Object.assign({ kind: 'ufh', outlets: 4, inlet: 'R', detail: 'fine' }, cfg.manifold || cfg, { station: true }));
      man.object.position.set(0, 0.035, 0.335);
      attachMesh(grp, man.object, 'bar', 'station.manifold');

      const ports = man.ports || [];
      const connectors = man.connectors || [];

      return {
        object: grp,
        ports,
        connectors,
        cabDims: cab.dims,
        bbox: cab.dims ? { min: [-cab.dims.W/2, -cab.dims.D/2, 0], max: [cab.dims.W/2, cab.dims.D/2, cab.dims.H] } : {}
      };
    }

    // --- SYSTEM VIEW BUILDER (COLLECTOR -> RADIATOR TRASSA) ---
    function buildSystemView(cfg = {}) {
      const grp = new THREE.Group();
      grp.name = 'SystemView';
      currentBuildingGroup = grp;

      const station = buildCollectorStation(cfg.station || {});
      station.object.position.set(-1.2, 0, 0);
      grp.add(station.object);

      const rad = buildRadiator(cfg.radiator || { family: 'panel', size: { h: 500, L: 1000 }, connection: 'diagonal', valves: 'herz_axial', mount: 'wall' });
      rad.object.position.set(0.6, 0, 0.1);
      grp.add(rad.object);

      // PEX pipe run
      const pipeGeo = getSharedGeo('trassa_pipe_run', () => {
        const g = new THREE.CylinderGeometry(0.008, 0.008, 1.6, 8);
        g.rotateZ(Math.PI / 2);
        return g;
      });
      const pSupply = new THREE.Mesh(pipeGeo, activeMaterials.red);
      pSupply.position.set(-0.3, 0.02, 0.02);
      attachMesh(grp, pSupply, 'pipe', 'trassa.supply');

      const pReturn = new THREE.Mesh(pipeGeo, activeMaterials.blue);
      pReturn.position.set(-0.3, 0.06, 0.02);
      attachMesh(grp, pReturn, 'pipe', 'trassa.return');

      return {
        object: grp,
        ports: rad.ports || [],
        connectors: rad.connectors || [],
        bbox: { min: [-1.6, -0.2, 0], max: [1.2, 0.2, 0.8] }
      };
    }

    // --- ALBUM BUILDER PRESETS (5-modellar/model1.html .. model6.html + Convector QK/NK) ---
    function buildAlbum(cfg = {}) {
      const album = cfg.album || 1;
      if (album === 1) {
        return buildRadiator(Object.assign({ family: 'panel', size: { h: 500, L: 1000 }, connection: 'bottomVK', valves: 'hblock', head: true, detail: 'fine' }, cfg));
      }
      if (album === 2) {
        return buildRadiator(Object.assign({ family: 'section', size: { h: 500, sections: 8 }, connection: 'side', valves: 'herz_axial', mount: 'wall', head: true, detail: 'fine' }, cfg));
      }
      if (album === 3) {
        return buildRadiator(Object.assign({ family: 'vertical', size: { h: 1800, el: 10, series: 'T3' }, connection: 'diagonal', valves: 'herz_angle', mount: 'wall', head: true, detail: 'fine' }, cfg));
      }
      if (album === 5) {
        return buildFitting(Object.assign({ type: cfg.type || 'eurocone', d: cfg.d || 16 }, cfg));
      }
      if (album === 6) {
        return buildValveSet(Object.assign({ type: cfg.type || 'herz_axial', d: cfg.d || 15, head: true }, cfg));
      }
      // Album 4: Kampmann Katherm QK / NK floor convector
      return buildConvector(Object.assign({ type: cfg.convType || 'QK', L: 1200, W: 200, H: 110, detail: 'fine' }, cfg));
    }

    // --- MEMORY DISPOSAL ---
    function disposeObject(object) {
      if (!object) return;
      if (object.userData && Array.isArray(object.userData.disposables)) {
        object.userData.disposables.forEach(g => {
          if (g && typeof g.dispose === 'function') {
            g.dispose();
            createdResources.geometries.delete(g);
          }
        });
        object.userData.disposables = [];
      }
      if (object.userData && Array.isArray(object.userData.sharedKeys)) {
        object.userData.sharedKeys.forEach(k => {
          const entry = sharedGeos.get(k);
          if (entry) {
            entry.refCount = Math.max(0, entry.refCount - 1);
            entry.lastUsed = Date.now();
          }
        });
        object.userData.sharedKeys = [];
        cleanUnusedSharedGeos();
      }
      const matsToDispose = new Set();
      if (object.userData && Array.isArray(object.userData.materials)) {
        object.userData.materials.forEach(m => matsToDispose.add(m));
      }
      object.traverse(child => {
        if (child.isMesh || child.isLine || child.isLineSegments) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => {
            if (m && !createdResources.materials.has(m)) {
              matsToDispose.add(m);
            }
          });
        }
      });
      matsToDispose.forEach(m => {
        if (m && typeof m.dispose === 'function') m.dispose();
      });
    }

    function dispose() {
      const disposedSet = new Set();
      createdResources.geometries.forEach(g => {
        if (g && typeof g.dispose === 'function' && !disposedSet.has(g)) {
          disposedSet.add(g);
          g.dispose();
        }
      });
      createdResources.geometries.clear();

      createdResources.materials.forEach(m => {
        if (m && typeof m.dispose === 'function') m.dispose();
      });
      createdResources.materials.clear();

      for (const [, entry] of sharedGeos.entries()) {
        if (entry.geo && typeof entry.geo.dispose === 'function' && !disposedSet.has(entry.geo)) {
          disposedSet.add(entry.geo);
          entry.geo.dispose();
        }
      }
      sharedGeos.clear();
      if (proceduralNormalMap && typeof proceduralNormalMap.dispose === 'function') {
        proceduralNormalMap.dispose();
        proceduralNormalMap = null;
      }
      if (herzScaleTexture && typeof herzScaleTexture.dispose === 'function') {
        herzScaleTexture.dispose();
        herzScaleTexture = null;
      }
      if (studioEnvCubeMap && typeof studioEnvCubeMap.dispose === 'function') {
        studioEnvCubeMap.dispose();
        studioEnvCubeMap = null;
      }
      if (thermoDialTexture && typeof thermoDialTexture.dispose === 'function') {
        thermoDialTexture.dispose();
        thermoDialTexture = null;
      }
      [kampmannPlateTex, kampmannWarnTex, kampmannPsuTex, kampmannPcbTex, kampmannSpringTex].forEach(tex => {
        if (tex && typeof tex.dispose === 'function') tex.dispose();
      });
      kampmannPlateTex = null;
      kampmannWarnTex = null;
      kampmannPsuTex = null;
      kampmannPcbTex = null;
      kampmannSpringTex = null;
    }

    return {
      version: '3.3.0',
      buildRadiator,
      buildConvector,
      buildManifold,
      buildCabinet,
      buildValve,
      buildValveSet,
      buildFitting,
      buildWallSocket,
      buildCollectorStation,
      buildSystemView,
      buildAlbum,
      setStyle,
      disposeObject,
      dispose,
      radDims,
      radPortsLocal,
      manPortsLocal,
      kollektorDims,
      kollektorPortsLocal
    };
  }

  return {
    version: '3.3.0',
    create,
    radDims,
    radPortsLocal,
    manPortsLocal,
    kollektorDims,
    kollektorPortsLocal
  };
}));
