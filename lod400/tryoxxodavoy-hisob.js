/**
 * ============================================================================
 * HVAC PRO — Fankoyl 3-Xodovoy (Tryoxxodavoy) Klapanlar & Elektr Privodlar
 * Zavod Pasportlari va Gidravlik Hisob Dvigateli (lod400/tryoxxodavoy-hisob.js)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HVAC_TRYOXXODAVOY = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BRANDS = [
    { id: 'herz', shortName: 'HERZ', fullName: 'HERZ Armaturen (Avstriya)' },
    { id: 'caleffi', shortName: 'Caleffi', fullName: 'Caleffi Hydronic Solutions (Italiya)' },
    { id: 'giacomini', shortName: 'Giacomini', fullName: 'Giacomini Water E-Motion (Italiya)' },
    { id: 'danfoss', shortName: 'Danfoss', fullName: 'Danfoss Climate Solutions (Daniya)' },
    { id: 'siemens', shortName: 'Siemens', fullName: 'Siemens Acvatix (Germaniya/Shveytsariya)' },
    { id: 'midea', shortName: 'Midea / MDV', fullName: 'Midea / MDV OEM Mis Komplekti' }
  ];

  const SERIES = [
    {
      id: 'herz_calis_ts_rd',
      brand: 'herz',
      brandName: 'HERZ',
      name: 'HERZ Calis-TS-RD + 7711',
      categoryLabel: '100% 3-xodovoy + Baypas uzeli',
      headThread: 'M 28 × 1.5 (7711)',
      actuatorName: 'HERZ 7711 (230V/24V NC, 115 N)',
      pdfSource: 'herz_calis_ts_7761.pdf + herz_7711.pdf',
      refImg: 'assets/tryoxxodavoy_ref/herz_calis_ts_rd.png',
      strokeMm: 4.5,
      pn: 16,
      tMax: 130,
      dpMaxBar: 2.0,
      kvs: { DN15: { ab: 3.00, b: 2.50 }, DN20: { ab: 3.00, b: 2.80 } },
      kvsByShape: {
        '3way': { DN15: { ab: 3.00, b: 3.00 }, DN20: { ab: 3.00, b: 3.00 } },
        '4port': { DN15: { ab: 3.00, b: 2.50 }, DN20: { ab: 3.00, b: 2.80 } }
      }
    },
    {
      id: 'caleffi_678_6561',
      brand: 'caleffi',
      brandName: 'Caleffi',
      name: 'Caleffi 678 (4-port Baypas) + 6561',
      categoryLabel: '4-portli teleskopik baypas monoblok',
      headThread: 'M 30 × 1.5 (6561)',
      actuatorName: 'Caleffi 656102 (230V NC, 3 W, IP44)',
      pdfSource: 'caleffi_678_01072.pdf + caleffi_6561_01042.pdf',
      refImg: 'assets/tryoxxodavoy_ref/caleffi_678_6561.png',
      strokeMm: 3.2,
      pn: 10,
      tMax: 95,
      dpMaxBar: 1.2,
      kvs: { DN15: { ab: 3.70, b: 1.00 }, DN20: { ab: 3.70, b: 1.00 } }
    },
    {
      id: 'caleffi_643_zone',
      brand: 'caleffi',
      brandName: 'Caleffi',
      name: 'Caleffi 643 Z-one™ (Motorli)',
      categoryLabel: '3-xodovoy motorli prujinali klapan',
      headThread: 'Quick-Clip Z-one',
      actuatorName: 'Caleffi Z-one (230V, 6.5W, Aux)',
      pdfSource: 'caleffi_643.pdf (01115/18 GB)',
      refImg: 'assets/tryoxxodavoy_ref/caleffi_643_zone.png',
      strokeMm: 4.0,
      pn: 16,
      tMax: 110,
      dpMaxBar: 2.1,
      kvs: { DN15: { ab: 2.50, b: 2.50 }, DN20: { ab: 4.50, b: 4.50 } }
    },
    {
      id: 'giacomini_r292_r473',
      brand: 'giacomini',
      brandName: 'Giacomini',
      name: 'Giacomini R292 + R473 (Porshenli)',
      categoryLabel: '4-portli baypas porshenli + Clip-Clap',
      headThread: 'Clip-Clap / M 30 × 1.5',
      actuatorName: 'Giacomini R473 / R473M (230V, 2.5W)',
      pdfSource: 'giacomini_r292.pdf + giacomini_r473.pdf',
      refImg: 'assets/tryoxxodavoy_ref/giacomini_r292_r473.png',
      strokeMm: 2.4,
      pn: 10,
      tMax: 110,
      dpMaxBar: 1.3,
      kvs: { DN15: { ab: 4.20, b: 2.60 }, DN20: { ab: 4.40, b: 2.80 } }
    },
    {
      id: 'giacomini_r278_k270',
      brand: 'giacomini',
      brandName: 'Giacomini',
      name: 'Giacomini R278 + K270 (Sharli)',
      categoryLabel: '4-portli sharli baypas + 90° K270',
      headThread: 'ISO 90° K270 / Clip',
      actuatorName: 'Giacomini K270Y101 (230V, 90° motor)',
      pdfSource: 'giacomini_r278.pdf (0360EN)',
      refImg: 'assets/tryoxxodavoy_ref/giacomini_r278_k270.png',
      strokeMm: 90.0,
      pn: 10,
      tMax: 110,
      dpMaxBar: 2.0,
      kvs: { DN15: { ab: 3.20, b: 2.10 }, DN20: { ab: 5.00, b: 3.20 } }
    },
    {
      id: 'danfoss_vzl',
      brand: 'danfoss',
      brandName: 'Danfoss',
      name: 'Danfoss VZL-3 / VZL-4 + TWA-ZL',
      categoryLabel: '3-xodovoy va 4-portli baypas + TWA-ZL',
      headThread: 'M 30 × 1.5 (TWA-ZL)',
      actuatorName: 'Danfoss TWA-ZL (230V/24V, 2.8 mm)',
      pdfSource: 'danfoss_vzl.pdf + danfoss_twazl.pdf',
      refImg: 'assets/tryoxxodavoy_ref/danfoss_vzl_twazl.png',
      strokeMm: 2.8,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.0,
      kvs: { DN15: { ab: 1.60, b: 1.00 }, DN20: { ab: 3.50, b: 2.50 } }
    },
    {
      id: 'siemens_vxp47',
      brand: 'siemens',
      brandName: 'Siemens',
      name: 'Siemens VXP47 / VMP47 + STA23',
      categoryLabel: 'Acvatix 3-xodovoy / T-baypas + STA23',
      headThread: 'M 30 × 1.5 (STA23)',
      actuatorName: 'Siemens STA23 (230V NC, 100 N, IP54)',
      pdfSource: 'siemens_vxp47_n4847.pdf + siemens_sta23_ce1n4884.pdf',
      refImg: 'assets/tryoxxodavoy_ref/siemens_vxp47_sta23.png',
      strokeMm: 2.5,
      pn: 16,
      tMax: 110,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 2.50, b: 1.75 }, DN20: { ab: 4.00, b: 2.80 } }
    },
    {
      id: 'midea_mdv_oem',
      brand: 'midea',
      brandName: 'Midea / MDV',
      name: 'Midea / MDV 1.2 №1 (Mis Baypas OEM)',
      categoryLabel: 'Quyma latun + Mis baypas + T-troynik',
      headThread: 'M 30 × 1.5 (Riflyoniy xrom)',
      actuatorName: 'OEM Silindrik / TWVK09-T (220V, 4 W)',
      pdfSource: 'Midea 1.2 No1 (Fig. 5-16) + MDV TWVK09-T',
      refImg: 'assets/tryoxxodavoy_ref/midea_mdv_oem.png',
      strokeMm: 3.5,
      pn: 16,
      tMax: 95,
      dpMaxBar: 1.6,
      kvs: { DN15: { ab: 2.50, b: 1.80 }, DN20: { ab: 3.40, b: 2.40 } }
    }
  ];

  const SERIES_MAP = Object.fromEntries(SERIES.map(s => [s.id, s]));

  function calcTryoxxodavoy(opts) {
    const o = opts || {};
    const s = SERIES_MAP[o.seriesId] || SERIES[0];
    const shapeKey = (o.shape === '3way' || o.shape === '4port') ? o.shape : '4port';
    const kvSrc = (s.kvsByShape && s.kvsByShape[shapeKey]) || s.kvs;
    const dn = (kvSrc[o.dn]) ? o.dn : 'DN15';
    const kvSpec = kvSrc[dn];
    const flowKgH = Number(o.flowKgH);
    const openPct = Math.max(0, Math.min(100, Number.isFinite(Number(o.openPct)) ? Number(o.openPct) : 100));
    if (!Number.isFinite(flowKgH) || flowKgH <= 0) {
      return { ok: false, error: 'Sarf G > 0 kg/soat bo\'lishi kerak' };
    }
    const qM3H = flowKgH / 1000.0;
    const f = openPct / 100.0;
    const kvStraightEff = Math.max(0.05, kvSpec.ab * Math.max(0.04, f));
    const kvBypassEff = Math.max(0.05, kvSpec.b * Math.max(0.04, 1.0 - f));
    const dpStraightKpa = 100.0 * Math.pow(qM3H / kvSpec.ab, 2);
    const dpBypassKpa = 100.0 * Math.pow(qM3H / kvSpec.b, 2);
    const dpMaxKpa = s.dpMaxBar * 100.0;
    const status = (dpStraightKpa > dpMaxKpa) ? 'over_dp' : (dpStraightKpa > 35.0 ? 'warn' : 'ok');
    const statusText = status === 'ok'
      ? 'Mos (Gidravlik muvozanatli)'
      : (status === 'warn' ? 'Yuqori qarshilik (DN ni kattalashtiring)' : 'ΔP ruxsat etilgan chegaradan oshdi');

    return {
      ok: true,
      series: s,
      dn,
      flowKgH,
      qM3H,
      openPct,
      coilFlowPct: Math.round(f * 100),
      bypassFlowPct: Math.round((1.0 - f) * 100),
      kvsAb: kvSpec.ab,
      kvsB: kvSpec.b,
      kvStraightEff,
      kvBypassEff,
      dpStraightKpa,
      dpBypassKpa,
      dpMaxKpa,
      status,
      statusText
    };
  }

  return {
    version: '1.0.0',
    BRANDS,
    SERIES,
    SERIES_MAP,
    calcTryoxxodavoy
  };
}));
