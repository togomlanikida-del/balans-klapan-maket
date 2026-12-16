/**
 * ============================================================================
 * HVAC PRO — 10 Brend · 106 Seriya (Seksiya + Vertikal) 1:1 3D PBR Moduli
 * Fayl: lod400/radiatorlar-3d.js (UMD: Node + Brauzer + Maket + Ilova)
 * ============================================================================
 * Blender 4.2.9 LTS da zavod pasportlari va rasmiy katalog rasmlari asosida
 * 1:1 eksport qilingan meshlar (lod400/radiator-blender-meshes.js, POS_SCALE=12000).
 *
 * Koordinata shartnomasi (Z-up, 1 birlik = 1 metr, lod400/hvac-lod400.js bilan 1:1):
 *   - X: Uzunlik (-L/2 .. +L/2)
 *   - Y: Chuqurlik (-D/2 old xona tomon .. +D/2 orqa devor tomon)
 *   - Z: Balandlik (0 .. H)
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    var api = factory();
    root.HvacRadiatorlar3D = api;
    root.RADIATORLAR_3D = api;
    root.buildRadiator3D = api.buildRadiator3D;
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var BRAND_LIST = [{"id":"seksiya_akfa","tur":"seksiya","brend":"Akfa","brendToliq":"Akfa (Classic / Avangard / Caliente / Benevento / Monza / Eterno)","mamlakat":"O'zbekiston","manbaQisqa":"akfa-comfort.uz/radiators-sectional.html + akfaaluminium.com (GOST ΔT=70°C)","seriesIds":["akfa_classic_500","akfa_classic_350","akfa_avangard_500","akfa_caliente_500","akfa_benevento_500","akfa_benevento_lite","akfa_monza_500","akfa_eterno_500","akfa_eterno_lite"]},{"id":"seksiya_royal_thermo","tur":"seksiya","brend":"Royal Thermo","brendToliq":"Royal Thermo (BiLiner / Revolution / Indigo / Vittoria / PianoForte)","mamlakat":"Rossiya","manbaQisqa":"royal_tech_catalog_2022.pdf (6 va 13-bet — ΔT=50 / 60 / 70 jadvallari)","seriesIds":["rt_biliner_500","rt_biliner_350","rt_rev_500","rt_rev_350","rt_indigo_500","rt_vittoria_500","rt_vittoria_300","rt_pf_500","rt_pf_300","rt_biliner_al500","rt_rev_al500","rt_rev_al350","rt_indigo_al500"]},{"id":"seksiya_rifar","tur":"seksiya","brend":"Rifar","brendToliq":"Rifar (Monolit / SUPReMO / Base / Alum — 200..500)","mamlakat":"Rossiya","manbaQisqa":"rifar.ru 08.2025 Pasportlar: Monolit, SUPReMO, Base, Alum","seriesIds":["rifar_sup_500","rifar_sup_350","rifar_mon_500","rifar_mon_350","rifar_mon_300","rifar_base_500","rifar_base_350","rifar_base_200","rifar_alum_500","rifar_alum_350","rifar_alum_200"]},{"id":"seksiya_global","tur":"seksiya","brend":"Global","brendToliq":"Global Radiatori (Style Plus / Style Extra / Style / Vox / Vox Extra / Iseo / Vip)","mamlakat":"Italiya","manbaQisqa":"globalradiator.ru + globalradiatori.it + global_doc_9ac/6b9.pdf (Zavod pasporti ΔT=70°C)","seriesIds":["gl_sp_500","gl_sp_350","gl_sp_600","gl_se_500","gl_se_350","gl_st_500","gl_st_350","gl_vox_500","gl_vox_350","gl_voxex_500","gl_voxex_350","gl_iseo_500","gl_iseo_350","gl_vip_500","gl_vip_350"]},{"id":"vertikal_global_oscar","tur":"vertikal","brend":"Global Oscar","brendToliq":"Global Radiatori (Oscar 1000..2000)","mamlakat":"Italiya","manbaQisqa":"global_oscar_dop.pdf + global_doc_9ac.pdf (Zavod pasporti ΔT=70°C)","seriesIds":["oscar_1800","oscar_2000","oscar_1600","oscar_1400","oscar_1200","oscar_1000"]},{"id":"vertikal_savia","tur":"vertikal","brend":"Savia","brendToliq":"Savia (Савиа — @saviauz 25 ta model + Glotr SKU)","mamlakat":"Xitoy (KNR)","manbaQisqa":"t.me/s/saviauz ([78]..[105] при Т=50 С) + glotr.uz (GB/T 13754 ΔT=64.5°C)","seriesIds":["savia_elise","savia_fabiona","savia_raimon","savia_prima","savia_natalia","savia_rosana","savia_mariana","savia_stella","savia_isabel","savia_valeria","savia_bronze","savia_lorenza","savia_milana","savia_maury","savia_vinerra","savia_gabriel","savia_gretti","savia_bianco","savia_verto","savia_tubero","savia_divero"]},{"id":"vertikal_rifar","tur":"vertikal","brend":"Rifar","brendToliq":"Rifar (Tubog Trubchatiy + Convex Monolit)","mamlakat":"Rossiya","manbaQisqa":"rifar_tubog.pdf + rifar_convex.pdf (08.2025 rasmiy pasportlar)","seriesIds":["tubog_2180","tubog_3180","tubog_2150","tubog_3150","tubog_2200","tubog_3200","convex_500_22","convex_500_18"]},{"id":"vertikal_royal_thermo","tur":"vertikal","brend":"Royal Thermo","brendToliq":"Royal Thermo (Pianoforte Tower 200/300/500 & Shift Q30/R22)","mamlakat":"Rossiya","manbaQisqa":"royal_tech_catalog_2022.pdf (13-bet) + royal_shift_q30.pdf + royal_shift_r22.pdf","seriesIds":["rt_pf_tower_22","rt_pf_tower_18","rt_pf_tower_300_22","rt_pf_tower_300_18","rt_shift_q30","rt_shift_r22"]},{"id":"vertikal_sr_lux","tur":"vertikal","brend":"SR Lux","brendToliq":"SR Lux (СР люкс — srlux.uz API)","mamlakat":"Xitoy / O'zbekiston","manbaQisqa":"https://srlux.uz/api/models/{code} (Zavod pasporti GB/T 13754 ΔT=64.5°C)","seriesIds":["srlux_gz2","srlux_gz3","srlux_jd3015","srlux_jd3030","srlux_jd5025","srlux_jd6812","srlux_jdgl6","srlux_jdc22_600","srlux_jdc22_400"]},{"id":"vertikal_sira_akfa","tur":"vertikal","brend":"Sira / Akfa Aurora","brendToliq":"Sira Rubino (Italiya) & Sira by AKFA Aurora","mamlakat":"Italiya / O'zbekiston","manbaQisqa":"sira_cok.pdf + akfaaluminium.com (Zavod pasporti GOST ΔT=70°C)","seriesIds":["sira_rub_1800","sira_rub_2000","sira_rub_1600","sira_rub_1400","sira_rub_1200","sira_rub_1000","akfa_aurora_1800","akfa_aurora_1500"]},{"id":"seksiya_kfa","tur":"seksiya","brend":"KFA Armatura","brendToliq":"KFA Armatura (Polsha · PN-EN 442 ΔT=50°C)","mamlakat":"Polsha","manbaQisqa":"KFA_Armatura.pdf (07/2020/EN)","seriesIds":["kfa_g500f","kfa_g350f","kfa_g600f"]},{"id":"vertikal_irsap","tur":"vertikal","brend":"IRSAP","brendToliq":"IRSAP Tesi 2 / Tesi 3 (Italiya · EN 442 ΔT=50°C)","mamlakat":"Italiya","manbaQisqa":"IRSAP Dati tecnici TESI","seriesIds":["irsap_tesi2_1800","irsap_tesi3_1800"]}];
  var SERIES_SPECS = {"akfa_classic_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_classic_500","nom":"Classic 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":575,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":175,"nativeDt":70,"mass_kg":1.16,"water_l_sec":0.44,"water_l":null,"geomFamily":"akfa_classic","refImg":"akfa_classic500.webp","topStyle":"grid2_step","frontStyle":"flat_chamfer","badge":false},"akfa_classic_350":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_classic_350","nom":"Classic 350 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":422,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":162,"nativeDt":70,"mass_kg":0.9,"water_l_sec":0.35,"water_l":null,"geomFamily":"akfa_classic","refImg":"akfa_classic350.webp","topStyle":"grid2_step","frontStyle":"flat_chamfer","badge":false},"akfa_avangard_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_avangard_500","nom":"Avangard 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":550,"H_c_mm":500,"D_mm":85,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":30,"pTest":null,"tMax":110,"qNative":178,"nativeDt":70,"mass_kg":1.76,"water_l_sec":0.2,"water_l":null,"geomFamily":"akfa_avangard","refImg":"akfa_avangard.webp","topStyle":"louver_slant","frontStyle":"flat_tall","badge":false},"akfa_caliente_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_caliente_500","nom":"Caliente 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":500,"H_c_mm":440,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":200,"nativeDt":70,"mass_kg":1.2,"water_l_sec":0.42,"water_l":null,"geomFamily":"akfa_caliente","refImg":"akfa_caliente.webp","topStyle":"canopy_arch3","frontStyle":"rounded_shield","badge":false},"akfa_benevento_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_benevento_500","nom":"Benevento 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":550,"H_c_mm":500,"D_mm":85,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":190,"nativeDt":70,"mass_kg":1.5,"water_l_sec":0.2,"water_l":null,"geomFamily":"akfa_benevento","refImg":"akfa_benevento.webp","topStyle":"grid2_sq","frontStyle":"flat_chamfer","badge":false},"akfa_benevento_lite":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_benevento_lite","nom":"Benevento Lite 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":550,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":165,"nativeDt":70,"mass_kg":0.8,"water_l_sec":0.36,"water_l":null,"geomFamily":"akfa_benevento_lite","refImg":"akfa_benevento_lite.webp","topStyle":"grid1_lite","frontStyle":"flat_tall","badge":false},"akfa_monza_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_monza_500","nom":"Monza / Andromeda 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":575,"H_c_mm":500,"D_mm":85,"W_sec_mm":81,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":201,"nativeDt":70,"mass_kg":1.2,"water_l_sec":0.44,"water_l":null,"geomFamily":"akfa_monza","refImg":"akfa_monza.webp","topStyle":"louver2_monza","frontStyle":"flat_chamfer","badge":false},"akfa_eterno_500":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_eterno_500","nom":"Eterno 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":575,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":24,"pTest":null,"tMax":110,"qNative":195,"nativeDt":70,"mass_kg":1,"water_l_sec":0.38,"water_l":null,"geomFamily":"akfa_eterno","refImg":"akfa_eterno.webp","topStyle":"arch2_round","frontStyle":"chamfer_stem","badge":false},"akfa_eterno_lite":{"brandId":"seksiya_akfa","brend":"Akfa","tur":"seksiya","id":"akfa_eterno_lite","nom":"Eterno Lite 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":550,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":30,"pTest":null,"tMax":110,"qNative":165,"nativeDt":70,"mass_kg":1,"water_l_sec":0.2,"water_l":null,"geomFamily":"akfa_eterno_lite","refImg":"akfa_eterno_lite.webp","topStyle":"arch2_shallow","frontStyle":"chamfer_stem","badge":false},"rt_biliner_500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_biliner_500","nom":"BiLiner 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":574,"H_c_mm":500,"D_mm":87,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\" (VD)","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":171,"nativeDt":70,"mass_kg":1.9,"water_l_sec":0.205,"water_l":null,"geomFamily":"rt_biliner","refImg":"rt_biliner_500.webp","topStyle":"wing2","frontStyle":"wing_convex","badge":"rt"},"rt_biliner_350":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_biliner_350","nom":"BiLiner 350 (Bimetall)","mode":"section","material":"Bimetall","H_mm":430,"H_c_mm":350,"D_mm":83,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\" (VD)","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":115,"nativeDt":70,"mass_kg":1.32,"water_l_sec":0.175,"water_l":null,"geomFamily":"rt_biliner","refImg":"rt_biliner_350.webp","topStyle":"wing2","frontStyle":"wing_convex","badge":"rt"},"rt_rev_500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_rev_500","nom":"Revolution Bimetall 2.0 500","mode":"section","material":"Bimetall","H_mm":564,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":30,"pTest":45,"tMax":110,"qNative":160,"nativeDt":70,"mass_kg":1.85,"water_l_sec":0.205,"water_l":null,"geomFamily":"rt_revolution","refImg":"rt_rev_500.webp","topStyle":"arch3_rev","frontStyle":"flat_wavy","badge":"rt"},"rt_rev_350":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_rev_350","nom":"Revolution Bimetall 350","mode":"section","material":"Bimetall","H_mm":410,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":30,"pTest":45,"tMax":110,"qNative":122,"nativeDt":70,"mass_kg":1.42,"water_l_sec":0.175,"water_l":null,"geomFamily":"rt_revolution","refImg":"rt_rev_350.webp","topStyle":"arch3_rev","frontStyle":"flat_wavy","badge":"rt"},"rt_indigo_500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_indigo_500","nom":"Indigo Super+ 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":572,"H_c_mm":500,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":30,"pTest":45,"tMax":110,"qNative":190,"nativeDt":70,"mass_kg":1.95,"water_l_sec":0.205,"water_l":null,"geomFamily":"rt_indigo","refImg":"rt_indigo.webp","topStyle":"reverse_hood","frontStyle":"flat_tall","badge":"rt"},"rt_vittoria_500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_vittoria_500","nom":"Vittoria Super 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":560,"H_c_mm":500,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":175,"nativeDt":70,"mass_kg":1.75,"water_l_sec":0.205,"water_l":null,"geomFamily":"rt_vittoria","refImg":"rt_vittoria_500.webp","topStyle":"arch3_round","frontStyle":"narrow_convex","badge":"rt"},"rt_vittoria_300":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_vittoria_300","nom":"Vittoria 300 (Bimetall)","mode":"section","material":"Bimetall","H_mm":360,"H_c_mm":300,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":120,"nativeDt":70,"mass_kg":1.36,"water_l_sec":0.17,"water_l":null,"geomFamily":"rt_vittoria","refImg":"rt_vittoria_300.webp","topStyle":"arch3_round","frontStyle":"narrow_convex","badge":"rt"},"rt_pf_500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_pf_500","nom":"PianoForte 500 (Bimetall dizayn)","mode":"section","material":"Bimetall","H_mm":591,"H_c_mm":500,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":189,"nativeDt":70,"mass_kg":2.1,"water_l_sec":0.205,"water_l":null,"geomFamily":"rt_pianoforte","refImg":"rt_pf_500.webp","topStyle":"pf_key","frontStyle":"pf_tilt","badge":"rt","alternatingTiltDeg":3.8},"rt_pf_300":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_pf_300","nom":"PianoForte 300 (Bimetall dizayn)","mode":"section","material":"Bimetall","H_mm":380,"H_c_mm":300,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Pastki 50mm VD","pWork":30,"pTest":45,"tMax":110,"qNative":123,"nativeDt":70,"mass_kg":1.47,"water_l_sec":0.182,"water_l":null,"geomFamily":"rt_pianoforte","refImg":"rt_pf_300.webp","topStyle":"pf_key","frontStyle":"pf_tilt","badge":"rt","alternatingTiltDeg":3.8},"rt_biliner_al500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_biliner_al500","nom":"BiLiner Alum 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":574,"H_c_mm":500,"D_mm":87,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":110,"qNative":175,"nativeDt":70,"mass_kg":1.31,"water_l_sec":0.37,"water_l":null,"geomFamily":"rt_biliner_al","refImg":"rt_biliner_500.webp","topStyle":"wing2","frontStyle":"wing_convex","badge":"rt"},"rt_rev_al500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_rev_al500","nom":"Revolution 2.0 80 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":564,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":110,"qNative":170,"nativeDt":70,"mass_kg":1.3,"water_l_sec":0.37,"water_l":null,"geomFamily":"rt_revolution_al","refImg":"rt_rev_500.webp","topStyle":"arch3_rev","frontStyle":"flat_wavy","badge":"rt"},"rt_rev_al350":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_rev_al350","nom":"Revolution 80 350 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":410,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":110,"qNative":128,"nativeDt":70,"mass_kg":1,"water_l_sec":0.28,"water_l":null,"geomFamily":"rt_revolution_al","refImg":"rt_rev_350.webp","topStyle":"arch3_rev","frontStyle":"flat_wavy","badge":"rt"},"rt_indigo_al500":{"brandId":"seksiya_royal_thermo","brend":"Royal Thermo","tur":"seksiya","id":"rt_indigo_al500","nom":"Indigo 2.0 100 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":572,"H_c_mm":500,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":110,"qNative":180,"nativeDt":70,"mass_kg":1.35,"water_l_sec":0.37,"water_l":null,"geomFamily":"rt_indigo_al","refImg":"rt_indigo.webp","topStyle":"reverse_hood","frontStyle":"flat_tall","badge":"rt"},"rifar_sup_500":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_sup_500","nom":"SUPReMO 500 (Monolit Bimetall)","mode":"section","material":"Monolit Bimetall","H_mm":575,"H_c_mm":500,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Ventil pastki 50mm","pWork":30,"pTest":45,"tMax":135,"qNative":202,"nativeDt":70,"mass_kg":2.2,"water_l_sec":0.22,"water_l":null,"geomFamily":"rifar_supremo","refImg":"rifar_sup_500.webp","topStyle":"slot2_smooth","frontStyle":"rounded_mono","badge":false},"rifar_sup_350":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_sup_350","nom":"SUPReMO 350 (Monolit Bimetall)","mode":"section","material":"Monolit Bimetall","H_mm":425,"H_c_mm":350,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Ventil pastki 50mm","pWork":30,"pTest":45,"tMax":135,"qNative":150,"nativeDt":70,"mass_kg":1.65,"water_l_sec":0.19,"water_l":null,"geomFamily":"rifar_supremo","refImg":"rifar_sup_350.webp","topStyle":"slot2_smooth","frontStyle":"rounded_mono","badge":false},"rifar_mon_500":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_mon_500","nom":"Monolit 500 (Monolit Bimetall)","mode":"section","material":"Monolit Bimetall","H_mm":577,"H_c_mm":500,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Ventil pastki 50mm","pWork":30,"pTest":45,"tMax":135,"qNative":191,"nativeDt":70,"mass_kg":2.1,"water_l_sec":0.2,"water_l":null,"geomFamily":"rifar_monolit","refImg":"rifar_mon_500.webp","topStyle":"slot5_crisp","frontStyle":"flat_mono","badge":false},"rifar_mon_350":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_mon_350","nom":"Monolit 350","mode":"section","material":"Monolit Bimetall","H_mm":425,"H_c_mm":350,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Ventil pastki 50mm","pWork":30,"pTest":45,"tMax":135,"qNative":138,"nativeDt":70,"mass_kg":1.45,"water_l_sec":0.18,"water_l":null,"geomFamily":"rifar_monolit","refImg":"rifar_mon_350.webp","topStyle":"slot5_crisp","frontStyle":"flat_mono","badge":false},"rifar_mon_300":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_mon_300","nom":"Monolit 300","mode":"section","material":"Monolit Bimetall","H_mm":365,"H_c_mm":300,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Ventil pastki 50mm","pWork":30,"pTest":45,"tMax":135,"qNative":124,"nativeDt":70,"mass_kg":1.33,"water_l_sec":0.17,"water_l":null,"geomFamily":"rifar_monolit","refImg":"rifar_mon_300.webp","topStyle":"slot5_crisp","frontStyle":"flat_mono","badge":false},"rifar_base_500":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_base_500","nom":"Base 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":570,"H_c_mm":500,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Ventil","pWork":20,"pTest":30,"tMax":135,"qNative":197,"nativeDt":70,"mass_kg":1.84,"water_l_sec":0.2,"water_l":null,"geomFamily":"rifar_base","refImg":"rifar_base_500.webp","topStyle":"arch3_base","frontStyle":"flat_chamfer","badge":false},"rifar_base_350":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_base_350","nom":"Base 350","mode":"section","material":"Bimetall","H_mm":415,"H_c_mm":350,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Ventil","pWork":20,"pTest":30,"tMax":135,"qNative":139,"nativeDt":70,"mass_kg":1.25,"water_l_sec":0.18,"water_l":null,"geomFamily":"rifar_base","refImg":"rifar_base_350.webp","topStyle":"arch3_base","frontStyle":"flat_chamfer","badge":false},"rifar_base_200":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_base_200","nom":"Base 200 (Past oyna)","mode":"section","material":"Bimetall","H_mm":261,"H_c_mm":200,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":135,"qNative":100,"nativeDt":70,"mass_kg":0.9,"water_l_sec":0.16,"water_l":null,"geomFamily":"rifar_base_200","refImg":"rifar_base_200.webp","topStyle":"open_ribs","frontStyle":"open_200","badge":false,"openBack":true},"rifar_alum_500":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_alum_500","nom":"Alum 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":565,"H_c_mm":500,"D_mm":90,"W_sec_mm":81,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Ventil","pWork":20,"pTest":30,"tMax":135,"qNative":186,"nativeDt":70,"mass_kg":1.42,"water_l_sec":0.27,"water_l":null,"geomFamily":"rifar_alum","refImg":"rifar_alum_500.webp","topStyle":"arch3_soft","frontStyle":"soft_oval","badge":false},"rifar_alum_350":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_alum_350","nom":"Alum 350","mode":"section","material":"Alyuminiy","H_mm":415,"H_c_mm":350,"D_mm":90,"W_sec_mm":81,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Yon / Ventil","pWork":20,"pTest":30,"tMax":135,"qNative":137,"nativeDt":70,"mass_kg":1,"water_l_sec":0.19,"water_l":null,"geomFamily":"rifar_alum","refImg":"rifar_alum_350.webp","topStyle":"arch3_soft","frontStyle":"soft_oval","badge":false},"rifar_alum_200":{"brandId":"seksiya_rifar","brend":"Rifar","tur":"seksiya","id":"rifar_alum_200","nom":"Alum 200 (Past oyna)","mode":"section","material":"Alyuminiy","H_mm":265,"H_c_mm":200,"D_mm":90,"W_sec_mm":81,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":20,"pTest":30,"tMax":135,"qNative":99,"nativeDt":70,"mass_kg":0.72,"water_l_sec":0.16,"water_l":null,"geomFamily":"rifar_alum_200","refImg":"rifar_alum_200.webp","topStyle":"open_ribs","frontStyle":"open_200","badge":false,"openBack":true},"gl_sp_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_sp_500","nom":"Style Plus 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":575,"H_c_mm":500,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":185,"nativeDt":70,"mass_kg":2.02,"water_l_sec":0.18,"water_l":null,"geomFamily":"gl_style_plus","refImg":"global_style_plus.webp","topStyle":"hood2","frontStyle":"flat_neck","badge":false},"gl_sp_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_sp_350","nom":"Style Plus 350 (Bimetall)","mode":"section","material":"Bimetall","H_mm":425,"H_c_mm":350,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":140,"nativeDt":70,"mass_kg":1.63,"water_l_sec":0.17,"water_l":null,"geomFamily":"gl_style_plus","refImg":"global_style_plus.webp","topStyle":"hood2","frontStyle":"flat_neck","badge":false},"gl_sp_600":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_sp_600","nom":"Style Plus 600 (Bimetall)","mode":"section","material":"Bimetall","H_mm":675,"H_c_mm":600,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":210,"nativeDt":70,"mass_kg":2.31,"water_l_sec":0.19,"water_l":null,"geomFamily":"gl_style_plus","refImg":"global_style_plus.webp","topStyle":"hood2","frontStyle":"flat_neck","badge":false},"gl_se_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_se_500","nom":"Style Extra 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":568,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":178,"nativeDt":70,"mass_kg":1.85,"water_l_sec":0.21,"water_l":null,"geomFamily":"gl_style_extra","refImg":"global_style_extra.webp","topStyle":"hood1","frontStyle":"flat_neck","badge":false},"gl_se_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_se_350","nom":"Style Extra 350 (Bimetall)","mode":"section","material":"Bimetall","H_mm":418,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":121,"nativeDt":70,"mass_kg":1.46,"water_l_sec":0.17,"water_l":null,"geomFamily":"gl_style_extra","refImg":"global_style_extra.webp","topStyle":"hood1","frontStyle":"flat_neck","badge":false},"gl_st_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_st_500","nom":"Style 500 (Bimetall)","mode":"section","material":"Bimetall","H_mm":575,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":174,"nativeDt":70,"mass_kg":1.93,"water_l_sec":0.18,"water_l":null,"geomFamily":"gl_style","refImg":"global_style.webp","topStyle":"hood2_classic","frontStyle":"flat_neck","badge":false},"gl_st_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_st_350","nom":"Style 350 (Bimetall)","mode":"section","material":"Bimetall","H_mm":425,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":35,"pTest":52.5,"tMax":110,"qNative":130,"nativeDt":70,"mass_kg":1.53,"water_l_sec":0.16,"water_l":null,"geomFamily":"gl_style","refImg":"global_style.webp","topStyle":"hood2_classic","frontStyle":"flat_neck","badge":false},"gl_vox_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_vox_500","nom":"Vox 500 / Vox R 500 (Al)","mode":"section","material":"Alyuminiy","H_mm":590,"H_c_mm":500,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":195,"nativeDt":70,"mass_kg":1.45,"water_l_sec":0.46,"water_l":null,"geomFamily":"gl_vox","refImg":"global_vox.webp","topStyle":"canopy3","frontStyle":"flat_chamfer","badge":false},"gl_vox_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_vox_350","nom":"Vox 350 / Vox R 350 (Al)","mode":"section","material":"Alyuminiy","H_mm":440,"H_c_mm":350,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":145,"nativeDt":70,"mass_kg":1.12,"water_l_sec":0.35,"water_l":null,"geomFamily":"gl_vox","refImg":"global_vox.webp","topStyle":"canopy3","frontStyle":"flat_chamfer","badge":false},"gl_voxex_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_voxex_500","nom":"Vox Extra 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":577,"H_c_mm":500,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":184,"nativeDt":70,"mass_kg":1.28,"water_l_sec":0.44,"water_l":null,"geomFamily":"gl_vox_extra","refImg":"global_vox_extra.webp","topStyle":"canopy_barrel","frontStyle":"flat_chamfer","badge":false},"gl_voxex_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_voxex_350","nom":"Vox Extra 350 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":427,"H_c_mm":350,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":136,"nativeDt":70,"mass_kg":0.99,"water_l_sec":0.36,"water_l":null,"geomFamily":"gl_vox_extra","refImg":"global_vox_extra.webp","topStyle":"canopy_barrel","frontStyle":"flat_chamfer","badge":false},"gl_iseo_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_iseo_500","nom":"Iseo 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":582,"H_c_mm":500,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":182,"nativeDt":70,"mass_kg":1.31,"water_l_sec":0.44,"water_l":null,"geomFamily":"gl_iseo","refImg":"global_iseo.webp","topStyle":"stepped4","frontStyle":"narrow_fin","badge":false},"gl_iseo_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_iseo_350","nom":"Iseo 350 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":432,"H_c_mm":350,"D_mm":80,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":135,"nativeDt":70,"mass_kg":1.04,"water_l_sec":0.36,"water_l":null,"geomFamily":"gl_iseo","refImg":"global_iseo.webp","topStyle":"stepped4","frontStyle":"narrow_fin","badge":false},"gl_vip_500":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_vip_500","nom":"Vip 500 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":590,"H_c_mm":500,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":186,"nativeDt":70,"mass_kg":1.62,"water_l_sec":0.39,"water_l":null,"geomFamily":"gl_vip","refImg":"global_vip.webp","topStyle":"grid2_flat","frontStyle":"flat_tall","badge":false},"gl_vip_350":{"brandId":"seksiya_global","brend":"Global","tur":"seksiya","id":"gl_vip_350","nom":"Vip 350 (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":440,"H_c_mm":350,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":110,"qNative":147,"nativeDt":70,"mass_kg":1.13,"water_l_sec":0.35,"water_l":null,"geomFamily":"gl_vip","refImg":"global_vip.webp","topStyle":"grid2_flat","frontStyle":"flat_tall","badge":false},"oscar_1800":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_1800","nom":"Oscar 1800","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1846,"H_c_mm":1800,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":467,"nativeDt":70,"mass_kg":3.53,"water_l_sec":0.69,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"oscar_2000":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_2000","nom":"Oscar 2000","mode":"section","material":"Ekstr. Alyuminiy","H_mm":2046,"H_c_mm":2000,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":506,"nativeDt":70,"mass_kg":3.86,"water_l_sec":0.76,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"oscar_1600":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_1600","nom":"Oscar 1600","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1646,"H_c_mm":1600,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":427,"nativeDt":70,"mass_kg":3.18,"water_l_sec":0.62,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"oscar_1400":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_1400","nom":"Oscar 1400","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1446,"H_c_mm":1400,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":386,"nativeDt":70,"mass_kg":2.8,"water_l_sec":0.56,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"oscar_1200":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_1200","nom":"Oscar 1200","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1246,"H_c_mm":1200,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":344,"nativeDt":70,"mass_kg":2.43,"water_l_sec":0.49,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"oscar_1000":{"brandId":"vertikal_global_oscar","brend":"Global Oscar","tur":"vertikal","id":"oscar_1000","nom":"Oscar 1000","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1046,"H_c_mm":1000,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki 50mm VD","pWork":16,"pTest":24,"tMax":110,"qNative":300,"nativeDt":70,"mass_kg":2.05,"water_l_sec":0.42,"water_l":null,"geomFamily":"gl_oscar","refImg":"global_oscar.webp","topStyle":"extruded_cap","frontStyle":"extruded_flat"},"savia_elise":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_elise","nom":"Elise (1800×480, 8×2 po'lat)","mode":"block","material":"Po'lat (2 qator 8×2)","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":480,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":2300,"nativeDt":50,"mass_kg":32,"water_l_sec":null,"water_l":19,"geomFamily":"savia_elise","refImg":"savia_elise.webp","cols":8,"rows":2,"tubeProfile":"round_col","tubeW":48,"tubeD":42},"savia_fabiona":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_fabiona","nom":"Fabiona (1800×445, 5×2 alyuminiy)","mode":"block","material":"Alyuminiy (2 qator 5×2)","H_mm":1800,"H_c_mm":1750,"D_mm":105,"W_sec_mm":null,"W_total_mm":445,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":2800,"nativeDt":50,"mass_kg":26,"water_l_sec":null,"water_l":6.5,"geomFamily":"savia_fabiona","refImg":"savia_fabiona.webp","cols":5,"rows":2,"tubeProfile":"arched_d","tubeW":78,"tubeD":44},"savia_raimon":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_raimon","nom":"Raimon (1800×466, 5 alyuminiy)","mode":"block","material":"Alyuminiy (5 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":95,"W_sec_mm":null,"W_total_mm":466,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":2400,"nativeDt":50,"mass_kg":19.5,"water_l_sec":null,"water_l":3.4,"geomFamily":"savia_raimon","refImg":"savia_raimon.webp","cols":5,"rows":1,"tubeProfile":"raimon_wing","tubeW":88,"tubeD":95},"savia_prima":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_prima","nom":"Prima / Tessa (1800×355, 4×2 Al)","mode":"block","material":"Alyuminiy (4×2)","H_mm":1800,"H_c_mm":1750,"D_mm":105,"W_sec_mm":null,"W_total_mm":355,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":2200,"nativeDt":50,"mass_kg":21,"water_l_sec":null,"water_l":5.2,"geomFamily":"savia_prima","refImg":"savia_prima.webp","cols":4,"rows":2,"tubeProfile":"arched_d","tubeW":78,"tubeD":44},"savia_natalia":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_natalia","nom":"Natalia (1800×399, 12 po'lat)","mode":"block","material":"Po'lat (12 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":70,"W_sec_mm":null,"W_total_mm":399,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1800,"nativeDt":50,"mass_kg":24,"water_l_sec":null,"water_l":14.4,"geomFamily":"savia_natalia","refImg":"savia_natalia.webp","cols":12,"rows":1,"tubeProfile":"rect_bar","tubeW":22,"tubeD":34},"savia_rosana":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_rosana","nom":"Rosana (1800×366, 5 alyuminiy)","mode":"block","material":"Alyuminiy (5 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":95,"W_sec_mm":null,"W_total_mm":366,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":1800,"nativeDt":50,"mass_kg":17.5,"water_l_sec":null,"water_l":3.3,"geomFamily":"savia_rosana","refImg":"savia_rosana.webp","cols":5,"rows":1,"tubeProfile":"flat_panel","tubeW":66,"tubeD":56},"savia_mariana":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_mariana","nom":"Mariana (1800×452, 6×2 po'lat)","mode":"block","material":"Po'lat (2 qator 6×2)","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":452,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1732,"nativeDt":50,"mass_kg":26,"water_l_sec":null,"water_l":14.5,"geomFamily":"savia_mariana","refImg":"savia_mariana.webp","cols":6,"rows":2,"tubeProfile":"flat_oval","tubeW":64,"tubeD":36},"savia_stella":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_stella","nom":"Stella (1800×360, 6×2 po'lat)","mode":"block","material":"Po'lat (2 qator 6×2)","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":360,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1700,"nativeDt":50,"mass_kg":25,"water_l_sec":null,"water_l":14,"geomFamily":"savia_stella","refImg":"savia_stella.webp","cols":6,"rows":2,"tubeProfile":"round_col","tubeW":48,"tubeD":42},"savia_isabel":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_isabel","nom":"Isabel / Liona / Melissa (1800×455, 5 Al)","mode":"block","material":"Alyuminiy (5 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":95,"W_sec_mm":null,"W_total_mm":455,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":1500,"nativeDt":50,"mass_kg":17.5,"water_l_sec":null,"water_l":3.3,"geomFamily":"savia_isabel","refImg":"savia_isabel.webp","cols":5,"rows":1,"tubeProfile":"arched_d","tubeW":80,"tubeD":58},"savia_valeria":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_valeria","nom":"Valeria (1800×315, 8 alyuminiy)","mode":"block","material":"Alyuminiy (8 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":90,"W_sec_mm":null,"W_total_mm":315,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":16,"pTest":null,"tMax":110,"qNative":1500,"nativeDt":50,"mass_kg":17,"water_l_sec":null,"water_l":4,"geomFamily":"savia_valeria","refImg":"savia_valeria.webp","cols":8,"rows":1,"tubeProfile":"rect_blade","tubeW":31,"tubeD":48},"savia_bronze":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_bronze","nom":"Bronze / Sofia (1800×376, 8 po'lat)","mode":"block","material":"Po'lat (8 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":70,"W_sec_mm":null,"W_total_mm":376,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1400,"nativeDt":50,"mass_kg":19,"water_l_sec":null,"water_l":9.6,"geomFamily":"savia_bronze","refImg":"savia_bronze.webp","cols":8,"rows":1,"tubeProfile":"round_col","tubeW":38,"tubeD":38},"savia_lorenza":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_lorenza","nom":"Lorenza (1800×300, 4×2 po'lat)","mode":"block","material":"Po'lat (2 qator 4×2)","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":300,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1154,"nativeDt":50,"mass_kg":18,"water_l_sec":null,"water_l":9.8,"geomFamily":"savia_lorenza","refImg":"savia_lorenza.webp","cols":4,"rows":2,"tubeProfile":"flat_oval","tubeW":64,"tubeD":36},"savia_milana":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_milana","nom":"Milana (1800×381, 4×2 po'lat)","mode":"block","material":"Po'lat (2 qator 4×2)","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":381,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1100,"nativeDt":50,"mass_kg":18,"water_l_sec":null,"water_l":9.8,"geomFamily":"savia_milana","refImg":"savia_milana.webp","cols":4,"rows":2,"tubeProfile":"flat_mirror","tubeW":42,"tubeD":36,"mirrorCenter":true},"savia_maury":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_maury","nom":"Maury (1800×475, 8 po'lat oval)","mode":"block","material":"Po'lat oval (8 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":70,"W_sec_mm":null,"W_total_mm":475,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1077,"nativeDt":50,"mass_kg":17.5,"water_l_sec":null,"water_l":9.2,"geomFamily":"savia_maury","refImg":"savia_maury.webp","cols":8,"rows":1,"tubeProfile":"oval_col","tubeW":48,"tubeD":36},"savia_vinerra":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_vinerra","nom":"Vinerra / Alesia (1800×287, 6 po'lat)","mode":"block","material":"Po'lat (6 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":70,"W_sec_mm":null,"W_total_mm":287,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1019,"nativeDt":50,"mass_kg":14.5,"water_l_sec":null,"water_l":7.2,"geomFamily":"savia_vinerra","refImg":"savia_vinerra.webp","cols":6,"rows":1,"tubeProfile":"round_col","tubeW":38,"tubeD":38},"savia_gabriel":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_gabriel","nom":"Gabriel (1800×600, 1 po'lat panel)","mode":"block","material":"Po'lat panel","H_mm":1800,"H_c_mm":1750,"D_mm":68,"W_sec_mm":null,"W_total_mm":600,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":900,"nativeDt":50,"mass_kg":22,"water_l_sec":null,"water_l":5.5,"geomFamily":"savia_gabriel","refImg":"savia_gabriel.webp","cols":1,"rows":1,"tubeProfile":"solid_panel","tubeW":600,"tubeD":22},"savia_gretti":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_gretti","nom":"Gretti (1800×500, 1 po'lat panel)","mode":"block","material":"Po'lat panel","H_mm":1800,"H_c_mm":1750,"D_mm":68,"W_sec_mm":null,"W_total_mm":500,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":800,"nativeDt":50,"mass_kg":19,"water_l_sec":null,"water_l":4.8,"geomFamily":"savia_gretti","refImg":"savia_gretti.webp","cols":1,"rows":1,"tubeProfile":"solid_panel","tubeW":500,"tubeD":22},"savia_bianco":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_bianco","nom":"Bianco (1800×470, 10 sek · Glotr)","mode":"block","material":"Alyuminiy (10 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":90,"W_sec_mm":null,"W_total_mm":470,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":12,"pTest":null,"tMax":110,"qNative":2418,"nativeDt":64.5,"mass_kg":22,"water_l_sec":null,"water_l":5.5,"geomFamily":"savia_bianco","refImg":"savia_bianco.webp","cols":10,"rows":1,"tubeProfile":"round_col","tubeW":40,"tubeD":54},"savia_verto":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_verto","nom":"Verto (1800×375, 8 sek · Glotr)","mode":"block","material":"Alyuminiy (8 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":90,"W_sec_mm":null,"W_total_mm":375,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":12,"pTest":null,"tMax":110,"qNative":1934,"nativeDt":64.5,"mass_kg":18,"water_l_sec":null,"water_l":4.4,"geomFamily":"savia_verto","refImg":"savia_verto.webp","cols":8,"rows":1,"tubeProfile":"round_col","tubeW":40,"tubeD":54},"savia_tubero":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_tubero","nom":"Tubero (1800×465, 10 sek · Glotr)","mode":"block","material":"Po'lat trubchatiy (10 sek)","H_mm":1800,"H_c_mm":1750,"D_mm":79,"W_sec_mm":null,"W_total_mm":465,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1699,"nativeDt":64.5,"mass_kg":23,"water_l_sec":null,"water_l":12,"geomFamily":"savia_tubero","refImg":"savia_tubero.webp","cols":10,"rows":1,"tubeProfile":"oval_col","tubeW":40,"tubeD":36},"savia_divero":{"brandId":"vertikal_savia","brend":"Savia","tur":"vertikal","id":"savia_divero","nom":"Divero (1800×325 · Glotr)","mode":"block","material":"Mis-Alyuminiy","H_mm":1800,"H_c_mm":1750,"D_mm":75,"W_sec_mm":null,"W_total_mm":325,"widthBaseMm":0,"rezba":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":1290,"nativeDt":64.5,"mass_kg":12,"water_l_sec":null,"water_l":2.5,"geomFamily":"savia_divero","refImg":"savia_divero.webp","cols":5,"rows":1,"tubeProfile":"flat_panel","tubeW":58,"tubeD":48},"tubog_2180":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_2180","nom":"Tubog TUB 2180 (2-trubali, 1800)","mode":"section","material":"Correx Po'lat","H_mm":1800,"H_c_mm":1735,"D_mm":66,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":198,"nativeDt":70,"mass_kg":2.89,"water_l_sec":1.47,"water_l":null,"geomFamily":"rifar_tubog_2","refImg":"rifar_tubog_2col.webp","cols":2,"tubeD":25},"tubog_3180":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_3180","nom":"Tubog TUB 3180 (3-trubali, 1800)","mode":"section","material":"Correx Po'lat","H_mm":1800,"H_c_mm":1735,"D_mm":107,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":320,"nativeDt":70,"mass_kg":4.28,"water_l_sec":2.2,"water_l":null,"geomFamily":"rifar_tubog_3","refImg":"rifar_tubog_3col.webp","cols":3,"tubeD":25},"tubog_2150":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_2150","nom":"Tubog TUB 2150 (2-trubali, 1500)","mode":"section","material":"Correx Po'lat","H_mm":1500,"H_c_mm":1435,"D_mm":66,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":167,"nativeDt":70,"mass_kg":2.4,"water_l_sec":1.24,"water_l":null,"geomFamily":"rifar_tubog_2","refImg":"rifar_tubog_2col.webp","cols":2,"tubeD":25},"tubog_3150":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_3150","nom":"Tubog TUB 3150 (3-trubali, 1500)","mode":"section","material":"Correx Po'lat","H_mm":1500,"H_c_mm":1435,"D_mm":107,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":267,"nativeDt":70,"mass_kg":3.59,"water_l_sec":1.86,"water_l":null,"geomFamily":"rifar_tubog_3","refImg":"rifar_tubog_3col.webp","cols":3,"tubeD":25},"tubog_2200":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_2200","nom":"Tubog TUB 2200 (2-trubali, 2000)","mode":"section","material":"Correx Po'lat","H_mm":2000,"H_c_mm":1935,"D_mm":66,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":216,"nativeDt":70,"mass_kg":3.17,"water_l_sec":1.62,"water_l":null,"geomFamily":"rifar_tubog_2","refImg":"rifar_tubog_2col.webp","cols":2,"tubeD":25},"tubog_3200":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"tubog_3200","nom":"Tubog TUB 3200 (3-trubali, 2000)","mode":"section","material":"Correx Po'lat","H_mm":2000,"H_c_mm":1935,"D_mm":107,"W_sec_mm":46,"W_total_mm":null,"widthBaseMm":0,"rezba":"G3/4\"","ulanish":"Yon / Pastki 50mm","pWork":16,"pTest":24,"tMax":110,"qNative":330,"nativeDt":70,"mass_kg":4.74,"water_l_sec":2.42,"water_l":null,"geomFamily":"rifar_tubog_3","refImg":"rifar_tubog_3col.webp","cols":3,"tubeD":25},"convex_500_22":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"convex_500_22","nom":"Convex 500-22 (Butun blok 22 sek.)","mode":"block","material":"Monolit Bimetall","H_mm":1760,"H_c_mm":500,"D_mm":77,"W_sec_mm":null,"W_total_mm":550,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki 50mm Ventil / Yon","pWork":30,"pTest":45,"tMax":120,"qNative":2176,"nativeDt":70,"mass_kg":38.3,"water_l_sec":null,"water_l":4.4,"geomFamily":"rifar_convex","refImg":"rifar_convex_22.webp","horizSecs":22},"convex_500_18":{"brandId":"vertikal_rifar","brend":"Rifar","tur":"vertikal","id":"convex_500_18","nom":"Convex 500-18 (Butun blok 18 sek.)","mode":"block","material":"Monolit Bimetall","H_mm":1440,"H_c_mm":500,"D_mm":77,"W_sec_mm":null,"W_total_mm":550,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki 50mm Ventil / Yon","pWork":30,"pTest":45,"tMax":120,"qNative":1782,"nativeDt":70,"mass_kg":31.3,"water_l_sec":null,"water_l":3.6,"geomFamily":"rifar_convex","refImg":"rifar_convex_18.webp","horizSecs":18},"rt_pf_tower_22":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_pf_tower_22","nom":"Pianoforte Tower 500-22 (Blok)","mode":"block","material":"Bimetall","H_mm":1760,"H_c_mm":500,"D_mm":100,"W_sec_mm":null,"W_total_mm":591,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki / Yon","pWork":30,"pTest":45,"tMax":110,"qNative":1968,"nativeDt":70,"mass_kg":46.2,"water_l_sec":null,"water_l":4.51,"geomFamily":"rt_pf_tower","refImg":"rt_pf_tower.webp","horizSecs":22,"alternatingTiltDeg":3.8},"rt_pf_tower_18":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_pf_tower_18","nom":"Pianoforte Tower 500-18 (Blok)","mode":"block","material":"Bimetall","H_mm":1440,"H_c_mm":500,"D_mm":100,"W_sec_mm":null,"W_total_mm":591,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki / Yon","pWork":30,"pTest":45,"tMax":110,"qNative":1610,"nativeDt":70,"mass_kg":37.8,"water_l_sec":null,"water_l":3.69,"geomFamily":"rt_pf_tower","refImg":"rt_pf_tower.webp","horizSecs":18,"alternatingTiltDeg":3.8},"rt_pf_tower_300_22":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_pf_tower_300_22","nom":"Pianoforte Tower 300-22 (Blok)","mode":"block","material":"Bimetall","H_mm":1760,"H_c_mm":300,"D_mm":100,"W_sec_mm":null,"W_total_mm":380,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki / Yon","pWork":30,"pTest":45,"tMax":110,"qNative":1181,"nativeDt":70,"mass_kg":32.34,"water_l_sec":null,"water_l":4,"geomFamily":"rt_pf_tower","refImg":"rt_pf_tower.webp","horizSecs":22,"alternatingTiltDeg":3.8},"rt_pf_tower_300_18":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_pf_tower_300_18","nom":"Pianoforte Tower 300-18 (Blok)","mode":"block","material":"Bimetall","H_mm":1440,"H_c_mm":300,"D_mm":100,"W_sec_mm":null,"W_total_mm":380,"widthBaseMm":0,"rezba":"G1\" / G3/4\"","ulanish":"Pastki / Yon","pWork":30,"pTest":45,"tMax":110,"qNative":996,"nativeDt":70,"mass_kg":26.46,"water_l_sec":null,"water_l":3.28,"geomFamily":"rt_pf_tower","refImg":"rt_pf_tower.webp","horizSecs":18,"alternatingTiltDeg":3.8},"rt_shift_q30":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_shift_q30","nom":"Shift Q30-2180 (Kvadrat 30×30)","mode":"section","material":"Po'lat kvadrat 30×30","H_mm":1800,"H_c_mm":1760,"D_mm":98,"W_sec_mm":45,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1/2\"","ulanish":"Pastki / Yon G1/2\"","pWork":10,"pTest":15,"tMax":110,"qNative":315,"nativeDt":70,"mass_kg":5.1,"water_l_sec":3.28,"water_l":null,"geomFamily":"rt_shift_q30","refImg":"rt_shift_q30.webp","rows":2,"tubeW":30,"tubeD":30,"shape":"square"},"rt_shift_r22":{"brandId":"vertikal_royal_thermo","brend":"Royal Thermo","tur":"vertikal","id":"rt_shift_r22","nom":"Shift R22-2180 (Yumaloq D22)","mode":"section","material":"Po'lat yumaloq Ø22","H_mm":1800,"H_c_mm":1760,"D_mm":72,"W_sec_mm":40,"W_total_mm":null,"widthBaseMm":20,"rezba":"G1/2\"","ulanish":"Pastki / Yon G1/2\"","pWork":10,"pTest":15,"tMax":110,"qNative":192,"nativeDt":70,"mass_kg":2.5,"water_l_sec":1.11,"water_l":null,"geomFamily":"rt_shift_r22","refImg":"rt_shift_r22.webp","rows":2,"tubeD":22,"shape":"round"},"srlux_gz2":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_gz2","nom":"GZ2 1800 (2-kolonali, D=70)","mode":"section","material":"Po'lat","H_mm":1800,"H_c_mm":1735,"D_mm":70,"W_sec_mm":45,"W_total_mm":null,"widthBaseMm":20,"rezba":"G1/2\"","ulanish":"Yon / Pastki","pWork":10,"pTest":null,"tMax":110,"qNative":178.2,"nativeDt":64.5,"mass_kg":3.09,"water_l_sec":1.47,"water_l":null,"geomFamily":"srlux_gz2","refImg":"srlux_gz2.webp","cols":2,"tubeD":25},"srlux_gz3":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_gz3","nom":"GZ3 1800 (3-kolonali, D=100)","mode":"section","material":"Po'lat","H_mm":1800,"H_c_mm":1735,"D_mm":100,"W_sec_mm":45,"W_total_mm":null,"widthBaseMm":20,"rezba":"G1/2\"","ulanish":"Yon / Pastki","pWork":10,"pTest":null,"tMax":110,"qNative":247.8,"nativeDt":64.5,"mass_kg":4.35,"water_l_sec":2.2,"water_l":null,"geomFamily":"srlux_gz3","refImg":"srlux_gz3.webp","cols":3,"tubeD":25},"srlux_jd3015":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jd3015","nom":"JD3015 1800 (30×15 mm, D=90)","mode":"section","material":"Po'lat profil","H_mm":1800,"H_c_mm":1750,"D_mm":90,"W_sec_mm":28,"W_total_mm":null,"widthBaseMm":3,"rezba":"G1/2\"","ulanish":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":206.5,"nativeDt":64.5,"mass_kg":3.43,"water_l_sec":1.4,"water_l":null,"geomFamily":"srlux_jd3015","refImg":"srlux_jd3015.webp","rows":2,"tubeW":15,"tubeD":30,"shape":"rect"},"srlux_jd3030":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jd3030","nom":"JD3030 1800 (30×30 mm, D=65)","mode":"section","material":"Po'lat kvadrat","H_mm":1800,"H_c_mm":1750,"D_mm":65,"W_sec_mm":43,"W_total_mm":null,"widthBaseMm":3,"rezba":"G1/2\"","ulanish":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":136.5,"nativeDt":64.5,"mass_kg":3.21,"water_l_sec":1.9,"water_l":null,"geomFamily":"srlux_jd3030","refImg":"srlux_jd3030.webp","rows":2,"tubeW":30,"tubeD":30,"shape":"square"},"srlux_jd5025":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jd5025","nom":"JD5025 1800 (50×25 mm, D=79)","mode":"section","material":"Po'lat profil","H_mm":1800,"H_c_mm":1750,"D_mm":79,"W_sec_mm":59,"W_total_mm":null,"widthBaseMm":3,"rezba":"G1/2\"","ulanish":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":283.1,"nativeDt":64.5,"mass_kg":4.47,"water_l_sec":2,"water_l":null,"geomFamily":"srlux_jd5025","refImg":"srlux_jd5025.webp","rows":1,"tubeW":50,"tubeD":25,"shape":"flat_oval"},"srlux_jd6812":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jd6812","nom":"JD6812 1800 (68×12 mm, D=61)","mode":"section","material":"Po'lat yassi","H_mm":1800,"H_c_mm":1750,"D_mm":61,"W_sec_mm":76,"W_total_mm":null,"widthBaseMm":3,"rezba":"G1/2\"","ulanish":"Pastki / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":359.2,"nativeDt":64.5,"mass_kg":5.71,"water_l_sec":1.6,"water_l":null,"geomFamily":"srlux_jd6812","refImg":"srlux_jd6812.webp","rows":2,"tubeW":68,"tubeD":12,"shape":"knife_blade"},"srlux_jdgl6":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jdgl6","nom":"JDGL6 1800 (Po'lat + Alyuminiy)","mode":"section","material":"Po'lat + Alyuminiy","H_mm":1800,"H_c_mm":1750,"D_mm":75,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":15,"rezba":"G1/2\"","ulanish":"Pastki / Yon","pWork":12,"pTest":null,"tMax":110,"qNative":339.4,"nativeDt":64.5,"mass_kg":3.08,"water_l_sec":0.7,"water_l":null,"geomFamily":"srlux_jdgl6","refImg":"srlux_jdgl6.webp","rows":1,"shape":"steel_alum"},"srlux_jdc22_600":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jdc22_600","nom":"JDC22 1800×600 (Vertikal Panel)","mode":"block","material":"Po'lat panel","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":600,"widthBaseMm":0,"rezba":"G1/2\"","ulanish":"Pastki 50mm / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":4205,"nativeDt":64.5,"mass_kg":51.7,"water_l_sec":null,"water_l":15,"geomFamily":"srlux_jdc22","refImg":"srlux_jdc22.webp","shape":"vert_panel_22"},"srlux_jdc22_400":{"brandId":"vertikal_sr_lux","brend":"SR Lux","tur":"vertikal","id":"srlux_jdc22_400","nom":"JDC22 1800×400 (Vertikal Panel)","mode":"block","material":"Po'lat panel","H_mm":1800,"H_c_mm":1750,"D_mm":100,"W_sec_mm":null,"W_total_mm":400,"widthBaseMm":0,"rezba":"G1/2\"","ulanish":"Pastki 50mm / Yon","pWork":10,"pTest":null,"tMax":110,"qNative":3016,"nativeDt":64.5,"mass_kg":36,"water_l_sec":null,"water_l":10,"geomFamily":"srlux_jdc22","refImg":"srlux_jdc22.webp","shape":"vert_panel_22"},"sira_rub_1800":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_1800","nom":"Sira Rubino 1800","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1842,"H_c_mm":1800,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":469,"nativeDt":70,"mass_kg":3.45,"water_l_sec":0.65,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"sira_rub_2000":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_2000","nom":"Sira Rubino 2000","mode":"section","material":"Ekstr. Alyuminiy","H_mm":2042,"H_c_mm":2000,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":502,"nativeDt":70,"mass_kg":3.8,"water_l_sec":0.7,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"sira_rub_1600":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_1600","nom":"Sira Rubino 1600","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1642,"H_c_mm":1600,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":434,"nativeDt":70,"mass_kg":3.1,"water_l_sec":0.58,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"sira_rub_1400":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_1400","nom":"Sira Rubino 1400","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1442,"H_c_mm":1400,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":397,"nativeDt":70,"mass_kg":2.75,"water_l_sec":0.54,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"sira_rub_1200":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_1200","nom":"Sira Rubino 1200","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1242,"H_c_mm":1200,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":356,"nativeDt":70,"mass_kg":2.4,"water_l_sec":0.47,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"sira_rub_1000":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"sira_rub_1000","nom":"Sira Rubino 1000","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1042,"H_c_mm":1000,"D_mm":100,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon / Pastki","pWork":25,"pTest":null,"tMax":110,"qNative":312,"nativeDt":70,"mass_kg":2,"water_l_sec":0.41,"water_l":null,"geomFamily":"sira_rubino","refImg":"sira_rubino.webp","topStyle":"rounded_cap"},"akfa_aurora_1800":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"akfa_aurora_1800","nom":"Sira by AKFA Aurora 1800","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1845,"H_c_mm":1800,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"1/2\"","ulanish":"4/6/10 sek. yig'ma","pWork":24,"pTest":null,"tMax":110,"qNative":450,"nativeDt":70,"mass_kg":3.4,"water_l_sec":0.375,"water_l":null,"geomFamily":"akfa_aurora","refImg":"akfa_aurora.webp","topStyle":"stepped_band"},"akfa_aurora_1500":{"brandId":"vertikal_sira_akfa","brend":"Sira / Akfa Aurora","tur":"vertikal","id":"akfa_aurora_1500","nom":"Sira by AKFA Aurora 1500","mode":"section","material":"Ekstr. Alyuminiy","H_mm":1545,"H_c_mm":1500,"D_mm":95,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"1/2\"","ulanish":"4/6 sek. yig'ma","pWork":24,"pTest":null,"tMax":110,"qNative":405,"nativeDt":70,"mass_kg":2.85,"water_l_sec":0.32,"water_l":null,"geomFamily":"akfa_aurora","refImg":"akfa_aurora.webp","topStyle":"stepped_band"},"kfa_g350f":{"brandId":"seksiya_kfa","brend":"KFA Armatura","tur":"seksiya","id":"kfa_g350f","meshId":"akfa_classic_350","nom":"G350F (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":422,"H_c_mm":350,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":95,"qNative":86.0,"nativeDt":50,"mass_kg":1.05,"water_l_sec":0.22,"water_l":null,"geomFamily":"akfa_classic","refImg":"kfa_g350f.webp","topStyle":"grid2_step","frontStyle":"flat_chamfer","badge":false},"kfa_g500f":{"brandId":"seksiya_kfa","brend":"KFA Armatura","tur":"seksiya","id":"kfa_g500f","meshId":"akfa_classic_500","nom":"G500F (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":572,"H_c_mm":500,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":95,"qNative":111.8,"nativeDt":50,"mass_kg":1.3,"water_l_sec":0.3,"water_l":null,"geomFamily":"akfa_classic","refImg":"kfa_g500f.webp","topStyle":"grid2_step","frontStyle":"flat_chamfer","badge":false},"kfa_g600f":{"brandId":"seksiya_kfa","brend":"KFA Armatura","tur":"seksiya","id":"kfa_g600f","meshId":"gl_sp_600","nom":"G600F (Alyuminiy)","mode":"section","material":"Alyuminiy","H_mm":672,"H_c_mm":600,"D_mm":90,"W_sec_mm":80,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1\"","ulanish":"Yon G1\"","pWork":16,"pTest":24,"tMax":95,"qNative":131.3,"nativeDt":50,"mass_kg":1.52,"water_l_sec":0.35,"water_l":null,"geomFamily":"akfa_classic","refImg":"kfa_g600f.webp","topStyle":"grid2_step","frontStyle":"flat_chamfer","badge":false},"irsap_tesi2_1800":{"brandId":"vertikal_irsap","brend":"IRSAP","tur":"vertikal","id":"irsap_tesi2_1800","meshId":"tubog_2180","nom":"Tesi 2 1800","mode":"section","material":"Po'lat (2-ustunli trubchatiy)","H_mm":1800,"H_c_mm":1735,"D_mm":65,"W_sec_mm":45,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1/2\"","ulanish":"6 / 8 / 10 / 12 el.","pWork":10,"pTest":13,"tMax":95,"qNative":124.3,"nativeDt":50,"mass_kg":2.3,"water_l_sec":1.58,"water_l":null,"geomFamily":"rifar_tubog_2","refImg":"irsap_tesi2.webp","cols":2,"tubeD":25},"irsap_tesi3_1800":{"brandId":"vertikal_irsap","brend":"IRSAP","tur":"vertikal","id":"irsap_tesi3_1800","meshId":"tubog_3180","nom":"Tesi 3 1800","mode":"section","material":"Po'lat (3-ustunli trubchatiy)","H_mm":1800,"H_c_mm":1735,"D_mm":101,"W_sec_mm":45,"W_total_mm":null,"widthBaseMm":0,"rezba":"G1/2\"","ulanish":"6 / 8 / 10 / 12 el.","pWork":10,"pTest":13,"tMax":95,"qNative":168.9,"nativeDt":50,"mass_kg":3.4,"water_l_sec":2.47,"water_l":null,"geomFamily":"rifar_tubog_3","refImg":"irsap_tesi3.webp","cols":3,"tubeD":25}};
  var SERIES_IDS = Object.keys(SERIES_SPECS);

  var COLOR_PALETTES = {
    white:    { nom: 'RAL 9016 Oq',        hex: 0xf4f6fa, cavityHex: 0x768292, rough: 0.28, metal: 0.04, coat: 0.30, env: 0.52 },
    black:    { nom: 'Qora Mat (Noir)',    hex: 0x151921, cavityHex: 0x07090c, rough: 0.44, metal: 0.12, coat: 0.05, env: 0.28 },
    graphite: { nom: 'Grafit / Antratsit', hex: 0x38414e, cavityHex: 0x161b22, rough: 0.34, metal: 0.34, coat: 0.16, env: 0.48 },
    silver:   { nom: 'Kumush (Silver)',    hex: 0xc0c9d4, cavityHex: 0x626b79, rough: 0.24, metal: 0.68, coat: 0.20, env: 0.62 }
  };

  function getBlenderBundle() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacRadiatorBlenderMeshes) return globalThis.HvacRadiatorBlenderMeshes;
    if (typeof window !== 'undefined' && window.HvacRadiatorBlenderMeshes) return window.HvacRadiatorBlenderMeshes;
    if (typeof self !== 'undefined' && self.HvacRadiatorBlenderMeshes) return self.HvacRadiatorBlenderMeshes;
    if (typeof module === 'object' && typeof require === 'function') {
      try { return require('./radiator-blender-meshes.js'); } catch (_) {}
    }
    return null;
  }

  function decodeB64Bytes(b64) {
    if (typeof Buffer !== 'undefined') {
      var buf = Buffer.from(b64, 'base64');
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }

  var _geoCache = new WeakMap();
  function getDecodedGeo(THREE, cacheKey, entry, posScale) {
    var map = _geoCache.get(THREE);
    if (!map) { map = Object.create(null); _geoCache.set(THREE, map); }
    if (map[cacheKey]) return map[cacheKey];

    var sc = posScale || 12000.0;
    var p16 = new Int16Array(decodeB64Bytes(entry.p));
    var n8 = new Int8Array(decodeB64Bytes(entry.n));
    var idx = new Uint16Array(decodeB64Bytes(entry.i));
    var vCnt = Math.floor(p16.length / 3);
    var pos = new Float32Array(p16.length);
    var nrm = new Float32Array(n8.length);
    var col = new Float32Array(vCnt * 3);
    for (var i = 0; i < p16.length; i++) pos[i] = p16[i] / sc;
    for (var j = 0; j < n8.length; j++) nrm[j] = n8[j] / 127.0;
    if (entry.a) {
      var a8 = new Uint8Array(decodeB64Bytes(entry.a));
      for (var k = 0; k < vCnt; k++) {
        var aoVal = (k < a8.length ? a8[k] : 255) / 255.0;
        col[k * 3] = aoVal;
        col[k * 3 + 1] = aoVal;
        col[k * 3 + 2] = aoVal;
      }
    } else {
      for (var k2 = 0; k2 < col.length; k2++) col[k2] = 1.0;
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geom.setIndex(new THREE.BufferAttribute(idx, 1));
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    map[cacheKey] = geom;
    return geom;
  }

  function createMaterials(THREE, colorKey) {
    var pal = COLOR_PALETTES[colorKey] || COLOR_PALETTES.white;
    var usePhys = typeof THREE.MeshPhysicalMaterial === 'function';
    var bodyMat = usePhys
      ? new THREE.MeshPhysicalMaterial({
          color: pal.hex,
          vertexColors: true,
          roughness: pal.rough,
          metalness: pal.metal,
          clearcoat: pal.coat,
          clearcoatRoughness: 0.22,
          envMapIntensity: pal.env || 0.52,
          side: THREE.DoubleSide
        })
      : new THREE.MeshStandardMaterial({
          color: pal.hex,
          vertexColors: true,
          roughness: pal.rough,
          metalness: pal.metal,
          envMapIntensity: pal.env || 0.52,
          side: THREE.DoubleSide
        });

    var cavityMat = new THREE.MeshStandardMaterial({
      color: pal.cavityHex,
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.14,
      side: THREE.DoubleSide
    });

    var coreSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3b4859,
      vertexColors: true,
      roughness: 0.30,
      metalness: 0.88,
      envMapIntensity: 0.88,
      side: THREE.DoubleSide
    });

    var coreAlumMat = new THREE.MeshStandardMaterial({
      color: 0x8ea2b8,
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 0.84,
      side: THREE.DoubleSide
    });

    var hwBodyMat = bodyMat.clone();

    var nippleMat = new THREE.MeshStandardMaterial({
      color: 0x667080,
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.90,
      envMapIntensity: 0.78,
      side: THREE.DoubleSide
    });

    var brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a44a,
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 0.82
    });

    var chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      vertexColors: true,
      roughness: 0.14,
      metalness: 0.92,
      envMapIntensity: 1.25
    });

    var rubberMat = new THREE.MeshStandardMaterial({
      color: 0x15181d,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.04
    });
    var gasketMat = new THREE.MeshStandardMaterial({
      color: 0xd6dce4,
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.02
    });

    var mirrorTex = null;
    if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
      try {
        var mc = document.createElement('canvas'); mc.width = 128; mc.height = 256;
        var mg = mc.getContext('2d');
        var mgr = mg.createLinearGradient(0, 0, 128, 256);
        mgr.addColorStop(0.00, '#dbeafe');
        mgr.addColorStop(0.28, '#f8fafc');
        mgr.addColorStop(0.52, '#cbd5e1');
        mgr.addColorStop(0.68, '#94a3b8');
        mgr.addColorStop(1.00, '#64748b');
        mg.fillStyle = mgr; mg.fillRect(0, 0, 128, 256);
        // Subtle architectural window pane reflection highlight
        mg.fillStyle = 'rgba(255,255,255,0.45)';
        mg.beginPath(); mg.moveTo(0, 35); mg.lineTo(128, 85); mg.lineTo(128, 125); mg.lineTo(0, 75); mg.closePath(); mg.fill();
        mg.fillStyle = 'rgba(255,255,255,0.25)';
        mg.beginPath(); mg.moveTo(0, 140); mg.lineTo(128, 185); mg.lineTo(128, 200); mg.lineTo(0, 155); mg.closePath(); mg.fill();
        mirrorTex = new THREE.CanvasTexture(mc);
        if (THREE.sRGBEncoding) mirrorTex.encoding = THREE.sRGBEncoding;
      } catch (e) {}
    }
    var mirrorMat = usePhys
      ? new THREE.MeshPhysicalMaterial({
          color: 0xf0f6fc,
          map: mirrorTex,
          emissive: 0x4e6278,
          emissiveMap: mirrorTex,
          emissiveIntensity: 0.48,
          roughness: 0.05,
          metalness: 0.25,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          envMapIntensity: 1.6,
          side: THREE.DoubleSide
        })
      : new THREE.MeshStandardMaterial({
          color: 0xf0f6fc,
          map: mirrorTex,
          emissive: 0x4e6278,
          emissiveMap: mirrorTex,
          emissiveIntensity: 0.48,
          roughness: 0.06,
          metalness: 0.25,
          envMapIntensity: 1.5,
          side: THREE.DoubleSide
        });

    return {
      body: bodyMat,
      hw_body: hwBodyMat,
      gasket: gasketMat,
      cavity: cavityMat,
      core_steel: coreSteelMat,
      core_alum: coreAlumMat,
      nipple: nippleMat,
      brass: brassMat,
      chrome: chromeMat,
      rubber: rubberMat,
      mirror: mirrorMat
    };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function calcBodyWidthMm(spec, sections) {
    if (spec.mode === 'block') return spec.W_total_mm;
    var n = clamp(Math.round(sections || 8), 1, 25);
    return n * (spec.W_sec_mm || 80) + (spec.widthBaseMm || 0);
  }

  function addHwMesh(THREE, grp, hwMap, hwKey, posScale, mat, pos, rotZ, name) {
    var entry = hwMap[hwKey];
    if (!entry) return null;
    var g = getDecodedGeo(THREE, 'hw_' + hwKey, entry, posScale);
    var m = new THREE.Mesh(g, mat);
    m.name = name || hwKey;
    m.castShadow = true;
    m.receiveShadow = true;
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rotZ) m.rotation.z = rotZ;
    grp.add(m);
    return m;
  }

  function getCachedCapGeo(THREE, capW, colRadius) {
    var map = _geoCache.get(THREE);
    if (!map) { map = Object.create(null); _geoCache.set(THREE, map); }
    var r = colRadius || 0.017;
    var ck = 'cap_' + Math.round(capW * 10000) + '_' + Math.round(r * 10000);
    if (map[ck]) return map[ck];
    var g = new THREE.CylinderGeometry(r, r, capW, 18);
    g.rotateZ(Math.PI / 2);
    map[ck] = g;
    return g;
  }

  function getCachedBoxGeo(THREE, w, h, d) {
    var map = _geoCache.get(THREE);
    if (!map) { map = Object.create(null); _geoCache.set(THREE, map); }
    var ck = 'box_' + Math.round(w * 10000) + '_' + Math.round(h * 10000) + '_' + Math.round(d * 10000);
    if (map[ck]) return map[ck];
    var g = new THREE.BoxGeometry(w, h, d);
    map[ck] = g;
    return g;
  }

  function getCachedCylGeoZ(THREE, r, h) {
    var map = _geoCache.get(THREE);
    if (!map) { map = Object.create(null); _geoCache.set(THREE, map); }
    var ck = 'cylz_' + Math.round(r * 10000) + '_' + Math.round(h * 10000);
    if (map[ck]) return map[ck];
    var g = new THREE.CylinderGeometry(r, r, h, 18);
    g.rotateX(Math.PI / 2); // Z-up model space: CylinderGeometry defaults to Y axis -> rotate +90deg X aligns along Z!
    map[ck] = g;
    return g;
  }

  function buildRadiatorCore(THREE, opts) {
    var o = opts || {};
    var rawId = o.seriesId || o.id;
    var sid = (typeof rawId === 'string' && Object.prototype.hasOwnProperty.call(SERIES_SPECS, rawId)) ? rawId : SERIES_IDS[0];
    var spec = SERIES_SPECS[sid];
    var ws = spec.W_sec_mm || 80;
    var defaultSec = spec.tur === 'seksiya'
      ? 8
      : (ws <= 32 ? 16 : (ws <= 48 ? 10 : (ws <= 66 ? 8 : 6)));
    var colorKey = COLOR_PALETTES[o.color] ? o.color : 'white';
    var conn = o.connection === 'bottom50' ? 'bottom50' : 'side';
    var cutaway = !!o.cutaway;
    var minSecForConn = (spec.mode !== 'block' && conn === 'bottom50' && ws < 76) ? Math.ceil(76 / ws) : 1;
    var nSec = spec.mode === 'block' ? 1 : clamp(Math.round(Number(o.sections) || defaultSec), minSecForConn, 25);

    var bundle = getBlenderBundle();
    if (!bundle || !bundle.idToGeom || !bundle.geoms) {
      throw new Error('[HvacRadiatorlar3D] Blender mesh bazasi (radiator-blender-meshes.js) yuklanmagan!');
    }
    var gkey = bundle.idToGeom[spec.meshId || sid] || bundle.idToGeom[sid];
    var entry = bundle.geoms[gkey];
    if (!entry) {
      throw new Error('[HvacRadiatorlar3D] Mesh topilmadi: ' + sid);
    }

    var posScale = bundle.posScale || 12000.0;
    var mats = createMaterials(THREE, colorKey);

    var rootGrp = new THREE.Group();
    rootGrp.name = 'RAD_' + sid;
    var bodyGrp = new THREE.Group();
    bodyGrp.name = 'rad_body';
    var hwGrp = new THREE.Group();
    hwGrp.name = 'rad_hardware';
    rootGrp.add(bodyGrp);
    rootGrp.add(hwGrp);

    var H = spec.H_mm * 0.001;
    var Hc = spec.H_c_mm * 0.001;
    var D = spec.D_mm * 0.001;
    var Wmm = calcBodyWidthMm(spec, nSec);
    var L = Wmm * 0.001;
    var botZ = (H - Hc) * 0.5;
    var topZ = botZ + Hc;
    if (spec.mode === 'block' && spec.H_c_mm < spec.H_mm * 0.6) {
      // Rifar Convex / PianoForte Tower: H_c_mm is lateral width code (500/300), actual collector spans ~H - 80mm
      botZ = 0.040;
      topZ = H - 0.040;
    }

    var hw = bundle.hardware || {};
    var meta = entry.meta || {};
    var portY = (meta.portY !== undefined) ? meta.portY : 0.0;
    var portBotZ = (meta.portBotZ !== undefined) ? meta.portBotZ : botZ;
    var portTopZ = (meta.portTopZ !== undefined) ? meta.portTopZ : topZ;
    var colRadius = (meta.colRadius !== undefined) ? meta.colRadius : 0.016;
    var pxL = (spec.mode === 'block' && meta.portLeftX !== undefined) ? meta.portLeftX : (-L * 0.5);
    var pxR = (spec.mode === 'block' && meta.portRightX !== undefined) ? meta.portRightX : (L * 0.5);
    var hbx = 0.0;

    var wSec = (spec.W_sec_mm || 80) * 0.001;
    var wBase = (spec.widthBaseMm || 0) * 0.001;
    var startX = -L * 0.5 + wBase * 0.5 + wSec * 0.5;

    if (spec.mode === 'block') {
      // Single monolithic / block geometry
      var partsKeys = Object.keys(entry);
      for (var pi = 0; pi < partsKeys.length; pi++) {
        var pk = partsKeys[pi];
        var pdat = entry[pk];
        if (pk === 'meta' || !pdat || !pdat.p) continue;
        var geom = getDecodedGeo(THREE, gkey + '_' + pk, pdat, posScale);
        var pmat = mats[pdat.m] || mats.body;
        var pm = new THREE.Mesh(geom, pmat);
        pm.name = pk;
        pm.castShadow = true;
        pm.receiveShadow = true;
        pm.userData.cutRole = (pk === 'core_steel' || pk === 'core_alum') ? 'core' : (pk === 'chrome' ? 'hw' : 'shell');
        if (pk === 'chrome') hwGrp.add(pm);
        else bodyGrp.add(pm);
      }
    } else {
      // Sectional or Vertical-Sectional: place N exact sections along X
      var hasEvenOdd = !!(entry.sec_even && entry.sec_odd);
      for (var si = 0; si < nSec; si++) {
        var sx = startX + si * wSec;
        var skey = hasEvenOdd ? ((si % 2 === 0) ? 'sec_even' : 'sec_odd') : 'body';
        var sdat = entry[skey];
        if (sdat) {
          var sgeo = getDecodedGeo(THREE, gkey + '_' + skey, sdat, posScale);
          var smesh = new THREE.Mesh(sgeo, mats[sdat.m] || mats.body);
          smesh.name = 'sec_' + si;
          smesh.position.x = sx;
          smesh.castShadow = true;
          smesh.receiveShadow = true;
          smesh.userData.cutRole = 'shell';
          bodyGrp.add(smesh);
        }
        // Exterior dark louver cavity sub-mesh
        var ckey = hasEvenOdd ? ((si % 2 === 0) ? 'cavity_even' : 'cavity_odd') : 'cavity';
        var cdat = entry[ckey];
        if (cdat) {
          var cgeo = getDecodedGeo(THREE, gkey + '_' + ckey, cdat, posScale);
          var cmesh = new THREE.Mesh(cgeo, mats[cdat.m] || mats.cavity);
          cmesh.name = 'cav_' + si;
          cmesh.position.x = sx;
          cmesh.castShadow = true;
          cmesh.receiveShadow = true;
          cmesh.userData.cutRole = 'shell';
          bodyGrp.add(cmesh);
        }
        // True hollow internal waterway core (core_steel / core_alum)
        ['core_steel', 'core_alum'].forEach(function (coreKey) {
          var kdat = entry[coreKey];
          if (!kdat) return;
          var kgeo = getDecodedGeo(THREE, gkey + '_' + coreKey, kdat, posScale);
          var kmesh = new THREE.Mesh(kgeo, mats[coreKey] || mats.core_steel);
          kmesh.name = coreKey + '_' + si;
          kmesh.position.x = sx;
          kmesh.userData.cutRole = 'core';
          bodyGrp.add(kmesh);
        });
        // Left closed end-cap panel (on leftmost section only, e.g. Rifar SUPReMO)
        if (si === 0 && entry.cap_left) {
          var clGeo = getDecodedGeo(THREE, gkey + '_cap_left', entry.cap_left, posScale);
          var clMesh = new THREE.Mesh(clGeo, mats[entry.cap_left.m] || mats.body);
          clMesh.name = 'cap_left';
          clMesh.position.x = sx;
          clMesh.castShadow = true;
          clMesh.receiveShadow = true;
          clMesh.userData.cutRole = 'shell';
          bodyGrp.add(clMesh);
        }
        // Right closed end-cap panel (on rightmost section only)
        if (si === nSec - 1 && entry.cap_right) {
          var crGeo = getDecodedGeo(THREE, gkey + '_cap_right', entry.cap_right, posScale);
          var crMesh = new THREE.Mesh(crGeo, mats[entry.cap_right.m] || mats.body);
          crMesh.name = 'cap_right';
          crMesh.position.x = sx;
          crMesh.castShadow = true;
          crMesh.receiveShadow = true;
          crMesh.userData.cutRole = 'shell';
          bodyGrp.add(crMesh);
        }
        // Royal Thermo shield badge / Rifar medallion on right-most section
        if (si === nSec - 1 && entry.badge) {
          var bgeo = getDecodedGeo(THREE, gkey + '_badge', entry.badge, posScale);
          var bmesh = new THREE.Mesh(bgeo, mats.chrome);
          bmesh.name = 'brand_badge';
          bmesh.position.x = sx;
          hwGrp.add(bmesh);
        }
      }

      // Base end-collars for tubular models with widthBaseMm > 0
      if (wBase > 0.001) {
        var capW = wBase * 0.5;
        var capGeo = getCachedCapGeo(THREE, capW, colRadius);
        [ pxL + capW * 0.5, pxR - capW * 0.5 ].forEach(function (cx) {
          [portBotZ, portTopZ].forEach(function (cz) {
            var cm = new THREE.Mesh(capGeo, mats.body);
            cm.position.set(cx, portY, cz);
            bodyGrp.add(cm);
          });
        });
      }

      // Inter-section EPDM gaskets & threaded steel nipples (except monolith weld Monolit/SUPReMO)
      var isMonolith = spec.geomFamily === 'rifar_monolit' || spec.geomFamily === 'rifar_supremo';
      if (spec.tur === 'seksiya' && nSec > 1 && hw.epdm_gasket) {
        var gGeo = getDecodedGeo(THREE, 'hw_epdm_gasket', hw.epdm_gasket, posScale);
        var gInst = new THREE.InstancedMesh(gGeo, mats.rubber, (nSec - 1) * 2);
        gInst.name = 'epdm_gaskets';
        var dummy = new THREE.Object3D();
        var gi = 0;
        for (var j = 0; j < nSec - 1; j++) {
          var jx = startX + (j + 0.5) * wSec;
          dummy.position.set(jx, portY, portTopZ); dummy.updateMatrix(); gInst.setMatrixAt(gi++, dummy.matrix);
          dummy.position.set(jx, portY, portBotZ); dummy.updateMatrix(); gInst.setMatrixAt(gi++, dummy.matrix);
        }
        gInst.instanceMatrix.needsUpdate = true;
        hwGrp.add(gInst);

        if (!isMonolith && hw.steel_nipple) {
          var nGeo = getDecodedGeo(THREE, 'hw_steel_nipple', hw.steel_nipple, posScale);
          var nInst = new THREE.InstancedMesh(nGeo, mats.nipple, (nSec - 1) * 2);
          nInst.name = 'steel_nipples';
          nInst.userData.cutRole = 'core';
          var ni = 0;
          for (var jj = 0; jj < nSec - 1; jj++) {
            var njx = startX + (jj + 0.5) * wSec;
            dummy.position.set(njx, portY, portTopZ); dummy.updateMatrix(); nInst.setMatrixAt(ni++, dummy.matrix);
            dummy.position.set(njx, portY, portBotZ); dummy.updateMatrix(); nInst.setMatrixAt(ni++, dummy.matrix);
          }
          nInst.instanceMatrix.needsUpdate = true;
          hwGrp.add(nInst);
        }
      }
    }

    // Unified ZERO-overlap corner hardware placement (uses exact Blender meta coordinates!)
    var isCompactG12 = (spec.mode === 'block') || (spec.tur === 'vertikal' && (spec.cols || String(spec.rezba || '').indexOf('1/2') >= 0 || spec.brandId === 'vertikal_rifar'));
    var useG34 = !isCompactG12 && (String(spec.rezba || '').indexOf('G3/4') >= 0 && String(spec.rezba || '').indexOf('G1"') < 0);
    var outOff = isCompactG12 ? 0.0 : (useG34 ? 0.0055 : 0.0085);

    if (!isCompactG12) {
      // Standard sectional G1" / G3/4" futorkas on all 4 corners (inner bore ONLY on open connection ports in side mode)
      var futBodyKey = useG34 ? 'futorka_g34_body' : 'futorka_g1_body';
      var futGskKey = useG34 ? 'futorka_g34_gsk' : 'futorka_g1_gsk';
      var futBoreKey = useG34 ? 'futorka_g34_bore' : 'futorka_g1_bore';
      [ [pxL, portTopZ, 0, true], [pxL, portBotZ, 0, true], [pxR, portTopZ, Math.PI, false], [pxR, portBotZ, Math.PI, false] ].forEach(function (pt, idx) {
        addHwMesh(THREE, hwGrp, hw, futBodyKey, posScale, mats.hw_body, [pt[0], portY, pt[1]], pt[2], 'fut_b_' + idx);
        addHwMesh(THREE, hwGrp, hw, futGskKey, posScale, mats.gasket, [pt[0], portY, pt[1]], pt[2], 'fut_g_' + idx);
        if (conn === 'side' && pt[3]) {
          addHwMesh(THREE, hwGrp, hw, futBoreKey, posScale, mats.chrome, [pt[0], portY, pt[1]], pt[2], 'fut_r_' + idx);
        }
      });
    }

    if (conn === 'bottom50') {
      // 4 distinct non-overlapping corners: TL=mayevsky, TR=thermostat_insert, BL=plug, BR=plug
      addHwMesh(THREE, hwGrp, hw, 'mayevsky_chrome', posScale, mats.chrome, [pxL - outOff, portY, portTopZ], Math.PI, 'mayevsky_c');
      addHwMesh(THREE, hwGrp, hw, 'mayevsky_white', posScale, mats.hw_body, [pxL - outOff, portY, portTopZ], Math.PI, 'mayevsky_w');
      if (hw.thermostat_insert) {
        addHwMesh(THREE, hwGrp, hw, 'thermostat_insert', posScale, mats.brass, [pxR + outOff, portY, portTopZ], 0, 'thermostat_insert');
      } else {
        addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxR + outOff, portY, portTopZ], 0, 'plug_tr');
      }
      addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxL - outOff, portY, portBotZ], Math.PI, 'plug_bl');
      addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxR + outOff, portY, portBotZ], 0, 'plug_br');

      // Bottom 50mm H-Block + 2 painted G1/2" drop stems bridging z=-0.002 .. portBotZ+0.002 (0.00mm air gap!)
      var hbxMin = pxL + 0.032, hbxMax = pxR - 0.032;
      var rawHbx = (spec.mode === 'block') ? 0.0 : Math.max(0.0, pxR - Math.min(0.080, wSec));
      hbx = (hbxMin >= hbxMax) ? 0.0 : clamp(rawHbx, hbxMin, hbxMax);
      addHwMesh(THREE, hwGrp, hw, 'hblock_50', posScale, mats.chrome, [hbx, portY, 0], 0, 'hblock_50');
      var dropH = Math.max(0.008, portBotZ + 0.004);
      var dropGeo = getCachedCylGeoZ(THREE, 0.0125, dropH);
      var ringGeo = getCachedCylGeoZ(THREE, 0.0138, 0.003);
      [-0.025, 0.025].forEach(function (dx, di) {
        var dm = new THREE.Mesh(dropGeo, mats.hw_body);
        dm.name = 'drop_boss_' + di;
        dm.position.set(hbx + dx, portY, (portBotZ - 0.002) * 0.5);
        dm.castShadow = true;
        dm.receiveShadow = true;
        hwGrp.add(dm);
        var rm = new THREE.Mesh(ringGeo, mats.chrome);
        rm.name = 'drop_collar_' + di;
        rm.position.set(hbx + dx, portY, 0.0005);
        hwGrp.add(rm);
      });
      if (hw.baffle_insert) {
        addHwMesh(THREE, hwGrp, hw, 'baffle_insert', posScale, mats.rubber, [hbx - 0.040, portY, portBotZ], 0, 'baffle_insert');
      }
    } else {
      // conn === 'side': TR=mayevsky, BR=plug; compact/block also get TL=plug & BL=plug (sectional gets open fut_r bore)
      addHwMesh(THREE, hwGrp, hw, 'mayevsky_chrome', posScale, mats.chrome, [pxR + outOff, portY, portTopZ], 0, 'mayevsky_c');
      addHwMesh(THREE, hwGrp, hw, 'mayevsky_white', posScale, mats.hw_body, [pxR + outOff, portY, portTopZ], 0, 'mayevsky_w');
      addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxR + outOff, portY, portBotZ], 0, 'plug_br');
      if (isCompactG12) {
        addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxL - outOff, portY, portTopZ], Math.PI, 'plug_tl');
        addHwMesh(THREE, hwGrp, hw, 'plug_body', posScale, mats.chrome, [pxL - outOff, portY, portBotZ], Math.PI, 'plug_bl');
      }
    }

    // Rear steel wall brackets gripping collector back surface cleanly to wall plane (+D/2 + 18mm)
    if (o.showWallBrackets === true && (hw.wall_bracket_col || hw.wall_bracket)) {
      var brkKey = hw.wall_bracket_col ? 'wall_bracket_col' : 'wall_bracket';
      var yWall = D * 0.5 + 0.018;
      var yGrip = (spec.tur === 'vertikal' || spec.mode === 'block') ? (portY + colRadius) : (portY + colRadius * 0.72);
      var brkXs = [];
      if (spec.mode === 'section' && nSec >= 2) {
        var wantL = -L * 0.28, wantR = L * 0.28;
        var bestL = startX + 0.5 * wSec, bestR = startX + (nSec - 1.5) * wSec;
        for (var bk = 0; bk < nSec - 1; bk++) {
          var jxB = startX + (bk + 0.5) * wSec;
          if (Math.abs(jxB - wantL) < Math.abs(bestL - wantL)) bestL = jxB;
          if (Math.abs(jxB - wantR) < Math.abs(bestR - wantR)) bestR = jxB;
        }
        brkXs = (Math.abs(bestR - bestL) > 0.02) ? [bestL, bestR] : [bestL];
      } else {
        var offX = (spec.geomFamily === 'savia_milana') ? (L * 0.34) : Math.min(L * 0.34, 0.14);
        brkXs = [-offX, offX];
      }
      var armLen = Math.max(0.008, yWall - yGrip);
      var armGeo = getCachedBoxGeo(THREE, 0.012, armLen, 0.012);
      var bIdx = 0;
      brkXs.forEach(function (bx) {
        [portTopZ, portBotZ].forEach(function (bz) {
          addHwMesh(THREE, hwGrp, hw, brkKey, posScale, mats.hw_body, [bx, yGrip, bz], 0, 'brk_' + bIdx);
          if (hw.wall_bracket_col) {
            var am = new THREE.Mesh(armGeo, mats.hw_body);
            am.name = 'brk_arm_' + bIdx;
            am.position.set(bx, (yGrip + yWall) * 0.5, bz);
            hwGrp.add(am);
            if (hw.wall_plate) {
              addHwMesh(THREE, hwGrp, hw, 'wall_plate', posScale, mats.hw_body, [bx, yWall, bz], 0, 'brk_plate_' + bIdx);
            }
          }
          bIdx++;
        });
      });
    }

    // Multi-layer Cutaway: open outer shell (cutShellPlane) & slice inner core front half (cutCorePlane)
    var cutShellPlane = o.cutawayPlane || new THREE.Plane(new THREE.Vector3(0.45, 0.89, 0), 0.014);
    var cutCorePlane = o.cutCorePlane || new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0004);
    var isCutActive = !!cutaway;
    var applyCutaway = function (active) {
      isCutActive = !!active;
      rootGrp.traverse(function (ch) {
        if (ch && ch.userData && ch.userData.cutRole === 'core') {
          ch.visible = isCutActive;
        }
      });
      mats.body.clippingPlanes = isCutActive ? [cutShellPlane] : null;
      mats.cavity.clippingPlanes = isCutActive ? [cutShellPlane] : null;
      mats.mirror.clippingPlanes = isCutActive ? [cutShellPlane] : null;
      mats.core_steel.clippingPlanes = isCutActive ? [cutCorePlane] : null;
      mats.core_alum.clippingPlanes = isCutActive ? [cutCorePlane] : null;
      mats.hw_body.clippingPlanes = null;
      mats.gasket.clippingPlanes = null;
      mats.chrome.clippingPlanes = null;
      mats.rubber.clippingPlanes = null;
      mats.nipple.clippingPlanes = null;
      mats.brass.clippingPlanes = null;
      Object.keys(mats).forEach(function (k) { mats[k].needsUpdate = true; });
    };
    applyCutaway(!!cutaway);

    rootGrp.updateMatrixWorld(true);
    var bBox = new THREE.Box3().setFromObject(bodyGrp);
    var bSz = new THREE.Vector3();
    bBox.getSize(bSz);

    var bodyDimsMm = {
      x: Math.round(bSz.x * 10000) / 10,
      y: Math.round(bSz.y * 10000) / 10,
      z: Math.round(bSz.z * 10000) / 10,
      L: Math.round(bSz.x * 10000) / 10,
      D: Math.round(bSz.y * 10000) / 10,
      H: Math.round(bSz.z * 10000) / 10
    };

    var ports = conn === 'bottom50'
      ? { in: [hbx + 0.025, portY, -0.055], out: [hbx - 0.025, portY, -0.055], H_c_mm: 50 }
      : { in: [pxL, portY, portTopZ], out: [pxL, portY, portBotZ], H_c_mm: spec.H_c_mm };

    rootGrp.userData.spec = spec;
    rootGrp.userData.sections = nSec;
    rootGrp.userData.bodyDimsMm = bodyDimsMm;
    rootGrp.userData.ports = ports;
    rootGrp.userData.setCutaway = applyCutaway;
    rootGrp.userData.setCutawayPlanes = function (sp, cp) {
      if (sp) cutShellPlane = sp;
      if (cp) cutCorePlane = cp;
      if (isCutActive) applyCutaway(true);
    };

    return {
      object: rootGrp,
      group: rootGrp,
      bodyGroup: bodyGrp,
      hardwareGroup: hwGrp,
      spec: spec,
      sections: nSec,
      bodyDimsMm: bodyDimsMm,
      dimensionsMm: bodyDimsMm,
      ports: ports
    };
  }

  function disposeObject(root) {
    if (!root || typeof root.traverse !== 'function') return;
    root.traverse(function (obj) {
      if (obj.geometry && obj.userData && obj.userData.isDynamicGeo && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        var ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach(function (m) { if (m && typeof m.dispose === 'function') m.dispose(); });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  function create(THREE, defaults) {
    var T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacRadiatorlar3D] THREE uzatilishi shart');
    var def = defaults || {};
    return {
      BRAND_LIST: BRAND_LIST,
      SERIES_SPECS: SERIES_SPECS,
      SERIES_IDS: SERIES_IDS,
      COLOR_PALETTES: COLOR_PALETTES,
      calcBodyWidthMm: calcBodyWidthMm,
      buildRadiator3D: function (opts) { return buildRadiatorCore(T, Object.assign({}, def, opts)); },
      disposeObject: disposeObject
    };
  }

  return {
    version: '1.0.0',
    BRAND_LIST: BRAND_LIST,
    SERIES_SPECS: SERIES_SPECS,
    SERIES_IDS: SERIES_IDS,
    COLOR_PALETTES: COLOR_PALETTES,
    calcBodyWidthMm: calcBodyWidthMm,
    create: create,
    buildRadiator3D: function (opts) {
      var T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacRadiatorlar3D] THREE topilmadi');
      return buildRadiatorCore(T, opts);
    },
    disposeObject: disposeObject
  };
}));
