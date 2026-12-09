/* ==========================================================================
   HVAC PRO — 7 BREND + ETALON HERZ RADIATOR KRANLARI PASPORT BAZASI VA GIDRAVLIK DVIGATEL
   Fayl: lod400/radiator-kranlar-hisob.js
   Moslik: index.html (VLV, valveSet, RAD_DP_MAX_KPA=20, I351, I419, MAG_C=4.1868)
   Manbalar: Rasmiy zavod pasportlari va texnik kataloglar (IMI Heimeier, IVAR,
             RBM, Giacomini, Danfoss, FAR, ITAP, HERZ).
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HVAC_RAD_KRANLAR = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAG_C = 4.1868; // kJ/(kg·K) — index.html:23952 bilan bir xil
  var RAD_DP_MAX_KPA = 20; // I351 standart TRV shovqin chegarasi

  // Suv zichligi rho(T) [kg/m³] va solishtirma issiqlik sig'imi cp(T) [kJ/(kg·K)]
  // IAPWS-95 jadval nuqtalaridan chiziqli interpolyatsiya (5..120 °C)
  var WATER_TBL = [
    [5, 999.97, 4.205],
    [20, 998.21, 4.184],
    [40, 992.22, 4.179],
    [50, 988.04, 4.181],
    [60, 983.20, 4.185],
    [70, 977.77, 4.190],
    [80, 971.79, 4.196],
    [90, 965.31, 4.205],
    [100, 958.35, 4.216],
    [110, 950.95, 4.229],
    [120, 943.11, 4.245]
  ];

  function waterProps(tAvgC) {
    var t = Number.isFinite(+tAvgC) ? +tAvgC : 70;
    if (t <= WATER_TBL[0][0]) return { rho: WATER_TBL[0][1], cp: WATER_TBL[0][2], t: t };
    var last = WATER_TBL[WATER_TBL.length - 1];
    if (t >= last[0]) return { rho: last[1], cp: last[2], t: t };
    for (var i = 0; i < WATER_TBL.length - 1; i++) {
      var a = WATER_TBL[i], b = WATER_TBL[i + 1];
      if (t >= a[0] && t <= b[0]) {
        var f = (t - a[0]) / (b[0] - a[0]);
        return {
          rho: a[1] + f * (b[1] - a[1]),
          cp: a[2] + f * (b[2] - a[2]),
          t: t
        };
      }
    }
    return { rho: 977.77, cp: 4.190, t: t };
  }

  // Massaviy va hajmiy oqim sarfi hisobi
  // index.html mosligi: `useMagC = true` bo'lganda MAG_C = 4.1868 ishlatiladi;
  // batafsil fizik rejimda cp(T) va rho(T) ishlatiladi.
  function calcFlow(qWatt, tSupply, tReturn, opts) {
    opts = opts || {};
    var q = +qWatt;
    var t1 = Number.isFinite(+tSupply) ? +tSupply : 75;
    var t2 = Number.isFinite(+tReturn) ? +tReturn : 65;
    var dT = t1 - t2;
    if (!(q > 0) || !(dT > 0)) {
      return { valid: false, qWatt: q, dT: dT, gKgH: 0, gLh: 0, gM3h: 0, gLs: 0, rho: 977.77, cp: MAG_C };
    }
    var wp = waterProps((t1 + t2) / 2);
    var cp = opts.useMagC ? MAG_C : wp.cp;
    var qKw = q / 1000;
    // Q [kW] = G_kg_s * cp * dT  => G_kg_h = Q_kW * 3600 / (cp * dT)
    var gKgH = (qKw * 3600) / (cp * dT);
    var gM3h = gKgH / wp.rho;
    var gLh = gM3h * 1000;
    var gLs = gLh / 3600;
    return {
      valid: true,
      qWatt: q,
      qKw: qKw,
      t1: t1,
      t2: t2,
      dT: dT,
      rho: wp.rho,
      cp: cp,
      gKgH: gKgH,
      gLh: gLh,
      gM3h: gM3h,
      gLs: gLs
    };
  }

  /* ========================================================================
     1. BRENDLAR VA KRAN SERIYALARI BAZASI (0% TAXMIN — ZAVOD PASPORTLARI)
     ======================================================================== */
  var BRANDS = [
    {
      id: 'herz',
      name: 'HERZ Armaturen',
      country: 'Avstriya',
      shortName: 'HERZ (Etalon)',
      headThread: 'M28×1.5 (ba’zi seriyalarda M30×1.5)',
      isBaseline: true,
      note: 'HVAC PRO asosiy ilovasidagi joriy etalon baza (index.html:27348-27354 VLV).'
    },
    {
      id: 'imi',
      name: 'IMI Hydronic (Heimeier)',
      country: 'Germaniya',
      shortName: 'IMI Heimeier',
      headThread: 'M30×1.5',
      isBaseline: false,
      note: 'V-exact II (1..8), Eclipse AFC (10..150 l/soat), Regutec/Regulux, Multilux 50 mm.'
    },
    {
      id: 'ivar',
      name: 'IVAR S.p.A.',
      country: 'Italiya',
      shortName: 'IVAR',
      headThread: 'M30×1.5',
      isBaseline: false,
      note: 'VD 2101 N / VS 2102 N (1..6), HARMONIA NH AFC (12..120 l/soat), DD 301 / DS 302, OPTIMA DV 103/104.'
    },
    {
      id: 'rbm',
      name: 'RBM S.p.A.',
      country: 'Italiya',
      shortName: 'RBM',
      headThread: 'M30×1.5',
      isBaseline: false,
      note: 'Serie 2640 / 2822 / 2824 (CT2640, 1..6), Serie 3563/3564 AFC (CT3563), Detentore CT0215, 50 mm H-blok.'
    },
    {
      id: 'giacomini',
      name: 'Giacomini S.p.A.',
      country: 'Italiya',
      shortName: 'Giacomini',
      headThread: 'Clip-Clap (22.6 mm) / H-seriya M30×1.5',
      isBaseline: false,
      note: 'R401PTG/R402PTG (0.5..7+N), R401DB/R402DB (15..200 l/soat), R14/16/17TG, R387/R388 50 mm.'
    },
    {
      id: 'danfoss',
      name: 'Danfoss A/S',
      country: 'Daniya',
      shortName: 'Danfoss',
      headThread: 'RA Click (adapter bilan M30×1.5)',
      isBaseline: false,
      note: 'RA-N (DN10/15/20, 1..7+N), RA-DV Dynamic (10..135 l/soat), RLV-S, RLV-KS 50 mm.'
    },
    {
      id: 'far',
      name: 'FAR Rubinetterie S.p.A.',
      country: 'Italiya',
      shortName: 'FAR',
      headThread: 'M30×1.5 (ba’zi eski modellar M28×1.5)',
      isBaseline: false,
      note: 'Art. 1618/1628/1638/1648 (1..6+N), Art. 1615/1617 standart, Art. 1410/1415, Art. 1433/1434.'
    },
    {
      id: 'itap',
      name: 'ITAP S.p.A.',
      country: 'Italiya',
      shortName: 'ITAP',
      headThread: 'M30×1.5',
      isBaseline: false,
      note: 'Art. 894V/895V/896/897 (fixed-Kv), qo‘l 394/395, obratka 396/296/397/297 bilan balanslash, 894/895 50 mm.'
    }
  ];

  // Har bir kran seriyasi modeli
  // g: [[kv, pozitsiya_yoki_aylanish], ...] — index.html VLV bilan 100% mos format
  // afcSteps: [[l_soat, pozitsiya, dpMinKpa], ...] — AFC dinamik kranlar uchun
  var SERIES = [
    // ======================= 0. HERZ (ETALON) =======================
    {
      id: 'herz_ts90v',
      brand: 'herz',
      name: 'HERZ TS-90-V',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M28×1.5',
      wrench: 'SW 6 mm / HERZ maxsus kalit',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 60,
      pairReturnId: 'herz_rl5',
      shapes: {
        burchak: '1 7724 xx (burchakli)',
        togri: '1 7723 xx (to‘g‘ri)',
        osevoy: '1 7758 xx (osevoy)'
      },
      dns: {
        DN10: {
          kvs: 1.1, ab: 0.5, xpNote: 'Xp=2K (index.html VLV.ts90)',
          g: [[0.02,0.5],[0.03,1],[0.04,1.5],[0.05,2],[0.07,2.5],[0.09,3],[0.12,3.5],[0.15,4],[0.175,4.5],[0.2,5],[0.225,5.5],[0.25,6],[0.285,6.5],[0.32,7],[0.36,7.5],[0.4,8],[0.475,8.5],[0.55,9]]
        },
        DN15: {
          kvs: 1.1, ab: 0.5, xpNote: 'Xp=2K (index.html VLV.ts90)',
          g: [[0.02,0.5],[0.03,1],[0.04,1.5],[0.05,2],[0.07,2.5],[0.09,3],[0.12,3.5],[0.15,4],[0.175,4.5],[0.2,5],[0.225,5.5],[0.25,6],[0.285,6.5],[0.32,7],[0.36,7.5],[0.4,8],[0.475,8.5],[0.55,9]]
        }
      },
      sourceDoc: 'HERZ TS-90-V Datasheet (Art. 7723 V - 7759 V, p.5)',
      sourcePdf: 'zavod_pdf/herz_ts90v.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.herz.at'
    },
    {
      id: 'herz_ts98v',
      brand: 'herz',
      name: 'HERZ TS-98-V',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M28×1.5',
      wrench: 'HERZ TS-98-V sozlash kaliti',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 60,
      pairReturnId: 'herz_rl5',
      shapes: {
        burchak: '1 7624 xx (burchakli)',
        togri: '1 7623 xx (to‘g‘ri)'
      },
      dns: {
        DN15: {
          kvs: 1.1, ab: 0.5, xpNote: 'Xp=2K (index.html VLV.ts98)',
          g: [[0.07,0.5],[0.14,1],[0.22,1.5],[0.3,2],[0.36,2.5],[0.42,3],[0.46,3.5],[0.5,4],[0.515,4.5],[0.53,5],[0.54,5.5],[0.55,6]]
        }
      },
      sourceDoc: 'HERZ TS-98-V Datasheet (Art. 7623 VD - 7723 VD, p.5)',
      sourcePdf: 'zavod_pdf/herz_ts98v.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.herz.at'
    },
    {
      id: 'herz_tsfv',
      brand: 'herz',
      name: 'HERZ TS-FV',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (kam sarfli)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M28×1.5',
      wrench: 'HERZ sozlash kaliti',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 60,
      pairReturnId: 'herz_rl5',
      shapes: { burchak: '1 7744 xx (burchakli)', togri: '1 7743 xx (to‘g‘ri)' },
      dns: {
        DN15: {
          kvs: 0.39, ab: 0.5, xpNote: 'Xp=2K (index.html VLV.tsfv)',
          g: [[0.01,0.5],[0.019,1],[0.028,1.5],[0.042,2],[0.06,2.5],[0.09,3],[0.13,3.5],[0.17,4],[0.22,4.5],[0.26,5],[0.28,5.5],[0.3,6]]
        }
      },
      sourceDoc: 'HERZ TS-FV Datasheet (Art. 7523 FV - 7528 FV, p.5)',
      sourcePdf: 'zavod_pdf/herz_tsfv.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.herz.at'
    },
    {
      id: 'herz_rl5',
      brand: 'herz',
      name: 'HERZ RL-5',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 6 mm shestigrannik',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: { burchak: '1 3724 xx (burchakli)', togri: '1 3723 xx (to‘g‘ri)' },
      dns: {
        DN15: {
          kvs: 1.5, ab: 1.0, xpNote: 'index.html VLV.rl5 (aylanishlar)',
          g: [[0.05,0.25],[0.12,0.5],[0.17,0.75],[0.23,1],[0.44,2],[0.6,3],[0.8,4],[1.0,5],[1.16,6],[1.26,7],[1.32,8],[1.38,9],[1.5,10]]
        }
      },
      sourceDoc: 'HERZ RL-5 Datasheet (Art. 3923 - 3924, p.4-5)',
      sourcePdf: 'zavod_pdf/herz_rl5.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.herz.at'
    },

    // ======================= 1. IMI HEIMEIER =======================
    {
      id: 'imi_vexact2',
      brand: 'imi',
      name: 'IMI Heimeier V-exact II',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'IMI Heimeier kulrang sozlash kaliti (1..8)',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'imi_regutec',
      shapes: {
        burchak: '3711-01.000 (DN10) / 3711-02.000 (DN15) / 3711-03.000 (DN20)',
        togri: '3712-01.000 (DN10) / 3712-02.000 (DN15) / 3712-03.000 (DN20)',
        osevoy: '3713-02.000 / 3714-02.000 (2-burchakli / osevoy)'
      },
      dns: {
        DN10: {
          kvs: 0.86, ab: 1.0, xpNote: 'Xp=2.0K (Xp=1.0K max=0.343)',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.470,6],[0.590,7],[0.670,8]],
          gXp1K: [[0.049,1],[0.082,2],[0.130,3],[0.215,4],[0.246,5],[0.303,6],[0.335,7],[0.343,8]],
          gNoHead: [[0.049,1],[0.102,2],[0.185,3],[0.313,4],[0.420,5],[0.565,6],[0.740,7],[0.860,8]]
        },
        DN15: {
          kvs: 0.86, ab: 1.0, xpNote: 'Xp=2.0K (Xp=1.0K max=0.343)',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.470,6],[0.590,7],[0.670,8]],
          gXp1K: [[0.049,1],[0.082,2],[0.130,3],[0.215,4],[0.246,5],[0.303,6],[0.335,7],[0.343,8]],
          gNoHead: [[0.049,1],[0.102,2],[0.185,3],[0.313,4],[0.420,5],[0.565,6],[0.740,7],[0.860,8]]
        },
        DN20: {
          kvs: 0.86, ab: 1.0, xpNote: 'Xp=2.0K (Kvs=0.86)',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.470,6],[0.590,7],[0.670,8]],
          gXp1K: [[0.049,1],[0.082,2],[0.130,3],[0.215,4],[0.246,5],[0.303,6],[0.335,7],[0.343,8]],
          gNoHead: [[0.049,1],[0.102,2],[0.185,3],[0.313,4],[0.420,5],[0.565,6],[0.740,7],[0.860,8]]
        }
      },
      sourceDoc: 'IMI Heimeier V-exact II Technical Datasheet (p.5)',
      sourcePdf: 'zavod_pdf/imi_vexact2.pdf',
      sourcePage: 5,
      sourceUrl: 'https://climatecontrol.imiplc.com/en/product/v-exact-ii'
    },
    {
      id: 'imi_eclipse',
      brand: 'imi',
      name: 'IMI Heimeier Eclipse (AFC)',
      role: 'supply_trv_afc',
      categoryLabel: 'Podacha TRV (Avto-oqim AFC)',
      mode: 'afc',
      settingUnit: 'sozlama (×10 l/soat)',
      headThread: 'M30×1.5',
      wrench: 'Qo‘l / IMI Eclipse kaliti (1..15 = 10..150 l/soat)',
      pn: 10,
      tMax: 120,
      dpMin: 10,
      dpMaxNoise: 60,
      dpMaxCatalog: 60,
      pairReturnId: 'imi_regutec',
      shapes: {
        burchak: '3931-01.000 (DN10) / 3931-02.000 (DN15) / 3931-03.000 (DN20)',
        togri: '3932-01.000 (DN10) / 3932-02.000 (DN15)',
        osevoy: '3930-01.000 (DN10) / 3930-02.000 (DN15)'
      },
      dns: {
        DN10: {
          kvs: null,
          afcSteps: [
            [10,1,10],[20,2,10],[30,3,10],[40,4,10],[50,5,10],
            [60,6,10],[70,7,10],[80,8,10],[90,9,10],[100,10,10],
            [110,11,15],[120,12,15],[130,13,15],[140,14,15],[150,15,15]
          ],
          xpNote: 'AFC 10..150 l/soat, ΔP = 10..60 kPa (<30 dB(A))'
        },
        DN15: {
          kvs: null,
          afcSteps: [
            [10,1,10],[20,2,10],[30,3,10],[40,4,10],[50,5,10],
            [60,6,10],[70,7,10],[80,8,10],[90,9,10],[100,10,10],
            [110,11,15],[120,12,15],[130,13,15],[140,14,15],[150,15,15]
          ],
          xpNote: 'AFC 10..150 l/soat, ΔP = 10..60 kPa (<30 dB(A))'
        },
        DN20: {
          kvs: null,
          afcSteps: [
            [10,1,10],[20,2,10],[30,3,10],[40,4,10],[50,5,10],
            [60,6,10],[70,7,10],[80,8,10],[90,9,10],[100,10,10],
            [110,11,15],[120,12,15],[130,13,15],[140,14,15],[150,15,15]
          ],
          xpNote: 'AFC 10..150 l/soat, ΔP = 10..60 kPa (<30 dB(A))'
        }
      },
      sourceDoc: 'IMI Heimeier Eclipse AFC Datasheet (p.5-6)',
      sourcePdf: 'zavod_pdf/imi_eclipse.pdf',
      sourcePage: 6,
      sourceUrl: 'https://www.imi-hydronic.com'
    },
    {
      id: 'imi_calypso_exact',
      brand: 'imi',
      name: 'IMI Heimeier Calypso exact',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'IMI Heimeier kulrang sozlash kaliti (1..8)',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'imi_regutec',
      shapes: { burchak: 'Calypso exact burchak', togri: 'Calypso exact to‘g‘ri' },
      dns: {
        DN15: {
          kvs: 0.86, ab: 1.0, xpNote: 'Xp=2.0K: 0.049..0.670 (Xp=1.0K max=0.343), Kvs=0.86',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.470,6],[0.590,7],[0.670,8]],
          gXp1K: [[0.049,1],[0.082,2],[0.130,3],[0.215,4],[0.246,5],[0.303,6],[0.335,7],[0.343,8]]
        }
      },
      sourceDoc: 'IMI Heimeier Calypso exact Technical Spec (p.5)',
      sourcePdf: 'zavod_pdf/imi_calypso.pdf',
      sourcePage: 5,
      sourceUrl: 'https://climatecontrol.imiplc.com'
    },
    {
      id: 'imi_regutec',
      brand: 'imi',
      name: 'IMI Heimeier Regutec / Regulux',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 10 mm shestigrannik (0.25..6 aylanish)',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'Regutec F burchakli (0381-25.000) / Regulux drenajli',
        togri: 'Regutec to‘g‘ri / Regulux drenajli'
      },
      dns: {
        DN15: {
          kvs: 2.00, ab: 0.25, xpNote: '0381-25.480 (SW 10 mm): 0.25..6 aylanish, Kvs=2.00',
          g: [[0.23,0.25],[0.45,0.5],[0.59,1],[0.78,1.5],[0.94,2],[1.15,2.5],[1.36,3],[1.53,3.5],[1.67,4],[1.78,4.5],[1.86,5],[1.94,5.5],[2.00,6]]
        }
      },
      sourceDoc: 'IMI Heimeier Regutec F 0381-25.480 Datasheet (p.2)',
      sourcePdf: 'zavod_pdf/imi_regutec.pdf',
      sourcePage: 2,
      sourceUrl: 'https://climatecontrol.imiplc.com/en/product/regutec-f'
    },
    {
      id: 'imi_multilux',
      brand: 'imi',
      name: 'IMI Heimeier Multilux (50 mm H-blok)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'IMI sozlash kaliti (V-exact II vstavkasi) / SW 5 mm',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: '3850-02.000 (to‘g‘ri) / 3851-02.000 (burchak) / 9690 to‘plam'
      },
      dns: {
        DN15: {
          kvs: 0.67, ab: 1.0, xpNote: '2-quvurli tizim (1..8, Xp=2.0K): 0.049..0.600, Kvs=0.670',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.409,6],[0.560,7],[0.600,8]],
          gXp1K: [[0.049,1],[0.082,2],[0.130,3],[0.215,4],[0.246,5],[0.303,6],[0.335,7],[0.343,8]]
        }
      },
      sourceDoc: 'IMI Heimeier Multilux Technical Spec (p.5)',
      sourcePdf: 'zavod_pdf/imi_multilux.pdf',
      sourcePage: 5,
      sourceUrl: 'https://climatecontrol.imiplc.com/en/product/multilux'
    },

    // ======================= 2. IVAR =======================
    {
      id: 'ivar_vd_vs_n',
      brand: 'ivar',
      name: 'IVAR VD 2101 N / VS 2102 N',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali N)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'O‘rnatilgan N-halqa (1..6)',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 60,
      pairReturnId: 'ivar_dd_ds',
      shapes: {
        burchak: 'VS 2102 N (burchakli)',
        togri: 'VD 2101 N (to‘g‘ri)'
      },
      dns: {
        DN10: {
          kvs: 0.76, ab: 1.0, xpNote: 'VD2101N (1..6, Xp=2K: 0.09..0.57, Xp=1K max=0.32 @5 / pos.6=0.30)',
          g: [[0.09,1],[0.19,2],[0.28,3],[0.36,4],[0.49,5],[0.57,6]],
          gXp1K: [[0.09,1],[0.17,2],[0.25,3],[0.27,4],[0.32,5],[0.30,6]]
        },
        DN15: {
          kvs: 0.85, ab: 1.0, xpNote: 'VD2101N / VD2103N (1..6, Xp=2K: 0.09..0.57, Kvs=0.85)',
          g: [[0.09,1],[0.19,2],[0.28,3],[0.36,4],[0.49,5],[0.57,6]],
          gXp1K: [[0.09,1],[0.17,2],[0.25,3],[0.27,4],[0.32,5],[0.35,6]]
        },
        DN20: {
          kvs: 0.85, ab: 1.0, xpNote: 'VD2101N / VD2103N (1..6, Xp=2K: 0.09..0.57, Kvs=0.85)',
          g: [[0.09,1],[0.19,2],[0.28,3],[0.36,4],[0.49,5],[0.57,6]],
          gXp1K: [[0.09,1],[0.17,2],[0.25,3],[0.27,4],[0.32,5],[0.35,6]]
        }
      },
      sourceDoc: 'IVAR VD 2101 N / VS 2102 N Datasheet (IVAR.VD_2101_N_TL_08/2020, p.4/6)',
      sourcePdf: 'zavod_pdf/ivar_vd2101n.pdf',
      sourcePage: 6,
      sourceUrl: 'https://www.ivar-group.com'
    },
    {
      id: 'ivar_harmonia',
      brand: 'ivar',
      name: 'IVAR HARMONIA (VD 2105 NH / VS 2106 NH)',
      role: 'supply_trv_afc',
      categoryLabel: 'Podacha TRV (Dinamik AFC)',
      mode: 'afc',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: '6-pozitsiyali kalibrlash halqasi (1..6)',
      pn: 10,
      tMax: 120,
      dpMin: 10,
      dpMaxNoise: 60,
      dpMaxCatalog: 60,
      pairReturnId: 'ivar_dd_ds',
      shapes: {
        burchak: 'VS 2106 NH (burchakli)',
        togri: 'VD 2105 NH (to‘g‘ri)',
        osevoy: 'VCS / VCD 2166 NH (burchak-osevoy)'
      },
      dns: {
        DN15: {
          kvs: null,
          afcSteps: [[12,1,10],[35,2,10],[70,3,10],[85,4,10],[100,5,10],[110,6,10]],
          xpNote: 'Qms: 12..110 l/soat (Qmax=120 l/soat), ΔP = 10..60 kPa'
        }
      },
      sourceDoc: 'IVAR HARMONIA Technical Specification (p.2, p.4)',
      sourcePdf: 'zavod_pdf/ivar_harmonia.pdf',
      sourcePage: 4,
      sourceUrl: 'https://www.ivar-group.com'
    },
    {
      id: 'ivar_dd_ds',
      brand: 'ivar',
      name: 'IVAR DD 301 / DS 302 (DD 201 / DS 202)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 8 mm shestigrannik (1¼..Max)',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'DS 302 / DS 202 (ichki) · DS 306 (Eurokonus)',
        togri: 'DD 301 / DD 201 (ichki) · DD 305 (Eurokonus)'
      },
      dns: {
        DN10: {
          kvs: 1.20, ab: 1.25, xpNote: 'IVAR.DD_301_TL_09/2020 (1¼..Max, Kvs=1.20)',
          g: [[0.12,1.25],[0.18,1.5],[0.27,1.75],[0.40,2],[0.55,2.5],[0.70,3],[0.85,3.5],[1.00,4],[1.20,4.5]]
        },
        DN15: {
          kvs: 1.35, ab: 1.25, xpNote: 'IVAR.DD_301_TL_09/2020 (1¼..Max, Kvs=1.35)',
          g: [[0.14,1.25],[0.20,1.5],[0.31,1.75],[0.43,2],[0.60,2.5],[0.79,3],[1.00,3.5],[1.20,4],[1.35,4.5]]
        },
        DN20: {
          kvs: 1.80, ab: 1.25, xpNote: 'IVAR.DD_301_TL_09/2020 (1¼..Max, Kvs=1.80)',
          g: [[0.15,1.25],[0.22,1.5],[0.36,1.75],[0.45,2],[0.65,2.5],[0.80,3],[1.20,3.5],[1.40,4],[1.80,4.5]]
        }
      },
      sourceDoc: 'IVAR DD 301 / DD 201 Technical Sheet (TL_09/2020, p.3-5)',
      sourcePdf: 'zavod_pdf/ivar_dd301.pdf',
      sourcePage: 4,
      sourceUrl: 'https://www.ivar-group.com'
    },
    {
      id: 'ivar_optima_50',
      brand: 'ivar',
      name: 'IVAR OPTIMA DV 013 / DV 023 (va DS/DD 345)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: '6-pozitsiyali vstavka (1..6)',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: 'DV 013 / DV 023 / DS 346 + DD 345 (50 mm, M24×19 / EK)'
      },
      dns: {
        DN15: {
          kvs: 0.85, ab: 1.0, xpNote: '6 pozitsiya (Xp=2K: 0.09..0.57, Kvs=0.85)',
          g: [[0.09,1],[0.19,2],[0.28,3],[0.36,4],[0.49,5],[0.57,6]],
          gXp1K: [[0.09,1],[0.17,2],[0.25,3],[0.27,4],[0.32,5],[0.35,6]]
        }
      },
      sourceDoc: 'IVAR OPTIMA DV 013/023 Technical Sheet (TL_08/2022, p.4-9)',
      sourcePdf: 'zavod_pdf/ivar_optima.pdf',
      sourcePage: 9,
      sourceUrl: 'https://www.ivar-group.com'
    },

    // ======================= 3. RBM =======================
    {
      id: 'rbm_2640',
      brand: 'rbm',
      name: 'RBM Serie 2640 / 2822 / 2824',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'RBM 2878.00.00 maxsus sozlash kaliti',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'rbm_detentore',
      shapes: {
        burchak: 'RBM CT2640 burchakli (2822 to‘plam)',
        togri: 'RBM CT2640 to‘g‘ri (2824 to‘plam)'
      },
      dns: {
        DN10: {
          kvs: 1.50, ab: 1.0, xpNote: 'Xp=2K: 0.125..0.540 (ochiq Kvs: 0.154..1.50)',
          g: [[0.125,1],[0.205,2],[0.270,3],[0.365,4],[0.490,5],[0.540,6]],
          gNoHead: [[0.154,1],[0.276,2],[0.430,3],[0.615,4],[0.920,5],[1.500,6]]
        },
        DN15: {
          kvs: 1.50, ab: 1.0, xpNote: 'Xp=2K: 0.125..0.540 (ochiq Kvs: 0.154..1.50)',
          g: [[0.125,1],[0.205,2],[0.270,3],[0.365,4],[0.490,5],[0.540,6]],
          gNoHead: [[0.154,1],[0.276,2],[0.430,3],[0.615,4],[0.920,5],[1.500,6]]
        },
        DN20: {
          kvs: 1.50, ab: 1.0, xpNote: 'Xp=2K: 0.125..0.540 (ochiq Kvs: 0.154..1.50)',
          g: [[0.125,1],[0.205,2],[0.270,3],[0.365,4],[0.490,5],[0.540,6]],
          gNoHead: [[0.154,1],[0.276,2],[0.430,3],[0.615,4],[0.920,5],[1.500,6]]
        }
      },
      sourceDoc: 'RBM Technical Sheet CT2640.0_07 EN (p.10-12)',
      sourcePdf: 'zavod_pdf/rbm_ct2640.pdf',
      sourcePage: 12,
      sourceUrl: 'https://rbm.eu'
    },
    {
      id: 'rbm_3563_afc',
      brand: 'rbm',
      name: 'RBM Serie 3563 / 3564 (Dinamik AFC)',
      role: 'supply_trv_afc',
      categoryLabel: 'Podacha TRV (Dinamik AFC)',
      mode: 'afc',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: '6-pozitsiyali halqa (1..6)',
      pn: 10,
      tMax: 110,
      dpMin: 10,
      dpMaxNoise: 60,
      dpMaxCatalog: 60,
      pairReturnId: 'rbm_detentore',
      shapes: {
        burchak: 'RBM 3563 (burchakli dinamik)',
        togri: 'RBM 3564 (to‘g‘ri dinamik)'
      },
      dns: {
        DN15: {
          kvs: null,
          afcSteps: [[25,1,10],[35,2,10],[55,3,10],[80,4,10],[95,5,10],[120,6,10]],
          xpNote: 'CT3563: termogolovka bilan 25..120 l/soat (qo‘lda 30..150 l/soat), ΔP = 10..60 kPa'
        }
      },
      sourceDoc: 'RBM Scheda Tecnica CT3563.0-ITA_00 (p.4)',
      sourcePdf: 'zavod_pdf/rbm_ct0031.pdf',
      sourcePage: 4,
      sourceUrl: 'https://rbm.eu'
    },
    {
      id: 'rbm_detentore',
      brand: 'rbm',
      name: 'RBM Detentore (CT0215 / Serie 10-30)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 6 mm shestigrannik',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'RBM Serie 30 burchakli',
        togri: 'RBM Serie 10 to‘g‘ri'
      },
      dns: {
        DN10: {
          kvs: 1.81, ab: 0.5, xpNote: 'CT0215.0_01 (0.5..5 aylanish, Kvs=1.81)',
          g: [[0.08,0.5],[0.21,1],[0.32,1.5],[0.43,2],[0.55,2.5],[0.81,3],[1.53,3.5],[1.81,5]]
        },
        DN15: {
          kvs: 1.81, ab: 0.5, xpNote: 'CT0215.0_01 (0.5..5 aylanish, Kvs=1.81)',
          g: [[0.08,0.5],[0.21,1],[0.32,1.5],[0.43,2],[0.55,2.5],[0.81,3],[1.53,3.5],[1.81,5]]
        }
      },
      sourceDoc: 'RBM Radiator Lockshields Technical Sheet CT0215.0_01 (p.4)',
      sourcePdf: 'zavod_pdf/rbm_ct0215.pdf',
      sourcePage: 4,
      sourceUrl: 'https://rbm.eu'
    },
    {
      id: 'rbm_hblock_50',
      brand: 'rbm',
      name: 'RBM 4-yo‘nalishli H-blok (Interasse 50 mm)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'SW 6 mm / RBM sozlash kaliti',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: { hblok: 'RBM Interasse 50 mm H-blok (burchak/to‘g‘ri)' },
      dns: {
        DN15: {
          kvs: 1.50, ab: 1.0, xpNote: '1..6 prednastroyka (Kvs=1.50)',
          g: [[0.125,1],[0.205,2],[0.270,3],[0.365,4],[0.490,5],[0.540,6]]
        }
      },
      sourceDoc: 'RBM Technical Sheet CT2640.0_07 EN (p.12)',
      sourcePdf: 'zavod_pdf/rbm_ct2640.pdf',
      sourcePage: 12,
      sourceUrl: 'https://rbm.eu'
    },

    // ======================= 4. GIACOMINI =======================
    {
      id: 'gia_ptg',
      brand: 'giacomini',
      name: 'Giacomini R401PTG / R402PTG (va R401H/R402H)',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'Clip-Clap (22.6 mm) | R401H/R402H: M30×1.5',
      wrench: 'O‘rnatilgan 0.5..7+N prednastroyka halqasi',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'gia_r16_r17',
      shapes: {
        burchak: 'R401PTG (Clip-Clap) / R401H (M30×1.5)',
        togri: 'R402PTG (Clip-Clap) / R402H (M30×1.5)'
      },
      dns: {
        DN10: {
          kvs: 1.02, ab: 0.5, xpNote: '0490EN: 0.5..7 + N (Xp=2K, Kvs=1.02)',
          g: [[0.08,0.5],[0.15,1],[0.17,2],[0.20,3],[0.22,4],[0.26,5],[0.31,6],[0.35,7],[0.41,8]]
        },
        DN15: {
          kvs: 1.02, ab: 0.5, xpNote: '0490EN: 0.5..7 + N (8 = N to‘liq, Kvs=1.02)',
          g: [[0.08,0.5],[0.15,1],[0.17,2],[0.20,3],[0.22,4],[0.26,5],[0.31,6],[0.35,7],[0.41,8]]
        }
      },
      sourceDoc: 'Giacomini Technical Datasheet 0490EN (p.2)',
      sourcePdf: 'zavod_pdf/gia_0490EN.pdf',
      sourcePage: 2,
      sourceUrl: 'https://www.giacomini.com'
    },
    {
      id: 'gia_db',
      brand: 'giacomini',
      name: 'Giacomini R401DB / R402DB (Dinamik)',
      role: 'supply_trv_afc',
      categoryLabel: 'Podacha TRV (Dinamik balans DB)',
      mode: 'afc',
      settingUnit: 'pozitsiya',
      headThread: 'Clip-Clap (22.6 mm)',
      wrench: 'R73PY010 maxsus kalit (1..6)',
      pn: 10,
      tMax: 110,
      dpMin: 25,
      dpMaxNoise: 150,
      dpMaxCatalog: 150,
      pairReturnId: 'gia_r16_r17',
      shapes: {
        burchak: 'R401DB (burchakli)',
        togri: 'R402DB (to‘g‘ri)'
      },
      dns: {
        DN15: {
          kvs: null,
          afcSteps: [[15,1,25],[50,2,25],[100,3,30],[125,4,30],[150,5,30],[200,6,30]],
          xpNote: '0402EN (2K): 15..200 l/soat (golovkasiz 25..250), ΔP_min=25..30 kPa, max=150 kPa'
        }
      },
      sourceDoc: 'Giacomini R401DB / R402DB Datasheet 0402EN (p.5)',
      sourcePdf: 'zavod_pdf/gia_0402EN_1.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.giacomini.com'
    },
    {
      id: 'gia_tg',
      brand: 'giacomini',
      name: 'Giacomini R401TG / R402TG (Standart)',
      role: 'supply_trv_fixed',
      categoryLabel: 'Podacha TRV (standart, obratkadan balans)',
      mode: 'fixed_kv_return_bal',
      settingUnit: 'obratka aylanishi',
      headThread: 'Clip-Clap (22.6 mm)',
      wrench: 'Obratka R16TG/R17TG shestigrannik orqali',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'gia_r16_r17',
      shapes: {
        burchak: 'R401TG (R401X132 / R401X133)',
        togri: 'R402TG (R402X132 / R402X133)'
      },
      dns: {
        DN10: { kvs: 1.26, kvFixedXp2K: 0.51, kvFixedXp1K: 0.33, xpNote: '0157EN: ΔT=1K: 0.33, ΔT=2K: 0.51, T.A.: 1.26 (R16TG bilan balans)' },
        DN15: { kvs: 1.26, kvFixedXp2K: 0.51, kvFixedXp1K: 0.33, xpNote: '0157EN: ΔT=1K: 0.33, ΔT=2K: 0.51, T.A.: 1.26 (R16TG bilan balans)' }
      },
      sourceDoc: 'Giacomini 0157EN Giacotech Technical Spec (p.16-17)',
      sourcePdf: 'zavod_pdf/gia_r401_instal.pdf',
      sourcePage: 16,
      sourceUrl: 'https://www.giacomini.com'
    },
    {
      id: 'gia_r16_r17',
      brand: 'giacomini',
      name: 'Giacomini R16TG / R17TG (R14TG / R15TG)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 5 mm / SW 6 mm shestigrannik',
      pn: 16,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'R16X032 / R16X033 (R16TG) · R14TG',
        togri: 'R17X032 / R17X033 (R17TG) · R15TG'
      },
      dns: {
        DN10: {
          kvs: 1.34, kvsStraight: 0.96, ab: 0.5, xpNote: '1034EN: R16X032 (3/8", 0.5..F.O.=1.34; R17X032 max=0.96)',
          g: [[0.26,0.5],[0.45,1],[0.70,2],[1.22,4],[1.34,5]],
          gStraight: [[0.24,0.5],[0.37,1],[0.63,2],[0.81,3],[0.96,4]]
        },
        DN15: {
          kvs: 2.50, kvsStraight: 1.55, ab: 0.5, xpNote: '1034EN: R16X033 (1/2", 0.5..F.O.=2.50; R17X033 max=1.55)',
          g: [[0.35,0.5],[0.57,1],[0.70,2],[1.56,4],[2.50,5]],
          gStraight: [[0.37,0.5],[0.51,1],[0.67,2],[1.13,4],[1.55,5]]
        }
      },
      sourceDoc: 'Giacomini Technical Datasheet 1034EN (p.2)',
      sourcePdf: 'zavod_pdf/gia_1034EN.pdf',
      sourcePage: 2,
      sourceUrl: 'https://www.giacomini.com'
    },
    {
      id: 'gia_r387_r388',
      brand: 'giacomini',
      name: 'Giacomini R387 / R388 (50 mm H-blok)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: 'Clip-Clap (yoki R387/R388 H-adapter M30×1.5)',
      wrench: 'SW 8 mm shestigrannik (1..5 aylanish + V.O.)',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: 'R387 (burchak, Kvs=0.78) / R388 (to‘g‘ri, Kvs=1.58)'
      },
      dns: {
        DN15: {
          kvs: 1.58, ab: 1.0, xpNote: 'R388 to‘g‘ri (0.65..1.58), R387 burchak (0.48..0.78), SW 8 mm',
          g: [[0.65,1],[0.89,2],[1.07,3],[1.23,4],[1.39,5],[1.58,6]]
        }
      },
      sourceDoc: 'Giacomini R387 / R388 Technical Sheet (p.2)',
      sourcePdf: 'zavod_pdf/gia_R387_R388.pdf',
      sourcePage: 2,
      sourceUrl: 'https://www.giacomini.com'
    },

    // ======================= 5. DANFOSS =======================
    {
      id: 'dan_ran',
      brand: 'danfoss',
      name: 'Danfoss RA-N',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'Danfoss RA Click (23 mm)',
      wrench: 'Qo‘lda o‘rnatiladigan qizil halqa (1..7 + N)',
      pn: 10,
      tMax: 120,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 35,
      pairReturnId: 'dan_rlvs',
      shapes: {
        burchak: '013G0011 (DN10) / 013G0013 (DN15) / 013G0015 (DN20)',
        togri: '013G0012 (DN10) / 013G0014 (DN15) / 013G0016 (DN20)',
        osevoy: 'RA-N UK (osevoy)'
      },
      dns: {
        DN10: {
          kvs: 0.65, ab: 1.0, xpNote: 'VD.51.G9.02: 0.04..0.56 (N=0.56, Kvs=0.65)',
          g: [[0.04,1],[0.08,2],[0.12,3],[0.19,4],[0.25,5],[0.33,6],[0.38,7],[0.56,8]]
        },
        DN15: {
          kvs: 1.00, ab: 1.0, xpNote: 'VDSXM302 (RA 2000): 0.04..0.75, RTW max=0.53, Kvs=1.00',
          g: [[0.04,1],[0.09,2],[0.16,3],[0.24,4],[0.36,5],[0.43,6],[0.62,7],[0.75,8]]
        },
        DN20: {
          kvs: 1.40, kvsStraight: 1.42, ab: 1.0, xpNote: 'VDSXM302 (RA 2000): burchak max=1.04 (Kvs=1.40), to‘g‘ri max=1.14 (Kvs=1.42)',
          g: [[0.10,1],[0.15,2],[0.18,3],[0.26,4],[0.35,5],[0.46,6],[0.73,7],[1.04,8]],
          gStraight: [[0.10,1],[0.15,2],[0.22,3],[0.37,4],[0.52,5],[0.68,6],[0.83,7],[1.14,8]]
        }
      },
      sourceDoc: 'Danfoss RA-N Datasheet VDSXM302 (p.2, p.3, p.6)',
      sourcePdf: 'zavod_pdf/dan_ran.pdf',
      sourcePage: 3,
      sourceUrl: 'https://www.danfoss.com'
    },
    {
      id: 'dan_radv',
      brand: 'danfoss',
      name: 'Danfoss RA-DV (Dynamic Valve)',
      role: 'supply_trv_afc',
      categoryLabel: 'Podacha TRV (Dinamik AFC)',
      mode: 'afc',
      settingUnit: 'pozitsiya',
      headThread: 'Danfoss RA Click',
      wrench: 'Qo‘lda o‘rnatiladigan halqa (1..7 + N)',
      pn: 10,
      tMax: 95,
      dpMin: 10,
      dpMaxNoise: 60,
      dpMaxCatalog: 60,
      pairReturnId: 'dan_rlvs',
      shapes: {
        burchak: 'RA-DV 15 burchakli (013G7713)',
        togri: 'RA-DV 15 to‘g‘ri (013G7714)',
        osevoy: 'RA-DV 15 UK osevoy'
      },
      dns: {
        DN10: {
          kvs: null,
          afcSteps: [[25,1,10],[30,2,10],[35,3,10],[45,4,10],[60,5,10],[80,6,10],[100,7,10],[135,8,10]],
          xpNote: 'VDGWJ402 (living/TWA): 25..135 l/soat (RA 2000: 20..125 l/soat), ΔP = 10..60 kPa'
        },
        DN15: {
          kvs: null,
          afcSteps: [[25,1,10],[30,2,10],[35,3,10],[45,4,10],[60,5,10],[80,6,10],[100,7,10],[135,8,10]],
          xpNote: 'VDGWJ402 (living/TWA): 25..135 l/soat (RA 2000: 20..125 l/soat), ΔP = 10..60 kPa'
        }
      },
      sourceDoc: 'Danfoss RA-DV Datasheet VDGWJ402 (p.3-4)',
      sourcePdf: 'zavod_pdf/dan_radv.pdf',
      sourcePage: 4,
      sourceUrl: 'https://www.danfoss.com'
    },
    {
      id: 'dan_rlvs',
      brand: 'danfoss',
      name: 'Danfoss RLV (va RLV-S)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 6 mm shestigrannik (0.25..4 aylanish + Kvs)',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: '003L0141 (DN10) / 003L0143 (DN15) / 003L0145 (DN20)',
        togri: '003L0142 (DN10) / 003L0144 (DN15) / 003L0146 (DN20)'
      },
      dns: {
        DN10: {
          kvs: 1.80, ab: 0.25, xpNote: 'VDQBH202 (RLV 10, SW 6 mm): 0.15..1.80',
          g: [[0.15,0.25],[0.35,0.5],[0.45,0.75],[0.60,1],[0.90,1.5],[1.20,2],[1.50,2.5],[1.60,3],[1.70,3.5],[1.80,4]]
        },
        DN15: {
          kvs: 2.50, ab: 0.25, xpNote: 'VDQBH202 (RLV 15, SW 6 mm): 0.20..2.30 (Kvs=2.50)',
          g: [[0.20,0.25],[0.40,0.5],[0.50,0.75],[0.65,1],[1.00,1.5],[1.30,2],[1.70,2.5],[1.90,3],[2.10,3.5],[2.30,4]]
        },
        DN20: {
          kvs: 3.00, ab: 0.25, xpNote: 'VDQBH202 (RLV 20, SW 6 mm): 0.20..2.80 (Kvs=3.00)',
          g: [[0.20,0.25],[0.40,0.5],[0.60,0.75],[0.80,1],[1.30,1.5],[1.80,2],[2.20,2.5],[2.40,3],[2.60,3.5],[2.80,4]]
        }
      },
      sourceDoc: 'Danfoss RLV Lockshield Datasheet VDQBH202 (p.1, p.3)',
      sourcePdf: 'zavod_pdf/dan_rlv.pdf',
      sourcePage: 3,
      sourceUrl: 'https://www.danfoss.com'
    },
    {
      id: 'dan_rlvks',
      brand: 'danfoss',
      name: 'Danfoss RLV-KS (50 mm H-blok)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: 'Radiator ichki RA-N / RA-DV vstavkasi',
      wrench: 'SW 8 mm shestigrannik',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: '003L0220 (to‘g‘ri) / 003L0222 (burchak) G3/4A'
      },
      dns: {
        DN15: {
          kvs: 1.30, ab: 0.5, xpNote: 'VDQDP302: Kvs=1.30 m³/h (10 bar, 120°C)',
          g: [[0.35,0.5],[0.65,1],[0.95,1.5],[1.15,2],[1.30,3]]
        }
      },
      sourceDoc: 'Danfoss RLV-KS H-piece Datasheet VDQDP302 (p.1)',
      sourcePdf: 'zavod_pdf/dan_rlv_ks.pdf',
      sourcePage: 1,
      sourceUrl: 'https://www.danfoss.com'
    },

    // ======================= 6. FAR =======================
    {
      id: 'far_1618_1638',
      brand: 'far',
      name: 'FAR Art. 1618 / 1628 (burchak) · 1638 / 1648 (to‘g‘ri)',
      role: 'supply_trv_preset',
      categoryLabel: 'Podacha TRV (prednastroykali)',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5 (ba’zi seriyada M28×1.5)',
      wrench: 'FAR kalibrlash kaliti (1..6 + N)',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'far_1410_1415',
      shapes: {
        burchak: 'Art. 1618 (mis/PEX) / Art. 1628 (po‘lat)',
        togri: 'Art. 1638 (mis/PEX) / Art. 1648 (po‘lat)'
      },
      dns: {
        DN10: {
          kvs: 1.49, kvsStraight: 1.20, ab: 1.0, xpNote: 'ST.07.09.00 (s-2K golovka bilan): burchak 0.11..0.45 (Kvs=1.49), to‘g‘ri 0.10..0.44 (Kvs=1.20)',
          g: [[0.11,1],[0.23,2],[0.27,3],[0.33,4],[0.40,5],[0.44,6],[0.45,7]],
          gStraight: [[0.10,1],[0.19,2],[0.26,3],[0.31,4],[0.38,5],[0.42,6],[0.44,7]],
          gNoHead: [[0.10,1],[0.28,2],[0.58,3],[0.93,4],[1.24,5],[1.45,6],[1.49,7]]
        },
        DN15: {
          kvs: 1.52, kvsStraight: 1.20, ab: 1.0, xpNote: 'ST.07.09.00 (s-2K golovka bilan): burchak 0.11..0.45 (Kvs=1.52), to‘g‘ri 0.10..0.44 (Kvs=1.20)',
          g: [[0.11,1],[0.23,2],[0.27,3],[0.33,4],[0.40,5],[0.44,6],[0.45,7]],
          gStraight: [[0.10,1],[0.19,2],[0.26,3],[0.31,4],[0.38,5],[0.42,6],[0.44,7]],
          gNoHead: [[0.16,1],[0.28,2],[0.56,3],[0.92,4],[1.27,5],[1.44,6],[1.52,7]]
        }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet ST.07.09.00 (Art. 1618/1628/1638/1648, p.3-4)',
      sourcePdf: 'zavod_pdf/far_1618_kv.pdf',
      sourcePage: 4,
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1617_1627',
      brand: 'far',
      name: 'FAR Art. 1615 / 1617 / 1625 / 1631 (Standart)',
      role: 'supply_trv_fixed',
      categoryLabel: 'Podacha TRV (standart, obratkadan balans)',
      mode: 'fixed_kv_return_bal',
      settingUnit: 'obratka aylanishi',
      headThread: 'M30×1.5',
      wrench: 'Obratka Art. 1410/1415 shestigrannik orqali',
      pn: 10,
      tMax: 95,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'far_1410_1415',
      shapes: {
        burchak: 'Art. 1615 / 1625 (o‘ng/salvaspazio)',
        togri: 'Art. 1631 / 1641 (to‘g‘ri)'
      },
      dns: {
        DN15: { kvs: 1.42, kvsStraight: 1.25, kvFixedXp2K: 0.55, xpNote: 'ST.07.17.00: 1615/1625 Kvs=1.42; 1631/1641 Kvs=1.25 (s-2K≈0.55)' }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet ST.07.17.00 (p.4-5)',
      sourcePdf: 'zavod_pdf/far_1615_fluid.pdf',
      sourcePage: 5,
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1410_1415',
      brand: 'far',
      name: 'FAR Art. 1410 / 1415 (va 1300 / 1400 / 1200)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 5 mm shestigrannik',
      pn: 10,
      tMax: 95,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'Art. 1100 / 1200 / 1215 (burchakli)',
        togri: 'Art. 1300 / 1400 / 1415 (to‘g‘ri)'
      },
      dns: {
        DN10: {
          kvs: 1.52, ab: 2, xpNote: 'ST.07.17.00 (1300/1400 3/8"): 2..TA aylanish, Kvs=1.52',
          g: [[0.75,2],[1.14,3],[1.41,4],[1.52,5]]
        },
        DN15: {
          kvs: 1.56, ab: 2, xpNote: 'ST.07.17.00 (1300/1400 1/2"): 0.70..1.56 (burchak 1100/1200: 0.87..2.65)',
          g: [[0.70,2],[1.13,3],[1.46,4],[1.56,5]]
        }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet ST.07.17.00 (p.6)',
      sourcePdf: 'zavod_pdf/far_1615_fluid.pdf',
      sourcePage: 6,
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1433_1434',
      brand: 'far',
      name: 'FAR Art. 1481..1488 / FL 0261..0268 (50 mm) · FV 1430 (35 mm)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: 'M30×1.5',
      wrench: 'SW 5 mm shestigrannik',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: 'Art. 1481/1483 (50 mm EK) · FL 0261/0268 · FV 1430 (35 mm)'
      },
      dns: {
        DN15: {
          kvs: 0.99, ab: 1, xpNote: 'FAR Catalog (FV 1430 / FT 1457): Kvs=0.99, Kv(2K)=0.38..0.48',
          g: [[0.15,1],[0.28,2],[0.38,3],[0.68,4],[0.99,5]]
        }
      },
      sourceDoc: 'FAR S07 Catalogue / FAR Catalog (p.15-16)',
      sourcePdf: 'zavod_pdf/far_cok_rad.pdf',
      sourcePage: 6,
      sourceUrl: 'https://www.far.eu'
    },

    // ======================= 7. ITAP =======================
    {
      id: 'itap_894_897',
      brand: 'itap',
      name: 'ITAP Art. 894V / 895V / 896 / 897',
      role: 'supply_trv_fixed',
      categoryLabel: 'Podacha TRV (fixed-Kv + obratka balans)',
      mode: 'fixed_kv_return_bal',
      settingUnit: 'obratka aylanishi',
      headThread: 'M30×1.5 (Art. 891 golovka)',
      wrench: 'Podacha fixed-Kv; balans juft obratka 396/397/296 da!',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 150,
      pairReturnId: 'itap_396_296',
      shapes: {
        burchak: 'Art. 895V / 897 (burchakli)',
        togri: 'Art. 894V / 896 (to‘g‘ri)'
      },
      dns: {
        DN10: {
          kvs: 1.12, kvFixedXp2K: 0.63, kvFixedXp1K: 0.34,
          xpNote: 'Xp=1K: 0.34, Xp=2K: 0.63, Kvs=1.12 (obratka 396/296 orqali balans)'
        },
        DN15: {
          kvs: 1.32, kvFixedXp2K: 0.63, kvFixedXp1K: 0.34,
          xpNote: 'Xp=1K: 0.34, Xp=2K: 0.63, Kvs=1.32 (obratka 396/296 orqali balans)'
        }
      },
      sourceDoc: 'ITAP Technical Datasheet Art. 894C/894V/895C (p.1)',
      sourcePdf: 'zavod_pdf/itap_894_kln.pdf',
      sourcePage: 1,
      sourceUrl: 'https://www.itap.it'
    },
    {
      id: 'itap_394_395',
      brand: 'itap',
      name: 'ITAP Art. 394 / 395 / 294 / 295 (Qo‘l)',
      role: 'supply_manual',
      categoryLabel: 'Podacha qo‘l krani',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (qo‘l maxovik)',
      wrench: 'Qo‘l maxovik + juft obratka 396/397',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      pairReturnId: 'itap_396_296',
      shapes: {
        burchak: 'Art. 394 (ichki) / Art. 395 (tashqi konus)',
        togri: 'Art. 294 (ichki) / Art. 295 (tashqi konus)'
      },
      dns: {
        DN10: { kvs: 2.13, ab: 1.0, xpNote: '394_3163_PERD_en.pdf (3/8" Max Kv=2.13)', g: [[0.38,1],[0.60,2],[0.92,3],[2.13,4]] },
        DN15: { kvs: 2.51, ab: 1.0, xpNote: '394_3163_PERD_en.pdf (1/2" Max Kv=2.51)', g: [[0.42,1],[0.70,2],[1.10,3],[2.51,4]] },
        DN20: { kvs: 2.94, ab: 1.0, xpNote: '394_3163_PERD_en.pdf (3/4" Max Kv=2.94)', g: [[0.60,1],[1.02,2],[1.54,3],[2.94,4]] }
      },
      sourceDoc: 'ITAP Art. 394 Loss Diagram (394_3163_PERD_en.pdf)',
      sourcePdf: 'zavod_pdf/itap_fikesz.pdf',
      sourcePage: 1,
      sourceUrl: 'https://www.itap.it'
    },
    {
      id: 'itap_396_296',
      brand: 'itap',
      name: 'ITAP Art. 396 / 397 (burchak) · 296 / 297 (to‘g‘ri)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 6 mm shestigrannik (1, 2, 3, Max)',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'Art. 396 / 396S (ichki) · Art. 397 / 397S (tashqi konus)',
        togri: 'Art. 296 / 296S (ichki) · Art. 297 / 297S (tashqi konus)'
      },
      dns: {
        DN10: {
          kvs: 2.13, ab: 1.0, xpNote: '3/8" aylanishlar (1..Max=2.13)',
          g: [[0.38,1],[0.60,2],[0.92,3],[2.13,4]]
        },
        DN15: {
          kvs: 2.51, ab: 1.0, xpNote: '1/2" aylanishlar (1..Max=2.51)',
          g: [[0.42,1],[0.70,2],[1.10,3],[2.51,4]]
        },
        DN20: {
          kvs: 2.94, ab: 1.0, xpNote: '3/4" aylanishlar (1..Max=2.94)',
          g: [[0.60,1],[1.02,2],[1.54,3],[2.94,4]]
        }
      },
      sourceDoc: 'ITAP Catalogue 2021 (p.92/98, Art. 296/396)',
      sourcePdf: 'zavod_pdf/itap_rad_cat.pdf',
      sourcePage: 4,
      sourceUrl: 'https://www.itap.it'
    },
    {
      id: 'itap_hblock_894',
      brand: 'itap',
      name: 'ITAP Art. 305 / 315 (50 mm H-blok) · 894CPS/994CPS',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: 'Otvyortka / SW 6 mm (894CPS 1..6; 305/315 50 mm)',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 20,
      dpMaxCatalog: 150,
      shapes: { hblok: 'Art. 305 (to‘g‘ri 50 mm) / Art. 315 (burchak 50 mm) / 894CPS' },
      dns: {
        DN15: {
          kvs: 1.32, ab: 1.0, xpNote: '894CPS preset (90..210 l/soat @ 10 kPa) · 305/315 50 mm',
          g: [[0.28,1],[0.57,2],[0.66,3],[1.32,4]]
        }
      },
      sourceDoc: 'ITAP Catalogue 2021 (p.94-95 894CPS, p.100 305/315)',
      sourcePdf: 'zavod_pdf/itap_rad_cat.pdf',
      sourcePage: 2,
      sourceUrl: 'https://www.itap.it'
    }
  ];

  var BRAND_MAP = {};
  BRANDS.forEach(function (b) { BRAND_MAP[b.id] = b; });
  var SERIES_MAP = {};
  SERIES.forEach(function (s) { SERIES_MAP[s.id] = s; });

  /* ========================================================================
     2. GIDRAVLIK HISOB FUNKSIYALARI (`index.html:27354 valveSet` bilan 100% mos)
     ======================================================================== */

  function maxKvEntry(g) {
    if (!g || !g.length) return null;
    var best = g[0];
    for (var i = 1; i < g.length; i++) {
      if (g[i][0] > best[0]) best = g[i];
    }
    return best;
  }

  // `index.html:27354` bilan aynan mos `valveSet`:
  // req = kgh / (100 * Math.sqrt(dpKpa))
  function valveSet(V, kgh, dpKpa) {
    var req = dpKpa > 0 ? kgh / (100 * Math.sqrt(dpKpa)) : 0;
    if (!(req > 0)) return null;
    if (req > V.kvs + 1e-9) return { small: true, req: req };
    for (var i = 0; i < V.g.length; i++) {
      if (V.g[i][0] >= req - 1e-9) {
        return { h: V.g[i][1], req: req, kvPicked: V.g[i][0], idx: i };
      }
    }
    var best = maxKvEntry(V.g);
    return { h: best[1], req: req, kvPicked: best[0], open: true };
  }

  function roundSettingHalf(rawPos, minPos, maxPos) {
    if (!Number.isFinite(rawPos)) return rawPos;
    var h = Math.ceil((rawPos - 1e-9) * 2) / 2;
    if (minPos != null && Number.isFinite(minPos)) {
      var minH = Math.ceil((minPos - 1e-9) * 2) / 2;
      if (h < minH) h = minH;
    }
    if (maxPos != null && Number.isFinite(maxPos) && h > maxPos) {
      h = maxPos;
    }
    return +h.toFixed(1);
  }

  function interpSettingRaw(g, req) {
    if (!g || !g.length || !(req > 0)) return null;
    if (req <= g[0][0] + 1e-9) return g[0][1];
    for (var k = 0; k < g.length; k++) {
      if (Math.abs(g[k][0] - req) <= 1e-9) return g[k][1];
    }
    var best = maxKvEntry(g);
    if (req >= best[0] - 1e-9) return best[1];
    for (var i = 0; i < g.length - 1; i++) {
      var a = g[i], b = g[i + 1];
      if (b[0] >= a[0] && req >= a[0] - 1e-12 && req <= b[0] + 1e-12) {
        if (b[0] === a[0]) return a[1];
        var f = (req - a[0]) / (b[0] - a[0]);
        return a[1] + f * (b[1] - a[1]);
      }
    }
    return best[1];
  }

  function kvAtSetting(g, pos) {
    if (!g || !g.length || !Number.isFinite(pos)) return null;
    for (var i = 0; i < g.length; i++) {
      if (Math.abs(g[i][1] - pos) < 1e-6) return g[i][0];
    }
    if (pos <= g[0][1]) return g[0][0];
    var best = maxKvEntry(g);
    if (pos >= best[1]) return best[0];
    for (var j = 0; j < g.length - 1; j++) {
      var a = g[j], b = g[j + 1];
      if (pos >= a[1] && pos <= b[1]) {
        var f = (pos - a[1]) / Math.max(1e-9, b[1] - a[1]);
        return +(a[0] + f * (b[0] - a[0])).toFixed(4);
      }
    }
    return best[0];
  }

  function formatInterp(rawPos, hHalf) {
    if (!Number.isFinite(rawPos)) return hHalf;
    var rounded2 = +rawPos.toFixed(2);
    var halfBelow = +(hHalf - 0.5).toFixed(1);
    if (rawPos > halfBelow + 1e-9 && rounded2 <= halfBelow) {
      return +rawPos.toFixed(3);
    }
    return rounded2;
  }

  function interpAfcSettingRaw(steps, gLh) {
    if (!steps || !steps.length || !(gLh > 0)) return null;
    if (gLh <= steps[0][0] + 1e-6) return steps[0][1];
    for (var k = 0; k < steps.length; k++) {
      if (Math.abs(steps[k][0] - gLh) <= 1e-6) return steps[k][1];
    }
    var last = steps[steps.length - 1];
    if (gLh >= last[0]) return last[1];
    for (var i = 0; i < steps.length - 1; i++) {
      var a = steps[i], b = steps[i + 1];
      if (gLh >= a[0] && gLh <= b[0]) {
        var f = (gLh - a[0]) / Math.max(1e-9, b[0] - a[0]);
        return a[1] + f * (b[1] - a[1]);
      }
    }
    return last[1];
  }

  function flowAtAfcSetting(steps, pos) {
    if (!steps || !steps.length || !Number.isFinite(pos)) return 0;
    for (var i = 0; i < steps.length; i++) {
      if (Math.abs(steps[i][1] - pos) < 1e-6) return steps[i][0];
    }
    if (pos <= steps[0][1]) return steps[0][0];
    var last = steps[steps.length - 1];
    if (pos >= last[1]) return last[0];
    for (var j = 0; j < steps.length - 1; j++) {
      var a = steps[j], b = steps[j + 1];
      if (pos >= a[1] && pos <= b[1]) {
        var f = (pos - a[1]) / Math.max(1e-9, b[1] - a[1]);
        return a[0] + f * (b[0] - a[0]);
      }
    }
    return last[0];
  }

  function dpMinAtAfcSetting(steps, pos, fallbackDpMin) {
    if (!steps || !steps.length) return fallbackDpMin || 10;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i][1] >= pos - 1e-6) return steps[i][2] || fallbackDpMin || 10;
    }
    return steps[steps.length - 1][2] || fallbackDpMin || 10;
  }

  // Chiziqli interpolyatsiya qilingan aniq N sozlama
  function interpSetting(g, req) {
    var raw = interpSettingRaw(g, req);
    return raw == null ? null : +raw.toFixed(2);
  }

  function resolveSourceImg(seriesId, dn) {
    if (seriesId === 'ivar_dd_ds') {
      if (dn === 'DN10') return 'zavod_img/crop_ivar_dd_ds_dn10.png';
      if (dn === 'DN20') return 'zavod_img/crop_ivar_dd_ds_dn20.png';
      return 'zavod_img/crop_ivar_dd_ds.png';
    }
    if (seriesId === 'ivar_vd_vs_n') {
      if (dn === 'DN10') return 'zavod_img/crop_ivar_vd_vs_n_dn10.png';
      return 'zavod_img/crop_ivar_vd_vs_n.png';
    }
    if (seriesId === 'dan_ran') {
      if (dn === 'DN10') return 'zavod_img/crop_dan_ran_dn10.png';
      if (dn === 'DN20') return 'zavod_img/crop_dan_ran_dn20.png';
      return 'zavod_img/crop_dan_ran.png';
    }
    return 'zavod_img/crop_' + seriesId + '.png';
  }

  function resolveSourcePdf(seriesOrId, dn) {
    var S = typeof seriesOrId === 'string' ? SERIES_MAP[seriesOrId] : seriesOrId;
    if (!S) return '';
    if (S.id === 'dan_ran' && dn === 'DN10') return 'zavod_pdf/dan_ran_dn10.pdf';
    return S.sourcePdf || '';
  }

  function resolveSourcePage(seriesOrId, dn) {
    var S = typeof seriesOrId === 'string' ? SERIES_MAP[seriesOrId] : seriesOrId;
    if (!S) return 1;
    var pg = S.sourcePage || 1;
    if (S.id === 'ivar_vd_vs_n' && dn === 'DN10') pg = 4;
    if (S.id === 'ivar_dd_ds') {
      if (dn === 'DN10') pg = 3;
      else if (dn === 'DN15') pg = 4;
      else if (dn === 'DN20') pg = 5;
    }
    if (S.id === 'dan_ran') {
      if (dn === 'DN10') pg = 4;
      else if (dn === 'DN20') pg = 6;
    }
    return pg;
  }

  // Seriya bo'yicha to'liq kran hisobi
  // opts: { seriesId, dn, shape, gKgH?, qWatt?, t1?, t2?, dpKpa, dpCircuitKpa?, useMagC?, xpMode? }
  function calcValve(opts) {
    opts = opts || {};
    var S = SERIES_MAP[opts.seriesId];
    if (!S) return { ok: false, error: 'Kran seriyasi topilmadi: ' + opts.seriesId };

    var dnKeys = Object.keys(S.dns);
    var dn = (opts.dn && S.dns[opts.dn]) ? opts.dn : dnKeys[0];
    var D = S.dns[dn];

    var flow;
    var hasDirectG = opts.gKgH !== undefined && opts.gKgH !== null && opts.gKgH !== '';
    if (hasDirectG) {
      var gDirect = +opts.gKgH;
      var wp70 = waterProps(70);
      if (!Number.isFinite(gDirect) || !(gDirect > 0)) {
        flow = { valid: false, directFlow: true, qWatt: 0, dT: 10, gKgH: gDirect || 0, gLh: 0, gM3h: 0, gLs: 0, rho: wp70.rho, cp: MAG_C };
        return { ok: false, error: 'Suv sarfi G > 0 kg/soat bo‘lishi kerak.', flow: flow, series: S, dn: dn };
      }
      var gLhDirect = gDirect * 1000 / wp70.rho;
      flow = {
        valid: true,
        directFlow: true,
        qWatt: +opts.qWatt || 0,
        dT: 10,
        gKgH: gDirect,
        gLh: gLhDirect,
        gM3h: gLhDirect / 1000,
        gLs: gLhDirect / 3600,
        rho: wp70.rho,
        cp: MAG_C
      };
    } else {
      flow = calcFlow(opts.qWatt, opts.t1, opts.t2, { useMagC: !!opts.useMagC });
      if (!flow.valid) return { ok: false, error: 'Suv sarfi G > 0 kg/soat yoki issiqlik yuklamasi Q > 0 bo‘lishi kerak.', flow: flow, series: S, dn: dn };
    }

    var dp = +opts.dpKpa;
    if (!Number.isFinite(dp) || !(dp > 0)) return { ok: false, error: 'Bosim farqi ΔP > 0 kPa bo‘lishi kerak.', flow: flow, series: S, dn: dn };

    var dpNoiseLimit = S.dpMaxNoise || RAD_DP_MAX_KPA;
    var noiseWarn = dp > dpNoiseLimit;
    var dpCircuit = (+opts.dpCircuitKpa > dp) ? +opts.dpCircuitKpa : dp * 2;
    var authority = +(dp / dpCircuit).toFixed(2);
    var shapeKeys = Object.keys(S.shapes || {});
    var shape = (opts.shape && S.shapes[opts.shape]) ? opts.shape : shapeKeys[0];
    var articleText = (S.shapes && S.shapes[shape]) ? S.shapes[shape] : S.name;
    var effKvs = (shape === 'togri' && D.kvsStraight != null) ? D.kvsStraight : D.kvs;

    var res = {
      ok: true,
      series: S,
      brand: BRAND_MAP[S.brand],
      dn: dn,
      shape: shape,
      articleText: articleText,
      flow: flow,
      dpKpa: dp,
      dpNoiseLimit: dpNoiseLimit,
      noiseWarn: noiseWarn,
      authority: authority,
      authorityWarn: authority < 0.30,
      status: 'ok',
      statusText: 'Sozlandi',
      settingLabel: '—',
      settingInterp: null,
      kvReq: +(flow.gKgH / (100 * Math.sqrt(dp))).toFixed(4),
      kvPicked: null,
      kvs: effKvs,
      dpActualKpa: null,
      shortfallPct: 0,
      returnValveResult: null,
      guide: ''
    };

    // --- A) AFC Avto-oqim cheklagich rejimi (IMI Eclipse, Danfoss RA-DV, Giacomini DB, IVAR Harmonia, RBM 3563) ---
    if (S.mode === 'afc') {
      var steps = D.afcSteps || [];
      var maxLh = steps.length ? steps[steps.length - 1][0] : 0;
      if (flow.gLh > maxLh + 1e-6) {
        res.status = 'small';
        res.statusText = 'kichik (oqim > ' + maxLh + ' l/soat)';
        res.settingLabel = 'kichik';
        res.shortfallPct = +((1 - maxLh / flow.gLh) * 100).toFixed(1);
        res.guide = 'Radiator sarfi ' + flow.gLh.toFixed(1) + ' l/soat, bu ' + S.name + ' maksimumidan (' + maxLh + ' l/soat) katta. Kattaroq kran yoki ikki kichik radiatorga bo‘ling.';
        return res;
      }
      var rawAfc = interpAfcSettingRaw(steps, flow.gLh);
      var hAfcHalf = roundSettingHalf(rawAfc, steps[0][1], steps[steps.length - 1][1]);
      var afcFlowHalf = +flowAtAfcSetting(steps, hAfcHalf).toFixed(1);
      var minReqDp = dpMinAtAfcSetting(steps, hAfcHalf, S.dpMin);
      res.settingInterp = formatInterp(rawAfc, hAfcHalf);
      res.settingLabel = String(hAfcHalf) + ' (' + afcFlowHalf + ' l/soat)';
      res.settingValue = hAfcHalf;
      res.afcFlowLh = afcFlowHalf;
      res.dpMinReq = minReqDp;
      if (dp < minReqDp) {
        res.status = 'low_dp';
        res.statusText = 'ΔP past (< ' + minReqDp + ' kPa)';
        res.guide = S.name + ' ni «' + hAfcHalf + '» (' + afcFlowHalf + ' l/soat) ga qo‘ying, lekin nasos bosimi ΔP ≥ ' + minReqDp + ' kPa bo‘lishi shart (hozir ' + dp.toFixed(1) + ' kPa).';
      } else if (noiseWarn) {
        res.status = 'noise';
        res.statusText = 'Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)';
        res.guide = S.name + ' ni «' + hAfcHalf + '» (' + afcFlowHalf + ' l/soat) ga qo‘ying. DIQQAT: ΔP=' + dp.toFixed(1) + ' kPa > ' + dpNoiseLimit + ' kPa — shovqin bo‘ladi!';
      } else {
        res.guide = S.name + ' halqasini «' + hAfcHalf + '» (' + afcFlowHalf + ' l/soat) pozitsiyasiga buring. ' + S.wrench + '.';
      }
      return res;
    }

    // --- B) Fixed-Kv podacha + Obratka lockshield orqali balanslash (ITAP 894/896, Giacomini TG, FAR 1617) ---
    if (S.mode === 'fixed_kv_return_bal') {
      var kvPod = (opts.xpMode === '1K' && D.kvFixedXp1K) ? D.kvFixedXp1K : (D.kvFixedXp2K || effKvs);
      var reqPod = res.kvReq;
      if (reqPod > effKvs + 1e-9) {
        var gMaxPodKvs = effKvs * 100 * Math.sqrt(dp);
        res.status = 'small';
        res.statusText = 'kichik (Kv_req > Kvs)';
        res.settingLabel = 'kichik';
        res.shortfallPct = +((1 - gMaxPodKvs / flow.gKgH) * 100).toFixed(1);
        res.guide = S.name + ' Kvs=' + effKvs + ' dan katta (Kv_req=' + reqPod.toFixed(3) + '). DN ni oshiring.';
        return res;
      }
      // Podachada ketadigan bosim (kPa): ΔP_pod = (G_kg_h / (100 * Kv_pod))^2
      var dpPod = Math.pow(flow.gKgH / (100 * kvPod), 2);
      var dpObr = dp - dpPod;
      var retSeries = SERIES_MAP[S.pairReturnId];
      if (dpObr <= 0.2) {
        // Podacha deyarli butun bosimni yedi; obratka to'liq ochiq
        res.kvPicked = kvPod;
        res.dpActualKpa = +dpPod.toFixed(2);
        if (reqPod > kvPod + 1e-9) {
          var gMaxPod = kvPod * 100 * Math.sqrt(dp);
          var kamPod = +((1 - gMaxPod / flow.gKgH) * 100).toFixed(1);
          res.status = 'open';
          res.shortfallPct = kamPod;
          res.statusText = 'ochiq (podacha Xp chegarada: ' + kamPod + '% kam)';
          res.settingLabel = 'ochiq (obratka T.O.)';
          res.guide = S.name + ' (Kv=' + kvPod + ') to‘liq ochiq obratkada ham ' + kamPod + '% oqim yetmaydi. ΔP ni oshiring yoki prednastroykali kattaroq seriya tanlang.';
        } else {
          res.status = noiseWarn ? 'noise' : 'ok';
          res.statusText = noiseWarn ? ('Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)') : 'Podacha yetarli, obratka to‘liq ochiq';
          res.settingLabel = 'Obratka: T.O. (to‘liq ochiq)';
          res.guide = S.name + ' da ichki prednastroyka yo‘q (Kv=' + kvPod + '). Juft obratkani (' + (retSeries ? retSeries.name : 'detentore') + ') to‘liq oching.' + (noiseWarn ? ' DIQQAT: ΔP=' + dp.toFixed(1) + ' kPa > ' + dpNoiseLimit + ' kPa!' : '');
        }
        return res;
      }
      if (retSeries) {
        var retDn = retSeries.dns[dn] ? dn : Object.keys(retSeries.dns)[0];
        var retD = retSeries.dns[retDn];
        var retSet = valveSet(retD, flow.gKgH, dpObr);
        if (retSet && retSet.small) {
          var gMaxRetKvs = retD.kvs * 100 * Math.sqrt(dpObr);
          var kamRetSmall = +((1 - gMaxRetKvs / flow.gKgH) * 100).toFixed(1);
          res.status = 'small';
          res.shortfallPct = kamRetSmall;
          res.statusText = 'kichik (obratka Kvs=' + retD.kvs + ' yetmaydi)';
          res.settingLabel = 'kichik (obratka)';
          res.kvPicked = retD.kvs;
          res.dpActualKpa = +(dpPod + Math.pow(flow.gKgH / (100 * retD.kvs), 2)).toFixed(2);
          res.guide = S.name + ' (ΔP_pod=' + dpPod.toFixed(1) + ' kPa) dan keyin qolgan ' + dpObr.toFixed(1) + ' kPa uchun juft obratka (' + retSeries.name + ' ' + retDn + ', Kvs=' + retD.kvs + ') kichik (Kv_req=' + retSet.req.toFixed(3) + '). Kattaroq DN tanlang.';
          return res;
        }
        if (retSet && retSet.open) {
          var lastRet = maxKvEntry(retD.g) || retD.g[retD.g.length - 1];
          var gMaxRet = lastRet[0] * 100 * Math.sqrt(dpObr);
          var kamRetOpen = +((1 - gMaxRet / flow.gKgH) * 100).toFixed(1);
          res.status = 'open';
          res.shortfallPct = kamRetOpen;
          res.statusText = 'ochiq (obratka Max: ' + kamRetOpen + '% kam)';
          res.settingLabel = 'ochiq (obratka Max)';
          res.kvPicked = lastRet[0];
          res.dpActualKpa = +(dpPod + Math.pow(flow.gKgH / (100 * lastRet[0]), 2)).toFixed(2);
          res.returnValveResult = {
            series: retSeries,
            dn: retDn,
            dpObrKpa: +dpObr.toFixed(2),
            turns: lastRet[1],
            turnsInterp: lastRet[1],
            kvReq: +retSet.req.toFixed(4),
            kvPicked: lastRet[0]
          };
          res.guide = S.name + ' bilan juft obratka (' + retSeries.name + ' ' + retDn + ') to‘liq ochiq holatda ham (' + lastRet[1] + ' ayl., Kv=' + lastRet[0] + ') oqim ' + kamRetOpen + '% yetmaydi. Kattaroq DN yoki ΔP tanlang.';
          return res;
        }
        if (retSet) {
          var maxRetEntry = maxKvEntry(retD.g);
          var rawRetPos = interpSettingRaw(retD.g, retSet.req);
          var hRetHalf = roundSettingHalf(rawRetPos, retD.g[0][1], maxRetEntry ? maxRetEntry[1] : null);
          var retInterp = formatInterp(rawRetPos, hRetHalf);
          var kvRetPicked = kvAtSetting(retD.g, hRetHalf);
          res.settingValue = hRetHalf;
          res.settingLabel = String(hRetHalf) + ' ayl. (obratka)';
          res.settingInterp = retInterp;
          res.kvPicked = kvRetPicked;
          res.dpActualKpa = +(dpPod + Math.pow(flow.gKgH / (100 * kvRetPicked), 2)).toFixed(2);
          res.returnValveResult = {
            series: retSeries,
            dn: retDn,
            dpObrKpa: +dpObr.toFixed(2),
            turns: hRetHalf,
            turnsInterp: retInterp,
            kvReq: +retSet.req.toFixed(4),
            kvPicked: kvRetPicked
          };
          res.guide = S.name + ' da prednastroyka yo‘q (Kv=' + kvPod + ', ΔP_pod=' + dpPod.toFixed(1) + ' kPa). Qolgan ' + dpObr.toFixed(1) + ' kPa ni ' + retSeries.name + ' (' + retDn + ') da ' + hRetHalf + ' aylanish ochib balanslang (' + retSeries.wrench + ').';
          if (noiseWarn) {
            res.status = 'noise';
            res.statusText = 'Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)';
          }
          return res;
        }
      }
      res.status = noiseWarn ? 'noise' : 'ok';
      res.settingLabel = 'Obratka: Max';
      res.kvPicked = kvPod;
      res.dpActualKpa = +dpPod.toFixed(2);
      res.guide = S.name + ' (Kv=' + kvPod + ') uchun juft obratkani to‘liq oching.';
      return res;
    }

    // --- C) Standart Kv jadvali (prednastroykali TRV, Lockshield yoki H-blok) ---
    var gTable = D.g;
    if (shape === 'togri' && D.gStraight) gTable = D.gStraight;
    if (opts.xpMode === '1K' && D.gXp1K) gTable = D.gXp1K;
    var V = { kvs: effKvs, g: gTable };
    var vs = valveSet(V, flow.gKgH, dp);
    if (!vs) return { ok: false, error: 'Hisob amalga oshmadi.' };

    if (vs.small) {
      res.status = 'small';
      res.statusText = 'kichik (Kv_req > Kvs)';
      res.settingLabel = 'kichik';
      var gMaxKvs = effKvs * 100 * Math.sqrt(dp);
      res.shortfallPct = +((1 - gMaxKvs / flow.gKgH) * 100).toFixed(1);
      res.guide = 'Kerakli Kv=' + vs.req.toFixed(3) + ' > Kvs=' + effKvs + '. Kattaroq DN yoki boshqa seriya tanlang.';
      return res;
    }

    if (vs.open) {
      var lastG = maxKvEntry(gTable) || gTable[gTable.length - 1];
      var gMax = lastG[0] * 100 * Math.sqrt(dp);
      var kamPct = (1 - gMax / flow.gKgH) * 100;
      res.status = 'open';
      res.statusText = 'ochiq (I419: ' + kamPct.toFixed(1) + '% kam)';
      res.settingLabel = 'ochiq';
      res.kvPicked = lastG[0];
      res.shortfallPct = +kamPct.toFixed(1);
      res.dpActualKpa = +Math.pow(flow.gKgH / (100 * lastG[0]), 2).toFixed(2);
      res.guide = 'To‘liq ochiq pozitsiyada (' + lastG[1] + ', Kv=' + lastG[0] + ') ham oqim ' + kamPct.toFixed(1) + '% yetmaydi (ΔP ni oshiring yoki Kvs kattaroq kran tanlang).';
      return res;
    }

    var maxGEntry = maxKvEntry(gTable);
    var rawPos = interpSettingRaw(gTable, vs.req);
    var hHalf = roundSettingHalf(rawPos, gTable[0][1], maxGEntry ? maxGEntry[1] : null);
    var hInterp = formatInterp(rawPos, hHalf);
    var kvPickedHalf = kvAtSetting(gTable, hHalf);
    res.settingValue = hHalf;
    res.settingInterp = hInterp;
    res.settingLabel = String(hHalf) + (S.settingUnit === 'aylanish' ? ' ayl.' : '');
    res.kvPicked = kvPickedHalf;
    res.dpActualKpa = +Math.pow(flow.gKgH / (100 * kvPickedHalf), 2).toFixed(2);
    if (noiseWarn) {
      res.status = 'noise';
      res.statusText = 'Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)';
      res.guide = S.name + ' (' + dn + ') ni «' + hHalf + '» ga sozlang. OGOHLANTIRISH: ΔP=' + dp.toFixed(1) + ' kPa > ' + dpNoiseLimit + ' kPa — klapan shovqin qiladi!';
    } else {
      res.guide = S.name + ' (' + dn + ') ni «' + hHalf + '» ga sozlang (' + S.wrench + ').';
    }
    return res;
  }

  /* ========================================================================
     3. KO'P RADIATORLI VETKA / KOLLEKTOR GIDRAVLIK BALANSLASh
     ======================================================================== */
  // radiators: [{ name, dpKpa, gKgH?, qWatt?, dn? }]
  function calcBranch(radiators, opts) {
    opts = opts || {};
    var t1 = Number.isFinite(+opts.t1) ? +opts.t1 : 75;
    var t2 = Number.isFinite(+opts.t2) ? +opts.t2 : 65;
    var seriesId = opts.seriesId || 'imi_vexact2';
    var dn = opts.dn || 'DN15';
    var shape = opts.shape || 'burchak';
    var rows = [];
    var sumQ = 0, sumG = 0, maxDp = 0;
    var warnNoise = 0, warnSmall = 0, warnOpen = 0, warnLowDp = 0;

    (radiators || []).forEach(function (r) {
      var dp = +r.dpKpa || 0;
      if (dp > maxDp) maxDp = dp;
    });
    var dpCircuit = opts.dpCircuitKpa || (maxDp * 1.6);

    (radiators || []).forEach(function (r, idx) {
      var q = +r.qWatt || 0;
      var dp = +r.dpKpa;
      var hasG = r.gKgH !== undefined && r.gKgH !== null && r.gKgH !== '';
      sumQ += q;
      var calc = calcValve({
        seriesId: r.seriesId || seriesId,
        dn: r.dn || dn,
        shape: r.shape || shape,
        gKgH: hasG ? +r.gKgH : undefined,
        qWatt: hasG ? undefined : q,
        t1: t1,
        t2: t2,
        dpKpa: dp,
        dpCircuitKpa: dpCircuit,
        useMagC: !!opts.useMagC
      });
      if (calc.ok) sumG += calc.flow.gKgH;
      if (calc.noiseWarn) warnNoise++;
      if (calc.status === 'small') warnSmall++;
      if (calc.status === 'open') warnOpen++;
      if (calc.status === 'low_dp') warnLowDp++;
      rows.push({
        index: idx + 1,
        name: r.name || ('Radiator ' + (idx + 1)),
        gKgH: hasG ? r.gKgH : (calc.ok ? +calc.flow.gKgH.toFixed(1) : 0),
        qWatt: q,
        dpKpa: r.dpKpa,
        calc: calc
      });
    });

    // Smeta jamlama
    var S = SERIES_MAP[seriesId];
    var pairRet = S && S.pairReturnId ? SERIES_MAP[S.pairReturnId] : null;
    var bom = [];
    if (S && rows.length) {
      bom.push({
        role: S.categoryLabel,
        brand: BRAND_MAP[S.brand].shortName,
        model: S.name,
        dn: dn,
        article: (S.shapes && S.shapes[shape]) ? S.shapes[shape] : S.name,
        qty: rows.length,
        headThread: S.headThread
      });
      if (pairRet && S.role !== 'hblock_50mm' && S.role !== 'return_lockshield') {
        var rSh = pairRet.shapes[shape] || pairRet.shapes[Object.keys(pairRet.shapes)[0]];
        bom.push({
          role: pairRet.categoryLabel,
          brand: BRAND_MAP[pairRet.brand].shortName,
          model: pairRet.name,
          dn: dn,
          article: rSh,
          qty: rows.length,
          headThread: pairRet.headThread
        });
      }
      if (S.role && S.role.indexOf('supply_trv') === 0) {
        bom.push({
          role: 'Termostatik golovka',
          brand: BRAND_MAP[S.brand].shortName,
          model: S.headThread + ' mos termogolovka',
          dn: '—',
          article: S.headThread,
          qty: rows.length,
          headThread: S.headThread
        });
      }
    }

    return {
      rows: rows,
      summary: {
        count: rows.length,
        sumQKw: +(sumQ / 1000).toFixed(2),
        sumGKgH: +sumG.toFixed(1),
        maxDpKpa: +maxDp.toFixed(2),
        warnNoise: warnNoise,
        warnSmall: warnSmall,
        warnOpen: warnOpen,
        warnLowDp: warnLowDp
      },
      bom: bom
    };
  }

  // =========================================================================
  // 8. ZAVOD NOMOGRAMMA PIKSEL KALIBRATSIYASI (61 ta seriya×DN, 39 ta PNG)
  // Har bir grafikning haqiqiy o'q chegaralari (L,T,R,B) va dekada ankorlari
  // =========================================================================
  var NOMO_CALIB = {
    'zavod_img/crop_herz_ts90v.png': {
      natW: 1665, natH: 2441,
      charts: {
        def: { label: 'HERZ TS-90-V (DN10/DN15)', L: 262, T: 490, R: 1462, B: 2211, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 262, xv0: 1, x1: 1462, xv1: 1000, y0: 2211, yv0: 0.01, y1: 490, yv1: 100, bx: [1, 1000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_herz_ts98v.png': {
      natW: 1706, natH: 2441,
      charts: {
        def: { label: 'HERZ TS-98-V (DN15)', L: 249, T: 501, R: 1371, B: 2179, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 249, xv0: 10, x1: 1371, xv1: 1000, y0: 2179, yv0: 0.1, y1: 501, yv1: 100, bx: [10, 1000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_herz_tsfv.png': {
      natW: 1587, natH: 2300,
      charts: {
        def: { label: 'HERZ TS-FV (DN15)', L: 324, T: 463, R: 1270, B: 1725, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 324, xv0: 1, x1: 1270, xv1: 1000, y0: 1725, yv0: 0.01, y1: 463, yv1: 100, bx: [1, 1000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_herz_rl5.png': {
      natW: 1547, natH: 2216,
      charts: {
        def: { label: 'HERZ RL-5 (3924, 90° burilgan o‘q)', L: 216, T: 298, R: 1348, B: 1061, xRole: 'dp', yRole: 'flow', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 216, xv0: 100, x1: 1348, xv1: 0.01, y0: 1061, yv0: 10, y1: 298, yv1: 5000, bx: [0.01, 100], by: [10, 5000] }
      }
    },
    'zavod_img/crop_imi_vexact2.png': {
      natW: 1785, natH: 1739,
      charts: {
        def: { label: 'IMI Heimeier V-exact II (P-band 2.0 K)', L: 986, T: 260, R: 1701, B: 930, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 986, xv0: 1, x1: 1701, xv1: 500, y0: 930, yv0: 0.1, y1: 260, yv1: 50, bx: [1, 500], by: [0.1, 50] }
      }
    },
    'zavod_img/crop_imi_eclipse.png': {
      natW: 1765, natH: 1767,
      charts: {
        def: { label: 'IMI Heimeier Eclipse AFC (10..150 l/soat)', L: 105, T: 98, R: 787, B: 539, xRole: 'dp', yRole: 'flow', flowUnit: 'lh', xScale: 'lin', yScale: 'lin', x0: 105, xv0: 0, x1: 759, xv1: 60, y0: 539, yv0: 0, y1: 98, yv1: 160, bx: [0, 62.5], by: [0, 160] }
      }
    },
    'zavod_img/crop_imi_calypso_exact.png': {
      natW: 1765, natH: 1964,
      charts: {
        def: { label: 'IMI Heimeier Calypso exact (P-band 2.0 K)', L: 985, T: 210, R: 1689, B: 914, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 985, xv0: 1, x1: 1689, xv1: 500, y0: 914, yv0: 0.1, y1: 210, yv1: 50, bx: [1, 500], by: [0.1, 50] }
      }
    },
    'zavod_img/crop_imi_regutec.png': {
      natW: 1785, natH: 1459,
      charts: {
        def: { label: 'IMI Heimeier Regulux / Regutec (DN15)', L: 789, T: 275, R: 1601, B: 927, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 789, xv0: 2, x1: 1601, xv1: 2000, y0: 927, yv0: 0.1, y1: 275, yv1: 60, bx: [2, 2000], by: [0.1, 60] }
      }
    },
    'zavod_img/crop_imi_multilux.png': {
      natW: 1785, natH: 1851,
      charts: {
        def: { label: 'IMI Heimeier Multilux (xp 2.0 K)', L: 452, T: 192, R: 1369, B: 1109, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 452, xv0: 1, x1: 1369, xv1: 500, y0: 1109, yv0: 0.1, y1: 192, yv1: 50, bx: [1, 500], by: [0.1, 50] }
      }
    },
    'zavod_img/crop_ivar_vd_vs_n_dn10.png': {
      natW: 1960, natH: 1830,
      charts: {
        pos5: { label: 'IVAR VD/VS DN10 (Pos. 5, -2K)', L: 147, T: 103, R: 841, B: 944, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 147, xv0: 10, x1: 707, xv1: 1000, y0: 944, yv0: 0.1, y1: 103, yv1: 100, bx: [10, 3000], by: [0.1, 100] },
        pos6: { label: 'IVAR VD/VS DN10 (Pos. 6, -2K)', L: 1119, T: 103, R: 1812, B: 944, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 1119, xv0: 10, x1: 1679, xv1: 1000, y0: 944, yv0: 0.1, y1: 103, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_ivar_vd_vs_n.png': {
      natW: 1587, natH: 1487,
      charts: {
        pos5: { label: 'IVAR VD/VS DN15/20 (Pos. 5, -2K)', L: 128, T: 111, R: 683, B: 784, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 128, xv0: 10, x1: 576, xv1: 1000, y0: 784, yv0: 0.1, y1: 111, yv1: 100, bx: [10, 3000], by: [0.1, 100] },
        pos6: { label: 'IVAR VD/VS DN15/20 (Pos. 6, -2K)', L: 906, T: 111, R: 1460, B: 784, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 906, xv0: 10, x1: 1354, xv1: 1000, y0: 784, yv0: 0.1, y1: 111, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_ivar_harmonia.png': {
      natW: 1547, natH: 1206,
      charts: {
        def: { label: 'IVAR Harmonia AFC (nominal flow)', L: 189, T: 270, R: 635, B: 533, xRole: 'dp', yRole: 'flow', flowUnit: 'lh', xScale: 'breaks', yScale: 'lin', x0: 189, xv0: 0, x1: 635, xv1: 60, y0: 533, yv0: 0, y1: 270, yv1: 120, xBreaks: [[0,0],[5,0.166],[10,0.314],[20,0.451],[30,0.588],[40,0.726],[50,0.863],[60,1]], bx: [0, 60], by: [0, 120] }
      }
    },
    'zavod_img/crop_ivar_dd_ds_dn10.png': {
      natW: 1329, natH: 1992,
      charts: {
        def: { label: 'IVAR DD/DS DN10', L: 164, T: 329, R: 1153, B: 1526, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 164, xv0: 10, x1: 1153, xv1: 3000, y0: 1526, yv0: 0.1, y1: 329, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_ivar_dd_ds.png': {
      natW: 1329, natH: 1992,
      charts: {
        def: { label: 'IVAR DD/DS DN15', L: 167, T: 268, R: 1146, B: 1453, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 167, xv0: 10, x1: 1146, xv1: 3000, y0: 1453, yv0: 0.1, y1: 268, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_ivar_dd_ds_dn20.png': {
      natW: 1329, natH: 1992,
      charts: {
        def: { label: 'IVAR DD/DS DN20', L: 170, T: 246, R: 1152, B: 1435, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 170, xv0: 10, x1: 1152, xv1: 3000, y0: 1435, yv0: 0.1, y1: 246, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_ivar_optima_50.png': {
      natW: 1349, natH: 1880,
      charts: {
        def: { label: 'IVAR Optima / Multifour (50 mm H-blok)', L: 179, T: 181, R: 1154, B: 1361, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 179, xv0: 10, x1: 1154, xv1: 3000, y0: 1361, yv0: 0.1, y1: 181, yv1: 100, bx: [10, 3000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_rbm_2640.png': {
      natW: 1785, natH: 1599,
      charts: {
        def: { label: 'RBM Titano KV / Serie 2640', L: 178, T: 227, R: 1228, B: 1427, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 178, xv0: 1, x1: 1228, xv1: 10000, y0: 1427, yv0: 0.01, y1: 227, yv1: 100, bx: [1, 10000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_rbm_3563_afc.png': {
      natW: 1745, natH: 2357,
      charts: {
        def: { label: 'RBM Dynamic KV AFC (Con comando termostatico)', L: 125, T: 1524, R: 1331, B: 2302, xRole: 'dp', yRole: 'flow', flowUnit: 'lh', xScale: 'lin', yScale: 'lin', x0: 125, xv0: 0, x1: 1331, xv1: 60, y0: 2302, yv0: 0, y1: 1524, yv1: 140, bx: [0, 60], by: [0, 140] }
      }
    },
    'zavod_img/crop_rbm_detentore.png': {
      natW: 1765, natH: 1346,
      charts: {
        def: { label: 'RBM Detentore (24/29/2690)', L: 187, T: 233, R: 1036, B: 1135, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 187, xv0: 10, x1: 1036, xv1: 10000, y0: 1135, yv0: 0.01, y1: 233, yv1: 100, bx: [10, 10000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_rbm_hblock_50.png': {
      natW: 1785, natH: 1599,
      charts: {
        def: { label: 'RBM H-blok 50 mm (1105/3876)', L: 178, T: 227, R: 1228, B: 1427, xRole: 'flow', yRole: 'dp', flowUnit: 'kgh', xScale: 'log', yScale: 'log', x0: 178, xv0: 1, x1: 1228, xv1: 10000, y0: 1427, yv0: 0.01, y1: 227, yv1: 100, bx: [1, 10000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_gia_ptg.png': {
      natW: 1060, natH: 2665,
      charts: {
        def: { label: 'Giacomini R401PTG / R402PTG (mm H2O)', L: 176, T: 53, R: 915, B: 792, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 176, xv0: 10, x1: 915, xv1: 1000, y0: 792, yv0: 0.0980665, y1: 53, yv1: 9.80665, bx: [10, 1000], by: [0.0980665, 9.80665] }
      }
    },
    'zavod_img/crop_gia_db.png': {
      natW: 1745, natH: 1262,
      charts: {
        def: { label: 'Giacomini R401DB (Thermostatic head 2K)', L: 997, T: 127, R: 1641, B: 680, xRole: 'dp', yRole: 'flow', flowUnit: 'lh', xScale: 'lin', yScale: 'lin', x0: 997, xv0: 0, x1: 1641, xv1: 150, y0: 680, yv0: 0, y1: 127, yv1: 250, bx: [0, 150], by: [0, 250] }
      }
    },
    'zavod_img/crop_gia_tg.png': {
      natW: 1488, natH: 2132,
      charts: {
        def: { label: 'Giacomini R401TG / R402TG (R401X132-R401X133)', L: 137, T: 699, R: 714, B: 1274, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 137, xv0: 10, x1: 714, xv1: 1000, y0: 1274, yv0: 0.0980665, y1: 699, yv1: 9.80665, bx: [10, 1000], by: [0.0980665, 9.80665] }
      }
    },
    'zavod_img/crop_gia_r16_r17.png': {
      natW: 1745, natH: 2076,
      charts: {
        dn10: { label: 'Giacomini R16/R17 DN10 (R16X032)', L: 105, T: 165, R: 764, B: 671, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 105, xv0: 10, x1: 764, xv1: 1000, y0: 671, yv0: 0.1, y1: 165, yv1: 10, bx: [10, 1000], by: [0.1, 10] },
        dn15: { label: 'Giacomini R16/R17 DN15 (R16X033)', L: 993, T: 165, R: 1652, B: 670, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 993, xv0: 10, x1: 1652, xv1: 1000, y0: 670, yv0: 0.1, y1: 165, yv1: 10, bx: [10, 1000], by: [0.1, 10] }
      }
    },
    'zavod_img/crop_gia_r387_r388.png': {
      natW: 1706, natH: 1403,
      charts: {
        def: { label: 'Giacomini R388 H-blok 50 mm (DN15)', L: 966, T: 74, R: 1646, B: 620, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 966, xv0: 10, x1: 1646, xv1: 1000, y0: 620, yv0: 0.0980665, y1: 74, yv1: 19.6133, bx: [10, 1000], by: [0.0980665, 19.6133] }
      }
    },
    'zavod_img/crop_dan_ran_dn10.png': {
      natW: 1615, natH: 1200,
      charts: {
        def: { label: 'Danfoss RA-N DN10 (Δp [bar] × Q [l/s])', L: 243, T: 204, R: 1048, B: 1055, xRole: 'dp', yRole: 'flow', flowUnit: 'ls', xScale: 'log', yScale: 'log', x0: 243, xv0: 1, x1: 1048, xv1: 100, y0: 1055, yv0: 0.001, y1: 204, yv1: 0.3, bx: [1, 100], by: [0.001, 0.3] }
      }
    },
    'zavod_img/crop_dan_ran.png': {
      natW: 1309, natH: 1724,
      charts: {
        def: { label: 'Danfoss RA-N DN15 (RA 2000)', L: 228, T: 179, R: 1188, B: 1043, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 228, xv0: 4, x1: 1188, xv1: 1000, y0: 1043, yv0: 1, y1: 179, yv1: 100, bx: [4, 1000], by: [1, 100] }
      }
    },
    'zavod_img/crop_dan_ran_dn20.png': {
      natW: 1309, natH: 1591,
      charts: {
        def: { label: 'Danfoss RA-N DN20', L: 221, T: 98, R: 1151, B: 780, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 332, xv0: 10, x1: 1016, xv1: 1000, y0: 780, yv0: 1, y1: 98, yv1: 100, bx: [4.74, 2490], by: [1, 100] }
      }
    },
    'zavod_img/crop_dan_radv.png': {
      natW: 1346, natH: 1556,
      charts: {
        def: { label: 'Danfoss RA-DV Dynamic Valve (10..60 kPa)', L: 394, T: 121, R: 1060, B: 808, xRole: 'dp', yRole: 'flow', flowUnit: 'lh', xScale: 'lin', yScale: 'lin', x0: 394, xv0: 0, x1: 1060, xv1: 60, y0: 808, yv0: 0, y1: 121, yv1: 160, bx: [0, 60], by: [0, 160] }
      }
    },
    'zavod_img/crop_dan_rlvs.png': {
      natW: 1745, natH: 3966,
      charts: {
        dn10: { label: 'Danfoss RLV DN10', L: 205, T: 179, R: 1550, B: 1066, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 205, xv0: 10, x1: 1204, xv1: 1000, y0: 1066, yv0: 1, y1: 567, yv1: 10, bx: [10, 5000], by: [1, 60] },
        dn15: { label: 'Danfoss RLV DN15', L: 188, T: 1340, R: 1576, B: 2210, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 188, xv0: 10, x1: 1218, xv1: 1000, y0: 2210, yv0: 1, y1: 1720, yv1: 10, bx: [10, 5000], by: [1, 60] },
        dn20: { label: 'Danfoss RLV DN20', L: 214, T: 2565, R: 1561, B: 3414, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 214, xv0: 10, x1: 1213, xv1: 1000, y0: 3414, yv0: 1, y1: 2914, yv1: 10, bx: [10, 5000], by: [1, 60] }
      }
    },
    'zavod_img/crop_dan_rlvks.png': {
      natW: 1309, natH: 1525,
      noGrid: true,
      reason: 'Zavod pasport jadvali (bu katalog sahifasida grafik o‘qi chop etilmagan)'
    },
    'zavod_img/crop_far_1618_1638.png': {
      natW: 2030, natH: 2580,
      charts: {
        s1638_dn10: { label: 'FAR Art. 1638/1648 3/8" (to‘g‘ri, DN10)', L: 134, T: 135, R: 949, B: 1074, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 134, xv0: 10, x1: 949, xv1: 10000, y0: 1074, yv0: 0.1, y1: 135, yv1: 100, bx: [10, 10000], by: [0.1, 100] },
        s1618_dn10: { label: 'FAR Art. 1618/1628 3/8" (burchak, DN10)', L: 1157, T: 109, R: 1963, B: 1073, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 1157, xv0: 10, x1: 1963, xv1: 10000, y0: 1073, yv0: 0.1, y1: 109, yv1: 100, bx: [10, 10000], by: [0.1, 100] },
        s1638_dn15: { label: 'FAR Art. 1638/1648 1/2" (to‘g‘ri, DN15)', L: 122, T: 1427, R: 946, B: 2284, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 122, xv0: 10, x1: 946, xv1: 10000, y0: 2064, yv0: 1.0, y1: 1427, yv1: 100, bx: [10, 10000], by: [0.2, 100] },
        s1618_dn15: { label: 'FAR Art. 1618/1628 1/2" (burchak, DN15)', L: 1128, T: 1420, R: 1957, B: 2226, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 1128, xv0: 10, x1: 1945, xv1: 10000, y0: 2058, yv0: 1.0, y1: 1420, yv1: 100, bx: [10, 10000], by: [0.3, 100] }
      }
    },
    'zavod_img/crop_far_1617_1627.png': {
      natW: 1666, natH: 2469,
      charts: {
        def: { label: 'FAR Art. 1615/1625 1/2" (s-2K / TA)', L: 120, T: 1849, R: 713, B: 2294, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 120, xv0: 10, x1: 713, xv1: 10000, y0: 2165, yv0: 1.0, y1: 1921, yv1: 10.0, bx: [10, 10000], by: [0.3, 20] }
      }
    },
    'zavod_img/crop_far_1410_1415.png': {
      natW: 1666, natH: 1711,
      charts: {
        dn10: { label: 'FAR Art. 1300/1400 3/8" (DN10)', L: 1001, T: 73, R: 1629, B: 592, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 1001, xv0: 10, x1: 1629, xv1: 10000, y0: 409, yv0: 1.0, y1: 150, yv1: 10.0, bx: [10, 10000], by: [0.2, 20] },
        dn15: { label: 'FAR Art. 1300/1400 1/2" (DN15)', L: 117, T: 943, R: 752, B: 1464, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 117, xv0: 10, x1: 752, xv1: 10000, y0: 1280, yv0: 1.0, y1: 1019, yv1: 10.0, bx: [10, 10000], by: [0.2, 20] }
      }
    },
    'zavod_img/crop_far_1433_1434.png': {
      natW: 1192, natH: 1666,
      noGrid: true,
      reason: 'Zavod pasport jadvali (bu katalog sahifasida grafik o‘qi chop etilmagan)'
    },
    'zavod_img/crop_itap_894_897.png': {
      natW: 1706, natH: 2160,
      charts: {
        def: { label: 'ITAP Art. 896/897 (-2K)', L: 142, T: 559, R: 1617, B: 1637, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 142, xv0: 10, x1: 1617, xv1: 10000, y0: 1637, yv0: 0.1, y1: 559, yv1: 100, bx: [10, 10000], by: [0.1, 100] }
      }
    },
    'zavod_img/crop_itap_394_395.png': {
      natW: 1745, natH: 1683,
      charts: {
        def: { label: 'ITAP Art. 394/395 (3/8", 1/2", 3/4")', L: 234, T: 459, R: 1629, B: 1535, xRole: 'flow', yRole: 'dp', flowUnit: 'lh', xScale: 'log', yScale: 'log', x0: 234, xv0: 1, x1: 1629, xv1: 10000, y0: 1535, yv0: 0.01, y1: 459, yv1: 100, bx: [1, 10000], by: [0.01, 100] }
      }
    },
    'zavod_img/crop_itap_396_296.png': {
      natW: 3729, natH: 2300,
      noGrid: true,
      reason: 'Zavod pasport jadvali (bu katalog sahifasida grafik o‘qi chop etilmagan)'
    },
    'zavod_img/crop_itap_hblock_894.png': {
      natW: 1825, natH: 2553,
      noGrid: true,
      reason: 'Zavod pasport jadvali (bu katalog sahifasida grafik o‘qi chop etilmagan)'
    }
  };

  function resolveNomoSubChart(img, seriesId, dn, shape, settingVal) {
    var entry = NOMO_CALIB[img];
    if (!entry || entry.noGrid || !entry.charts) return null;
    var charts = entry.charts;
    if (seriesId === 'ivar_vd_vs_n') {
      var n = (typeof settingVal === 'number' && isFinite(settingVal)) ? settingVal : 6;
      return (n <= 5.25 && charts.pos5) ? charts.pos5 : (charts.pos6 || charts.def);
    }
    if (seriesId === 'gia_r16_r17') {
      return (dn === 'DN10' && charts.dn10) ? charts.dn10 : (charts.dn15 || charts.def);
    }
    if (seriesId === 'dan_rlvs') {
      if (dn === 'DN10' && charts.dn10) return charts.dn10;
      if (dn === 'DN20' && charts.dn20) return charts.dn20;
      return charts.dn15 || charts.def;
    }
    if (seriesId === 'far_1618_1638') {
      var k = (shape === 'togri' ? 's1638_' : 's1618_') + (dn === 'DN10' ? 'dn10' : 'dn15');
      return charts[k] || charts.s1618_dn15;
    }
    if (seriesId === 'far_1410_1415') {
      return (dn === 'DN10' && charts.dn10) ? charts.dn10 : (charts.dn15 || charts.def);
    }
    return charts.def || charts[Object.keys(charts)[0]];
  }

  function mapAxisCoord(v, p0, v0, p1, v1, scale, brk) {
    if (scale === 'breaks' && brk && brk.length >= 2) {
      if (v <= brk[0][0]) return p0 + brk[0][1] * (p1 - p0);
      if (v >= brk[brk.length - 1][0]) return p0 + brk[brk.length - 1][1] * (p1 - p0);
      for (var i = 0; i < brk.length - 1; i++) {
        if (v >= brk[i][0] && v <= brk[i + 1][0]) {
          var t = (v - brk[i][0]) / (brk[i + 1][0] - brk[i][0]);
          return p0 + (brk[i][1] + t * (brk[i + 1][1] - brk[i][1])) * (p1 - p0);
        }
      }
    }
    if (scale === 'log') {
      var safeV = Math.max(v, 1e-9);
      var tl = (Math.log(safeV) / Math.LN10 - Math.log(v0) / Math.LN10) / (Math.log(v1) / Math.LN10 - Math.log(v0) / Math.LN10);
      return p0 + tl * (p1 - p0);
    }
    var tn = (v - v0) / (v1 - v0);
    return p0 + tn * (p1 - p0);
  }

  /**
   * Zavod PNG nomogramma ustiga jonli kPa / kg·soat nuqtasini piksel koordinatasiga o'tkazish.
   * Barcha 61 (seriesId, dn) juftlik va 39 ta PNG uchun yagona manba.
   */
  function calcNomoPoint(seriesId, dn, shape, dpKpa, gKgH, settingVal) {
    var S = SERIES_MAP[seriesId];
    if (!S) return { ok: false, reason: 'Seriya topilmadi' };
    var dnUse = S.dns[dn] ? dn : Object.keys(S.dns)[0];
    var img = resolveSourceImg(seriesId, dnUse);
    var entry = NOMO_CALIB[img];
    if (!entry) return { ok: false, img: img, reason: 'Kalibratsiya yozuvi topilmadi' };
    if (entry.noGrid) {
      return {
        ok: false,
        noGrid: true,
        img: img,
        natW: entry.natW,
        natH: entry.natH,
        reason: entry.reason || 'Zavod pasport jadvali (bu katalog sahifasida grafik o‘qi chop etilmagan)'
      };
    }
    var sc = resolveNomoSubChart(img, seriesId, dnUse, shape, settingVal);
    if (!sc) return { ok: false, img: img, natW: entry.natW, natH: entry.natH, reason: 'Ost-grafik topilmadi' };

    var dp = +dpKpa;
    var g = +gKgH;
    if (!isFinite(dp) || dp <= 0 || !isFinite(g) || g <= 0) {
      return { ok: false, img: img, natW: entry.natW, natH: entry.natH, reason: 'ΔP yoki G musbat bo‘lishi kerak' };
    }
    var flowVal = g;
    if (sc.flowUnit === 'lh') flowVal = g / 0.97777;
    else if (sc.flowUnit === 'ls') flowVal = (g / 0.97777) / 3600;

    var xV = sc.xRole === 'flow' ? flowVal : dp;
    var yV = sc.yRole === 'flow' ? flowVal : dp;
    var rawPx = mapAxisCoord(xV, sc.x0, sc.xv0, sc.x1, sc.xv1, sc.xScale, sc.xBreaks);
    var rawPy = mapAxisCoord(yV, sc.y0, sc.yv0, sc.y1, sc.yv1, sc.yScale, null);

    var bxMin = Math.min(sc.bx[0], sc.bx[1]), bxMax = Math.max(sc.bx[0], sc.bx[1]);
    var byMin = Math.min(sc.by[0], sc.by[1]), byMax = Math.max(sc.by[0], sc.by[1]);
    var xOut = (xV < bxMin - 1e-6) || (xV > bxMax + 1e-6);
    var yOut = (yV < byMin - 1e-6) || (yV > byMax + 1e-6);

    var minPxX = Math.min(sc.L, sc.R), maxPxX = Math.max(sc.L, sc.R);
    var minPxY = Math.min(sc.T, sc.B), maxPxY = Math.max(sc.T, sc.B);
    var px = Math.min(Math.max(rawPx, minPxX), maxPxX);
    var py = Math.min(Math.max(rawPy, minPxY), maxPxY);

    var dpOut = sc.xRole === 'dp' ? xOut : yOut;
    var flowOut = sc.xRole === 'flow' ? xOut : yOut;
    var dpRange = sc.xRole === 'dp' ? (bxMin.toFixed(1) + '..' + bxMax.toFixed(1) + ' kPa') : (byMin.toFixed(1) + '..' + byMax.toFixed(1) + ' kPa');
    var fUnit = sc.flowUnit === 'ls' ? 'l/s' : (sc.flowUnit === 'lh' ? 'l/soat' : 'kg/soat');
    var fDec = sc.flowUnit === 'ls' ? 3 : 1;
    var flowRange = sc.xRole === 'flow' ? (bxMin + '..' + bxMax + ' ' + fUnit) : (byMin + '..' + byMax + ' ' + fUnit);
    var outReasons = [];
    if (dpOut) outReasons.push('ΔP=' + dp.toFixed(2) + ' kPa grafik o‘qidan tashqarida (' + dpRange + ')');
    if (flowOut) outReasons.push('G=' + flowVal.toFixed(fDec) + ' ' + fUnit + ' grafik o‘qidan tashqarida (' + flowRange + ')');

    return {
      ok: true,
      noGrid: false,
      img: img,
      natW: entry.natW,
      natH: entry.natH,
      L: sc.L,
      T: sc.T,
      R: sc.R,
      B: sc.B,
      px: +px.toFixed(2),
      py: +py.toFixed(2),
      rawPx: +rawPx.toFixed(2),
      rawPy: +rawPy.toFixed(2),
      xOutOfBounds: xOut,
      yOutOfBounds: yOut,
      inBounds: !xOut && !yOut,
      outReason: outReasons.join(' • '),
      xRole: sc.xRole,
      yRole: sc.yRole,
      flowUnit: sc.flowUnit,
      flowShownVal: +flowVal.toFixed(4),
      dpShownKpa: +dp.toFixed(3),
      gShownKgH: +g.toFixed(2),
      subLabel: sc.label
    };
  }

  return {
    MAG_C: MAG_C,
    RAD_DP_MAX_KPA: RAD_DP_MAX_KPA,
    BRANDS: BRANDS,
    SERIES: SERIES,
    BRAND_MAP: BRAND_MAP,
    SERIES_MAP: SERIES_MAP,
    NOMO_CALIB: NOMO_CALIB,
    waterProps: waterProps,
    calcFlow: calcFlow,
    valveSet: valveSet,
    roundSettingHalf: roundSettingHalf,
    interpSettingRaw: interpSettingRaw,
    kvAtSetting: kvAtSetting,
    formatInterp: formatInterp,
    interpSetting: interpSetting,
    resolveSourceImg: resolveSourceImg,
    resolveSourcePdf: resolveSourcePdf,
    resolveSourcePage: resolveSourcePage,
    calcValve: calcValve,
    calcBranch: calcBranch,
    calcNomoPoint: calcNomoPoint
  };
});
