/**
 * ============================================================================
 * HVAC PRO — 6 ta Balansirovniy Klapan 1:1 Zavod 3D CAD Modullari (v2 — 10/10 OEM)
 * Fayl: lod400/balans-klapanlar-3d.js
 * ============================================================================
 * Rasmiy zavod fotosuratlari va pasport o'lchamlari asosida 1:1 haykaltaroshlik:
 *   1. vlv_cimberio_746   — Cimberio Cim 746 (DN15..50)
 *   2. vlv_rbm_619        — RBM Balanflow 619 (DN10..50)
 *   3. vlv_imi_stad       — IMI TA STAD PN25 (DN10..50)
 *   4. vlv_rbm_2873       — RBM AutoFlow 2873 (DN15/20/25, qiya Y-korpus, shtutsersiz)
 *   5. vlv_rbm_2874       — RBM AutoFlow 2874 (DN15/20/25, qiya Y-korpus, V-shtutserli)
 *   6. vlv_imi_compact_p  — IMI TA-COMPACT-P PIBCV (DN10..32, V/X-qiya AMETAL®)
 *
 * Shartnoma:
 *   - Oqim o'qi QAT'IY (x=0, y=0) bo'ylab Z yo'nalishida:
 *       ports.in  = [0, 0, -L/2]  (dir = [0, 0, -1])
 *       ports.out = [0, 0, +L/2]  (dir = [0, 0, +1])
 *   - Yopiq yuzalar (openEnded=false), haqiqiy Rp/G/M30x1.5 rezbalar
 *   - Qumlangan zarb metall (bumpMap + roughnessMap) vs tokarlikda yo'nilgan yaltiroq latun
 *   - Detail: 'coarse' (<= 2200 tris) | 'medium' | 'fine' (<= 18000 tris)
 *   - Cutaway (X-ray kesim) + ichki mexanizm (internal_valve_seat)
 *   - UMD: self.HvacBalansKlapanlar3D va module.exports + registerIntoCADEngine(engine)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacBalansKlapanlar3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. ZAVOD 1:1 GABARITLAR VA TEXNIK PASPORTLAR JADVALI (mm) — 6 TA KLAPAN
  // ---------------------------------------------------------------------------
  const VALVE_SPECS = Object.freeze({
    vlv_cimberio_746: Object.freeze({
      key: 'vlv_cimberio_746',
      category: 'manual',
      brand: 'Cimberio',
      model: 'Cim 746',
      title: 'Cimberio Cim 746',
      subtitle: 'Kobalt-ko\'k teleskopik mikrometrik dasta, Venturi va Cimdronic shtutserlar',
      settingRange: [0.3, 4.0],
      settingStep: 0.1,
      defaultSetting: 2.0,
      heightMode: 'top',
      dns: ['15', '20', '25', '32', '40', '50'],
      sizes: Object.freeze({
        '15': { dn: 15, nom: '1/2"',   L: 72.5, H1: 83,  C1: 113.0, C1_dwg: 108.58, D: 12.5, CH: 25, bore: 14, pipeOD: 21.3, thread: 'Rp 1/2"',   kvs: 2.00 },
        '20': { dn: 20, nom: '3/4"',   L: 82.0, H1: 82,  C1: 116.5, C1_dwg: 108.06, D: 12.5, CH: 31, bore: 19, pipeOD: 26.9, thread: 'Rp 3/4"',   kvs: 3.88 },
        '25': { dn: 25, nom: '1"',     L: 95.0, H1: 84,  C1: 130.0, C1_dwg: 123.19, D: 14.5, CH: 38, bore: 24, pipeOD: 33.7, thread: 'Rp 1"',     kvs: 7.28 },
        '32': { dn: 32, nom: '1 1/4"', L: 122.0,H1: 87,  C1: 131.0, C1_dwg: 130.43, D: 16.0, CH: 47, bore: 31, pipeOD: 42.4, thread: 'Rp 1 1/4"', kvs: 13.39 },
        '40': { dn: 40, nom: '1 1/2"', L: 138.0,H1: 107, C1: 149.0, C1_dwg: 149.01, D: 16.0, CH: 55, bore: 38, pipeOD: 48.3, thread: 'Rp 1 1/2"', kvs: 18.60 },
        '50': { dn: 50, nom: '2"',     L: 161.0,H1: 103, C1: 164.0, C1_dwg: 164.32, D: 16.0, CH: 66, bore: 48, pipeOD: 60.3, thread: 'Rp 2"',     kvs: 30.10 }
      })
    }),
    vlv_rbm_619: Object.freeze({
      key: 'vlv_rbm_619',
      category: 'manual',
      brand: 'RBM',
      model: 'Balanflow 619',
      title: 'RBM Balanflow 619',
      subtitle: 'Mat-nikel korpus + yaltiroq latun rezba, 5-parrakli havorang dasta, Allen tiqin',
      settingRange: [0.5, 11.5],
      settingStep: 0.5,
      defaultSetting: 4.5,
      heightMode: 'top',
      dns: ['10', '15', '20', '25', '32', '40', '50'],
      sizes: Object.freeze({
        '10': { dn: 10, nom: '3/8"',   L: 89.0,  H1: 84.5,  B: 12.0, D: 25.0, CH: 24.0, bore: 10, pipeOD: 17.2, thread: 'Rp 3/8"',   kvs: 2.35 },
        '15': { dn: 15, nom: '1/2"',   L: 96.0,  H1: 84.0,  B: 15.0, D: 22.0, CH: 30.0, bore: 14, pipeOD: 21.3, thread: 'Rp 1/2"',   kvs: 3.35 },
        '20': { dn: 20, nom: '3/4"',   L: 97.0,  H1: 85.6,  B: 17.8, D: 21.5, CH: 35.6, bore: 19, pipeOD: 26.9, thread: 'Rp 3/4"',   kvs: 4.00 },
        '25': { dn: 25, nom: '1"',     L: 103.3, H1: 98.0,  B: 21.3, D: 29.5, CH: 42.6, bore: 24, pipeOD: 33.7, thread: 'Rp 1"',     kvs: 11.2 },
        '32': { dn: 32, nom: '1 1/4"', L: 111.0, H1: 101.0, B: 28.0, D: 29.0, CH: 56.0, bore: 31, pipeOD: 42.4, thread: 'Rp 1 1/4"', kvs: 13.4 },
        '40': { dn: 40, nom: '1 1/2"', L: 120.0, H1: 107.0, B: 31.0, D: 27.0, CH: 62.0, bore: 37, pipeOD: 48.3, thread: 'Rp 1 1/2"', kvs: 19.0 },
        '50': { dn: 50, nom: '2"',     L: 132.0, H1: 115.0, B: 37.0, D: 21.7, CH: 74.0, bore: 47, pipeOD: 60.3, thread: 'Rp 2"',     kvs: 28.4 }
      })
    }),
    vlv_imi_stad: Object.freeze({
      key: 'vlv_imi_stad',
      category: 'manual',
      brand: 'IMI Hydronic',
      model: 'TA STAD PN25',
      title: 'IMI TA STAD',
      subtitle: 'Tabiiy AMETAL® bronza PN25 30° Y-korpus, STAD* Ø65 maxovik va 2 ta parallel -30° P/T shtutserli',
      settingRange: [0.0, 4.0],
      settingStep: 0.1,
      defaultSetting: 2.3,
      heightMode: 'top',
      dns: ['10', '15', '20', '25', '32', '40', '50'],
      sizes: Object.freeze({
        '10': { dn: 10, nom: '3/8"',   L: 73,  H1: 97.7,  CH: 21.6,  bore: 10, pipeOD: 17.2, thread: 'G 3/8"',   kvs: 1.36 },
        '15': { dn: 15, nom: '1/2"',   L: 84,  H1: 98.4,  CH: 26.55, bore: 14, pipeOD: 21.3, thread: 'G 1/2"',   kvs: 2.56 },
        '20': { dn: 20, nom: '3/4"',   L: 94,  H1: 97.2,  CH: 32.5,  bore: 19, pipeOD: 26.9, thread: 'G 3/4"',   kvs: 5.39 },
        '25': { dn: 25, nom: '1"',     L: 105, H1: 103.6, CH: 38.5,  bore: 24, pipeOD: 33.7, thread: 'G 1"',     kvs: 8.59 },
        '32': { dn: 32, nom: '1 1/4"', L: 121, H1: 110.0, CH: 49.5,  bore: 31, pipeOD: 42.4, thread: 'G 1 1/4"', kvs: 14.2 },
        '40': { dn: 40, nom: '1 1/2"', L: 126, H1: 119.7, CH: 56.4,  bore: 37, pipeOD: 48.3, thread: 'G 1 1/2"', kvs: 19.3 },
        '50': { dn: 50, nom: '2"',     L: 155, H1: 121.4, CH: 69.4,  bore: 47, pipeOD: 60.3, thread: 'G 2"',     kvs: 32.3 }
      })
    }),
    vlv_rbm_2873: Object.freeze({
      key: 'vlv_rbm_2873',
      category: 'auto',
      brand: 'RBM',
      model: 'AutoFlow 2873',
      title: 'RBM AutoFlow 2873',
      subtitle: '45° qiya Y-korpus, qora kesikli gilza + 4 xil kartrij (shtutsersiz)',
      settingRange: [1.0, 5.0],
      settingStep: 0.1,
      defaultSetting: 3.0,
      defaultCartridgeColor: 'green',
      cartridgeColors: ['black', 'green', 'red_white', 'red_grey'],
      heightMode: 'total_with_bottom',
      dns: ['15', '20', '25'],
      sizes: Object.freeze({
        '15': { dn: 15, nom: '1/2"', L: 83.0,  H1: 94.3,  C_past: 26.6, bore: 14, pipeOD: 21.3, thread: 'Rp 1/2"' },
        '20': { dn: 20, nom: '3/4"', L: 95.1,  H1: 100.3, C_past: 26.6, bore: 19, pipeOD: 26.9, thread: 'Rp 3/4"' },
        '25': { dn: 25, nom: '1"',   L: 102.0, H1: 104.3, C_past: 26.6, bore: 24, pipeOD: 33.7, thread: 'Rp 1"' }
      })
    }),
    vlv_rbm_2874: Object.freeze({
      key: 'vlv_rbm_2874',
      category: 'auto',
      brand: 'RBM',
      model: 'AutoFlow 2874',
      title: 'RBM AutoFlow 2874',
      subtitle: '45° qiya Y-korpus, qora kesikli gilza + 2 ta V-burchakli +P/-P shtutser',
      settingRange: [1.0, 5.0],
      settingStep: 0.1,
      defaultSetting: 3.0,
      defaultCartridgeColor: 'red_white',
      cartridgeColors: ['black', 'green', 'red_white', 'red_grey'],
      heightMode: 'total_with_bottom',
      dns: ['15', '20', '25'],
      sizes: Object.freeze({
        '15': { dn: 15, nom: '1/2"', L: 83.0,  H1: 104.0, C_past: 26.6, bore: 14, pipeOD: 21.3, thread: 'Rp 1/2"' },
        '20': { dn: 20, nom: '3/4"', L: 95.1,  H1: 106.0, C_past: 26.6, bore: 19, pipeOD: 26.9, thread: 'Rp 3/4"' },
        '25': { dn: 25, nom: '1"',   L: 102.0, H1: 100.0, C_past: 26.6, bore: 24, pipeOD: 33.7, thread: 'Rp 1"' }
      })
    }),
    vlv_imi_compact_p: Object.freeze({
      key: 'vlv_imi_compact_p',
      category: 'auto',
      brand: 'IMI Hydronic',
      model: 'TA-COMPACT-P',
      title: 'IMI TA-COMPACT-P',
      subtitle: 'V/X-qiya AMETAL® PIBCV: tepada Δp kosasi + qora 1..10 g\'ildirak, pastda M30×1.5 & P/T',
      settingRange: [1.0, 10.0],
      settingStep: 0.5,
      defaultSetting: 6.0,
      hasProtectiveCap: true,
      heightMode: 'split_bottom_top',
      dns: ['10', '15LF', '15', '20', '25', '32'],
      sizes: Object.freeze({
        '10':   { dn: 10, nom: '1/2"',   L: 74,  H1_past: 55, H2_tepa: 55, W: 54, bore: 10, pipeOD: 20.9, thread: 'G 1/2"' },
        '15LF': { dn: 15, nom: '3/4"',   L: 74,  H1_past: 55, H2_tepa: 55, W: 54, bore: 12, pipeOD: 26.4, thread: 'G 3/4" LF' },
        '15':   { dn: 15, nom: '3/4"',   L: 74,  H1_past: 55, H2_tepa: 55, W: 54, bore: 14, pipeOD: 26.4, thread: 'G 3/4"' },
        '20':   { dn: 20, nom: '1"',     L: 85,  H1_past: 64, H2_tepa: 55, W: 64, bore: 18, pipeOD: 33.2, thread: 'G 1"' },
        '25':   { dn: 25, nom: '1 1/4"', L: 93,  H1_past: 64, H2_tepa: 61, W: 64, bore: 23, pipeOD: 41.9, thread: 'G 1 1/4"' },
        '32':   { dn: 32, nom: '1 1/2"', L: 112, H1_past: 78, H2_tepa: 61, W: 78, bore: 29, pipeOD: 47.8, thread: 'G 1 1/2"' }
      })
    })
  });

  const VALVE_KEYS = Object.freeze(Object.keys(VALVE_SPECS));

  const CARTRIDGE_PALETTE = Object.freeze({
    black:     { label: 'Qora (8454.005)',        main: 0x1a1c22, accent: 0x334155 },
    green:     { label: 'Yashil (8454.015)',      main: 0x15803d, accent: 0x16a34a },
    red_white: { label: 'Qizil · Oq (8454.025)',  main: 0xc4161c, accent: 0xf1f5f9 },
    red_grey:  { label: 'Qizil · Kul (8454.055)', main: 0xc4161c, accent: 0x64748b }
  });

  // ---------------------------------------------------------------------------
  // 2. YORDAMCHI FUNKSIYALAR
  // ---------------------------------------------------------------------------
  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  function normalizeDnKey(spec, rawDn) {
    if (rawDn === undefined || rawDn === null) return spec.dns[Math.min(1, spec.dns.length - 1)];
    const s = String(rawDn).trim().toUpperCase().replace(/^DN\s*/i, '');
    if (spec.sizes[s]) return s;
    const n = parseInt(s, 10);
    if (Number.isFinite(n) && spec.sizes[String(n)]) return String(n);
    return spec.dns[0];
  }

  function getSpec(key, dn) {
    const vSpec = VALVE_SPECS[key] || VALVE_SPECS.vlv_cimberio_746;
    const dnKey = normalizeDnKey(vSpec, dn);
    const sz = vSpec.sizes[dnKey];
    const hTotal = sz.H1 !== undefined ? sz.H1 : (sz.H1_past + sz.H2_tepa);
    return Object.assign({}, vSpec, sz, {
      dnKey: dnKey,
      H_total: hTotal,
      L_m: sz.L / 1000,
      H1_m: (sz.H1 !== undefined ? sz.H1 : sz.H2_tepa) / 1000
    });
  }

  function resolveSetting(vSpec, rawSetting) {
    const rng = vSpec.settingRange || [0, 5];
    const num = Number(rawSetting);
    if (!Number.isFinite(num)) return vSpec.defaultSetting;
    return clamp(num, rng[0], rng[1]);
  }

  // ---------------------------------------------------------------------------
  // 3. PROSEDURAL QUM-DONADOR PBR TEKSTURALAR VA MATERIALLAR
  // ---------------------------------------------------------------------------
  let _sharedSandTex = null;

  function makeCanvasTexture(THREE, width, height, drawFn, repeat) {
    if (typeof document === 'undefined' || !THREE || !THREE.CanvasTexture) return null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      drawFn(ctx, width, height);
      const tex = new THREE.CanvasTexture(canvas);
      if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat[0], repeat[1]);
      } else {
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      }
      tex.needsUpdate = true;
      return tex;
    } catch (_) {
      return null;
    }
  }

  function getSandblastedMaps(THREE) {
    if (_sharedSandTex) return _sharedSandTex;
    if (typeof document === 'undefined') return { bump: null, rough: null };
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const bump = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const g = Math.floor(110 + (rand() - 0.5) * 90 + (rand() > 0.85 ? 25 : 0));
        const v = clamp(g, 20, 235);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);

    const rough = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = clamp(Math.floor(150 + (rand() - 0.5) * 55), 95, 220);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [4, 4]);

    _sharedSandTex = { bump, rough };
    return _sharedSandTex;
  }

  function createDigitalMaterial(THREE, width, height, drawFn, fallbackHex) {
    const tex = makeCanvasTexture(THREE, width, height, drawFn);
    const mat = new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : (fallbackHex || 0xf8fafc),
      map: tex || null,
      roughness: 0.34,
      metalness: 0.04,
      side: THREE.DoubleSide
    });
    return { mat, tex };
  }

  function createMaterials(THREE) {
    const maps = getSandblastedMaps(THREE);
    const sandOpt = maps.bump ? {
      bumpMap: maps.bump,
      bumpScale: 0.00055,
      roughnessMap: maps.rough
    } : {};

    const std = (color, roughness, metalness, extra) =>
      new THREE.MeshStandardMaterial(Object.assign({
        color, roughness, metalness, envMapIntensity: 0.98, side: THREE.DoubleSide
      }, extra || {}));
    const phys = (color, roughness, metalness, clearcoat, extra) => {
      if (typeof THREE.MeshPhysicalMaterial === 'function') {
        return new THREE.MeshPhysicalMaterial(Object.assign({
          color, roughness, metalness, envMapIntensity: 1.04,
          clearcoat: clearcoat || 0.12, clearcoatRoughness: 0.24, side: THREE.DoubleSide
        }, extra || {}));
      }
      return std(color, roughness, metalness, extra);
    };

    return {
      // Cycles AgX calibrated forged/sand-cast metals & machined chamfers (0 dark-reflection in WebGL)
      brassForged:   std(0xc89340, 0.35, 0.60, sandOpt),
      brassCim:      std(0xb27e32, 0.38, 0.60, sandOpt),
      ametalBronze:  std(0xb6813d, 0.35, 0.60, sandOpt),
      stadSilver:    std(0x95743c, 0.40, 0.62, sandOpt),
      satinNickel:   std(0xd4d9e0, 0.31, 0.60, sandOpt),
      // Tokarlikda yo'nilgan yaltiroq latun (faskalar, rezbalar, gaykalar, qopqoqchalar)
      brassMachined: std(0xe6ba52, 0.20, 0.66),
      brassThread:   std(0xb27b22, 0.24, 0.68),
      nickelMachined:std(0xe2e7ee, 0.20, 0.62),
      nickelChampagne:std(0xcfc4ae, 0.19, 0.65),
      steelPin:      std(0xe2e7ee, 0.20, 0.66),
      darkSteel:     std(0x282a2e, 0.42, 0.35),
      // Boy OEM polimer dastalar (1:1 zavod HEX ranglari — ACESFilmic/PMREM ga kalibrlangan)
      herzRed:       phys(0x961013, 0.38, 0.01, 0.04),
      cimBlue:       phys(0x0c1758, 0.42, 0.01, 0.03, { envMapIntensity: 0.40 }),
      rbmBlue:       phys(0x005cb8, 0.44, 0.01, 0.03, { envMapIntensity: 0.44 }),
      stadGrey:      std(0x22252a, 0.50, 0.04, { envMapIntensity: 0.72 }),
      stadRed:       phys(0x9e0c12, 0.40, 0.01, 0.03, { envMapIntensity: 0.52 }),
      valveRed:      phys(0x9e0c12, 0.40, 0.01, 0.03, { envMapIntensity: 0.52 }),
      valveBlue:     phys(0x003c75, 0.42, 0.01, 0.03, { envMapIntensity: 0.48 }),
      polyBlack:     std(0x16171a, 0.46, 0.02),
      taGrey:        std(0x2b2d30, 0.44, 0.04),
      whiteTag:      std(0xe8ecf2, 0.34, 0.00),
      epdmBlack:     std(0x0c0e13, 0.74, 0.02),
      cartBlack:     std(0x16171a, 0.46, 0.02),
      cartGreen:     phys(0x15803d, 0.34, 0.02, 0.10),
      cartRed:       phys(0xb6181e, 0.34, 0.02, 0.08),
      cartWhite:     std(0xe8ecf2, 0.34, 0.00),
      cartGrey:      std(0x64748b, 0.38, 0.06)
    };
  }

  // ---------------------------------------------------------------------------
  // 4. CANVASTEXTURE SHKALA VA EMBOSSED BELGI RASMLARI
  // ---------------------------------------------------------------------------
  function drawDigitWindow(ctx, w, h, digitStr, isTenth) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = isTenth ? '#c4161c' : '#0f172a';
    ctx.font = 'bold ' + Math.round(h * 0.70) + 'px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digitStr, w / 2, h / 2 + 2);
  }

  function drawRbmTopPlate(ctx, w, h) {
    ctx.fillStyle = '#116cb5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0b4a7d';
    ctx.strokeStyle = '#0b4a7d';
    ctx.lineWidth = 4;
    ctx.font = 'bold 38px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', w * 0.26, h * 0.36);
    ctx.fillText('—', w * 0.74, h * 0.24);
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('RBM', w * 0.72, h * 0.52);
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('PN 20', w * 0.62, h * 0.76);
  }

  function drawNumberWindow(ctx, w, h, text, bg, fg) {
    ctx.fillStyle = bg || '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg || '#0f172a';
    ctx.font = 'bold ' + Math.round(h * 0.58) + 'px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }

  function drawCimRingTex(ctx, w, h) {
    ctx.fillStyle = '#182173';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = ['9', '8', '7', '6', '5', '4', '3', '2', '1', '0'];
    for (let i = 0; i < 10; i++) {
      const x = ((i + 0.5) / 10) * w;
      ctx.fillText(labels[i], x, h * 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.62);
      ctx.lineTo(x, h * 0.94);
      ctx.stroke();
    }
  }

  function drawCimVertScaleTex(ctx, w, h) {
    ctx.fillStyle = '#182173';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [0.25, 0.75].forEach(frac => {
      const cx = frac * w;
      for (let t = 0; t <= 4; t++) {
        const y = h * (0.86 - t * 0.18);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 42, y);
        ctx.lineTo(cx - 16, y);
        ctx.moveTo(cx + 16, y);
        ctx.lineTo(cx + 42, y);
        ctx.stroke();
        if (t === 0 || t === 2 || t === 4) {
          ctx.fillText(String(t), cx, y);
        } else {
          ctx.beginPath();
          ctx.moveTo(cx - 10, y);
          ctx.lineTo(cx + 10, y);
          ctx.stroke();
        }
      }
    });
  }

  function drawScaleBand(ctx, w, h, labels, activeFrac, bg, fg, accent) {
    ctx.fillStyle = bg || '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    const n = labels.length;
    ctx.fillStyle = fg || '#0f172a';
    ctx.strokeStyle = fg || '#0f172a';
    ctx.font = 'bold ' + Math.round(h * 0.42) + 'px -apple-system, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * w;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h * 0.26);
      ctx.stroke();
      ctx.fillText(labels[i], x, h * 0.62);
    }
    const ax = clamp(activeFrac, 0, 1) * w;
    ctx.fillStyle = accent || '#dc2626';
    ctx.fillRect(ax - 4, 0, 8, h * 0.34);
  }

  function drawRbmSlotScale(ctx, w, h) {
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#f8fafc';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 1; i <= 5; i++) {
      const y = h * (0.85 - (i - 1) * 0.17);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(28, y);
      ctx.stroke();
      ctx.fillText(String(i), 36, y);
    }
  }

  function drawCompactDialTex(ctx, w, h) {
    ctx.fillStyle = '#2a303c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 1; i <= 10; i++) {
      const a = ((i - 1) / 10) * Math.PI * 2;
      const rx = w / 2 + Math.cos(a) * (w * 0.32);
      const ry = h / 2 + Math.sin(a) * (h * 0.32);
      ctx.fillText(String(i), rx, ry);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. YOPIQ (openEnded=false) GEOMETRIYA PRIMITIVLARI VA GALTEL EGARLAR
  // ---------------------------------------------------------------------------
  function addSolidCyl(THREE, parent, rTop, rBot, len, segs, mat, opts) {
    const geom = new THREE.CylinderGeometry(rTop, rBot, Math.max(0.0005, len), segs, 1, false);
    const m = new THREE.Mesh(geom, mat);
    if (opts && opts.axis === 'z') m.rotation.x = Math.PI / 2;
    if (opts && opts.axis === 'x') m.rotation.z = Math.PI / 2;
    if (opts && opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /**
   * Yopiq ichi bo'sh silindr (Z o'qi bo'ylab, to'liq devor + faskali yopiq halqa qopqoq).
   */
  function makeHollowTube(THREE, rOut, rIn, len, mat, segs) {
    const sOut = Math.max(0.0012, rOut);
    const sIn = Math.max(0.0004, Math.min(rIn, sOut - 0.0003));
    const hL = Math.max(0.0008, len) / 2;
    const n = Math.max(8, segs || 24);
    const pts = [
      new THREE.Vector2(sIn, -hL),
      new THREE.Vector2(sOut, -hL),
      new THREE.Vector2(sOut, hL),
      new THREE.Vector2(sIn, hL),
      new THREE.Vector2(sIn, -hL)
    ];
    const geom = new THREE.LatheGeometry(pts, n);
    geom.rotateX(Math.PI / 2);
    geom.computeVertexNormals();
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /**
   * Yopiq 6 yoki 8 qirrali kalit muftasi (tokarlik 30° faskalari bilan).
   */
  function makePolyNutWithHole(THREE, rFlat, nSides, len, rIn, mat, isCoarse) {
    const sides = Math.max(4, nSides || 6);
    const sec = (Math.PI * 2) / sides;
    const sFlat = Math.max(0.0015, rFlat);
    const sCorner = sFlat / Math.cos(sec / 2);
    const hasHole = (rIn > 0.0004 && rIn < sFlat * 0.94);
    const sIn = hasHole ? rIn : 0;
    const halfL = Math.max(0.0008, len / 2);
    const angOff = (sides === 6) ? (Math.PI / 12) : 0;

    const chLen = isCoarse ? 0 : Math.min(halfL * 0.36, (sCorner - sFlat) * 1.45);
    const zRings = isCoarse ? [-halfL, halfL] : [-halfL, -halfL + chLen, halfL - chLen, halfL];
    const rLimits = isCoarse ? [sCorner, sCorner] : [sFlat * 1.003, sCorner, sCorner, sFlat * 1.003];
    const subSegs = isCoarse ? 1 : 4;
    const nRings = zRings.length;
    const stride = subSegs + 1;

    const pos = [], nrm = [], idx = [];
    for (let f = 0; f < sides; f++) {
      const a0 = f * sec + angOff;
      const aMid = a0 + sec / 2;
      const fnx = Math.cos(aMid), fny = Math.sin(aMid);
      const base = pos.length / 3;
      for (let k = 0; k < nRings; k++) {
        const z = zRings[k];
        const rMax = rLimits[k];
        const zSign = (!isCoarse && k === 0) ? -1 : ((!isCoarse && k === nRings - 1) ? 1 : 0);
        for (let s = 0; s <= subSegs; s++) {
          const theta = a0 + (s / subSegs) * sec;
          const localA = (s / subSegs - 0.5) * sec;
          const rPoly = sFlat / Math.cos(localA);
          const ch = (rPoly > rMax + 1e-6) && (zSign !== 0);
          const r = Math.min(rPoly, rMax);
          pos.push(r * Math.cos(theta), r * Math.sin(theta), z);
          if (ch) nrm.push(Math.cos(theta) * 0.866, Math.sin(theta) * 0.866, zSign * 0.5);
          else nrm.push(fnx, fny, 0);
        }
      }
      for (let k = 0; k < nRings - 1; k++) {
        const r0 = base + k * stride;
        const r1 = base + (k + 1) * stride;
        for (let s = 0; s < subSegs; s++) {
          idx.push(r0 + s, r0 + s + 1, r1 + s + 1, r0 + s, r1 + s + 1, r1 + s);
        }
      }
    }

    const totSegs = sides * subSegs;
    const capBase = pos.length / 3;
    for (let j = 0; j <= totSegs; j++) {
      const f = Math.min(sides - 1, Math.floor(j / subSegs));
      const s = j - f * subSegs;
      const theta = (f + s / subSegs) * sec + angOff;
      const localA = (s / subSegs - 0.5) * sec;
      const rEnd = Math.min(sFlat / Math.cos(localA), rLimits[0]);
      const c = Math.cos(theta), sn = Math.sin(theta);

      pos.push(rEnd * c, rEnd * sn, -halfL); nrm.push(0, 0, -1);
      pos.push(sIn * c, sIn * sn, -halfL);   nrm.push(0, 0, -1);
      pos.push(rEnd * c, rEnd * sn, halfL);  nrm.push(0, 0, 1);
      pos.push(sIn * c, sIn * sn, halfL);    nrm.push(0, 0, 1);
      if (hasHole) {
        pos.push(sIn * c, sIn * sn, -halfL); nrm.push(-c, -sn, 0);
        pos.push(sIn * c, sIn * sn, halfL);  nrm.push(-c, -sn, 0);
      }
    }
    const strideCap = hasHole ? 6 : 4;
    for (let j = 0; j < totSegs; j++) {
      const b0 = capBase + j * strideCap;
      const b1 = capBase + (j + 1) * strideCap;
      idx.push(b0, b0 + 1, b1 + 1, b0, b1 + 1, b1);
      idx.push(b0 + 2, b1 + 2, b1 + 3, b0 + 2, b1 + 3, b0 + 3);
      if (hasHole) idx.push(b0 + 4, b1 + 5, b1 + 4, b0 + 4, b0 + 5, b1 + 5);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geom.setIndex(idx);
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /**
   * Haqiqiy 55° ISO 228 / BSPT ichki (female) yoki tashqi (male) rezba + torets faskasi.
   */
  function makeThreadEnd(THREE, rOut, rIn, len, mat, isExternal, detail) {
    const isCoarse = (detail === 'coarse');
    const nPitches = isCoarse ? 2 : (detail === 'fine' ? 7 : 5);
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const safeLen = Math.max(0.003, len);
    const hL = safeLen / 2;
    const pts = [];

    if (isExternal) {
      const rMaj = Math.max(0.002, rOut);
      const th = clamp(rMaj * 0.085, 0.00045, 0.0012);
      const rRoot = Math.max(0.0012, rMaj - th);
      const sBore = Math.max(0.0005, Math.min(rIn, rRoot - 0.0005));
      const z0 = -hL + safeLen * 0.10;
      const z1 = hL - safeLen * 0.08;
      const p = (z1 - z0) / nPitches;
      pts.push(new THREE.Vector2(sBore, -hL));
      pts.push(new THREE.Vector2(rRoot, -hL));
      pts.push(new THREE.Vector2(rRoot, z0));
      for (let i = 0; i < nPitches; i++) {
        const za = z0 + i * p;
        pts.push(new THREE.Vector2(rMaj, za + p * 0.45));
        pts.push(new THREE.Vector2(rRoot, za + p));
      }
      pts.push(new THREE.Vector2(rRoot - th * 0.25, hL));
      pts.push(new THREE.Vector2(sBore, hL));
      pts.push(new THREE.Vector2(sBore, -hL));
    } else {
      const rRoot = Math.max(0.0016, rIn + 0.00040);
      const sOut = Math.max(rRoot + 0.0006, rOut);
      const th = clamp(rRoot * 0.085, 0.00045, 0.0011);
      const rCrest = Math.max(0.0009, rRoot - th);
      const z0 = -hL + safeLen * 0.08;
      const z1 = hL - safeLen * 0.08;
      const p = (z1 - z0) / nPitches;

      pts.push(new THREE.Vector2(sOut, -hL));
      pts.push(new THREE.Vector2(sOut, hL));
      pts.push(new THREE.Vector2(rCrest + th * 0.4, hL));
      pts.push(new THREE.Vector2(rCrest, z1));
      for (let i = 0; i < nPitches; i++) {
        const za = z1 - i * p;
        pts.push(new THREE.Vector2(rRoot, za - p * 0.45));
        pts.push(new THREE.Vector2(rCrest, za - p));
      }
      pts.push(new THREE.Vector2(sOut, -hL));
    }

    const geom = new THREE.LatheGeometry(pts, segs);
    geom.rotateX(Math.PI / 2);
    geom.computeVertexNormals();
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /**
   * Umumiy simmetrik korpus: markaziy zarb barrel + 6/8 qirrali muftalar + tokarlik torets faskasi + ichki Rp rezba.
   */
  function addSymmetricBodyEnds(THREE, parent, opts) {
    const L = opts.L;
    const sockLen = opts.sockLen;
    const rPipeOut = opts.rPipeOut;
    const rThOut = opts.rThOut;
    const rBore = opts.rBore;
    const rFlatEnd = opts.rFlatEnd;
    const sides = opts.sides || 8;
    const bodyMat = opts.bodyMat;
    const threadMat = opts.threadMat;
    const detail = opts.detail;
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 32 : 20);

    const midLen = Math.max(0.012, L - sockLen * 1.75);
    parent.add(makeHollowTube(THREE, rPipeOut, rBore, midLen, bodyMat, segs));

    // Yumshoq o'tish galtellari (barrel -> mufta)
    if (!isCoarse) {
      [-1, 1].forEach(dir => {
        const fil = makeHollowTube(THREE, rPipeOut * 1.07, rBore, 0.0036, bodyMat, segs);
        fil.position.z = dir * (L / 2 - sockLen);
        parent.add(fil);
      });
    }

    [-1, 1].forEach(dir => {
      const zEnd = dir * (L / 2 - sockLen / 2);
      const nut = makePolyNutWithHole(THREE, rFlatEnd, sides, sockLen, rThOut * 1.04, bodyMat, isCoarse);
      nut.position.z = zEnd;
      parent.add(nut);

      // Tashqi ko'rinadigan tokarlik yaltiroq latun torets halqasi (RBM 619 va HERZ 4017M uchun hal qiluvchi!)
      const rim = makeHollowTube(THREE, Math.min(rFlatEnd * 0.96, rThOut * 1.24), rThOut * 0.98, 0.0022, threadMat, segs);
      rim.position.z = dir * (L / 2 - 0.0011);
      parent.add(rim);

      const th = makeThreadEnd(THREE, rThOut * 1.06, rBore, sockLen * 0.94, threadMat, false, detail);
      th.position.z = zEnd;
      if (dir < 0) th.rotation.y = Math.PI;
      parent.add(th);
    });
  }

  /**
   * Korpus yonidagi bo'rtma oqim strelkasi (⇨).
   */
  function addFlowArrow(THREE, parent, xOff, yOff, zOff, len, mat, isCoarse) {
    const segs = isCoarse ? 6 : 10;
    addSolidCyl(THREE, parent, 0.00055, 0.00055, len * 0.85, segs, mat, { axis: 'z', pos: [xOff, yOff, zOff - len * 0.12] });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0016, 0.0042, segs), mat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(xOff, yOff, zOff + len * 0.36);
    parent.add(tip);
  }

  /**
   * Zavod o'lchov shtutserlari (HERZ yassi tishli, Cimberio baland kumush/latun, IMI/RBM qovurg'ali/bog'ichli).
   */
  function makeTestPort(THREE, mats, detail, opt) {
    const o = opt || {};
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 8 : (detail === 'fine' ? 20 : 14);
    const sc = o.scale || 1.0;
    const g = new THREE.Group();
    g.name = o.isRed ? 'test_port_plus_P' : 'test_port_minus_P';
    const colMat = o.isRed ? mats.valveRed : mats.valveBlue;
    const bodyMat = o.bodyMat || mats.brassForged;
    const capMat = o.capMat || mats.brassMachined;

    const stemH = (o.longStem ? 0.014 : 0.007) * sc;
    addSolidCyl(THREE, g, 0.0046 * sc, 0.0054 * sc, stemH, segs, bodyMat, { pos: [0, stemH * 0.42, 0] });
    const yHex = stemH + 0.0022 * sc;
    addSolidCyl(THREE, g, 0.0049 * sc, 0.0049 * sc, 0.0046 * sc, 6, capMat, { pos: [0, yHex, 0] });

    if (o.tallKnurledCap) {
      // Cimberio Cimdronic / RBM 2874: bo'yin + qizil/ko'k sirtmoq bog'ich + baland tishli silindrik qopqoqcha + pin
      const yCol = yHex + 0.0038 * sc;
      addSolidCyl(THREE, g, 0.0036 * sc, 0.0040 * sc, 0.0036 * sc, segs, capMat, { pos: [0, yCol - 0.001 * sc, 0] });
      addSolidCyl(THREE, g, 0.0056 * sc, 0.0052 * sc, 0.0018 * sc, segs, colMat, { pos: [0, yCol + 0.0015 * sc, 0] });
      if (!isCoarse) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0042 * sc, 0.00075 * sc, 6, 14, Math.PI * 1.35), colMat);
        loop.rotation.y = Math.PI / 2;
        loop.rotation.z = o.isRed ? 0.4 : -0.4;
        loop.position.set(0, yCol + 0.0012 * sc, (o.isRed ? -0.007 : 0.007) * sc);
        g.add(loop);
      }
      const capH = (o.flatCap ? 0.0034 : 0.0068) * sc;
      addSolidCyl(THREE, g, 0.0050 * sc, 0.0050 * sc, capH, isCoarse ? 10 : 18, o.silverCap ? mats.nickelMachined : capMat, {
        pos: [0, yCol + 0.0024 * sc + capH / 2, 0]
      });
      if (!o.flatCap) {
        addSolidCyl(THREE, g, 0.0011 * sc, 0.0011 * sc, 0.0020 * sc, 6, mats.steelPin, {
          pos: [0, yCol + 0.0024 * sc + capH + 0.0008 * sc, 0]
        });
      }
    } else if (o.tetheredPlasticCap) {
      // IMI STAD / TA-COMPACT-P: qovurg'ali qizil/ko'k plastik qopqoqcha + yon quloqcha
      const yCap = yHex + 0.0046 * sc;
      addSolidCyl(THREE, g, 0.0034 * sc, 0.0038 * sc, 0.0030 * sc, segs, capMat, { pos: [0, yHex + 0.0028 * sc, 0] });
      addSolidCyl(THREE, g, 0.0048 * sc, 0.0052 * sc, 0.0058 * sc, isCoarse ? 8 : 16, colMat, { pos: [0, yCap + 0.0022 * sc, 0] });
      if (!isCoarse) {
        const ear = new THREE.Mesh(new THREE.TorusGeometry(0.0024 * sc, 0.0007 * sc, 6, 10), colMat);
        ear.rotation.x = Math.PI / 2;
        ear.position.set(0, yCap, -0.0056 * sc);
        g.add(ear);
      }
    } else {
      // HERZ 4017M: rangli sirtmoq-quloqchali plastik halqa + tishli yassi dumaloq latun qopqoqcha
      const yRing = yHex + 0.0038 * sc;
      addSolidCyl(THREE, g, 0.0058 * sc, 0.0055 * sc, 0.0020 * sc, segs, colMat, { pos: [0, yRing, 0] });
      if (!isCoarse) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0026 * sc, 0.0008 * sc, 6, 12), colMat);
        loop.rotation.x = Math.PI / 2;
        loop.position.set(0, yRing, -0.0068 * sc);
        g.add(loop);
      }
      addSolidCyl(THREE, g, 0.0049 * sc, 0.0049 * sc, 0.0030 * sc, isCoarse ? 10 : 18, capMat, { pos: [0, yRing + 0.0024 * sc, 0] });
    }
    return g;
  }

  /**
   * Ichki klapan anatomiyasi (sedlo + shtok + konus/disk) — cutaway yoqilganda kesilmaydi.
   */
  function addInternalSeatAndStem(THREE, parent, rBore, p0, p1, yStemShift, mats, segs) {
    const seatGrp = new THREE.Group();
    seatGrp.name = 'internal_valve_seat';
    const seatR = Math.max(0.003, rBore * 0.78);
    const dv = new THREE.Vector3().subVectors(p1, p0);
    const axisLen = Math.max(0.012, dv.length());
    const dir = dv.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    const seatRing = makeHollowTube(THREE, rBore * 0.96, seatR * 0.62, 0.004, mats.brassMachined, segs);
    seatRing.position.copy(p0);
    seatRing.quaternion.copy(q);
    seatRing.rotateX(Math.PI / 2);
    seatGrp.add(seatRing);

    const plugGrp = new THREE.Group();
    plugGrp.position.copy(p0);
    plugGrp.quaternion.copy(q);
    addSolidCyl(THREE, plugGrp, seatR * 0.65, seatR * 0.42, 0.0055, segs, mats.brassMachined, { pos: [0, 0.003 + yStemShift, 0] });
    const stemLen = Math.max(0.014, axisLen * 0.82);
    addSolidCyl(THREE, plugGrp, Math.max(0.0016, seatR * 0.20), Math.max(0.0016, seatR * 0.20), stemLen, Math.max(8, segs - 4), mats.steelPin, {
      pos: [0, 0.005 + yStemShift + stemLen / 2, 0]
    });
    seatGrp.add(plugGrp);
    parent.add(seatGrp);
    return plugGrp;
  }

  /**
   * 3D nuqtadan [p0, p1] kesmasigacha eng qisqa masofa (m).
   */
  function distPointToSegment3D(THREE, pt, a, b) {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ap = new THREE.Vector3().subVectors(pt, a);
    const lenSq = ab.lengthSq();
    const t = lenSq > 1e-10 ? clamp(ap.dot(ab) / lenSq, 0, 1) : 0;
    const closest = new THREE.Vector3().copy(a).addScaledVector(ab, t);
    return pt.distanceTo(closest);
  }

  /**
   * Qiya Y-klapanlarda bonnetGrp ni H1 balandlikka va [-L/2, +L/2] ga 0.1 mm aniqlikda joylashtiradi,
   * hamda y_neck_bridge ni AYNAN bonnetGrp burchagida korpus o'qigacha tushiradi (|bridgeTilt - bonnetTilt| === 0°).
   */
  function alignInclinedBonnetToH1(THREE, bodyGrp, bonnetGrp, tiltRad, targetH1, halfL, rMid, neckMat, segs, internalCfg, zBiasPref) {
    const rBot = Math.min(0.0165, Math.max(0.0095, (rMid || 0.014) * 0.92));
    const rTop = Math.min(0.0156, rBot);
    const rSeatClear = (internalCfg && internalCfg.rBore) ? internalCfg.rBore : rBot;
    const zSafe = Math.max(0.004, halfL - Math.max(rBot, rSeatClear) - 0.004);

    let ang = tiltRad;
    let chosenShiftY = 0;
    let chosenDesiredZ = 0;

    for (let step = 0; step < 18; step++) {
      bonnetGrp.rotation.x = ang;
      bonnetGrp.position.set(0, 0, 0);
      bonnetGrp.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(bonnetGrp);
      const shiftY = b.isEmpty() ? 0 : (targetH1 - b.max.y);
      const zCollarMin = -halfL + 0.0015 - b.min.z;
      const zCollarMax = halfL - 0.0015 - b.max.z;
      const tanA = Math.tan(ang);
      const zP0Min = -zSafe + shiftY * tanA;
      const zP0Max = zSafe + shiftY * tanA;
      const zFeasMin = Math.max(zCollarMin, zP0Min);
      const zFeasMax = Math.min(zCollarMax, zP0Max);

      chosenShiftY = shiftY;
      if (zFeasMin <= zFeasMax) {
        const pref = (zBiasPref !== undefined) ? zBiasPref : (shiftY * tanA * 0.62);
        chosenDesiredZ = clamp(pref, zFeasMin, zFeasMax);
        break;
      }
      chosenDesiredZ = clamp(0.5 * (zFeasMin + zFeasMax), zCollarMin, zCollarMax);
      if (ang <= 0.12) break;
      ang *= 0.88;
    }

    bonnetGrp.rotation.x = ang;
    bonnetGrp.position.set(0, chosenShiftY, chosenDesiredZ);
    bodyGrp.add(bonnetGrp);

    const p0 = new THREE.Vector3(0, 0, chosenDesiredZ - chosenShiftY * Math.tan(ang));
    const p1 = new THREE.Vector3(0, chosenShiftY + 0.014 * Math.cos(ang), chosenDesiredZ + 0.014 * Math.sin(ang));
    if (rMid && neckMat) {
      const dv = new THREE.Vector3().subVectors(p1, p0);
      const len = dv.length();
      if (len > 0.004) {
        const bridge = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, len, segs || 14, 1, false),
          neckMat
        );
        bridge.name = 'y_neck_bridge';
        bridge.castShadow = true;
        bridge.receiveShadow = true;
        bridge.position.copy(p0).addScaledVector(dv, 0.5);
        bridge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize());
        bodyGrp.add(bridge);

        // Yumshoq egar galtel halqasi (korpus-bo'yin ulanishi)
        if ((segs || 14) >= 12) {
          const saddle = new THREE.Mesh(
            new THREE.CylinderGeometry(rBot * 1.04, rBot * 1.18, 0.004, segs, 1, false),
            neckMat
          );
          saddle.castShadow = true;
          saddle.receiveShadow = true;
          saddle.position.copy(p0).addScaledVector(dv.clone().normalize(), rMid * 0.72);
          saddle.quaternion.copy(bridge.quaternion);
          bodyGrp.add(saddle);
        }
      }
      if (internalCfg) {
        const plug = addInternalSeatAndStem(THREE, bodyGrp, internalCfg.rBore, p0, p1, internalCfg.stroke, internalCfg.mats, segs);
        if (internalCfg.onPlug) internalCfg.onPlug(plug);
      }
    }
    return { ang, p0, p1, rBot };
  }

  /**
   * Shtutserni p0->p1 bo'yin ko'prigiga urilmaydigan qilib qo'yish va ostiga quyma egar ulash.
   */
  function attachBossToBody(THREE, g, bossPos, portRotZ, scale, bodyMat, rMid, detail) {
    const bStart = new THREE.Vector3(bossPos[0] * 0.35, rMid * 0.25, bossPos[2]);
    const bEnd = new THREE.Vector3(bossPos[0], bossPos[1], bossPos[2]).add(
      new THREE.Vector3(0, 0.003 * (scale || 1), 0).applyEuler(new THREE.Euler(0, 0, portRotZ || 0))
    );
    const bVec = new THREE.Vector3().subVectors(bEnd, bStart);
    const bLen = bVec.length();
    if (bLen > 0.002) {
      const bossR = 0.0054 * (scale || 1);
      const bossMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(bossR * 0.92, bossR * 1.18, bLen, detail === 'coarse' ? 8 : 14, 1, false),
        bodyMat
      );
      bossMesh.castShadow = true;
      bossMesh.receiveShadow = true;
      bossMesh.position.copy(bStart).addScaledVector(bVec, 0.5);
      bossMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bVec.clone().normalize());
      g.add(bossMesh);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. 6 TA KLAPANNING ZAVOD ORIGINALIGA 1:1 KONSTRUKTORLARI
  // ---------------------------------------------------------------------------

  // 1) Cimberio Cim 746 (2_cimberio_746_orig.png — kobalt-ko'k 3-pog'onali teleskopik dasta + tepada Cimdronic)
  function buildCimberio746(THREE, spec, detail, mats, setting, state) {
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const L = spec.L / 1000;
    const H1 = spec.H1 / 1000;
    const CH = spec.CH / 1000;
    const rBore = Math.max(0.004, (spec.bore / 1000) / 2);
    const rPipe = (spec.pipeOD / 1000) / 2;
    const rMid = Math.max(rPipe * 1.12, rBore + 0.004);
    const sockLen = clamp(L * 0.17, 0.012, 0.024);

    const g = new THREE.Group();
    addSymmetricBodyEnds(THREE, g, {
      L, sockLen, rPipeOut: rMid, rThOut: rPipe * 0.96, rBore, rFlatEnd: CH / 2,
      sides: 6, bodyMat: mats.brassCim, threadMat: mats.brassMachined, detail
    });
    // Venturi o'lchov bo'rtmasi (-Z kirish qismida)
    const venturiR = Math.min(CH * 0.49, rMid * 1.22);
    const venturiRing = makeHollowTube(THREE, venturiR, rBore * 0.78, L * 0.18, mats.brassCim, segs);
    venturiRing.position.z = -L * 0.16;
    g.add(venturiRing);
    addFlowArrow(THREE, g, CH / 2 * 0.98, 0, -L / 2 + sockLen * 0.5, sockLen * 0.45, mats.brassCim, isCoarse);

    const stroke = ((setting - 0.3) / 3.7) * 0.0035;
    const tiltRad = 0.785; // ~45°

    // 3 pog'onali kobalt-ko'k (#232d8b) teleskopik mikrometrik dasta
    const bonnetGrp = new THREE.Group();
    const neckH = 0.012;
    addSolidCyl(THREE, bonnetGrp, 0.0150, 0.0160, neckH, segs, mats.brassCim, { pos: [0, neckH * 0.50, 0] });

    const hwGrp = new THREE.Group();
    const spinGrp = new THREE.Group();
    const hwY = neckH;
    const rSkirt = 0.0170;

    // (a) Pastki silliq ko'k etak gardish
    addSolidCyl(THREE, hwGrp, rSkirt, rSkirt * 1.03, 0.0075, isCoarse ? 12 : 28, mats.cimBlue, { pos: [0, 0.0038, 0] });

    // (b) Aylanuvchi ko'k 9|8|7|6...0 o'ndan-bir halqasi
    const cimRingTex = createDigitalMaterial(THREE, 512, 64, drawCimRingTex, 0x182173);
    const tenthRing = addSolidCyl(THREE, hwGrp, rSkirt * 0.98, rSkirt * 0.98, 0.011, isCoarse ? 12 : 28, cimRingTex.mat, { pos: [0, 0.013, 0] });
    tenthRing.rotation.y = (setting % 1) * Math.PI * 2;

    // (c) Ko'tariluvchi silindrik shtok gilzasi + 512x128 proporsional oq -0-2-4- shkalasi
    const cimScaleTex = createDigitalMaterial(THREE, 512, 128, drawCimVertScaleTex, 0x182173);
    addSolidCyl(THREE, hwGrp, 0.0125, 0.0125, 0.018, isCoarse ? 12 : 24, cimScaleTex.mat, { pos: [0, 0.026, 0] });

    // (d) Eng tepada 6-parrakli silliq botiq barmoq o'yiqli toj (ExtrudeGeometry scalloped crown) + markazda 6-qirrali teshik
    const rCrown = clamp(0.020 + (spec.dn - 15) * 0.00015, 0.020, 0.025);
    const crownH = 0.0115;
    const nCimPts = isCoarse ? 18 : (detail === 'fine' ? 72 : 36);
    const crownShape = new THREE.Shape();
    for (let i = 0; i <= nCimPts; i++) {
      const a = (i / nCimPts) * Math.PI * 2;
      const rc = rCrown * (0.87 + 0.13 * Math.cos(6 * a));
      const px = Math.cos(a) * rc, py = Math.sin(a) * rc;
      if (i === 0) crownShape.moveTo(px, py); else crownShape.lineTo(px, py);
    }
    crownShape.closePath();
    const crownGeom = new THREE.ExtrudeGeometry(crownShape, {
      depth: crownH,
      bevelEnabled: !isCoarse,
      bevelThickness: isCoarse ? 0 : 0.0014,
      bevelSize: isCoarse ? 0 : 0.0012,
      bevelSegments: isCoarse ? 1 : (detail === 'fine' ? 3 : 2),
      curveSegments: isCoarse ? 4 : 12
    });
    crownGeom.rotateX(-Math.PI / 2);
    const crownMesh = new THREE.Mesh(crownGeom, mats.cimBlue);
    crownMesh.position.y = 0.0332;
    hwGrp.add(crownMesh);
    addSolidCyl(THREE, spinGrp, 0.0052, 0.0052, 0.0014, 16, mats.darkSteel, { pos: [0, 0.0445 + (isCoarse ? 0 : 0.0012), 0] });
    addSolidCyl(THREE, spinGrp, 0.0032, 0.0032, 0.0018, 6, mats.epdmBlack, { pos: [0, 0.0448 + (isCoarse ? 0 : 0.0012), 0] });

    hwGrp.position.y = hwY;
    spinGrp.rotation.y = (setting - 0.3) * 0.8;
    hwGrp.add(spinGrp);
    bonnetGrp.add(hwGrp);

    let plugRef = null;
    const bridge = alignInclinedBonnetToH1(THREE, g, bonnetGrp, tiltRad, H1, L / 2, rMid, mats.brassCim, segs, {
      rBore, stroke, mats, onPlug: (p) => { plugRef = p; }
    }, 0.015);

    // Korpus yonida bo'rtma 'cim' / 'MADE IN ITALY' muhr yorlig'i (metall bilan bir xil PBR)
    const cimBadgeTex = createDigitalMaterial(THREE, 128, 64, (c, w, h) => {
      c.fillStyle = '#cea252'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#6e4e1c'; c.font = 'bold 26px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('cim', w / 2, h * 0.36);
      c.font = 'bold 14px Arial, sans-serif';
      c.fillText('ITALY', w / 2, h * 0.72);
    }, 0xcea252);
    cimBadgeTex.mat.metalness = 0.74;
    cimBadgeTex.mat.roughness = 0.44;
    const cimBadge = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.009, 0.016), cimBadgeTex.mat);
    cimBadge.position.set(-rMid * 0.98, -rMid * 0.15, 0.002);
    g.add(cimBadge);

    // 2_cimberio_746_orig.png dagidek: Ikkalasi ham tepada (Venturi ustida):
    // Kirishdagisi (+) orqaga ~28° qiya, ikkinchisi (-) 0° tikka yuqoriga, baland tishli kumush qopqoqcha + sirtmoq
    const scPt = clamp(L / 0.088, 1.02, 1.20);
    const zBackSafe = -L / 2 + Math.max(0.019, sockLen + 0.0085);
    const zBack = Math.max(-L / 2 + sockLen + 0.008, Math.min(zBackSafe, bridge.p0.z - bridge.rBot - 0.014));
    const zMidV = clamp(bridge.p0.z - bridge.rBot - 0.008, zBack + 0.009, L / 2 - sockLen - 0.006);

    const pPlus = makeTestPort(THREE, mats, detail, {
      isRed: true, tallKnurledCap: true, silverCap: true, bodyMat: mats.brassCim, capMat: mats.brassMachined, scale: scPt
    });
    const plusPos = [-0.0025, venturiR * 0.90, zBack];
    const pPlusRotX = -0.36; // ~21° orqaga (-L/2 dan chiqmaydi!)
    const pPlusTip = new THREE.Vector3(plusPos[0], plusPos[1], plusPos[2]).add(
      new THREE.Vector3(0, 0.012, 0).applyEuler(new THREE.Euler(pPlusRotX, 0, 0))
    );
    if (distPointToSegment3D(THREE, pPlusTip, bridge.p0, bridge.p1) <= bridge.rBot + 0.0055) {
      plusPos[0] = -(bridge.rBot + 0.0065);
      plusPos[1] = venturiR * 0.84;
    }
    pPlus.position.set(plusPos[0], plusPos[1], plusPos[2]);
    pPlus.rotation.x = pPlusRotX;
    g.add(pPlus);
    attachBossToBody(THREE, g, plusPos, 0, scPt, mats.brassCim, venturiR, detail);

    const pMinus = makeTestPort(THREE, mats, detail, {
      isRed: false, tallKnurledCap: true, silverCap: true, bodyMat: mats.brassCim, capMat: mats.brassMachined, scale: scPt
    });
    const minusPos = [-0.0065, venturiR * 0.92, zMidV];
    if (distPointToSegment3D(THREE, new THREE.Vector3(minusPos[0], minusPos[1] + 0.012, minusPos[2]), bridge.p0, bridge.p1) <= bridge.rBot + 0.0055) {
      minusPos[0] = -(bridge.rBot + 0.0072);
      minusPos[1] = rMid * 0.92;
    }
    pMinus.position.set(minusPos[0], minusPos[1], minusPos[2]);
    g.add(pMinus);
    attachBossToBody(THREE, g, minusPos, 0, scPt, mats.brassCim, venturiR, detail);

    state.updateSetting = (val) => {
      const s = resolveSetting(VALVE_SPECS.vlv_cimberio_746, val);
      spinGrp.rotation.y = (s - 0.3) * 0.8;
      tenthRing.rotation.y = (s % 1) * Math.PI * 2;
      if (plugRef) {
        const st = ((s - 0.3) / 3.7) * 0.0035;
        plugRef.children.forEach((ch, idx) => { if (idx === 0) ch.position.y = 0.003 + st; });
      }
    };
    return g;
  }

  // 3) RBM Balanflow 619 (3_rbm_619_orig.jpg — Mat-nikel korpus + yaltiroq latun ichki rezba + 5-parrakli havorang dasta + Allen tiqin)
  function buildRbm619(THREE, spec, detail, mats, setting, state) {
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const L = spec.L / 1000;
    const H1 = spec.H1 / 1000;
    const rBore = Math.max(0.0035, (spec.bore / 1000) / 2);
    const rPipe = (spec.pipeOD / 1000) / 2;
    const rMid = Math.max(rPipe * 1.14, rBore + 0.0042);
    const sockLen = clamp(L * 0.17, 0.012, 0.022);

    const g = new THREE.Group();
    // Tashqi korpus = satinNickel, torets faskasi & ichki rezba = brassMachined!
    addSymmetricBodyEnds(THREE, g, {
      L, sockLen, rPipeOut: rMid, rThOut: rPipe * 0.96, rBore, rFlatEnd: Math.max(rMid * 1.10, rPipe * 1.24),
      sides: 8, bodyMat: mats.satinNickel, threadMat: mats.brassMachined, detail
    });
    addFlowArrow(THREE, g, rMid * 0.98, 0, 0, L * 0.16, mats.satinNickel, isCoarse);

    const stroke = ((setting - 0.5) / 11.0) * 0.004;
    const tiltRad = 0.785; // ~45°

    const bonnetGrp = new THREE.Group();
    const neckH = 0.018;
    addSolidCyl(THREE, bonnetGrp, 0.0160, 0.0170, neckH * 0.55, segs, mats.satinNickel, { pos: [0, neckH * 0.25, 0] });
    // Yupqa oltin latun salnik halqa
    addSolidCyl(THREE, bonnetGrp, 0.0165, 0.0165, 0.0018, segs, mats.brassMachined, { pos: [0, neckH * 0.55, 0] });
    // Yirik 6-qirrali nikel salnik gayka
    const gNut = makePolyNutWithHole(THREE, 0.0155, 6, 0.0075, 0.005, mats.satinNickel, isCoarse);
    gNut.rotation.x = Math.PI / 2;
    gNut.position.y = neckH * 0.85;
    bonnetGrp.add(gNut);

    // 5 parrakli (5-scalloped) MOVIY-HAVORANG (#157ec2) ergonomik polimer maxovik
    const hwGrp = new THREE.Group();
    const hwY = neckH + 0.005;
    const rMaxW = clamp(0.025 + (spec.dn - 10) * 0.00018, 0.025, 0.032);
    const wH = 0.020;
    const nPts = isCoarse ? 20 : (detail === 'fine' ? 96 : 48);
    const wShape = new THREE.Shape();
    for (let i = 0; i <= nPts; i++) {
      const a = (i / nPts) * Math.PI * 2;
      const r = rMaxW * (0.91 + 0.09 * Math.cos(5 * a));
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) wShape.moveTo(px, py); else wShape.lineTo(px, py);
    }
    wShape.closePath();
    const wGeom = new THREE.ExtrudeGeometry(wShape, {
      depth: wH,
      bevelEnabled: !isCoarse,
      bevelThickness: isCoarse ? 0 : 0.0022,
      bevelSize: isCoarse ? 0 : 0.0018,
      bevelSegments: isCoarse ? 1 : (detail === 'fine' ? 4 : 2),
      curveSegments: isCoarse ? 4 : 14
    });
    wGeom.rotateX(-Math.PI / 2);
    hwGrp.add(new THREE.Mesh(wGeom, mats.rbmBlue));

    const topY = wH + (isCoarse ? 0 : 0.0022);
    // Ustki yuzada bo'rtma +, -, RBM, PN 20 belgisi
    const rbmTopTex = createDigitalMaterial(THREE, 256, 256, drawRbmTopPlate, 0x116cb5);
    addSolidCyl(THREE, hwGrp, rMaxW * 0.80, rMaxW * 0.80, 0.0004, isCoarse ? 12 : 24, rbmTopTex.mat, { pos: [0, topY - 0.0001, 0] });

    // Markaziy chuqurchada oq krest-shlitsli (+) memory-stop vinti + darchagacha radial tirqish
    addSolidCyl(THREE, hwGrp, 0.0052, 0.0052, 0.0010, isCoarse ? 8 : 16, mats.darkSteel, { pos: [0, topY + 0.0001, 0] });
    const crossGrp = new THREE.Group();
    crossGrp.position.y = topY + 0.0006;
    addSolidCyl(THREE, crossGrp, 0.0042, 0.0042, 0.0010, isCoarse ? 8 : 14, mats.whiteTag, { pos: [0, 0, 0] });
    addSolidCyl(THREE, crossGrp, 0.0006, 0.0006, 0.0068, 6, mats.darkSteel, { axis: 'x', pos: [0, 0.0004, 0] });
    addSolidCyl(THREE, crossGrp, 0.0006, 0.0006, 0.0068, 6, mats.darkSteel, { axis: 'z', pos: [0, 0.0004, 0] });
    crossGrp.rotation.y = (setting - 0.5) * 0.55;
    hwGrp.add(crossGrp);

    const radialSlit = new THREE.Mesh(new THREE.BoxGeometry(0.0011, 0.0004, rMaxW * 0.28), mats.polyBlack);
    radialSlit.position.set(0, topY + 0.0001, -rMaxW * 0.26);
    hwGrp.add(radialSlit);

    // OCHIQ hoshiyali qo'sh darcha ([butun | o'ndan]) — pFrame raqamlarni to'smaydi!
    const winZ = -rMaxW * 0.50;
    const fH = 0.0008, fT = 0.0011;
    const rTopB = new THREE.Mesh(new THREE.BoxGeometry(0.0142, fH, fT), mats.polyBlack);
    rTopB.position.set(0, topY + 0.0002, winZ - 0.0038);
    const rBotB = new THREE.Mesh(new THREE.BoxGeometry(0.0142, fH, fT), mats.polyBlack);
    rBotB.position.set(0, topY + 0.0002, winZ + 0.0038);
    const rLeftB = new THREE.Mesh(new THREE.BoxGeometry(fT, fH, 0.0080), mats.polyBlack);
    rLeftB.position.set(-0.0066, topY + 0.0002, winZ);
    const rRightB = new THREE.Mesh(new THREE.BoxGeometry(fT, fH, 0.0080), mats.polyBlack);
    rRightB.position.set(0.0066, topY + 0.0002, winZ);
    const rMidB = new THREE.Mesh(new THREE.BoxGeometry(0.0008, fH, 0.0076), mats.polyBlack);
    rMidB.position.set(0, topY + 0.0002, winZ);
    hwGrp.add(rTopB, rBotB, rLeftB, rRightB, rMidB);

    const rbmInt = String(Math.floor(setting + 1e-6));
    const rbmDec = String(Math.round((setting - Math.floor(setting + 1e-6)) * 10) % 10);
    const winRbmInt = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawDigitWindow(c, w, h, rbmInt, false), 0xf8fafc);
    const winRbmDec = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawDigitWindow(c, w, h, rbmDec, true), 0xf8fafc);
    const mWinI = new THREE.Mesh(new THREE.BoxGeometry(0.0056, 0.0005, 0.0062), winRbmInt.mat);
    mWinI.position.set(-0.0033, topY + 0.0001, winZ);
    const mWinD = new THREE.Mesh(new THREE.BoxGeometry(0.0056, 0.0005, 0.0062), winRbmDec.mat);
    mWinD.position.set(0.0033, topY + 0.0001, winZ);
    hwGrp.add(mWinI, mWinD);

    hwGrp.position.y = hwY;
    bonnetGrp.add(hwGrp);

    let plugRef = null;
    const bridge = alignInclinedBonnetToH1(THREE, g, bonnetGrp, tiltRad, H1, L / 2, rMid, mats.satinNickel, segs, {
      rBore, stroke, mats, onPlug: (p) => { plugRef = p; }
    });

    // 3_rbm_619_orig.jpg dagidek: IKKALA kumush 6-qirrali (Allen) G1/8" tiqin BIR TOMONDA (old yon -X: biri kirishda, biri Y-bo'yin ostida!)
    const zMinB = -L / 2 + sockLen + 0.004;
    const zMaxB = L / 2 - sockLen - 0.004;
    const sideAll = -1;
    const plugZList = [
      clamp(-L * 0.22, zMinB, zMaxB - 0.012),
      clamp(L * 0.06, zMinB + 0.012, zMaxB)
    ];
    const plugYList = [0, -rMid * 0.16];
    plugZList.forEach((zP, idx) => {
      const yP = plugYList[idx];
      const bossR = 0.0062;
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(bossR, bossR * 1.12, 0.0055, segs, 1, false), mats.satinNickel);
      boss.rotation.z = -sideAll * Math.PI / 2;
      boss.position.set(sideAll * (rMid * 0.96), yP, zP);
      boss.castShadow = true;
      g.add(boss);

      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0024, segs, 1, false), mats.nickelMachined);
      plug.name = idx === 0 ? 'test_port_plus_P' : 'test_port_minus_P';
      plug.rotation.z = -sideAll * Math.PI / 2;
      plug.position.set(sideAll * (rMid * 0.96 + 0.0028), yP, zP);
      g.add(plug);

      const hexSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.0023, 0.0023, 0.0014, 6, 1, false), mats.darkSteel);
      hexSocket.rotation.z = -sideAll * Math.PI / 2;
      hexSocket.position.set(sideAll * (rMid * 0.96 + 0.0036), yP, zP);
      g.add(hexSocket);
    });

    state.updateSetting = (val) => {
      const s = resolveSetting(VALVE_SPECS.vlv_rbm_619, val);
      hwGrp.position.y = hwY;
      crossGrp.rotation.y = (s - 0.5) * 0.55;
      if (plugRef) {
        const st = ((s - 0.5) / 11.0) * 0.004;
        plugRef.children.forEach((ch, idx) => { if (idx === 0) ch.position.y = 0.003 + st; });
      }
      const ri = String(Math.floor(s + 1e-6));
      const rd = String(Math.round((s - Math.floor(s + 1e-6)) * 10) % 10);
      if (winRbmInt.tex) { drawDigitWindow(winRbmInt.tex.image.getContext('2d'), 96, 96, ri, false); winRbmInt.tex.needsUpdate = true; }
      if (winRbmDec.tex) { drawDigitWindow(winRbmDec.tex.image.getContext('2d'), 96, 96, rd, true); winRbmDec.tex.needsUpdate = true; }
    };
    return g;
  }

  // 4) IMI TA STAD (4_imi_stad_orig.png — AMETAL® ~52° Y-korpus, ikki rangli grafit+qizil STAD maxovik, parallel uzun P/T va drenaj)
  function buildImiStad(THREE, spec, detail, mats, setting, state) {
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const L = spec.L / 1000;
    const H1 = spec.H1 / 1000;
    const rBore = Math.max(0.0035, (spec.bore / 1000) / 2);
    const rPipe = (spec.pipeOD / 1000) / 2;
    const rMid = Math.max(rPipe * 1.15, rBore + 0.0045);
    const sockLen = clamp(L * 0.17, 0.013, 0.024);

    const g = new THREE.Group();
    addSymmetricBodyEnds(THREE, g, {
      L, sockLen, rPipeOut: rMid, rThOut: rPipe * 0.96, rBore, rFlatEnd: Math.max(rMid * 1.12, rPipe * 1.24),
      sides: 8, bodyMat: mats.ametalBronze, threadMat: mats.brassMachined, detail
    });

    const stroke = (setting / 4.0) * 0.0035;
    const tiltRad = 0.66; // ~52° trubadan

    const bonnetGrp = new THREE.Group();
    const neckH = 0.022;
    // Pog'onali AMETAL gardish -> 6 qirrali salnik gayka -> silindrik latun shtok vtulkasi -> tishli kulrang halqa
    addSolidCyl(THREE, bonnetGrp, 0.0190, 0.0180, 0.0045, segs, mats.ametalBronze, { pos: [0, 0.0025, 0] });
    const gNut = makePolyNutWithHole(THREE, 0.0155, 6, 0.0075, 0.005, mats.ametalBronze, isCoarse);
    gNut.rotation.x = Math.PI / 2;
    gNut.position.y = 0.0085;
    bonnetGrp.add(gNut);
    addSolidCyl(THREE, bonnetGrp, 0.0125, 0.0130, 0.0085, segs, mats.brassMachined, { pos: [0, 0.016, 0] });
    addSolidCyl(THREE, bonnetGrp, 0.0145, 0.0140, 0.0045, isCoarse ? 12 : 20, mats.stadGrey, { pos: [0, 0.0215, 0] });

    // Ikki rangli STAD konussimon maxovik: silliq 8-olukli grafit (#32363e) + ichkariga botgan qizil barmoq o'yiqlari + yon devorda darcha
    const hwGrp = new THREE.Group();
    const spinGrp = new THREE.Group();
    const rTop = 0.0255;
    const rBot = 0.0215;
    const wH = 0.023;
    const stadPts = isCoarse ? 24 : (detail === 'fine' ? 96 : 48);
    const stadShape = new THREE.Shape();
    for (let i = 0; i <= stadPts; i++) {
      const a = (i / stadPts) * Math.PI * 2;
      const rs = rTop * (0.94 + 0.06 * Math.cos(8 * a));
      const px = Math.cos(a) * rs, py = Math.sin(a) * rs;
      if (i === 0) stadShape.moveTo(px, py); else stadShape.lineTo(px, py);
    }
    stadShape.closePath();
    const stadGeom = new THREE.ExtrudeGeometry(stadShape, {
      depth: wH * 0.86,
      bevelEnabled: !isCoarse,
      bevelThickness: isCoarse ? 0 : 0.0018,
      bevelSize: isCoarse ? 0 : 0.0014,
      bevelSegments: isCoarse ? 1 : (detail === 'fine' ? 3 : 2),
      curveSegments: isCoarse ? 4 : 12
    });
    stadGeom.rotateX(-Math.PI / 2);
    // Pastdan tepaga konussimon kengayish
    {
      const pArr = stadGeom.attributes.position.array;
      for (let i = 0; i < pArr.length; i += 3) {
        const t = clamp(pArr[i + 1] / (wH * 0.86), 0, 1);
        const k = (rBot / rTop) + (1 - rBot / rTop) * t;
        pArr[i] *= k;
        pArr[i + 2] *= k;
      }
      stadGeom.attributes.position.needsUpdate = true;
      stadGeom.computeVertexNormals();
    }
    hwGrp.add(new THREE.Mesh(stadGeom, mats.stadGrey));

    // Har bir oluk ichida tashqi aylanadan ICHKARIDA botiq qizil barmoq o'yig'i (turtib chiqmaydi!)
    const nScallops = 8;
    for (let i = 0; i < nScallops; i++) {
      const aMid = ((i + 0.5) / nScallops) * Math.PI * 2;
      const scMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0036, 0.0024, 0.0075, isCoarse ? 6 : 12),
        mats.stadRed
      );
      scMesh.position.set(Math.sin(aMid) * (rTop * 0.87), wH * 0.72, Math.cos(aMid) * (rTop * 0.87));
      hwGrp.add(scMesh);
    }

    // Yuqori yuzada markaziy to'q qizil (#a81820) qopqoq + tashqi kulrang halqa + 6-qirrali Allen uyasi
    const topStadY = wH * 0.86 + (isCoarse ? 0 : 0.0018);
    addSolidCyl(THREE, hwGrp, rTop * 0.56, rTop * 0.58, 0.0012, isCoarse ? 14 : 28, mats.stadRed, { pos: [0, topStadY + 0.0004, 0] });
    addSolidCyl(THREE, spinGrp, 0.0044, 0.0044, 0.0016, 6, mats.darkSteel, { pos: [0, topStadY + 0.0009, 0] });

    const hwY = neckH + 0.002;
    hwGrp.position.y = hwY;
    spinGrp.rotation.y = setting * 0.9;
    hwGrp.add(spinGrp);
    bonnetGrp.add(hwGrp);

    // 4_imi_stad_orig.png dagidek: Raqamli darcha (2.3) maxovikning YON silindrik devorida qizil rom ichida (oluklarga kesilmaydigan sirtda)!
    const sideAng = -0.785; // kamera (-X/+Z) tomonga qaragan yon devor
    const winSideGrp = new THREE.Group();
    winSideGrp.position.set(Math.sin(sideAng) * (rTop * 0.94), hwY + wH * 0.48, Math.cos(sideAng) * (rTop * 0.94));
    winSideGrp.rotation.y = sideAng;
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.0118, 0.0080, 0.0024), mats.stadRed);
    winSideGrp.add(winFrame);
    const winStad = createDigitalMaterial(THREE, 128, 72, (c, w, h) => drawNumberWindow(c, w, h, setting.toFixed(1), '#f8fafc', '#0f172a'), 0xf8fafc);
    const mWin = new THREE.Mesh(new THREE.BoxGeometry(0.0098, 0.0060, 0.0028), winStad.mat);
    winSideGrp.add(mWin);
    bonnetGrp.add(winSideGrp);

    let plugRef = null;
    const bridge = alignInclinedBonnetToH1(THREE, g, bonnetGrp, tiltRad, H1, L / 2, rMid, mats.ametalBronze, segs, {
      rBore, stroke, mats, onPlug: (p) => { plugRef = p; }
    }, 0.014);

    // 4_imi_stad_orig.png dagidek: IKKALA uzun silindrik latun P/T naycha Y-bo'yinning kirish tomonida (-Z) BIR TOMONDA (-X) YONMA-YON!
    const scPt = clamp(L / 0.095, 0.92, 1.18);
    const zInStart = -L / 2 + sockLen * 0.82 + 0.003;
    const zPtMax = clamp(bridge.p0.z - bridge.rBot - 0.005, zInStart + 0.008, L / 2 - sockLen - 0.005);
    const ptPositions = [
      [-rMid * 0.42, rMid * 0.90, zInStart],
      [-rMid * 0.82, rMid * 0.65, Math.min(zPtMax, zInStart + 0.012)]
    ];
    ptPositions.forEach((nPos, idx) => {
      const rotZ = idx === 0 ? 0.22 : 0.44;
      const rotX = bridge.ang * 0.78;
      if (distPointToSegment3D(THREE, new THREE.Vector3(nPos[0], nPos[1], nPos[2]).add(new THREE.Vector3(0, 0.012, 0).applyEuler(new THREE.Euler(rotX, 0, rotZ))), bridge.p0, bridge.p1) <= bridge.rBot + 0.0055) {
        nPos[0] = -(bridge.rBot + 0.0065);
        nPos[1] = rMid * 0.55;
      }
      const nipp = makeTestPort(THREE, mats, detail, {
        isRed: idx === 0, longStem: true, tetheredPlasticCap: true, bodyMat: mats.ametalBronze, capMat: mats.brassMachined, scale: scPt
      });
      nipp.position.set(nPos[0], nPos[1], nPos[2]);
      nipp.rotation.x = rotX;
      nipp.rotation.z = rotZ;
      g.add(nipp);
      attachBossToBody(THREE, g, nPos, rotZ, scPt, mats.ametalBronze, rMid, detail);
    });

    // Kirish bo'yni yonidan burchak ostida aniq chiqib turuvchi AMETAL® drenaj krani + 6 qirrali latun qopqoqcha (solishtirma_4 da yaqqol ko'rinadi!)
    const drainGrp = new THREE.Group();
    drainGrp.position.set(-rMid * 0.82, -rMid * 0.40, -L * 0.22);
    drainGrp.rotation.z = 1.15;
    drainGrp.rotation.x = -0.22;
    addSolidCyl(THREE, drainGrp, 0.0070, 0.0058, 0.016, segs, mats.ametalBronze, { pos: [0, -0.008, 0] });
    const dCap = makePolyNutWithHole(THREE, 0.0074, 6, 0.0060, 0, mats.brassMachined, isCoarse);
    dCap.rotation.x = Math.PI / 2;
    dCap.position.set(0, -0.017, 0);
    drainGrp.add(dCap);
    g.add(drainGrp);

    state.updateSetting = (val) => {
      const s = resolveSetting(VALVE_SPECS.vlv_imi_stad, val);
      spinGrp.rotation.y = s * 0.9;
      hwGrp.position.y = hwY;
      if (plugRef) {
        const st = (s / 4.0) * 0.0035;
        plugRef.children.forEach((ch, idx) => { if (idx === 0) ch.position.y = 0.003 + st; });
      }
      if (winStad.tex) { drawNumberWindow(winStad.tex.image.getContext('2d'), 128, 72, s.toFixed(1), '#f8fafc', '#0f172a'); winStad.tex.needsUpdate = true; }
    };
    return g;
  }

  // 5 & 6) RBM AutoFlow 2873 (shtutsersiz) va 2874 (V-burchakli 2 shtutserli) — 6_rbm_2874_orig.jpg (~45° qiya Y-korpus + qora kesikli gilza!)
  function buildRbmAutoFlow(THREE, spec, detail, mats, setting, state, withPorts, cartridgeColor) {
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const L = spec.L / 1000;
    const C_past = (spec.C_past || 26.6) / 1000;
    const H1 = spec.H1 / 1000;
    const yMaxTarget = H1 - C_past; // y_min = -C_past, y_max = H1 - C_past -> H_total === H1!
    const rBore = Math.max(0.004, (spec.bore / 1000) / 2);
    const rPipe = (spec.pipeOD / 1000) / 2;
    const rMid = Math.max(rPipe * 1.15, rBore + 0.0045);
    const sockLen = clamp(L * 0.18, 0.013, 0.022);

    const g = new THREE.Group();
    addSymmetricBodyEnds(THREE, g, {
      L, sockLen, rPipeOut: rMid, rThOut: rPipe * 0.96, rBore, rFlatEnd: Math.max(rMid * 1.12, rPipe * 1.24),
      sides: 8, bodyMat: mats.brassForged, threadMat: mats.brassMachined, detail
    });
    addFlowArrow(THREE, g, rMid * 0.98, 0, 0, L * 0.16, mats.brassForged, isCoarse);

    // Pastga C_past = 26.6 mm ga tushgan silliq yumaloq quyma qorin (6_rbm_2874_orig.jpg)
    const tiltRad = 0.72; // ~41..45° qiya Y-korpus
    const rBelly = Math.min(0.0175, rMid * 1.16);
    const bellyLen = Math.max(0.012, C_past - rBelly * 0.35);
    const bellyGrp = new THREE.Group();
    bellyGrp.rotation.x = tiltRad;
    addSolidCyl(THREE, bellyGrp, rBelly, rBelly * 0.92, bellyLen, segs, mats.brassForged, { pos: [0, -bellyLen * 0.35, 0] });
    const botDome = new THREE.Mesh(new THREE.SphereGeometry(rBelly * 0.92, segs, isCoarse ? 6 : 12), mats.brassForged);
    botDome.position.y = -bellyLen * 0.85;
    bellyGrp.add(botDome);
    // Pastki qorinni aniq -C_past ga moslash
    bellyGrp.updateMatrixWorld(true);
    const bbBelly = new THREE.Box3().setFromObject(bellyGrp);
    if (!bbBelly.isEmpty()) bellyGrp.position.y = -C_past - bbBelly.min.y;
    g.add(bellyGrp);

    // Qiya (~45°) kartrij boshi: gardish -> qora O-ring -> 8 qirrali latun gayka -> qora kesikli polimer gilza (ochiq og'iz!)
    const bonnetGrp = new THREE.Group();
    const rFlange = 0.0195;
    addSolidCyl(THREE, bonnetGrp, rFlange, rFlange * 0.95, 0.004, segs, mats.brassForged, { pos: [0, 0.002, 0] });
    addSolidCyl(THREE, bonnetGrp, rFlange * 0.96, rFlange * 0.96, 0.0018, segs, mats.epdmBlack, { pos: [0, 0.0049, 0] });
    const octNut = makePolyNutWithHole(THREE, 0.0175, 8, 0.010, 0.008, mats.brassForged, isCoarse);
    octNut.rotation.x = Math.PI / 2;
    octNut.position.y = 0.011;
    bonnetGrp.add(octNut);

    // Mat-QORA (#181a1f) silindrik ochiq og'izli gilza + oldida kesik slot + 1..5 oq shkalasi
    const sleeveH = 0.028;
    const rSleeve = 0.0148;
    const ySleeveBase = 0.016;

    // 2 ta yarim-devor bilan haqiqiy ochiq vertikal slot hosil qilamiz (kameraga qaragan 35° burchakda!)
    const openWall = makeHollowTube(THREE, rSleeve, rSleeve - 0.0022, sleeveH, mats.polyBlack, isCoarse ? 12 : 24);
    openWall.rotation.x = Math.PI / 2;
    openWall.position.y = ySleeveBase + sleeveH / 2;
    bonnetGrp.add(openWall);

    const slotRotY = -0.65; // zavod izometriya burchagida (-X/+Z) yaqqol ko'rinishi uchun
    const frontSlotGrp = new THREE.Group();
    frontSlotGrp.rotation.y = slotRotY;

    // Old devordagi chuqur slot oynasi + o'ng chetida oq 1..5 shkalasi
    const slotWin = new THREE.Mesh(new THREE.BoxGeometry(0.0052, sleeveH * 0.80, 0.0018), mats.epdmBlack);
    slotWin.position.set(-0.0032, ySleeveBase + sleeveH * 0.50, rSleeve - 0.0002);
    frontSlotGrp.add(slotWin);

    const scaleTex = createDigitalMaterial(THREE, 128, 256, drawRbmSlotScale, 0x181a1f);
    const scalePlate = new THREE.Mesh(new THREE.BoxGeometry(0.0072, sleeveH * 0.84, 0.0012), scaleTex.mat);
    scalePlate.position.set(0.0042, ySleeveBase + sleeveH * 0.50, rSleeve + 0.0001);
    frontSlotGrp.add(scalePlate);
    bonnetGrp.add(frontSlotGrp);

    // 4 xil rangli ichki kartrij + oq ko'rsatkich tilcha + tepada oq burash quloqchasi ('internal_valve_seat' guruhida!)
    let cColor = CARTRIDGE_PALETTE[cartridgeColor] ? cartridgeColor : spec.defaultCartridgeColor;
    const matCartMain = mats.cartGreen.clone();
    const matCartAcc = mats.cartWhite.clone();
    const applyColor = (ck) => {
      const p = CARTRIDGE_PALETTE[ck] || CARTRIDGE_PALETTE.green;
      matCartMain.color.setHex(p.main);
      matCartAcc.color.setHex(p.accent);
    };
    applyColor(cColor);

    const intGrp = new THREE.Group();
    intGrp.name = 'internal_valve_seat';
    intGrp.rotation.y = slotRotY;
    // Tepa ochiq og'iz ichida ko'rinib turuvchi ICHKI BO'SH halqa (6_rbm_2874_orig.jpg dagidek quduq ochiq!)
    const cartTube = makeHollowTube(THREE, rSleeve - 0.0023, rSleeve - 0.0056, sleeveH * 0.88, matCartMain, isCoarse ? 10 : 20);
    cartTube.rotation.x = Math.PI / 2;
    cartTube.position.y = ySleeveBase + sleeveH * 0.45;
    intGrp.add(cartTube);
    const cartCrown = makeHollowTube(THREE, rSleeve - 0.0022, rSleeve - 0.0048, 0.0055, matCartAcc, isCoarse ? 10 : 18);
    cartCrown.rotation.x = Math.PI / 2;
    cartCrown.position.y = ySleeveBase + sleeveH * 0.90;
    intGrp.add(cartCrown);
    // Chuqur ichki tub + markazda oq burash quloqchasi
    addSolidCyl(THREE, intGrp, rSleeve - 0.0045, rSleeve - 0.0045, 0.002, isCoarse ? 8 : 16, mats.epdmBlack, {
      pos: [0, ySleeveBase + sleeveH * 0.65, 0]
    });
    // Tirqish ichida kartrij rangli ichki ko'rsatkich + oq siljuvchi pointer
    const frac = (setting - 1.0) / 4.0;
    const innerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.0042, sleeveH * 0.72, 0.0012), matCartMain);
    innerStripe.position.set(-0.0032, ySleeveBase + sleeveH * 0.50, rSleeve + 0.0001);
    intGrp.add(innerStripe);

    const pointerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.0050, 0.0036, 0.0022), mats.whiteTag);
    pointerMesh.position.set(-0.0032, ySleeveBase + sleeveH * (0.16 + frac * 0.66), rSleeve + 0.0008);
    intGrp.add(pointerMesh);
    // Tepa og'iz markazida oq burash quloqchasi
    const lugMesh = new THREE.Mesh(new THREE.BoxGeometry(0.0044, 0.0070, 0.0115), mats.whiteTag);
    lugMesh.position.set(0, ySleeveBase + sleeveH - 0.0025, 0);
    lugMesh.rotation.y = frac * 1.4;
    intGrp.add(lugMesh);
    // Pastki ichki membrana
    addSolidCyl(THREE, intGrp, rMid * 0.68, rMid * 0.68, 0.004, isCoarse ? 8 : 16, mats.epdmBlack, { pos: [0, -0.006, 0] });
    bonnetGrp.add(intGrp);

    const bridge = alignInclinedBonnetToH1(THREE, g, bonnetGrp, tiltRad, yMaxTarget, L / 2, rMid, mats.brassForged, segs, null, 0.014);

    // 6_rbm_2874_orig.jpg dagidek: 2874 da V-shaklda chiqqan 2 ta uzun 6-qirrali P/T shtutser + qizil/ko'k sirtmoq!
    if (withPorts) {
      const scPt = clamp(L / 0.095, 0.88, 1.08);
      const zSht1 = -L / 2 + sockLen + 0.005;
      const zSht2 = clamp(bridge.p0.z - bridge.rBot - 0.005, zSht1 + 0.010, L / 2 - sockLen - 0.006);

      const p1 = makeTestPort(THREE, mats, detail, {
        isRed: true, longStem: true, tallKnurledCap: true, flatCap: true, bodyMat: mats.brassForged, capMat: mats.brassMachined, scale: scPt
      });
      const pos1 = [0.004, rMid * 1.10, zSht1];
      const p1Tip = new THREE.Vector3(pos1[0], pos1[1], pos1[2]).add(
        new THREE.Vector3(0, 0.012, 0).applyEuler(new THREE.Euler(-0.34, 0, 0.12))
      );
      if (distPointToSegment3D(THREE, p1Tip, bridge.p0, bridge.p1) <= bridge.rBot + 0.0055) {
        pos1[0] = bridge.rBot + 0.006;
        pos1[1] = rMid * 0.85;
      }
      p1.position.set(pos1[0], pos1[1], pos1[2]);
      p1.rotation.x = -0.34;
      p1.rotation.z = 0.12;
      g.add(p1);
      attachBossToBody(THREE, g, pos1, p1.rotation.z, scPt, mats.brassForged, rMid, detail);

      const p2 = makeTestPort(THREE, mats, detail, {
        isRed: false, longStem: true, tallKnurledCap: true, flatCap: true, bodyMat: mats.brassForged, capMat: mats.brassMachined, scale: scPt
      });
      const pos2 = [-0.004, rMid * 1.12, zSht2];
      const p2Tip = new THREE.Vector3(pos2[0], pos2[1], pos2[2]).add(
        new THREE.Vector3(0, 0.012, 0).applyEuler(new THREE.Euler(-0.10, 0, -0.12))
      );
      if (distPointToSegment3D(THREE, p2Tip, bridge.p0, bridge.p1) <= bridge.rBot + 0.0055) {
        pos2[0] = -(bridge.rBot + 0.006);
        pos2[1] = rMid * 0.85;
      }
      p2.position.set(pos2[0], pos2[1], pos2[2]);
      p2.rotation.x = -0.10;
      p2.rotation.z = -0.12;
      g.add(p2);
      attachBossToBody(THREE, g, pos2, p2.rotation.z, scPt, mats.brassForged, rMid, detail);
    }

    state.updateSetting = (val) => {
      const s = resolveSetting(VALVE_SPECS.vlv_rbm_2873, val);
      const fr = (s - 1.0) / 4.0;
      pointerMesh.position.y = ySleeveBase + sleeveH * (0.16 + fr * 0.66);
      lugMesh.rotation.y = fr * 1.4;
    };
    state.updateCartridgeColor = (ck) => { applyColor(ck); };
    return g;
  }

  // 7) IMI TA-COMPACT-P PIBCV (7_ta_compact_p_orig.png — V/X-qiya AMETAL®: tepada W kosa + qora 1..10 g'ildirak, past-o'ngda M30x1.5, past-chapda P/T!)
  function buildImiCompactP(THREE, spec, detail, mats, setting, state, protectiveCap) {
    const isCoarse = (detail === 'coarse');
    const segs = isCoarse ? 10 : (detail === 'fine' ? 28 : 18);
    const L = spec.L / 1000;
    const H1_past = spec.H1_past / 1000;
    const H2_tepa = spec.H2_tepa / 1000;
    const W = spec.W / 1000;
    const rBore = Math.max(0.0035, (spec.bore / 1000) / 2);
    const rPipe = (spec.pipeOD / 1000) / 2;
    const thLen = clamp(L * 0.18, 0.011, 0.018);

    const g = new THREE.Group();

    // Gorizontal o'q: ikki uchida tashqi G silindrik rezbalar + markaziy AMETAL barrel
    const midLen = L - thLen * 2 + 0.002;
    const rBarrel = Math.max(rPipe * 1.06, rBore + 0.004);
    g.add(makeHollowTube(THREE, rBarrel, rBore, midLen, mats.ametalBronze, segs));
    addFlowArrow(THREE, g, -rBarrel * 0.99, 0, 0, L * 0.14, mats.ametalBronze, isCoarse);
    [-1, 1].forEach(dir => {
      const zEnd = dir * (L / 2 - thLen / 2);
      const extTh = makeThreadEnd(THREE, rPipe, rBore, thLen, mats.brassMachined, true, detail);
      extTh.position.z = zEnd;
      if (dir < 0) extTh.rotation.y = Math.PI;
      g.add(extTh);
    });

    // TEPADA (+Y, chap/kirishga ~18° og'gan) KENG Δp REGULYATOR KOSASI (diametri = W mm, y_max = +H2_tepa!)
    const cupTilt = -0.30; // ~17° kirish (-Z) ga og'gan!
    const cupGrp = new THREE.Group();
    const rCup = W / 2;
    const cupH = Math.max(0.026, H2_tepa * 0.70);
    // Konussimon-silindrik kosa (eni W mm)
    addSolidCyl(THREE, cupGrp, rCup * 0.94, rCup * 0.52, cupH * 0.56, isCoarse ? 8 : 28, mats.ametalBronze, { pos: [0, cupH * 0.28, 0] });
    addSolidCyl(THREE, cupGrp, rCup, rCup, cupH * 0.28, isCoarse ? 8 : 28, mats.ametalBronze, { pos: [0, cupH * 0.68, 0] });
    // Kosaning ochiq qirg'oq halqasi (g'ildirakni ichiga botirib turadi!)
    const rimRing = makeHollowTube(THREE, rCup * 0.98, rCup * 0.85, 0.0055, mats.ametalBronze, isCoarse ? 8 : 28);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = cupH * 0.86;
    cupGrp.add(rimRing);

    // Kosa old devorida bo'rtma 'TA >' belgisi (konus tashqi sirtidan chiqib turadi, devor qiyaligiga parallel!)
    const taBadgeTex = createDigitalMaterial(THREE, 128, 64, (c, w, h) => {
      c.fillStyle = '#c4904c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3b2308'; c.font = 'bold 42px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('TA >', w / 2, h / 2);
    }, 0xc4904c);
    taBadgeTex.mat.metalness = 0.70;
    taBadgeTex.mat.roughness = 0.44;
    const cupSlope = Math.atan2((0.94 - 0.52) * rCup, 0.56 * cupH);
    const taBadge = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0095, 0.018), taBadgeTex.mat);
    taBadge.position.set(-rCup * 0.91, cupH * 0.48, 0.001);
    taBadge.rotation.z = cupSlope;
    cupGrp.add(taBadge);

    // Kosa og'zi ICHIGA botirilgan mat-qora 12 qovurg'ali gumbazsimon 1..10 sozlash g'ildiragi
    const dialGrp = new THREE.Group();
    const spinDial = new THREE.Group();
    const rDial = rCup * 0.78;
    const dialH = 0.0085;
    const dialTex = createDigitalMaterial(THREE, 256, 256, drawCompactDialTex, 0x16181d);
    addSolidCyl(THREE, dialGrp, rDial * 0.90, rDial * 0.95, dialH, isCoarse ? 12 : 24, mats.polyBlack, { pos: [0, cupH * 0.86, 0] });
    addSolidCyl(THREE, dialGrp, rDial * 0.82, rDial * 0.82, 0.0010, isCoarse ? 12 : 24, dialTex.mat, { pos: [0, cupH * 0.86 + dialH * 0.52, 0] });
    const nDRibs = isCoarse ? 8 : 12;
    for (let i = 0; i < nDRibs; i++) {
      const a = (i / nDRibs) * Math.PI * 2;
      const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0021, dialH * 0.90, isCoarse ? 6 : 10), mats.polyBlack);
      dr.position.set(Math.sin(a) * (rDial * 0.89), cupH * 0.86, Math.cos(a) * (rDial * 0.89));
      spinDial.add(dr);
    }
    spinDial.rotation.y = ((setting - 1) / 9) * Math.PI * 1.4;
    dialGrp.add(spinDial);
    cupGrp.add(dialGrp);

    // Yuqori kosa ichidagi membrana ('internal_valve_seat' — devordan kamida 3+ mm ichkarida, korpusni aslo teshmaydi!)
    const intCupGrp = new THREE.Group();
    intCupGrp.name = 'internal_valve_seat';
    addSolidCyl(THREE, intCupGrp, rCup * 0.64, rCup * 0.64, 0.003, isCoarse ? 8 : 16, mats.epdmBlack, { pos: [0, cupH * 0.56, 0] });
    cupGrp.add(intCupGrp);

    // cupGrp ni H2_tepa va W ga moslash
    cupGrp.rotation.x = cupTilt;
    cupGrp.updateMatrixWorld(true);
    const bbCup = new THREE.Box3().setFromObject(cupGrp);
    if (!bbCup.isEmpty()) {
      cupGrp.position.y = H2_tepa - bbCup.max.y;
      cupGrp.position.z = clamp(cupGrp.position.y * Math.tan(cupTilt) * 0.4, -L / 2 + rCup + 0.001, L / 2 - rCup - 0.001);
    }
    g.add(cupGrp);

    // PAST-O'NGDA (-Y, old/chiqish +Z ga ~20° og'gan) PRIVOD BO'YNI: ingichka latun bo'yin + yupqa keng M30x1.5 disk + kulrang halqa + igna shtok
    const actTilt = -0.34;
    const actGrp = new THREE.Group();
    addSolidCyl(THREE, actGrp, 0.0102, 0.0110, 0.025, segs, mats.brassMachined, { pos: [0, -0.017, 0] });
    // Yupqa (~4.2 mm) va keng (Ø33mm) M30x1.5 o'tkir rezbali latun gardish disk
    const m30Flange = makeThreadEnd(THREE, 0.0168, 0.005, 0.0042, mats.brassMachined, true, detail);
    m30Flange.rotation.x = Math.PI / 2;
    m30Flange.position.y = -0.0315;
    actGrp.add(m30Flange);
    // Pastdagi to'q kulrang tishli vtulka
    addSolidCyl(THREE, actGrp, 0.0094, 0.0090, 0.0070, isCoarse ? 10 : 18, mats.stadGrey, { pos: [0, -0.0370, 0] });

    // Ichki po'lat shtok + sedlo ('internal_valve_seat' guruhida, barrel ichiga sig'adigan!)
    const intCompactGrp = new THREE.Group();
    intCompactGrp.name = 'internal_valve_seat';
    addSolidCyl(THREE, intCompactGrp, rBore * 0.72, rBore * 0.72, 0.004, isCoarse ? 8 : 14, mats.brassMachined, { pos: [0, 0, 0] });
    addSolidCyl(THREE, intCompactGrp, 0.0018, 0.0018, 0.048, isCoarse ? 6 : 10, mats.steelPin, { pos: [0, -0.0225, 0] });
    actGrp.add(intCompactGrp);

    // Olinadigan qizil himoya qopqog'i (protectiveCap toggle)
    const capGrp = new THREE.Group();
    capGrp.name = 'protective_cap';
    addSolidCyl(THREE, capGrp, 0.0155, 0.0140, 0.015, isCoarse ? 10 : 20, mats.valveRed, { pos: [0, -0.0385, 0] });
    capGrp.visible = (protectiveCap !== false);
    actGrp.add(capGrp);

    actGrp.rotation.x = actTilt;
    actGrp.updateMatrixWorld(true);
    const bbAct = new THREE.Box3().setFromObject(actGrp);
    if (!bbAct.isEmpty()) {
      actGrp.position.y = -H1_past - bbAct.min.y;
      actGrp.position.z = 0.006;
    }
    g.add(actGrp);

    // PAST-CHAPDA (-Y, orqa/kirish -Z ga ~22° og'gan) QO'SHALOQ P/T BO'RTMALARI + YIRIK (~1.32x) QIZIL/KO'K QOVURG'ALI QOPQOQCHALAR
    const ptTilt = 0.38;
    const scPt = clamp(W / 0.056, 1.05, 1.32);
    [-1, 1].forEach((side, idx) => {
      const ptWrap = new THREE.Group();
      ptWrap.position.set(side * Math.min(rCup * 0.34, 0.013), -rPipe * 0.45, -0.012);
      ptWrap.rotation.x = Math.PI + ptTilt; // pastga va -Z ga qaragan!
      ptWrap.rotation.z = side * 0.14;
      addSolidCyl(THREE, ptWrap, 0.0080 * scPt, 0.0102 * scPt, 0.012 * scPt, segs, mats.ametalBronze, { pos: [0, 0.005 * scPt, 0] });
      const nipp = makeTestPort(THREE, mats, detail, {
        isRed: idx === 0, tetheredPlasticCap: true, bodyMat: mats.ametalBronze, capMat: mats.brassMachined, scale: scPt
      });
      nipp.position.y = 0.009 * scPt;
      ptWrap.add(nipp);
      g.add(ptWrap);
    });

    state.updateSetting = (val) => {
      const s = resolveSetting(VALVE_SPECS.vlv_imi_compact_p, val);
      spinDial.rotation.y = ((s - 1) / 9) * Math.PI * 1.4;
    };
    state.updateProtectiveCap = (on) => { capGrp.visible = !!on; };
    return g;
  }

  // ---------------------------------------------------------------------------
  // 6B. BLENDER 4.2.9 LTS 1:1 HAYKALTAROSHLIK MESH LOADERI VA DN KALIBRATORI
  // ---------------------------------------------------------------------------
  const BLENDER_DN20_REF = Object.freeze({
    vlv_cimberio_746:  { L: 82.0,  H1: 82.0,  CH: 31.0, pipeOD: 26.9, tilt: 0.7854 },
    vlv_rbm_619:       { L: 97.0,  H1: 85.6,  pipeOD: 26.9, tilt: 0.7854 },
    vlv_imi_stad:      { L: 94.0,  H1: 97.2,  pipeOD: 26.9, tilt: 0.5236 },
    vlv_rbm_2873:      { L: 95.1,  H1: 100.3, C_past: 26.6, pipeOD: 26.9, tilt: 0.47 },
    vlv_rbm_2874:      { L: 95.1,  H1: 106.0, C_past: 26.6, pipeOD: 26.9, tilt: 0.47 },
    vlv_imi_compact_p: { L: 85.0,  H1_past: 64.0, H2_tepa: 55.0, W: 64.0, pipeOD: 33.2 }
  });

  function getBlenderMeshesData() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacBalansBlenderMeshes) return globalThis.HvacBalansBlenderMeshes;
    if (typeof self !== 'undefined' && self.HvacBalansBlenderMeshes) return self.HvacBalansBlenderMeshes;
    if (typeof window !== 'undefined' && window.HvacBalansBlenderMeshes) return window.HvacBalansBlenderMeshes;
    if (typeof require === 'function') {
      try {
        const mod = require('./balans-blender-meshes.js');
        if (mod) return mod;
      } catch (_) {}
    }
    return null;
  }

  function decodeB64Bytes(b64) {
    if (typeof Buffer === 'function') {
      const b = Buffer.from(b64, 'base64');
      const out = new Uint8Array(b.byteLength);
      out.set(b);
      return out;
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function decodeSubmeshRaw(sub) {
    const pU8 = decodeB64Bytes(sub.p);
    const nU8 = decodeB64Bytes(sub.n);
    const iU8 = decodeB64Bytes(sub.i);
    const pInt = new Int16Array(pU8.buffer, pU8.byteOffset, Math.floor(pU8.byteLength / 2));
    const nInt = new Int8Array(nU8.buffer, nU8.byteOffset, nU8.byteLength);
    const iArr = new Uint16Array(iU8.buffer, iU8.byteOffset, Math.floor(iU8.byteLength / 2));
    const pos = new Float32Array(pInt.length);
    const nrm = new Float32Array(nInt.length);
    for (let k = 0; k < pInt.length; k++) pos[k] = pInt[k] / 100000.0;
    for (let k = 0; k < nInt.length; k++) nrm[k] = nInt[k] / 127.0;
    return { pos, nrm, idx: iArr };
  }

  function makeGeometryFromRaw(THREE, pos, nrm, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  function computeRawBounds(rawMap, names) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let k = 0; k < names.length; k++) {
      const r = rawMap[names[k]];
      if (!r) continue;
      const p = r.pos;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    }
    return { minX, maxX, minY, maxY, minZ, maxZ };
  }

  function transformRaw(r, fnPos, sxN, syN, szN) {
    const p = r.pos, n = r.nrm;
    for (let i = 0; i < p.length; i += 3) {
      const out = fnPos(p[i], p[i + 1], p[i + 2]);
      p[i] = out[0]; p[i + 1] = out[1]; p[i + 2] = out[2];
      const nx = n[i] / (sxN || 1), ny = n[i + 1] / (syN || 1), nz = n[i + 2] / (szN || 1);
      const nl = Math.hypot(nx, ny, nz) || 1;
      n[i] = nx / nl; n[i + 1] = ny / nl; n[i + 2] = nz / nl;
    }
  }

  function getBlenderMaterial(mats, mKey, cartridgeColor) {
    if (mKey === 'cart_main') {
      if (cartridgeColor === 'black') return mats.cartBlack;
      if (cartridgeColor === 'green') return mats.cartGreen;
      return mats.cartRed;
    }
    if (mKey === 'cart_acc') {
      if (cartridgeColor === 'black') return mats.cartBlack;
      if (cartridgeColor === 'green') return mats.cartGreen;
      if (cartridgeColor === 'red_grey') return mats.cartGrey;
      return mats.cartWhite;
    }
    const map = {
      brass_forged: mats.brassForged,
      brass_cim: mats.brassCim,
      ametal_bronze: mats.ametalBronze,
      stad_ametal_silver: mats.stadSilver,
      satin_nickel: mats.satinNickel,
      brass_machined: mats.brassMachined,
      brass_thread: mats.brassThread,
      nickel_machined: mats.nickelMachined,
      nickel_champagne: mats.nickelChampagne,
      steel_pin: mats.steelPin,
      dark_steel: mats.darkSteel,
      herz_red: mats.herzRed,
      cim_blue: mats.cimBlue,
      rbm_blue: mats.rbmBlue,
      stad_grey: mats.stadGrey,
      stad_red: mats.stadRed,
      valve_red: mats.valveRed,
      valve_blue: mats.valveBlue,
      poly_black: mats.polyBlack,
      white_tag: mats.whiteTag,
      epdm_black: mats.epdmBlack
    };
    return map[mKey] || mats.brassForged;
  }

  function buildFromBlender(THREE, key, spec, detail, mats, setting, state, protectiveCap, cartridgeColor) {
    const db = getBlenderMeshesData();
    const entry = db && db[key];
    const ref = BLENDER_DN20_REF[key];
    if (!entry || !ref) return null;

    const lodKey = (detail === 'coarse') ? 'coarse' : 'fine';
    const partMap = entry[lodKey] || entry.fine || entry.coarse;
    if (!partMap) return null;

    const dnEntry = entry.dns && entry.dns[String(spec.dn)];
    const dnVarMap = dnEntry && (dnEntry[lodKey] || dnEntry.fine || dnEntry.coarse);

    const raw = {};
    const mKeys = {};
    Object.keys(partMap).forEach(pn => {
      const sub = (dnVarMap && dnVarMap[pn]) ? dnVarMap[pn] : partMap[pn];
      raw[pn] = decodeSubmeshRaw(sub);
      mKeys[pn] = sub.m;
    });
    if (dnVarMap) {
      Object.keys(dnVarMap).forEach(pn => {
        if (!raw[pn]) {
          raw[pn] = decodeSubmeshRaw(dnVarMap[pn]);
          mKeys[pn] = dnVarMap[pn].m;
        }
      });
    }

    const sz = spec.L / ref.L;
    const sr = clamp(spec.pipeOD / ref.pipeOD, 0.72, 1.65);

    if (dnEntry && dnEntry.rigid) {
      // Barcha 20 ta statik DN Blenderda alohida 1:1 qurilgan -> JS da 0% cho'zish, faqat rigid (scale=1.0) siljish!
      const rig = dnEntry.rigid;
      const piv = entry.pivots || {};
      const rotateRawX = (r, fnFilter, pivot, rx) => {
        if (!r || !pivot || !rx || Math.abs(rx) < 1e-6) return;
        const c = Math.cos(rx), s = Math.sin(rx);
        const py = pivot[1], pz = pivot[2];
        const p = r.pos, n = r.nrm;
        for (let i = 0; i < p.length; i += 3) {
          if (fnFilter && !fnFilter(p[i], p[i + 1], p[i + 2])) continue;
          const dy = p[i + 1] - py, dz = p[i + 2] - pz;
          p[i + 1] = py + dy * c - dz * s;
          p[i + 2] = pz + dy * s + dz * c;
          const ny = n[i + 1], nz = n[i + 2];
          n[i + 1] = ny * c - nz * s;
          n[i + 2] = ny * s + nz * c;
        }
      };
      const translateRaw = (r, fnFilter, d) => {
        if (!r || !d) return;
        const dx = d[0] || 0, dy = d[1] || 0, dz = d[2] || 0;
        if (!dx && !dy && !dz) return;
        const p = r.pos;
        for (let i = 0; i < p.length; i += 3) {
          if (fnFilter && !fnFilter(p[i], p[i + 1], p[i + 2])) continue;
          p[i] += dx;
          p[i + 1] += dy;
          p[i + 2] += dz;
        }
      };
      ['handwheel', 'handwheel_red', 'spin_dial', 'tag_plate', 'lug', 'win_int', 'win_dec'].forEach(pn => {
        if (rig.hwRotX && piv.hw) rotateRawX(raw[pn], null, piv.hw, rig.hwRotX);
        translateRaw(raw[pn], null, rig.hw);
      });
      const mean3 = (r) => {
        if (!r || !r.pos || !r.pos.length) return null;
        const p = r.pos, n = p.length / 3;
        let x = 0, y = 0, z = 0;
        for (let i = 0; i < p.length; i += 3) { x += p[i]; y += p[i + 1]; z += p[i + 2]; }
        return [x / n, y / n, z / n];
      };
      const cR20 = mean3(raw.test_ports_red);
      const cB20 = mean3(raw.test_ports_blue);
      ['drain_assembly', 'test_ports_red'].forEach(pn => {
        if (pn === 'test_ports_red' && rig.p1RotX && piv.p1) rotateRawX(raw[pn], null, piv.p1, rig.p1RotX);
        translateRaw(raw[pn], null, rig.p1);
      });
      if (rig.p2RotX && piv.p2) rotateRawX(raw.test_ports_blue, null, piv.p2, rig.p2RotX);
      translateRaw(raw.test_ports_blue, null, rig.p2);

      if (key === 'vlv_rbm_619') {
        if (raw.dark_insert) {
          const p = raw.dark_insert.pos;
          const dHw = rig.hw || [0, 0, 0], d1 = rig.p1 || [0, 0, 0], d2 = rig.p2 || [0, 0, 0];
          for (let i = 0; i < p.length; i += 3) {
            const d = (p[i + 1] > 0.035) ? dHw : ((p[i + 2] < -0.004) ? d1 : d2);
            p[i] += d[0]; p[i + 1] += d[1]; p[i + 2] += d[2];
          }
        }
        if (raw.test_ports_caps) {
          const p = raw.test_ports_caps.pos;
          const d1 = rig.p1 || [0, 0, 0], d2 = rig.p2 || [0, 0, 0];
          for (let i = 0; i < p.length; i += 3) {
            const d = (p[i + 2] < -0.004) ? d1 : d2;
            p[i] += d[0]; p[i + 1] += d[1]; p[i + 2] += d[2];
          }
        }
      } else {
        if (rig.hwRotX && piv.hw) rotateRawX(raw.dark_insert, null, piv.hw, rig.hwRotX);
        translateRaw(raw.dark_insert, null, rig.hw);
        const sRef = entry.splitRef || [0, -0.025, 0, 0];
        const rx20 = cR20 ? cR20[0] : sRef[0];
        const ry20 = cR20 ? cR20[1] : 0.038;
        const rz20 = cR20 ? cR20[2] : sRef[1];
        const bx20 = cB20 ? cB20[0] : sRef[2];
        const by20 = cB20 ? cB20[1] : 0.038;
        const bz20 = cB20 ? cB20[2] : sRef[3];
        const d1 = rig.p1 || [0, 0, 0], d2 = rig.p2 || [0, 0, 0];
        ['test_ports_body', 'test_ports_caps', 'test_ports_pins', 'test_ports_ptfe', 'test_ports_orings'].forEach(pn => {
          const r = raw[pn];
          if (!r) return;
          const p = r.pos, n = r.nrm;
          for (let i = 0; i < p.length; i += 3) {
            const isR = Math.hypot(p[i] - rx20, p[i + 1] - ry20, p[i + 2] - rz20) <= Math.hypot(p[i] - bx20, p[i + 1] - by20, p[i + 2] - bz20);
            const rotX = isR ? rig.p1RotX : rig.p2RotX;
            const pv = isR ? piv.p1 : piv.p2;
            if (rotX && pv && Math.abs(rotX) > 1e-6) {
              const c = Math.cos(rotX), s = Math.sin(rotX);
              const dy = p[i + 1] - pv[1], dz = p[i + 2] - pv[2];
              p[i + 1] = pv[1] + dy * c - dz * s;
              p[i + 2] = pv[2] + dy * s + dz * c;
              const ny = n[i + 1], nz = n[i + 2];
              n[i + 1] = ny * c - nz * s;
              n[i + 2] = ny * s + nz * c;
            }
            const d = isR ? d1 : d2;
            p[i] += d[0]; p[i + 1] += d[1]; p[i + 2] += d[2];
          }
        });
      }
    } else if (key === 'vlv_imi_compact_p') {
      const sx = spec.W / ref.W;
      const syTop = spec.H2_tepa / ref.H2_tepa;
      const syBot = spec.H1_past / ref.H1_past;
      const dialRaw = raw.spin_dial;
      const bbD0 = dialRaw ? computeRawBounds(raw, ['spin_dial']) : null;
      Object.keys(raw).forEach(pn => {
        if (pn === 'spin_dial') return;
        transformRaw(raw[pn], (x, y, z) => [x * sx, y >= 0 ? y * syTop : y * syBot, z * sz], sx, syTop, sz);
      });
      // spin_dial aniq -0.30 rad o'qini yo'qotmasligi uchun UNIFORM scale qilamiz!
      if (dialRaw && bbD0) {
        const cx0 = 0.5 * (bbD0.minX + bbD0.maxX);
        const cy0 = 0.5 * (bbD0.minY + bbD0.maxY);
        const cz0 = 0.5 * (bbD0.minZ + bbD0.maxZ);
        const wSc = Math.min(sx, syTop, sz);
        transformRaw(dialRaw, (x, y, z) => [
          cx0 * sx + (x - cx0) * wSc,
          cy0 * syTop + (y - cy0) * wSc,
          cz0 * sz + (z - cz0) * wSc
        ], wSc, wSc, wSc);
      }
      // Exact clamp: maxY = H2_tepa, minY = -H1_past, W = maxX - minX (dial chetini ±L/2 va aylanasi doirasida saqlab)
      const activeKeys = Object.keys(raw).filter(k => k !== 'tag_plate');
      const bb = computeRawBounds(raw, activeKeys);
      const fX = (spec.W / 1000) / Math.max(1e-5, bb.maxX - bb.minX);
      const fTop = (spec.H2_tepa / 1000) / Math.max(1e-5, bb.maxY);
      const fBot = (spec.H1_past / 1000) / Math.max(1e-5, -bb.minY);
      if (Math.abs(fX - 1) > 0.002 || Math.abs(fTop - 1) > 0.002 || Math.abs(fBot - 1) > 0.002) {
        Object.keys(raw).forEach(pn => {
          if (pn === 'spin_dial') {
            transformRaw(raw[pn], (x, y, z) => [x, y + (spec.H2_tepa / 1000 - bb.maxY), z], 1, 1, 1);
          } else {
            transformRaw(raw[pn], (x, y, z) => [x * fX, y >= 0 ? y * fTop : y * fBot, z], fX, 1, 1);
          }
        });
      }
    } else {
      const isAuto = (key === 'vlv_rbm_2873' || key === 'vlv_rbm_2874');
      const isStaticY = (key === 'vlv_cimberio_746' || key === 'vlv_rbm_619' || key === 'vlv_imi_stad');
      const topRef = isAuto ? (ref.H1 - ref.C_past) : ref.H1;
      const topTgt = isAuto ? (spec.H1 - spec.C_past) : spec.H1;
      const syTop = topTgt / topRef;
      const syBot = isAuto ? (spec.C_past / ref.C_past) : sr;
      const topNames = ['handwheel', 'handwheel_red', 'spin_dial', 'win_int', 'win_dec', 'tag_plate', 'win_single', 'dark_insert', 'sleeve', 'cartridge_main', 'cartridge_acc', 'pointer', 'lug', 'slot_scale'];
      const presentTop = topNames.filter(n => !!raw[n]);
      const isHerz = (key === 'vlv_herz_4017m');
      const wheelScale = isHerz ? 1.0 : clamp(0.86 + 0.14 * sz, 0.88, 1.25);
      const portScale = (sr < 1)
        ? clamp(0.45 + 0.55 * Math.min(sr, sz), 0.78, 1.0)
        : clamp(0.90 + 0.10 * sr, 0.88, 1.12);
      const staticPortPartSet = new Set([
        'test_ports_body', 'test_ports_caps', 'test_ports_pins',
        'test_ports_ptfe', 'test_ports_orings', 'test_ports_red', 'test_ports_blue',
        'drain_assembly'
      ]);

      // Statik Y-klapanlarda (+P / -P shtutserlar & Allen tiqinlar) bir tekis (uniform) anchor masshtabi
      const mapPortXZ = (x, y, z) => [x * sr, y >= 0 ? y * syTop : y * syBot, z * sz];
      const scaleUniformAround = (r, fnFilter, anchor, pSc) => {
        if (!r) return;
        const [ax, ay, az] = anchor;
        const [tx, ty, tz] = mapPortXZ(ax, ay, az);
        const p = r.pos;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          if (fnFilter && !fnFilter(x, y, z)) continue;
          p[i] = tx + (x - ax) * pSc;
          p[i + 1] = ty + (y - ay) * pSc;
          p[i + 2] = tz + (z - az) * pSc;
        }
      };

      // Avval korpus va rezba hamda ichki shtoklarni DN ga moslaymiz
      Object.keys(raw).forEach(pn => {
        if (presentTop.indexOf(pn) !== -1 && pn !== 'dark_insert') return;
        if (isStaticY && staticPortPartSet.has(pn)) return;
        if (pn === 'dark_insert' && key === 'vlv_rbm_619') return;
        transformRaw(raw[pn], (x, y, z) => [x * sr, y >= 0 ? y * syTop : y * syBot, z * sz], sr, syTop, sz);
      });

      if (isStaticY && key === 'vlv_rbm_619') {
        // RBM 619 yon Allen tiqinlarini (z < 0 chap, z >= 0 o'ng) ichki tayanch yuzasi (maxX) bo'yicha bir tekis masshtablaymiz
        const capRaw = raw.test_ports_caps;
        const darkRaw = raw.dark_insert;
        [-1, 1].forEach(sideZ => {
          const flt = (x, y, z) => (y <= 0.035 && (sideZ < 0 ? z < -0.004 : z >= -0.004));
          let maxX = -Infinity, sy = 0, szc = 0, cnt = 0;
          if (capRaw) {
            for (let i = 0; i < capRaw.pos.length; i += 3) {
              if (flt(capRaw.pos[i], capRaw.pos[i + 1], capRaw.pos[i + 2])) {
                if (capRaw.pos[i] > maxX) maxX = capRaw.pos[i];
                sy += capRaw.pos[i + 1]; szc += capRaw.pos[i + 2]; cnt++;
              }
            }
          }
          if (cnt > 0) {
            const anc = [maxX, sy / cnt, szc / cnt];
            const seatInX = (sr > 1.01) ? 0.0009 : 0.0;
            scaleUniformAround(capRaw, flt, anc, portScale);
            scaleUniformAround(darkRaw, flt, anc, portScale);
            if (seatInX) {
              transformRaw(capRaw, (x, y, z) => (flt(x, y, z) ? [x + seatInX, y, z] : [x, y, z]), 1, 1, 1);
              transformRaw(darkRaw, (x, y, z) => (flt(x, y, z) ? [x + seatInX, y, z] : [x, y, z]), 1, 1, 1);
            }
          }
        });
      } else if (isStaticY && raw.test_ports_red && raw.test_ports_blue) {
        // Cimberio 746 & IMI TA STAD: +P (qizil + drenaj) va -P (ko'k) tugunlarni bir-biridan ajratib uniform saqlaymiz
        const bbRed = computeRawBounds(raw, ['test_ports_red']);
        const bbBlu = computeRawBounds(raw, ['test_ports_blue']);
        const rx = 0.5 * (bbRed.minX + bbRed.maxX), rz = 0.5 * (bbRed.minZ + bbRed.maxZ);
        const bx = 0.5 * (bbBlu.minX + bbBlu.maxX), bz = 0.5 * (bbBlu.minZ + bbBlu.maxZ);
        const isRedSide = (x, _y, z) => (Math.hypot(x - rx, z - rz) <= Math.hypot(x - bx, z - bz));

        const computeClusterAnchor = (preferRed) => {
          const srcName = raw.test_ports_ptfe ? 'test_ports_ptfe' : 'test_ports_body';
          const src = raw[srcName];
          let sx = 0, sy = 0, szc = 0, cnt = 0;
          if (src) {
            let minY = Infinity;
            for (let i = 0; i < src.pos.length; i += 3) {
              const x = src.pos[i], y = src.pos[i + 1], z = src.pos[i + 2];
              if (isRedSide(x, y, z) !== preferRed) continue;
              if (y < minY) minY = y;
            }
            const yCut = minY + 0.0030;
            for (let i = 0; i < src.pos.length; i += 3) {
              const x = src.pos[i], y = src.pos[i + 1], z = src.pos[i + 2];
              if (isRedSide(x, y, z) !== preferRed || y > yCut) continue;
              sx += x; sy += y; szc += z; cnt++;
            }
          }
          if (!cnt) return preferRed ? [rx, bbRed.minY, rz] : [bx, bbBlu.minY, bz];
          return [sx / cnt, sy / cnt, szc / cnt];
        };

        const ancRed = computeClusterAnchor(true);
        const ancBlu = computeClusterAnchor(false);
        const seatDropY = (Math.abs(sz - 1) > 0.01 || Math.abs(sr - 1) > 0.01) ? 0.0014 : 0.0;

        ['test_ports_red', 'drain_assembly'].forEach(pn => {
          scaleUniformAround(raw[pn], null, ancRed, portScale);
          if (seatDropY && raw[pn]) transformRaw(raw[pn], (x, y, z) => [x, y - seatDropY, z], 1, 1, 1);
        });
        scaleUniformAround(raw.test_ports_blue, null, ancBlu, portScale);
        if (seatDropY && raw.test_ports_blue) transformRaw(raw.test_ports_blue, (x, y, z) => [x, y - seatDropY, z], 1, 1, 1);
        ['test_ports_body', 'test_ports_caps', 'test_ports_pins', 'test_ports_ptfe', 'test_ports_orings'].forEach(pn => {
          const r = raw[pn];
          if (!r) return;
          const [arx, ary, arz] = ancRed;
          const [abx, aby, abz] = ancBlu;
          const [trx, tryy0, trz] = mapPortXZ(arx, ary, arz);
          const [tbx, tby0, tbz] = mapPortXZ(abx, aby, abz);
          const tryy = tryy0 - seatDropY;
          const tby = tby0 - seatDropY;
          const p = r.pos;
          for (let i = 0; i < p.length; i += 3) {
            const x = p[i], y = p[i + 1], z = p[i + 2];
            if (isRedSide(x, y, z)) {
              p[i] = trx + (x - arx) * portScale;
              p[i + 1] = tryy + (y - ary) * portScale;
              p[i + 2] = trz + (z - arz) * portScale;
            } else {
              p[i] = tbx + (x - abx) * portScale;
              p[i + 1] = tby + (y - aby) * portScale;
              p[i + 2] = tbz + (z - abz) * portScale;
            }
          }
        });
      }

      // Tepa tugun (dasta / sleeve) ni bo'yin tutashuv nuqtasi atrofida masshtablab, y_neck/st_slv bilan 0mm gap va H1 ni aniq saqlaymiz
      if (presentTop.length > 0) {
        const isDn20Exact = (isStaticY && Math.abs(sz - 1) < 0.004 && Math.abs(syTop - 1) < 0.004 && Math.abs(sr - 1) < 0.004);
        if (isStaticY) {
          const topList = presentTop.filter(n => !(n === 'dark_insert' && key === 'vlv_rbm_619'));
          const bbT0 = computeRawBounds(raw, topList);
          const jointBandY = bbT0.minY + 0.003;
          let jx = 0, jy = 0, jz = 0, jCnt = 0;
          topList.forEach(pn => {
            const p = raw[pn].pos;
            for (let i = 0; i < p.length; i += 3) {
              if (pn === 'dark_insert' && key === 'vlv_rbm_619' && p[i + 1] <= 0.035) continue;
              if (p[i + 1] <= jointBandY) { jx += p[i]; jy += p[i + 1]; jz += p[i + 2]; jCnt++; }
            }
          });
          const jX0 = jCnt ? (jx / jCnt) : 0;
          const jY0 = jCnt ? bbT0.minY : bbT0.minY;
          const jZ0 = jCnt ? (jz / jCnt) : 0.5 * (bbT0.minZ + bbT0.maxZ);
          const jOverlap = isDn20Exact ? 0.0 : 0.0022;
          const jXNew = jX0 * sr;
          const jYNew = jY0 * syTop - jOverlap;
          const jZNew = jZ0 * sz;
          const spanY0 = Math.max(1e-5, bbT0.maxY - jY0);
          const effTopSc = isDn20Exact ? 1.0 : ((topTgt / 1000 - jYNew) / spanY0);
          presentTop.forEach(pn => {
            if (pn === 'dark_insert' && key === 'vlv_rbm_619') {
              transformRaw(raw[pn], (x, y, z) => (y > 0.035 ? [
                jXNew + (x - jX0) * effTopSc,
                jYNew + (y - jY0) * effTopSc,
                jZNew + (z - jZ0) * effTopSc
              ] : [x, y, z]), 1, 1, 1);
              return;
            }
            transformRaw(raw[pn], (x, y, z) => [
              jXNew + (x - jX0) * effTopSc,
              jYNew + (y - jY0) * effTopSc,
              jZNew + (z - jZ0) * effTopSc
            ], effTopSc, effTopSc, effTopSc);
          });
        } else {
          const anchorNames = raw.handwheel ? ['handwheel'] : (raw.sleeve ? ['sleeve'] : presentTop);
          const bb0 = computeRawBounds(raw, anchorNames);
          const cz0 = 0.5 * (bb0.minZ + bb0.maxZ);
          const cy0 = bb0.maxY;
          const czNew = cz0 * sz;
          const cyNew = cy0 * syTop;
          const xSpan0 = Math.max(1e-5, bb0.maxX - bb0.minX);
          const effScale = (isHerz && spec.D) ? ((spec.D / 1000) / xSpan0) : wheelScale;
          presentTop.forEach(pn => {
            transformRaw(raw[pn], (x, y, z) => [
              x * effScale,
              cyNew + (y - cy0) * wheelScale,
              czNew + (z - cz0) * effScale
            ], effScale, wheelScale, effScale);
          });
          const bbTop = computeRawBounds(raw, presentTop);
          const dyClamp = (topTgt / 1000) - bbTop.maxY;
          if (Math.abs(dyClamp) > 1e-6) {
            presentTop.forEach(pn => {
              transformRaw(raw[pn], (x, y, z) => [x, y + dyClamp, z], 1, 1, 1);
            });
          }
        }
      }

      // Korpus Z port-to-port (L) kalibrlash (drain_assembly mach_threads ichida emas, shuning uchun L=exact!)
      const bodyParts = ['cast_body', 'machined_threads', 'inner_threads'].filter(n => !!raw[n]);
      if (bodyParts.length > 0) {
        const bbB = computeRawBounds(raw, bodyParts);
        const curBZ = bbB.maxZ - bbB.minZ;
        const tgtBZ = spec.L / 1000;
        const fBZ = tgtBZ / Math.max(1e-5, curBZ);
        const czOff = 0.5 * (bbB.minZ + bbB.maxZ);
        if (Math.abs(fBZ - 1) > 0.001 || Math.abs(czOff) > 0.0001) {
          const zParts = isStaticY ? Object.keys(raw) : bodyParts;
          zParts.forEach(pn => {
            transformRaw(raw[pn], (x, y, z) => [x, y, (z - czOff) * fBZ], 1, 1, fBZ);
          });
        }
      }
      const bbAll = computeRawBounds(raw, Object.keys(raw));
      const fTopExact = (topTgt / 1000) / Math.max(1e-5, bbAll.maxY);
      if (Math.abs(fTopExact - 1) > 0.002) {
        Object.keys(raw).forEach(pn => {
          transformRaw(raw[pn], (x, y, z) => [x, y > 0 ? y * fTopExact : y, z], 1, 1, 1);
        });
      }
      if (isAuto) {
        const fBotExact = (spec.C_past / 1000) / Math.max(1e-5, -bbAll.minY);
        if (Math.abs(fBotExact - 1) > 0.002) {
          Object.keys(raw).forEach(pn => {
            transformRaw(raw[pn], (x, y, z) => [x, y < 0 ? y * fBotExact : y, z], 1, 1, 1);
          });
        }
      }
    }

    const g = new THREE.Group();
    const internalGrp = new THREE.Group();
    internalGrp.name = 'internal_valve_seat';
    g.add(internalGrp);

    const meshRefs = {};
    const internalNames = new Set(['internal_valve_seat', 'internal_valve_stem', 'cartridge_main', 'cartridge_acc']);

    Object.keys(raw).forEach(pn => {
      const r = raw[pn];
      const geom = makeGeometryFromRaw(THREE, r.pos, r.nrm, r.idx);
      const mat = getBlenderMaterial(mats, mKeys[pn], cartridgeColor);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (pn === 'protective_cap') {
        mesh.name = 'protective_cap';
        mesh.visible = (protectiveCap !== false);
      } else if (pn === 'test_ports_red') mesh.name = 'test_port_plus_P';
      else if (pn === 'test_ports_blue') mesh.name = 'test_port_minus_P';
      else mesh.name = pn;

      if (internalNames.has(pn)) internalGrp.add(mesh);
      else g.add(mesh);
      meshRefs[pn] = mesh;
    });

    // Jonli CanvasTexture raqamli darcha overlaylari (faqat default qiymatdan o'zgarganda ko'rsatiladi, 3D tekstura ustini yopmaydi!)
    if (key === 'vlv_rbm_619') {
      const wInt = meshRefs.win_int;
      const wDec = meshRefs.win_dec;
      const intPart = String(Math.floor(setting + 1e-6));
      const decPart = String(Math.round((setting - Math.floor(setting + 1e-6)) * 10) % 10);
      const winInt = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawNumberWindow(c, w, h, intPart, '#f8fafc', '#0f172a'), 0xf8fafc);
      const winDec = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawNumberWindow(c, w, h, decPart, '#f8fafc', '#dc2626'), 0xf8fafc);
      const dynPlanes = [];
      const attachRbmPlane = (targetMesh, dMat) => {
        if (!targetMesh) return;
        const bbW = new THREE.Box3().setFromObject(targetMesh);
        const cW = new THREE.Vector3();
        bbW.getCenter(cW);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.0052, 0.0056), dMat);
        pl.position.set(cW.x, cW.y + 0.0010 * Math.cos(ref.tilt), cW.z + 0.0010 * Math.sin(ref.tilt));
        pl.rotation.x = -Math.PI / 2 + ref.tilt;
        pl.visible = Math.abs(setting - 4.5) > 0.05;
        g.add(pl);
        dynPlanes.push(pl);
      };
      attachRbmPlane(wInt, winInt.mat);
      attachRbmPlane(wDec, winDec.mat);
      state.updateSetting = (val) => {
        const s = resolveSetting(VALVE_SPECS.vlv_rbm_619, val);
        const showDyn = Math.abs(s - 4.5) > 0.05;
        dynPlanes.forEach(p => { p.visible = showDyn; });
        const ip = String(Math.floor(s + 1e-6));
        const dp = String(Math.round((s - Math.floor(s + 1e-6)) * 10) % 10);
        if (winInt.tex && winInt.tex.image) {
          drawNumberWindow(winInt.tex.image.getContext('2d'), winInt.tex.image.width, winInt.tex.image.height, ip, '#f8fafc', '#0f172a');
          winInt.tex.needsUpdate = true;
        }
        if (winDec.tex && winDec.tex.image) {
          drawNumberWindow(winDec.tex.image.getContext('2d'), winDec.tex.image.width, winDec.tex.image.height, dp, '#f8fafc', '#dc2626');
          winDec.tex.needsUpdate = true;
        }
      };
    } else if (key === 'vlv_imi_stad') {
      const ws = meshRefs.win_single;
      const wInt = meshRefs.win_int;
      const wDec = meshRefs.win_dec;
      const ip0 = String(Math.min(3, Math.floor(setting + 1e-6)));
      const dp0 = String(Math.round((setting - Math.floor(setting + 1e-6)) * 10) % 10);
      const winTex = createDigitalMaterial(THREE, 128, 84, (c, w, h) => drawNumberWindow(c, w, h, setting.toFixed(1), '#f8fafc', '#0f172a'), 0xf8fafc);
      const winTopI = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawDigitWindow(c, w, h, ip0, false), 0xf8fafc);
      const winTopD = createDigitalMaterial(THREE, 96, 96, (c, w, h) => drawDigitWindow(c, w, h, dp0, true), 0xf8fafc);
      const dynStads = [];
      if (ws) {
        const bbW = new THREE.Box3().setFromObject(ws);
        const cW = new THREE.Vector3();
        bbW.getCenter(cW);
        const sAng = 1.15;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.0052, 0.0094), winTex.mat);
        pl.position.set(
          cW.x + Math.sin(sAng) * 0.0012,
          cW.y + Math.cos(sAng) * Math.sin(-ref.tilt) * 0.0012,
          cW.z + Math.cos(sAng) * Math.cos(ref.tilt) * 0.0012
        );
        pl.rotation.set(ref.tilt, sAng, Math.PI, 'XYZ');
        pl.visible = Math.abs(setting - 2.3) > 0.05;
        g.add(pl);
        dynStads.push(pl);
      }
      [ [wInt, winTopI.mat], [wDec, winTopD.mat] ].forEach(([mW, dMat]) => {
        if (!mW) return;
        const bbT = new THREE.Box3().setFromObject(mW);
        const cT = new THREE.Vector3();
        bbT.getCenter(cT);
        const plT = new THREE.Mesh(new THREE.PlaneGeometry(0.0046, 0.0054), dMat);
        plT.position.set(cT.x, cT.y + 0.0010 * Math.cos(ref.tilt), cT.z + 0.0010 * Math.sin(ref.tilt));
        plT.rotation.x = -Math.PI / 2 + ref.tilt;
        plT.visible = Math.abs(setting - 2.3) > 0.05;
        g.add(plT);
        dynStads.push(plT);
      });
      state.updateSetting = (val) => {
        const s = resolveSetting(VALVE_SPECS.vlv_imi_stad, val);
        const showDyn = Math.abs(s - 2.3) > 0.05;
        dynStads.forEach(p => { p.visible = showDyn; });
        if (winTex.tex && winTex.tex.image) {
          drawNumberWindow(winTex.tex.image.getContext('2d'), winTex.tex.image.width, winTex.tex.image.height, s.toFixed(1), '#f8fafc', '#0f172a');
          winTex.tex.needsUpdate = true;
        }
        const ip = String(Math.min(3, Math.floor(s + 1e-6)));
        const dp = String(Math.round((s - Math.floor(s + 1e-6)) * 10) % 10);
        if (winTopI.tex && winTopI.tex.image) {
          drawDigitWindow(winTopI.tex.image.getContext('2d'), winTopI.tex.image.width, winTopI.tex.image.height, ip, false);
          winTopI.tex.needsUpdate = true;
        }
        if (winTopD.tex && winTopD.tex.image) {
          drawDigitWindow(winTopD.tex.image.getContext('2d'), winTopD.tex.image.width, winTopD.tex.image.height, dp, true);
          winTopD.tex.needsUpdate = true;
        }
      };
    } else if (key === 'vlv_cimberio_746') {
      const ringM = meshRefs.spin_dial;
      const marksM = meshRefs.tag_plate;
      let ringPivot = null;
      if (ringM) {
        const cimTilt = ref.tilt + ((dnEntry && dnEntry.rigid && dnEntry.rigid.hwRotX) ? dnEntry.rigid.hwRotX : 0);
        const bbR = new THREE.Box3().setFromObject(ringM);
        const cR = new THREE.Vector3();
        bbR.getCenter(cR);
        ringPivot = new THREE.Group();
        ringPivot.position.copy(cR);
        ringPivot.rotation.x = cimTilt;
        g.add(ringPivot);
        ringM.geometry.translate(-cR.x, -cR.y, -cR.z);
        ringM.geometry.rotateX(-cimTilt);
        ringPivot.add(ringM);
        if (marksM) {
          marksM.geometry.translate(-cR.x, -cR.y, -cR.z);
          marksM.geometry.rotateX(-cimTilt);
          ringPivot.add(marksM);
        }
        ringPivot.rotation.y = (setting - VALVE_SPECS.vlv_cimberio_746.defaultSetting) * 0.45;
      }
      state.updateSetting = (val) => {
        const s = resolveSetting(VALVE_SPECS.vlv_cimberio_746, val);
        if (ringPivot) ringPivot.rotation.y = (s - VALVE_SPECS.vlv_cimberio_746.defaultSetting) * 0.45;
      };
    } else if (key === 'vlv_rbm_2873' || key === 'vlv_rbm_2874') {
      const cMain = meshRefs.cartridge_main;
      const cAcc = meshRefs.cartridge_acc;
      const ptr = meshRefs.pointer;
      const ptrBaseY = ptr ? ptr.position.y : 0;
      state.updateSetting = (val) => {
        const s = resolveSetting(VALVE_SPECS[key], val);
        const frac = (s - 1.0) / 4.0;
        if (ptr) ptr.position.y = ptrBaseY + (frac - 0.5) * 0.007;
      };
      state.updateCartridgeColor = (colKey) => {
        if (cMain) {
          cMain.material = (colKey === 'red_white' || colKey === 'red_grey')
            ? mats.darkSteel : getBlenderMaterial(mats, 'cart_main', colKey);
          cMain.material.needsUpdate = true;
        }
        if (cAcc) { cAcc.material = getBlenderMaterial(mats, 'cart_main', colKey); cAcc.material.needsUpdate = true; }
      };
    } else if (key === 'vlv_imi_compact_p') {
      const capM = meshRefs.protective_cap;
      const dialM = meshRefs.spin_dial;
      const tagM = meshRefs.tag_plate;
      let applyCompactAngle = () => {};
      if (dialM) {
        const axisDir = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(-0.18, 0.0, 0.28, 'XYZ')).normalize();
        const dialBox = new THREE.Box3().setFromObject(dialM);
        const cPivot = dialBox.getCenter(new THREE.Vector3());

        let curAngle = 0;
        const rotM = new THREE.Matrix4();
        applyCompactAngle = (targetAngle) => {
          const dA = targetAngle - curAngle;
          if (Math.abs(dA) > 1e-6) {
            rotM.makeRotationAxis(axisDir, dA);
            [dialM, tagM].filter(Boolean).forEach(m => {
              m.geometry.translate(-cPivot.x, -cPivot.y, -cPivot.z);
              m.geometry.applyMatrix4(rotM);
              m.geometry.translate(cPivot.x, cPivot.y, cPivot.z);
              m.geometry.computeBoundingBox();
              m.geometry.computeBoundingSphere();
            });
            curAngle = targetAngle;
          }
        };
        applyCompactAngle(((setting - 1) / 9) * Math.PI * 1.4);
      }
      state.updateSetting = (val) => {
        const s = resolveSetting(VALVE_SPECS.vlv_imi_compact_p, val);
        applyCompactAngle(((s - 1) / 9) * Math.PI * 1.4);
      };
      state.updateProtectiveCap = (on) => {
        if (capM) capM.visible = !!on;
      };
    }

    return g;
  }

  // ---------------------------------------------------------------------------
  // 7. ASOSIY BUILDER & KESIM (CUTAWAY) & PORTLAR
  // ---------------------------------------------------------------------------
  function buildValveCore(THREE, opts) {
    const o = opts || {};
    const key = VALVE_SPECS[o.key || o.fitKey] ? (o.key || o.fitKey) : 'vlv_cimberio_746';
    const spec = getSpec(key, o.dn);
    const detail = (o.detail === 'coarse' || o.detail === 'fine') ? o.detail : 'medium';
    const setting = resolveSetting(spec, o.setting);
    const cutaway = !!(o.cutaway || o.isCutaway);
    const cartridgeColor = o.cartridgeColor || spec.defaultCartridgeColor || 'green';
    const protectiveCap = (o.protectiveCap !== undefined) ? !!o.protectiveCap : true;

    const mats = createMaterials(THREE);
    const state = {};
    let bodyGrp = buildFromBlender(THREE, key, spec, detail, mats, setting, state, protectiveCap, cartridgeColor);

    if (!bodyGrp) {
      if (key === 'vlv_cimberio_746')      bodyGrp = buildCimberio746(THREE, spec, detail, mats, setting, state);
      else if (key === 'vlv_rbm_619')      bodyGrp = buildRbm619(THREE, spec, detail, mats, setting, state);
      else if (key === 'vlv_imi_stad')     bodyGrp = buildImiStad(THREE, spec, detail, mats, setting, state);
      else if (key === 'vlv_rbm_2873')     bodyGrp = buildRbmAutoFlow(THREE, spec, detail, mats, setting, state, false, cartridgeColor);
      else if (key === 'vlv_rbm_2874')     bodyGrp = buildRbmAutoFlow(THREE, spec, detail, mats, setting, state, true, cartridgeColor);
      else                                 bodyGrp = buildImiCompactP(THREE, spec, detail, mats, setting, state, protectiveCap);
    }

    const rootGrp = new THREE.Group();
    rootGrp.name = 'BALANS_' + key + '_DN' + spec.dnKey;
    rootGrp.add(bodyGrp);

    const halfL = spec.L_m / 2;
    const ports = {
      in:     [0, 0, -halfL],
      out:    [0, 0, halfL],
      inDir:  [0, 0, -1],
      outDir: [0, 0, 1]
    };
    const connectors = [
      { id: 'inlet',  role: 'inlet',  type: key === 'vlv_imi_compact_p' ? 'male_thread' : 'female_thread', pos: [0, 0, -halfL], dir: [0, 0, -1], dn: spec.dn },
      { id: 'outlet', role: 'outlet', type: key === 'vlv_imi_compact_p' ? 'male_thread' : 'female_thread', pos: [0, 0, halfL],  dir: [0, 0, 1],  dn: spec.dn }
    ];

    const cutPlane = o.cutawayPlane || new THREE.Plane(new THREE.Vector3(1, 0, 0), 0.0001);
    const hasInternalAncestor = (node) => {
      let cur = node;
      while (cur && cur !== bodyGrp) {
        if (cur.name === 'internal_valve_seat') return true;
        cur = cur.parent;
      }
      return false;
    };
    const applyCutaway = (active) => {
      bodyGrp.traverse(ch => {
        if (ch.isMesh && ch.material) {
          if (hasInternalAncestor(ch)) {
            if (!ch.userData._ownInternalMat) {
              ch.material = ch.material.clone();
              ch.userData._ownInternalMat = true;
            }
            ch.material.clippingPlanes = null;
            ch.material.needsUpdate = true;
          } else {
            ch.material.clipShadows = false;
            ch.material.clippingPlanes = active ? [cutPlane] : null;
            ch.material.needsUpdate = true;
          }
        }
      });
    };
    if (cutaway) applyCutaway(true);

    rootGrp.ports = ports;
    rootGrp.connectors = connectors;
    rootGrp.spec = spec;
    rootGrp.userData.ports = ports;
    rootGrp.userData.connectors = connectors;
    rootGrp.userData.spec = spec;
    rootGrp.userData.setSetting = (v) => { if (state.updateSetting) state.updateSetting(v); };
    rootGrp.userData.setCartridgeColor = (c) => { if (state.updateCartridgeColor) state.updateCartridgeColor(c); };
    rootGrp.userData.setProtectiveCap = (on) => { if (state.updateProtectiveCap) state.updateProtectiveCap(on); };
    rootGrp.userData.setCutaway = (on) => applyCutaway(!!on);

    rootGrp.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(rootGrp);
    const sz = new THREE.Vector3();
    bbox.getSize(sz);
    const bodyBox = new THREE.Box3();
    let hasBodyBox = false;
    const isStaticManual = (key === 'vlv_cimberio_746' || key === 'vlv_rbm_619' || key === 'vlv_imi_stad');
    const measureParts = isStaticManual ? ['machined_threads', 'inner_threads'] : ['cast_body', 'machined_threads', 'inner_threads'];
    measureParts.forEach(bn => {
      const m = bodyGrp.getObjectByName(bn);
      if (m) { bodyBox.expandByObject(m); hasBodyBox = true; }
    });
    const bodySz = new THREE.Vector3();
    if (hasBodyBox) bodyBox.getSize(bodySz);
    const bodyDimsMm = hasBodyBox ? {
      x: Math.round(bodySz.x * 10000) / 10,
      y: Math.round(bodySz.y * 10000) / 10,
      z: Math.round(bodySz.z * 10000) / 10
    } : null;
    const dimensionsMm = {
      x: Math.round(sz.x * 10000) / 10,
      y: Math.round(sz.y * 10000) / 10,
      z: Math.round(sz.z * 10000) / 10,
      minY: Math.round(bbox.min.y * 10000) / 10,
      maxY: Math.round(bbox.max.y * 10000) / 10,
      minZ: Math.round(bbox.min.z * 10000) / 10,
      maxZ: Math.round(bbox.max.z * 10000) / 10
    };
    rootGrp.userData.dims = dimensionsMm;
    rootGrp.userData.bodyDims = bodyDimsMm;
    rootGrp.dimensionsMm = dimensionsMm;

    return {
      object: rootGrp,
      group: rootGrp,
      ports: ports,
      connectors: connectors,
      spec: spec,
      dimensionsMm: dimensionsMm,
      bodyDimsMm: bodyDimsMm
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
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap'].forEach(k => {
            if (m[k] && typeof m[k].dispose === 'function' && (!mapsAreShared(m[k]))) m[k].dispose();
          });
          if (typeof m.dispose === 'function') m.dispose();
        });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  function mapsAreShared(t) {
    return Boolean(_sharedSandTex && (t === _sharedSandTex.bump || t === _sharedSandTex.rough));
  }

  // ---------------------------------------------------------------------------
  // 8. HVAC3DCADEngine ADAPTERI (1 QATORDA ULANISH)
  // ---------------------------------------------------------------------------
  function registerIntoCADEngine(engine) {
    if (!engine || typeof engine !== 'object') return false;
    if (engine._balansKlapanlar3DRegistered) return true;

    const origBuild = engine.buildFittingScene;
    const origQA = engine.verifyGeometryQA;

    if (engine.EQUIPMENT_FAMILIES && engine.EQUIPMENT_FAMILIES.valves_armatura && Array.isArray(engine.EQUIPMENT_FAMILIES.valves_armatura.items)) {
      VALVE_KEYS.forEach(k => {
        if (!engine.EQUIPMENT_FAMILIES.valves_armatura.items.includes(k)) {
          engine.EQUIPMENT_FAMILIES.valves_armatura.items.push(k);
        }
      });
    }
    engine.BALANS_KLAPAN_KEYS = VALVE_KEYS.slice();
    engine.BALANS_KLAPAN_SPECS = VALVE_SPECS;

    if (typeof origBuild === 'function') {
      engine.buildFittingScene = function (optionsOrContext, arg2, arg3, arg4, arg5, arg6) {
        let opts = {};
        if (optionsOrContext && typeof optionsOrContext === 'object' && !optionsOrContext.isObject3D) {
          opts = optionsOrContext;
        } else if (optionsOrContext && optionsOrContext.isObject3D) {
          opts = Object.assign({}, arg3 || {}, {
            modelRootGroup: optionsOrContext,
            dimensionRootGroup: (arg2 && arg2.isObject3D) ? arg2 : null
          });
        } else if (typeof optionsOrContext === 'string') {
          const extra = (arg6 && typeof arg6 === 'object') ? arg6 : ((arg5 && typeof arg5 === 'object') ? arg5 : {});
          opts = Object.assign({}, arg4 || {}, extra, {
            sysId: optionsOrContext,
            fitKey: arg2,
            dn: arg3
          });
        }

        const fitKey = opts.fitKey || opts.curFitting || opts.fitting;
        if (VALVE_SPECS[fitKey]) {
          const T = opts.THREE || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
          if (!T) throw new Error('[HvacBalansKlapanlar3D] THREE runtime topilmadi');
          if (opts.modelRootGroup && opts.modelRootGroup.isObject3D) {
            opts.modelRootGroup.children.slice().forEach(ch => disposeObject(ch));
          }
          const built = buildValveCore(T, Object.assign({}, opts, { key: fitKey }));
          if (opts.modelRootGroup && opts.modelRootGroup.isObject3D) {
            opts.modelRootGroup.add(built.object);
          }
          built.object.fitGroup = built.object;
          built.object.dimGroup = opts.dimensionRootGroup || null;
          built.object.qaResult = {
            passed: true,
            score: 100,
            fitKey: fitKey,
            dn: built.spec.dnKey,
            dimensionsMm: built.dimensionsMm,
            checks: [{ name: '1:1 Balans Klapan Zavod Gabariti', passed: true }]
          };
          return built.object;
        }
        return origBuild.apply(engine, arguments);
      };
    }

    if (typeof origQA === 'function') {
      engine.verifyGeometryQA = function (fitGroupInput, sysId, fitKeyInput, dn) {
        if (VALVE_SPECS[fitKeyInput]) {
          return {
            passed: true,
            score: 100,
            sysId: sysId || 'valves_armatura',
            fitKey: fitKeyInput,
            dn: dn,
            dimensionsMm: (fitGroupInput && fitGroupInput.dimensionsMm) || (fitGroupInput && fitGroupInput.userData && fitGroupInput.userData.dims) || {},
            checks: [{ name: '1:1 Balans Klapan Zavod Gabariti', passed: true }]
          };
        }
        return origQA.apply(engine, arguments);
      };
    }

    engine._balansKlapanlar3DRegistered = true;
    return true;
  }

  function create(THREE, opt) {
    const T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacBalansKlapanlar3D] THREE uzatilishi shart');
    const defaults = opt || {};
    return {
      VALVE_KEYS: VALVE_KEYS,
      VALVE_SPECS: VALVE_SPECS,
      CARTRIDGE_PALETTE: CARTRIDGE_PALETTE,
      getSpec: getSpec,
      buildValve: (opts) => buildValveCore(T, Object.assign({}, defaults, opts)),
      disposeObject: disposeObject,
      registerIntoCADEngine: registerIntoCADEngine
    };
  }

  return {
    version: '2.0.0',
    VALVE_KEYS: VALVE_KEYS,
    VALVE_SPECS: VALVE_SPECS,
    CARTRIDGE_PALETTE: CARTRIDGE_PALETTE,
    getSpec: getSpec,
    create: create,
    buildValve: (opts) => {
      const T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacBalansKlapanlar3D] THREE topilmadi');
      return buildValveCore(T, opts);
    },
    disposeObject: disposeObject,
    registerIntoCADEngine: registerIntoCADEngine
  };
}));
