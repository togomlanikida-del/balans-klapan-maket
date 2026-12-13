/**
 * HVAC PRO — MDV & Midea Fankoyl 1:1 LOD400 Three.js Assembler
 * Uses Blender 4.2.9 LTS meshes (`lod400/fankoyl-blender-meshes.js`)
 * and exact factory specs (`lod400/fankoyl-mdv-midea-hisob.js`) for all 144 models.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacFankoyl3D = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function base64ToUint8(b64) {
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function decodeGeometry(THREE, entry, posScale) {
    var sc = posScale || 25000.0;
    var pb = base64ToUint8(entry.p);
    var nb = base64ToUint8(entry.n);
    var ib = base64ToUint8(entry.i);
    var p16 = new Int16Array(pb.buffer, pb.byteOffset, pb.byteLength / 2);
    var n8 = new Int8Array(nb.buffer, nb.byteOffset, nb.byteLength);
    var i16 = new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength / 2);

    var pos = new Float32Array(p16.length);
    for (var k = 0; k < p16.length; k++) pos[k] = p16[k] / sc;

    var norm = new Float32Array(n8.length);
    for (var j = 0; j < n8.length; j++) norm[j] = n8[j] / 127.0;

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    if (entry.u) {
      var ub = base64ToUint8(entry.u);
      var u16 = new Uint16Array(ub.buffer, ub.byteOffset, ub.byteLength / 2);
      var uv = new Float32Array(u16.length);
      for (var u = 0; u < u16.length; u++) uv[u] = u16[u] / 65535.0;
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    g.setIndex(new THREE.BufferAttribute(i16, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  function getBundle() {
    if (typeof window !== 'undefined' && window.HvacFankoylBlenderMeshes) return window.HvacFankoylBlenderMeshes;
    if (typeof globalThis !== 'undefined' && globalThis.HvacFankoylBlenderMeshes) return globalThis.HvacFankoylBlenderMeshes;
    if (typeof require === 'function') {
      try { return require('./fankoyl-blender-meshes.js'); } catch (_) {}
    }
    return null;
  }

  // Exact MDV / Midea PDF dimension table helper (mm)
  var CHASSIS_C = { 150: 534, 250: 764, 350: 984, 500: 984, 700: 1104, 800: 1104 };
  var BRACKET_D = { 150: 375, 250: 375, 350: 375, 500: 375, 700: 375, 800: 391 };
  var PORT_E = { 150: 123, 250: 123, 350: 123, 500: 123, 700: 123, 800: 219 };
  var PORT_F = { 150: 93, 250: 93, 350: 93, 500: 93, 700: 93, 800: 102 };
  var FAN_QTY = { 150: 1, 250: 2, 350: 2, 500: 2, 700: 3, 800: 3 };

  function isPosNum(v) {
    return typeof v === 'number' && isFinite(v) && v > 0;
  }

  function normalizeModel(rawModel) {
    if (rawModel && typeof rawModel === 'object' && isPosNum(rawModel.L) && isPosNum(rawModel.H) && isPosNum(rawModel.D)) {
      return rawModel;
    }
    return {
      id: 'MDKH2-350-R3',
      brand: 'MDV',
      series: 'MDKH2',
      chassis: 'H2',
      size: 350,
      rows: 3,
      pipes: 2,
      motor: 'AC',
      L: 1240,
      L_flange: 1240,
      H: 495,
      D: 200,
      conn: 'G3/4',
      drain: 18.5
    };
  }

  function makeGalvanizedTexture(THREE) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#aeb6bf';
    ctx.fillRect(0, 0, 256, 256);
    var seed = 42;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 420; i++) {
      var x = rnd() * 256, y = rnd() * 256, r = 6 + rnd() * 18;
      var v = Math.floor(155 + rnd() * 55);
      ctx.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 7) + ',0.32)';
      ctx.beginPath();
      for (var k = 0; k < 5; k++) {
        var a = (k / 5) * Math.PI * 2 + rnd() * 0.5;
        var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeBrandBadgeTexture(THREE, brandMode) {
    if (typeof document === 'undefined' || !brandMode || brandMode === 'generic') return null;
    var c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    if (brandMode === 'MDV') {
      ctx.fillStyle = '#0f3c7d';
      ctx.font = '900 36px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('MDV', 14, 34);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(102, 22, 10, 20);
    } else if (brandMode === 'Midea') {
      ctx.fillStyle = '#009fe3';
      ctx.font = 'italic 800 36px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('Midea', 14, 34);
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeKjrTexture(THREE, brandMode, tempC, speed) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    // Upper glossy dark bezel + LCD window
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 4, 248, 146);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(22, 34, 212, 106);
    // Brand header
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    var lbl = brandMode === 'MDV' ? 'MDV' : (brandMode === 'Midea' ? 'Midea' : 'HVAC PRO');
    ctx.fillText(lbl, 128, 22);
    // Set temp readout & Heating mode icon
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 46px monospace';
    ctx.fillText((tempC || 22).toFixed(1), 146, 86);
    ctx.fillStyle = '#ea580c';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('☀ ISITISH', 56, 72);
    ctx.fillStyle = '#0f172a';
    var sp = speed === 'L' ? 'FAN I' : (speed === 'M' ? 'FAN II' : 'FAN III');
    ctx.fillText(sp, 62, 120);
    ctx.fillText('09:35', 186, 124);
    // Bottom touch buttons
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (var col = 0; col < 5; col++) {
      for (var row = 0; row < 2; row++) {
        ctx.beginPath();
        ctx.arc(36 + col * 46, 184 + row * 40, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(220, 184, 12, 0, Math.PI * 2);
    ctx.stroke();
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse(function (n) {
      if (n.geometry && !n.userData.sharedGeom && typeof n.geometry.dispose === 'function') {
        n.geometry.dispose();
      }
      if (n.material) {
        var mats = Array.isArray(n.material) ? n.material : [n.material];
        mats.forEach(function (m) {
          if (m && !m.userData.sharedMat && typeof m.dispose === 'function') {
            if (m.map && !m.userData.sharedMap && typeof m.map.dispose === 'function') m.map.dispose();
            m.dispose();
          }
        });
      }
    });
  }

  function create(THREE) {
    var bundle = getBundle();
    var geomCache = {};
    var galvTex = makeGalvanizedTexture(THREE);

    function getGeo(key) {
      if (geomCache[key]) return geomCache[key];
      if (!bundle || !bundle.meshes || !bundle.meshes[key]) return null;
      var g = decodeGeometry(THREE, bundle.meshes[key], bundle.posScale);
      geomCache[key] = g;
      return g;
    }

    function createMats(xrayMode) {
      var shellOp = xrayMode ? 0.17 : 1.0;
      var shellTrans = xrayMode;
      var mats = {
        casingWhite: new THREE.MeshStandardMaterial({
          color: 0xf2efe9, roughness: 0.40, metalness: 0.04,
          transparent: shellTrans, opacity: shellOp, depthWrite: !shellTrans,
          side: THREE.DoubleSide
        }),
        absTop: new THREE.MeshStandardMaterial({
          color: 0xe7e3dc, roughness: 0.46, metalness: 0.03,
          transparent: shellTrans, opacity: xrayMode ? 0.22 : 1.0, depthWrite: !shellTrans,
          side: THREE.DoubleSide
        }),
        galvanized: new THREE.MeshStandardMaterial({
          color: 0xbac2cb, map: galvTex, roughness: 0.42, metalness: 0.72,
          transparent: false, side: THREE.DoubleSide
        }),
        galvShell: new THREE.MeshStandardMaterial({
          color: 0xbac2cb, map: galvTex, roughness: 0.42, metalness: 0.72,
          transparent: shellTrans, opacity: xrayMode ? 0.22 : 1.0, depthWrite: !shellTrans,
          side: THREE.DoubleSide
        }),
        darkRecess: new THREE.MeshStandardMaterial({
          color: 0x090d16, roughness: 0.90, metalness: 0.08
        }),
        grilleShadow: new THREE.MeshStandardMaterial({
          color: 0x4a525e, roughness: 0.85, metalness: 0.08
        }),
        louverBladeMat: new THREE.MeshStandardMaterial({
          color: 0xf2efe9, roughness: 0.42, metalness: 0.05,
          transparent: shellTrans, opacity: xrayMode ? 0.25 : 1.0, depthWrite: !shellTrans
        }),
        seamLine: new THREE.MeshStandardMaterial({
          color: 0x94a0b0, roughness: 0.70, metalness: 0.12
        }),
        oporaGrey: new THREE.MeshStandardMaterial({
          color: 0xf2efe9, roughness: 0.40, metalness: 0.04
        }),
        copper: new THREE.MeshStandardMaterial({
          color: 0xd47a46, roughness: 0.28, metalness: 0.88
        }),
        brass: new THREE.MeshStandardMaterial({
          color: 0xd6a93f, roughness: 0.30, metalness: 0.86
        }),
        aluFin: new THREE.MeshStandardMaterial({
          color: 0x92b4d4, roughness: 0.34, metalness: 0.78
        }),
        aluSilver: new THREE.MeshStandardMaterial({
          color: 0xd1d8e0, roughness: 0.30, metalness: 0.85
        }),
        voluteDark: new THREE.MeshStandardMaterial({
          color: 0x475569, roughness: 0.50, metalness: 0.35, side: THREE.DoubleSide
        }),
        wheelSteel: new THREE.MeshStandardMaterial({
          color: 0xcbd5e1, roughness: 0.32, metalness: 0.78, side: THREE.DoubleSide
        }),
        motorBody: new THREE.MeshStandardMaterial({
          color: 0x334155, roughness: 0.45, metalness: 0.60
        }),
        puFoam: new THREE.MeshStandardMaterial({
          color: 0x272d38, roughness: 0.85, metalness: 0.05
        }),
        pcbGreen: new THREE.MeshStandardMaterial({
          color: 0x15803d, roughness: 0.55, metalness: 0.15
        }),
        actuatorWhite: new THREE.MeshStandardMaterial({
          color: 0xf1f5f9, roughness: 0.36, metalness: 0.08
        }),
        actuatorBlue: new THREE.MeshStandardMaterial({
          color: 0x0284c7, roughness: 0.32, metalness: 0.15
        }),
        pipeCold: new THREE.MeshStandardMaterial({
          color: 0x0ea5e9, roughness: 0.35, metalness: 0.45
        }),
        pipeCold2: new THREE.MeshStandardMaterial({
          color: 0x0284c7, roughness: 0.35, metalness: 0.45
        }),
        pipeHot: new THREE.MeshStandardMaterial({
          color: 0xef4444, roughness: 0.35, metalness: 0.45
        }),
        pipeHot2: new THREE.MeshStandardMaterial({
          color: 0xf97316, roughness: 0.35, metalness: 0.45
        }),
        handleRed: new THREE.MeshStandardMaterial({
          color: 0xdc2626, roughness: 0.42, metalness: 0.25
        }),
        handleBlue: new THREE.MeshStandardMaterial({
          color: 0x0284c7, roughness: 0.42, metalness: 0.25
        }),
        handleCyan: new THREE.MeshStandardMaterial({
          color: 0x06b6d4, roughness: 0.42, metalness: 0.25
        }),
        handleOrange: new THREE.MeshStandardMaterial({
          color: 0xea580c, roughness: 0.42, metalness: 0.25
        }),
        archWall: new THREE.MeshStandardMaterial({
          color: 0xe9edf2, roughness: 0.90, metalness: 0.02, side: THREE.DoubleSide
        }),
        archFloor: new THREE.MeshStandardMaterial({
          color: 0xd7dde6, roughness: 0.80, metalness: 0.04, side: THREE.DoubleSide
        }),
        archPlinth: new THREE.MeshStandardMaterial({
          color: 0xbac4d0, roughness: 0.72, metalness: 0.08
        }),
        archCeil: new THREE.MeshStandardMaterial({
          color: 0xdbe3ed, roughness: 0.85, metalness: 0.05, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide
        }),
        chromeRing: new THREE.MeshStandardMaterial({
          color: 0xe2e8f0, roughness: 0.22, metalness: 0.85
        }),
        satinNickel: new THREE.MeshStandardMaterial({
          color: 0xdbe2ea, roughness: 0.28, metalness: 0.82
        }),
        presetCapRed: new THREE.MeshStandardMaterial({
          color: 0xb91c1c, roughness: 0.42, metalness: 0.12
        }),
        drainPipe: new THREE.MeshStandardMaterial({
          color: 0x64748b, roughness: 0.55, metalness: 0.25
        })
      };
      if (galvTex) {
        mats.galvanized.userData.sharedMap = true;
        mats.galvShell.userData.sharedMap = true;
      }
      return mats;
    }

    function addMesh(parent, geo, mat, name, role, sharedGeo) {
      var m = new THREE.Mesh(geo, mat);
      m.name = name;
      m.userData.role = role || 'part';
      m.userData.part = name;
      m.userData.sharedGeom = !!sharedGeo;
      if (role === 'trassa_env') m.userData.isTrassaEnv = true;
      else if (role === 'trassa_pipe' || role === 'trassa_fitting') m.userData.isTrassaPipe = true;
      m.castShadow = !mat.transparent;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

    /**
     * Build 1:1 Fancoil 3D Assembly.
     * opts:
     *   model: FankoylEngine model object (any of 144)
     *   brandMode: 'auto' | 'MDV' | 'Midea' | 'generic'
     *   viewMode: 'closed' | 'xray' | 'cutaway' | 'exploded'
     *   mount: 'floor' | 'ceiling'
     *   pipeSide: 'left' | 'right'
     *   showValve: boolean
     *   showController: boolean
     *   showOpora: boolean (H2 floor feet; default true on H2 floor unless disabled)
     *   tempC: number (controller display)
     *   speed: 'H' | 'M' | 'L'
     */
    function build(opts) {
      opts = opts || {};
      var model = normalizeModel(opts.model);
      var chassis = model.chassis || 'H2'; // H1 | H2 | H3
      var size = model.size || 350;
      var rows = model.rows || 3;         // 3 | 4
      var pipes = model.pipes || 2;       // 2 | 4
      var isDC = model.motor === 'DC';
      var viewMode = opts.viewMode || 'closed';
      var xray = viewMode === 'xray';
      var cutaway = viewMode === 'cutaway';
      var exploded = viewMode === 'exploded';
      var mount = opts.mount || 'floor';
      var pipeSide = opts.pipeSide === 'right' ? 'right' : 'left';
      var sideSign = pipeSide === 'left' ? 1 : -1; // +1: pipes -X, e-box +X; -1: swapped!
      var brandMode = opts.brandMode && opts.brandMode !== 'auto' ? opts.brandMode : (model.brand || 'MDV');
      var showTrassa = !!opts.showTrassa;
      var heatingConn = opts.heatingConn === 'direct' ? 'direct' : 'full';
      var heatActuator = opts.heatActuator === 'manual' ? 'manual' : 'privod';
      var showValve = false; // v13 Faqat Isitish: 0 tryoxxodavoy, 0 baypas, 0 aux_drain_pan, 0 sharovoy!
      var showCtrl = opts.showController !== undefined ? !!opts.showController : false;
      var showOpora = opts.showOpora !== undefined ? !!opts.showOpora : (chassis === 'H2' && mount === 'floor');

      var L = model.L / 1000.0;
      var Lf = (model.L_flange || model.L) / 1000.0;
      var H = model.H / 1000.0;
      var D = model.D / 1000.0;
      var C_width = (CHASSIS_C[size] || (chassis === 'H3' ? model.L - 73 : model.L - 256)) / 1000.0;
      var bracketPitch = (BRACKET_D[size] || 375) / 1000.0;
      var portE = (PORT_E[size] || 123) / 1000.0;
      var portF = (PORT_F[size] || 93) / 1000.0;
      var fanQty = FAN_QTY[size] || 2;
      var eboxThick = (isDC ? 71 : 39) / 1000.0;
      var oporaH = (chassis === 'H2' && showOpora) ? 0.090 : 0.0;

      var mats = createMats(xray);
      var root = new THREE.Group();
      root.name = 'FankoylRoot_' + model.id;

      var mountGroup = new THREE.Group();
      mountGroup.name = 'FankoylMountGroup';
      root.add(mountGroup);

      // Floor base sits at Y = 0; unit core body sits at Y = oporaH .. oporaH + H
      var unitGroup = new THREE.Group();
      unitGroup.name = 'FankoylUnitGroup';
      unitGroup.position.set(0, oporaH, 0);
      mountGroup.add(unitGroup);

      var wheels = [];
      var ex = exploded ? 1.0 : 0.0;

      // -----------------------------------------------------------
      // 1. INTERNAL GALVANIZED CHASSIS + MOTOR/FAN DECK (all series)
      // -----------------------------------------------------------
      var chassisGroup = new THREE.Group();
      chassisGroup.name = 'InternalChassis';
      unitGroup.add(chassisGroup);

      var chW = chassis === 'H3' ? L : C_width;
      var chH = chassis === 'H3' ? H : (H - 0.025);
      var chD = chassis === 'H3' ? D : (D - 0.024);
      var chY0 = chassis === 'H3' ? 0.0 : 0.008;
      var wallT = 0.002;

      if (chassis === 'H3') {
        // Exact H3 Uncased Galvanized Chassis matching mdkh3_ref.png
        // Rear panel (in ceiling+cutaway mode, cut away piping-side 64% so blowers & R4 coil are clearly visible!)
        var cutSideSign = -sideSign;
        var h3BackW = (cutaway && mount === 'ceiling') ? L * 0.36 : L;
        var h3BackX = (cutaway && mount === 'ceiling') ? (sideSign * L * 0.32) : 0;
        var backMesh = addMesh(chassisGroup, new THREE.BoxGeometry(h3BackW, H, wallT), (xray || (cutaway && mount === 'ceiling')) ? mats.galvShell : mats.galvanized, 'h3_back_plate', 'body', false);
        backMesh.position.set(h3BackX, H * 0.5, -D * 0.5 + wallT * 0.5);
        backMesh.userData.isCoreBody = true;

        // Side walls
        for (var sx = -1; sx <= 1; sx += 2) {
          var sideH = H;
          var isH3Cut = cutaway && sx === cutSideSign;
          var swMat = isH3Cut
            ? new THREE.MeshStandardMaterial({ color: 0xbac2cb, map: galvTex, roughness: 0.42, metalness: 0.72, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })
            : (xray ? mats.galvShell : mats.galvanized);
          var sw = addMesh(chassisGroup, new THREE.BoxGeometry(wallT, sideH, D), swMat, sx < 0 ? 'h3_side_L' : 'h3_side_R', 'body', false);
          sw.position.set(sx * (L * 0.5 - wallT * 0.5), sideH * 0.5, 0);
          sw.userData.isCoreBody = true;
        }

        // Bottom front lip rail (keeps exact D=200mm front bound & Y=0 floor contact)
        var botRail = addMesh(chassisGroup, new THREE.BoxGeometry(L, 0.018, D), mats.galvanized, 'h3_bottom_frame', 'body', false);
        botRail.position.set(0, 0.009, 0);
        botRail.userData.isCoreBody = true;

        // Top sloped front shield + discharge collar box reaching H exactly
        var topSlant = addMesh(chassisGroup, new THREE.BoxGeometry(L, 0.140, 0.014), mats.galvanized, 'h3_top_front_collar', 'body', false);
        topSlant.position.set(0, H - 0.072, D * 0.5 - 0.024);
        topSlant.rotation.x = 0.22;
        topSlant.userData.isCoreBody = true;

        // Top Flange (exact L_flange width! userData.isFlange = true)
        var flangeGroup = new THREE.Group();
        flangeGroup.name = 'H3DischargeFlange';
        flangeGroup.position.set(0, H - 0.018 + ex * 0.09, -0.01);
        var flRear = addMesh(flangeGroup, new THREE.BoxGeometry(Lf, 0.018, 0.016), mats.galvanized, 'h3_flange_back', 'flange', false);
        flRear.position.set(0, 0.009, -0.056);
        flRear.userData.isFlange = true;
        var flFront = addMesh(flangeGroup, new THREE.BoxGeometry(Lf, 0.018, 0.016), mats.galvanized, 'h3_flange_front', 'flange', false);
        flFront.position.set(0, 0.009, 0.056);
        flFront.userData.isFlange = true;
        for (var fx = -1; fx <= 1; fx += 2) {
          var flEar = addMesh(flangeGroup, new THREE.BoxGeometry(0.018, 0.018, 0.128), mats.galvanized, fx < 0 ? 'h3_flange_L' : 'h3_flange_R', 'flange', false);
          flEar.position.set(fx * (Lf * 0.5 - 0.009), 0.009, 0);
          flEar.userData.isFlange = true;
        }
        chassisGroup.add(flangeGroup);

        // 4 Galvanized L-brackets (`D = 375/391 mm` pitch, `47 mm` bottom offset)
        var geoBracket = getGeo('l_bracket');
        if (geoBracket) {
          for (var bx = -1; bx <= 1; bx += 2) {
            for (var by = 0; by < 2; by++) {
              var br = addMesh(chassisGroup, geoBracket, mats.galvanized, 'l_bracket_' + (bx < 0 ? 'L' : 'R') + by, 'bracket', true);
              var yPos = 0.047 + by * bracketPitch;
              br.position.set(bx * (L * 0.5 + 0.001 + ex * 0.04), yPos, -D * 0.5 + 0.025);
              if (bx < 0) br.scale.x = -1;
            }
          }
        }
      } else {
        // Internal chassis inside H1 / H2 (full core height so coil & air vent sit strictly inside with 0 protrusion!)
        var inBack = addMesh(chassisGroup, new THREE.BoxGeometry(chW, chH * 0.94, wallT), mats.galvanized, 'inner_chassis_back', 'chassis', false);
        inBack.position.set(0, chY0 + chH * 0.47, -D * 0.5 + 0.012);
        for (var isx = -1; isx <= 1; isx += 2) {
          var inSide = addMesh(chassisGroup, new THREE.BoxGeometry(wallT, chH * 0.94, chD * 0.80), mats.galvanized, isx < 0 ? 'inner_side_L' : 'inner_side_R', 'chassis', false);
          inSide.position.set(isx * chW * 0.5, chY0 + chH * 0.47, -0.006);
        }
      }

      // Fan horizontal deck plate separating LOWER fan zone & UPPER coil zone (Рисунок 4-2 / 4-3)
      var fanDeckY = Math.min(0.220, H * 0.43);
      var fanDeck = addMesh(chassisGroup, new THREE.BoxGeometry(chW - 0.006, 0.003, chD * 0.76), mats.galvanized, 'fan_deck_plate', 'chassis', false);
      fanDeck.position.set(0, fanDeckY, -0.008);

      // Washable bottom polyamide mesh filter at intake (all chassis in lower zone)
      var filtBot = addMesh(chassisGroup, new THREE.BoxGeometry(chW - 0.024, 0.004, 0.132), mats.darkRecess, 'bottom_mesh_filter', 'filter', false);
      filtBot.position.set(0, 0.014 - ex * 0.085, 0.012 + ex * 0.09);

      // -----------------------------------------------------------
      // 2. LOWER ZONE: CENTRIFUGAL BLOWERS (1 / 2 / 3) + MOTOR (1) -> blows UP!
      // -----------------------------------------------------------
      var blowerGroup = new THREE.Group();
      blowerGroup.name = 'BlowerAssembly';
      blowerGroup.position.set(0, 0.114 - ex * 0.015, -0.014 + ex * 0.07);
      unitGroup.add(blowerGroup);

      var geoVolute = getGeo('volute_shell');
      var geoWheel = getGeo('blower_wheel');
      var geoMotor = getGeo(isDC ? 'fan_motor_dc' : 'fan_motor_ac');

      var fanOffsets = [];
      if (fanQty === 1) {
        fanOffsets = [-0.055];
      } else if (fanQty === 2) {
        var span2 = Math.min(chW * 0.30, 0.245);
        fanOffsets = [-span2, span2];
      } else {
        var span3 = Math.min(chW * 0.31, 0.325);
        fanOffsets = [-span3, 0.0, span3];
      }

      fanOffsets.forEach(function (fx, idx) {
        var fUnit = new THREE.Group();
        fUnit.name = 'BlowerUnit_' + idx;
        fUnit.position.set(fx, 0, 0);
        fUnit.userData.isBlower = true;
        if (geoVolute) {
          var vShell = addMesh(fUnit, geoVolute, xray ? mats.voluteDark : mats.voluteDark, 'volute_' + idx, 'blower', true);
          vShell.rotation.y = Math.PI; // discharge points upward + slightly forward (+Z)
          var cutVolIdx = (-sideSign) < 0 ? 0 : (fanOffsets.length - 1);
          if (cutaway && idx === cutVolIdx) {
            vShell.material = mats.galvShell;
          }
        }
        if (geoWheel) {
          var wheelMesh = addMesh(fUnit, geoWheel, mats.wheelSteel, 'blower_wheel_' + idx, 'blower', true);
          wheels.push(wheelMesh);
        }
        blowerGroup.add(fUnit);
      });

      function addPipeSeg(parent, p1, p2, r, mat, name, role) {
        var dir = new THREE.Vector3().subVectors(p2, p1);
        var len = dir.length();
        if (len < 0.0005) return null;
        var cyl = new THREE.CylinderGeometry(r, r, len, 12);
        var m = addMesh(parent, cyl, mat, name, role || 'copper_link', false);
        m.position.copy(p1).add(p2).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        return m;
      }

      // Single Central / Offset Motor (1:1 unstretched motor) + Continuous Steel Drive Shaft + Mount Cradles
      var minFanX = fanOffsets[0] - 0.078;
      var maxFanX = fanOffsets[fanOffsets.length - 1] + 0.078;
      var motorX = fanQty === 1 ? 0.112 : (fanQty === 2 ? 0.0 : -fanOffsets[2] * 0.50);
      var shaftMinX = Math.min(minFanX, motorX - 0.055);
      var shaftMaxX = Math.max(maxFanX, motorX + 0.055);
      addPipeSeg(blowerGroup,
        new THREE.Vector3(shaftMinX, 0, 0),
        new THREE.Vector3(shaftMaxX, 0, 0),
        0.0055, mats.wheelSteel, 'continuous_drive_shaft', 'shaft');

      fanOffsets.forEach(function (fx, idx) {
        // Volute bottom support foot anchoring cleanly to chassis floor (0.0 mm gap)
        var footH = 0.098;
        var vFoot = addMesh(blowerGroup, new THREE.BoxGeometry(0.145, footH, 0.012), mats.galvanized, 'volute_support_' + idx, 'chassis', false);
        vFoot.position.set(fx, -footH * 0.5 - 0.004, -0.042);
      });

      if (geoMotor) {
        var motorMesh = addMesh(blowerGroup, geoMotor, mats.motorBody, 'fan_motor_0', 'motor', true);
        motorMesh.position.set(motorX, 0, 0);
        motorMesh.scale.x = 0.72; // natural compact AC/DC motor body without stretching
        motorMesh.userData.isMotor = true;
        var cradle = addMesh(blowerGroup, new THREE.BoxGeometry(0.088, 0.068, 0.052), mats.galvanized, 'motor_mount_cradle', 'chassis', false);
        cradle.position.set(motorX, -0.066, 0);
      }

      // -----------------------------------------------------------
      // 3. UPPER ZONE: INCLINED Cu-Al HEAT EXCHANGER COIL (`rows = 3 | 4`, Ø7.94 mm)
      // -----------------------------------------------------------
      var coilGroup = new THREE.Group();
      coilGroup.name = 'HeatExchangerCoil';
      // Inclined in UPPER heat-exchange zone above blowers (Рисунок 4-2 / 4-3)
      var coilSpanX = chW - 0.084;
      var coilH = H * 0.43;
      var coilCenterY = Math.max(fanDeckY + coilH * 0.5 + 0.025, H * 0.65);
      var coilZ = -0.004;
      coilGroup.position.set(0, coilCenterY + ex * 0.09, coilZ + ex * 0.08);
      coilGroup.rotation.x = -0.35; // inclined like Fig 4-2 / 4-3 / mdkh3_ref.png
      unitGroup.add(coilGroup);
      var rowPitch = 0.019;
      var coilThick = rows * rowPitch;
      var tubePitchY = 0.021;
      var nTubeRowsY = Math.max(5, Math.floor((coilH - 0.025) / tubePitchY));

      // Hydrophilic blue-silver aluminum fins (layered thin slotted plates for true 3D fin shimmer)
      var nFinSlices = Math.min(34, Math.max(18, Math.round(coilSpanX / 0.026)));
      var finGeo = new THREE.BoxGeometry(0.0014, coilH, coilThick);
      for (var fi = 0; fi < nFinSlices; fi++) {
        var fX = -coilSpanX * 0.5 + 0.012 + (fi / (nFinSlices - 1)) * (coilSpanX - 0.024);
        var fin = addMesh(coilGroup, finGeo, mats.aluFin, 'coil_fin_' + fi, 'coil', fi > 0);
        fin.position.set(fX, 0, 0);
        fin.userData.sharedGeom = fi > 0;
      }
      // Subtle translucent fin core block so fins feel dense without lagging
      var finCore = addMesh(coilGroup, new THREE.BoxGeometry(coilSpanX - 0.022, coilH - 0.008, coilThick - 0.004),
        new THREE.MeshStandardMaterial({ color: 0x8fb5d9, roughness: 0.36, metalness: 0.72, transparent: true, opacity: 0.34 }),
        'coil_fin_matrix', 'coil', false);
      finCore.position.set(0, 0, 0);

      // Galvanized Coil End Plates
      for (var cs = -1; cs <= 1; cs += 2) {
        var cPlate = addMesh(coilGroup, new THREE.BoxGeometry(0.004, coilH + 0.014, coilThick + 0.012), mats.galvanized, 'coil_endplate_' + (cs < 0 ? 'L' : 'R'), 'coil', false);
        cPlate.position.set(cs * (coilSpanX * 0.5), 0, 0);
      }

      // Ø7.94 mm Copper Tube Rows (explicit `rows` = 3 or 4!)
      var geoUbend = getGeo('coil_ubend');
      var tubeGeo = new THREE.CylinderGeometry(0.00397, 0.00397, coilSpanX + 0.016, 10);
      tubeGeo.rotateZ(Math.PI / 2);

      for (var rIdx = 0; rIdx < rows; rIdx++) {
        var rZ = -coilThick * 0.5 + (rIdx + 0.5) * rowPitch;
        var isHotZone = (pipes === 4 && rIdx === rows - 1);
        var rMat = isHotZone ? mats.pipeHot : mats.copper;
        for (var ti = 0; ti < nTubeRowsY; ti++) {
          var tY = -(nTubeRowsY - 1) * 0.5 * tubePitchY + ti * tubePitchY;
          var tMesh = addMesh(coilGroup, tubeGeo, rMat, 'coil_tube_r' + rIdx + '_' + ti, 'coil_tube', rIdx > 0 || ti > 0);
          tMesh.position.set(0, tY, rZ);
          tMesh.userData.coilRow = rIdx;
          tMesh.userData.isHotRow = isHotZone;

          // U-bend return hairpins on return side (opposite piping) & paired on header side
          if (geoUbend && ti % 2 === 0 && ti + 1 < nTubeRowsY) {
            var ub = addMesh(coilGroup, geoUbend, rMat, 'coil_ubend_r' + rIdx + '_' + ti, 'coil_ubend', true);
            ub.position.set(sideSign * (coilSpanX * 0.5 + 0.005), tY + tubePitchY * 0.5, rZ);
            if (sideSign > 0) ub.rotation.y = Math.PI; // bends outward away from coil on return side
          }
        }
      }

      // Brass Header Manifolds + Air Vent + Drain Plug on Piping Side (strictly clear of portWallX & V-pan!)
      var hdrX = -sideSign * (coilSpanX * 0.5 + 0.014);
      var hdrLen = coilH * 0.62;
      var hdrOffY = 0.024;
      var coldHdr = addMesh(coilGroup, new THREE.CylinderGeometry(0.0105, 0.0105, hdrLen, 16), mats.brass, 'coil_cold_header', 'coil_header', false);
      coldHdr.position.set(hdrX, hdrOffY, -0.006);
      if (pipes === 4) {
        var hotHdr = addMesh(coilGroup, new THREE.CylinderGeometry(0.0082, 0.0082, coilH * 0.58, 14), mats.brass, 'coil_hot_header', 'coil_header', false);
        hotHdr.position.set(hdrX, hdrOffY + 0.004, 0.022);
      }
      var geoVent = getGeo('air_vent_plug');
      if (geoVent) {
        var ventTop = addMesh(coilGroup, geoVent, mats.brass, 'coil_air_vent', 'valve', true);
        ventTop.position.set(hdrX, hdrOffY + hdrLen * 0.5, -0.006);
        var drainBot = addMesh(coilGroup, geoVent, mats.brass, 'coil_drain_plug', 'valve', true);
        drainBot.position.set(hdrX, hdrOffY - hdrLen * 0.5, -0.006);
        drainBot.rotation.x = Math.PI;
      }

      // -----------------------------------------------------------
      // 4. V-SHAPED PU-INSULATED DRAIN PAN cradling bottom edge of UPPER coil + Ø18.5 mm DRAIN STUB
      // -----------------------------------------------------------
      var panGroup = new THREE.Group();
      panGroup.name = 'DrainPanGroup';
      var panY = Math.max(fanDeckY + 0.006, coilCenterY - coilH * 0.47 - 0.014);
      panGroup.position.set(0, panY + ex * 0.04, -0.004 + ex * 0.05);
      unitGroup.add(panGroup);

      // Piping exits side technical bay (inner galvanized wall `chW/2`) on cased H1/H2 so outer decorative
      // white casing stays 100% smooth & intact in Closed view (mdkh1_ref/mdkh2_ref); exits directly on H3!
      var portWallX = -sideSign * (chW * 0.5);
      var outerWallX = -sideSign * ((chassis === 'H3' ? chW : L) * 0.5);
      var panEndX = -sideSign * (chW * 0.5 - 0.018);

      var geoVPan = getGeo('v_drain_pan');
      if (geoVPan) {
        var vPan = addMesh(panGroup, geoVPan, mats.puFoam, 'v_drain_pan', 'drain_pan', true);
        vPan.scale.set(chW - 0.036, 0.85, 0.72); // stays safely inside front panel!
      }
      var drainWorldY = panY - 0.008;
      var drainZ = -D * 0.5 + 0.040;
      var drainWorldZ = drainZ - 0.004; // exact `unitGroup` Z centerline of `drain_stub_185` (`panGroup` sits at z=-0.004)
      var geoDrainStub = getGeo('drain_stub_185');
      if (geoDrainStub) {
        var drainY = -0.008;
        // Seal pan side collar at panEndX & run continuous Ø18.5 mm pipe to portWallX
        var panCollar = addMesh(panGroup, new THREE.CylinderGeometry(0.013, 0.013, 0.014, 16), mats.puFoam, 'drain_pan_collar', 'drain', false);
        panCollar.rotation.z = Math.PI / 2;
        panCollar.position.set(panEndX, drainY, drainZ);
        if (Math.abs(portWallX - panEndX) > 0.010) {
          addPipeSeg(panGroup,
            new THREE.Vector3(panEndX, drainY, drainZ),
            new THREE.Vector3(portWallX, drainY, drainZ),
            0.00925, mats.drainPipe, 'drain_extension_pipe', 'drain');
        }
        var gromD = addMesh(panGroup, new THREE.CylinderGeometry(0.0125, 0.0125, 0.005, 16), mats.darkRecess, 'drain_wall_grommet', 'drain', false);
        gromD.rotation.z = Math.PI / 2;
        gromD.position.set(portWallX, drainY, drainZ);

        var drainPort = addMesh(panGroup, geoDrainStub, mats.drainPipe, 'drain_stub_185', 'drain', true);
        drainPort.position.set(portWallX + sideSign * 0.002, drainY, drainZ);
        if (sideSign < 0) drainPort.rotation.y = Math.PI;

        // Heating-only factory black EPDM protective cap sealing unused drain stub tip (`0.000 mm` coaxial!)
        var geoDrainCap = getGeo('drain_cap_epdm');
        if (showTrassa && geoDrainCap) {
          var drainCap = addMesh(panGroup, geoDrainCap, mats.darkRecess, 'drain_cap_epdm', 'drain', true);
          drainCap.position.set(portWallX + sideSign * 0.002, drainY, drainZ);
          if (sideSign < 0) drainCap.rotation.y = Math.PI;
        }
      }

      // -----------------------------------------------------------
      // 5. OPEN-BORE WATER PORTS (>= 56 mm port-to-port spacing, 0 overlap, 2p G3/4" vs 4p Rc3/4"+Rc1/2")
      //    + 0.0 mm Copper Feeder Pipes directly from Coil Headers to Ports!
      // -----------------------------------------------------------
      var portsGroup = new THREE.Group();
      portsGroup.name = 'HydraulicPorts';
      unitGroup.add(portsGroup);

      coilGroup.updateMatrix();
      function hdrToUnit(lx, ly, lz) {
        return new THREE.Vector3(lx, ly, lz).applyMatrix4(coilGroup.matrix);
      }
      function connectHeaderToPort(hdrPt, portPt, radius, mat, tag) {
        var midX = hdrPt.x - sideSign * 0.008;
        var pElbow = new THREE.Vector3(midX, portPt.y, portPt.z);
        var pHdrY = new THREE.Vector3(midX, hdrPt.y, hdrPt.z);
        addPipeSeg(portsGroup, hdrPt, pHdrY, radius, mat, 'feeder_a_' + tag, 'copper_link');
        addPipeSeg(portsGroup, pHdrY, pElbow, radius, mat, 'feeder_b_' + tag, 'copper_link');
        addPipeSeg(portsGroup, pElbow, portPt, radius, mat, 'feeder_c_' + tag, 'copper_link');
        [pHdrY, pElbow].forEach(function (ep, ei) {
          var el = addMesh(portsGroup, new THREE.SphereGeometry(radius * 1.15, 10, 10), mat, 'feeder_elbow_' + tag + '_' + ei, 'copper_link', false);
          el.position.copy(ep);
        });
      }

      var geoG34 = getGeo('brass_port_g34');
      var geoRC34 = getGeo('brass_port_rc34');
      var geoRC12 = getGeo('brass_port_rc12');
      var coldGeo = (pipes === 4 && geoRC34) ? geoRC34 : geoG34;
      var hotGeo = geoRC12 || geoG34;

      var portX = portWallX; // mounted on inner galvanized wall inside H1/H2 128mm side bay, or outer H3 wall!
      var zCold = -D * 0.5 + 0.094;
      var zHot = -D * 0.5 + 0.036;
      var yColdIn = Math.min(H - 0.202, Math.max(0.248, drainWorldY + 0.036));
      var yColdOut = yColdIn + 0.056;
      var yHotIn = Math.min(H - 0.095, yColdOut + 0.054);
      var yHotOut = Math.min(H - 0.038, yHotIn + 0.054);

      function placePort(geo, name, y, z, colMat, ringR) {
        if (!geo) return null;
        var grom = addMesh(portsGroup, new THREE.CylinderGeometry(ringR + 0.0025, ringR + 0.0025, 0.005, 18), mats.darkRecess, name + '_grommet', 'port_ring', false);
        grom.rotation.z = Math.PI / 2;
        grom.position.set(portX, y, z);

        var p = addMesh(portsGroup, geo, mats.brass, name, 'port', true);
        p.position.set(portX - sideSign * 0.001, y, z);
        if (sideSign < 0) p.rotation.y = Math.PI;
        p.userData.isWaterPort = true;

        // Compact color indicator collar tucked strictly behind hex nut (never overlaps threads or CNC hex!)
        var ring = addMesh(portsGroup, new THREE.CylinderGeometry(ringR, ringR, 0.003, 18), colMat, name + '_ring', 'port_ring', false);
        ring.rotation.z = Math.PI / 2;
        ring.position.set(portX - sideSign * 0.006, y, z);
        return p;
      }

      // T1 Podacha (bottom port, RED ring) & T2 Obratka (top port, BLUE ring) + copper feeders from coil header
      placePort(coldGeo, 'port_cold_in', yColdIn, zCold, mats.pipeHot, 0.0132);
      placePort(coldGeo, 'port_cold_out', yColdOut, zCold, mats.pipeCold2, 0.0132);
      connectHeaderToPort(hdrToUnit(hdrX, hdrOffY - hdrLen * 0.28, -0.006), new THREE.Vector3(portX, yColdIn, zCold), 0.0064, mats.copper, 'cold_in');
      connectHeaderToPort(hdrToUnit(hdrX, hdrOffY + hdrLen * 0.28, -0.006), new THREE.Vector3(portX, yColdOut, zCold), 0.0064, mats.copper, 'cold_out');

      // 4-pipe ports (kept only if explicitly invoked with a 4-pipe model; heating maket uses 2-pipe)
      if (pipes === 4) {
        placePort(hotGeo, 'port_hot_in', yHotIn, zHot, mats.pipeHot, 0.0116);
        placePort(hotGeo, 'port_hot_out', yHotOut, zHot, mats.pipeHot, 0.0116);
        connectHeaderToPort(hdrToUnit(hdrX, hdrOffY - hdrLen * 0.16, 0.022), new THREE.Vector3(portX, yHotIn, zHot), 0.0048, mats.pipeHot, 'hot_in');
        connectHeaderToPort(hdrToUnit(hdrX, hdrOffY + hdrLen * 0.26, 0.022), new THREE.Vector3(portX, yHotOut, zHot), 0.0048, mats.pipeHot, 'hot_out');
      }

      // -----------------------------------------------------------
      // 5b. FAQAT ISITISH TO'LIQ TRASSA ULANISHI (`showTrassa`, v13 — 100% BEZ TRYOXXODAVOY & 0 SHAROVOY)
      //     Variant A (`heatingConn === 'full'`): G3/4" amerikanka + HERZ TS-90-V + 230V Privod (T1) + 45° Y-filtr + HERZ RL-5 (T2) + Avto-havo chiqargich + EPDM xomutlar
      //     Variant B (`heatingConn === 'direct'`): G3/4" raz'yomniy amerikanka -> 90° swept otvod -> kollektordan luchevoy trassa + EPDM xomutlar
      // -----------------------------------------------------------
      var trassaMeta = { actCableAnchor: null, calloutTargets: {} };
      if (showTrassa) {
        var trassaGrp = new THREE.Group();
        trassaGrp.name = 'IlovaTrassaGroup';
        unitGroup.add(trassaGrp);

        var geoUnion = getGeo('union_brass');
        var geoUnionNut = getGeo('union_nut_brass');
        var geoElbow90 = getGeo('elbow_90_pipe');
        var geoTsBody = getGeo('heat_valve_ts90v_body');
        var geoTsCap = getGeo('heat_valve_ts90v_cap');
        var geoRlBody = getGeo('heat_valve_rl5_body');
        var geoRlCap = getGeo('heat_valve_rl5_cap');
        var geoActBody = getGeo('thermo_act_body');
        var geoActCollar = getGeo('thermo_act_collar');
        var geoActCap = getGeo('thermo_act_cap');
        var geoYStrainer = getGeo('y_strainer_brass');
        var geoYPlug = getGeo('y_strainer_plug');
        var geoBrassTee = getGeo('brass_tee_dn20');
        var geoVentBody = getGeo('auto_air_vent_body');
        var geoVentCap = getGeo('auto_air_vent_cap');
        var geoClampRubber = getGeo('pipe_clamp_rubber');
        var geoClampSteel = getGeo('pipe_clamp_steel');
        var geoClampPlate = getGeo('pipe_clamp_plate');

        var isFullMode = (heatingConn === 'full') && geoTsBody && geoRlBody;
        var upRoomUnit = (mount === 'ceiling') ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
        var xNut = portWallX - sideSign * 0.035;
        var xValveMid = portWallX - sideSign * 0.065;
        var xAmerMid = portWallX - sideSign * 0.059;
        var xSocket = isFullMode ? (portWallX - sideSign * 0.087) : (portWallX - sideSign * 0.074);
        var xTurnOut = portWallX - sideSign * 0.111;
        var baseOuterOff = (chassis === 'H3') ? 0.138 : 0.0;
        var zRear = -D * 0.5 - 0.032;
        var zWallSurf = mount === 'ceiling' ? (-D * 0.5 - 0.134) : (-D * 0.5 - 0.115);
        var zWallFace = mount === 'ceiling' ? (-D * 0.5 - 0.131) : (-D * 0.5 - 0.110);
        var xMainFar = -sideSign * (L * 0.5 + baseOuterOff + 0.58);

        function placeSweptElbow(parent, pIn, pCorner, pOut, mat, name, role, scaleMult) {
          if (!geoElbow90) return null;
          var u1 = pIn.clone().sub(pCorner);
          var u2 = pOut.clone().sub(pCorner);
          if (u1.lengthSq() < 1e-8 || u2.lengthSq() < 1e-8) return null;
          u1.normalize();
          u2.normalize();
          var xAxis = u1.clone().negate();
          var yAxis = u2.clone().addScaledVector(xAxis, -u2.dot(xAxis));
          if (yAxis.lengthSq() < 1e-8) return null;
          yAxis.normalize();
          var zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis);
          if (zAxis.lengthSq() < 1e-8) return null;
          zAxis.normalize();
          var el = addMesh(parent, geoElbow90, mat, name, role, true);
          el.position.copy(pCorner);
          var m4 = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
          el.quaternion.setFromRotationMatrix(m4);
          if (scaleMult && scaleMult !== 1.0) el.scale.setScalar(scaleMult);
          return el;
        }
        function addTrimmedPipe(parent, pStart, pEnd, trimA, trimB, rPipe, mat, name, role) {
          var dir = pEnd.clone().sub(pStart);
          var dist = dir.length();
          if (dist <= trimA + trimB + 0.001) return null;
          dir.normalize();
          return addPipeSeg(parent, pStart.clone().addScaledVector(dir, trimA), pEnd.clone().addScaledVector(dir, -trimB), rPipe, mat, name, role);
        }
        function orientAlongUp(mesh, flowDir, upUnit) {
          var xAx = flowDir.clone().normalize().negate(); // -X_mesh points downstream (flowDir)
          var yAx = upUnit.clone().addScaledVector(xAx, -upUnit.dot(xAx));
          if (yAx.lengthSq() < 1e-6) yAx.set(0, 1, 0);
          yAx.normalize();
          var zAx = new THREE.Vector3().crossVectors(xAx, yAx).normalize();
          mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
        }
        function placePipeClamp(parent, pos, wallPos, tag, ci) {
          if (geoClampRubber && geoClampSteel && geoClampPlate) {
            var cRub = addMesh(parent, geoClampRubber, mats.darkRecess, 'tr_clamp_rubber_' + tag + '_' + ci, 'trassa_env', true);
            cRub.position.copy(pos);
            cRub.rotation.y = Math.PI; // welded nut faces -Z (wall in floor / ceiling slab in ceiling)
            var cStl = addMesh(parent, geoClampSteel, mats.galvanized, 'tr_clamp_steel_' + tag + '_' + ci, 'trassa_env', true);
            cStl.position.copy(pos);
            cStl.rotation.y = Math.PI;
            var cPlt = addMesh(parent, geoClampPlate, mats.galvanized, 'tr_clamp_plate_' + tag + '_' + ci, 'trassa_env', true);
            cPlt.position.copy(wallPos);
            cPlt.rotation.y = Math.PI;
            var studStart = pos.clone().add(new THREE.Vector3(0, 0, -0.015));
            addPipeSeg(parent, studStart, wallPos, 0.0042, mats.galvanized, 'tr_clamp_stud_' + tag + '_' + ci, 'trassa_env');
            return cStl;
          }
          return addPipeSeg(parent, pos, wallPos, 0.004, mats.galvanized, 'tr_clamp_stud_' + tag + '_' + ci, 'trassa_env');
        }

        // Only 2-pipe heating lines: T1 Podacha (bottom, RED, 50C) & T2 Obratka (top, BLUE, 40C)
        var trLines = [
          {
            tag: 't1_pod', yPort: yColdIn, zPort: zCold,
            pipeMat: mats.pipeHot, xOff: baseOuterOff + 0.165, mainY: -oporaH + 0.052, ceilY: 0.075,
            isBottomSupply: true
          },
          {
            tag: 't2_obr', yPort: yColdOut, zPort: zCold,
            pipeMat: mats.pipeCold2, xOff: baseOuterOff + 0.212, mainY: -oporaH + 0.098, ceilY: 0.135,
            isBottomSupply: false
          }
        ];

        var trimBend = 0.0095;
        trLines.forEach(function (ln) {
          // 1. G 3/4" Brass Union Coupling Nut (Amerikanka) on unit port
          if (geoUnionNut) {
            var nut = addMesh(trassaGrp, geoUnionNut, mats.brass, 'tr_port_nut_' + ln.tag, 'trassa_fitting', true);
            nut.position.set(xNut, ln.yPort, ln.zPort);
            if (sideSign < 0) nut.rotation.y = Math.PI;
          }

          // 2 & 3 & 4. HERZ TS-90-V + 230V NC Privod (T1) & HERZ RL-5 Lockshield (T2) OR Direct Amerikanka
          if (isFullMode) {
            if (ln.isBottomSupply) {
              var vb1 = addMesh(trassaGrp, geoTsBody, mats.satinNickel, 'tr_valve_ts90v_' + ln.tag, 'trassa_fitting', true);
              vb1.position.set(xValveMid, ln.yPort, ln.zPort);
              // Floor: bonnet points DOWN (-Y_unit); Ceiling: points UP toward ceiling slab (-Z_unit = +Y_world, NEVER under water!)
              vb1.rotation.x = (mount === 'ceiling') ? (-Math.PI * 0.5) : Math.PI;
              trassaMeta.calloutTargets[2] = vb1;
              if (heatActuator === 'privod' && geoActBody && geoActCollar) {
                var acCol = addMesh(trassaGrp, geoActCollar, mats.chromeRing, 'tr_act_collar_' + ln.tag, 'trassa_fitting', true);
                acCol.position.copy(vb1.position);
                acCol.rotation.copy(vb1.rotation);
                var acBdy = addMesh(trassaGrp, geoActBody, mats.actuatorWhite, 'tr_act_body_' + ln.tag, 'trassa_fitting', true);
                acBdy.position.copy(vb1.position);
                acBdy.rotation.copy(vb1.rotation);
                trassaMeta.calloutTargets[3] = acBdy;
                if (geoActCap) {
                  var acCap = addMesh(trassaGrp, geoActCap, mats.handleRed, 'tr_act_cap_' + ln.tag, 'trassa_fitting', true);
                  acCap.position.copy(vb1.position);
                  acCap.rotation.copy(vb1.rotation);
                }
                var exitOff = new THREE.Vector3(0.022, 0.052, 0).applyEuler(vb1.rotation);
                trassaMeta.actCableAnchor = vb1.position.clone().add(exitOff);
              } else if (geoTsCap) {
                var vc1 = addMesh(trassaGrp, geoTsCap, mats.presetCapRed, 'tr_valve_ts90v_cap_' + ln.tag, 'trassa_fitting', true);
                vc1.position.copy(vb1.position);
                vc1.rotation.copy(vb1.rotation);
                trassaMeta.calloutTargets[3] = vc1;
              }
            } else {
              var vb2 = addMesh(trassaGrp, geoRlBody, mats.satinNickel, 'tr_valve_rl5_' + ln.tag, 'trassa_fitting', true);
              vb2.position.set(xValveMid, ln.yPort, ln.zPort);
              // Floor: +Y_unit (UP); Ceiling: +Z_world (FORWARD, easily accessible, 56 mm clear of TS-90-V)
              vb2.rotation.x = 0;
              trassaMeta.calloutTargets[4] = vb2;
              if (geoRlCap) {
                var vc2 = addMesh(trassaGrp, geoRlCap, mats.brass, 'tr_valve_rl5_cap_' + ln.tag, 'trassa_fitting', true);
                vc2.position.copy(vb2.position);
                vc2.rotation.copy(vb2.rotation);
              }
            }
          } else if (geoUnion) {
            var am = addMesh(trassaGrp, geoUnion, mats.brass, 'tr_amerikanka_' + ln.tag, 'trassa_fitting', true);
            am.position.set(xAmerMid, ln.yPort, ln.zPort);
            if (sideSign < 0) am.rotation.y = Math.PI;
            if (ln.isBottomSupply) trassaMeta.calloutTargets[2] = am;
            else trassaMeta.calloutTargets[4] = am;
          }

          var rTr = 0.0086;
          var p0 = new THREE.Vector3(xSocket, ln.yPort, ln.zPort);
          var pTurn = new THREE.Vector3(xTurnOut, ln.yPort, ln.zPort);
          var pRear = new THREE.Vector3(xTurnOut, ln.yPort, zRear);

          addTrimmedPipe(trassaGrp, p0, pTurn, 0, trimBend, rTr, ln.pipeMat, 'tr_pre_' + ln.tag, 'trassa_pipe');
          placeSweptElbow(trassaGrp, p0, pTurn, pRear, isFullMode ? mats.brass : ln.pipeMat, 'tr_elbow_a_' + ln.tag, 'trassa_pipe', 0.94);
          addTrimmedPipe(trassaGrp, pTurn, pRear, trimBend, trimBend, rTr, ln.pipeMat, 'tr_rear_' + ln.tag, 'trassa_pipe');

          var xCol = -sideSign * (L * 0.5 + ln.xOff);
          var pCol = new THREE.Vector3(xCol, ln.yPort, zRear);
          placeSweptElbow(trassaGrp, pTurn, pRear, pCol, ln.pipeMat, 'tr_elbow_b_' + ln.tag, 'trassa_pipe', 0.96);

          // 1) 45° Brass Y-Strainer upstream of TS-90-V on T1 horizontal supply (`tr_horiz_t1_pod`), pocket 45° DOWN!
          // 5) Floor mode: Brass T-Tee + Vertical Auto Air Vent at top of T2 (`tr_horiz_t2_obr`), pointing +Y_world UP!
          if (isFullMode && ln.isBottomSupply && geoYStrainer) {
            var pFilt = pCol.clone().lerp(pRear, 0.48);
            var flowToUnit = pRear.clone().sub(pCol).normalize();
            var yf = addMesh(trassaGrp, geoYStrainer, mats.brass, 'tr_y_strainer_' + ln.tag, 'trassa_fitting', true);
            yf.position.copy(pFilt);
            orientAlongUp(yf, flowToUnit, upRoomUnit);
            trassaMeta.calloutTargets[1] = yf;
            if (geoYPlug) {
              var yp = addMesh(trassaGrp, geoYPlug, mats.satinNickel, 'tr_y_strainer_plug_' + ln.tag, 'trassa_fitting', true);
              yp.position.copy(pFilt);
              yp.quaternion.copy(yf.quaternion);
            }
            addTrimmedPipe(trassaGrp, pCol, pFilt, trimBend, 0.031, rTr, ln.pipeMat, 'tr_horiz_' + ln.tag, 'trassa_pipe');
            addTrimmedPipe(trassaGrp, pFilt, pRear, 0.031, trimBend, rTr, ln.pipeMat, 'tr_horiz_out_' + ln.tag, 'trassa_pipe');
          } else if (isFullMode && !ln.isBottomSupply && mount !== 'ceiling' && geoBrassTee && geoVentBody) {
            var pVentF = pCol.clone().lerp(pRear, 0.54);
            var flowFromUnit = pCol.clone().sub(pRear).normalize();
            var vtF = addMesh(trassaGrp, geoBrassTee, mats.brass, 'tr_air_vent_tee_' + ln.tag, 'trassa_fitting', true);
            vtF.position.copy(pVentF);
            orientAlongUp(vtF, flowFromUnit, upRoomUnit);
            var vbF = addMesh(trassaGrp, geoVentBody, mats.brass, 'tr_air_vent_body_' + ln.tag, 'trassa_fitting', true);
            vbF.position.copy(pVentF);
            vbF.quaternion.copy(vtF.quaternion);
            trassaMeta.calloutTargets[5] = vbF;
            if (geoVentCap) {
              var vcF = addMesh(trassaGrp, geoVentCap, mats.darkRecess, 'tr_air_vent_cap_' + ln.tag, 'trassa_fitting', true);
              vcF.position.copy(pVentF);
              vcF.quaternion.copy(vtF.quaternion);
            }
            addTrimmedPipe(trassaGrp, pCol, pVentF, trimBend, 0.023, rTr, ln.pipeMat, 'tr_horiz_' + ln.tag, 'trassa_pipe');
            addTrimmedPipe(trassaGrp, pVentF, pRear, 0.023, trimBend, rTr, ln.pipeMat, 'tr_horiz_out_' + ln.tag, 'trassa_pipe');
          } else {
            addTrimmedPipe(trassaGrp, pRear, pCol, trimBend, trimBend, rTr, ln.pipeMat, 'tr_horiz_' + ln.tag, 'trassa_pipe');
          }

          if (mount === 'ceiling') {
            var pCeilKnee = new THREE.Vector3(xCol, ln.ceilY, zRear);
            var pMainEnd = new THREE.Vector3(xMainFar, ln.ceilY, zRear);
            var pCeilEntry = new THREE.Vector3(xMainFar, ln.ceilY, zWallSurf);
            placeSweptElbow(trassaGrp, pRear, pCol, pCeilKnee, ln.pipeMat, 'tr_elbow_c_' + ln.tag, 'trassa_pipe', 0.96);
            addTrimmedPipe(trassaGrp, pCol, pCeilKnee, trimBend, trimBend, rTr, ln.pipeMat, 'tr_riser_' + ln.tag, 'trassa_pipe');
            placeSweptElbow(trassaGrp, pCol, pCeilKnee, pMainEnd, ln.pipeMat, 'tr_elbow_d_' + ln.tag, 'trassa_pipe', 1.06);

            // 5) Ceiling mode: Auto Air Vent at highest corner of T2 main (`tr_main_t2_obr`), pointing +Y_world UP!
            if (isFullMode && !ln.isBottomSupply && geoBrassTee && geoVentBody) {
              var pVentC = pCeilKnee.clone().lerp(pMainEnd, 0.22);
              var flowMainC = pMainEnd.clone().sub(pCeilKnee).normalize();
              var vtC = addMesh(trassaGrp, geoBrassTee, mats.brass, 'tr_air_vent_tee_' + ln.tag, 'trassa_fitting', true);
              vtC.position.copy(pVentC);
              orientAlongUp(vtC, flowMainC, upRoomUnit);
              var vbC = addMesh(trassaGrp, geoVentBody, mats.brass, 'tr_air_vent_body_' + ln.tag, 'trassa_fitting', true);
              vbC.position.copy(pVentC);
              vbC.quaternion.copy(vtC.quaternion);
              trassaMeta.calloutTargets[5] = vbC;
              if (geoVentCap) {
                var vcC = addMesh(trassaGrp, geoVentCap, mats.darkRecess, 'tr_air_vent_cap_' + ln.tag, 'trassa_fitting', true);
                vcC.position.copy(pVentC);
                vcC.quaternion.copy(vtC.quaternion);
              }
              addTrimmedPipe(trassaGrp, pCeilKnee, pVentC, trimBend, 0.023, rTr * 1.15, ln.pipeMat, 'tr_main_' + ln.tag, 'trassa_pipe');
              addTrimmedPipe(trassaGrp, pVentC, pMainEnd, 0.023, trimBend, rTr * 1.15, ln.pipeMat, 'tr_main_out_' + ln.tag, 'trassa_pipe');
            } else {
              addTrimmedPipe(trassaGrp, pCeilKnee, pMainEnd, trimBend, trimBend, rTr * 1.15, ln.pipeMat, 'tr_main_' + ln.tag, 'trassa_pipe');
            }
            placeSweptElbow(trassaGrp, pCeilKnee, pMainEnd, pCeilEntry, ln.pipeMat, 'tr_elbow_e_' + ln.tag, 'trassa_pipe', 1.06);
            addTrimmedPipe(trassaGrp, pMainEnd, pCeilEntry, trimBend, 0, rTr * 1.15, ln.pipeMat, 'tr_slab_in_' + ln.tag, 'trassa_pipe');

            var rosC = addMesh(trassaGrp, new THREE.CylinderGeometry(0.022, 0.020, 0.007, 20), mats.chromeRing, 'tr_rosette_' + ln.tag, 'trassa_env', false);
            rosC.rotation.x = Math.PI / 2;
            rosC.position.set(xMainFar, ln.ceilY, zWallFace + 0.003);
            [0.48, 0.80].forEach(function (tSup, ci) {
              var cx = xCol + (xMainFar - xCol) * tSup;
              var cl = placePipeClamp(trassaGrp, new THREE.Vector3(cx, ln.ceilY, zRear), new THREE.Vector3(cx, ln.ceilY, zWallFace + 0.001), ln.tag, ci);
              if (ci === 0 && !ln.isBottomSupply) trassaMeta.calloutTargets[6] = cl;
            });
          } else {
            var pFloorKnee = new THREE.Vector3(xCol, ln.mainY, zRear);
            var pMainEndF = new THREE.Vector3(xMainFar, ln.mainY, zRear);
            var pWallEntry = new THREE.Vector3(xMainFar, ln.mainY, zWallSurf);
            placeSweptElbow(trassaGrp, pRear, pCol, pFloorKnee, ln.pipeMat, 'tr_elbow_c_' + ln.tag, 'trassa_pipe', 0.96);
            addTrimmedPipe(trassaGrp, pCol, pFloorKnee, trimBend, trimBend, rTr, ln.pipeMat, 'tr_riser_' + ln.tag, 'trassa_pipe');
            placeSweptElbow(trassaGrp, pCol, pFloorKnee, pMainEndF, ln.pipeMat, 'tr_elbow_d_' + ln.tag, 'trassa_pipe', 1.06);
            addTrimmedPipe(trassaGrp, pFloorKnee, pMainEndF, trimBend, trimBend, rTr * 1.15, ln.pipeMat, 'tr_main_' + ln.tag, 'trassa_pipe');
            placeSweptElbow(trassaGrp, pFloorKnee, pMainEndF, pWallEntry, ln.pipeMat, 'tr_elbow_e_' + ln.tag, 'trassa_pipe', 1.06);
            addTrimmedPipe(trassaGrp, pMainEndF, pWallEntry, trimBend, 0, rTr * 1.15, ln.pipeMat, 'tr_wall_in_' + ln.tag, 'trassa_pipe');

            var ros = addMesh(trassaGrp, new THREE.CylinderGeometry(0.022, 0.020, 0.007, 20), mats.chromeRing, 'tr_rosette_' + ln.tag, 'trassa_env', false);
            ros.rotation.x = Math.PI / 2;
            ros.position.set(xMainFar, ln.mainY, zWallFace + 0.003);
            [0.36, 0.74].forEach(function (tSup, ci) {
              var cx = xCol + (xMainFar - xCol) * tSup;
              var cl = placePipeClamp(trassaGrp, new THREE.Vector3(cx, ln.mainY, zRear), new THREE.Vector3(cx, ln.mainY, zWallFace + 0.001), ln.tag, ci);
              if (ci === 0 && !ln.isBottomSupply) trassaMeta.calloutTargets[6] = cl;
            });
          }
        });

        // Architectural Room / Ceiling Mounting Backdrop (`isTrassaEnv = true` so core unit BBOX is 100% preserved!)
        var envGrp = new THREE.Group();
        envGrp.name = 'RoomTrassaEnv';
        root.add(envGrp);
        if (mount === 'ceiling') {
          var slabY = D + 0.145;
          var slabW = L + 1.65;
          var slab = addMesh(envGrp, new THREE.BoxGeometry(slabW, 0.028, 0.88), mats.archCeil, 'room_ceiling_slab', 'trassa_env', false);
          slab.position.set(-sideSign * 0.25, slabY, 0.24);
          var rodX = (chassis === 'H3' ? L : chW) * 0.5 - 0.032;
          var rodZPositions = [0.065, Math.min(H - 0.045, 0.390)];
          [-rodX, rodX].forEach(function (rx, ri) {
            rodZPositions.forEach(function (rz, zi) {
              var sp = addPipeSeg(envGrp, new THREE.Vector3(rx, D * 0.92, rz), new THREE.Vector3(rx, slabY, rz), 0.004, mats.galvanized, 'tr_shpilka_' + ri + '_' + zi, 'trassa_env');
              var anc = addMesh(envGrp, new THREE.CylinderGeometry(0.018, 0.018, 0.006, 12), mats.galvanized, 'tr_anchor_' + ri + '_' + zi, 'trassa_env', false);
              anc.position.set(rx, slabY - 0.014, rz);
              if (ri === 0 && zi === 0) trassaMeta.calloutTargets[9] = sp;
            });
          });
        } else {
          var wallZ = -D * 0.5 - 0.122;
          var wallW = L + 1.65;
          var wallH = 1.15;
          var wSlab = addMesh(envGrp, new THREE.BoxGeometry(wallW, wallH, 0.024), mats.archWall, 'room_back_wall', 'trassa_env', false);
          wSlab.position.set(-sideSign * 0.10, wallH * 0.5, wallZ);
          wSlab.userData.isTrassaEnv = true;
          var flSlab = addMesh(envGrp, new THREE.BoxGeometry(wallW, 0.012, 0.95), mats.archFloor, 'room_floor_slab', 'trassa_env', false);
          flSlab.position.set(-sideSign * 0.10, -0.006, wallZ + 0.475);
          flSlab.userData.isTrassaEnv = true;
          var plinth = addMesh(envGrp, new THREE.BoxGeometry(wallW, 0.032, 0.014), mats.archPlinth, 'room_skirting_plinth', 'trassa_env', false);
          plinth.position.set(-sideSign * 0.10, 0.016, wallZ + 0.015);
          plinth.userData.isTrassaEnv = true;
          var sillY = oporaH + H + 0.12;
          var winSill = addMesh(envGrp, new THREE.BoxGeometry(L + 0.24, 0.022, 0.12), mats.casingWhite, 'room_window_sill', 'trassa_env', false);
          winSill.position.set(0, sillY, wallZ + 0.055);
          var winFrame = addMesh(envGrp, new THREE.BoxGeometry(L + 0.18, 0.42, 0.028), mats.casingWhite, 'room_window_frame', 'trassa_env', false);
          winFrame.position.set(0, sillY + 0.22, wallZ + 0.018);
          var winGlass = addMesh(envGrp, new THREE.BoxGeometry(L + 0.08, 0.34, 0.008), mats.archCeil, 'room_window_glass', 'trassa_env', false);
          winGlass.position.set(0, sillY + 0.22, wallZ + 0.028);
        }
      }

      // -----------------------------------------------------------
      // 6. ELECTRIC CONTROL BOX (`AC = 39 mm` vs `DC = 71 mm` exact thickness!)
      // -----------------------------------------------------------
      var eboxGroup = new THREE.Group();
      eboxGroup.name = 'ElectricBoxGroup';
      var eboxH = 0.210;
      var eboxD = 0.142;
      var eboxX = sideSign * (chW * 0.5 + eboxThick * 0.5 + ex * 0.08);
      eboxGroup.position.set(eboxX, H * 0.36, -0.014);
      unitGroup.add(eboxGroup);

      // Main galvanized enclosure base + inner PCB
      var ebBase = addMesh(eboxGroup, new THREE.BoxGeometry(eboxThick, eboxH, eboxD),
        (cutaway || xray) ? mats.galvShell : mats.galvanized, 'electric_box_body', 'ebox', false);
      ebBase.userData.isEbox = true;
      ebBase.userData.eboxThicknessMm = isDC ? 71 : 39;

      // PCB + Terminal Strip + (if DC) Aluminum Finned Heatsink inside box
      var pcb = addMesh(eboxGroup, new THREE.BoxGeometry(0.004, eboxH * 0.72, eboxD * 0.74), mats.pcbGreen, 'ebox_pcb', 'ebox_inner', false);
      pcb.position.set(-sideSign * (eboxThick * 0.25), 0, 0);
      var term = addMesh(eboxGroup, new THREE.BoxGeometry(0.016, 0.055, 0.024), mats.darkRecess, 'ebox_terminal_block', 'ebox_inner', false);
      term.position.set(0, -eboxH * 0.28, 0.032);
      if (isDC) {
        var geoHS = getGeo('dc_heatsink');
        if (geoHS) {
          var hs = addMesh(eboxGroup, geoHS, mats.aluSilver, 'dc_inverter_heatsink', 'ebox_inner', true);
          hs.position.set(sideSign * 0.005, 0.01, -0.008);
          if (sideSign < 0) hs.rotation.y = Math.PI;
        }
      } else {
        // AC run capacitor cylinder
        var cap = addMesh(eboxGroup, new THREE.CylinderGeometry(0.014, 0.014, 0.048, 16), mats.aluSilver, 'ac_capacitor', 'ebox_inner', false);
        cap.position.set(sideSign * 0.004, 0.025, 0.028);
      }

      // -----------------------------------------------------------
      // 7. CASED OUTER SHELL (`H1` & `H2`: rounded R44 corners, top ABS bezel, 5-louver dark cavity, centered H1 grille, Opora)
      // -----------------------------------------------------------
      if (chassis === 'H1' || chassis === 'H2') {
        var cutSideSign = -sideSign; // ALWAYS cut open piping side (-sideSign) so ports/drain/valve appear immediately!
        var R_corn = 0.044;
        var frontZ = D * 0.5;
        var backZ = -D * 0.5;
        var mainD = chassis === 'H1' ? (D - 0.011) : D; // H1 upper body 200 mm, lower center grille +11 mm = 211 mm!
        var upperFrontZ = backZ + mainD;
        var topBezelH = 0.018;
        var shellH = H - topBezelH;

        // Bottom & Rear galvanized core plates span ONLY `chW` (leaving BOTH 128 mm side bays 100% OPEN from rear & bottom!)
        var botSkirt = addMesh(unitGroup, new THREE.BoxGeometry(chW, 0.004, mainD - 0.012), mats.casingWhite, 'casing_bottom_skirt', 'body', false);
        botSkirt.position.set(0, 0.002, backZ + mainD * 0.5);
        botSkirt.userData.isCoreBody = true;

        var backWall = addMesh(unitGroup, new THREE.BoxGeometry(chW, shellH, 0.003), (xray || cutaway) ? mats.casingWhite : mats.galvanized, 'casing_back', 'body', false);
        backWall.position.set(0, shellH * 0.5, backZ + 0.0015);
        backWall.userData.isCoreBody = true;
        for (var wb = -1; wb <= 1; wb += 2) {
          var wBrk = addMesh(unitGroup, new THREE.BoxGeometry(0.042, 0.072, 0.006), mats.galvanized, 'wall_hang_bracket_' + (wb < 0 ? 'L' : 'R'), 'bracket', false);
          wBrk.position.set(wb * (chW * 0.5 - 0.032), shellH - 0.050, backZ - 0.002);
        }
        var nameplate = addMesh(unitGroup, new THREE.BoxGeometry(0.110, 0.062, 0.002), mats.aluSilver, 'rear_nameplate', 'label', false);
        nameplate.position.set(0, H * 0.55, backZ - 0.001);

        // Subtle flush exterior knock-out perforation stamps (Fig. 5-14) on piping side panel (`0.0 mm` flush)
        if (!xray && !cutaway) {
          var koSpots = [
            ['side_ko_drain', drainWorldY, drainWorldZ, 0.011],
            ['side_ko_cold_in', yColdIn, zCold, 0.014],
            ['side_ko_cold_out', yColdOut, zCold, 0.014]
          ];
          if (pipes === 4) {
            koSpots.push(['side_ko_hot_in', yHotIn, zHot, 0.012], ['side_ko_hot_out', yHotOut, zHot, 0.012]);
          }
          var koOutX = -sideSign * (L * 0.5 - 0.0005);
          koSpots.forEach(function (ks) {
            var koRim = addMesh(unitGroup, new THREE.CylinderGeometry(ks[3], ks[3], 0.0008, 20), mats.seamLine, ks[0], 'seam', false);
            koRim.rotation.z = Math.PI / 2;
            koRim.position.set(koOutX, ks[1], ks[2]);
            var koCore = addMesh(unitGroup, new THREE.CylinderGeometry(ks[3] - 0.0016, ks[3] - 0.0016, 0.0010, 20), mats.casingWhite, ks[0] + '_in', 'seam', false);
            koCore.rotation.z = Math.PI / 2;
            koCore.position.set(koOutX, ks[1], ks[2]);
          });
        }

        // Left & Right Metal End Panels (flush 0.0 mm bottom..shellH & R44 corners)
        for (var exS = -1; exS <= 1; exS += 2) {
          var isCutSide = cutaway && exS === cutSideSign;
          var sideDepth = mainD - R_corn;
          var sideP = addMesh(unitGroup, new THREE.BoxGeometry(0.004, shellH, sideDepth),
            isCutSide ? mats.absTop : mats.casingWhite,
            'casing_side_' + (exS < 0 ? 'L' : 'R'), 'body', false);
          sideP.position.set(exS * (L * 0.5 - 0.002 + ex * 0.09), shellH * 0.5, backZ + sideDepth * 0.5);
          sideP.userData.isCoreBody = true;
          if (isCutSide) {
            sideP.material = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, transparent: true, opacity: 0.14, depthWrite: false });
          }

          // Large rounded vertical corner columns from Blender (`R = 44 mm`, 36-seg, 0.0 mm aligned to sideP!)
          var geoCorner = getGeo(chassis === 'H1' ? 'h1_corner_col' : 'h2_corner_col');
          if (geoCorner) {
            var cH = shellH;
            var col = addMesh(unitGroup, geoCorner, isCutSide ? sideP.material : mats.casingWhite, 'casing_corner_' + (exS < 0 ? 'L' : 'R'), 'body', true);
            col.scale.y = cH;
            col.rotation.y = exS > 0 ? -Math.PI * 0.5 : Math.PI;
            col.position.set(exS * (L * 0.5 - R_corn + ex * 0.09), cH * 0.5, upperFrontZ - R_corn + ex * 0.12);
            col.userData.isCoreBody = true;
          }
        }

        // Front Metallic Panel Group (slides forward in Exploded, opens piping half in Cutaway!)
        var frontGroup = new THREE.Group();
        frontGroup.name = 'FrontCasingPanel';
        frontGroup.position.set(0, 0, ex * 0.16);
        unitGroup.add(frontGroup);

        var flatW = L - 2 * R_corn;
        if (chassis === 'H1') {
          // Full-height smooth white front panel behind/around centered intake grille (`mdkh1_ref.png`)
          var h1FullH = shellH;
          var fpW = cutaway ? flatW * 0.42 : flatW;
          var fpX = cutaway ? (sideSign * flatW * 0.29) : 0;
          var upPanel = addMesh(frontGroup, new THREE.BoxGeometry(fpW, h1FullH, 0.004), mats.casingWhite, 'h1_front_upper', 'body', false);
          upPanel.position.set(fpX, h1FullH * 0.5, upperFrontZ - 0.002);
          upPanel.userData.isCoreBody = true;

          // Subtle horizontal top seam shadow under ABS bezel
          var seamFront = addMesh(frontGroup, new THREE.BoxGeometry(fpW, 0.002, 0.003), mats.seamLine, 'h1_top_seam', 'seam', false);
          seamFront.position.set(fpX, shellH - 0.001, upperFrontZ - 0.0005);

          // CENTERED lower protruding intake grille assembly (~58% width, 20% smooth white wings each side!)
          // Protrudes +11 mm forward so D = 211.00 mm exact!
          var grH = 0.205;
          var grFullW = L * 0.58;
          var grBoxW = cutaway ? Math.min(grFullW * 0.52, fpW - 0.04) : grFullW;
          var grBoxX = cutaway ? (fpX - sideSign * 0.02) : 0;
          var grY0 = 0.022;

          // Soft dark-grey intake cavity behind slats (#4A525E, not pitch black)
          var grBack = addMesh(frontGroup, new THREE.BoxGeometry(grBoxW - 0.024, grH - 0.024, 0.006), mats.grilleShadow, 'h1_grille_backing', 'grille', false);
          grBack.position.set(grBoxX, grY0 + grH * 0.5, upperFrontZ - 0.001);

          // Outer molded grille bezel (18 mm side posts, 18 mm center mullion -> +11 mm forward to frontZ)
          var bezelDepth = 0.014;
          var bezelZ = frontZ - bezelDepth * 0.5;
          var grTopBar = addMesh(frontGroup, new THREE.BoxGeometry(grBoxW, 0.014, bezelDepth), mats.casingWhite, 'h1_grille_top_bar', 'body', false);
          grTopBar.position.set(grBoxX, grY0 + grH - 0.007, bezelZ);
          grTopBar.userData.isCoreBody = true;
          var grBotBar = addMesh(frontGroup, new THREE.BoxGeometry(grBoxW, 0.014, bezelDepth), mats.casingWhite, 'h1_grille_bot_bar', 'body', false);
          grBotBar.position.set(grBoxX, grY0 + 0.007, bezelZ);
          grBotBar.userData.isCoreBody = true;
          for (var gb = -1; gb <= 1; gb += 2) {
            var sideBar = addMesh(frontGroup, new THREE.BoxGeometry(0.018, grH, bezelDepth), mats.casingWhite, gb < 0 ? 'h1_grille_frame_L' : 'h1_grille_frame_R', 'body', false);
            sideBar.position.set(grBoxX + gb * (grBoxW * 0.5 - 0.009), grY0 + grH * 0.5, bezelZ);
            sideBar.userData.isCoreBody = true;
          }
          if (!cutaway) {
            var midPost = addMesh(frontGroup, new THREE.BoxGeometry(0.018, grH - 0.016, bezelDepth), mats.casingWhite, 'h1_grille_frame_M', 'body', false);
            midPost.position.set(0, grY0 + grH * 0.5, bezelZ);
            midPost.userData.isCoreBody = true;
          }

          // 2 columns x 13 thick horizontal ABS slats (5.5 mm tall, ~3.2 mm shadow gap, nearly flat) matching `mdkh1_ref.png`!
          var colW = cutaway ? (grBoxW - 0.036) : ((grBoxW - 0.056) * 0.5);
          var nCols = cutaway ? 1 : 2;
          var slatGeo = new THREE.BoxGeometry(colW, 0.0055, 0.011);
          for (var gc = 0; gc < nCols; gc++) {
            var gx = cutaway ? grBoxX : ((gc === 0 ? -1 : 1) * (colW * 0.5 + 0.009));
            for (var gr = 0; gr < 13; gr++) {
              var gy = grY0 + 0.022 + gr * ((grH - 0.044) / 12);
              var slat = addMesh(frontGroup, slatGeo, mats.casingWhite, 'h1_grille_slat_' + gc + '_' + gr, 'grille', gc > 0 || gr > 0);
              slat.position.set(gx, gy, frontZ - 0.0058);
              slat.rotation.x = 0.06;
              slat.userData.isCoreBody = true;
            }
          }
        } else {
          // H2 Full Smooth Front Panel (`mdkh2_ref.png`) with subtle bottom intake recess under lip
          var h2BotY = 0.012;
          var h2H = shellH - h2BotY;
          var fp2W = cutaway ? flatW * 0.42 : flatW;
          var fp2X = cutaway ? (sideSign * flatW * 0.29) : 0;
          var h2Panel = addMesh(frontGroup, new THREE.BoxGeometry(fp2W, h2H, 0.005), mats.casingWhite, 'h2_front_smooth', 'body', false);
          h2Panel.position.set(fp2X, h2BotY + h2H * 0.5, frontZ - 0.0025);
          h2Panel.userData.isCoreBody = true;

          // Subtle horizontal top seam shadow under ABS bezel
          var seamH2 = addMesh(frontGroup, new THREE.BoxGeometry(fp2W, 0.002, 0.003), mats.seamLine, 'h2_top_seam', 'seam', false);
          seamH2.position.set(fp2X, shellH - 0.001, frontZ - 0.0016);

          // Subtle horizontal bottom lip fold
          var botLip = addMesh(frontGroup, new THREE.BoxGeometry(fp2W, 0.004, 0.028), mats.casingWhite, 'h2_bottom_lip', 'body', false);
          botLip.position.set(fp2X, h2BotY, frontZ - 0.014);
        }

        // Brand Emblem Plaque upper-left (hidden when left half is cutaway so it never floats!)
        var brandTex = makeBrandBadgeTexture(THREE, brandMode);
        if (brandTex && (!cutaway || cutSideSign > 0)) {
          var bMat = new THREE.MeshBasicMaterial({ map: brandTex, transparent: true });
          var bPlane = addMesh(frontGroup, new THREE.PlaneGeometry(0.088, 0.022), bMat, 'brand_emblem', 'brand', false);
          bPlane.position.set(-L * 0.5 + 0.095, H - 0.068, upperFrontZ + 0.0014);
        }

        // Top ABS Bezel Assembly (flush 0.0 mm with ±L/2 & R44 corner caps + center 5-blade louver)
        var topGroup = new THREE.Group();
        topGroup.name = 'TopABSBezel';
        topGroup.position.set(0, shellH + ex * 0.13, 0);
        unitGroup.add(topGroup);

        var topBezelD = mainD;
        var louverLen = L - 0.245;
        var sideCapW = (L - louverLen) * 0.5;
        var geoFlap = getGeo('top_flap_lid');
        var geoLouver = getGeo('louver_blade');

        for (var ts = -1; ts <= 1; ts += 2) {
          if (cutaway && ts === cutSideSign) continue;
          var rearSideD = mainD - R_corn;
          // Flush top shoulder out to exact ±L/2 and rear backZ
          var shoulder = addMesh(topGroup, new THREE.BoxGeometry(sideCapW, topBezelH, rearSideD), mats.absTop, 'top_shoulder_' + (ts < 0 ? 'L' : 'R'), 'top_abs', false);
          shoulder.position.set(ts * (L * 0.5 - sideCapW * 0.5), topBezelH * 0.5, backZ + rearSideD * 0.5);
          shoulder.userData.isCoreBody = true;

          // Flush rounded R44 top corner cap over casing_corner so 90° side profile has 0.0 mm step!
          var topCorn = addMesh(topGroup, new THREE.CylinderGeometry(R_corn, R_corn, topBezelH, 36), mats.absTop, 'top_corner_cap_' + (ts < 0 ? 'L' : 'R'), 'top_abs', false);
          topCorn.position.set(ts * (L * 0.5 - R_corn), topBezelH * 0.5, upperFrontZ - R_corn);
          topCorn.userData.isCoreBody = true;

          // Bridge box connecting rounded top cap to louver front rail
          var brW = Math.max(0.010, sideCapW - R_corn + 0.010);
          var topBridge = addMesh(topGroup, new THREE.BoxGeometry(brW, topBezelH, R_corn), mats.absTop, 'top_front_bridge_' + (ts < 0 ? 'L' : 'R'), 'top_abs', false);
          topBridge.position.set(ts * (louverLen * 0.5 + brW * 0.5 - 0.005), topBezelH * 0.5, upperFrontZ - R_corn * 0.5);
          topBridge.userData.isCoreBody = true;

          if (geoFlap) {
            var lid = addMesh(topGroup, geoFlap, mats.casingWhite, 'top_flap_lid_' + (ts < 0 ? 'L' : 'R'), 'top_abs', true);
            lid.scale.set(0.76, 0.85, 0.84);
            lid.position.set(ts * (L * 0.5 - sideCapW * 0.52), topBezelH - 0.0044, backZ + mainD * 0.48);
            lid.userData.isCoreBody = true;
          }
          // Vertical seam groove between side flap & center outlet louver
          var vSeam = addMesh(topGroup, new THREE.BoxGeometry(0.002, 0.006, mainD - 0.012), mats.seamLine, 'top_seam_' + (ts < 0 ? 'L' : 'R'), 'seam', false);
          vSeam.position.set(ts * (louverLen * 0.5 + 0.001), topBezelH - 0.002, backZ + mainD * 0.5);
        }

        // Center outlet tray frame (flush top Y = H)
        var trayW = cutaway ? louverLen * 0.44 : louverLen;
        var trayX = cutaway ? (sideSign * louverLen * 0.28) : 0;
        var fRail = addMesh(topGroup, new THREE.BoxGeometry(trayW, topBezelH, 0.026), mats.absTop, 'top_front_rail', 'top_abs', false);
        fRail.position.set(trayX, topBezelH * 0.5, upperFrontZ - 0.013);
        fRail.userData.isCoreBody = true;
        var bRail = addMesh(topGroup, new THREE.BoxGeometry(trayW, topBezelH, 0.026), mats.absTop, 'top_rear_rail', 'top_abs', false);
        bRail.position.set(trayX, topBezelH * 0.5, backZ + 0.013);
        bRail.userData.isCoreBody = true;
        // Deep dark recessed plenum box right below blades so louver slots pop crisply
        var cavity = addMesh(topGroup, new THREE.BoxGeometry(trayW - 0.006, 0.006, topBezelD - 0.056), mats.darkRecess, 'top_outlet_cavity', 'top_abs', false);
        cavity.position.set(trayX, 0.002, backZ + mainD * 0.5);

        // 5-blade Concave Louvers (`louver_blade` from Blender!)
        if (geoLouver) {
          for (var li = 0; li < 5; li++) {
            var lz = backZ + 0.036 + li * ((topBezelD - 0.072) / 4);
            var blade = addMesh(topGroup, geoLouver, mats.louverBladeMat, 'top_louver_blade_' + li, 'louver', true);
            blade.scale.set(trayW - 0.012, 1.0, 0.74);
            blade.position.set(trayX, topBezelH * 0.62 + ex * 0.045, lz);
            blade.rotation.x = -0.34;
            blade.userData.isLouver = true;
          }
        }
        // Crossbar ribs across outlet grille
        var nRibs = cutaway ? 2 : 5;
        for (var ri = 0; ri < nRibs; ri++) {
          var rx = trayX - trayW * 0.38 + (ri / Math.max(1, nRibs - 1)) * (trayW * 0.76);
          var rib = addMesh(topGroup, new THREE.BoxGeometry(0.007, 0.010, topBezelD - 0.054), mats.absTop, 'top_louver_rib_' + ri, 'louver', false);
          rib.position.set(rx, topBezelH * 0.38, backZ + mainD * 0.5);
        }

        // H2 Thick Rounded ABS Floor Feet (`Опора`, mdkh2_ref.png / Рисунок 5-3: 96x200x90mm FLUSH with ±A/2!)
        if (showOpora && chassis === 'H2') {
          var geoOpora = getGeo('opora_foot');
          if (geoOpora) {
            for (var ox = -1; ox <= 1; ox += 2) {
              var foot = addMesh(mountGroup, geoOpora, mats.oporaGrey, 'opora_foot_' + (ox < 0 ? 'L' : 'R'), 'opora', true);
              if (ox > 0) foot.scale.x = -1;
              foot.scale.z = D / 0.200;
              foot.position.set(ox * (L * 0.5 - 0.048), 0, 0.0);
              foot.userData.isOpora = true;
            }
          }
        }
      }

      // -----------------------------------------------------------
      // 8. ACTUATOR INTERNAL CABLE + KJR-29B THERMOSTAT + 220V POWER CABLE (`ebox` connected!)
      // -----------------------------------------------------------
      // 8a. Internal smooth CurvePath wire from 230V NC actuator through grommet straight to e-box terminal block
      if (trassaMeta.actCableAnchor) {
        var gromPos = new THREE.Vector3(portWallX, Math.min(yColdIn - 0.024, H - 0.065), zCold + 0.014);
        var actGrom = addMesh(unitGroup, new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 12), mats.darkRecess, 'tr_act_grommet', 'trassa_fitting', false);
        actGrom.rotation.z = Math.PI / 2;
        actGrom.position.copy(gromPos);
        var extCurve = new THREE.CatmullRomCurve3([
          trassaMeta.actCableAnchor,
          trassaMeta.actCableAnchor.clone().lerp(gromPos, 0.5).add(new THREE.Vector3(0, -0.010, 0.006)),
          gromPos
        ]);
        addMesh(unitGroup, new THREE.TubeGeometry(extCurve, 16, 0.0022, 8, false), mats.darkRecess, 'tr_act_cable_ext', 'trassa_fitting', false);

        var eTermUnit = new THREE.Vector3(eboxX, H * 0.36 - eboxH * 0.28, -0.014 + 0.032);
        var inZ = -D * 0.5 + 0.022;
        var inCurve = new THREE.CatmullRomCurve3([
          gromPos,
          new THREE.Vector3(portWallX + sideSign * 0.065, Math.min(yColdIn - 0.022, H - 0.060), inZ),
          new THREE.Vector3(0, Math.min(yColdIn - 0.022, H - 0.060), inZ),
          new THREE.Vector3(eboxX - sideSign * (eboxThick * 0.5 + 0.010), H * 0.36 - eboxH * 0.22, inZ),
          eTermUnit
        ]);
        addMesh(unitGroup, new THREE.TubeGeometry(inCurve, 28, 0.0022, 8, false), mats.darkRecess, 'tr_act_cable_in', 'ebox_inner', false);
      }

      // -----------------------------------------------------------
      // 9. MOUNTING TRANSFORM (Floor/Wall Vertical vs Ceiling Horizontal)
      // -----------------------------------------------------------
      if (mount === 'ceiling') {
        mountGroup.rotation.x = Math.PI * 0.5;
        mountGroup.position.set(0, D * 0.5 + (chassis === 'H1' ? 0.01 : 0.0), 0);
      }

      // 9b. WORLD-SPACE ELECTRICAL & CONTROLS (220V 3x1.5 Power Cable + KJR-29B Wall Thermostat — always upright!)
      function unitToWorld(vx, vy, vz) {
        if (mount === 'ceiling') {
          var offY = D * 0.5 + (chassis === 'H1' ? 0.01 : 0.0);
          return new THREE.Vector3(vx, offY - vz, oporaH + vy);
        }
        return new THREE.Vector3(vx, oporaH + vy, vz);
      }
      var eboxSideExitW = unitToWorld(eboxX + sideSign * (eboxThick * 0.5), H * 0.36 - 0.015, -0.014);
      var eboxBotExitW = unitToWorld(eboxX + sideSign * (eboxThick * 0.15), H * 0.36 - eboxH * 0.5, -0.005);

      if (showCtrl) {
        var ctrlGroup = new THREE.Group();
        ctrlGroup.name = 'WiredControllerGroup';
        var geoKjrBody = getGeo('kjr_body');
        var geoKjrScr = getGeo('kjr_screen');
        var wallExitX = sideSign * ((chassis === 'H3' ? chW : L) * 0.5);
        var ctrlX = wallExitX + sideSign * 0.23;
        var wallFrontW = showTrassa ? (-D * 0.5 - 0.110) : (-D * 0.5 - 0.015);
        var slabBotY_c = D + 0.131;
        var ctrlWallZ_c = -0.020;
        var ctrlY = (mount === 'ceiling') ? (slabBotY_c * 0.48) : Math.max(0.32, oporaH + H * 0.58);
        var ctrlZ = (mount === 'ceiling') ? (ctrlWallZ_c + 0.021) : (wallFrontW + 0.010);

        ctrlGroup.position.set(ctrlX, ctrlY, ctrlZ);
        if (geoKjrBody) {
          var kBdy = addMesh(ctrlGroup, geoKjrBody, mats.casingWhite, 'kjr_controller_body', 'controller', true);
          trassaMeta.calloutTargets[7] = kBdy;
        }
        if (geoKjrScr) {
          var kTex = makeKjrTexture(THREE, brandMode, opts.tempC || 22, opts.speed || 'H');
          var kMat = kTex ? new THREE.MeshBasicMaterial({ map: kTex }) : mats.darkRecess;
          addMesh(ctrlGroup, geoKjrScr, kMat, 'kjr_controller_screen', 'controller', true);
        }
        // Full-height floor-to-ceiling mounting wall column (`0.0 mm` flush to ceiling slab underside!)
        if (mount === 'ceiling') {
          var cwH = slabBotY_c;
          var ctrlWall = addMesh(root, new THREE.BoxGeometry(0.30, cwH, 0.024), mats.archWall, 'room_ctrl_wall', 'trassa_env', false);
          ctrlWall.position.set(ctrlX, cwH * 0.5, ctrlWallZ_c);
          ctrlWall.userData.isTrassaEnv = true;
        }
        var pCtrlWire = new THREE.Vector3(ctrlX, ctrlY, ctrlZ - 0.004);
        var kjrGrom = addMesh(root, new THREE.CylinderGeometry(0.0065, 0.0065, 0.007, 12), mats.darkRecess, 'kjr_wall_grommet', 'controller', false);
        kjrGrom.rotation.z = Math.PI / 2;
        kjrGrom.position.copy(eboxSideExitW);
        var kjrCurve = (mount === 'ceiling')
          ? new THREE.CatmullRomCurve3([
              eboxSideExitW,
              new THREE.Vector3(eboxSideExitW.x + sideSign * 0.055, slabBotY_c - 0.018, eboxSideExitW.z),
              new THREE.Vector3(ctrlX, slabBotY_c - 0.018, ctrlZ - 0.003),
              pCtrlWire
            ])
          : new THREE.CatmullRomCurve3([
              eboxSideExitW,
              new THREE.Vector3(eboxSideExitW.x + sideSign * 0.045, eboxSideExitW.y, ctrlZ - 0.003),
              new THREE.Vector3(ctrlX, eboxSideExitW.y * 0.55 + ctrlY * 0.45, ctrlZ - 0.003),
              pCtrlWire
            ]);
        addMesh(root, new THREE.TubeGeometry(kjrCurve, 28, 0.0028, 8, false), mats.voluteDark, 'kjr_signal_wire', 'controller', false);
        // Surface cable-duct clips along wall (`trassa_env`)
        [0.42, 0.72].forEach(function (tClip, ci) {
          var chPos = kjrCurve.getPoint(tClip);
          addMesh(root, new THREE.BoxGeometry(0.014, 0.018, 0.008), mats.archPlinth, 'kjr_cable_channel_' + ci, 'trassa_env', false).position.copy(chPos);
        });
        root.add(ctrlGroup);
      }

      // 8) 220V (3x1.5 mm2) Power Supply Cable + Wall/Ceiling IP44 Junction Box -> ebox
      if (showTrassa) {
        var pwrGroup = new THREE.Group();
        pwrGroup.name = 'PowerSupplyGroup';
        root.add(pwrGroup);
        var pwrGrom = addMesh(pwrGroup, new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12), mats.darkRecess, 'pwr_ebox_grommet', 'controller', false);
        pwrGrom.position.copy(eboxBotExitW);

        var pBoxPos, jBox, jLid;
        if (mount === 'ceiling') {
          var slabBotY = D + 0.131;
          pBoxPos = new THREE.Vector3(eboxBotExitW.x + sideSign * 0.095, slabBotY - 0.013, eboxBotExitW.z);
          jBox = addMesh(pwrGroup, new THREE.BoxGeometry(0.056, 0.026, 0.056), mats.absTop, 'pwr_junction_box', 'controller', false);
          jBox.position.copy(pBoxPos);
          jLid = addMesh(pwrGroup, new THREE.BoxGeometry(0.048, 0.004, 0.048), mats.casingWhite, 'pwr_junction_cover', 'controller', false);
          jLid.position.copy(pBoxPos).add(new THREE.Vector3(0, -0.013, 0));
        } else {
          var wallFrontP = -D * 0.5 - 0.110;
          pBoxPos = new THREE.Vector3(eboxBotExitW.x + sideSign * 0.115, Math.max(0.115, eboxBotExitW.y - 0.085), wallFrontP + 0.013);
          jBox = addMesh(pwrGroup, new THREE.BoxGeometry(0.056, 0.056, 0.026), mats.absTop, 'pwr_junction_box', 'controller', false);
          jBox.position.copy(pBoxPos);
          jLid = addMesh(pwrGroup, new THREE.BoxGeometry(0.048, 0.048, 0.004), mats.casingWhite, 'pwr_junction_cover', 'controller', false);
          jLid.position.copy(pBoxPos).add(new THREE.Vector3(0, 0, 0.013));
        }
        trassaMeta.calloutTargets[8] = jBox;
        var pwrCurve = new THREE.CatmullRomCurve3([
          eboxBotExitW,
          eboxBotExitW.clone().lerp(pBoxPos, 0.45).add(new THREE.Vector3(0, mount === 'ceiling' ? -0.015 : -0.028, 0.018)),
          pBoxPos
        ]);
        addMesh(pwrGroup, new THREE.TubeGeometry(pwrCurve, 24, 0.0038, 10, false), mats.darkRecess, 'pwr_supply_cable', 'controller', false);
      }

      // Fallbacks for callouts [1..10]
      if (!trassaMeta.calloutTargets[9]) trassaMeta.calloutTargets[9] = root.getObjectByName('drain_cap_epdm') || root.getObjectByName('drain_stub_185');
      if (!trassaMeta.calloutTargets[10]) trassaMeta.calloutTargets[10] = root.getObjectByName('coil_air_vent') || root.getObjectByName('coil_cold_header');

      // Pre-compute accurate engineering metadata on root
      root.userData.model = model;
      root.userData.fanQty = fanQty;
      root.userData.motorQty = 1;
      root.userData.rows = rows;
      root.userData.pipes = pipes;
      root.userData.eboxThicknessMm = isDC ? 71 : 39;
      root.userData.portCount = pipes === 4 ? 4 : 2;

      return {
        root: root,
        wheels: wheels,
        animate: function (dt, speed) {
          var mult = speed === 'L' ? 7.0 : (speed === 'M' ? 11.0 : 16.0);
          for (var i = 0; i < wheels.length; i++) {
            wheels[i].rotation.x -= dt * mult;
          }
        },
        getCoreBBoxMm: function () {
          root.updateMatrixWorld(true);
          var box = new THREE.Box3();
          root.traverse(function (n) {
            if (n.isMesh && n.userData && n.userData.isCoreBody) {
              box.expandByObject(n);
            }
          });
          var sz = new THREE.Vector3();
          box.getSize(sz);
          return { L: sz.x * 1000, H: sz.y * 1000, D: sz.z * 1000 };
        },
        getFlangeWidthMm: function () {
          root.updateMatrixWorld(true);
          var box = new THREE.Box3();
          var any = false;
          root.traverse(function (n) {
            if (n.isMesh && n.userData && n.userData.isFlange) {
              box.expandByObject(n);
              any = true;
            }
          });
          if (!any) return null;
          var sz = new THREE.Vector3();
          box.getSize(sz);
          return sz.x * 1000;
        },
        getCallouts: function () {
          root.updateMatrixWorld(true);
          var titles = {
            1: '45° Latun Y-filtr (filtr-gryazevik)',
            2: 'HERZ TS-90-V + G 3/4" amerikanka (T1)',
            3: '230V NC Elektrotermik privod + ebox kabeli',
            4: 'HERZ RL-5 balans/servis klapani + amerikanka (T2)',
            5: 'Latun troynik + Tik Avto-vozduxootvodchik',
            6: 'EPDM rezinali po\'lat xomutlar + Xrom rozetkalar',
            7: 'KJR-29B Elektron termostat (Isitish) + kabel',
            8: '220V (3×1.5 mm²) quvvat kabeli + klemnik quti',
            9: 'Mexanik tayanch (Opora/Shpilka) + EPDM drenaj zaglushkasi',
            10: 'Mis-alyuminiy kalorifer R3/R4 + Mayevskiy & Sliv'
          };
          var out = [];
          for (var n = 1; n <= 10; n++) {
            var obj = trassaMeta.calloutTargets[n];
            if (!obj) continue;
            var bb = new THREE.Box3().setFromObject(obj);
            if (bb.isEmpty()) continue;
            var wp = new THREE.Vector3();
            bb.getCenter(wp);
            out.push({ n: n, title: titles[n], pos: [wp.x, wp.y, wp.z] });
          }
          return out;
        },
        dispose: function () {
          disposeObject(root);
        }
      };
    }

    return {
      createModel: build,
      disposeObject: disposeObject,
      getBundleInfo: function () {
        if (!bundle || !bundle.meshes) return null;
        var names = Object.keys(bundle.meshes);
        var totTris = names.reduce(function (s, k) { return s + (bundle.meshes[k].tris || 0); }, 0);
        return { count: names.length, totalTris: totTris, names: names };
      }
    };
  }

  return { create: create };
});
