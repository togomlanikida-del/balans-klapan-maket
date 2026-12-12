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
    // Set temp readout
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 46px monospace';
    ctx.fillText((tempC || 22).toFixed(1), 138, 86);
    ctx.font = '700 15px sans-serif';
    ctx.fillText('COOL', 48, 72);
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
      var showValve = !!opts.showValve || showTrassa;
      var showCtrl = !!opts.showController;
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

      // Always 2 cold ports (G3/4" external or Rc3/4" internal) + feeder tubes from coldHdr
      placePort(coldGeo, 'port_cold_in', yColdIn, zCold, mats.pipeCold, 0.0132);
      placePort(coldGeo, 'port_cold_out', yColdOut, zCold, mats.pipeCold, 0.0132);
      connectHeaderToPort(hdrToUnit(hdrX, hdrOffY - hdrLen * 0.28, -0.006), new THREE.Vector3(portX, yColdIn, zCold), 0.0064, mats.copper, 'cold_in');
      connectHeaderToPort(hdrToUnit(hdrX, hdrOffY + hdrLen * 0.28, -0.006), new THREE.Vector3(portX, yColdOut, zCold), 0.0064, mats.copper, 'cold_out');

      // 4-pipe adds 2 hot ports (Rc1/2" internal) + feeder tubes from hotHdr -> total 4 water ports!
      if (pipes === 4) {
        placePort(hotGeo, 'port_hot_in', yHotIn, zHot, mats.pipeHot, 0.0116);
        placePort(hotGeo, 'port_hot_out', yHotOut, zHot, mats.pipeHot, 0.0116);
        connectHeaderToPort(hdrToUnit(hdrX, hdrOffY - hdrLen * 0.16, 0.022), new THREE.Vector3(portX, yHotIn, zHot), 0.0048, mats.pipeHot, 'hot_in');
        connectHeaderToPort(hdrToUnit(hdrX, hdrOffY + hdrLen * 0.26, 0.022), new THREE.Vector3(portX, yHotOut, zHot), 0.0048, mats.pipeHot, 'hot_out');
      }

      // Optional 3-Way Mixing Valve Assembly (Midea P.3 1.2 No1 & P.14 Fig 5-16: Single Nakidnoy Nut -> Brazed Copper Kit -> Forged Valve + Upright/Side Cylindrical Actuator + Bolted/Plumbed Aux Drain Pan!)
      var is4pKit = pipes === 4;
      var kitX = portX - sideSign * (is4pKit ? 0.078 : 0.072);
      var kitTubeEndX = portX - sideSign * (is4pKit ? 0.053 : 0.040);
      if (showValve) {
        var geoVBody = getGeo('valve_3way_brass');
        var geoVTee = getGeo('valve_tee_brass');
        var geoVAct = getGeo('valve_actuator');
        var geoVCol = getGeo('valve_actuator_collar');
        var geoVCap = getGeo('valve_actuator_cap');
        var geoNut = getGeo('union_nut_brass');
        var geoAuxPan = getGeo('aux_drain_pan');
        var eboxTermX = sideSign * (chW * 0.5 + 0.005);
        var eboxCenterX = sideSign * (chW * 0.5 + eboxThick * 0.5 + ex * 0.08);

        function addValveSet(yInPos, yOutPos, zPos, tag, isHotSet) {
          var vGrp = new THREE.Group();
          vGrp.name = 'Valve3Way_' + tag;
          vGrp.position.set(kitX, yInPos, zPos);

          var rCu = isHotSet ? 0.0060 : 0.0072;
          var dyOut = yOutPos - yInPos;
          var socketInX = sideSign * 0.019; // terminates cleanly inside brass collar (0.010..0.024 -> 0 pipe piercing!)
          var nutCenterX = (portX - sideSign * (is4pKit ? 0.0470 : 0.035)) - kitX;
          var nutEndX = kitTubeEndX - kitX;

          // 1. Clean single Brass Nakidnoy Coupling Nuts on fancoil ports (0 overlap & 0 coplanar Z-fighting on G3/4" & Rc3/4"/Rc1/2"!)
          if (geoNut) {
            [0, dyOut].forEach(function (ny, ni) {
              if (is4pKit) {
                var nipR = isHotSet ? 0.0072 : 0.0094;
                var nipP0 = new THREE.Vector3((portX - sideSign * 0.028) - kitX, ny, 0);
                var nipP1 = new THREE.Vector3((portX - sideSign * 0.042) - kitX, ny, 0);
                addPipeSeg(vGrp, nipP0, nipP1, nipR, mats.brass, 'valve_rc_nipple_' + tag + '_' + ni, 'valve');
              }
              var nut = addMesh(vGrp, geoNut, mats.brass, 'valve_union_nut_' + tag + '_' + ni, 'valve', true);
              nut.position.set(nutCenterX, ny, 0);
              if (sideSign < 0) nut.rotation.y = Math.PI;
              if (isHotSet) nut.scale.set(0.90, 0.85, 0.85);
            });
          }

          // 2. Horizontal Brazed Copper Pipes (`valve_link_*` & `valve_ret_link_*`) terminating INSIDE collars (0 Z-fighting!)
          addPipeSeg(vGrp, new THREE.Vector3(nutEndX, 0, 0), new THREE.Vector3(socketInX, 0, 0), rCu, mats.copper, 'valve_link_' + tag, 'valve');
          addPipeSeg(vGrp, new THREE.Vector3(nutEndX, dyOut, 0), new THREE.Vector3(socketInX, dyOut, 0), rCu, mats.copper, 'valve_ret_link_' + tag, 'valve');

          // 3. Compact Forged Brass 3-Way Valve + Vertical Copper Bypass -> Brazed Brass T-Tee
          // CRITICAL HVAC RULE: In ceiling mode (`mount === 'ceiling'`), NEVER point electrical actuator DOWN (-Y_room)!
          // Point actuator STRAIGHT UP (`-Z_unit = +Y_room`) via Rx(-90)*Ry(180), keeping bypass +Y_unit into valve_tee!
          var isCeilMnt = mount === 'ceiling';
          if (geoVBody) {
            var vbMesh = addMesh(vGrp, geoVBody, mats.brass, 'valve_body_' + tag, 'valve', true);
            if (isCeilMnt) vbMesh.rotation.set(-Math.PI * 0.5, Math.PI, 0, 'XYZ');
            else vbMesh.rotation.x = Math.PI * 0.5;
          }
          if (geoVTee) {
            var rTee = addMesh(vGrp, geoVTee, mats.brass, 'valve_tee_' + tag, 'valve', true);
            rTee.position.set(0, dyOut, 0);
          }
          addPipeSeg(vGrp, new THREE.Vector3(0, 0.018, 0), new THREE.Vector3(0, dyOut - 0.017, 0), rCu * 0.86, mats.copper, 'valve_bypass_riser_' + tag, 'valve');

          // 4. Factory Copper Stub Tails exiting -X (`AB` inlet & return outlet, stopped cleanly inside -X brass collar -> swept elbow)
          var stubEnd = -sideSign * 0.025;
          var stubStart = -sideSign * 0.019;
          addPipeSeg(vGrp, new THREE.Vector3(stubStart, 0, 0), new THREE.Vector3(stubEnd, 0, 0), rCu, mats.copper, 'valve_stub_in_' + tag, 'valve');
          addPipeSeg(vGrp, new THREE.Vector3(stubStart, dyOut, 0), new THREE.Vector3(stubEnd, dyOut, 0), rCu, mats.copper, 'valve_stub_out_' + tag, 'valve');

          // 5. Real Cylindrical Domed Thermo-Electric Servo Actuator (`M30x1.5` chrome collar + matte white cylinder + blue cap)
          if (geoVAct) {
            var act = addMesh(vGrp, geoVAct, mats.actuatorWhite, 'valve_act_' + tag, 'valve', true);
            if (isCeilMnt) {
              act.rotation.set(-Math.PI * 0.5, sideSign < 0 ? Math.PI : 0, 0, 'XYZ');
            } else {
              if (sideSign < 0) act.rotation.set(Math.PI * 0.5, Math.PI, 0, 'XYZ');
              else act.rotation.x = Math.PI * 0.5;
            }
          }
          if (geoVCol) {
            var actCol = addMesh(vGrp, geoVCol, mats.chromeRing, 'valve_act_collar_' + tag, 'valve', true);
            actCol.rotation.x = isCeilMnt ? (-Math.PI * 0.5) : (Math.PI * 0.5);
          }
          if (geoVCap) {
            var actCap = addMesh(vGrp, geoVCap, mats.actuatorBlue, 'valve_act_cap_' + tag, 'valve', true);
            actCap.rotation.x = isCeilMnt ? (-Math.PI * 0.5) : (Math.PI * 0.5);
          }

          // 6. Continuous Smooth Curved Control Cable: Actuator Gland -> Slack Loop -> PortWall Grommet -> ElectricBoxGroup!
          var zActSign = isCeilMnt ? -1 : 1;
          var yCabOff = isCeilMnt ? 0.016 : -0.014;
          var glandLocal = new THREE.Vector3(sideSign * 0.022, 0, zActSign * 0.052);
          var gromLocal = new THREE.Vector3(portX - kitX, yCabOff, zActSign * 0.024);
          var gromMesh = addMesh(vGrp, new THREE.CylinderGeometry(0.0046, 0.0046, 0.006, 12), mats.darkRecess, 'valve_grommet_' + tag, 'valve', false);
          gromMesh.rotation.z = Math.PI / 2;
          gromMesh.position.copy(gromLocal);

          var extCurve = new THREE.CatmullRomCurve3([
            glandLocal,
            new THREE.Vector3(sideSign * 0.036, isCeilMnt ? 0.014 : -0.014, zActSign * 0.044),
            new THREE.Vector3((sideSign * 0.036 + gromLocal.x) * 0.5, isCeilMnt ? 0.020 : -0.020, zActSign * 0.032),
            gromLocal
          ]);
          addMesh(vGrp, new THREE.TubeGeometry(extCurve, 18, 0.0020, 8, false), mats.darkRecess, 'valve_cable_ext_' + tag, 'valve', false);

          // Internal harness strictly bounded inside chassis interior (`CurvePath` = zero spline overshoot -> never pokes above roof!)
          var zInSafe = (-0.012) - zPos; // unit interior Z = -12 mm (88 mm clear inside BOTH front & rear skins!)
          var yInRun = (H * 0.32) - yInPos;
          var midIn0 = new THREE.Vector3(gromLocal.x + sideSign * 0.032, gromLocal.y, zInSafe);
          var eboxEntryPt = new THREE.Vector3(eboxTermX - kitX, yInRun, zInSafe);
          var eboxTermTarget = new THREE.Vector3(eboxCenterX - kitX, (H * 0.36 - 0.058) - yInPos, 0.018 - zPos);
          var midIn1 = new THREE.Vector3(gromLocal.x + sideSign * 0.032, yInRun, zInSafe);
          var entryPath = new THREE.LineCurve3(gromLocal, midIn0);
          addMesh(vGrp, new THREE.TubeGeometry(entryPath, 8, 0.0020, 8, false), mats.darkRecess, 'valve_cable_entry_' + tag, 'valve', false);
          var inPath = new THREE.CurvePath();
          inPath.add(new THREE.LineCurve3(midIn0, midIn1));
          inPath.add(new THREE.LineCurve3(midIn1, eboxEntryPt));
          inPath.add(new THREE.LineCurve3(eboxEntryPt, eboxTermTarget));
          addMesh(vGrp, new THREE.TubeGeometry(inPath, 24, 0.0020, 8, false), mats.darkRecess, 'valve_cable_in_' + tag, 'valve', false);

          portsGroup.add(vGrp);
        }
        addValveSet(yColdIn, yColdOut, zCold, 'cold', false);
        if (pipes === 4) addValveSet(yHotIn, yHotOut, zHot, 'hot', true);

        // 7. Auxiliary Condensate Drain Pan (`Midea 1.2 No3` & `Fig. 5-16`) — RIGIDLY BOLTED via L-brackets to `portWallX` + Plumbed to Main Drain!
        var auxPanX = portWallX - sideSign * 0.052;
        var auxPanYFloor = Math.max(0.088, yColdIn - 0.138);
        var auxPanZFloor = -D * 0.5 + 0.086;
        var auxPanYCeil = yColdIn - 0.004;
        var auxPanZCeil = D * 0.5 - 0.004;
        if (geoAuxPan) {
          var auxPan = addMesh(portsGroup, geoAuxPan, mats.puFoam, 'aux_drain_pan', 'drain_pan', true);
          if (mount === 'ceiling') {
            auxPan.rotation.x = -Math.PI * 0.5;
            auxPan.position.set(auxPanX, auxPanYCeil, auxPanZCeil);
            // Solid galvanized mounting L-brackets bolting ceiling pan flush onto unit inner/H3 side chassis (`0.0 mm` gap across H1/H2/H3!)
            [-0.032, 0.032].forEach(function (dyB, bi) {
              var brk = addMesh(portsGroup, new THREE.BoxGeometry(0.060, 0.020, 0.004), mats.galvanized, 'aux_pan_bracket_' + bi, 'drain_pan', false);
              brk.position.set(portWallX - sideSign * 0.026, auxPanYCeil + dyB, D * 0.5 - 0.002);
              var brkV = addMesh(portsGroup, new THREE.BoxGeometry(0.004, 0.020, 0.044), mats.galvanized, 'aux_pan_bracket_v_' + bi, 'drain_pan', false);
              brkV.position.set(portWallX + sideSign * 0.001, auxPanYCeil + dyB, D * 0.5 - 0.022);
            });
          } else {
            auxPan.position.set(auxPanX, auxPanYFloor, auxPanZFloor);
            [-0.032, 0.032].forEach(function (dzB, bi) {
              var brkF = addMesh(portsGroup, new THREE.BoxGeometry(0.060, 0.004, 0.020), mats.galvanized, 'aux_pan_bracket_' + bi, 'drain_pan', false);
              brkF.position.set(portWallX - sideSign * 0.026, auxPanYFloor + 0.001, auxPanZFloor + dzB);
            });
          }
        }
      }

      // -----------------------------------------------------------
      // 5b. ILOVADA TRASSA ULANISHI (`showTrassa`: 0-kesishish, 0-teshish, 0-sharovoy kran, 0-dumaloq shar: Swept 90° Elbows + Amerikanka + Drenaj T-Tee)
      // -----------------------------------------------------------
      if (showTrassa) {
        var trassaGrp = new THREE.Group();
        trassaGrp.name = 'IlovaTrassaGroup';
        unitGroup.add(trassaGrp);

        var geoUnion = getGeo('union_brass');
        var geoElbow90 = getGeo('elbow_90_pipe');
        var xSocket = showValve ? (kitX - sideSign * 0.024) : (portX - sideSign * 0.036);
        var xTurnOut = portWallX - sideSign * 0.111; // 4.4 mm clear of casing_side_* inner wall (0.124)!
        var baseOuterOff = (chassis === 'H3') ? 0.138 : 0.0;
        var zRear = -D * 0.5 - 0.032; // exits cleanly out OPEN rear -Z of 128mm H1/H2 bay (zero side panel piercing!)
        var zWallSurf = -D * 0.5 - 0.115; // finished wall (floor) or slab underside (ceiling)
        var xMainFar = -sideSign * (L * 0.5 + baseOuterOff + 0.56);
        var xDrainWall = -sideSign * (L * 0.5 + baseOuterOff + 0.62);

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

        var trLines = [
          {
            tag: 'cold_in', yPort: yColdIn, zPort: zCold,
            pipeMat: pipes === 4 ? mats.pipeCold2 : mats.pipeHot,
            xOff: baseOuterOff + 0.155, mainY: -oporaH + 0.052, ceilY: 0.075
          },
          {
            tag: 'cold_out', yPort: yColdOut, zPort: zCold,
            pipeMat: pipes === 4 ? mats.pipeCold : mats.pipeCold2,
            xOff: baseOuterOff + 0.200, mainY: -oporaH + 0.098, ceilY: 0.135
          }
        ];
        if (pipes === 4) {
          trLines.push(
            {
              tag: 'hot_in', yPort: yHotIn, zPort: zHot, pipeMat: mats.pipeHot,
              xOff: baseOuterOff + 0.245, mainY: -oporaH + 0.144, ceilY: 0.195
            },
            {
              tag: 'hot_out', yPort: yHotOut, zPort: zHot, pipeMat: mats.pipeHot2,
              xOff: baseOuterOff + 0.290, mainY: -oporaH + 0.190, ceilY: 0.255
            }
          );
        }

        var trimBend = 0.0095; // lands inside elbow_90_pipe (R_b=11mm) collars -> zero gap & zero poking end!
        trLines.forEach(function (ln) {
          var rTr = 0.0086;
          var p0 = new THREE.Vector3(xSocket, ln.yPort, ln.zPort);
          var pTurn = new THREE.Vector3(xTurnOut, ln.yPort, ln.zPort);
          var pRear = new THREE.Vector3(xTurnOut, ln.yPort, zRear);

          // Pre-turn stub + Swept Brass/Copper 90° Elbow (`tr_elbow_a`: ZERO protruding sphere ball!)
          addTrimmedPipe(trassaGrp, p0, pTurn, 0, trimBend, rTr, mats.copper, 'tr_pre_' + ln.tag, 'trassa_pipe');
          placeSweptElbow(trassaGrp, p0, pTurn, pRear, showValve ? mats.brass : mats.copper, 'tr_elbow_a_' + ln.tag, 'trassa_pipe', 0.94);

          // Straight -Z exit through open rear of H1/H2 128 mm bay -> Swept 90° Elbow (`tr_elbow_b`)
          addTrimmedPipe(trassaGrp, pTurn, pRear, trimBend, trimBend, rTr, ln.pipeMat, 'tr_rear_' + ln.tag, 'trassa_pipe');

          var xUnion = -sideSign * (L * 0.5 + baseOuterOff + 0.056);
          var xCol = -sideSign * (L * 0.5 + ln.xOff);
          var pCol = new THREE.Vector3(xCol, ln.yPort, zRear);
          placeSweptElbow(trassaGrp, pTurn, pRear, pCol, ln.pipeMat, 'tr_elbow_b_' + ln.tag, 'trassa_pipe', 0.96);
          addTrimmedPipe(trassaGrp, pRear, pCol, trimBend, trimBend, rTr, ln.pipeMat, 'tr_horiz_' + ln.tag, 'trassa_pipe');

          if (geoUnion) {
            var un = addMesh(trassaGrp, geoUnion, mats.brass, 'tr_union_' + ln.tag, 'trassa_fitting', true);
            un.position.set(xUnion, ln.yPort, zRear);
            if (sideSign < 0) un.rotation.y = Math.PI;
            un.userData.isTrassaPipe = true;
          }

          if (mount === 'ceiling') {
            var pCeilKnee = new THREE.Vector3(xCol, ln.ceilY, zRear);
            var pMainEnd = new THREE.Vector3(xMainFar, ln.ceilY, zRear);
            var pCeilEntry = new THREE.Vector3(xMainFar, ln.ceilY, zWallSurf);
            placeSweptElbow(trassaGrp, pRear, pCol, pCeilKnee, ln.pipeMat, 'tr_elbow_c_' + ln.tag, 'trassa_pipe', 0.96);
            addTrimmedPipe(trassaGrp, pCol, pCeilKnee, trimBend, trimBend, rTr, ln.pipeMat, 'tr_riser_' + ln.tag, 'trassa_pipe');
            placeSweptElbow(trassaGrp, pCol, pCeilKnee, pMainEnd, ln.pipeMat, 'tr_elbow_d_' + ln.tag, 'trassa_pipe', 1.06);
            addTrimmedPipe(trassaGrp, pCeilKnee, pMainEnd, trimBend, trimBend, rTr * 1.15, ln.pipeMat, 'tr_main_' + ln.tag, 'trassa_pipe');
            placeSweptElbow(trassaGrp, pCeilKnee, pMainEnd, pCeilEntry, ln.pipeMat, 'tr_elbow_e_' + ln.tag, 'trassa_pipe', 1.06);
            addTrimmedPipe(trassaGrp, pMainEnd, pCeilEntry, trimBend, 0, rTr * 1.15, ln.pipeMat, 'tr_slab_in_' + ln.tag, 'trassa_pipe');

            var rosC = addMesh(trassaGrp, new THREE.CylinderGeometry(0.017, 0.017, 0.008, 16), mats.chromeRing, 'tr_rosette_' + ln.tag, 'trassa_env', false);
            rosC.rotation.x = Math.PI / 2;
            rosC.position.set(xMainFar, ln.ceilY, zWallSurf + 0.004);
            [0.34, 0.72].forEach(function (tSup, ci) {
              var cx = xCol + (xMainFar - xCol) * tSup;
              var clm = addMesh(trassaGrp, new THREE.CylinderGeometry(0.013, 0.013, 0.008, 12), mats.chromeRing, 'tr_clamp_' + ln.tag + '_' + ci, 'trassa_env', false);
              clm.rotation.z = Math.PI / 2;
              clm.position.set(cx, ln.ceilY, zRear);
              addPipeSeg(trassaGrp, new THREE.Vector3(cx, ln.ceilY, zRear), new THREE.Vector3(cx, ln.ceilY, zWallSurf), 0.004, mats.galvanized, 'tr_hanger_' + ln.tag + '_' + ci, 'trassa_env');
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

            var ros = addMesh(trassaGrp, new THREE.CylinderGeometry(0.017, 0.017, 0.008, 16), mats.chromeRing, 'tr_rosette_' + ln.tag, 'trassa_env', false);
            ros.rotation.x = Math.PI / 2;
            ros.position.set(xMainFar, ln.mainY, zWallSurf + 0.004);
            [0.34, 0.72].forEach(function (tSup, ci) {
              var cx = xCol + (xMainFar - xCol) * tSup;
              addPipeSeg(trassaGrp, new THREE.Vector3(cx, ln.mainY, zRear), new THREE.Vector3(cx, ln.mainY, zWallSurf), 0.004, mats.galvanized, 'tr_wallclip_' + ln.tag + '_' + ci, 'trassa_env');
            });
          }
        });

        // Continuous Ø18.5 mm Condensate Drain Line (100% Coaxial EPDM Cuff + Clamp on `drain_stub_185` tip, 0 side piercing, STRICT gravity-only `ΔY_world <= 0`)
        var xStubTip = portWallX - sideSign * 0.046;
        var cuffC = new THREE.CylinderGeometry(0.0118, 0.0118, 0.036, 20);
        var cuffM = addMesh(trassaGrp, cuffC, mats.darkRecess, 'tr_drain_cuff', 'trassa_pipe', false);
        cuffM.rotation.z = Math.PI / 2;
        cuffM.position.set(portWallX - sideSign * 0.038, drainWorldY, drainWorldZ); // exact 0.0 mm coaxial on stub centerline!
        var clampM = addMesh(trassaGrp, new THREE.CylinderGeometry(0.0126, 0.0126, 0.007, 20), mats.chromeRing, 'tr_drain_clamp', 'trassa_pipe', false);
        clampM.rotation.z = Math.PI / 2;
        clampM.position.set(portWallX - sideSign * 0.033, drainWorldY, drainWorldZ);

        var pD0 = new THREE.Vector3(xStubTip, drainWorldY, drainWorldZ);
        var zDrainRear = -D * 0.5 - 0.072; // 40 mm behind water mains (`-0.032`) in floor mode!

        if (mount === 'ceiling') {
          var xDrainTurnC = portWallX - sideSign * 0.107; // strictly outside aux_drain_pan (0.095) & inside H1/H2 side casing (0.124)!
          var zDrainLow = D * 0.5 + 0.056; // 56 mm below unit underside (below BOTH drain pans!)
          var zDrainWallEntry = zDrainLow + 0.012; // ~2% continuous gravity drop (-Y_world = +Z_unit) to side drain wall!
          var pD1 = new THREE.Vector3(xDrainTurnC, drainWorldY, drainWorldZ + 0.001);
          var pD2cDrop = new THREE.Vector3(xDrainTurnC, drainWorldY, zDrainLow);
          var pD3c = new THREE.Vector3(xDrainWall, drainWorldY, zDrainWallEntry);

          addTrimmedPipe(trassaGrp, pD0, pD1, 0, trimBend, 0.00925, mats.drainPipe, 'tr_drain_stub_pipe', 'trassa_pipe');
          placeSweptElbow(trassaGrp, pD0, pD1, pD2cDrop, mats.drainPipe, 'tr_drain_elbow', 'trassa_pipe', 1.0);
          addTrimmedPipe(trassaGrp, pD1, pD2cDrop, trimBend, trimBend, 0.00925, mats.drainPipe, 'tr_drain_drop_c', 'trassa_pipe');
          placeSweptElbow(trassaGrp, pD1, pD2cDrop, pD3c, mats.drainPipe, 'tr_drain_elbow0', 'trassa_pipe', 1.0);
          addTrimmedPipe(trassaGrp, pD2cDrop, pD3c, trimBend, -0.010, 0.00925, mats.drainPipe, 'tr_drain_slope', 'trassa_pipe');

          var rosDc = addMesh(trassaGrp, new THREE.CylinderGeometry(0.019, 0.019, 0.014, 16), mats.chromeRing, 'tr_drain_rosette', 'trassa_env', false);
          rosDc.rotation.z = Math.PI / 2;
          rosDc.position.set(xDrainWall + sideSign * 0.017, drainWorldY, zDrainWallEntry);

          if (showValve && geoAuxPan) {
            // Ceiling aux_drain_pan spigot drops DOWN first below pan, then slopes DOWN into T-tee on `tr_drain_drop_c` (`ΔY_w <= 0` strictly!)
            var cAuxSpig = new THREE.Vector3(portWallX - sideSign * 0.052, (yColdIn - 0.004) - 0.064, D * 0.5 - 0.012);
            var cAuxDown = new THREE.Vector3(cAuxSpig.x, cAuxSpig.y, D * 0.5 + 0.012);
            var cAuxTee = new THREE.Vector3(xDrainTurnC, drainWorldY, D * 0.5 + 0.020);
            addTrimmedPipe(trassaGrp, cAuxSpig, cAuxDown, 0, trimBend * 0.72, 0.0065, mats.drainPipe, 'tr_drain_aux_a', 'trassa_pipe');
            placeSweptElbow(trassaGrp, cAuxSpig, cAuxDown, cAuxTee, mats.drainPipe, 'tr_drain_aux_elbow', 'trassa_pipe', 0.72);
            addTrimmedPipe(trassaGrp, cAuxDown, cAuxTee, trimBend * 0.72, 0, 0.0065, mats.drainPipe, 'tr_drain_aux_b', 'trassa_pipe');
            var aTeeC = addMesh(trassaGrp, new THREE.CylinderGeometry(0.0125, 0.0125, 0.022, 16), mats.drainPipe, 'tr_drain_aux_tee', 'trassa_pipe', false);
            aTeeC.rotation.x = Math.PI / 2;
            aTeeC.position.copy(cAuxTee);
          }
        } else {
          var xDrainTurnF = portWallX - sideSign * 0.098;
          var yDrainWall = -oporaH + 0.064; // safely above 32 mm floor plinth (0.064 - 0.020 = 44 mm > 32 mm)!
          var pD1F = new THREE.Vector3(xDrainTurnF, drainWorldY - 0.001, drainWorldZ);
          var pD1Rear = new THREE.Vector3(xDrainTurnF, drainWorldY - 0.004, zDrainRear);
          var pD2 = new THREE.Vector3(xDrainTurnF, yDrainWall, zDrainRear);
          var pD3 = new THREE.Vector3(xDrainTurnF, yDrainWall - 0.004, zWallSurf);

          addTrimmedPipe(trassaGrp, pD0, pD1F, 0, trimBend, 0.00925, mats.drainPipe, 'tr_drain_stub_pipe', 'trassa_pipe');
          placeSweptElbow(trassaGrp, pD0, pD1F, pD1Rear, mats.drainPipe, 'tr_drain_elbow_a', 'trassa_pipe', 1.0);
          addTrimmedPipe(trassaGrp, pD1F, pD1Rear, trimBend, trimBend, 0.00925, mats.drainPipe, 'tr_drain_rear', 'trassa_pipe');
          placeSweptElbow(trassaGrp, pD1F, pD1Rear, pD2, mats.drainPipe, 'tr_drain_elbow', 'trassa_pipe', 1.0);
          addTrimmedPipe(trassaGrp, pD1Rear, pD2, trimBend, trimBend, 0.00925, mats.drainPipe, 'tr_drain_drop', 'trassa_pipe');
          placeSweptElbow(trassaGrp, pD1Rear, pD2, pD3, mats.drainPipe, 'tr_drain_elbow_f', 'trassa_pipe', 1.0);
          addTrimmedPipe(trassaGrp, pD2, pD3, trimBend, 0, 0.00925, mats.drainPipe, 'tr_drain_wall_in', 'trassa_pipe');

          var rosD = addMesh(trassaGrp, new THREE.CylinderGeometry(0.020, 0.020, 0.010, 16), mats.chromeRing, 'tr_drain_rosette', 'trassa_env', false);
          rosD.rotation.x = Math.PI / 2;
          rosD.position.set(xDrainTurnF, yDrainWall - 0.004, zWallSurf + 0.004);
          if (showValve && geoAuxPan) {
            // Connect floor aux_drain_pan rear spigot -> swept elbow -> T-tee onto vertical `tr_drain_drop`!
            var auxYBase = Math.max(0.088, yColdIn - 0.138);
            var fAuxSpig = new THREE.Vector3(portWallX - sideSign * 0.052, auxYBase + 0.008, -D * 0.5 + 0.025);
            var fAuxRear = new THREE.Vector3(portWallX - sideSign * 0.052, auxYBase + 0.006, zDrainRear);
            var fAuxTee = new THREE.Vector3(xDrainTurnF, auxYBase + 0.004, zDrainRear);
            addTrimmedPipe(trassaGrp, fAuxSpig, fAuxRear, 0, trimBend * 0.72, 0.0065, mats.drainPipe, 'tr_drain_aux_a', 'trassa_pipe');
            placeSweptElbow(trassaGrp, fAuxSpig, fAuxRear, fAuxTee, mats.drainPipe, 'tr_drain_aux_elbow', 'trassa_pipe', 0.72);
            addTrimmedPipe(trassaGrp, fAuxRear, fAuxTee, trimBend * 0.72, 0, 0.0065, mats.drainPipe, 'tr_drain_aux_b', 'trassa_pipe');
            var aTeeF = addMesh(trassaGrp, new THREE.CylinderGeometry(0.0125, 0.0125, 0.022, 16), mats.drainPipe, 'tr_drain_aux_tee', 'trassa_pipe', false);
            aTeeF.position.copy(fAuxTee);
          }
        }

        // Architectural Room / Ceiling Mounting Backdrop (`isTrassaEnv = true` so core unit BBOX is 100% preserved!)
        var envGrp = new THREE.Group();
        envGrp.name = 'RoomTrassaEnv';
        root.add(envGrp);
        if (mount === 'ceiling') {
          var slabY = D + 0.118;
          var slabW = L + 1.65;
          var slab = addMesh(envGrp, new THREE.BoxGeometry(slabW, 0.028, 0.88), mats.archCeil, 'room_ceiling_slab', 'trassa_env', false);
          slab.position.set(-sideSign * 0.25, slabY, 0.24);
          // Side vertical wall pilaster + Ø50 mm vertical drainage standpipe (`stoyak`) under ceiling slab so gravity drain slopes into wall/riser BELOW pans!
          var wallBotC = -0.16;
          var wallHC = slabY - wallBotC;
          var sideDrainWall = addMesh(envGrp, new THREE.BoxGeometry(0.022, wallHC, 0.14), mats.archWall, 'room_side_drain_wall', 'trassa_env', false);
          sideDrainWall.position.set(xDrainWall - sideSign * 0.036, wallBotC + wallHC * 0.5, drainWorldY);
          var standpipe = addMesh(envGrp, new THREE.CylinderGeometry(0.024, 0.024, wallHC - 0.012, 20), mats.drainPipe, 'room_drain_standpipe', 'trassa_env', false);
          standpipe.position.set(xDrainWall - sideSign * 0.008, wallBotC + wallHC * 0.5, drainWorldY);
          // Brackets clamping vertical standpipe cleanly to side wall pilaster
          [-0.08, 0.14].forEach(function (byS, bsi) {
            var sBrk = addMesh(envGrp, new THREE.BoxGeometry(0.030, 0.012, 0.056), mats.chromeRing, 'room_drain_standpipe_clip_' + bsi, 'trassa_env', false);
            sBrk.position.set(xDrainWall - sideSign * 0.016, byS, drainWorldY);
          });
          // 4 M8 Threaded Steel Suspension Rods (`Shpilka`) from slab down to unit brackets!
          var rodX = (chassis === 'H3' ? L : chW) * 0.5 - 0.032;
          var rodZPositions = [0.065, Math.min(H - 0.045, 0.390)];
          [-rodX, rodX].forEach(function (rx, ri) {
            rodZPositions.forEach(function (rz, zi) {
              addPipeSeg(envGrp, new THREE.Vector3(rx, D * 0.92, rz), new THREE.Vector3(rx, slabY, rz), 0.004, mats.galvanized, 'tr_shpilka_' + ri + '_' + zi, 'trassa_env');
              var anc = addMesh(envGrp, new THREE.CylinderGeometry(0.018, 0.018, 0.006, 12), mats.galvanized, 'tr_anchor_' + ri + '_' + zi, 'trassa_env', false);
              anc.position.set(rx, slabY - 0.012, rz);
            });
          });
        } else {
          var wallZ = -D * 0.5 - 0.122;
          var wallW = L + 1.65;
          var wallH = 1.15;
          var wSlab = addMesh(envGrp, new THREE.BoxGeometry(wallW, wallH, 0.024), mats.archWall, 'room_back_wall', 'trassa_env', false);
          wSlab.position.set(-sideSign * 0.25, wallH * 0.5, wallZ);
          wSlab.userData.isTrassaEnv = true;
          var flSlab = addMesh(envGrp, new THREE.BoxGeometry(wallW, 0.012, 0.95), mats.archFloor, 'room_floor_slab', 'trassa_env', false);
          flSlab.position.set(-sideSign * 0.25, -0.006, wallZ + 0.475);
          flSlab.userData.isTrassaEnv = true;
          var plinth = addMesh(envGrp, new THREE.BoxGeometry(wallW, 0.032, 0.014), mats.archPlinth, 'room_skirting_plinth', 'trassa_env', false);
          plinth.position.set(-sideSign * 0.25, 0.016, wallZ + 0.015);
          plinth.userData.isTrassaEnv = true;
          // Architectural Window above wall/floor fancoil (`MDKH1` / `MKH2`)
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
      // 8. OPTIONAL WALL WIRED CONTROLLER (`Midea KJR`, 120 x 20 x 120 mm)
      // -----------------------------------------------------------
      if (showCtrl) {
        var ctrlGroup = new THREE.Group();
        ctrlGroup.name = 'WiredControllerGroup';
        var geoKjrBody = getGeo('kjr_body');
        var geoKjrScr = getGeo('kjr_screen');
        var wallExitX = sideSign * ((chassis === 'H3' ? chW : L) * 0.5);
        var ctrlX = wallExitX + sideSign * 0.22;
        var ctrlY = Math.max(0.24, H * 0.42);
        var ctrlZ = -0.014;
        ctrlGroup.position.set(ctrlX, ctrlY, ctrlZ);
        if (geoKjrBody) {
          addMesh(ctrlGroup, geoKjrBody, mats.casingWhite, 'kjr_controller_body', 'controller', true);
        }
        if (geoKjrScr) {
          var kTex = makeKjrTexture(THREE, brandMode, opts.tempC || 22, opts.speed || 'H');
          var kMat = kTex ? new THREE.MeshBasicMaterial({ map: kTex }) : mats.darkRecess;
          addMesh(ctrlGroup, geoKjrScr, kMat, 'kjr_controller_screen', 'controller', true);
        }
        // Continuous control cable from e-box through side grommet straight into KJR controller (0.0 mm gap)
        var wireStartLocal = new THREE.Vector3(eboxX - ctrlX, (H * 0.36) - ctrlY, 0);
        var wireMidLocal = new THREE.Vector3(wallExitX - ctrlX, 0, 0);
        addPipeSeg(ctrlGroup, wireStartLocal, wireMidLocal, 0.0025, mats.darkRecess, 'kjr_inner_wire', 'controller');
        addPipeSeg(ctrlGroup, wireMidLocal, new THREE.Vector3(-sideSign * 0.055, 0, 0), 0.0025, mats.darkRecess, 'kjr_signal_wire', 'controller');
        var gromW = addMesh(ctrlGroup, new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12), mats.darkRecess, 'kjr_wall_grommet', 'controller', false);
        gromW.rotation.z = Math.PI / 2;
        gromW.position.copy(wireMidLocal);
        unitGroup.add(ctrlGroup);
      }

      // -----------------------------------------------------------
      // 9. MOUNTING TRANSFORM (Floor/Wall Vertical vs Ceiling Horizontal)
      // -----------------------------------------------------------
      if (mount === 'ceiling') {
        // Horizontal ceiling mount: air intake looks DOWN (-Y), discharge blows FORWARD (+Z)
        // Rear panel against ceiling slab (Y = D), front casing faces DOWN (Y = 0), top discharge faces +Z!
        mountGroup.rotation.x = Math.PI * 0.5;
        mountGroup.position.set(0, D * 0.5 + (chassis === 'H1' ? 0.01 : 0.0), 0);
      }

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
