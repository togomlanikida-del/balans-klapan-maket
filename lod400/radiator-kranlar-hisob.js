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
      note: 'Serie 2640 / 2822 / 2824 (CT2640, 1..6), Detentore Serie 10/30, 50 mm H-blok.'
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
      sourceDoc: 'HERZ TS-90-V Datasheet / HVAC PRO index.html:27348',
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
      sourceDoc: 'HERZ TS-98-V Datasheet / index.html:27349',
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
      sourceDoc: 'HERZ TS-FV Datasheet / index.html:27350',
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
      sourceDoc: 'HERZ RL-5 Datasheet / index.html:27353',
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
      sourceDoc: 'IMI Heimeier Technical Specifications V-exact_II_EN.pdf',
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
      sourceDoc: 'IMI Heimeier Eclipse AFC Datasheet',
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
          kvs: 0.86, ab: 1.0, xpNote: 'Xp=2K Kv_max=0.544, Kvs=0.86',
          g: [[0.035,1],[0.070,2],[0.120,3],[0.195,4],[0.275,5],[0.370,6],[0.465,7],[0.544,8]]
        }
      },
      sourceDoc: 'IMI Heimeier Calypso exact Technical Spec',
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
      wrench: 'SW 5 mm shestigrannik',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'Regutec burchakli (0311 / 0351) / Regulux drenajli',
        togri: 'Regutec to‘g‘ri (0312 / 0352) / Regulux drenajli'
      },
      dns: {
        DN10: {
          kvs: 1.68, ab: 0.5, xpNote: 'Aylanishlar U (SW 5 mm)',
          g: [[0.22,0.25],[0.37,0.5],[0.62,1],[0.92,1.5],[1.19,2],[1.36,2.5],[1.47,3],[1.58,3.5],[1.68,4]]
        },
        DN15: {
          kvs: 1.74, ab: 0.5, xpNote: 'Aylanishlar U (SW 5 mm)',
          g: [[0.22,0.25],[0.37,0.5],[0.62,1],[0.92,1.5],[1.22,2],[1.43,2.5],[1.57,3],[1.68,3.5],[1.74,4]]
        },
        DN20: {
          kvs: 1.93, ab: 0.5, xpNote: 'Aylanishlar U (SW 5 mm)',
          g: [[0.22,0.25],[0.37,0.5],[0.62,1],[0.92,1.5],[1.27,2],[1.55,2.5],[1.72,3],[1.85,3.5],[1.93,4]]
        }
      },
      sourceDoc: 'IMI Heimeier Regutec / Regulux Datasheet',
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
          kvs: 0.86, ab: 1.0, xpNote: 'V-exact II vstavkasi (1..8, Xp=2K); Multilux Eclipse AFC varianti ham mavjud',
          g: [[0.049,1],[0.090,2],[0.150,3],[0.265,4],[0.330,5],[0.470,6],[0.590,7],[0.670,8]]
        }
      },
      sourceDoc: 'IMI Heimeier Multilux / Multilux 4-Set Datasheet',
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
          kvs: 0.60, ab: 1.0, xpNote: 'N-seriya (1..6, F-seriya 0.045..0.32)',
          g: [[0.10,1],[0.15,2],[0.23,3],[0.30,4],[0.45,5],[0.60,6]]
        },
        DN15: {
          kvs: 0.60, ab: 1.0, xpNote: 'N-seriya (1..6, F-seriya 0.045..0.32)',
          g: [[0.10,1],[0.15,2],[0.23,3],[0.30,4],[0.45,5],[0.60,6]]
        },
        DN20: {
          kvs: 0.60, ab: 1.0, xpNote: 'N-seriya (1..6)',
          g: [[0.10,1],[0.15,2],[0.23,3],[0.30,4],[0.45,5],[0.60,6]]
        }
      },
      sourceDoc: 'IVAR VD 2101 / VS 2102 Series N Datasheet',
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
          afcSteps: [[12,1,10],[25,2,10],[45,3,10],[70,4,10],[95,5,10],[120,6,10]],
          xpNote: '12..120 l/soat, 6 pozitsiya (zavod 6), ΔP = 10..60 kPa'
        }
      },
      sourceDoc: 'IVAR HARMONIA Datasheet',
      sourceUrl: 'https://www.ivar-group.com'
    },
    {
      id: 'ivar_dd_ds',
      brand: 'ivar',
      name: 'IVAR DD 301 / DS 302 (DD 305 / DS 306)',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 8 mm shestigrannik',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'DS 302 (ichki) / DS 306 (Eurokonus)',
        togri: 'DD 301 (ichki) / DD 305 (Eurokonus)'
      },
      dns: {
        DN10: {
          kvs: 1.20, ab: 0.5, xpNote: 'ST I_DD-DS3xx (Kvs=1.20)',
          g: [[0.20,0.5],[0.42,1],[0.78,2],[1.05,3],[1.20,4]]
        },
        DN15: {
          kvs: 1.35, ab: 0.5, xpNote: 'ST I_DD-DS3xx (Kvs=1.35)',
          g: [[0.24,0.5],[0.48,1],[0.88,2],[1.18,3],[1.35,4]]
        },
        DN20: {
          kvs: 1.80, ab: 0.5, xpNote: 'ST I_DD-DS3xx (Kvs=1.80)',
          g: [[0.32,0.5],[0.65,1],[1.15,2],[1.55,3],[1.80,4]]
        }
      },
      sourceDoc: 'IVAR 01_05_DD-DS 3xx_broTec_EN_rev00.pdf',
      sourceUrl: 'https://www.ivar-group.com'
    },
    {
      id: 'ivar_optima_50',
      brand: 'ivar',
      name: 'IVAR OPTIMA DV 103 / DV 104 (50 mm)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'pozitsiya',
      headThread: 'M30×1.5',
      wrench: '6-pozitsiyali vstavka (1..6)',
      pn: 10,
      tMax: 100,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: 'DV 103 (to‘g‘ri) / DV 104 (burchak), M24×1.5 Eurokonus'
      },
      dns: {
        DN15: {
          kvs: 0.60, ab: 1.0, xpNote: '6 pozitsiya (Xp=2K: 0.09..0.60)',
          g: [[0.09,1],[0.15,2],[0.23,3],[0.30,4],[0.45,5],[0.60,6]]
        }
      },
      sourceDoc: 'IVAR OPTIMA DV 103 / DV 104 Technical Sheet',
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
      sourceDoc: 'RBM Technical Sheet CT2640.0 (UNI EN 215)',
      sourceUrl: 'https://rbm.eu'
    },
    {
      id: 'rbm_detentore',
      brand: 'rbm',
      name: 'RBM Detentore (Serie 10 / 30)',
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
          kvs: 1.40, ab: 0.5, xpNote: 'Aylanishlar bo‘yicha (Kvs=1.40)',
          g: [[0.21,1],[0.32,1.5],[0.43,2],[0.55,2.5],[0.81,3],[1.40,4]]
        },
        DN15: {
          kvs: 1.80, ab: 0.5, xpNote: 'Aylanishlar bo‘yicha (Kvs=1.80)',
          g: [[0.21,1],[0.32,1.5],[0.43,2],[0.55,2.5],[0.81,3],[1.80,4]]
        }
      },
      sourceDoc: 'RBM Radiator Lockshields Technical Sheet CT0215',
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
      sourceDoc: 'RBM Monotubo / Interasse 50 mm Datasheet',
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
      sourceDoc: 'Giacomini Technical Datasheet 0490EN (R401PTG-R402PTG)',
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
      dpMin: 10,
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
          afcSteps: [[15,1,10],[50,2,10],[100,3,10],[125,4,10],[150,5,10],[200,6,10]],
          xpNote: 'Termogolovka bilan: 15..200 l/soat (golovkasiz 25..250 l/soat), ΔP_max=150 kPa'
        }
      },
      sourceDoc: 'Giacomini R401DB / R402DB Datasheet',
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
        burchak: 'R401TG (burchakli)',
        togri: 'R402TG (to‘g‘ri)'
      },
      dns: {
        DN10: { kvs: 1.49, kvFixedXp2K: 0.47, kvFixedXp1K: 0.25, xpNote: 'Xp=1K: 0.25, Xp=2K: 0.47, Kvs=1.49 (R16TG bilan balans)' },
        DN15: { kvs: 1.52, kvFixedXp2K: 0.54, kvFixedXp1K: 0.28, xpNote: 'Xp=1K: 0.28, Xp=2K: 0.54, Kvs=1.52 (R16TG bilan balans)' }
      },
      sourceDoc: 'Giacomini TG Series Technical Datasheet',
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
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'R16X032 / R16X033 (R16TG) · R14X032/33 (R14TG)',
        togri: 'R17X032 / R17X033 (R17TG) · R15TG'
      },
      dns: {
        DN10: {
          kvs: 1.34, ab: 0.5, xpNote: '1034EN: R16X032 (3/8")',
          g: [[0.26,0.5],[0.45,1],[0.70,2],[0.94,3],[1.34,4]]
        },
        DN15: {
          kvs: 2.50, ab: 0.5, xpNote: '1034EN: R16X033 (1/2", R17X033 max=1.55)',
          g: [[0.35,0.5],[0.57,1],[0.70,2],[1.25,3],[2.50,4]]
        }
      },
      sourceDoc: 'Giacomini Technical Datasheet 1034EN (R16TG-R17TG)',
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
      wrench: 'Shestigrannik (1..5 aylanish + V.O.)',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      shapes: {
        hblok: 'R387 (to‘g‘ri, Kvs=0.78) / R388 (burchak, Kvs=1.58)'
      },
      dns: {
        DN15: {
          kvs: 1.58, ab: 1.0, xpNote: 'R388 burchak (R387 to‘g‘ri: 0.48..0.78)',
          g: [[0.65,1],[0.89,2],[1.07,3],[1.23,4],[1.39,5],[1.58,6]]
        }
      },
      sourceDoc: 'Giacomini R387 / R388 Technical Sheet',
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
          kvs: 0.65, ab: 1.0, xpNote: 'Xp=2K max=0.46, Xp=1K=0.24, Kvs=0.65',
          g: [[0.04,1],[0.08,2],[0.12,3],[0.19,4],[0.25,5],[0.33,6],[0.38,7],[0.46,8]]
        },
        DN15: {
          kvs: 0.90, ab: 1.0, xpNote: 'Xp=2K: 0.04..0.54 (N=0.73), Xp=1K=0.28, Kvs=0.90',
          g: [[0.04,1],[0.08,2],[0.12,3],[0.20,4],[0.30,5],[0.40,6],[0.51,7],[0.73,8]]
        },
        DN20: {
          kvs: 1.40, ab: 1.0, xpNote: 'Xp=2K max=0.72, Xp=1K=0.48, Kvs=1.40',
          g: [[0.10,1],[0.15,2],[0.17,3],[0.26,4],[0.35,5],[0.46,6],[0.73,7],[1.04,8]]
        }
      },
      sourceDoc: 'Danfoss RA-N Datasheet (VD.53.N)',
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
      tMax: 120,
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
          afcSteps: [[10,1,10],[15,2,10],[20,3,10],[35,4,10],[50,5,10],[80,6,10],[100,7,10],[135,8,15]],
          xpNote: '10..135 l/soat (Aveo: 9..130 l/soat), ΔP = 10..60 kPa'
        },
        DN15: {
          kvs: null,
          afcSteps: [[10,1,10],[15,2,10],[20,3,10],[35,4,10],[50,5,10],[80,6,10],[100,7,10],[135,8,15]],
          xpNote: '10..135 l/soat (Aveo: 9..130 l/soat), ΔP = 10..60 kPa'
        }
      },
      sourceDoc: 'Danfoss RA-DV Dynamic Valve Datasheet',
      sourceUrl: 'https://www.danfoss.com'
    },
    {
      id: 'dan_rlvs',
      brand: 'danfoss',
      name: 'Danfoss RLV-S',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'DN10: SW 6 mm · DN15/20: SW 8 mm shestigrannik',
      pn: 10,
      tMax: 120,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: '003L0121 (DN10) / 003L0123 (DN15)',
        togri: '003L0122 (DN10) / 003L0124 (DN15)'
      },
      dns: {
        DN10: {
          kvs: 1.50, ab: 0.25, xpNote: 'SW 6 mm aylanishlar (Kvs=1.50)',
          g: [[0.15,0.25],[0.30,0.5],[0.45,0.75],[0.55,1],[0.75,1.5],[0.90,2],[1.00,2.5],[1.15,3],[1.25,3.5],[1.35,4]]
        },
        DN15: {
          kvs: 2.20, ab: 0.25, xpNote: 'SW 8 mm aylanishlar (Kvs=2.20)',
          g: [[0.20,0.25],[0.40,0.5],[0.60,0.75],[0.80,1],[1.05,1.5],[1.25,2],[1.40,2.5],[1.55,3],[1.70,3.5],[1.80,4]]
        }
      },
      sourceDoc: 'Danfoss RLV-S Lockshield Datasheet (003L)',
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
          kvs: 1.30, ab: 0.5, xpNote: 'Kvs=1.30 (balans radiator vstavkasida)',
          g: [[0.35,0.5],[0.65,1],[0.95,1.5],[1.15,2],[1.30,3]]
        }
      },
      sourceDoc: 'Danfoss RLV-KS H-piece Datasheet',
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
          kvs: 1.20, kvsStraight: 1.49, ab: 1.0, xpNote: '3/8" burchak 0.097..1.20 (to‘g‘ri 0.10..1.49)',
          g: [[0.097,1],[0.28,2],[0.56,3],[0.92,4],[1.10,5],[1.19,6],[1.20,7]],
          gStraight: [[0.10,1],[0.28,2],[0.58,3],[0.93,4],[1.24,5],[1.45,6],[1.49,7]]
        },
        DN15: {
          kvs: 1.20, kvsStraight: 1.52, ab: 1.0, xpNote: '1/2" burchak 0.12..1.20 (to‘g‘ri 0.16..1.52)',
          g: [[0.12,1],[0.32,2],[0.63,3],[0.92,4],[1.10,5],[1.18,6],[1.20,7]],
          gStraight: [[0.16,1],[0.28,2],[0.56,3],[0.92,4],[1.27,5],[1.44,6],[1.52,7]]
        }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet Art. 1618 / 1628 / 1638 / 1648',
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1617_1627',
      brand: 'far',
      name: 'FAR Art. 1615 / 1617 / 1625 / 1627 (Standart)',
      role: 'supply_trv_fixed',
      categoryLabel: 'Podacha TRV (standart, obratkadan balans)',
      mode: 'fixed_kv_return_bal',
      settingUnit: 'obratka aylanishi',
      headThread: 'M30×1.5',
      wrench: 'Obratka Art. 1410/1415 shestigrannik orqali',
      pn: 10,
      tMax: 110,
      dpMin: 2,
      dpMaxNoise: 20,
      dpMaxCatalog: 100,
      pairReturnId: 'far_1410_1415',
      shapes: {
        burchak: 'Art. 1617 / 1627 (o‘ng burchak)',
        togri: 'Art. 1615 / 1625'
      },
      dns: {
        DN15: { kvs: 1.25, kvsStraight: 1.42, kvFixedXp2K: 0.65, xpNote: '1617/1627 Kvs=1.25; 1615/1625 Kvs=1.42' }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet Art. 1615-1627',
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1410_1415',
      brand: 'far',
      name: 'FAR Art. 1410 / 1415',
      role: 'return_lockshield',
      categoryLabel: 'Obratka (Lockshield)',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: '— (obratka)',
      wrench: 'SW 5 mm shestigrannik',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 30,
      dpMaxCatalog: 100,
      shapes: {
        burchak: 'Art. 1360 / 1400 (burchakli)',
        togri: 'Art. 1410 (po‘lat) / Art. 1415 (xrom)'
      },
      dns: {
        DN10: {
          kvs: 1.50, ab: 0.5, xpNote: '3/8" aylanishlar (1.5..TA)',
          g: [[0.10,1.5],[0.20,2],[0.50,2.5],[0.74,3],[0.94,4],[1.10,5],[1.50,6]]
        },
        DN15: {
          kvs: 2.31, ab: 0.5, xpNote: '1/2" aylanishlar (1.5..TA=2.31)',
          g: [[0.16,1.5],[0.50,2],[0.58,2.5],[1.00,3],[1.70,4],[2.10,5],[2.31,6]]
        }
      },
      sourceDoc: 'FAR Rubinetterie Datasheet Art. 1410 / 1415',
      sourceUrl: 'https://www.far.eu'
    },
    {
      id: 'far_1433_1434',
      brand: 'far',
      name: 'FAR Art. 1420 / 1433 / 1434 (50 mm tugun)',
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
        hblok: 'Art. 1433 (chap) / Art. 1434 (o‘ng) / Art. 1420'
      },
      dns: {
        DN15: {
          kvs: 1.45, ab: 0.5, xpNote: 'Mono-bitubo 50 mm tugun (Kvs=1.45)',
          g: [[0.20,1],[0.45,2],[0.80,3],[1.15,4],[1.45,5]]
        }
      },
      sourceDoc: 'FAR Art. 1420 / 1433 / 1434 Technical Sheet',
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
      sourceDoc: 'ITAP Technical Datasheet Art. 894V/895V/896/897',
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
        DN10: { kvs: 1.72, ab: 1.0, xpNote: 'Qo‘l kran (Kvs=1.72)', g: [[0.38,1],[0.60,2],[0.92,3],[1.72,4]] },
        DN15: { kvs: 2.15, ab: 1.0, xpNote: 'Qo‘l kran (Kvs=2.15)', g: [[0.42,1],[0.70,2],[1.10,3],[2.15,4]] }
      },
      sourceDoc: 'ITAP Manual Valves Art. 294/295/394/395 Datasheet',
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
      sourceDoc: 'ITAP Lockshields Art. 296/297/396/397 Datasheet',
      sourceUrl: 'https://www.itap.it'
    },
    {
      id: 'itap_hblock_894',
      brand: 'itap',
      name: 'ITAP Art. 894 / 895 (50 mm tugun)',
      role: 'hblock_50mm',
      categoryLabel: 'Pastki ulanish 50 mm H-blok',
      mode: 'kv',
      settingUnit: 'aylanish',
      headThread: 'M30×1.5',
      wrench: 'SW 6 mm shestigrannik',
      pn: 10,
      tMax: 110,
      dpMin: 1,
      dpMaxNoise: 20,
      dpMaxCatalog: 150,
      shapes: { hblok: 'Art. 894 (to‘g‘ri 50 mm) / Art. 895 (burchak 50 mm)' },
      dns: {
        DN15: {
          kvs: 1.32, ab: 1.0, xpNote: '50 mm interaxis (Kvs=1.32)',
          g: [[0.34,1],[0.63,2],[0.95,3],[1.32,4]]
        }
      },
      sourceDoc: 'ITAP Art. 894 / 895 Technical Sheet',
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
    return { h: V.g[V.g.length - 1][1], req: req, kvPicked: V.g[V.g.length - 1][0], open: true };
  }

  // Chiziqli interpolyatsiya qilingan aniq N sozlama (stepless pozitsiyali kranlar uchun)
  function interpSetting(g, req) {
    if (!g || !g.length || !(req > 0)) return null;
    if (req <= g[0][0]) return g[0][1];
    var last = g[g.length - 1];
    if (req >= last[0]) return last[1];
    for (var i = 0; i < g.length - 1; i++) {
      var a = g[i], b = g[i + 1];
      if (req >= a[0] && req <= b[0]) {
        var f = (req - a[0]) / Math.max(1e-9, b[0] - a[0]);
        return +(a[1] + f * (b[1] - a[1])).toFixed(2);
      }
    }
    return last[1];
  }

  // Seriya bo'yicha to'liq kran hisobi
  // opts: { seriesId, dn, shape, qWatt, t1, t2, dpKpa, dpCircuitKpa, useMagC, xpMode }
  function calcValve(opts) {
    opts = opts || {};
    var S = SERIES_MAP[opts.seriesId];
    if (!S) return { ok: false, error: 'Kran seriyasi topilmadi: ' + opts.seriesId };

    var dnKeys = Object.keys(S.dns);
    var dn = (opts.dn && S.dns[opts.dn]) ? opts.dn : dnKeys[0];
    var D = S.dns[dn];

    var flow = calcFlow(opts.qWatt, opts.t1, opts.t2, { useMagC: !!opts.useMagC });
    if (!flow.valid) return { ok: false, error: 'Issiqlik yuklamasi Q > 0 va T1 > T2 bo‘lishi kerak.', flow: flow, series: S, dn: dn };

    var dp = +opts.dpKpa;
    if (!(dp > 0)) return { ok: false, error: 'Bosim farqi ΔP > 0 kPa bo‘lishi kerak.', flow: flow, series: S, dn: dn };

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

    // --- A) AFC Avto-oqim cheklagich rejimi (IMI Eclipse, Danfoss RA-DV, Giacomini DB, IVAR Harmonia) ---
    if (S.mode === 'afc') {
      var steps = D.afcSteps || [];
      var maxLh = steps.length ? steps[steps.length - 1][0] : 0;
      var picked = null;
      for (var i = 0; i < steps.length; i++) {
        if (steps[i][0] >= flow.gLh - 1e-6) {
          picked = steps[i];
          break;
        }
      }
      if (!picked) {
        res.status = 'small';
        res.statusText = 'kichik (oqim > ' + maxLh + ' l/soat)';
        res.settingLabel = 'kichik';
        res.shortfallPct = +((1 - maxLh / flow.gLh) * 100).toFixed(1);
        res.guide = 'Radiator sarfi ' + flow.gLh.toFixed(1) + ' l/soat, bu ' + S.name + ' maksimumidan (' + maxLh + ' l/soat) katta. Kattaroq kran yoki ikki kichik radiatorga bo‘ling.';
        return res;
      }
      var minReqDp = picked[2] || S.dpMin || 10;
      res.settingLabel = String(picked[1]) + ' (' + picked[0] + ' l/soat)';
      res.settingValue = picked[1];
      res.afcFlowLh = picked[0];
      res.dpMinReq = minReqDp;
      if (dp < minReqDp) {
        res.status = 'low_dp';
        res.statusText = 'ΔP past (< ' + minReqDp + ' kPa)';
        res.guide = S.name + ' ni «' + picked[1] + '» (' + picked[0] + ' l/soat) ga qo‘ying, lekin nasos bosimi ΔP ≥ ' + minReqDp + ' kPa bo‘lishi shart (hozir ' + dp.toFixed(1) + ' kPa).';
      } else if (noiseWarn) {
        res.status = 'noise';
        res.statusText = 'Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)';
        res.guide = S.name + ' ni «' + picked[1] + '» (' + picked[0] + ' l/soat) ga qo‘ying. DIQQAT: ΔP=' + dp.toFixed(1) + ' kPa > ' + dpNoiseLimit + ' kPa — shovqin bo‘ladi!';
      } else {
        res.guide = S.name + ' halqasini «' + picked[1] + '» (' + picked[0] + ' l/soat) pozitsiyasiga buring. ' + S.wrench + '.';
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
          var lastRet = retD.g[retD.g.length - 1];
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
          var retInterp = interpSetting(retD.g, retSet.req);
          res.settingLabel = retSet.h + ' aylanish (obratka)';
          res.settingInterp = retInterp;
          res.kvPicked = retSet.kvPicked;
          res.dpActualKpa = +(dpPod + Math.pow(flow.gKgH / (100 * retSet.kvPicked), 2)).toFixed(2);
          res.returnValveResult = {
            series: retSeries,
            dn: retDn,
            dpObrKpa: +dpObr.toFixed(2),
            turns: retSet.h,
            turnsInterp: retInterp,
            kvReq: +retSet.req.toFixed(4),
            kvPicked: retSet.kvPicked
          };
          res.guide = S.name + ' da prednastroyka yo‘q (Kv=' + kvPod + ', ΔP_pod=' + dpPod.toFixed(1) + ' kPa). Qolgan ' + dpObr.toFixed(1) + ' kPa ni ' + retSeries.name + ' (' + retDn + ') da ' + retSet.h + ' aylanish ochib balanslang (' + retSeries.wrench + ').';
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
      var lastG = gTable[gTable.length - 1];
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

    var hInterp = interpSetting(gTable, vs.req);
    res.settingValue = vs.h;
    res.settingInterp = hInterp;
    res.settingLabel = String(vs.h) + (S.settingUnit === 'aylanish' ? ' ayl.' : '') + (hInterp !== vs.h ? ' (~' + hInterp + ')' : '');
    res.kvPicked = vs.kvPicked;
    res.dpActualKpa = +Math.pow(flow.gKgH / (100 * vs.kvPicked), 2).toFixed(2);
    if (noiseWarn) {
      res.status = 'noise';
      res.statusText = 'Shovqin (ΔP > ' + dpNoiseLimit + ' kPa)';
      res.guide = S.name + ' (' + dn + ') ni «' + vs.h + '» ga sozlang. OGOHLANTIRISH: ΔP=' + dp.toFixed(1) + ' kPa > ' + dpNoiseLimit + ' kPa — klapan shovqin qiladi!';
    } else {
      res.guide = S.name + ' (' + dn + ') ni «' + vs.h + '» ga sozlang (' + S.wrench + ').';
    }
    return res;
  }

  /* ========================================================================
     3. KO'P RADIATORLI VETKA / KOLLEKTOR GIDRAVLIK BALANSLASh
     ======================================================================== */
  // radiators: [{ name, qWatt, dpKpa, dn? }]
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
      var dp = +r.dpKpa || 0;
      sumQ += q;
      var calc = calcValve({
        seriesId: r.seriesId || seriesId,
        dn: r.dn || dn,
        shape: r.shape || shape,
        qWatt: q,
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
        qWatt: q,
        dpKpa: dp,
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

  return {
    MAG_C: MAG_C,
    RAD_DP_MAX_KPA: RAD_DP_MAX_KPA,
    BRANDS: BRANDS,
    SERIES: SERIES,
    BRAND_MAP: BRAND_MAP,
    SERIES_MAP: SERIES_MAP,
    waterProps: waterProps,
    calcFlow: calcFlow,
    valveSet: valveSet,
    interpSetting: interpSetting,
    calcValve: calcValve,
    calcBranch: calcBranch
  };
});
