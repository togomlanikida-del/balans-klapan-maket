/**
 * ============================================================================
 * HVAC PRO — 3 Tur · 13 Brend Radiatorlar Zavod Pasporti va Hisob Dvigateli (v2)
 * Fayl: lod400/radiator-hisob.js (UMD: Node + Brauzer + Maket + Ilova)
 * ============================================================================
 * Barcha 13 brendning rasmiy zavod pasportlari, PDF kataloglari va API bazalari:
 *   PANEL (3 brend):
 *     1. panel_akfa         — Akfa (AKFA Comfort / Akfa Lider / Uterm OEM, Tip 11, 22)
 *     2. panel_royal_thermo — Royal Thermo (Compact / Ventil Compact, Tip 11, 21, 22, 33)
 *     3. panel_creative     — Kreativ (Thermotech Creative, faqat Tip 22 · 36 SKU)
 *   SEKSIYA (4 brend):
 *     4. seksiya_akfa         — Akfa (Classic 350/500, Avangard, Caliente, Benevento/Lite, Monza, Eterno/Lite)
 *     5. seksiya_royal_thermo — Royal Thermo (BiLiner/Alum, Revolution/Alum, Indigo/Alum, Vittoria, PianoForte)
 *     6. seksiya_rifar        — Rifar (Monolit 300/350/500, SUPReMO 350/500, Base 200/350/500, Alum 200/350/500)
 *     7. seksiya_global       — Global Radiatori (Style Plus, Style Extra, Style, Vox, Vox Extra, Iseo, Vip)
 *   VERTIKAL (6 brend):
 *     8. vertikal_global_oscar — Global Oscar (1000..2000, EN 442 Km/n + GOST)
 *     9. vertikal_savia        — Savia (@saviauz 25 model T=50C + Glotr GB/T 13754)
 *    10. vertikal_rifar        — Rifar (Tubog 2150..3200 + Convex 500-18/22)
 *    11. vertikal_royal_thermo — Royal Thermo (Pianoforte Tower 200/300/500 18/22 + Shift Q30/R22-2180)
 *    12. vertikal_sr_lux       — SR Lux (GZ2, GZ3, JD3015, JD3030, JD5025, JD6812, JDGL6, JDC22)
 *    13. vertikal_sira_akfa    — Sira Rubino (1000..2000) & Sira by AKFA Aurora (1500/1800)
 *
 * v2 (0.0 W xato qoidasi):
 *   - Rasmiy EN 442 (ΔT=50K), ΔT=60K, GB/T 13754 (ΔT=64.5K) va GOST (ΔT=70K)
 *     qiymatlari pasportda berilgan aynan butun/kasr holda saqlanadi;
 *   - Oraliq ΔT larda yaxlitlangan oraliq qiymatdan emas, aniq logarifmik
 *     bog'lanishdan (n_eff = ln(Q_hi/Q_lo)/ln(dT_hi/dT_lo) yoki qNative*(dT/nativeDt)^n)
 *     foydalaniladi -> natijada ΔT=50 da ham, ΔT=70 da ham 0.0 W tafovut!
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacRadiatorHisob = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var EN_DT = 50;
  var GOST_DT = 70;
  var GB_DT = 64.5;

  function round1(v) { return Math.round(v * 10) / 10; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function round3(v) { return Math.round(v * 1000) / 1000; }

  function seqRange(start, end, step) {
    var out = [];
    for (var x = start; x <= end; x += step) out.push(x);
    return out;
  }

  var AKFA_PANEL_LEN = seqRange(400, 3000, 100);
  var RT_PANEL_LEN = seqRange(400, 2000, 100).concat([2200, 2400, 2600, 2800, 3000]);
  var CREATIVE_PANEL_LEN = [400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000];

  /* ──────────────────────────────────────────────────────────────────────────
     13 BREND ZAVOD PASPORT BAZASI (v2 — rasmiy sayt/PDF lar bo'yicha tekshirildi)
     ────────────────────────────────────────────────────────────────────────── */
  var BRENDLAR = [
    // ======================= 1. PANEL (3 brend) =======================
    {
      id: 'panel_akfa',
      tur: 'panel',
      brend: 'Akfa',
      brendToliq: 'Akfa (AKFA Comfort / Akfa Lider / Uterm OEM)',
      mamlakat: "O'zbekiston",
      manbaQisqa: 'akfabuild.com + akfa-comfort.uz + olcha.uz (Uterm OEM) + uterm_pasport_2024.pdf',
      izoh: "AKFA ochiq saytlarida Tip 10, 11, 20, 21, 22 (H=300..600 mm) mavjud; Tip 33 va H=900 chiqarilmaydi. Olcha/Glotr kartochkalari Uterm EN 442 pasporti (H=500 Tip 22 = 1400 Vt/m @ ΔT=50, 2180 Vt/m @ ΔT=70) bilan 100% mos.",
      seriyalar: [
        {
          id: 'akfa_p22',
          nom: 'Tip 22 (AKFA Comfort / Lider)',
          tip: '22',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 100,
          hcRule: 'H - 51',
          pWork: 9,
          pTest: 13.5,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Yon (4×G1/2") / Pastki VK',
          nativeDt: 50,
          bothOfficial: true,
          nativeLabel: 'Uterm OEM Pasport + Glotr (75/65°C & 95/85°C)',
          waterIsAnalog: false,
          lengths: AKFA_PANEL_LEN,
          heights: [300, 400, 500, 600],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 249, q50_m: 899,  q70_m: 1400, qNative_m: 899,  qNativeDt: 50, bothOfficial: true, n: 1.317, water_l_m: 3.80, mass_kg_m: 16.60, extraNote: 'Olcha 300×1000: 1350 W (@ ~66K), 3.8 L, 16.6 kg; Uterm EN442=899 W, GOST=1400 W' },
            '400': { H_mm: 400, H_c_mm: 349, q50_m: 1236, q70_m: 1908, qNative_m: 1236, qNativeDt: 50, bothOfficial: true, n: 1.290, water_l_m: 4.30, mass_kg_m: 20.80, waterAnalog: true, massAnalog: true, extraNote: 'Uterm Katalog 2024: 1236 W (50K) / 1908 W (70K)' },
            '500': { H_mm: 500, H_c_mm: 449, q50_m: 1400, q70_m: 2180, qNative_m: 1400, qNativeDt: 50, bothOfficial: true, n: 1.316, water_l_m: 5.13, mass_kg_m: 25.00, extraNote: 'Glotr 500×1600=2240 W (1400 W/m); Olcha 500×1000=2012 W, 5.13 L, 25.0 kg; GOST=2180 W' },
            '600': { H_mm: 600, H_c_mm: 549, q50_m: 1624, q70_m: 2529, qNative_m: 1624, qNativeDt: 50, bothOfficial: true, n: 1.316, water_l_m: 6.50, mass_kg_m: 29.20, waterAnalog: true, massAnalog: true, extraNote: 'Uterm Pasport 2024: 1624 W (50K) / 2529 W (70K)' }
          }
        },
        {
          id: 'akfa_p11',
          nom: 'Tip 11 (AKFA / Uterm OEM)',
          tip: '11',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 64.5,
          hcRule: 'H - 51',
          pWork: 9,
          pTest: 13.5,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Yon (4×G1/2") / Pastki VK',
          nativeDt: 50,
          bothOfficial: true,
          nativeLabel: 'Uterm EN 442 Pasport 2024',
          waterIsAnalog: false,
          lengths: AKFA_PANEL_LEN,
          heights: [300, 400, 500, 600],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 249, q50_m: 473, q70_m: 737,  qNative_m: 473, qNativeDt: 50, bothOfficial: true, n: 1.318, water_l_m: 1.70, mass_kg_m: 9.80,  massAnalog: true },
            '400': { H_mm: 400, H_c_mm: 349, q50_m: 720, q70_m: 1103, qNative_m: 720, qNativeDt: 50, bothOfficial: true, n: 1.268, water_l_m: 2.20, mass_kg_m: 12.60, massAnalog: true },
            '500': { H_mm: 500, H_c_mm: 449, q50_m: 754, q70_m: 1174, qNative_m: 754, qNativeDt: 50, bothOfficial: true, n: 1.316, water_l_m: 2.70, mass_kg_m: 15.50, massAnalog: true },
            '600': { H_mm: 600, H_c_mm: 549, q50_m: 883, q70_m: 1375, qNative_m: 883, qNativeDt: 50, bothOfficial: true, n: 1.316, water_l_m: 3.10, mass_kg_m: 18.40, massAnalog: true }
          }
        }
      ]
    },
    {
      id: 'panel_royal_thermo',
      tur: 'panel',
      brend: 'Royal Thermo',
      brendToliq: 'Royal Thermo (Compact / Ventil Compact)',
      mamlakat: 'Rossiya',
      manbaQisqa: 'royal_tech_catalog_2022.pdf (23, 25, 26, 27-betlar — 100% jadval)',
      izoh: "Rasmiy katalogda Δt=50°C, Δt=60°C va Δt=70°C jadvallari hamda har o'lchamdagi aniq vazn (kg) va suv hajmi (L) berilgan. Endi Tip 21 hamda H=450 mm ham qo'shildi.",
      seriyalar: [
        {
          id: 'rt_p22',
          nom: 'Compact / Ventil Tip 22',
          tip: '22',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 97,
          hcRule: 'H - 54',
          pWork: 10,
          pTest: 15,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Compact yon / Ventil pastki 50mm',
          nativeDt: 70,
          bothOfficial: true,
          nativeLabel: 'Royal Thermo Katalog 2022 (ΔT=50 / 60 / 70°C)',
          waterIsAnalog: false,
          lengths: RT_PANEL_LEN,
          heights: [300, 400, 450, 500, 600, 900],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 246, q50_m: 908,  q60_m: 1146, q70_m: 1397, qNative_m: 1397, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 3.18, mass_kg_m: 14.25 },
            '400': { H_mm: 400, H_c_mm: 346, q50_m: 1183, q60_m: 1492, q70_m: 1820, qNative_m: 1820, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 4.40, mass_kg_m: 18.25 },
            '450': { H_mm: 450, H_c_mm: 396, q50_m: 1305, q60_m: 1646, q70_m: 2007, qNative_m: 2007, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 4.77, mass_kg_m: 20.53 },
            '500': { H_mm: 500, H_c_mm: 446, q50_m: 1433, q60_m: 1808, q70_m: 2205, qNative_m: 2205, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 5.30, mass_kg_m: 20.73 },
            '600': { H_mm: 600, H_c_mm: 546, q50_m: 1671, q60_m: 2108, q70_m: 2571, qNative_m: 2571, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 6.36, mass_kg_m: 24.63 },
            '900': { H_mm: 900, H_c_mm: 846, q50_m: 2270, q60_m: 2863, q70_m: 3492, qNative_m: 3492, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 9.54, mass_kg_m: 36.12 }
          }
        },
        {
          id: 'rt_p11',
          nom: 'Compact / Ventil Tip 11',
          tip: '11',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 61,
          hcRule: 'H - 54',
          pWork: 10,
          pTest: 15,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Compact yon / Ventil pastki 50mm',
          nativeDt: 70,
          bothOfficial: true,
          nativeLabel: 'Royal Thermo Katalog 2022 (ΔT=50 / 60 / 70°C)',
          waterIsAnalog: false,
          lengths: RT_PANEL_LEN,
          heights: [300, 400, 450, 500, 600, 900],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 246, q50_m: 501,  q60_m: 632,  q70_m: 771,  qNative_m: 771,  qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 1.62, mass_kg_m: 9.18 },
            '400': { H_mm: 400, H_c_mm: 346, q50_m: 647,  q60_m: 816,  q70_m: 996,  qNative_m: 996,  qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 2.20, mass_kg_m: 11.80 },
            '450': { H_mm: 450, H_c_mm: 396, q50_m: 693,  q60_m: 874,  q70_m: 1066, qNative_m: 1066, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 2.43, mass_kg_m: 13.27 },
            '500': { H_mm: 500, H_c_mm: 446, q50_m: 777,  q60_m: 981,  q70_m: 1196, qNative_m: 1196, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 2.70, mass_kg_m: 14.58 },
            '600': { H_mm: 600, H_c_mm: 546, q50_m: 901,  q60_m: 1137, q70_m: 1386, qNative_m: 1386, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 3.24, mass_kg_m: 17.42 },
            '900': { H_mm: 900, H_c_mm: 846, q50_m: 1261, q60_m: 1591, q70_m: 1940, qNative_m: 1940, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 4.86, mass_kg_m: 25.84 }
          }
        },
        {
          id: 'rt_p21',
          nom: 'Compact / Ventil Tip 21',
          tip: '21',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 64,
          hcRule: 'H - 54',
          pWork: 10,
          pTest: 15,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Compact yon / Ventil pastki 50mm',
          nativeDt: 70,
          bothOfficial: true,
          nativeLabel: 'Royal Thermo Katalog 2022 (ΔT=50 / 60 / 70°C)',
          waterIsAnalog: false,
          lengths: RT_PANEL_LEN,
          heights: [300, 400, 450, 500, 600, 900],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 246, q50_m: 724,  q60_m: 913,  q70_m: 1114, qNative_m: 1114, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 3.18, mass_kg_m: 14.97 },
            '400': { H_mm: 400, H_c_mm: 346, q50_m: 917,  q60_m: 1156, q70_m: 1410, qNative_m: 1410, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 4.40, mass_kg_m: 19.43 },
            '450': { H_mm: 450, H_c_mm: 396, q50_m: 991,  q60_m: 1250, q70_m: 1524, qNative_m: 1524, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 4.77, mass_kg_m: 21.86 },
            '500': { H_mm: 500, H_c_mm: 446, q50_m: 1334, q60_m: 1683, q70_m: 2052, qNative_m: 2052, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 5.30, mass_kg_m: 24.11 },
            '600': { H_mm: 600, H_c_mm: 546, q50_m: 1346, q60_m: 1697, q70_m: 2070, qNative_m: 2070, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 6.36, mass_kg_m: 28.82 },
            '900': { H_mm: 900, H_c_mm: 846, q50_m: 1758, q60_m: 2218, q70_m: 2705, qNative_m: 2705, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 9.54, mass_kg_m: 42.77 }
          }
        },
        {
          id: 'rt_p33',
          nom: 'Compact / Ventil Tip 33',
          tip: '33',
          mode: 'panel',
          material: "Po'lat (1.2 mm)",
          D_mm: 151,
          hcRule: 'H - 54',
          pWork: 10,
          pTest: 15,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Compact yon / Ventil pastki 50mm',
          nativeDt: 70,
          bothOfficial: true,
          nativeLabel: 'Royal Thermo Katalog 2022 (ΔT=50 / 60 / 70°C)',
          waterIsAnalog: false,
          lengths: RT_PANEL_LEN,
          heights: [300, 400, 450, 500, 600, 900],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 246, q50_m: 1314, q60_m: 1658, q70_m: 2022, qNative_m: 2022, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 5.13,  mass_kg_m: 19.28 },
            '400': { H_mm: 400, H_c_mm: 346, q50_m: 1687, q60_m: 2129, q70_m: 2596, qNative_m: 2596, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 6.60,  mass_kg_m: 24.72 },
            '450': { H_mm: 450, H_c_mm: 396, q50_m: 1864, q60_m: 2352, q70_m: 2868, qNative_m: 2868, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 7.70,  mass_kg_m: 27.81 },
            '500': { H_mm: 500, H_c_mm: 446, q50_m: 1983, q60_m: 2501, q70_m: 3050, qNative_m: 3050, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 8.55,  mass_kg_m: 30.62 },
            '600': { H_mm: 600, H_c_mm: 546, q50_m: 2257, q60_m: 2847, q70_m: 3472, qNative_m: 3472, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 10.26, mass_kg_m: 36.41 },
            '900': { H_mm: 900, H_c_mm: 846, q50_m: 3127, q60_m: 3945, q70_m: 4811, qNative_m: 4811, qNativeDt: 70, bothOfficial: true, n: 1.280, water_l_m: 15.39, mass_kg_m: 53.57 }
          }
        }
      ]
    },
    {
      id: 'panel_creative',
      tur: 'panel',
      brend: 'Kreativ',
      brendToliq: 'Kreativ (Thermotech Creative — Faqat Tip 22)',
      mamlakat: "O'zbekiston",
      manbaQisqa: 'thermotech.uz/api/products/creative + quramiz.uz/cl/product/40350 + Ozon',
      izoh: "Sayt va quramiz.uz tasdiqlashi: faqat Tip 22 (36 ta razmer: H=300..600 × L=400..2000 +200). Sayt kVt jadvali ΔT=60 K da berilgan (q60 exact).",
      seriyalar: [
        {
          id: 'creative_p22',
          nom: 'Thermotech Creative Tip 22 (36 SKU)',
          tip: '22',
          mode: 'panel',
          material: "Po'lat (1.2–1.5 mm, RAL 9016)",
          D_mm: 100,
          dIsAnalog: true,
          hcRule: 'H - 50',
          pWork: 10,
          pTest: 15,
          tMax: 120,
          rezba: 'G1/2"',
          ulanish: 'Yon / Pastki (glikol 30% gacha)',
          nativeDt: 60,
          bothOfficial: false,
          nativeLabel: 'thermotech.uz (ΔT = 60 K, 90/70/20°C)',
          waterIsAnalog: true,
          lengths: CREATIVE_PANEL_LEN,
          heights: [300, 400, 500, 600],
          defaultH: 500,
          variants: {
            '300': { H_mm: 300, H_c_mm: 250, q50_m: 998.4,  q60_m: 1270, q70_m: 1556.7, qNative_m: 1270, qNativeDt: 60, n: 1.32, water_l_m: 3.40, mass_kg_m: 16.05, waterAnalog: true, massAnalog: true },
            '400': { H_mm: 400, H_c_mm: 350, q50_m: 1163.4, q60_m: 1480, q70_m: 1813.9, qNative_m: 1480, qNativeDt: 60, n: 1.32, water_l_m: 4.30, mass_kg_m: 21.40, waterAnalog: true, massAnalog: true },
            '500': { H_mm: 500, H_c_mm: 450, q50_m: 1517.2, q60_m: 1930, q70_m: 2365.5, qNative_m: 1930, qNativeDt: 60, n: 1.32, water_l_m: 5.30, mass_kg_m: 26.75, waterAnalog: true, extraNote: 'quramiz.uz 500×800 = 21.4 kg; Ozon 500×1000 @ ΔT=50K = 1507 W' },
            '600': { H_mm: 600, H_c_mm: 550, q50_m: 1745.2, q60_m: 2220, q70_m: 2721.0, qNative_m: 2220, qNativeDt: 60, n: 1.32, water_l_m: 6.50, mass_kg_m: 32.10, waterAnalog: true, massAnalog: true }
          }
        }
      ]
    },

    // ======================= 2. SEKSIYA (4 brend) =======================
    {
      id: 'seksiya_akfa',
      tur: 'seksiya',
      brend: 'Akfa',
      brendToliq: 'Akfa (Classic / Avangard / Caliente / Benevento / Monza / Eterno)',
      mamlakat: "O'zbekiston",
      manbaQisqa: 'akfa-comfort.uz/radiators-sectional.html + akfaaluminium.com (GOST ΔT=70°C)',
      izoh: "Rasmiy akfaaluminium.com va akfa-comfort.uz tasdiqlangan qatorlari: Classic 350 (162 W), Classic 500 (175 W — saytda 250 Vt gacha izohi ham bor), Avangard (178 W), Caliente (200 W), Benevento (190 W) va Lite (165 W), Monza/Andromeda (201 W), Eterno (195 W) va Lite (165 W).",
      seriyalar: [
        { id: 'akfa_classic_500',    nom: 'Classic 500 (Alyuminiy)',         mode: 'section', material: 'Alyuminiy',          H_mm: 575, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, mass_kg: 1.16, water_l_sec: 0.44, waterAnalog: true, q50: 113.3, q70: 175, qNative: 175, nativeDt: 70, n: 1.292, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'akfaaluminium.com: H=575 mm, 1160 gr, 24 bar, 175 W' },
        { id: 'akfa_classic_350',    nom: 'Classic 350 (Alyuminiy)',         mode: 'section', material: 'Alyuminiy',          H_mm: 422, H_c_mm: 350, W_sec_mm: 80, D_mm: 80, mass_kg: 0.90, water_l_sec: 0.35, waterAnalog: true, q50: 105.2, q70: 162, qNative: 162, nativeDt: 70, n: 1.284, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'akfa-comfort.uz & akfaaluminium.com: H=422 mm, 900 gr, 162 W' },
        { id: 'akfa_avangard_500',   nom: 'Avangard 500 (Bimetall)',         mode: 'section', material: 'Bimetall',           H_mm: 550, H_c_mm: 500, W_sec_mm: 80, D_mm: 85, dAnalog: true, mass_kg: 1.76, water_l_sec: 0.20, waterAnalog: true, q50: 114.9, q70: 178, qNative: 178, nativeDt: 70, n: 1.300, pWork: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_caliente_500',   nom: 'Caliente 500 (Alyuminiy)',        mode: 'section', material: 'Alyuminiy',          H_mm: 500, H_c_mm: 440, W_sec_mm: 80, D_mm: 80, dAnalog: true, mass_kg: 1.20, water_l_sec: 0.42, waterAnalog: true, q50: 129.1, q70: 200, qNative: 200, nativeDt: 70, n: 1.300, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_benevento_500',  nom: 'Benevento 500 (Bimetall)',        mode: 'section', material: 'Bimetall',           H_mm: 550, H_c_mm: 500, W_sec_mm: 80, D_mm: 85, dAnalog: true, mass_kg: 1.50, water_l_sec: 0.20, waterAnalog: true, q50: 122.7, q70: 190, qNative: 190, nativeDt: 70, n: 1.300, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_benevento_lite', nom: 'Benevento Lite 500 (Alyuminiy)',  mode: 'section', material: 'Alyuminiy',          H_mm: 550, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, dAnalog: true, mass_kg: 0.80, water_l_sec: 0.36, waterAnalog: true, q50: 106.5, q70: 165, qNative: 165, nativeDt: 70, n: 1.300, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_monza_500',      nom: 'Monza / Andromeda 500 (Alyuminiy)',mode: 'section', material: 'Alyuminiy',         H_mm: 575, H_c_mm: 500, W_sec_mm: 81, D_mm: 85, dAnalog: true, mass_kg: 1.20, water_l_sec: 0.44, waterAnalog: true, q50: 129.8, q70: 201, qNative: 201, nativeDt: 70, n: 1.300, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_eterno_500',     nom: 'Eterno 500 (Alyuminiy)',          mode: 'section', material: 'Alyuminiy',          H_mm: 575, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, dAnalog: true, mass_kg: 1.00, water_l_sec: 0.38, waterAnalog: true, q50: 125.9, q70: 195, qNative: 195, nativeDt: 70, n: 1.300, pWork: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'akfa_eterno_lite',    nom: 'Eterno Lite 500 (Bimetall)',      mode: 'section', material: 'Bimetall',           H_mm: 550, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, dAnalog: true, mass_kg: 1.00, water_l_sec: 0.20, waterAnalog: true, q50: 106.5, q70: 165, qNative: 165, nativeDt: 70, n: 1.300, pWork: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' }
      ]
    },
    {
      id: 'seksiya_royal_thermo',
      tur: 'seksiya',
      brend: 'Royal Thermo',
      brendToliq: 'Royal Thermo (BiLiner / Revolution / Indigo / Vittoria / PianoForte)',
      mamlakat: 'Rossiya',
      manbaQisqa: 'royal_tech_catalog_2022.pdf (6 va 13-bet — ΔT=50 / 60 / 70 jadvallari)',
      izoh: "Bimetall hamda Alyuminiy qatorlari. Katalogda har bir model uchun ΔT=50°C, ΔT=60°C va ΔT=70°C aniq jadvallari berilgan (0.0 W xato).",
      seriyalar: [
        { id: 'rt_biliner_500',   nom: 'BiLiner 500 (Bimetall)',              mode: 'section', material: 'Bimetall',  H_mm: 574, H_c_mm: 500, W_sec_mm: 80, D_mm: 87,  mass_kg: 1.90, water_l_sec: 0.205, q50: 112, q60: 141, q70: 171, qNative: 171, nativeDt: 70, bothOfficial: true, n: 1.258, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4" (VD)', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_biliner_350',   nom: 'BiLiner 350 (Bimetall)',              mode: 'section', material: 'Bimetall',  H_mm: 430, H_c_mm: 350, W_sec_mm: 80, D_mm: 83,  mass_kg: 1.32, water_l_sec: 0.175, q50: 75,  q60: 95,  q70: 115, qNative: 115, nativeDt: 70, bothOfficial: true, n: 1.270, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4" (VD)', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_rev_500',       nom: 'Revolution Bimetall 2.0 500',         mode: 'section', material: 'Bimetall',  H_mm: 564, H_c_mm: 500, W_sec_mm: 80, D_mm: 80,  mass_kg: 1.85, water_l_sec: 0.205, q50: 104, q60: 132, q70: 160, qNative: 160, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1"',             ulanish: 'Yon G1"' },
        { id: 'rt_rev_350',       nom: 'Revolution Bimetall 350',             mode: 'section', material: 'Bimetall',  H_mm: 410, H_c_mm: 350, W_sec_mm: 80, D_mm: 80,  mass_kg: 1.42, water_l_sec: 0.175, q50: 80,  q60: 101, q70: 122, qNative: 122, nativeDt: 70, bothOfficial: true, n: 1.254, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1"',             ulanish: 'Yon G1"' },
        { id: 'rt_indigo_500',    nom: 'Indigo Super+ 500 (Bimetall)',        mode: 'section', material: 'Bimetall',  H_mm: 572, H_c_mm: 500, W_sec_mm: 80, D_mm: 100, mass_kg: 1.95, water_l_sec: 0.205, q50: 124, q60: 156, q70: 190, qNative: 190, nativeDt: 70, bothOfficial: true, n: 1.269, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1"',             ulanish: 'Yon G1"' },
        { id: 'rt_vittoria_500',  nom: 'Vittoria Super 500 (Bimetall)',       mode: 'section', material: 'Bimetall',  H_mm: 560, H_c_mm: 500, W_sec_mm: 80, D_mm: 90,  mass_kg: 1.75, water_l_sec: 0.205, q50: 114, q60: 144, q70: 175, qNative: 175, nativeDt: 70, bothOfficial: true, n: 1.273, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"',      ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_vittoria_300',  nom: 'Vittoria 300 (Bimetall)',             mode: 'section', material: 'Bimetall',  H_mm: 360, H_c_mm: 300, W_sec_mm: 80, D_mm: 90,  mass_kg: 1.36, water_l_sec: 0.170, q50: 78,  q60: 99,  q70: 120, qNative: 120, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"',      ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_pf_500',        nom: 'PianoForte 500 (Bimetall dizayn)',    mode: 'section', material: 'Bimetall',  H_mm: 591, H_c_mm: 500, W_sec_mm: 80, D_mm: 100, mass_kg: 2.10, water_l_sec: 0.205, q50: 123, q60: 155, q70: 189, qNative: 189, nativeDt: 70, bothOfficial: true, n: 1.276, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"',      ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_pf_300',        nom: 'PianoForte 300 (Bimetall dizayn)',    mode: 'section', material: 'Bimetall',  H_mm: 380, H_c_mm: 300, W_sec_mm: 80, D_mm: 100, mass_kg: 1.47, water_l_sec: 0.182, q50: 80,  q60: 101, q70: 123, qNative: 123, nativeDt: 70, bothOfficial: true, n: 1.278, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"',      ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'rt_biliner_al500', nom: 'BiLiner Alum 500 (Alyuminiy)',        mode: 'section', material: 'Alyuminiy', H_mm: 574, H_c_mm: 500, W_sec_mm: 80, D_mm: 87,  mass_kg: 1.40, massAnalog: true, water_l_sec: 0.38, waterAnalog: true, q50: 114, q60: 144, q70: 175, qNative: 175, nativeDt: 70, bothOfficial: true, n: 1.273, pWork: 20, pTest: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'rt_rev_al500',     nom: 'Revolution 2.0 80 500 (Alyuminiy)',   mode: 'section', material: 'Alyuminiy', H_mm: 564, H_c_mm: 500, W_sec_mm: 80, D_mm: 80,  mass_kg: 1.35, massAnalog: true, water_l_sec: 0.38, waterAnalog: true, q50: 111, q60: 139, q70: 170, qNative: 170, nativeDt: 70, bothOfficial: true, n: 1.266, pWork: 20, pTest: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'rt_rev_al350',     nom: 'Revolution 80 350 (Alyuminiy)',       mode: 'section', material: 'Alyuminiy', H_mm: 410, H_c_mm: 350, W_sec_mm: 80, D_mm: 80,  mass_kg: 1.00, massAnalog: true, water_l_sec: 0.28, waterAnalog: true, q50: 83,  q60: 105, q70: 128, qNative: 128, nativeDt: 70, bothOfficial: true, n: 1.287, pWork: 20, pTest: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'rt_indigo_al500',  nom: 'Indigo 2.0 100 500 (Alyuminiy)',      mode: 'section', material: 'Alyuminiy', H_mm: 572, H_c_mm: 500, W_sec_mm: 80, D_mm: 100, mass_kg: 1.50, massAnalog: true, water_l_sec: 0.42, waterAnalog: true, q50: 117, q60: 148, q70: 180, qNative: 180, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 20, pTest: 30, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' }
      ]
    },
    {
      id: 'seksiya_rifar',
      tur: 'seksiya',
      brend: 'Rifar',
      brendToliq: 'Rifar (Monolit / SUPReMO / Base / Alum — 200..500)',
      mamlakat: 'Rossiya',
      manbaQisqa: 'rifar.ru 08.2025 Pasportlar: Monolit, SUPReMO, Base, Alum',
      izoh: "Pasport 2-jadvalida Δt=40..74°C aniq qiymatlari (n=1.30; SUPReMO n=1.33) berilgan. Endi SUPReMO 500/350 hamda 200 mm (Base 200, Alum 200) to'liq mavjud.",
      seriyalar: [
        { id: 'rifar_sup_500', nom: 'SUPReMO 500 (Monolit Bimetall)',  mode: 'section', material: 'Monolit Bimetall', H_mm: 575, H_c_mm: 500, W_sec_mm: 80, D_mm: 90,  mass_kg: 2.20, water_l_sec: 0.22, q50: 130.4, q60: 165.3, q70: 202, qNative: 202, nativeDt: 70, bothOfficial: true, n: 1.300, nNote: 'pasport 1.33 (Δt=50: 130.4)', pWork: 30, pTest: 45, tMax: 135, rezba: 'G3/4"', ulanish: 'Yon / Ventil pastki 50mm' },
        { id: 'rifar_sup_350', nom: 'SUPReMO 350 (Monolit Bimetall)',  mode: 'section', material: 'Monolit Bimetall', H_mm: 425, H_c_mm: 350, W_sec_mm: 80, D_mm: 90,  mass_kg: 1.65, water_l_sec: 0.19, q50: 96.9,  q60: 122.8, q70: 150, qNative: 150, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 30, pTest: 45, tMax: 135, rezba: 'G3/4"', ulanish: 'Yon / Ventil pastki 50mm' },
        { id: 'rifar_mon_500', nom: 'Monolit 500 (Monolit Bimetall)',  mode: 'section', material: 'Monolit Bimetall', H_mm: 577, H_c_mm: 500, W_sec_mm: 80, D_mm: 100, mass_kg: 2.10, water_l_sec: 0.20, q50: 123.3, q60: 156.3, q70: 191, qNative: 191, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 30, pTest: 45, tMax: 135, rezba: 'G3/4"', ulanish: 'Yon / Ventil pastki 50mm' },
        { id: 'rifar_mon_350', nom: 'Monolit 350',                     mode: 'section', material: 'Monolit Bimetall', H_mm: 425, H_c_mm: 350, W_sec_mm: 80, D_mm: 100, mass_kg: 1.45, water_l_sec: 0.18, q50: 89.1,  q60: 112.9, q70: 138, qNative: 138, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 30, pTest: 45, tMax: 135, rezba: 'G3/4"', ulanish: 'Yon / Ventil pastki 50mm' },
        { id: 'rifar_mon_300', nom: 'Monolit 300',                     mode: 'section', material: 'Monolit Bimetall', H_mm: 365, H_c_mm: 300, W_sec_mm: 80, D_mm: 90,  mass_kg: 1.33, water_l_sec: 0.17, q50: 80.1,  q60: 101.5, q70: 124, qNative: 124, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 30, pTest: 45, tMax: 135, rezba: 'G3/4"', ulanish: 'Yon / Ventil pastki 50mm' },
        { id: 'rifar_base_500',nom: 'Base 500 (Bimetall)',             mode: 'section', material: 'Bimetall',         H_mm: 570, H_c_mm: 500, W_sec_mm: 80, D_mm: 100, mass_kg: 1.84, water_l_sec: 0.20, q50: 127.2, q60: 161.2, q70: 197, qNative: 197, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1" / G3/4"', ulanish: 'Yon / Ventil' },
        { id: 'rifar_base_350',nom: 'Base 350',                        mode: 'section', material: 'Bimetall',         H_mm: 415, H_c_mm: 350, W_sec_mm: 80, D_mm: 90,  mass_kg: 1.25, water_l_sec: 0.18, q50: 89.8,  q60: 113.8, q70: 139, qNative: 139, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1" / G3/4"', ulanish: 'Yon / Ventil' },
        { id: 'rifar_base_200',nom: 'Base 200 (Past oyna)',            mode: 'section', material: 'Bimetall',         H_mm: 261, H_c_mm: 200, W_sec_mm: 80, D_mm: 100, mass_kg: 0.90, water_l_sec: 0.16, q50: 64.6,  q60: 81.8,  q70: 100, qNative: 100, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1"',         ulanish: 'Yon G1"' },
        { id: 'rifar_alum_500',nom: 'Alum 500 (Alyuminiy)',            mode: 'section', material: 'Alyuminiy',        H_mm: 565, H_c_mm: 500, W_sec_mm: 81, D_mm: 90,  mass_kg: 1.42, water_l_sec: 0.27, q50: 120.1, q60: 152.2, q70: 186, qNative: 186, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1" / G3/4"', ulanish: 'Yon / Ventil' },
        { id: 'rifar_alum_350',nom: 'Alum 350',                        mode: 'section', material: 'Alyuminiy',        H_mm: 415, H_c_mm: 350, W_sec_mm: 81, D_mm: 90,  mass_kg: 1.00, water_l_sec: 0.19, q50: 88.5,  q60: 112.1, q70: 137, qNative: 137, nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1" / G3/4"', ulanish: 'Yon / Ventil' },
        { id: 'rifar_alum_200',nom: 'Alum 200 (Past oyna)',            mode: 'section', material: 'Alyuminiy',        H_mm: 265, H_c_mm: 200, W_sec_mm: 81, D_mm: 90,  mass_kg: 0.72, water_l_sec: 0.16, q50: 63.9,  q60: 81.0,  q70: 99,  qNative: 99,  nativeDt: 70, bothOfficial: true, n: 1.300, pWork: 20, pTest: 30, tMax: 135, rezba: 'G1"',         ulanish: 'Yon G1"' }
      ]
    },
    {
      id: 'seksiya_global',
      tur: 'seksiya',
      brend: 'Global',
      brendToliq: 'Global Radiatori (Style Plus / Style Extra / Style / Vox / Vox Extra / Iseo / Vip)',
      mamlakat: 'Italiya',
      manbaQisqa: 'globalradiatori.it (2024–2025 EN 442 PDF) + globalradiator.ru + global_doc_9ac/6b9.pdf',
      izoh: "DIQQAT — MUHIM TUZATISH: v1 da ΔT=70 da q50×1.4^n ishlatilgani sababli Style Plus 500 178 W chiqib, GOST pasportidan (185 W) farq qilgan edi. Endi ikkala rasmiy tayanch (EN 442 ΔT=50 va GOST ΔT=70) alohida saqlanadi: ΔT=50 va ΔT=70 da 0.0 W farq!",
      seriyalar: [
        { id: 'gl_sp_500',     nom: 'Style Plus 500 (Bimetall)',  mode: 'section', material: 'Bimetall',  H_mm: 575, H_c_mm: 500, W_sec_mm: 80, D_mm: 95, mass_kg: 2.02, water_l_sec: 0.18, q50: 114, q60: 145, q70: 185, qNative: 185, nativeDt: 70, bothOfficial: true, n: 1.32920, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442 ΔT=50: 114 W, ΔT=60: 145 W · GOST (globalradiator.ru / NII): 185 W (ag16 pasport: 192 W)' },
        { id: 'gl_sp_350',     nom: 'Style Plus 350 (Bimetall)',  mode: 'section', material: 'Bimetall',  H_mm: 425, H_c_mm: 350, W_sec_mm: 80, D_mm: 95, mass_kg: 1.63, water_l_sec: 0.17, q50: 86,  q60: 110, q70: 140, qNative: 140, nativeDt: 70, bothOfficial: true, n: 1.30826, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442 ΔT=50: 86 W, ΔT=60: 110 W · GOST (NII/RU): 140 W (ag16 pasport: 142 W)' },
        { id: 'gl_sp_600',     nom: 'Style Plus 600 (Bimetall)',  mode: 'section', material: 'Bimetall',  H_mm: 675, H_c_mm: 600, W_sec_mm: 80, D_mm: 95, mass_kg: 2.31, water_l_sec: 0.19, q50: 134, q60: 171, q70: 210, qNative: 210, nativeDt: 70, bothOfficial: true, n: 1.33678, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'global_doc_9ac.pdf + globalradiator.ru: 134 W (50K) / 171 W (60K) / 210 W (70K)' },
        { id: 'gl_se_500',     nom: 'Style Extra 500 (Bimetall)', mode: 'section', material: 'Bimetall',  H_mm: 568, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, mass_kg: 1.85, water_l_sec: 0.21, q50: 104, q60: 132, q70: 178, qNative: 178, nativeDt: 70, bothOfficial: true, n: 1.33341, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'global_doc_9ac: 104 / 132 / 178 W (Terem doc_a74: 171 W)' },
        { id: 'gl_se_350',     nom: 'Style Extra 350 (Bimetall)', mode: 'section', material: 'Bimetall',  H_mm: 418, H_c_mm: 350, W_sec_mm: 80, D_mm: 80, mass_kg: 1.46, water_l_sec: 0.17, q50: 77,  q60: 98,  q70: 121, qNative: 121, nativeDt: 70, bothOfficial: true, n: 1.30977, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_st_500',     nom: 'Style 500 (Bimetall)',       mode: 'section', material: 'Bimetall',  H_mm: 575, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, mass_kg: 1.93, water_l_sec: 0.18, q50: 102, q60: 131, q70: 174, qNative: 174, nativeDt: 70, bothOfficial: true, n: 1.32912, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_st_350',     nom: 'Style 350 (Bimetall)',       mode: 'section', material: 'Bimetall',  H_mm: 425, H_c_mm: 350, W_sec_mm: 80, D_mm: 80, mass_kg: 1.53, water_l_sec: 0.16, q50: 80,  q60: 102, q70: 130, qNative: 130, nativeDt: 70, bothOfficial: true, n: 1.29883, pWork: 35, pTest: 52.5, tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_vox_500',    nom: 'Vox 500 / Vox R 500 (Al)',   mode: 'section', material: 'Alyuminiy', H_mm: 590, H_c_mm: 500, W_sec_mm: 80, D_mm: 95, mass_kg: 1.45, water_l_sec: 0.46, q50: 127, q60: 161, q70: 195, qNative: 195, nativeDt: 70, bothOfficial: true, n: 1.30495, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442 (IT PDF 2024): 127 W, 1.45 kg, 0.46 L · GOST (Terem/RU): 195 W (ag16: 203 W, NII: 193 W)' },
        { id: 'gl_vox_350',    nom: 'Vox 350 / Vox R 350 (Al)',   mode: 'section', material: 'Alyuminiy', H_mm: 440, H_c_mm: 350, W_sec_mm: 80, D_mm: 95, mass_kg: 1.12, water_l_sec: 0.35, q50: 95,  q60: 120, q70: 145, qNative: 145, nativeDt: 70, bothOfficial: true, n: 1.28445, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_voxex_500',  nom: 'Vox Extra 500 (Alyuminiy)',  mode: 'section', material: 'Alyuminiy', H_mm: 577, H_c_mm: 500, W_sec_mm: 80, D_mm: 95, mass_kg: 1.28, water_l_sec: 0.44, q50: 119, q60: 150, q70: 184, qNative: 184, nativeDt: 70, bothOfficial: true, n: 1.29335, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442 (IT PDF): 119 W, 1.28 kg · GOST (Terem): 184 W (ag16: 191 W)' },
        { id: 'gl_voxex_350',  nom: 'Vox Extra 350 (Alyuminiy)',  mode: 'section', material: 'Alyuminiy', H_mm: 427, H_c_mm: 350, W_sec_mm: 80, D_mm: 95, mass_kg: 0.99, water_l_sec: 0.36, q50: 89,  q60: 112, q70: 136, qNative: 136, nativeDt: 70, bothOfficial: true, n: 1.27760, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_iseo_500',   nom: 'Iseo 500 (Alyuminiy)',       mode: 'section', material: 'Alyuminiy', H_mm: 582, H_c_mm: 500, W_sec_mm: 80, D_mm: 80, mass_kg: 1.31, water_l_sec: 0.44, q50: 115, q60: 147, q70: 182, qNative: 182, nativeDt: 70, bothOfficial: true, n: 1.33344, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442 (IT PDF 2025): 115 W, 1.31 kg · GOST (ag16/RU): 182 W (NII: 179 W)' },
        { id: 'gl_iseo_350',   nom: 'Iseo 350 (Alyuminiy)',       mode: 'section', material: 'Alyuminiy', H_mm: 432, H_c_mm: 350, W_sec_mm: 80, D_mm: 80, mass_kg: 1.04, water_l_sec: 0.36, q50: 87,  q60: 109, q70: 135, qNative: 135, nativeDt: 70, bothOfficial: true, n: 1.31488, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' },
        { id: 'gl_vip_500',    nom: 'Vip 500 (Alyuminiy)',        mode: 'section', material: 'Alyuminiy', H_mm: 590, H_c_mm: 500, W_sec_mm: 80, D_mm: 95, mass_kg: 1.62, water_l_sec: 0.39, q50: 123, q60: 157, q70: 186, qNative: 186, nativeDt: 70, bothOfficial: true, n: 1.32118, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"', extraNote: 'EN442: 123 W, 157 W (60K) · GOST (RU/ag16): 186 W (Vip R NII: 195 W)' },
        { id: 'gl_vip_350',    nom: 'Vip 350 (Alyuminiy)',        mode: 'section', material: 'Alyuminiy', H_mm: 440, H_c_mm: 350, W_sec_mm: 80, D_mm: 95, mass_kg: 1.13, water_l_sec: 0.35, q50: 94,  q60: 120, q70: 147, qNative: 147, nativeDt: 70, bothOfficial: true, n: 1.31996, pWork: 16, pTest: 24,   tMax: 110, rezba: 'G1"', ulanish: 'Yon G1"' }
      ]
    },

    // ======================= 3. VERTIKAL (6 brend) =======================
    {
      id: 'vertikal_global_oscar',
      tur: 'vertikal',
      brend: 'Global Oscar',
      brendToliq: 'Global Radiatori (Oscar 1000..2000)',
      mamlakat: 'Italiya',
      manbaQisqa: 'global_oscar_dop.pdf (EN 442 DOPGLO-011) + global_doc_9ac.pdf',
      izoh: "Ekstrudirlangan alyuminiy (1000..2000 mm). Oscar 1600 da pasport bosma xatosi (445) o'rniga EN 442 Km×70^n = 427 W qiymati to'g'rilandi.",
      seriyalar: [
        { id: 'oscar_1800', nom: 'Oscar 1800', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1846, H_c_mm: 1800, W_sec_mm: 80, D_mm: 95, mass_kg: 3.53, water_l_sec: 0.69, q50: 297, q60: 379, q70: 467, qNative: 467, nativeDt: 70, bothOfficial: true, n: 1.35295, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'oscar_2000', nom: 'Oscar 2000', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 2046, H_c_mm: 2000, W_sec_mm: 80, D_mm: 95, mass_kg: 3.86, water_l_sec: 0.76, q50: 321, q60: 411, q70: 506, qNative: 506, nativeDt: 70, bothOfficial: true, n: 1.35280, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'oscar_1600', nom: 'Oscar 1600', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1646, H_c_mm: 1600, W_sec_mm: 80, D_mm: 95, mass_kg: 3.18, water_l_sec: 0.62, q50: 271, q60: 347, q70: 427, qNative: 427, nativeDt: 70, bothOfficial: true, n: 1.35310, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD', extraNote: 'EN442 Km=1.36136×70^1.3531 = 427 W (doc_9ac da 445 bosma og\'ishi bor)' },
        { id: 'oscar_1400', nom: 'Oscar 1400', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1446, H_c_mm: 1400, W_sec_mm: 80, D_mm: 95, mass_kg: 2.80, water_l_sec: 0.56, q50: 245, q60: 314, q70: 386, qNative: 386, nativeDt: 70, bothOfficial: true, n: 1.35325, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'oscar_1200', nom: 'Oscar 1200', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1246, H_c_mm: 1200, W_sec_mm: 80, D_mm: 95, mass_kg: 2.43, water_l_sec: 0.49, q50: 218, q60: 279, q70: 344, qNative: 344, nativeDt: 70, bothOfficial: true, n: 1.35340, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD' },
        { id: 'oscar_1000', nom: 'Oscar 1000', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1046, H_c_mm: 1000, W_sec_mm: 80, D_mm: 95, mass_kg: 2.05, water_l_sec: 0.42, q50: 190, q60: 244, q70: 300, qNative: 300, nativeDt: 70, bothOfficial: true, n: 1.35355, pWork: 16, pTest: 24, tMax: 110, rezba: 'G1"', ulanish: 'Yon / Pastki 50mm VD' }
      ]
    },
    {
      id: 'vertikal_savia',
      tur: 'vertikal',
      brend: 'Savia',
      brendToliq: 'Savia (Савиа — @saviauz 25 ta model + Glotr SKU)',
      mamlakat: 'Xitoy (KNR)',
      manbaQisqa: 't.me/s/saviauz ([78]..[105] при Т=50 С) + glotr.uz (GB/T 13754)',
      izoh: "Rasmiy Telegram @saviauz 25 ta modelni 'при Т=50 С' da beradi; Glotr dagi Tubero/Bianco/Verto/Divero esa GB/T 13754 (ΔT=64.5K -> ×0.7182) bilan konversiya qilindi. D va suv hajmi analog.",
      seriyalar: [
        { id: 'savia_elise',    nom: 'Elise (1800×480, 8×2 po\'lat)',      mode: 'block', material: "Po'lat (2 qator 8×2)",      H_mm: 1800, H_c_mm: 1750, W_total_mm: 480, D_mm: 100, dAnalog: true, mass_kg: 32.0, massAnalog: true, water_l: 19.0, waterAnalog: true, q50: 2300,   q70: 3562.0, qNative: 2300, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [89]: при Т=50 С' },
        { id: 'savia_fabiona',  nom: 'Fabiona (1800×445, 5×2 alyuminiy)', mode: 'block', material: 'Alyuminiy (2 qator 5×2)',   H_mm: 1800, H_c_mm: 1750, W_total_mm: 445, D_mm: 105, dAnalog: true, mass_kg: 26.0, massAnalog: true, water_l: 6.5,  waterAnalog: true, q50: 2800,   q70: 4380.3, qNative: 2800, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [86]: при Т=50 С' },
        { id: 'savia_raimon',   nom: 'Raimon (1800×466, 5 alyuminiy)',    mode: 'block', material: 'Alyuminiy (5 sek)',         H_mm: 1800, H_c_mm: 1750, W_total_mm: 466, D_mm: 95,  dAnalog: true, mass_kg: 19.5, massAnalog: true, water_l: 3.4,  waterAnalog: true, q50: 2400,   q70: 3754.6, qNative: 2400, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [94]: при Т=50 С' },
        { id: 'savia_prima',    nom: 'Prima / Tessa (1800×355, 4×2 Al)', mode: 'block', material: 'Alyuminiy (4×2)',           H_mm: 1800, H_c_mm: 1750, W_total_mm: 355, D_mm: 105, dAnalog: true, mass_kg: 21.0, massAnalog: true, water_l: 5.2,  waterAnalog: true, q50: 2200,   q70: 3441.7, qNative: 2200, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [81, 88]: при Т=50 С' },
        { id: 'savia_natalia',  nom: 'Natalia (1800×399, 12 po\'lat)',    mode: 'block', material: "Po'lat (12 sek)",           H_mm: 1800, H_c_mm: 1750, W_total_mm: 399, D_mm: 70,  dAnalog: true, mass_kg: 24.0, massAnalog: true, water_l: 14.4, waterAnalog: true, q50: 1800,   q70: 2787.7, qNative: 1800, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [93]: при Т=50 С' },
        { id: 'savia_rosana',   nom: 'Rosana (1800×366, 5 alyuminiy)',    mode: 'block', material: 'Alyuminiy (5 sek)',         H_mm: 1800, H_c_mm: 1750, W_total_mm: 366, D_mm: 95,  dAnalog: true, mass_kg: 17.5, massAnalog: true, water_l: 3.3,  waterAnalog: true, q50: 1800,   q70: 2815.9, qNative: 1800, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [91]: при Т=50 С' },
        { id: 'savia_mariana',  nom: 'Mariana (1800×452, 6×2 po\'lat)',    mode: 'block', material: "Po'lat (2 qator 6×2)",      H_mm: 1800, H_c_mm: 1750, W_total_mm: 452, D_mm: 100, dAnalog: true, mass_kg: 26.0, massAnalog: true, water_l: 14.5, waterAnalog: true, q50: 1732,   q70: 2682.3, qNative: 1732, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [87]: при Т=50 С' },
        { id: 'savia_stella',   nom: 'Stella (1800×360, 6×2 po\'lat)',     mode: 'block', material: "Po'lat (2 qator 6×2)",      H_mm: 1800, H_c_mm: 1750, W_total_mm: 360, D_mm: 100, dAnalog: true, mass_kg: 25.0, massAnalog: true, water_l: 14.0, waterAnalog: true, q50: 1700,   q70: 2632.8, qNative: 1700, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [85]: при Т=50 С' },
        { id: 'savia_isabel',   nom: 'Isabel / Liona / Melissa (1800×455, 5 Al)', mode: 'block', material: 'Alyuminiy (5 sek)',  H_mm: 1800, H_c_mm: 1750, W_total_mm: 455, D_mm: 95,  dAnalog: true, mass_kg: 17.5, massAnalog: true, water_l: 3.3,  waterAnalog: true, q50: 1500,   q70: 2346.6, qNative: 1500, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [82, 95, 103, 104]: при Т=50 С' },
        { id: 'savia_valeria',  nom: 'Valeria (1800×315, 8 alyuminiy)',   mode: 'block', material: 'Alyuminiy (8 sek)',         H_mm: 1800, H_c_mm: 1750, W_total_mm: 315, D_mm: 90,  dAnalog: true, mass_kg: 17.0, massAnalog: true, water_l: 4.0,  waterAnalog: true, q50: 1500,   q70: 2346.6, qNative: 1500, nativeDt: 50,   n: 1.33, pWork: 16, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [99]: при Т=50 С' },
        { id: 'savia_bronze',   nom: 'Bronze / Sofia (1800×376, 8 po\'lat)', mode: 'block', material: "Po'lat (8 sek)",        H_mm: 1800, H_c_mm: 1750, W_total_mm: 376, D_mm: 70,  dAnalog: true, mass_kg: 19.0, massAnalog: true, water_l: 9.6,  waterAnalog: true, q50: 1400,   q70: 2168.2, qNative: 1400, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [84, 92]: при Т=50 С' },
        { id: 'savia_lorenza',  nom: 'Lorenza (1800×300, 4×2 po\'lat)',    mode: 'block', material: "Po'lat (2 qator 4×2)",      H_mm: 1800, H_c_mm: 1750, W_total_mm: 300, D_mm: 100, dAnalog: true, mass_kg: 18.0, massAnalog: true, water_l: 9.8,  waterAnalog: true, q50: 1154,   q70: 1787.2, qNative: 1154, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [80]: при Т=50 С' },
        { id: 'savia_milana',   nom: 'Milana (1800×381, 4×2 po\'lat)',     mode: 'block', material: "Po'lat (2 qator 4×2)",      H_mm: 1800, H_c_mm: 1750, W_total_mm: 381, D_mm: 100, dAnalog: true, mass_kg: 18.0, massAnalog: true, water_l: 9.8,  waterAnalog: true, q50: 1100,   q70: 1703.6, qNative: 1100, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [97]: при Т=50 С' },
        { id: 'savia_maury',    nom: 'Maury (1800×475, 8 po\'lat oval)',  mode: 'block', material: "Po'lat oval (8 sek)",       H_mm: 1800, H_c_mm: 1750, W_total_mm: 475, D_mm: 70,  dAnalog: true, mass_kg: 17.5, massAnalog: true, water_l: 9.2,  waterAnalog: true, q50: 1077,   q70: 1667.9, qNative: 1077, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [102]: при Т=50 С' },
        { id: 'savia_vinerra',  nom: 'Vinerra / Alesia (1800×287, 6 po\'lat)', mode: 'block', material: "Po'lat (6 sek)",       H_mm: 1800, H_c_mm: 1750, W_total_mm: 287, D_mm: 70,  dAnalog: true, mass_kg: 14.5, massAnalog: true, water_l: 7.2,  waterAnalog: true, q50: 1019,   q70: 1578.1, qNative: 1019, nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [78, 90]: при Т=50 С' },
        { id: 'savia_gabriel',  nom: 'Gabriel (1800×600, 1 po\'lat panel)',mode: 'block', material: "Po'lat panel",              H_mm: 1800, H_c_mm: 1750, W_total_mm: 600, D_mm: 68,  dAnalog: true, mass_kg: 22.0, massAnalog: true, water_l: 5.5,  waterAnalog: true, q50: 900,    q70: 1393.8, qNative: 900,  nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [98]: при Т=50 С' },
        { id: 'savia_gretti',   nom: 'Gretti (1800×500, 1 po\'lat panel)', mode: 'block', material: "Po'lat panel",              H_mm: 1800, H_c_mm: 1750, W_total_mm: 500, D_mm: 68,  dAnalog: true, mass_kg: 19.0, massAnalog: true, water_l: 4.8,  waterAnalog: true, q50: 800,    q70: 1239.0, qNative: 800,  nativeDt: 50,   n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'TG @saviauz [105]: при Т=50 С' },
        { id: 'savia_bianco',   nom: 'Bianco (1800×470, 10 sek · Glotr)', mode: 'block', material: 'Alyuminiy (10 sek)',        H_mm: 1800, H_c_mm: 1750, W_total_mm: 470, D_mm: 90,  dAnalog: true, mass_kg: 22.0, massAnalog: true, water_l: 5.5,  waterAnalog: true, q50: 1736.6, q70: 2689.5, qNative: 2418, nativeDt: 64.5, n: 1.30, pWork: 12, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'Glotr 2418 W @ GB/T 13754 (ΔT=64.5K -> ×0.7182 = 1736.6 W)' },
        { id: 'savia_verto',    nom: 'Verto (1800×375, 8 sek · Glotr)',   mode: 'block', material: 'Alyuminiy (8 sek)',         H_mm: 1800, H_c_mm: 1750, W_total_mm: 375, D_mm: 90,  dAnalog: true, mass_kg: 18.0, massAnalog: true, water_l: 4.4,  waterAnalog: true, q50: 1389.0, q70: 2151.1, qNative: 1934, nativeDt: 64.5, n: 1.30, pWork: 12, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'Glotr 1934 W @ GB/T 13754 (ΔT=64.5K -> ×0.7182 = 1389.0 W)' },
        { id: 'savia_tubero',   nom: 'Tubero (1800×465, 10 sek · Glotr)', mode: 'block', material: "Po'lat trubchatiy (10 sek)", H_mm: 1800, H_c_mm: 1750, W_total_mm: 465, D_mm: 79,  dAnalog: true, mass_kg: 23.0, massAnalog: true, water_l: 12.0, waterAnalog: true, q50: 1220.0, q70: 1889.4, qNative: 1699, nativeDt: 64.5, n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'Glotr 1699 W — SR Lux JD5025 (GB/T 13754 ΔT=64.5K) bilan 1:1 mos' },
        { id: 'savia_divero',   nom: 'Divero (1800×325 · Glotr)',         mode: 'block', material: 'Mis-Alyuminiy',             H_mm: 1800, H_c_mm: 1750, W_total_mm: 325, D_mm: 75,  dAnalog: true, mass_kg: 12.0, massAnalog: true, water_l: 2.5,  waterAnalog: true, q50: 926.5,  q70: 1434.9, qNative: 1290, nativeDt: 64.5, n: 1.30, pWork: 10, pAnalog: true, tMax: 110, rezba: 'Pastki / Yon', extraNote: 'Glotr 1290 W @ GB/T 13754 (ΔT=64.5K -> ×0.7182 = 926.5 W)' }
      ]
    },
    {
      id: 'vertikal_rifar',
      tur: 'vertikal',
      brend: 'Rifar',
      brendToliq: 'Rifar (Tubog Trubchatiy + Convex Monolit)',
      mamlakat: 'Rossiya',
      manbaQisqa: 'rifar_tubog.pdf + rifar_convex.pdf (08.2025 rasmiy pasportlar)',
      izoh: 'Tubog (46 mm/sek, 2 va 3-trubali po\'lat) hamda Convex 500-18/22 (550 mm yaxlit monolit bimetall blok).',
      seriyalar: [
        { id: 'tubog_2180',    nom: 'Tubog TUB 2180 (2-trubali, 1800)',    mode: 'section', material: "Correx Po'lat",    H_mm: 1800, H_c_mm: 1735, W_sec_mm: 46, D_mm: 66,  mass_kg: 2.89, water_l_sec: 1.47, q50: 127.8, q70: 198, qNative: 198, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'tubog_3180',    nom: 'Tubog TUB 3180 (3-trubali, 1800)',    mode: 'section', material: "Correx Po'lat",    H_mm: 1800, H_c_mm: 1735, W_sec_mm: 46, D_mm: 107, mass_kg: 4.28, water_l_sec: 2.20, q50: 206.6, q70: 320, qNative: 320, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'tubog_2150',    nom: 'Tubog TUB 2150 (2-trubali, 1500)',    mode: 'section', material: "Correx Po'lat",    H_mm: 1500, H_c_mm: 1435, W_sec_mm: 46, D_mm: 66,  mass_kg: 2.40, water_l_sec: 1.24, q50: 107.8, q70: 167, qNative: 167, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'tubog_3150',    nom: 'Tubog TUB 3150 (3-trubali, 1500)',    mode: 'section', material: "Correx Po'lat",    H_mm: 1500, H_c_mm: 1435, W_sec_mm: 46, D_mm: 107, mass_kg: 3.59, water_l_sec: 1.86, q50: 172.4, q70: 267, qNative: 267, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'tubog_2200',    nom: 'Tubog TUB 2200 (2-trubali, 2000)',    mode: 'section', material: "Correx Po'lat",    H_mm: 2000, H_c_mm: 1935, W_sec_mm: 46, D_mm: 66,  mass_kg: 3.17, water_l_sec: 1.62, q50: 139.5, q70: 216, qNative: 216, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'tubog_3200',    nom: 'Tubog TUB 3200 (3-trubali, 2000)',    mode: 'section', material: "Correx Po'lat",    H_mm: 2000, H_c_mm: 1935, W_sec_mm: 46, D_mm: 107, mass_kg: 4.74, water_l_sec: 2.42, q50: 213.1, q70: 330, qNative: 330, nativeDt: 70, n: 1.30, pWork: 16, pTest: 24, tMax: 110, rezba: 'G3/4"', ulanish: 'Yon / Pastki 50mm' },
        { id: 'convex_500_22', nom: 'Convex 500-22 (Butun blok 22 sek.)',  mode: 'block',   material: 'Monolit Bimetall', H_mm: 1760, H_c_mm: 500,  W_total_mm: 550, D_mm: 77, mass_kg: 38.3, water_l: 4.40, q50: 1405.1, q60: 1780.9, q70: 2176, qNative: 2176, nativeDt: 70, bothOfficial: true, n: 1.30, pWork: 30, pTest: 45, tMax: 120, rezba: 'G1" / G3/4"', ulanish: 'Pastki 50mm Ventil / Yon' },
        { id: 'convex_500_18', nom: 'Convex 500-18 (Butun blok 18 sek.)',  mode: 'block',   material: 'Monolit Bimetall', H_mm: 1440, H_c_mm: 500,  W_total_mm: 550, D_mm: 77, mass_kg: 31.3, water_l: 3.60, q50: 1150.6, q60: 1458.4, q70: 1782, qNative: 1782, nativeDt: 70, bothOfficial: true, n: 1.30, pWork: 30, pTest: 45, tMax: 120, rezba: 'G1" / G3/4"', ulanish: 'Pastki 50mm Ventil / Yon' }
      ]
    },
    {
      id: 'vertikal_royal_thermo',
      tur: 'vertikal',
      brend: 'Royal Thermo',
      brendToliq: 'Royal Thermo (Pianoforte Tower 200/300/500 & Shift Q30/R22)',
      mamlakat: 'Rossiya',
      manbaQisqa: 'royal_tech_catalog_2022.pdf (13-bet) + royal_shift_q30.pdf + royal_shift_r22.pdf',
      izoh: 'PianoForte Tower (500/300/200 mm bimetall bloklar ΔT=50/60/70 aniq jadvali bilan) hamda Shift Q30/R22-2180.',
      seriyalar: [
        { id: 'rt_pf_tower_22',     nom: 'Pianoforte Tower 500-22 (Blok)', mode: 'block',   material: 'Bimetall',             H_mm: 1760, H_c_mm: 500,  W_total_mm: 591, D_mm: 100, mass_kg: 46.2, water_l: 4.51,     q50: 1279,  q60: 1614, q70: 1968, qNative: 1968, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"', ulanish: 'Pastki / Yon' },
        { id: 'rt_pf_tower_18',     nom: 'Pianoforte Tower 500-18 (Blok)', mode: 'block',   material: 'Bimetall',             H_mm: 1440, H_c_mm: 500,  W_total_mm: 591, D_mm: 100, mass_kg: 37.8, water_l: 3.69,     q50: 1047,  q60: 1320, q70: 1610, qNative: 1610, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"', ulanish: 'Pastki / Yon' },
        { id: 'rt_pf_tower_300_22', nom: 'Pianoforte Tower 300-22 (Blok)', mode: 'block',   material: 'Bimetall',             H_mm: 1760, H_c_mm: 300,  W_total_mm: 380, D_mm: 100, mass_kg: 32.34,water_l: 4.00,     q50: 768,   q60: 968,  q70: 1181, qNative: 1181, nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"', ulanish: 'Pastki / Yon' },
        { id: 'rt_pf_tower_300_18', nom: 'Pianoforte Tower 300-18 (Blok)', mode: 'block',   material: 'Bimetall',             H_mm: 1440, H_c_mm: 300,  W_total_mm: 380, D_mm: 100, mass_kg: 26.46,water_l: 3.28,     q50: 647,   q60: 817,  q70: 996,  qNative: 996,  nativeDt: 70, bothOfficial: true, n: 1.280, pWork: 30, pTest: 45, tMax: 110, rezba: 'G1" / G3/4"', ulanish: 'Pastki / Yon' },
        { id: 'rt_shift_q30',       nom: 'Shift Q30-2180 (Kvadrat 30×30)', mode: 'section', material: "Po'lat kvadrat 30×30", H_mm: 1800, H_c_mm: 1760, W_sec_mm: 45,    D_mm: 98,  mass_kg: 5.10, water_l_sec: 3.28, q50: 204.1,            q70: 315,  qNative: 315,  nativeDt: 70,                     n: 1.29,  pWork: 10, pTest: 15, tMax: 110, rezba: 'G1/2"',       ulanish: 'Pastki / Yon G1/2"' },
        { id: 'rt_shift_r22',       nom: 'Shift R22-2180 (Yumaloq D22)',   mode: 'section', material: "Po'lat yumaloq Ø22",   H_mm: 1800, H_c_mm: 1760, W_sec_mm: 40, widthBaseMm: 20, D_mm: 72, mass_kg: 2.50, water_l_sec: 1.11, q50: 124.8, q70: 192, qNative: 192, nativeDt: 70, n: 1.28, pWork: 10, pTest: 15, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon G1/2"', extraNote: 'Kenglik formulasi: (N-1)×40 + 60 = N×40 + 20 mm' }
      ]
    },
    {
      id: 'vertikal_sr_lux',
      tur: 'vertikal',
      brend: 'SR Lux',
      brendToliq: 'SR Lux (СР люкс — srlux.uz API)',
      mamlakat: "Xitoy / O'zbekiston",
      manbaQisqa: 'https://srlux.uz/api/models/{code} (ΔT=50K + GB/T 13754 ΔT=64.5K)',
      izoh: 'API da EN 442 (power_w_dt50) va GB/T 13754 (ΔT=64.5K) aniq berilgan. Suv hajmi profil analogi (Tubog/Shift) bo\'yicha olingan.',
      seriyalar: [
        { id: 'srlux_gz2',       nom: 'GZ2 1800 (2-kolonali, D=70)',       mode: 'section', material: "Po'lat",           H_mm: 1800, H_c_mm: 1735, W_sec_mm: 45, widthBaseMm: 20, D_mm: 70,  mass_kg: 2.90, massAnalog: true, water_l_sec: 1.47, waterAnalog: true, q50: 128.0, q70: 198.2, qNative: 178.2, nativeDt: 64.5, q645: 178.2, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Yon / Pastki' },
        { id: 'srlux_gz3',       nom: 'GZ3 1800 (3-kolonali, D=100)',      mode: 'section', material: "Po'lat",           H_mm: 1800, H_c_mm: 1735, W_sec_mm: 45, widthBaseMm: 20, D_mm: 100, mass_kg: 4.20, massAnalog: true, water_l_sec: 2.20, waterAnalog: true, q50: 178.0, q70: 275.7, qNative: 247.8, nativeDt: 64.5, q645: 247.8, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Yon / Pastki' },
        { id: 'srlux_jd3015',    nom: 'JD3015 1800 (30×15 mm, D=90)',      mode: 'section', material: "Po'lat profil",    H_mm: 1800, H_c_mm: 1750, W_sec_mm: 28, widthBaseMm: 3,  D_mm: 90,  mass_kg: 2.60, massAnalog: true, water_l_sec: 1.40, waterAnalog: true, q50: 148.3, q70: 229.7, qNative: 206.5, nativeDt: 64.5, q645: 206.5, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon' },
        { id: 'srlux_jd3030',    nom: 'JD3030 1800 (30×30 mm, D=65)',      mode: 'section', material: "Po'lat kvadrat",   H_mm: 1800, H_c_mm: 1750, W_sec_mm: 45, widthBaseMm: 0,  D_mm: 65,  mass_kg: 3.10, massAnalog: true, water_l_sec: 1.90, waterAnalog: true, q50: 98.0,  q70: 151.8, qNative: 136.5, nativeDt: 64.5, q645: 136.5, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon' },
        { id: 'srlux_jd5025',    nom: 'JD5025 1800 (50×25 mm, D=79)',      mode: 'section', material: "Po'lat profil",    H_mm: 1800, H_c_mm: 1750, W_sec_mm: 59, widthBaseMm: 3,  D_mm: 79,  mass_kg: 3.40, massAnalog: true, water_l_sec: 2.00, waterAnalog: true, q50: 203.3, q70: 314.9, qNative: 283.1, nativeDt: 64.5, q645: 283.1, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon' },
        { id: 'srlux_jd6812',    nom: 'JD6812 1800 (68×12 mm, D=65)',      mode: 'section', material: "Po'lat yassi",     H_mm: 1800, H_c_mm: 1750, W_sec_mm: 76, widthBaseMm: 0,  D_mm: 65,  mass_kg: 3.60, massAnalog: true, water_l_sec: 1.60, waterAnalog: true, q50: 258.0, q70: 399.6, qNative: 359.2, nativeDt: 64.5, q645: 359.2, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon' },
        { id: 'srlux_jdgl6',     nom: 'JDGL6 1800 (Po\'lat + Alyuminiy)',  mode: 'section', material: "Po'lat + Alyuminiy", H_mm: 1800, H_c_mm: 1750, W_sec_mm: 80, widthBaseMm: 0, D_mm: 75,  mass_kg: 3.50, massAnalog: true, water_l_sec: 0.70, waterAnalog: true, q50: 243.8, q70: 377.6, qNative: 339.4, nativeDt: 64.5, q645: 339.4, n: 1.30, pWork: 12, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki / Yon' },
        { id: 'srlux_jdc22_600', nom: 'JDC22 1800×600 (Vertikal Panel)',mode: 'block',   material: "Po'lat panel",     H_mm: 1800, H_c_mm: 1750, W_total_mm: 600, D_mm: 100, mass_kg: 46.0, massAnalog: true, water_l: 15.0, waterAnalog: true, q50: 3020, q70: 4677.1, qNative: 4205, nativeDt: 64.5, q645: 4205, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki 50mm / Yon' },
        { id: 'srlux_jdc22_400', nom: 'JDC22 1800×400 (Vertikal Panel)',mode: 'block',   material: "Po'lat panel",     H_mm: 1800, H_c_mm: 1750, W_total_mm: 400, D_mm: 100, mass_kg: 31.0, massAnalog: true, water_l: 10.0, waterAnalog: true, q50: 2166, q70: 3354.5, qNative: 3016, nativeDt: 64.5, q645: 3016, n: 1.30, pWork: 10, tMax: 110, rezba: 'G1/2"', ulanish: 'Pastki 50mm / Yon' }
      ]
    },
    {
      id: 'vertikal_sira_akfa',
      tur: 'vertikal',
      brend: 'Sira / Akfa Aurora',
      brendToliq: 'Sira Rubino (Italiya) & Sira by AKFA Aurora',
      mamlakat: "Italiya / O'zbekiston",
      manbaQisqa: 'siraindustrie.com (EN 442 ΔT=50) + sira_cok.pdf (GOST ΔT=70) + akfaaluminium.com',
      izoh: 'Sira Rubino (EN 442 va GOST ikkala rasmiy ustuni aniq bog\'langan — 0.0 W farq!) va Sira by AKFA Aurora (1500/1800 mm, GOST ΔT=70°C = 405/450 Vt/sek).',
      seriyalar: [
        { id: 'sira_rub_1800',    nom: 'Sira Rubino 1800',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1842, H_c_mm: 1800, W_sec_mm: 80, D_mm: 100, mass_kg: 3.45, massAnalog: true, water_l_sec: 0.65,  q50: 297,   q70: 469, qNative: 469, nativeDt: 70, bothOfficial: true, n: 1.358, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'sira_rub_2000',    nom: 'Sira Rubino 2000',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 2042, H_c_mm: 2000, W_sec_mm: 80, D_mm: 100, mass_kg: 3.80, massAnalog: true, water_l_sec: 0.70,  q50: 318,   q70: 502, qNative: 502, nativeDt: 70, bothOfficial: true, n: 1.357, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'sira_rub_1600',    nom: 'Sira Rubino 1600',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1642, H_c_mm: 1600, W_sec_mm: 80, D_mm: 100, mass_kg: 3.10, massAnalog: true, water_l_sec: 0.58,  q50: 274,   q70: 434, qNative: 434, nativeDt: 70, bothOfficial: true, n: 1.367, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'sira_rub_1400',    nom: 'Sira Rubino 1400',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1442, H_c_mm: 1400, W_sec_mm: 80, D_mm: 100, mass_kg: 2.75, massAnalog: true, water_l_sec: 0.54,  q50: 250,   q70: 397, qNative: 397, nativeDt: 70, bothOfficial: true, n: 1.374, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'sira_rub_1200',    nom: 'Sira Rubino 1200',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1242, H_c_mm: 1200, W_sec_mm: 80, D_mm: 100, mass_kg: 2.40, massAnalog: true, water_l_sec: 0.47,  q50: 224,   q70: 356, qNative: 356, nativeDt: 70, bothOfficial: true, n: 1.377, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'sira_rub_1000',    nom: 'Sira Rubino 1000',         mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1042, H_c_mm: 1000, W_sec_mm: 80, D_mm: 100, mass_kg: 2.00, massAnalog: true, water_l_sec: 0.41,  q50: 196,   q70: 312, qNative: 312, nativeDt: 70, bothOfficial: true, n: 1.381, pWork: 25, tMax: 110, rezba: 'G1"',         ulanish: 'Yon / Pastki' },
        { id: 'akfa_aurora_1800', nom: 'Sira by AKFA Aurora 1800', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1845, H_c_mm: 1800, W_sec_mm: 80, D_mm: 95,  dAnalog: true, mass_kg: 3.40, massAnalog: true, water_l_sec: 0.375, q50: 289.6, q70: 450, qNative: 450, nativeDt: 70, n: 1.31, pWork: 24, tMax: 110, rezba: '1/2"', ulanish: "4/6/10 sek. yig'ma" },
        { id: 'akfa_aurora_1500', nom: 'Sira by AKFA Aurora 1500', mode: 'section', material: 'Ekstr. Alyuminiy', H_mm: 1545, H_c_mm: 1500, W_sec_mm: 80, D_mm: 95,  dAnalog: true, mass_kg: 2.85, massAnalog: true, water_l_sec: 0.32,  waterAnalog: true, q50: 260.6, q70: 405, qNative: 405, nativeDt: 70, n: 1.31, pWork: 24, tMax: 110, rezba: '1/2"', ulanish: "4/6 sek. yig'ma" }
      ]
    }
  ];

  var BREND_MAP = {};
  BRENDLAR.forEach(function (b) { BREND_MAP[b.id] = b; });

  /* ── Harorat va (ΔT / 50)^n hisoblash ── */
  function calcTempState(opts) {
    var sup = Number(opts && opts.sup);
    var ret = Number(opts && opts.ret);
    var room = Number(opts && opts.room);
    if (!Number.isFinite(sup)) sup = 75;
    if (!Number.isFinite(ret)) ret = 55;
    if (!Number.isFinite(room)) room = 22;
    var tMean = (sup + ret) / 2;
    var dT = tMean - room;
    var warnings = [];
    if (dT <= 0) warnings.push("ΔT ≤ 0°C! Suv o'rtacha harorati xona haroratidan yuqori bo'lishi shart.");
    else if (dT < 15) warnings.push("ΔT juda past (< 15°C) — issiqlik berish keskin tushadi (issiqlik nasosi rejimi).");
    if (ret > sup) warnings.push("Obratka harorati podachadan yuqori kiritilgan!");
    return {
      sup: sup,
      ret: ret,
      room: room,
      tMean: round1(tMean),
      dT: round1(dT),
      valid: dT > 0,
      warnings: warnings
    };
  }

  function calcSc(dT, n) {
    if (!(dT > 0)) return 0;
    return Math.pow(dT / EN_DT, n || 1.3);
  }

  /* ── v2 · Aniq pasport nuqtalarida 0.0 W tafovut beruvchi quvvat hisobi ── */
  function calcUnitThermal(spec, dT) {
    if (!(dT > 0)) return { q1: 0, baseQ: 0, baseDt: 50, nUsed: spec.n || 1.3, exactTag: null };
    var q50 = spec.q50_m != null ? spec.q50_m : spec.q50;
    var q60 = spec.q60_m != null ? spec.q60_m : spec.q60;
    var q70 = spec.q70_m != null ? spec.q70_m : spec.q70;
    var q645 = spec.q645 != null ? spec.q645 : null;
    var qNative = spec.qNative_m != null ? spec.qNative_m : spec.qNative;
    var nativeDt = spec.qNativeDt || spec.nativeDt || 50;
    var n = spec.n || 1.3;

    // 1) Rasmiy pasport nuqtalariga aniq tushish (0.0 W farq!)
    if (Math.abs(dT - 50) < 0.02 && q50 != null && (spec.bothOfficial || nativeDt === 50 || q645 != null)) {
      return { q1: q50, baseQ: q50, baseDt: 50, nUsed: n, exactTag: 'Pasport EN 442 (ΔT=50°C)' };
    }
    if (Math.abs(dT - 60) < 0.02 && q60 != null && (spec.bothOfficial || nativeDt === 60)) {
      return { q1: q60, baseQ: q60, baseDt: 60, nUsed: n, exactTag: 'Pasport jadvali (ΔT=60°C)' };
    }
    if (Math.abs(dT - 64.5) < 0.02 && (q645 != null || nativeDt === 64.5)) {
      var val645 = q645 != null ? q645 : qNative;
      return { q1: val645, baseQ: val645, baseDt: 64.5, nUsed: n, exactTag: 'Pasport GB/T 13754 (ΔT=64.5°C)' };
    }
    if (Math.abs(dT - 70) < 0.02 && q70 != null && (spec.bothOfficial || nativeDt === 70)) {
      return { q1: q70, baseQ: q70, baseDt: 70, nUsed: n, exactTag: 'Pasport GOST (ΔT=70°C)' };
    }

    // 2) Ham q50, ham q70 rasman berilgan modellar (logarifmik uzluksiz bog'lanish)
    if (spec.bothOfficial && q50 > 0 && q70 > 0) {
      if (q60 > 0) {
        if (dT >= 60) {
          var nHi = Math.log(q70 / q60) / Math.log(70 / 60);
          return { q1: q60 * Math.pow(dT / 60, nHi), baseQ: q60, baseDt: 60, nUsed: round3(nHi), exactTag: null };
        }
        if (dT >= 50) {
          var nMid = Math.log(q60 / q50) / Math.log(60 / 50);
          return { q1: q50 * Math.pow(dT / 50, nMid), baseQ: q50, baseDt: 50, nUsed: round3(nMid), exactTag: null };
        }
        return { q1: q50 * Math.pow(dT / 50, n), baseQ: q50, baseDt: 50, nUsed: n, exactTag: null };
      }
      var nEff = Math.log(q70 / q50) / Math.log(70 / 50);
      return { q1: q50 * Math.pow(dT / 50, nEff), baseQ: q50, baseDt: 50, nUsed: round3(nEff), exactTag: null };
    }

    // 3) Yagona rasmiy tayanch (masalan faqat GOST ΔT=70, Creative ΔT=60, yoki GB/T ΔT=64.5 -> yaxlitlanmagan qNative dan!)
    var baseQ = qNative != null ? qNative : q50;
    var baseDt = qNative != null ? nativeDt : 50;
    return { q1: baseQ * Math.pow(dT / baseDt, n), baseQ: baseQ, baseDt: baseDt, nUsed: n, exactTag: null };
  }

  /* ── Seksiyalarni `seksiyaMax` dan oshganda muvozanatli bo'lish (masalan 17 -> 9 + 8) ── */
  function splitSections(totalCount, seksiyaMax) {
    var cap = Math.max(1, Math.floor(seksiyaMax || 15));
    var n = Math.max(1, Math.round(totalCount || 1));
    if (n <= cap) return [n];
    var parts = Math.ceil(n / cap);
    var base = Math.floor(n / parts);
    var rem = n % parts;
    var out = [];
    for (var i = 0; i < parts; i++) {
      out.push(base + (i < rem ? 1 : 0));
    }
    return out;
  }

  /* ── 1 ta radiatorning haqiqiy kengligi (mm) ── */
  function calcUnitWidthMm(series, unitCountOrLengthMm) {
    if (series.mode === 'panel') return Math.max(1, Number(unitCountOrLengthMm) || 1000);
    if (series.mode === 'block') return series.W_total_mm;
    var count = Math.max(1, Math.round(unitCountOrLengthMm || 1));
    return count * (series.W_sec_mm || 80) + (series.widthBaseMm || 0);
  }

  function formatSplitText(unitsArr, unitLabel) {
    if (unitsArr.length <= 1) return unitsArr[0] + ' ' + unitLabel;
    return unitsArr.join(' + ') + ' ' + unitLabel + ' (' + unitsArr.length + ' ta radiator)';
  }

  function nativeDtBadge(dt) {
    if (dt === 70) return 'ΔT = 70°C (GOST 31311)';
    if (dt === 60) return 'ΔT = 60°C (Sayt jadvali)';
    if (dt === 64.5) return 'ΔT = 64.5°C (GB/T 13754)';
    return 'ΔT = 50°C (EN 442 / TG)';
  }

  /* ── Bitta seriyani aniq parametrlar bo'yicha hisoblash (avto yoki qo'lda) ── */
  function computeSeries(brand, series, opts) {
    var qReq = Math.max(50, Number(opts && opts.qReq) || 1500);
    var tState = calcTempState(opts || {});
    var maxW = (opts && opts.maxW !== '' && opts.maxW !== null && Number(opts.maxW) > 0) ? Number(opts.maxW) : null;
    var maxH = (opts && opts.maxH !== '' && opts.maxH !== null && Number(opts.maxH) > 0) ? Number(opts.maxH) : null;
    var seksiyaMax = Math.max(2, Math.min(40, Math.round(Number(opts && opts.seksiyaMax) || 15)));
    var manualHeight = opts && opts.manualHeight ? Number(opts.manualHeight) : null;
    var manualLength = opts && opts.manualLength ? Number(opts.manualLength) : null;
    var manualCount = opts && opts.manualCount ? Math.max(1, Math.round(Number(opts.manualCount))) : null;

    var res = {
      brandId: brand.id,
      brandName: brand.brend,
      brandFull: brand.brendToliq,
      tur: brand.tur,
      seriesId: series.id,
      seriesName: series.nom,
      mode: series.mode,
      material: series.material,
      country: brand.mamlakat,
      sourceShort: brand.manbaQisqa,
      brandNote: brand.izoh,
      tempState: tState,
      maxW: maxW,
      maxH: maxH,
      seksiyaMax: seksiyaMax,
      qReq: qReq
    };

    if (series.mode === 'panel') {
      var heights = series.heights.slice().sort(function (a, b) { return a - b; });
      var lengths = series.lengths.slice().sort(function (a, b) { return a - b; });
      var chosenH = (manualHeight && series.variants[String(manualHeight)]) ? manualHeight : null;
      var chosenL = (manualLength && lengths.indexOf(manualLength) >= 0) ? manualLength : null;
      var chosenUnits = manualCount ? manualCount : null;

      if (!chosenH) {
        var fitH = maxH ? heights.filter(function (h) { return h <= maxH; }) : heights;
        if (fitH.length) {
          chosenH = fitH.indexOf(series.defaultH || 500) >= 0 ? (series.defaultH || 500) : fitH[fitH.length - 1];
        } else {
          chosenH = heights[0];
        }
      }

      var v = series.variants[String(chosenH)];
      var th = calcUnitThermal(v, tState.dT);
      var q1m_real = th.q1;
      var sc = v.q50_m > 0 ? (q1m_real / v.q50_m) : 0;

      if (!chosenL) {
        var validLens = maxW ? lengths.filter(function (l) { return l <= maxW; }) : lengths;
        if (!validLens.length) validLens = [lengths[0]];

        var foundSingle = null;
        if (tState.valid && q1m_real > 0) {
          for (var li = 0; li < validLens.length; li++) {
            if (q1m_real * (validLens[li] / 1000) >= qReq) {
              foundSingle = validLens[li];
              break;
            }
          }
        }
        if (foundSingle !== null) {
          chosenL = foundSingle;
          chosenUnits = 1;
        } else {
          var bestL = validLens[validLens.length - 1];
          var oneCap = q1m_real * (bestL / 1000);
          var needUnits = (tState.valid && oneCap > 0) ? Math.max(1, Math.ceil(qReq / oneCap)) : 1;
          var perUnitReq = qReq / needUnits;
          var optL = bestL;
          for (var uj = 0; uj < validLens.length; uj++) {
            if (q1m_real * (validLens[uj] / 1000) >= perUnitReq) {
              optL = validLens[uj];
              break;
            }
          }
          chosenL = optL;
          chosenUnits = needUnits;
        }
      }
      if (!chosenUnits) chosenUnits = 1;

      var unitLenArr = [];
      for (var ui = 0; ui < chosenUnits; ui++) unitLenArr.push(chosenL);

      var totalLenM = (chosenL * chosenUnits) / 1000;
      var qNative_1 = round1(v.qNative_m * (chosenL / 1000));
      var qNative_tot = round1(v.qNative_m * totalLenM);
      var q50_1 = round1(v.q50_m * (chosenL / 1000));
      var q50_tot = round1(v.q50_m * totalLenM);
      var q70_m_eff = v.q70_m != null ? v.q70_m : (v.q50_m * Math.pow(GOST_DT / EN_DT, v.n));
      var q70_1 = round1(q70_m_eff * (chosenL / 1000));
      var q70_tot = round1(q70_m_eff * totalLenM);
      var qReal_1 = tState.valid ? round1(q1m_real * (chosenL / 1000)) : 0;
      var qReal_tot = tState.valid ? Math.round(q1m_real * totalLenM) : 0;

      var unitW = chosenL;
      var totalW = chosenL * chosenUnits;
      var fitsH = !maxH || v.H_mm <= maxH;
      var fitsW = !maxW || unitW <= maxW;

      res.H_mm = v.H_mm;
      res.H_c_mm = v.H_c_mm;
      res.D_mm = series.D_mm;
      res.dIsAnalog = !!series.dIsAnalog;
      res.n = th.nUsed;
      res.sc = round3(sc);
      res.chosenHeight = chosenH;
      res.chosenLength = chosenL;
      res.unitsCount = chosenUnits;
      res.splitList = unitLenArr;
      res.splitText = chosenUnits > 1 ? (chosenUnits + ' × ' + chosenL + ' mm') : (chosenL + ' mm');
      res.unitLabel = chosenUnits > 1 ? (chosenUnits + ' ta panel (' + chosenL + '×' + v.H_mm + ')') : ('Tip ' + series.tip + ' · ' + v.H_mm + '×' + chosenL + ' mm');
      res.unitWidthMm = unitW;
      res.totalWidthMm = totalW;
      res.stepInfo = 'Qadam: 100 mm (panel)';
      res.fitsH = fitsH;
      res.fitsW = fitsW;
      res.fitsAll = fitsH && fitsW;

      res.qNativeDt = v.qNativeDt;
      res.qNativeBadge = nativeDtBadge(v.qNativeDt);
      res.qNative_unit = qNative_1;
      res.qNative_total = qNative_tot;
      res.q50_perM = v.q50_m;
      res.q50_unit = q50_1;
      res.q50_total = q50_tot;
      res.q70_unit = q70_1;
      res.q70_total = q70_tot;
      res.qReal_unit = qReal_1;
      res.qReal_total = qReal_tot;
      res.diffW = tState.valid ? Math.round(qReal_tot - qReq) : -qReq;
      res.diffPct = (tState.valid && qReq > 0) ? round1(((qReal_tot - qReq) / qReq) * 100) : -100;
      res.formulaText = !tState.valid
        ? 'ΔT ≤ 0°C — issiqlik bermaydi'
        : (th.exactTag
          ? (th.exactTag + ': ' + th.baseQ + ' Vt/m × ' + totalLenM.toFixed(1) + ' m = ' + qReal_tot + ' W (0 W farq)')
          : ('Q_real = ' + th.baseQ + ' Vt/m × ' + totalLenM.toFixed(1) + ' m × (' + tState.dT.toFixed(1) + ' / ' + th.baseDt + ')^' + th.nUsed + ' = ' + qReal_tot + ' W'));

      res.water_L = round2(v.water_l_m * totalLenM);
      res.waterPerUnit = round2(v.water_l_m) + ' L/m';
      res.waterAnalog = !!(series.waterIsAnalog || v.waterAnalog);
      res.mass_kg = round1(v.mass_kg_m * totalLenM);
      res.massAnalog = !!v.massAnalog;
      res.pWork = series.pWork;
      res.pTest = series.pTest || null;
      res.pAnalog = false;
      res.tMax = series.tMax;
      res.rezba = series.rezba;
      res.ulanish = series.ulanish;
      res.extraNote = v.extraNote || series.nativeLabel;
      return res;
    }

    if (series.mode === 'section') {
      var thS = calcUnitThermal(series, tState.dT);
      var q1_real = thS.q1;
      var scS = series.q50 > 0 ? (q1_real / series.q50) : 0;
      var neededSec = manualCount ? manualCount : (tState.valid && q1_real > 0 ? Math.max(1, Math.ceil(qReq / q1_real)) : 1);

      var maxPerRadByW = maxW ? Math.max(1, Math.floor((maxW - (series.widthBaseMm || 0)) / (series.W_sec_mm || 80))) : seksiyaMax;
      var effectiveMax = Math.min(seksiyaMax, maxPerRadByW);
      var splitArr = splitSections(neededSec, effectiveMax);
      var largestRadSec = splitArr[0];

      var unitW_s = calcUnitWidthMm(series, largestRadSec);
      var totalW_s = 0;
      for (var si = 0; si < splitArr.length; si++) totalW_s += calcUnitWidthMm(series, splitArr[si]);

      var qNative_tot_s = round1(series.qNative * neededSec);
      var q50_tot_s = round1(series.q50 * neededSec);
      var q70_tot_s = round1(series.q70 * neededSec);
      var qReal_tot_s = tState.valid ? Math.round(q1_real * neededSec) : 0;

      res.H_mm = series.H_mm;
      res.H_c_mm = series.H_c_mm;
      res.D_mm = series.D_mm;
      res.dIsAnalog = !!series.dAnalog;
      res.W_sec_mm = series.W_sec_mm;
      res.n = thS.nUsed;
      res.sc = round3(scS);
      res.sectionsTotal = neededSec;
      res.unitsCount = splitArr.length;
      res.splitList = splitArr;
      res.splitText = formatSplitText(splitArr, 'sek.');
      res.unitLabel = neededSec + ' seksiya' + (splitArr.length > 1 ? (' (' + splitArr.join(' + ') + ')') : '');
      res.unitWidthMm = unitW_s;
      res.totalWidthMm = totalW_s;
      res.lenWithProbkaMm = unitW_s + 25;
      res.stepInfo = series.widthBaseMm
        ? ('Qadam: ' + series.W_sec_mm + ' mm + ' + series.widthBaseMm + ' mm')
        : ('1 sek = ' + series.W_sec_mm + ' mm');
      res.fitsH = !maxH || series.H_mm <= maxH;
      res.fitsW = !maxW || unitW_s <= maxW;
      res.fitsAll = res.fitsH && res.fitsW;

      res.qNativeDt = series.nativeDt;
      res.qNativeBadge = nativeDtBadge(series.nativeDt);
      res.qNative_unit = series.qNative;
      res.qNative_total = qNative_tot_s;
      res.q50_unit = series.q50;
      res.q50_total = q50_tot_s;
      res.q70_unit = series.q70;
      res.q70_total = q70_tot_s;
      res.qReal_unit = tState.valid ? round1(q1_real) : 0;
      res.qReal_total = qReal_tot_s;
      res.diffW = tState.valid ? Math.round(qReal_tot_s - qReq) : -qReq;
      res.diffPct = (tState.valid && qReq > 0) ? round1(((qReal_tot_s - qReq) / qReq) * 100) : -100;
      res.formulaText = !tState.valid
        ? 'ΔT ≤ 0°C — issiqlik bermaydi'
        : (thS.exactTag
          ? (thS.exactTag + ': ' + thS.baseQ + ' Vt/sek × ' + neededSec + ' sek = ' + qReal_tot_s + ' W (0 W farq)')
          : ('Q_real = ' + thS.baseQ + ' Vt/sek × ' + neededSec + ' sek × (' + tState.dT.toFixed(1) + ' / ' + thS.baseDt + ')^' + thS.nUsed + ' = ' + qReal_tot_s + ' W'));

      res.water_L = round2((series.water_l_sec || 0) * neededSec);
      res.waterPerUnit = (series.water_l_sec || 0) + ' L/sek';
      res.waterAnalog = !!series.waterAnalog;
      res.mass_kg = round1((series.mass_kg || 0) * neededSec);
      res.massAnalog = !!series.massAnalog;
      res.pWork = series.pWork;
      res.pTest = series.pTest || null;
      res.pAnalog = !!series.pAnalog;
      res.tMax = series.tMax;
      res.rezba = series.rezba;
      res.ulanish = series.ulanish;
      res.extraNote = series.extraNote || '';
      return res;
    }

    // mode === 'block'
    var thB = calcUnitThermal(series, tState.dT);
    var q1_block_real = thB.q1;
    var scB = series.q50 > 0 ? (q1_block_real / series.q50) : 0;
    var neededBlocks = manualCount ? manualCount : (tState.valid && q1_block_real > 0 ? Math.max(1, Math.ceil(qReq / q1_block_real)) : 1);
    var blockArr = [];
    for (var bi = 0; bi < neededBlocks; bi++) blockArr.push(1);

    var unitW_b = series.W_total_mm;
    var totalW_b = unitW_b * neededBlocks;
    var qNative_tot_b = round1(series.qNative * neededBlocks);
    var q50_tot_b = round1(series.q50 * neededBlocks);
    var q70_tot_b = round1(series.q70 * neededBlocks);
    var qReal_tot_b = tState.valid ? Math.round(q1_block_real * neededBlocks) : 0;

    res.H_mm = series.H_mm;
    res.H_c_mm = series.H_c_mm;
    res.D_mm = series.D_mm;
    res.dIsAnalog = !!series.dAnalog;
    res.n = thB.nUsed;
    res.sc = round3(scB);
    res.unitsCount = neededBlocks;
    res.splitList = blockArr;
    res.splitText = neededBlocks + ' dona blok (' + unitW_b + ' mm)';
    res.unitLabel = neededBlocks + ' × yaxlit blok (' + series.H_mm + '×' + unitW_b + ' mm)';
    res.unitWidthMm = unitW_b;
    res.totalWidthMm = totalW_b;
    res.stepInfo = 'Yaxlit blok kengligi: ' + unitW_b + ' mm';
    res.fitsH = !maxH || series.H_mm <= maxH;
    res.fitsW = !maxW || unitW_b <= maxW;
    res.fitsAll = res.fitsH && res.fitsW;

    res.qNativeDt = series.nativeDt;
    res.qNativeBadge = nativeDtBadge(series.nativeDt);
    res.qNative_unit = series.qNative;
    res.qNative_total = qNative_tot_b;
    res.q50_unit = series.q50;
    res.q50_total = q50_tot_b;
    res.q70_unit = series.q70;
    res.q70_total = q70_tot_b;
    res.qReal_unit = tState.valid ? round1(q1_block_real) : 0;
    res.qReal_total = qReal_tot_b;
    res.diffW = tState.valid ? Math.round(qReal_tot_b - qReq) : -qReq;
    res.diffPct = (tState.valid && qReq > 0) ? round1(((qReal_tot_b - qReq) / qReq) * 100) : -100;
    res.formulaText = !tState.valid
      ? 'ΔT ≤ 0°C — issiqlik bermaydi'
      : (thB.exactTag
        ? (thB.exactTag + ': ' + thB.baseQ + ' Vt/blok × ' + neededBlocks + ' dona = ' + qReal_tot_b + ' W (0 W farq)')
        : ('Q_real = ' + thB.baseQ + ' Vt/blok × ' + neededBlocks + ' dona × (' + tState.dT.toFixed(1) + ' / ' + thB.baseDt + ')^' + thB.nUsed + ' = ' + qReal_tot_b + ' W'));

    res.water_L = round2((series.water_l || 0) * neededBlocks);
    res.waterPerUnit = (series.water_l || 0) + ' L/blok';
    res.waterAnalog = !!series.waterAnalog;
    res.mass_kg = round1((series.mass_kg || 0) * neededBlocks);
    res.massAnalog = !!series.massAnalog;
    res.pWork = series.pWork;
    res.pTest = series.pTest || null;
    res.pAnalog = !!series.pAnalog;
    res.tMax = series.tMax;
    res.rezba = series.rezba;
    res.ulanish = series.ulanish;
    res.extraNote = series.extraNote || '';
    return res;
  }

  function compareAllBrands(opts, filterTur) {
    var rows = [];
    BRENDLAR.forEach(function (brand) {
      if (filterTur && filterTur !== 'all' && brand.tur !== filterTur) return;
      brand.seriyalar.forEach(function (ser) {
        rows.push(computeSeries(brand, ser, opts));
      });
    });
    return rows;
  }

  function getBrandsByTur(tur) {
    if (!tur || tur === 'all') return BRENDLAR;
    return BRENDLAR.filter(function (b) { return b.tur === tur; });
  }

  function findBrandAndSeries(brandId, seriesId) {
    var brand = BREND_MAP[brandId] || BRENDLAR[0];
    var ser = null;
    if (seriesId) {
      for (var i = 0; i < brand.seriyalar.length; i++) {
        if (brand.seriyalar[i].id === seriesId) { ser = brand.seriyalar[i]; break; }
      }
    }
    if (!ser) ser = brand.seriyalar[0];
    return { brand: brand, series: ser };
  }

  return {
    EN_DT: EN_DT,
    GOST_DT: GOST_DT,
    GB_DT: GB_DT,
    BRENDLAR: BRENDLAR,
    calcTempState: calcTempState,
    calcSc: calcSc,
    calcUnitThermal: calcUnitThermal,
    splitSections: splitSections,
    calcUnitWidthMm: calcUnitWidthMm,
    getBrandsByTur: getBrandsByTur,
    findBrandAndSeries: findBrandAndSeries,
    computeSeries: computeSeries,
    compareAllBrands: compareAllBrands
  };
}));
