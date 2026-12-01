/**
 * ============================================================================
 * HVAC PRO — 6 ta Balanslash Klapani Rasmiy Zavod Pasport Gidravlika Moduli
 * Fayl: lod400/balans-gidravlika.js (UMD: Node + Brauzer + Maket)
 * ============================================================================
 * Rasmiy zavod pasportlari asosida (HERZ 4017M ilovaning o'zida mavjud):
 *   1. cimberio_746   — Cimberio Cim 746 (cim_746_it.pdf + TDS-746 nomogrammalari)
 *   2. rbm_619        — RBM Balanflow 619 (CT0619.0_03, 4-bet Kv jadvali)
 *   3. imi_stad       — IMI TA STAD PN25 (ta_stad_pn25.pdf, 3-4-bet Kv jadvali)
 *   4. rbm_2873       — RBM AutoFlow 2873 (CT2873.0_01, 4 kartrij, shtutsersiz)
 *   5. rbm_2874       — RBM AutoFlow 2874 (CT2873.0_01, 4 kartrij, P/T shtutserli)
 *   6. imi_compact_p  — IMI TA-COMPACT-P PIBCV (ta_compact_p.pdf, 4-bet qmax)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacBalansGidravlika = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BAR_PER_M = 0.0980665;
  const KPA_PER_M = 9.80665;

  const TRUBA_KLAPAN_DN = Object.freeze({
    '20×3.4': 15, '25×4.2': 20, '32×5.4': 25, '40×6.7': 32, '50×8.4': 40, '63×10.5': 50, '75×12.5': 50, '90×15': 50,
    '16×2': 15, '18×2': 15, '20×2': 15, '26×3': 20, '32×3': 25, '40×3.5': 32,
    '12×1.2': 15, '15×1.0/1.2': 15, '18×1.0/1.2': 15, '22×1.2/1.5': 20, '28×1.2/1.5': 25, '35×1.5': 32, '42×1.5': 40, '54×1.5': 50, '76×2': 50, '89×2': 50, '108×2': 50,
    '15': 15, '20': 20, '25': 25, '32': 32, '40': 40, '50': 50, '65': 50, '80': 50
  });

  function trubaKlapanDn(trubaDn) {
    if (!trubaDn) return 0;
    const s = String(trubaDn).trim();
    if (TRUBA_KLAPAN_DN[s]) return TRUBA_KLAPAN_DN[s];
    const td = parseFloat(s);
    if (!(td > 0)) return 0;
    return td <= 18 ? 15 : (td <= 23 ? 20 : (td <= 29 ? 25 : (td <= 36 ? 32 : (td <= 45 ? 40 : 50))));
  }

  // 1) Cimberio Cim 746 — official ISO 228 Kvs (cim_746_it.pdf) + TDS-746 turn curves [kv, turns]
  const CIM_746 = [
    { id: '15', dn: '15', bore: 14, kvs: 2.00,  kvsOrifice: 2.3,  g: [[0.42, 0.3], [0.78, 0.5], [1.34, 1.0], [1.62, 1.5], [1.72, 2.0], [2.00, 4.0]] },
    { id: '20', dn: '20', bore: 19, kvs: 3.88,  kvsOrifice: 5.3,  g: [[0.47, 0.3], [0.77, 0.5], [1.42, 1.0], [1.97, 1.5], [2.65, 2.0], [3.15, 3.0], [3.88, 4.0]] },
    { id: '25', dn: '25', bore: 24, kvs: 7.28,  kvsOrifice: 9.2,  g: [[0.84, 0.3], [1.28, 0.5], [2.28, 1.0], [4.28, 2.0], [6.03, 3.0], [7.28, 4.0]] },
    { id: '32', dn: '32', bore: 31, kvs: 13.39, kvsOrifice: 19.0, g: [[1.32, 0.3], [2.06, 0.5], [3.85, 1.0], [5.60, 1.5], [7.26, 2.0], [11.02, 3.0], [13.39, 4.0]] },
    { id: '40', dn: '40', bore: 38, kvs: 18.60, kvsOrifice: 22.1, g: [[3.01, 0.3], [4.08, 0.5], [6.82, 1.0], [9.45, 1.5], [11.60, 2.0], [15.38, 3.0], [18.60, 4.0]] },
    { id: '50', dn: '50', bore: 48, kvs: 30.10, kvsOrifice: 42.3, g: [[3.83, 0.3], [5.93, 0.5], [11.14, 1.0], [14.85, 1.5], [18.87, 2.0], [25.54, 3.0], [30.10, 4.0]] }
  ];

  // 3) RBM Balanflow 619 — exact CT0619.0_03 p.4 Kv table [kv, turns]
  const RBM_619 = [
    { id: '10', dn: '10', bore: 10, kvs: 2.35,  g: [[0.21,0.5],[0.30,1.0],[0.38,1.5],[0.47,2.0],[0.52,2.5],[0.64,3.0],[0.74,3.5],[0.99,4.0],[1.10,4.5],[1.35,5.0],[1.45,5.5],[1.65,6.0],[1.75,6.5],[2.08,7.0],[2.12,7.5],[2.25,8.0],[2.35,8.5]] },
    { id: '15', dn: '15', bore: 14, kvs: 3.35,  g: [[0.20,0.5],[0.30,1.0],[0.38,1.5],[0.49,2.0],[0.58,2.5],[0.69,3.0],[0.86,3.5],[1.11,4.0],[1.32,4.5],[1.55,5.0],[1.75,5.5],[2.00,6.0],[2.32,6.5],[2.69,7.0],[3.06,7.5],[3.35,8.0]] },
    { id: '20', dn: '20', bore: 19, kvs: 4.00,  g: [[0.14,0.5],[0.28,1.0],[0.38,1.5],[0.48,2.0],[0.56,2.5],[0.82,3.0],[1.12,3.5],[1.42,4.0],[1.62,4.5],[1.85,5.0],[2.12,5.5],[2.48,6.0],[2.78,6.5],[3.18,7.0],[3.50,7.5],[3.80,8.0],[4.00,8.5]] },
    { id: '25', dn: '25', bore: 24, kvs: 11.20, g: [[0.32,0.5],[0.52,1.0],[0.72,1.5],[0.92,2.0],[1.10,2.5],[1.30,3.0],[1.48,3.5],[1.67,4.0],[1.85,4.5],[2.08,5.0],[2.50,5.5],[3.00,6.0],[3.70,6.5],[4.45,7.0],[5.35,7.5],[6.30,8.0],[7.40,8.5],[8.40,9.0],[9.40,9.5],[10.20,10.0],[11.20,10.5]] },
    { id: '32', dn: '32', bore: 31, kvs: 13.40, g: [[0.42,0.5],[0.61,1.0],[0.82,1.5],[1.00,2.0],[1.20,2.5],[1.38,3.0],[1.52,3.5],[1.70,4.0],[1.90,4.5],[2.10,5.0],[2.62,5.5],[3.32,6.0],[4.00,6.5],[4.80,7.0],[5.82,7.5],[6.98,8.0],[7.98,8.5],[8.90,9.0],[10.00,9.5],[10.98,10.0],[12.00,10.5],[12.60,11.0],[13.40,11.5]] },
    { id: '40', dn: '40', bore: 37, kvs: 19.00, g: [[0.66,0.5],[1.16,1.0],[1.50,1.5],[1.80,2.0],[2.10,2.5],[2.35,3.0],[2.65,3.5],[3.00,4.0],[3.80,4.5],[5.20,5.0],[6.80,5.5],[8.40,6.0],[10.20,6.5],[11.40,7.0],[12.50,7.5],[13.50,8.0],[15.00,8.5],[16.00,9.0],[17.00,9.5],[18.00,10.0],[19.00,10.5]] },
    { id: '50', dn: '50', bore: 47, kvs: 28.40, g: [[0.90,0.5],[1.55,1.0],[1.95,1.5],[2.35,2.0],[2.75,2.5],[3.45,3.0],[4.50,3.5],[6.20,4.0],[7.60,4.5],[9.00,5.0],[10.60,5.5],[12.20,6.0],[14.00,6.5],[15.90,7.0],[17.50,7.5],[19.00,8.0],[20.60,8.5],[22.40,9.0],[23.70,9.5],[25.00,10.0],[26.25,10.5],[27.30,11.0],[28.40,11.5]] }
  ];

  // 4) IMI TA STAD PN25 — exact ta_stad_pn25.pdf p.3 Kv table [kv, turns]
  const IMI_STAD = [
    { id: '10', dn: '10', bore: 10, kvs: 1.36, g: [[0.091,1.0],[0.134,1.5],[0.264,2.0],[0.461,2.5],[0.799,3.0],[1.22,3.5],[1.36,4.0]] },
    { id: '15', dn: '15', bore: 14, kvs: 2.56, g: [[0.136,0.5],[0.226,1.0],[0.347,1.5],[0.618,2.0],[0.931,2.5],[1.46,3.0],[2.07,3.5],[2.56,4.0]] },
    { id: '20', dn: '20', bore: 19, kvs: 5.39, g: [[0.533,0.5],[0.781,1.0],[1.22,1.5],[1.95,2.0],[2.71,2.5],[3.71,3.0],[4.51,3.5],[5.39,4.0]] },
    { id: '25', dn: '25', bore: 24, kvs: 8.59, g: [[0.599,0.5],[1.03,1.0],[2.13,1.5],[3.64,2.0],[5.26,2.5],[6.65,3.0],[7.79,3.5],[8.59,4.0]] },
    { id: '32', dn: '32', bore: 31, kvs: 14.2, g: [[1.19,0.5],[2.09,1.0],[3.36,1.5],[5.22,2.0],[7.77,2.5],[9.82,3.0],[11.9,3.5],[14.2,4.0]] },
    { id: '40', dn: '40', bore: 37, kvs: 19.3, g: [[1.89,0.5],[3.40,1.0],[4.74,1.5],[6.25,2.0],[9.16,2.5],[12.8,3.0],[16.2,3.5],[19.3,4.0]] },
    { id: '50', dn: '50', bore: 47, kvs: 32.3, g: [[2.62,0.5],[4.10,1.0],[6.76,1.5],[11.4,2.0],[15.8,2.5],[21.5,3.0],[27.0,3.5],[32.3,4.0]] }
  ];

  // 5 & 6) RBM AutoFlow 2873 & 2874 — exact CT2873.0_01 p.3 41-step table (1.0 .. 5.0 step 0.1) in l/h
  const RBM_AUTO_CARTRIDGES = {
    black: {
      code: '8454.005', labelUz: 'Qora', dpMin: 17, dpMax: 210,
      q: [100,108,116,123,131,139,147,155,162,170,178,186,194,201,209,217,225,233,240,248,256,264,272,279,287,295,303,311,318,326,334,342,350,357,365,373,381,389,396,404,412]
    },
    green: {
      code: '8454.015', labelUz: 'Yashil', dpMin: 17, dpMax: 210,
      q: [157,168,180,191,202,214,225,236,247,259,270,281,293,304,315,327,338,349,360,372,383,394,406,417,428,440,451,462,473,485,496,507,519,530,541,553,564,575,586,598,609]
    },
    red_white: {
      code: '8454.025', labelUz: 'Qizil-oq', dpMin: 17, dpMax: 200,
      q: [275,293,310,326,343,360,377,393,410,426,443,459,475,491,507,523,539,554,569,584,599,614,628,642,655,669,682,695,707,719,731,742,753,764,774,784,793,802,810,818,825]
    },
    red_grey: {
      code: '8454.055', labelUz: 'Qizil-kulrang', dpMin: 30, dpMax: 400,
      q: [406,427,449,470,492,513,535,556,578,599,621,642,664,685,707,728,750,771,793,814,836,857,879,900,922,943,965,987,1010,1030,1050,1070,1090,1120,1140,1160,1180,1200,1220,1240,1270]
    }
  };
  const RBM_AUTO_SIZES = [
    { id: '15', dn: '15', bore: 14 },
    { id: '20', dn: '20', bore: 19 },
    { id: '25', dn: '25', bore: 24 }
  ];

  // 7) IMI TA-COMPACT-P PIBCV — exact ta_compact_p.pdf p.2 & p.4 qmax [l/h] at positions 1..10
  const IMI_COMPACT_P = [
    { id: '10',   dn: '10',   bore: 10, dpMin: 15, dpMax: 400, q: [21.5, 39.5, 54.0, 68.5, 80.0, 91.0, 99.0, 107, 113, 120] },
    { id: '15LF', dn: '15LF', bore: 12, dpMin: 15, dpMax: 400, q: [44.0, 71.0, 97.0, 123, 148, 170, 190, 210, 227, 245] },
    { id: '15',   dn: '15',   bore: 14, dpMin: 15, dpMax: 400, q: [88.0, 150, 200, 248, 295, 340, 380, 420, 450, 470] },
    { id: '20',   dn: '20',   bore: 18, dpMin: 15, dpMax: 400, q: [210, 335, 460, 575, 680, 780, 890, 990, 1080, 1150] },
    { id: '25',   dn: '25',   bore: 23, dpMin: 23, dpMax: 400, q: [370, 610, 830, 1050, 1270, 1490, 1720, 1870, 2050, 2150] },
    { id: '32',   dn: '32',   bore: 29, dpMin: 23, dpMax: 400, q: [800, 1220, 1620, 2060, 2450, 2790, 3080, 3350, 3550, 3700] }
  ];

  const MODELS = Object.freeze({
    cimberio_746:  { id: 'cimberio_746',  nom: 'Cimberio Cim 746',  full: 'Cimberio Cim 746',  tur: 'manual', fitKey: 'vlv_cimberio_746', maketKey: 'vlv_cimberio_746',  smetaNm: 'Balanslovchi kran Cimberio Cim 746', smetaPrefix: 'Balanslovchi kran Cimberio Cim 746', qzNm: 'Cimberio Cim 746', tab: CIM_746 },
    rbm_619:       { id: 'rbm_619',       nom: 'RBM Balanflow 619', full: 'RBM Balanflow 619', tur: 'manual', fitKey: 'vlv_rbm_619',      maketKey: 'vlv_rbm_619',       smetaNm: 'Balanslovchi kran RBM Balanflow 619', qzNm: 'RBM Balanflow 619', tab: RBM_619 },
    imi_stad:      { id: 'imi_stad',      nom: 'IMI TA STAD',       full: 'IMI TA STAD',       tur: 'manual', fitKey: 'vlv_imi_stad',     maketKey: 'vlv_imi_stad',      smetaNm: 'Balanslovchi kran IMI TA STAD',      qzNm: 'IMI TA STAD',      tab: IMI_STAD },
    rbm_2873:      { id: 'rbm_2873',      nom: 'RBM AutoFlow 2873', full: 'RBM AutoFlow 2873', tur: 'auto',   fitKey: 'vlv_rbm_2873',     maketKey: 'vlv_rbm_2873',      smetaNm: 'Balanslovchi kran RBM AutoFlow 2873', qzNm: 'RBM AutoFlow 2873', sizes: RBM_AUTO_SIZES },
    rbm_2874:      { id: 'rbm_2874',      nom: 'RBM AutoFlow 2874', full: 'RBM AutoFlow 2874', tur: 'auto',   fitKey: 'vlv_rbm_2874',     maketKey: 'vlv_rbm_2874',      smetaNm: 'Balanslovchi kran RBM AutoFlow 2874', qzNm: 'RBM AutoFlow 2874', sizes: RBM_AUTO_SIZES },
    imi_compact_p: { id: 'imi_compact_p', nom: 'IMI TA-COMPACT-P',  full: 'IMI TA-COMPACT-P',  tur: 'auto',   fitKey: 'vlv_imi_compact_p',maketKey: 'vlv_imi_compact_p', smetaNm: 'Balanslovchi kran IMI TA-COMPACT-P',  qzNm: 'IMI TA-COMPACT-P', tab: IMI_COMPACT_P }
  });

  const MODEL_KEYS = Object.freeze(Object.keys(MODELS));
  const MAKET_TO_MODEL = Object.freeze({
    vlv_cimberio_746: 'cimberio_746',
    vlv_rbm_619: 'rbm_619',
    vlv_imi_stad: 'imi_stad',
    vlv_rbm_2873: 'rbm_2873',
    vlv_rbm_2874: 'rbm_2874',
    vlv_imi_compact_p: 'imi_compact_p'
  });

  function resolveModelId(modOrMaket) {
    if (MODELS[modOrMaket]) return modOrMaket;
    if (MAKET_TO_MODEL[modOrMaket]) return MAKET_TO_MODEL[modOrMaket];
    return 'cimberio_746';
  }

  function calcVe(Qm3h, boreMm) {
    return (Qm3h / 3600) / (Math.PI / 4 * Math.pow(boreMm / 1000, 2));
  }

  function interpSetting(g, req) {
    if (!g || !g.length) return null;
    if (req < g[0][0] - 1e-9 || req > g[g.length - 1][0] + 1e-9) return null;
    if (req <= g[0][0]) return g[0][1];
    for (let i = 1; i < g.length; i++) {
      const [k0, h0] = g[i - 1];
      const [k1, h1] = g[i];
      if (req <= k1 + 1e-9) {
        const span = Math.max(1e-9, k1 - k0);
        const f = Math.max(0, Math.min(1, (req - k0) / span));
        return h0 + f * (h1 - h0);
      }
    }
    return g[g.length - 1][1];
  }

  function interpKv(g, setting) {
    if (!g || !g.length) return 0;
    if (setting <= g[0][1]) return g[0][0];
    if (setting >= g[g.length - 1][1]) return g[g.length - 1][0];
    for (let i = 1; i < g.length; i++) {
      const [k0, h0] = g[i - 1];
      const [k1, h1] = g[i];
      if (setting <= h1 + 1e-9) {
        const span = Math.max(1e-9, h1 - h0);
        const f = Math.max(0, Math.min(1, (setting - h0) / span));
        return k0 + f * (k1 - k0);
      }
    }
    return g[g.length - 1][0];
  }

  function calcStaticList(modelId, Hm, Qm3h, trubaDn) {
    const mod = MODELS[modelId];
    const dpb = Hm * BAR_PER_M;
    const req = (dpb > 0 && Qm3h > 0) ? Qm3h / Math.sqrt(dpb) : 0;
    if (!(req > 0)) return { mod: modelId, tur: 'manual', req: 0, dpKpa: Hm * KPA_PER_M, dpOk: false, list: [], note: '' };

    const out = [];
    for (let i = 0; i < mod.tab.length; i++) {
      const v = mod.tab[i];
      const rawH = interpSetting(v.g, req);
      if (rawH == null) continue;
      const hExact = Math.round(rawH * 100) / 100;
      const hVal = modelId === 'imi_stad' ? (Math.round(rawH * 10) / 10) : hExact;
      const ve = calcVe(Qm3h, v.bore);
      const kvAtSetting = interpKv(v.g, hVal);
      const kvAct = Math.max(1e-6, kvAtSetting);
      const dpActKpa = Math.pow(Qm3h / kvAct, 2) * 100;
      out.push({
        id: v.id,
        dn: v.dn,
        h: hVal,
        hExact: hExact,
        ve: ve,
        kvs: v.kvs,
        kvsOrifice: v.kvsOrifice || null,
        kv: kvAct,
        kvSetting: kvAtSetting,
        kvReq: req,
        dpActKpa: dpActKpa
      });
    }
    return {
      mod: modelId,
      tur: 'manual',
      req: req,
      dpKpa: Hm * KPA_PER_M,
      dpOk: out.length > 0,
      list: out,
      note: out.length ? '' : ('Kv_kerak = ' + req.toFixed(2) + ' m³/soat ushbu model jadvalidan tashqarida')
    };
  }

  function pickRbmCartridge(Qlph, dpKpa) {
    const order = ['black', 'green', 'red_white', 'red_grey'];
    const cands = [];
    for (const ck of order) {
      const c = RBM_AUTO_CARTRIDGES[ck];
      const qMin = c.q[0], qMax = c.q[c.q.length - 1];
      if (Qlph < qMin - 1e-6 || Qlph > qMax + 1e-6) continue;
      // Find interpolated turns 1.0 .. 5.0 (step 0.1)
      let turn = 1.0;
      for (let i = 1; i < c.q.length; i++) {
        if (Qlph <= c.q[i] + 1e-9) {
          const span = Math.max(1e-9, c.q[i] - c.q[i - 1]);
          const f = Math.max(0, Math.min(1, (Qlph - c.q[i - 1]) / span));
          turn = 1.0 + (i - 1) * 0.1 + f * 0.1;
          break;
        }
      }
      turn = Math.round(turn * 10) / 10;
      const dpOk = (dpKpa >= c.dpMin - 1e-6 && dpKpa <= c.dpMax + 1e-6);
      cands.push({
        cart: ck,
        cartLabel: c.labelUz,
        cartCode: c.code,
        turn: turn,
        dpMin: c.dpMin,
        dpMax: c.dpMax,
        dpOk: dpOk,
        score: (dpOk ? 0 : 100) + Math.abs(turn - 3.0)
      });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.score - b.score);
    return cands[0];
  }

  function calcRbmAutoList(modelId, Hm, Qm3h) {
    const dpKpa = Hm * KPA_PER_M;
    const req = (dpKpa > 0 && Qm3h > 0) ? Qm3h / Math.sqrt(Hm * BAR_PER_M) : 0;
    const Qlph = Qm3h * 1000;
    if (!(Qm3h > 0) || !(Hm > 0)) return { mod: modelId, tur: 'auto', req: 0, dpKpa: dpKpa, list: [], note: '' };
    const picked = pickRbmCartridge(Qlph, dpKpa);
    if (!picked) {
      return {
        mod: modelId, tur: 'auto', req: req, dpKpa: dpKpa, list: [], dpOk: false,
        note: 'RBM AutoFlow diapazoni: 100…1270 l/soat'
      };
    }
    const out = RBM_AUTO_SIZES.map(v => ({
      id: v.id,
      dn: v.dn,
      h: picked.turn,
      ve: calcVe(Qm3h, v.bore),
      cart: picked.cart,
      cartLabel: picked.cartLabel,
      cartCode: picked.cartCode,
      dpMin: picked.dpMin,
      dpMax: picked.dpMax,
      dpOk: picked.dpOk,
      qlph: Qlph
    }));
    let note = '';
    if (!picked.dpOk) {
      note = dpKpa < picked.dpMin
        ? ('ΔP = ' + dpKpa.toFixed(1) + ' kPa < ΔP_min (' + picked.dpMin + ' kPa)')
        : ('ΔP = ' + dpKpa.toFixed(1) + ' kPa > ΔP_max (' + picked.dpMax + ' kPa)');
    }
    return {
      mod: modelId, tur: 'auto', req: req, dpKpa: dpKpa,
      dpOk: picked.dpOk, dpMin: picked.dpMin, dpMax: picked.dpMax,
      cart: picked.cart, cartLabel: picked.cartLabel, list: out, note: note
    };
  }

  function calcCompactPList(Hm, Qm3h) {
    const dpKpa = Hm * KPA_PER_M;
    const req = (dpKpa > 0 && Qm3h > 0) ? Qm3h / Math.sqrt(Hm * BAR_PER_M) : 0;
    const Qlph = Qm3h * 1000;
    if (!(Qm3h > 0) || !(Hm > 0)) return { mod: 'imi_compact_p', tur: 'auto', req: 0, dpKpa: dpKpa, list: [], note: '' };
    const out = [];
    for (let i = 0; i < IMI_COMPACT_P.length; i++) {
      const v = IMI_COMPACT_P[i];
      const qMin = v.q[0], qMax = v.q[v.q.length - 1];
      if (Qlph < qMin - 1e-6 || Qlph > qMax + 1e-6) continue;
      let pos = 1.0;
      for (let j = 1; j < v.q.length; j++) {
        if (Qlph <= v.q[j] + 1e-9) {
          const span = Math.max(1e-9, v.q[j] - v.q[j - 1]);
          const f = Math.max(0, Math.min(1, (Qlph - v.q[j - 1]) / span));
          pos = j + f;
          break;
        }
      }
      pos = Math.round(pos * 10) / 10;
      const dpOk = (dpKpa >= v.dpMin - 1e-6 && dpKpa <= v.dpMax + 1e-6);
      out.push({
        id: v.id,
        dn: v.dn,
        h: pos,
        ve: calcVe(Qm3h, v.bore),
        dpMin: v.dpMin,
        dpMax: v.dpMax,
        dpOk: dpOk,
        qMax: qMax,
        qlph: Qlph
      });
    }
    let note = '';
    const allDpBad = out.length > 0 && out.every(x => !x.dpOk);
    if (!out.length) {
      note = 'TA-COMPACT-P diapazoni: 21.5…3700 l/soat';
    } else if (allDpBad) {
      const bad = out[0];
      note = dpKpa < bad.dpMin
        ? ('ΔP = ' + dpKpa.toFixed(1) + ' kPa < ΔP_min (' + bad.dpMin + ' kPa)')
        : ('ΔP = ' + dpKpa.toFixed(1) + ' kPa > ΔP_max (' + bad.dpMax + ' kPa)');
    }
    return {
      mod: 'imi_compact_p', tur: 'auto', req: req, dpKpa: dpKpa,
      dpOk: out.length ? out.some(x => x.dpOk) : false, list: out, note: note
    };
  }

  function balansListFor(modelId, Hm, Qm3h, trubaDn) {
    const id = resolveModelId(modelId);
    if (id === 'rbm_2873' || id === 'rbm_2874') return calcRbmAutoList(id, Hm, Qm3h);
    if (id === 'imi_compact_p') return calcCompactPList(Hm, Qm3h);
    return calcStaticList(id, Hm, Qm3h, trubaDn);
  }

  function balansAvtoDn(list, trubaDn) {
    if (!list || !list.length) return null;
    const okList = list.filter(x => x.dpOk !== false);
    const pool = okList.length ? okList : list;
    const tgt = trubaKlapanDn(trubaDn);
    if (!(tgt > 0)) return pool[0];
    const tgtStr = String(tgt);
    let best = pool[0];
    let minD = Math.abs((parseFloat(best.dn) || 0) - tgt);
    for (let i = 1; i < pool.length; i++) {
      const d = Math.abs((parseFloat(pool[i].dn) || 0) - tgt);
      if (d < minD || (d === minD && pool[i].dn === tgtStr && best.dn !== tgtStr)) {
        minD = d;
        best = pool[i];
      }
    }
    return best;
  }

  /**
   * Returns structured factory passport table data for inspection in UI.
   */
  function getDatasheetPreview(modelOrMaket, activeDn, activeCart) {
    const id = resolveModelId(modelOrMaket);
    const mod = MODELS[id];
    if (id === 'rbm_2873' || id === 'rbm_2874') {
      const ck = RBM_AUTO_CARTRIDGES[activeCart] ? activeCart : 'green';
      const c = RBM_AUTO_CARTRIDGES[ck];
      const rows = [];
      for (let t = 0; t < c.q.length; t += 4) {
        const turn = (1.0 + t * 0.1).toFixed(1);
        rows.push({
          key: turn,
          label: turn + ' bur.',
          val: c.q[t] + ' l/soat'
        });
      }
      if (rows[rows.length - 1].key !== '5.0') {
        rows.push({ key: '5.0', label: '5.0 bur.', val: c.q[c.q.length - 1] + ' l/soat' });
      }
      return {
        modelId: id,
        source: id === 'rbm_2873'
          ? 'RBM CT2873.0_01 (1–3-bet, shtutsersiz)'
          : 'RBM CT2873.0_01 (1–3-bet, P/T shtutserli 621.01.50)',
        subtitle: c.labelUz + ' kartrij (' + c.code + ') · ΔP = ' + c.dpMin + '..' + c.dpMax + ' kPa',
        cols: ['Pozitsiya', 'Q (l/soat)'],
        rows: rows
      };
    }
    if (id === 'imi_compact_p') {
      const v = IMI_COMPACT_P.find(x => x.dn === String(activeDn)) || IMI_COMPACT_P[3];
      return {
        modelId: id,
        source: 'IMI TA-COMPACT-P (ta_compact_p.pdf, 2–4-bet)',
        subtitle: 'DN ' + v.dn + ' · ΔpV = ' + v.dpMin + '..' + v.dpMax + ' kPa',
        cols: ['Pozitsiya (1..10)', 'qmax (l/soat)'],
        rows: v.q.map((qVal, idx) => ({
          key: String(idx + 1),
          label: String(idx + 1),
          val: qVal + ' l/soat'
        }))
      };
    }
    const tab = mod.tab || [];
    const v = tab.find(x => x.dn === String(activeDn)) || tab[Math.min(1, tab.length - 1)];
    const extra = v && v.kvsOrifice ? (' · Kvs_orifis=' + v.kvsOrifice) : '';
    const srcMap = {
      cimberio_746: 'Cimberio Cim 746 (cim_746_it.pdf + TDS-746)',
      rbm_619: 'RBM Balanflow 619 (CT0619.0_03, 4-bet)',
      imi_stad: 'IMI TA STAD PN25 (ta_stad_pn25.pdf, 3–4-bet)'
    };
    return {
      modelId: id,
      source: srcMap[id] || mod.full,
      subtitle: v ? ('DN ' + v.dn + ' · Kvs = ' + v.kvs + ' m³/soat' + extra) : mod.full,
      cols: ['Sozlama / Burilish', 'Kv (m³/soat)'],
      rows: v ? v.g.map(([kvVal, setVal]) => ({
        key: String(setVal),
        label: String(setVal),
        val: Number(kvVal).toFixed(id === 'imi_stad' ? 3 : 2)
      })) : []
    };
  }

  /**
   * Computes complete step-by-step official datasheet calculation for one model.
   */
  function calculateForModel(modelOrMaket, opts) {
    const o = opts || {};
    const Hm = Math.max(0, Number(o.Hm) || 0);
    const Qm3h = Math.max(0, Number(o.Qm3h) || 0);
    const trubaDn = o.trubaDn || '25×4.2';
    const id = resolveModelId(modelOrMaket);
    const mod = MODELS[id];
    const Qlph = Qm3h * 1000;
    const Qls = Qm3h / 3.6;
    const dpBar = Hm * BAR_PER_M;
    const dpKpa = Hm * KPA_PER_M;
    const tgtDn = trubaKlapanDn(trubaDn);
    const kvReq = (dpBar > 0 && Qm3h > 0) ? (Qm3h / Math.sqrt(dpBar)) : 0;

    const res = balansListFor(id, Hm, Qm3h, trubaDn);
    const rec = balansAvtoDn(res.list, trubaDn);

    const warnings = [];
    if (!(Qm3h > 0) || !(Hm > 0)) {
      warnings.push('Q > 0 va H > 0 qiymatlarini kiriting');
    } else if (!rec) {
      warnings.push(res.note || 'Tanlangan Q / ΔP zavod jadvali diapazonidan tashqarida');
    } else if (res.tur === 'auto' && rec.dpOk === false) {
      warnings.push(res.note || ('ΔP = ' + dpKpa.toFixed(1) + ' kPa ruxsat etilgan diapazondan tashqarida'));
    }
    if (rec && rec.ve > 1.5) {
      warnings.push('Klapan ichidagi tezlik v = ' + rec.ve.toFixed(2) + ' m/s (> 1.5 m/s shovqin chegarasi)');
    }

    const ptNote = id === 'rbm_2873'
      ? 'Shtutsersiz model (ΔP o\'lchash porti yo\'q)'
      : (id === 'rbm_2874' ? '2 ta P/T o\'lchash shtutseri (621.01.50)' : '');

    let status = 'ok';
    if (!(Qm3h > 0) || !(Hm > 0) || !rec) status = 'out';
    else if (res.tur === 'auto' && rec.dpOk === false) status = 'warn';

    let dnReason = 'Diapazondagi mos DN topilmadi';
    if (rec) {
      const exactMatch = String(rec.dn) === String(tgtDn);
      const listTxt = res.list.map(x => 'DN' + x.dn).join(', ');
      const tgtRejected = tgtDn ? res.list.find(x => String(x.dn) === String(tgtDn) && x.dpOk === false) : null;
      if (exactMatch) {
        dnReason = 'Quvur ' + trubaDn + ' → maqsad DN ' + tgtDn + ' ga 1:1 to\'g\'ri keldi (' + listTxt + ' ichidan); v=' + rec.ve.toFixed(2) + ' m/s';
      } else if (tgtRejected) {
        dnReason = 'Quvur ' + trubaDn + ' (DN ' + tgtDn + ') da ΔP=' + dpKpa.toFixed(1) + ' kPa < ΔP_min (' + tgtRejected.dpMin + ' kPa) bo\'lgani uchun ishchi DN ' + rec.dn + ' tanlandi; v=' + rec.ve.toFixed(2) + ' m/s';
      } else {
        dnReason = 'Quvur ' + trubaDn + ' (maqsad DN ' + tgtDn + ') uchun mos diapazon [' + listTxt + '] ichidan eng yaqini DN ' + rec.dn + ' tanlandi; v=' + rec.ve.toFixed(2) + ' m/s';
      }
    }

    const steps = [];
    if (res.tur === 'manual') {
      const isStad = (id === 'imi_stad');
      steps.push({
        title: '1. Bosim yo\'qolishini bar ga o\'tkazish',
        formula: 'ΔP_bar = H_m × 0.0980665 = ' + Hm.toFixed(2) + ' × 0.0980665',
        value: dpBar.toFixed(4) + ' bar (' + dpKpa.toFixed(2) + ' kPa)'
      });
      steps.push({
        title: '2. Kerakli o\'tkazuvchanlik (Kv_kerak)',
        formula: 'Kv = Q / √ΔP_bar = ' + Qm3h.toFixed(3) + ' / √' + dpBar.toFixed(4),
        value: kvReq > 0 ? (kvReq.toFixed(3) + ' m³/soat') : '—'
      });
      steps.push({
        title: '3. Quvurga mos klapan DN va zavod sozlamasi',
        formula: rec
          ? (dnReason + (isStad ? (' · 0.1 aniqlik (aniq: ' + rec.hExact.toFixed(2) + ')') : ''))
          : ('Quvur ' + trubaDn + ' → maqsad DN ' + (tgtDn || '—')),
        value: rec ? ('DN ' + rec.dn + ' → ' + Number(rec.h).toFixed(isStad ? 1 : 2) + ' bur.') : 'Diapazondan tashqari'
      });
      steps.push({
        title: '4. Haqiqiy Kv, ΔP va oqim tezligi',
        formula: rec ? ('ΔP_haqiqiy = (Q / Kv_sozlama)² × 100 · Kvs=' + rec.kvs + (rec.kvsOrifice ? (' · Kvs_orifis=' + rec.kvsOrifice) : '')) : '—',
        value: rec ? ('Kv=' + rec.kvSetting.toFixed(2) + ' · ΔP=' + rec.dpActKpa.toFixed(1) + ' kPa · v=' + rec.ve.toFixed(2) + ' m/s') : '—'
      });
    } else if (id === 'rbm_2873' || id === 'rbm_2874') {
      steps.push({
        title: '1. Sarfni l/soat ga o\'tkazish',
        formula: 'Q_l/soat = Q_m³/soat × 1000 = ' + Qm3h.toFixed(3) + ' × 1000',
        value: Math.round(Qlph) + ' l/soat (' + Qls.toFixed(3) + ' l/s)'
      });
      steps.push({
        title: '2. ΔP ishchi diapazoni tekshiruvi',
        formula: 'ΔP = H × 9.80665 = ' + Hm.toFixed(2) + ' × 9.80665',
        value: dpKpa.toFixed(1) + ' kPa' + (rec ? (' (kartrij: ' + rec.dpMin + '..' + rec.dpMax + ' kPa)') : '')
      });
      steps.push({
        title: '3. RBM CT2873.0_01 kartrij va pozitsiya (1.0..5.0)',
        formula: rec ? (rec.cartLabel + ' (' + rec.cartCode + ') · ' + ptNote) : '100..1270 l/soat diapazoni',
        value: rec ? (rec.cartLabel + ' · ' + Number(rec.h).toFixed(1) + ' burilish') : 'Diapazondan tashqari'
      });
      steps.push({
        title: '4. Quvurga mos DN tanlash va tezlik',
        formula: rec ? dnReason : ('Quvur ' + trubaDn + ' → maqsad DN ' + (tgtDn || '—') + ' (mavjud DN 15/20/25)'),
        value: rec ? ('DN ' + rec.dn + ' · v = ' + rec.ve.toFixed(2) + ' m/s') : '—'
      });
    } else {
      steps.push({
        title: '1. Sarfni l/soat ga o\'tkazish (qmax jadvali)',
        formula: 'Q_l/soat = ' + Qm3h.toFixed(3) + ' × 1000',
        value: Math.round(Qlph) + ' l/soat (' + Qls.toFixed(3) + ' l/s)'
      });
      steps.push({
        title: '2. PIBCV ΔpVmin..max bosim diapazoni',
        formula: 'ΔP = ' + dpKpa.toFixed(1) + ' kPa (DN10–20: 15..400 kPa · DN25–32: 23..400 kPa)',
        value: rec ? (rec.dpOk ? ('OK (' + rec.dpMin + '..' + rec.dpMax + ' kPa)') : ('Diapazondan tashqari (' + rec.dpMin + '..' + rec.dpMax + ' kPa)')) : '—'
      });
      steps.push({
        title: '3. TA-COMPACT-P DN tanlash va pozitsiya (1..10)',
        formula: rec ? dnReason : ('Quvur ' + trubaDn + ' → maqsad DN ' + (tgtDn || '—')),
        value: rec ? ('DN ' + rec.dn + ' → pozitsiya ' + Number(rec.h).toFixed(1) + ' / 10') : 'Diapazondan tashqari'
      });
      steps.push({
        title: '4. Maksimal qmax sig\'im va oqim tezligi',
        formula: rec ? ('DN ' + rec.dn + ' qmax = ' + rec.qMax + ' l/soat') : '—',
        value: rec ? ('Yuklama ' + Math.round((Qlph / rec.qMax) * 100) + '% · v = ' + rec.ve.toFixed(2) + ' m/s') : '—'
      });
    }

    return {
      modelId: id,
      model: mod,
      tur: res.tur,
      Hm: Hm,
      Qm3h: Qm3h,
      Qlph: Qlph,
      Qls: Qls,
      dpBar: dpBar,
      dpKpa: dpKpa,
      kvReq: kvReq,
      trubaDn: trubaDn,
      tgtDn: tgtDn,
      res: res,
      recommended: rec,
      dnReason: dnReason,
      status: status,
      note: res.note || ptNote,
      ptNote: ptNote,
      warnings: warnings,
      steps: steps,
      datasheet: getDatasheetPreview(id, rec ? rec.dn : null, rec ? rec.cart : null)
    };
  }

  function evaluateAll(Hm, Qm3h, trubaDn) {
    return MODEL_KEYS.map(id => calculateForModel(id, { Hm: Hm, Qm3h: Qm3h, trubaDn: trubaDn }));
  }

  return {
    BAR_PER_M: BAR_PER_M,
    KPA_PER_M: KPA_PER_M,
    MODELS: MODELS,
    MODEL_KEYS: MODEL_KEYS,
    CIM_746: CIM_746,
    RBM_619: RBM_619,
    IMI_STAD: IMI_STAD,
    RBM_AUTO_CARTRIDGES: RBM_AUTO_CARTRIDGES,
    IMI_COMPACT_P: IMI_COMPACT_P,
    TRUBA_KLAPAN_DN: TRUBA_KLAPAN_DN,
    trubaKlapanDn: trubaKlapanDn,
    resolveModelId: resolveModelId,
    balansListFor: balansListFor,
    balansAvtoDn: balansAvtoDn,
    getDatasheetPreview: getDatasheetPreview,
    calculateForModel: calculateForModel,
    evaluateAll: evaluateAll
  };
}));
