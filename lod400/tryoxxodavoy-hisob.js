(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HVAC_TRYOXXODAVOY = factory();
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const BRANDS = [
    { id: 'danfoss', name: 'Danfoss', shortName: 'Danfoss', country: 'Daniya' },
    { id: 'siemens', name: 'Siemens Acvatix', shortName: 'Siemens', country: 'Shveytsariya' },
    { id: 'imi', name: 'IMI Hydronic', shortName: 'IMI TA', country: 'Shvetsiya' },
    { id: 'esbe', name: 'ESBE', shortName: 'ESBE', country: 'Shvetsiya' },
    { id: 'belimo', name: 'Belimo', shortName: 'Belimo', country: 'Shveytsariya' },
    { id: 'watts', name: 'Watts Europe', shortName: 'Watts', country: 'Italiya' }
  ];

  const SERIES = [
    {
      id: 'danfoss_vzl3',
      brand: 'danfoss',
      brandName: 'Danfoss',
      name: 'Danfoss VZL-3 + TWA-ZL',
      categoryLabel: '3-xodovoy fankoyl klapani (STEP CAD)',
      headThread: 'M 30 × 1.5 (TWA-ZL)',
      actuatorName: 'Danfoss TWA-ZL (24V/230V NC)',
      pdfSource: 'danfoss_vzl.pdf + ID153886511582-0101.step',
      refImg: 'assets/tryoxxodavoy_ref/danfoss_vzl3_twazl.png',
      strokeMm: 2.8,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 1.60, b: 1.00 } }
    },
    {
      id: 'danfoss_vzl4',
      brand: 'danfoss',
      brandName: 'Danfoss',
      name: 'Danfoss VZL-4 + TWA-ZL (4-port)',
      categoryLabel: '4-portli baypasli monoblok (STEP CAD)',
      headThread: 'M 30 × 1.5 (TWA-ZL)',
      actuatorName: 'Danfoss TWA-ZL (24V/230V NC)',
      pdfSource: 'danfoss_vzl.pdf + ID153886511590-0101.step',
      refImg: 'assets/tryoxxodavoy_ref/danfoss_vzl4_twazl.png',
      strokeMm: 2.8,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 1.60, b: 1.00 } }
    },
    {
      id: 'siemens_vxp45',
      brand: 'siemens',
      brandName: 'Siemens',
      name: 'Siemens VXP45.15 + SSB61',
      categoryLabel: 'Acvatix 3-xodovoy klapan + SSB61 (STEP CAD)',
      headThread: 'M 30 × 1.5 (SSB61)',
      actuatorName: 'Siemens SSB61 (24V 0-10V, 200 N)',
      pdfSource: 'CE1N4845en + VXP45_DN15.stp + SSB31_61_81.stp',
      refImg: 'assets/tryoxxodavoy_ref/siemens_vxp45_ssb61.png',
      strokeMm: 5.5,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 2.50, b: 1.75 } }
    },
    {
      id: 'siemens_vmp47',
      brand: 'siemens',
      brandName: 'Siemens',
      name: 'Siemens VMP47.15 + SSA61 (4-port)',
      categoryLabel: 'Acvatix 4-port T-baypas + SSA61 (STEP CAD)',
      headThread: 'M 30 × 1.5 (SSA61)',
      actuatorName: 'Siemens SSA61 (24V 0-10V, 100 N)',
      pdfSource: 'CA1N4847en + VMP47_DN15.stp + SSA_31_61_81.stp',
      refImg: 'assets/tryoxxodavoy_ref/siemens_vmp47_ssa61.png',
      strokeMm: 2.5,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 2.50, b: 1.75 } }
    },
    {
      id: 'imi_cv316',
      brand: 'imi',
      brandName: 'IMI Hydronic',
      name: 'IMI CV316 RGA + EMOtec II',
      categoryLabel: '3-xodovoy bronza klapan + EMOtec II (STEP CAD)',
      headThread: 'M 30 × 1.5 (EMOtec II)',
      actuatorName: 'IMI EMOtec II (230V/24V, 100 N)',
      pdfSource: 'CV216_316RGA_EN + EMOtec_II_EN + STEP CAD',
      refImg: 'assets/tryoxxodavoy_ref/imi_cv316_emotec.png',
      strokeMm: 4.5,
      pn: 16,
      tMax: 120,
      dpMaxBar: 2.5,
      kvs: { DN15: { ab: 4.00, b: 4.00 }, DN20: { ab: 6.30, b: 6.30 } }
    },
    {
      id: 'esbe_mba132',
      brand: 'esbe',
      brandName: 'ESBE',
      name: 'ESBE MBA132 (43102500)',
      categoryLabel: '3-xodovoy motorli sharsimon klapan (STEP CAD)',
      headThread: 'ISO Spigot (90° 40s)',
      actuatorName: 'ESBE MBA100 2-pt (230V, 10 Nm)',
      pdfSource: 'MBA130_en_H_LR.pdf + 43102500.stp',
      refImg: 'assets/tryoxxodavoy_ref/esbe_mba132.png',
      strokeMm: 90.0,
      pn: 32,
      tMax: 90,
      dpMaxBar: 2.0,
      kvs: { DN20: { ab: 9.60, b: 9.60 } }
    },
    {
      id: 'belimo_r438',
      brand: 'belimo',
      brandName: 'Belimo',
      name: 'Belimo R438 + NR24A-SR-TP',
      categoryLabel: '3-xodovoy sharsimon kontrol + NR24A (STEP CAD)',
      headThread: 'Belimo F04/F05 Flanets (90°)',
      actuatorName: 'Belimo NR24A-SR-TP (24V 2-10V, 10 Nm)',
      pdfSource: 'belimo_R4.._en-gb.pdf + Belimo_R438_NR24A-SR-TP_3D.stp',
      refImg: 'assets/tryoxxodavoy_ref/belimo_r438_nr24a.png',
      strokeMm: 90.0,
      pn: 16,
      tMax: 120,
      dpMaxBar: 3.5,
      kvs: { DN40: { ab: 25.00, b: 25.00 } }
    },
    {
      id: 'watts_v3gb',
      brand: 'watts',
      brandName: 'Watts',
      name: 'Watts V3GB + Classic (DN25)',
      categoryLabel: '3-xodovoy sektorli klapan + privod (STEP CAD)',
      headThread: 'Watts Classic 90° (120 s)',
      actuatorName: 'Watts Classic 3-pt (230V, 5 VA)',
      pdfSource: 'V3GB_V4GB_CLASSIC.pdf + V3GB2512M60230.STEP',
      refImg: 'assets/tryoxxodavoy_ref/watts_v3gb_classic.png',
      strokeMm: 90.0,
      pn: 10,
      tMax: 110,
      dpMaxBar: 1.5,
      kvs: { DN25: { ab: 12.00, b: 12.00 } }
    }
  ];

  const SERIES_MAP = Object.fromEntries(SERIES.map(s => [s.id, s]));

  function calcTryoxxodavoy(opts) {
    const o = opts || {};
    const s = SERIES_MAP[o.seriesId] || SERIES[0];
    const dnList = Object.keys(s.kvs);
    const dn = (s.kvs[o.dn]) ? o.dn : dnList[0];
    const kvSpec = s.kvs[dn];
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
    version: '2.0.0',
    BRANDS,
    SERIES,
    SERIES_MAP,
    calcTryoxxodavoy
  };
}));
