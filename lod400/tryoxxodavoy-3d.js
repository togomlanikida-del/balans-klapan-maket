/**
 * ============================================================================
 * HVAC PRO — Fankoyl 3-Xodovoy (Tryoxxodavoy) Klapanlar & Elektr Privodlar
 * 1:1 3D CAD Moduli (lod400/tryoxxodavoy-3d.js)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacTryoxxodavoy3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function getMeshesBundle() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacTryoxxodavoyBlenderMeshes) {
      return globalThis.HvacTryoxxodavoyBlenderMeshes;
    }
    if (typeof window !== 'undefined' && window.HvacTryoxxodavoyBlenderMeshes) {
      return window.HvacTryoxxodavoyBlenderMeshes;
    }
    if (typeof require === 'function') {
      try {
        return require('./tryoxxodavoy-blender-meshes.js');
      } catch (_) {}
    }
    return null;
  }

  function getHisobEngine() {
    if (typeof globalThis !== 'undefined' && globalThis.HVAC_TRYOXXODAVOY) {
      return globalThis.HVAC_TRYOXXODAVOY;
    }
    if (typeof window !== 'undefined' && window.HVAC_TRYOXXODAVOY) {
      return window.HVAC_TRYOXXODAVOY;
    }
    if (typeof require === 'function') {
      try {
        return require('./tryoxxodavoy-hisob.js');
      } catch (_) {}
    }
    return null;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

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

  let _sharedSand = null;

  function makeCanvasTex(THREE, w, h, drawFn, repeat) {
    if (typeof document === 'undefined' || !THREE || !THREE.CanvasTexture) return null;
    try {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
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
    let seed = 7761;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const bump = makeCanvasTex(THREE, 128, 128, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = clamp(Math.floor(115 + (rnd() - 0.5) * 84), 24, 236);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);
    const rough = makeCanvasTex(THREE, 128, 128, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = clamp(Math.floor(146 + (rnd() - 0.5) * 52), 88, 224);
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
    const sandOpt = maps.bump ? { bumpMap: maps.bump, bumpScale: 0.00050, roughnessMap: maps.rough } : {};
    const std = (color, roughness, metalness, extra) =>
      new THREE.MeshStandardMaterial(Object.assign({
        color, roughness, metalness, envMapIntensity: 1.0, side: THREE.DoubleSide
      }, extra || {}));
    const phys = (color, roughness, metalness, clearcoat, extra) => {
      if (typeof THREE.MeshPhysicalMaterial === 'function') {
        return new THREE.MeshPhysicalMaterial(Object.assign({
          color, roughness, metalness, envMapIntensity: 1.02,
          clearcoat: clearcoat || 0.10, clearcoatRoughness: 0.22, side: THREE.DoubleSide
        }, extra || {}));
      }
      return std(color, roughness, metalness, extra);
    };
    return {
      brass_forged:   std(0xc29a4e, 0.36, 0.78, sandOpt),
      brass_red:      std(0xb87e46, 0.36, 0.78, sandOpt),
      brass_machined: std(0xdfb658, 0.18, 0.85),
      brass_thread:   std(0xb6852c, 0.22, 0.84),
      copper_tube:    std(0xd07449, 0.24, 0.88),
      satin_nickel:   std(0xb8c0cc, 0.32, 0.80, sandOpt),
      chrome_bright:  std(0xdce3ec, 0.15, 0.90),
      steel_pin:      std(0xdbe1ea, 0.16, 0.88),
      epdm_black:     std(0x111317, 0.74, 0.02, { envMapIntensity: 0.45 }),
      poly_black:     std(0x181a1f, 0.42, 0.02, { envMapIntensity: 0.45 }),
      poly_dark_grey: std(0x282d36, 0.42, 0.03),
      grey_ring:      std(0x525c6b, 0.36, 0.04),
      white_cap:      phys(0xedf1f6, 0.28, 0.01, 0.08, { envMapIntensity: 0.40 }),
      light_grey_abs: phys(0xa8b1be, 0.32, 0.02, 0.06, { envMapIntensity: 0.40 }),
      gia_red:        phys(0xdc2626, 0.34, 0.01, 0.06),
      ind_blue:       phys(0x0284c7, 0.26, 0.02, 0.12),
      cable_white:     std(0xe2e8f0, 0.45, 0.01),
      cable_black:     std(0x1e2228, 0.46, 0.01),
      bronze_gunmetal: std(0xa97142, 0.36, 0.78, sandOpt),
      belimo_orange:   phys(0xf25c05, 0.35, 0.02, 0.08),
      siemens_red:     phys(0xe11d48, 0.28, 0.02, 0.08),
      esbe_blue:       phys(0x0284c7, 0.26, 0.02, 0.12)
    };
  }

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
      throw new Error('[HvacTryoxxodavoy3D] tryoxxodavoy-blender-meshes.js yuklanmagan!');
    }
    const o = opts || {};
    const seriesKeys = Object.keys(bundle.series);
    const sid = bundle.series[o.seriesId || o.key] ? (o.seriesId || o.key) : seriesKeys[0];
    const sNode = bundle.series[sid];
    const shapeKeys = Object.keys(sNode.shapes);
    const shape = sNode.shapes[o.shape] ? o.shape : (sNode.shapes['4port'] ? '4port' : shapeKeys[0]);
    const dnKeys = Object.keys(sNode.shapes[shape]);
    let dnKey = o.dn || 'DN15';
    if (!sNode.shapes[shape][dnKey]) {
      const alt = 'DN' + String(dnKey).replace(/^DN/i, '');
      dnKey = sNode.shapes[shape][alt] ? alt : dnKeys[0];
    }
    const cfg = sNode.shapes[shape][dnKey];
    const detail = (o.detail === 'coarse') ? 'coarse' : 'fine';
    const partsData = cfg[detail] || cfg.fine;
    const headMode = o.headMode || (o.cutaway ? 'cutaway' : 'actuator'); // 'actuator'|'cap'|'stem'|'cutaway'
    const cutaway = !!(o.cutaway || o.isCutaway);
    let openPct = Number(o.openPct);
    if (!Number.isFinite(openPct)) openPct = 100;
    openPct = clamp(openPct, 0, 100);

    const mats = createMaterials(THREE);
    const rootGrp = new THREE.Group();
    rootGrp.name = `TRYOXXODAVOY_${sid}_${shape}_${dnKey}`;

    const bodyGrp = new THREE.Group();
    bodyGrp.name = 'valve_body_assembly';
    rootGrp.add(bodyGrp);

    const meshRefs = {};
    const clippableMeshes = [];
    const internalMeshes = [];

    Object.keys(partsData).forEach(pname => {
      const p = partsData[pname];
      const geom = decodePartToGeometry(THREE, p);
      const mat = (mats[p.m] || mats.brass_forged).clone();
      const mesh = new THREE.Mesh(geom, mat);
      mesh.name = pname;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bodyGrp.add(mesh);
      meshRefs[pname] = mesh;
      if (pname.indexOf('internal_') === 0) {
        internalMeshes.push(mesh);
      } else if (pname !== 'valve_stem' && pname !== 'bypass_lockshield') {
        clippableMeshes.push(mesh);
      }
    });

    // Head mount group
    const meta = cfg.meta || {};
    const hm = meta.headMount || { pos: [0, 0.03, 0], rot: [0, 0, 0] };
    const mountGrp = new THREE.Group();
    mountGrp.name = 'head_mount';
    mountGrp.position.set(hm.pos[0], hm.pos[1], hm.pos[2]);
    mountGrp.rotation.set(hm.rot[0], hm.rot[1], hm.rot[2], 'XYZ');
    bodyGrp.add(mountGrp);

    // Electric actuator group
    const actGrp = new THREE.Group();
    actGrp.name = 'actuator_group';
    const actSrc = bundle.actuators[sNode.actuatorStyle];
    const actRefs = {};
    if (actSrc) {
      const ap = actSrc[detail] || actSrc.fine;
      Object.keys(ap).forEach(pn => {
        const g = decodePartToGeometry(THREE, ap[pn]);
        const mat = (mats[ap[pn].m] || mats.white_cap).clone();
        const m = new THREE.Mesh(g, mat);
        m.name = 'act_' + pn;
        m.castShadow = true;
        m.receiveShadow = true;
        actGrp.add(m);
        actRefs[pn] = m;
        clippableMeshes.push(m);
      });
    }
    mountGrp.add(actGrp);

    // Protective manual cap group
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

    // Cutaway plane along local Z=0 (synced with rootGrp.matrixWorld so placed/rotated assemblies clip cleanly)
    const localCutPlane = o.cutawayPlane ? null : new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0001);
    const cutPlane = o.cutawayPlane || localCutPlane.clone();
    const syncCutPlane = () => {
      if (!localCutPlane) return;
      rootGrp.updateMatrixWorld(true);
      cutPlane.copy(localCutPlane).applyMatrix4(rootGrp.matrixWorld);
    };
    const applyCutaway = (active) => {
      if (active) syncCutPlane();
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

    let currentHeadMode = headMode || 'actuator';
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
        maxY: Math.round(bbox.max.y * 10000) / 10
      };
      rootGrp.dimensionsMm = d;
      rootGrp.userData.dims = d;
      return d;
    };

    const applyHeadMode = (mode) => {
      const md = mode || 'actuator';
      currentHeadMode = md;
      actGrp.visible = (md === 'actuator' || md === 'cutaway');
      capGrp.visible = (md === 'cap');
      applyCutaway(md === 'cutaway' || isCutawayForced);
      return refreshDims();
    };

    const isRotary = (sNode.strokeMm >= 90 || sNode.actuatorStyle === 'esbe_mba100' || sNode.actuatorStyle === 'belimo_nr24a' || sNode.actuatorStyle === 'watts_classic');
    const strokeM = clamp(((meta.strokeMm || 3.2) / 1000.0), 0.0020, 0.0055);
    const applyOpenPct = (pct) => {
      const raw = (pct === null || pct === undefined || pct === '') ? NaN : Number(pct);
      openPct = clamp(Number.isFinite(raw) ? raw : openPct, 0, 100);
      const frac = openPct / 100.0;
      const lift = frac * strokeM;

      // Valve stem translates along Y (or rotates 90 deg for rotary valves)
      if (meshRefs.valve_stem) {
        if (isRotary) meshRefs.valve_stem.rotation.y = frac * (Math.PI * 0.5);
        else meshRefs.valve_stem.position.y = lift * 0.65;
      }
      if (meshRefs.internal_stem_steel) meshRefs.internal_stem_steel.position.y = lift;
      if (meshRefs.internal_plug_brass) meshRefs.internal_plug_brass.position.y = lift;
      if (meshRefs.internal_plug_epdm) meshRefs.internal_plug_epdm.position.y = lift;
      if (meshRefs.internal_plug_chrome) meshRefs.internal_plug_chrome.rotation.y = frac * (Math.PI * 0.5);

      // Actuator visual stroke indicator moves visibly
      if (actRefs.actuator_indicator) {
        if (isRotary) {
          actRefs.actuator_indicator.rotation.y = frac * (Math.PI * 0.5);
        } else {
          actRefs.actuator_indicator.position.y = frac * 0.0042;
        }
      }
    };

    applyOpenPct(openPct);
    const dimensionsMm = applyHeadMode(headMode);

    const ports = meta.ports || { A: [-0.04, 0, 0], AB: [0.04, 0, 0], ADir: [-1, 0, 0], ABDir: [1, 0, 0] };
    rootGrp.ports = ports;
    rootGrp.spec = Object.assign({}, sNode, meta.dimensionsMm || {}, { shape, dn: dnKey });
    rootGrp.userData.ports = ports;
    rootGrp.userData.spec = rootGrp.spec;
    rootGrp.userData.setHeadMode = applyHeadMode;
    rootGrp.userData.setOpenPct = applyOpenPct;
    rootGrp.userData.syncCutawayPlane = syncCutPlane;
    rootGrp.userData.setCutaway = (on) => {
      isCutawayForced = !!on;
      return applyHeadMode(currentHeadMode);
    };

    return {
      object: rootGrp,
      group: rootGrp,
      ports: ports,
      spec: rootGrp.spec,
      cadVerified: !!sNode.cadVerified,
      get dimensionsMm() { return rootGrp.dimensionsMm; },
      catalogDimsMm: meta.dimensionsMm || {}
    };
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
        brandName: s.brandName,
        name: s.name,
        categoryLabel: s.categoryLabel,
        headThread: s.headThread,
        actuatorName: s.actuatorName,
        refImg: s.refImg,
        shapes: Object.keys(s.shapes),
        dnsByShape: Object.fromEntries(Object.keys(s.shapes).map(sh => [sh, Object.keys(s.shapes[sh])]))
      };
    });
  }

  function create(THREE, opt) {
    const T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacTryoxxodavoy3D] THREE uzatilishi shart');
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
    version: '1.0.0',
    listCatalog: listCatalog,
    getBundle: getMeshesBundle,
    getHisob: getHisobEngine,
    create: create,
    buildValve: (opts) => {
      const T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacTryoxxodavoy3D] THREE topilmadi');
      return buildValveCore(T, opts);
    },
    disposeObject: disposeObject
  };
}));
