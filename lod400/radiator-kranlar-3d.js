/**
 * ============================================================================
 * HVAC PRO — 8 Brend · 34 Seriya Radiator Kranlari 1:1 3D CAD Modullari
 * Fayl: lod400/radiator-kranlar-3d.js
 * ============================================================================
 * Manba: Blender 4.2.9 LTS eksporti (lod400/radiator-kranlar-blender-meshes.js)
 *        + 8 brend zavod pasportlari (lod400/radiator-kranlar-hisob.js)
 * Xususiyatlar:
 *  - 34 seriya x barcha shakllar (burchak, togri, osevoy, hblok 50 mm) x DN10/15/20
 *  - 4 ta ko'rish rejimi: 'head' (termogolovka), 'cap' (himoya qalpog'i),
 *    'preset' (nastroyka shkalasi / yalang'och shtok), 'cutaway' (to'liq ichki kesim)
 *  - Jonli setSetting(val): Kv / AFC nastroyka halqasi va ichki gilzani burash
 *  - 5 ta AFC dinamik kranda real ΔP regulyator porsheni / membranasi
 *  - UMD: self.HvacRadiatorKranlar3D va module.exports
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacRadiatorKranlar3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function getMeshesBundle() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacRadiatorKranBlenderMeshes) {
      return globalThis.HvacRadiatorKranBlenderMeshes;
    }
    if (typeof window !== 'undefined' && window.HvacRadiatorKranBlenderMeshes) {
      return window.HvacRadiatorKranBlenderMeshes;
    }
    if (typeof require === 'function') {
      try {
        return require('./radiator-kranlar-blender-meshes.js');
      } catch (_) {}
    }
    return null;
  }

  function getHisobEngine() {
    if (typeof globalThis !== 'undefined' && globalThis.HVAC_RAD_KRANLAR) {
      return globalThis.HVAC_RAD_KRANLAR;
    }
    if (typeof window !== 'undefined' && window.HVAC_RAD_KRANLAR) {
      return window.HVAC_RAD_KRANLAR;
    }
    if (typeof require === 'function') {
      try {
        return require('./radiator-kranlar-hisob.js');
      } catch (_) {}
    }
    return null;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  // ---------------------------------------------------------------------------
  // BASE64 INT16 / INT8 / UINT16 DECODER
  // ---------------------------------------------------------------------------
  function b64ToBytes(b64) {
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(b64, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function decodePartToGeometry(THREE, part) {
    const pb = b64ToBytes(part.p);
    const nb = b64ToBytes(part.n);
    const ib = b64ToBytes(part.i);

    const pInt16 = new Int16Array(pb.buffer, pb.byteOffset, pb.byteLength / 2);
    const nInt8 = new Int8Array(nb.buffer, nb.byteOffset, nb.byteLength);
    const idxU16 = new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength / 2);

    const posF32 = new Float32Array(pInt16.length);
    for (let i = 0; i < pInt16.length; i++) posF32[i] = pInt16[i] / 100000.0;

    const nrmF32 = new Float32Array(nInt8.length);
    for (let i = 0; i < nInt8.length; i++) nrmF32[i] = nInt8[i] / 127.0;

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(posF32, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(nrmF32, 3));
    geom.setIndex(new THREE.BufferAttribute(idxU16, 1));
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    return geom;
  }

  // ---------------------------------------------------------------------------
  // PBR MATERIALLAR + QUM-DONADOR TEKSTURA + NASTROYKA SHKALA TEKSTURASI
  // ---------------------------------------------------------------------------
  let _sharedSand = null;

  function makeCanvasTex(THREE, w, h, drawFn, repeat) {
    if (typeof document === 'undefined' || !THREE || !THREE.CanvasTexture) return null;
    try {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      drawFn(ctx, w, h);
      const t = new THREE.CanvasTexture(c);
      if (repeat) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat[0], repeat[1]);
      } else if (THREE.SRGBColorSpace) {
        t.colorSpace = THREE.SRGBColorSpace;
      }
      t.needsUpdate = true;
      return t;
    } catch (_) {
      return null;
    }
  }

  function getSandMaps(THREE) {
    if (_sharedSand) return _sharedSand;
    if (typeof document === 'undefined') return { bump: null, rough: null };
    let seed = 4242;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const bump = makeCanvasTex(THREE, 128, 128, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = clamp(Math.floor(115 + (rnd() - 0.5) * 80), 25, 235);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);
    const rough = makeCanvasTex(THREE, 128, 128, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = clamp(Math.floor(148 + (rnd() - 0.5) * 50), 90, 220);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);
    _sharedSand = { bump, rough };
    return _sharedSand;
  }

  function createMaterials(THREE) {
    const maps = getSandMaps(THREE);
    const sandOpt = maps.bump ? { bumpMap: maps.bump, bumpScale: 0.00048, roughnessMap: maps.rough } : {};
    const std = (color, roughness, metalness, extra) =>
      new THREE.MeshStandardMaterial(Object.assign({
        color, roughness, metalness, envMapIntensity: 1.0, side: THREE.DoubleSide
      }, extra || {}));
    const phys = (color, roughness, metalness, clearcoat, extra) => {
      if (typeof THREE.MeshPhysicalMaterial === 'function') {
        return new THREE.MeshPhysicalMaterial(Object.assign({
          color, roughness, metalness, envMapIntensity: 1.05,
          clearcoat: clearcoat || 0.10, clearcoatRoughness: 0.22, side: THREE.DoubleSide
        }, extra || {}));
      }
      return std(color, roughness, metalness, extra);
    };
    return {
      satin_nickel:    std(0xb2bac6, 0.36, 0.78, sandOpt),
      chrome_satin:    std(0xc2cbd6, 0.30, 0.82, sandOpt),
      chrome_bright:   std(0xd4dce6, 0.16, 0.88),
      nickel_machined: std(0xc4ccd8, 0.22, 0.82),
      brass_machined:  std(0xd6a638, 0.18, 0.84),
      brass_forged:    std(0xba8432, 0.38, 0.76, sandOpt),
      brass_thread:    std(0xac7822, 0.22, 0.82),
      steel_pin:       std(0xd8dfe8, 0.16, 0.86),
      epdm_black:      std(0x101216, 0.74, 0.02, { envMapIntensity: 0.45 }),
      poly_black:      std(0x181a1f, 0.44, 0.02, { envMapIntensity: 0.45 }),
      white_cap:       phys(0xedf2f7, 0.30, 0.01, 0.08, { envMapIntensity: 0.35 }),
      grey_ring:       std(0x475569, 0.38, 0.04),
      dan_red:         phys(0xdc2626, 0.34, 0.01, 0.06),
      dan_green:       phys(0x15803d, 0.34, 0.01, 0.06),
      eclipse_orange:  phys(0xea580c, 0.32, 0.01, 0.06),
      ivar_orange:     phys(0xf97316, 0.34, 0.01, 0.06),
      gia_red:         phys(0xdc2626, 0.34, 0.01, 0.06),
      gia_red_black:   std(0x1e293b, 0.38, 0.03),
      imi_green:       phys(0x16a34a, 0.34, 0.01, 0.06)
    };
  }

  function makePresetScaleMaterial(THREE, presetRingKey, baseMat) {
    if (!presetRingKey || typeof document === 'undefined') return baseMat;
    let labels = ['1', '2', '3', '4', '5', '6', 'N'];
    let bg = '#d9b056', fg = '#0f172a';
    if (presetRingKey === 'dan_ran_red_1_7_n') {
      labels = ['1', '2', '3', '4', '5', '6', '7', 'N'];
      bg = '#dc2626'; fg = '#ffffff';
    } else if (presetRingKey === 'dan_radv_green_1_7_n') {
      labels = ['1', '2', '3', '4', '5', '6', '7', 'N'];
      bg = '#15803d'; fg = '#ffffff';
    } else if (presetRingKey === 'imi_eclipse_orange_1_15') {
      labels = ['1', '3', '5', '7', '9', '11', '13', '15'];
      bg = '#ea580c'; fg = '#ffffff';
    } else if (presetRingKey === 'imi_white_1_8') {
      labels = ['1', '2', '3', '4', '5', '6', '7', '8'];
      bg = '#f8fafc'; fg = '#0f172a';
    } else if (presetRingKey === 'gia_ptg_red_7_n') {
      labels = ['1', '2', '3', '4', '5', '6', '7', 'N'];
      bg = '#dc2626'; fg = '#ffffff';
    } else if (presetRingKey === 'gia_db_dark_ring') {
      labels = ['1', '2', '3', '4', '5', '6'];
      bg = '#1e293b'; fg = '#f8fafc';
    } else if (presetRingKey === 'ivar_afc_1_6') {
      labels = ['1', '2', '3', '4', '5', '6'];
      bg = '#f97316'; fg = '#ffffff';
    }
    const tex = makeCanvasTex(THREE, 512, 96, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = fg;
      ctx.strokeStyle = fg;
      ctx.font = 'bold 42px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const n = labels.length;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * w;
        ctx.fillText(labels[i], x, h * 0.52);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 14);
        ctx.stroke();
      }
    });
    if (!tex) return baseMat;
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      roughness: 0.34,
      metalness: bg === '#d9b056' ? 0.55 : 0.06,
      side: THREE.DoubleSide
    });
  }

  // ---------------------------------------------------------------------------
  // ASOSIY KRAN YASASH (34 SERIYA x BARCHA SHAKLLAR x BARCHA DN)
  // ---------------------------------------------------------------------------
  function computeVisibleBounds(THREE, rootGrp) {
    rootGrp.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const walk = (node) => {
      if (!node || !node.visible) return;
      if (node.isMesh && node.geometry) {
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        if (node.geometry.boundingBox && !node.geometry.boundingBox.isEmpty()) {
          const b = node.geometry.boundingBox.clone();
          b.applyMatrix4(node.matrixWorld);
          box.union(b);
        }
      }
      if (node.children && node.children.length) {
        for (let i = 0; i < node.children.length; i++) walk(node.children[i]);
      }
    };
    walk(rootGrp);
    if (box.isEmpty()) return new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
    return box;
  }

  function buildValveCore(THREE, opts) {
    const bundle = getMeshesBundle();
    if (!bundle || !bundle.series) {
      throw new Error('[HvacRadiatorKranlar3D] radiator-kranlar-blender-meshes.js yuklanmagan!');
    }
    const o = opts || {};
    const seriesKeys = Object.keys(bundle.series);
    const sid = bundle.series[o.seriesId || o.key] ? (o.seriesId || o.key) : seriesKeys[0];
    const sNode = bundle.series[sid];
    const shapeKeys = Object.keys(sNode.shapes);
    const shape = sNode.shapes[o.shape] ? o.shape : (sNode.shapes.burchak ? 'burchak' : shapeKeys[0]);
    const dnKeys = Object.keys(sNode.shapes[shape]);
    let dnKey = o.dn || 'DN15';
    if (!sNode.shapes[shape][dnKey]) {
      const alt = 'DN' + String(dnKey).replace(/^DN/i, '');
      dnKey = sNode.shapes[shape][alt] ? alt : dnKeys[0];
    }
    const cfg = sNode.shapes[shape][dnKey];
    const detail = (o.detail === 'coarse') ? 'coarse' : 'fine';
    const partsData = cfg[detail] || cfg.fine;
    const headMode = o.headMode || (o.cutaway ? 'cutaway' : 'head'); // 'head'|'cap'|'preset'|'cutaway'
    const cutaway = !!(o.cutaway || o.isCutaway);
    const rng = sNode.presetRange || [1, 6];
    let setting = Number(o.setting);
    if (!Number.isFinite(setting)) setting = sNode.defaultSetting || rng[0];
    setting = clamp(setting, rng[0], rng[1]);

    const mats = createMaterials(THREE);
    const rootGrp = new THREE.Group();
    rootGrp.name = `KRAN_${sid}_${shape}_${dnKey}`;

    const bodyGrp = new THREE.Group();
    bodyGrp.name = 'valve_body_assembly';
    rootGrp.add(bodyGrp);

    const meshRefs = {};
    const clippableMeshes = [];
    const internalMeshes = [];

    Object.keys(partsData).forEach(pname => {
      const p = partsData[pname];
      const geom = decodePartToGeometry(THREE, p);
      let mat = mats[p.m] || mats.satin_nickel;
      if (pname === 'preset_ring') {
        mat = makePresetScaleMaterial(THREE, sNode.presetRing, mat);
      }
      const mesh = new THREE.Mesh(geom, mat.clone());
      mesh.name = pname;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bodyGrp.add(mesh);
      meshRefs[pname] = mesh;
      if (pname.indexOf('internal_') === 0) {
        internalMeshes.push(mesh);
      } else {
        clippableMeshes.push(mesh);
      }
    });

    // Head mount group (located at headMount.pos, rotated by headMount.rot)
    const hm = (cfg.meta && cfg.meta.headMount) || { pos: [0, 0.03, 0], rot: [0, 0, 0] };
    const mountGrp = new THREE.Group();
    mountGrp.name = 'head_mount';
    mountGrp.position.set(hm.pos[0], hm.pos[1], hm.pos[2]);
    mountGrp.rotation.set(hm.rot[0], hm.rot[1], hm.rot[2], 'XYZ');
    bodyGrp.add(mountGrp);

    // Build thermostatic head (or lockshield cap)
    const headGrp = new THREE.Group();
    headGrp.name = 'thermo_head_group';
    const headSrc = bundle.heads[sNode.headStyle];
    if (headSrc) {
      const hp = headSrc[detail] || headSrc.fine;
      Object.keys(hp).forEach(pn => {
        const g = decodePartToGeometry(THREE, hp[pn]);
        const mat = (mats[hp[pn].m] || mats.white_cap).clone();
        const m = new THREE.Mesh(g, mat);
        m.name = 'head_' + pn;
        m.castShadow = true;
        m.receiveShadow = true;
        headGrp.add(m);
        clippableMeshes.push(m);
      });
    }
    mountGrp.add(headGrp);

    // Build protective cap
    const capGrp = new THREE.Group();
    capGrp.name = 'protective_cap_group';
    const capSrc = bundle.caps[sNode.capColor];
    if (capSrc) {
      const cp = capSrc[detail] || capSrc.fine;
      Object.keys(cp).forEach(pn => {
        const g = decodePartToGeometry(THREE, cp[pn]);
        const mat = (mats[cp[pn].m] || mats.white_cap).clone();
        const m = new THREE.Mesh(g, mat);
        m.name = 'cap_' + pn;
        m.castShadow = true;
        m.receiveShadow = true;
        capGrp.add(m);
        clippableMeshes.push(m);
      });
    }
    mountGrp.add(capGrp);

    // Cutaway plane (clips camera-facing half so internals shine cleanly)
    const cutNormal = shape === 'hblok' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(1, 0, 0);
    const cutPlane = o.cutawayPlane || new THREE.Plane(cutNormal, 0.0001);
    const applyCutaway = (active) => {
      clippableMeshes.forEach(m => {
        if (!m.material) return;
        m.material.clipShadows = false;
        m.material.clippingPlanes = active ? [cutPlane] : null;
        m.material.needsUpdate = true;
      });
      internalMeshes.forEach(m => {
        m.visible = !!active;
        if (!m.material) return;
        m.material.clippingPlanes = null;
        m.material.needsUpdate = true;
      });
    };

    let currentHeadMode = headMode || 'head';
    let isCutawayForced = cutaway;

    const refreshDims = () => {
      const bbox = computeVisibleBounds(THREE, rootGrp);
      const sz = new THREE.Vector3();
      bbox.getSize(sz);
      const d = {
        x: Math.round(sz.x * 10000) / 10,
        y: Math.round(sz.y * 10000) / 10,
        z: Math.round(sz.z * 10000) / 10,
        minY: Math.round(bbox.min.y * 10000) / 10,
        maxY: Math.round(bbox.max.y * 10000) / 10,
        minZ: Math.round(bbox.min.z * 10000) / 10,
        maxZ: Math.round(bbox.max.z * 10000) / 10
      };
      rootGrp.dimensionsMm = d;
      rootGrp.userData.dims = d;
      return d;
    };

    const applyHeadMode = (mode) => {
      const md = mode || 'head';
      currentHeadMode = md;
      const isLock = (sNode.role === 'return_lockshield');
      headGrp.visible = (md === 'head') || (isLock && md === 'cap');
      capGrp.visible = (md === 'cap') && !isLock;
      applyCutaway(md === 'cutaway' || isCutawayForced);
      return refreshDims();
    };

    const applySetting = (val) => {
      const rawV = (val === null || val === undefined || val === '') ? NaN : Number(val);
      const sv = clamp(Number.isFinite(rawV) ? rawV : setting, rng[0], rng[1]);
      setting = sv;
      const frac = (rng[1] > rng[0]) ? (sv - rng[0]) / (rng[1] - rng[0]) : 0.5;
      const ang = frac * Math.PI * 1.65;
      const pr = meshRefs.preset_ring;
      if (pr) {
        if (shape === 'osevoy' || shape === 'hblok') pr.rotation.x = ang;
        else pr.rotation.y = ang;
      }
      const ls = meshRefs.lockshield_spindle;
      if (ls) {
        const turns = sv - rng[0];
        const liftLs = frac * 0.0024;
        if (shape === 'osevoy' || shape === 'hblok') {
          ls.rotation.x = turns * Math.PI * 2.0;
          ls.position.x = -liftLs;
        } else {
          ls.rotation.y = turns * Math.PI * 2.0;
          ls.position.y = liftLs;
        }
      }
      const slv = meshRefs.internal_seat_brass_machined;
      if (slv && shape !== 'hblok') {
        // Rotate internal sleeve/disc subtly so flow aperture visibly changes in cutaway (never flip H-block balls!)
        if (shape === 'osevoy') slv.rotation.x = ang * 0.6;
        else slv.rotation.y = ang * 0.6;
      }
      const disc = meshRefs.internal_seat_epdm_black;
      if (disc && shape !== 'hblok') {
        const lift = frac * 0.0018;
        if (shape === 'osevoy') disc.position.x = -lift;
        else disc.position.y = lift;
      }
    };

    applySetting(setting);
    const dimensionsMm = applyHeadMode(headMode);

    const meta = cfg.meta || {};
    const ports = Object.assign(
      shape === 'hblok' ? { inDir: [0, -1, 0], outDir: [0, 1, 0] } : {},
      meta.ports || { in: [0, 0, -0.04], out: [0, 0, 0.04], inDir: [0, 0, -1], outDir: [0, 0, 1] }
    );

    rootGrp.ports = ports;
    rootGrp.spec = Object.assign({}, sNode, meta.dimensionsMm || {}, { shape, dn: dnKey });
    rootGrp.userData.ports = ports;
    rootGrp.userData.spec = rootGrp.spec;
    rootGrp.userData.setSetting = applySetting;
    rootGrp.userData.setHeadMode = applyHeadMode;
    rootGrp.userData.setCutaway = (on) => {
      isCutawayForced = !!on;
      return applyHeadMode(currentHeadMode);
    };

    const result = {
      object: rootGrp,
      group: rootGrp,
      ports: ports,
      spec: rootGrp.spec,
      get dimensionsMm() { return rootGrp.dimensionsMm; },
      catalogDimsMm: meta.dimensionsMm || {}
    };
    return result;
  }

  function disposeObject(root) {
    if (!root || typeof root.traverse !== 'function') return;
    root.traverse(obj => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if (obj.material) {
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach(m => {
          if (!m) return;
          ['map', 'bumpMap', 'roughnessMap'].forEach(k => {
            if (m[k] && typeof m[k].dispose === 'function' && (!_sharedSand || (m[k] !== _sharedSand.bump && m[k] !== _sharedSand.rough))) {
              m[k].dispose();
            }
          });
          if (typeof m.dispose === 'function') m.dispose();
        });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  function listCatalog() {
    const b = getMeshesBundle();
    if (!b || !b.series) return [];
    return Object.keys(b.series).map(sid => {
      const s = b.series[sid];
      return {
        id: sid,
        brand: s.brand,
        name: s.name,
        role: s.role,
        mode: s.mode,
        afc: s.afc,
        headThread: s.headThread,
        shapes: Object.keys(s.shapes),
        dnsByShape: Object.fromEntries(Object.keys(s.shapes).map(sh => [sh, Object.keys(s.shapes[sh])]))
      };
    });
  }

  function create(THREE, opt) {
    const T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacRadiatorKranlar3D] THREE uzatilishi shart');
    const defaults = opt || {};
    return {
      listCatalog: listCatalog,
      getBundle: getMeshesBundle,
      getHisob: getHisobEngine,
      buildValve: (opts) => buildValveCore(T, Object.assign({}, defaults, opts)),
      disposeObject: disposeObject
    };
  }

  return {
    version: '5.0.0',
    listCatalog: listCatalog,
    getBundle: getMeshesBundle,
    getHisob: getHisobEngine,
    create: create,
    buildValve: (opts) => {
      const T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacRadiatorKranlar3D] THREE topilmadi');
      return buildValveCore(T, opts);
    },
    disposeObject: disposeObject
  };
}));
