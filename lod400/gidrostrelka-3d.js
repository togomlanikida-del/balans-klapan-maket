/**
 * ============================================================================
 * HVAC PRO — Gidravlik bo'luvchi (Yumaloq va To'rtburchak) 1:1 LOD400 3D Moduli
 * Fayl: lod400/gidrostrelka-3d.js
 * ============================================================================
 * Blender 4.2.9 LTS (tools/blender_gidrostrelka_lod400.py) da 1:1 metrik
 * aniqlikda haykaltaroshlik qilingan AISI 304 zanglamas po'lat armaturalar:
 *   - Tepa uzel: TIG ½" mufta + latun otsekatel + Caleffi/Flamco vozduxootvodchik
 *   - Pastki uzel: TIG ½" mufta + latun drenaj krani (babochka, shtutser, zanjircha)
 *   - Nazorat uzeli: latun termogilza + Ø63 mm bimetal termometr (0..120 °C) + shildik
 *   - 4 ta patrubka (Chap=Katel, O'ng=Tizim, 1.5d/3d/1.5d): TIG chok +
 *     ISO 228 rezba (DN10..DN50) yoki EN 1092-1 PN16 flanets (DN65..DN150) +
 *     Podacha (qizil) / Obratka (ko'k) termohalqa
 *   - Dinamik korpus (Yumaloq torisferik qopqoq / To'rtburchak R=5mm profil),
 *     EPDM rezina qistirmali devor kronshteyni, ✂️ Kesim (Cutaway) + ichki
 *     perforatsiyalangan nerjaveyka separator plastinalari.
 *   - 0% non-uniform armatura cho'zilishi! Barcha armaturalar 1:1 o'z o'lchamida.
 * ============================================================================
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HvacGidrostrelka3D = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PORT_DIMENSIONS_MM = Object.freeze({
    10:  { pipeOD: 17.2,  bore: 11.0, totalLen: 40.0, type: 'thread' },
    15:  { pipeOD: 21.3,  bore: 15.0, totalLen: 44.0, type: 'thread' },
    20:  { pipeOD: 26.9,  bore: 20.0, totalLen: 48.0, type: 'thread' },
    25:  { pipeOD: 33.7,  bore: 25.0, totalLen: 52.0, type: 'thread' },
    32:  { pipeOD: 42.4,  bore: 32.0, totalLen: 56.0, type: 'thread' },
    40:  { pipeOD: 48.3,  bore: 40.0, totalLen: 60.0, type: 'thread' },
    50:  { pipeOD: 60.3,  bore: 50.0, totalLen: 66.0, type: 'thread' },
    65:  { pipeOD: 76.1,  bore: 65.0, totalLen: 74.0, type: 'flange', flangeOD: 185.0 },
    80:  { pipeOD: 88.9,  bore: 80.0, totalLen: 80.0, type: 'flange', flangeOD: 200.0 },
    100: { pipeOD: 114.3, bore: 100.0, totalLen: 84.0, type: 'flange', flangeOD: 220.0 },
    125: { pipeOD: 139.7, bore: 125.0, totalLen: 90.0, type: 'flange', flangeOD: 250.0 },
    150: { pipeOD: 168.3, bore: 150.0, totalLen: 94.0, type: 'flange', flangeOD: 285.0 }
  });

  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  function getBlenderBundle() {
    if (typeof globalThis !== 'undefined' && globalThis.HvacGidrostrelkaBlenderMeshes) return globalThis.HvacGidrostrelkaBlenderMeshes;
    if (typeof window !== 'undefined' && window.HvacGidrostrelkaBlenderMeshes) return window.HvacGidrostrelkaBlenderMeshes;
    if (typeof self !== 'undefined' && self.HvacGidrostrelkaBlenderMeshes) return self.HvacGidrostrelkaBlenderMeshes;
    if (typeof module === 'object' && typeof require === 'function') {
      try { return require('./gidrostrelka-blender-meshes.js'); } catch (_) {}
    }
    return null;
  }

  function decodeB64Bytes(b64) {
    if (typeof Buffer !== 'undefined') {
      var buf = Buffer.from(b64, 'base64');
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    if (typeof atob === 'function') {
      var bin = atob(b64);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr.buffer;
    }
    // Pure-JS base64 fallback for bare VM sandboxes
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var clean = String(b64).replace(/[^A-Za-z0-9+/=]/g, '');
    var pad = clean.endsWith('==') ? 2 : (clean.endsWith('=') ? 1 : 0);
    var out = new Uint8Array((clean.length * 3) / 4 - pad);
    var p = 0;
    for (var j = 0; j < clean.length; j += 4) {
      var a = chars.indexOf(clean[j]);
      var b = chars.indexOf(clean[j + 1]);
      var c = chars.indexOf(clean[j + 2]);
      var d = chars.indexOf(clean[j + 3]);
      var n = (a << 18) | (b << 12) | ((c & 63) << 6) | (d & 63);
      out[p++] = (n >> 16) & 255;
      if (clean[j + 2] !== '=') out[p++] = (n >> 8) & 255;
      if (clean[j + 3] !== '=') out[p++] = n & 255;
    }
    return out.buffer;
  }

  function decodeGeometry(THREE, entry, posScale) {
    var sc = posScale || 50000.0;
    var p16 = new Int16Array(decodeB64Bytes(entry.p));
    var n8 = new Int8Array(decodeB64Bytes(entry.n));
    var idx = new Uint16Array(decodeB64Bytes(entry.i));
    var pos = new Float32Array(p16.length);
    var nrm = new Float32Array(n8.length);
    for (var i = 0; i < p16.length; i++) pos[i] = p16[i] / sc;
    for (var j = 0; j < n8.length; j++) nrm[j] = n8[j] / 127.0;
    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (entry.u) {
      var u16 = new Uint16Array(decodeB64Bytes(entry.u));
      var uvs = new Float32Array(u16.length);
      for (var k = 0; k < u16.length; k++) uvs[k] = u16[k] / 65535.0;
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    geom.setIndex(new THREE.BufferAttribute(idx, 1));
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    return geom;
  }

  function setTexSRGB(THREE, tex) {
    if (!tex) return tex;
    if (THREE.sRGBEncoding && 'encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    else if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCanvasTexture(THREE, width, height, drawFn, repeat, isData) {
    if (typeof document === 'undefined' || !THREE || !THREE.CanvasTexture) return null;
    try {
      var canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;
      drawFn(ctx, width, height);
      var tex = new THREE.CanvasTexture(canvas);
      if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat[0], repeat[1]);
      }
      if (!isData) setTexSRGB(THREE, tex);
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    } catch (_) {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // PROCEDURAL TEXTURES: BRUSHED AISI 304, PERFORATED BAFFLE, DIAL, NAMEPLATE
  // ---------------------------------------------------------------------------
  var _sharedTextures = null;
  function getSharedTextures(THREE) {
    if (_sharedTextures) return _sharedTextures;
    if (typeof document === 'undefined') {
      return { brushBump: null, brushRough: null, perfAlpha: null };
    }
    var seed = 3041;
    var rand = function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Fine silky brushed stainless steel micro-grain (no coarse striping on ExtrudeGeometry)
    var brushBump = makeCanvasTexture(THREE, 256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y++) {
        var v = clamp(Math.round(128 + (rand() - 0.5) * 16), 112, 144);
        ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        ctx.fillRect(0, y, w, 1);
      }
      for (var i = 0; i < 240; i++) {
        var x = rand() * w;
        var yy = Math.floor(rand() * h);
        var len = 28 + rand() * 80;
        var vv = rand() > 0.5 ? 142 : 114;
        ctx.fillStyle = 'rgba(' + vv + ',' + vv + ',' + vv + ',0.25)';
        ctx.fillRect(x, yy, len, 1);
      }
    }, [2, 2], true);

    var brushRough = makeCanvasTexture(THREE, 256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#484848';
      ctx.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y++) {
        var v = clamp(Math.round(68 + (rand() - 0.5) * 14), 56, 82);
        ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        ctx.fillRect(0, y, w, 1);
      }
    }, [2, 2], true);

    // Staggered circular perforations alphaMap for internal AISI 304 separator plates
    var perfAlpha = makeCanvasTexture(THREE, 256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#000000';
      var stepX = 42, stepY = 36, r = 12.5;
      for (var row = -1; row <= Math.ceil(h / stepY) + 1; row++) {
        var offX = (row % 2) ? stepX * 0.5 : 0;
        for (var col = -1; col <= Math.ceil(w / stepX) + 1; col++) {
          ctx.beginPath();
          ctx.arc(col * stepX + offX, row * stepY, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, [2, 4], true);

    _sharedTextures = { brushBump: brushBump, brushRough: brushRough, perfAlpha: perfAlpha };
    return _sharedTextures;
  }

  function drawThermometerDial(ctx, w, h) {
    var cx = w * 0.5, cy = h * 0.5, R = w * 0.47;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic dial rim shadow
    var bg = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, R);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.88, '#f1f5f9');
    bg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    // Thermal colored zone arcs (0..40°C blue, 40..80°C amber, 80..120°C red)
    var aStart = Math.PI * 0.75; // 135 deg (bottom-left)
    var aSpan = Math.PI * 1.50;  // 270 deg sweep
    var arcZone = function (f0, f1, col) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * 0.028;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.80, aStart + f0 * aSpan, aStart + f1 * aSpan);
      ctx.stroke();
    };
    arcZone(0.0, 0.33, '#2e7dd1');
    arcZone(0.33, 0.67, '#f59e0b');
    arcZone(0.67, 1.0, '#dc2626');

    // Major & minor ticks 0..120 °C
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(w * 0.068) + 'px -apple-system, Arial, sans-serif';
    for (var deg = 0; deg <= 120; deg += 5) {
      var frac = deg / 120;
      var ang = aStart + frac * aSpan;
      var maj = (deg % 20 === 0);
      var mid = (deg % 10 === 0);
      var rOut = R * 0.86;
      var rIn = R * (maj ? 0.69 : (mid ? 0.74 : 0.78));
      ctx.lineWidth = maj ? w * 0.011 : w * 0.005;
      ctx.beginPath();
      ctx.moveTo(cx + rIn * Math.cos(ang), cy + rIn * Math.sin(ang));
      ctx.lineTo(cx + rOut * Math.cos(ang), cy + rOut * Math.sin(ang));
      ctx.stroke();
      if (maj) {
        var rTxt = R * 0.54;
        ctx.fillText(String(deg), cx + rTxt * Math.cos(ang), cy + rTxt * Math.sin(ang));
      }
    }

    ctx.fillStyle = '#16306f';
    ctx.font = '900 ' + Math.round(w * 0.056) + 'px -apple-system, Arial, sans-serif';
    ctx.fillText('HVAC PRO', cx, cy + R * 0.34);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold ' + Math.round(w * 0.072) + 'px -apple-system, Arial, sans-serif';
    ctx.fillText('°C', cx, cy - R * 0.23);
  }

  function drawNameplate(ctx, w, h, info) {
    // Dark brushed anodized navy/graphite factory nameplate with crisp silver typography
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f1b33');
    grad.addColorStop(0.5, '#16274a');
    grad.addColorStop(1, '#0b1426');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Header bar
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(10, 10, w - 20, h * 0.32);

    ctx.fillStyle = '#0f1b33';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 32px -apple-system, Arial, sans-serif';
    ctx.fillText('HVAC PRO', 28, 10 + h * 0.16);

    ctx.textAlign = 'right';
    ctx.font = '800 22px -apple-system, Arial, sans-serif';
    ctx.fillText('AISI 304 · PN10', w - 28, 10 + h * 0.16);

    // Specs rows
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.font = '700 22px -apple-system, monospace';
    ctx.fillText(info.sizeLine, 28, h * 0.56);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 20px -apple-system, monospace';
    ctx.fillText(info.connLine, 28, h * 0.78);
  }

  function createMaterials(THREE) {
    var tex = getSharedTextures(THREE);
    var linCol = function (hex) {
      var c = new THREE.Color(hex);
      if (typeof c.convertSRGBToLinear === 'function') c.convertSRGBToLinear();
      return c;
    };
    var brushOpt = tex.brushBump ? {
      bumpMap: tex.brushBump,
      bumpScale: 0.00008,
      roughnessMap: tex.brushRough
    } : {};
    var std = function (hex, rough, metal, extra, envI) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: linCol(hex),
        roughness: rough,
        metalness: metal,
        envMapIntensity: envI !== undefined ? envI : 0.92,
        side: THREE.DoubleSide
      }, extra || {}));
    };

    var glassMat = (typeof THREE.MeshPhysicalMaterial === 'function')
      ? new THREE.MeshPhysicalMaterial({
          color: linCol(0xf4f9ff),
          roughness: 0.06,
          metalness: 0.0,
          transparent: true,
          opacity: 0.24,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          depthWrite: false
        })
      : new THREE.MeshStandardMaterial({
          color: linCol(0xf4f9ff),
          roughness: 0.08,
          metalness: 0.1,
          transparent: true,
          opacity: 0.24,
          depthWrite: false
        });

    var dialTex = makeCanvasTexture(THREE, 512, 512, drawThermometerDial, null, false);
    var dialMat = dialTex
      ? new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.35, metalness: 0.05, envMapIntensity: 0.35 })
      : std(0xf8fafc, 0.35, 0.05, null, 0.35);

    var perfMat = std(0xc5cdd6, 0.30, 0.84, tex.perfAlpha ? {
      alphaMap: tex.perfAlpha,
      alphaTest: 0.45,
      side: THREE.DoubleSide
    } : null, 0.90);

    return {
      aisi_304_brushed:  std(0xdde3ea, 0.27, 0.86, brushOpt, 0.95),
      aisi_304_inner:    std(0x9ca6b2, 0.36, 0.78, null, 0.68),
      aisi_304_weld:     std(0xc8cfd7, 0.34, 0.82, null, 0.86),
      aisi_304_machined: std(0xe7ecf2, 0.19, 0.90, null, 1.02),
      aisi_304_polished: std(0xf1f5f9, 0.12, 0.94, null, 1.12),
      stainless_bolt:    std(0xe3e8ef, 0.16, 0.90, null, 1.00),
      brass_cast:        std(0xd2a84e, 0.28, 0.84, null, 0.92),
      brass_machined:    std(0xe2bc66, 0.20, 0.88, null, 0.98),
      brass_nickel:      std(0xcfd5dc, 0.24, 0.84, null, 0.92),
      epoxy_red:         std(0xc82820, 0.34, 0.12, null, 0.48),
      poly_red_cap:      std(0xcf2b22, 0.38, 0.06, null, 0.40),
      poly_white_float:  std(0xf1f5f9, 0.42, 0.02, null, 0.35),
      poly_black:        std(0x16191f, 0.48, 0.05, null, 0.30),
      epdm_rubber:       std(0x1b1f26, 0.82, 0.02, null, 0.22),
      indicator_hot:     std(0xd93829, 0.30, 0.16, null, 0.55),
      indicator_cold:    std(0x2574c7, 0.30, 0.16, null, 0.55),
      bore_dark:         std(0x1c222d, 0.78, 0.25, null, 0.25),
      internal_perf:     perfMat,
      dial_face:         dialMat,
      glass_lens:        glassMat
    };
  }

  // ---------------------------------------------------------------------------
  // PARAMETRIC PIERCED HOLLOW VESSEL SHELLS (100% OPEN PORT & POLE HOLES!)
  // ---------------------------------------------------------------------------
  function pushOutwardQuad(pos, idx, i0, i1, i2, i3, outX, outY, outZ) {
    var ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2];
    var bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2];
    var cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * outX + cy * outY + cz * outZ >= 0) {
      idx.push(i0, i1, i2, i0, i2, i3);
    } else {
      idx.push(i0, i3, i2, i0, i2, i1);
    }
  }

  function buildPiercedRoundCylinderGeo(THREE, R_in, R_out, L, a, rBore, yTopStub, yBotStub) {
    var halfL = L * 0.5;
    var rHole = Math.min(rBore, R_in * 0.72);
    var boxH = Math.min(a * 0.80, Math.max(rHole * 1.40, rHole + 0.003));
    var secHalfAng = Math.max(Math.PI * 0.24, Math.min(Math.PI * 0.40, Math.asin(Math.min(0.86, (rHole * 1.32) / R_in))));
    var M = 8; // segments per side of port patch (32 around hole)
    var NZ = 8; // segments along +Z and -Z curved wall sectors

    var pos = [];
    var nrm = [];
    var uvs = [];
    var idx = [];

    function addV(x, y, z, nx, ny, nz, thHint) {
      var id = pos.length / 3;
      pos.push(x, y, z);
      var nl = Math.hypot(nx, ny, nz) || 1;
      nrm.push(nx / nl, ny / nl, nz / nl);
      var uAng = thHint !== undefined ? thHint : Math.atan2(z, x);
      uvs.push((uAng / (Math.PI * 2) + 1) * 2, ((y + halfL) / Math.max(0.05, L)) * 2);
      return id;
    }

    function cylPt(R, th, y, inward) {
      var s = inward ? -1 : 1;
      var ct = Math.cos(th), st = Math.sin(th);
      return addV(R * ct, y, R * st, s * ct, 0, s * st, th);
    }

    // Circumferential sectors around [0, 2*PI] matching port patches at th=0 and th=PI
    var secDefs = [
      { th0: -secHalfAng, th1: secHalfAng, n: M, portDir: 1 },
      { th0: secHalfAng, th1: Math.PI - secHalfAng, n: NZ, portDir: 0 },
      { th0: Math.PI - secHalfAng, th1: Math.PI + secHalfAng, n: M, portDir: -1 },
      { th0: Math.PI + secHalfAng, th1: Math.PI * 2 - secHalfAng, n: NZ, portDir: 0 }
    ];
    // Axial bands along [-halfL, +halfL]
    var yBands = [
      { y0: -halfL, y1: yBotStub - boxH, ny: 2, yCenter: null },
      { y0: yBotStub - boxH, y1: yBotStub + boxH, ny: M, yCenter: yBotStub },
      { y0: yBotStub + boxH, y1: yTopStub - boxH, ny: 4, yCenter: null },
      { y0: yTopStub - boxH, y1: yTopStub + boxH, ny: M, yCenter: yTopStub },
      { y0: yTopStub + boxH, y1: halfL, ny: 2, yCenter: null }
    ];

    function emitGridPatch(R, th0, th1, nTh, y0, y1, nY, inward) {
      var grid = [];
      for (var iy = 0; iy <= nY; iy++) {
        var yy = y0 + (y1 - y0) * (iy / nY);
        var row = [];
        for (var it = 0; it <= nTh; it++) {
          var tt = th0 + (th1 - th0) * (it / nTh);
          row.push(cylPt(R, tt, yy, inward));
        }
        grid.push(row);
      }
      for (var iy2 = 0; iy2 < nY; iy2++) {
        for (var it2 = 0; it2 < nTh; it2++) {
          var thMid = th0 + (th1 - th0) * ((it2 + 0.5) / nTh);
          var s = inward ? -1 : 1;
          pushOutwardQuad(
            pos, idx,
            grid[iy2][it2], grid[iy2][it2 + 1], grid[iy2 + 1][it2 + 1], grid[iy2 + 1][it2],
            s * Math.cos(thMid), 0, s * Math.sin(thMid)
          );
        }
      }
    }

    function emitPortHolePatch(dirX, thC, yC) {
      var N_RING = 4 * M;
      var boxOut = [], boxIn = [], holeOut = [], holeIn = [], throatOut = [], throatIn = [];
      for (var q = 0; q < N_RING; q++) {
        var side = Math.floor(q / M);
        var f = (q % M) / M;
        var sx, sy;
        if (side === 0) { sx = 1; sy = -1 + 2 * f; }
        else if (side === 1) { sx = 1 - 2 * f; sy = 1; }
        else if (side === 2) { sx = -1; sy = 1 - 2 * f; }
        else { sx = -1 + 2 * f; sy = -1; }

        var thB = thC + sx * secHalfAng;
        var yB = yC + sy * boxH;
        boxOut.push(cylPt(R_out, thB, yB, false));
        boxIn.push(cylPt(R_in, thB, yB, true));

        var phi = -Math.PI * 0.25 + (Math.PI * 2 * q) / N_RING;
        var zH = dirX * rHole * Math.cos(phi);
        var yH = yC + rHole * Math.sin(phi);
        var xHO = dirX * Math.sqrt(Math.max(1e-8, R_out * R_out - zH * zH));
        var xHI = dirX * Math.sqrt(Math.max(1e-8, R_in * R_in - zH * zH));
        var thHO = Math.atan2(zH, xHO);
        var thHI = Math.atan2(zH, xHI);

        holeOut.push(addV(xHO, yH, zH, xHO / R_out, 0, zH / R_out, thHO));
        holeIn.push(addV(xHI, yH, zH, -xHI / R_in, 0, -zH / R_in, thHI));

        // Dedicated bore throat vertices with crisp inward cylindrical normals
        var bny = (yC - yH) / rHole;
        var bnz = -zH / rHole;
        throatOut.push(addV(xHO, yH, zH, 0, bny, bnz, thHO));
        throatIn.push(addV(xHI, yH, zH, 0, bny, bnz, thHI));
      }

      for (var q2 = 0; q2 < N_RING; q2++) {
        var qn = (q2 + 1) % N_RING;
        // 1) Outer shell patch face
        var oxMid = (pos[boxOut[q2] * 3] + pos[holeOut[q2] * 3]) * 0.5;
        var ozMid = (pos[boxOut[q2] * 3 + 2] + pos[holeOut[q2] * 3 + 2]) * 0.5;
        pushOutwardQuad(pos, idx, boxOut[q2], boxOut[qn], holeOut[qn], holeOut[q2], oxMid, 0, ozMid);

        // 2) Inner shell patch face
        var ixMid = (pos[boxIn[q2] * 3] + pos[holeIn[q2] * 3]) * 0.5;
        var izMid = (pos[boxIn[q2] * 3 + 2] + pos[holeIn[q2] * 3 + 2]) * 0.5;
        pushOutwardQuad(pos, idx, boxIn[q2], boxIn[qn], holeIn[qn], holeIn[q2], -ixMid, 0, -izMid);

        // 3) Pierced wall thickness bore throat connecting R_out -> R_in
        var byMid = yC - (pos[throatOut[q2] * 3 + 1] + pos[throatOut[qn] * 3 + 1]) * 0.5;
        var bzMid = -(pos[throatOut[q2] * 3 + 2] + pos[throatOut[qn] * 3 + 2]) * 0.5;
        pushOutwardQuad(pos, idx, throatOut[q2], throatOut[qn], throatIn[qn], throatIn[q2], 0, byMid, bzMid);
      }
    }

    for (var ib = 0; ib < yBands.length; ib++) {
      var yb = yBands[ib];
      for (var is = 0; is < secDefs.length; is++) {
        var sc = secDefs[is];
        if (yb.yCenter !== null && sc.portDir !== 0) {
          emitPortHolePatch(sc.portDir, sc.portDir > 0 ? 0 : Math.PI, yb.yCenter);
        } else {
          emitGridPatch(R_out, sc.th0, sc.th1, sc.n, yb.y0, yb.y1, yb.ny, false);
          emitGridPatch(R_in, sc.th0, sc.th1, sc.n, yb.y0, yb.y1, yb.ny, true);
        }
      }
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(idx);
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    return geom;
  }

  function buildPiercedKlopperCapGeo(THREE, R_in, R_out, yBase, h_cap, rPoleHole, isTop) {
    var N_CAP = 18;
    var rHole = Math.min(rPoleHole || 0.008, R_in * 0.65);
    var t_wall = R_out - R_in;
    var hIn = Math.max(0.004, h_cap - t_wall);
    var sign = isTop ? 1 : -1;
    var angIn0 = Math.asin(Math.min(0.95, rHole / R_in));
    var angOut0 = Math.asin(Math.min(0.95, rHole / R_out));

    var pts = [];
    // Inner arc from pole hole rim -> cylinder inner wall (R_in, yBase)
    for (var i = 0; i <= N_CAP; i++) {
      var ang = angIn0 + (Math.PI * 0.5 - angIn0) * (i / N_CAP);
      pts.push(new THREE.Vector2(R_in * Math.sin(ang), yBase + sign * hIn * Math.cos(ang)));
    }
    // Outer arc from cylinder outer wall (R_out, yBase) -> pole hole rim
    for (var j = 0; j <= N_CAP; j++) {
      var angO = Math.PI * 0.5 - (Math.PI * 0.5 - angOut0) * (j / N_CAP);
      pts.push(new THREE.Vector2(R_out * Math.sin(angO), yBase + sign * h_cap * Math.cos(angO)));
    }
    // Close back through pole hole bore thickness to start
    pts.push(pts[0].clone());
    if (!isTop) pts.reverse();
    return new THREE.LatheGeometry(pts, 48);
  }

  function buildRoundBody(THREE, R_in, R_out, L, h_cap, a, rBore, yTopStub, yBotStub, rTopHole, rBotHole, mats) {
    var grp = new THREE.Group();
    grp.name = 'body_round';
    var halfL = L * 0.5;

    var shellGeo = buildPiercedRoundCylinderGeo(THREE, R_in, R_out, L, a, rBore, yTopStub, yBotStub);
    var shellMesh = new THREE.Mesh(shellGeo, mats.aisi_304_brushed);
    shellMesh.name = 'shell_round';
    shellMesh.castShadow = true;
    shellMesh.receiveShadow = true;
    grp.add(shellMesh);

    // Pierced torispherical Klopper caps (top & bottom pole bores completely open!)
    var topCapMesh = new THREE.Mesh(buildPiercedKlopperCapGeo(THREE, R_in, R_out, halfL, h_cap, rTopHole, true), mats.aisi_304_brushed);
    topCapMesh.name = 'round_cap_top';
    topCapMesh.castShadow = true;
    topCapMesh.receiveShadow = true;
    grp.add(topCapMesh);

    var botCapMesh = new THREE.Mesh(buildPiercedKlopperCapGeo(THREE, R_in, R_out, -halfL, h_cap, rBotHole, false), mats.aisi_304_brushed);
    botCapMesh.name = 'round_cap_bot';
    botCapMesh.castShadow = true;
    botCapMesh.receiveShadow = true;
    grp.add(botCapMesh);

    // Circumferential TIG weld beads at ±L/2 (cap-to-cylinder seams)
    var weldR = Math.min(0.0022, Math.max(0.0012, (R_out - R_in) * 0.45));
    [halfL, -halfL].forEach(function (yw, idx) {
      var wg = new THREE.TorusGeometry(R_out + weldR * 0.35, weldR, 10, 56);
      wg.rotateX(Math.PI / 2);
      var wm = new THREE.Mesh(wg, mats.aisi_304_weld);
      wm.name = idx === 0 ? 'weld_seam_top' : 'weld_seam_bot';
      wm.position.y = yw;
      grp.add(wm);
    });

    return grp;
  }

  function makeRoundedRectPath(THREE, w, d, r) {
    var hw = w * 0.5, hd = d * 0.5;
    var rr = Math.min(r, hw * 0.45, hd * 0.45);
    var path = new THREE.Shape();
    path.moveTo(-hw + rr, -hd);
    path.lineTo(hw - rr, -hd);
    path.quadraticCurveTo(hw, -hd, hw, -hd + rr);
    path.lineTo(hw, hd - rr);
    path.quadraticCurveTo(hw, hd, hw - rr, hd);
    path.lineTo(-hw + rr, hd);
    path.quadraticCurveTo(-hw, hd, -hw, hd - rr);
    path.lineTo(-hw, -hd + rr);
    path.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
    return path;
  }

  function makeCircleHolePath(THREE, r) {
    var path = new THREE.Path();
    path.absarc(0, 0, r, 0, Math.PI * 2, true);
    return path;
  }

  function makeCChannelShape(THREE, hwOut, hdOut, hwIn, hdIn, rOut, rIn, zFlat, signZ) {
    var s = new THREE.Shape();
    if (signZ > 0) {
      // +Z channel (from zFlat .. +hdOut)
      s.moveTo(hwOut, zFlat);
      s.lineTo(hwOut, hdOut - rOut);
      s.quadraticCurveTo(hwOut, hdOut, hwOut - rOut, hdOut);
      s.lineTo(-hwOut + rOut, hdOut);
      s.quadraticCurveTo(-hwOut, hdOut, -hwOut, hdOut - rOut);
      s.lineTo(-hwOut, zFlat);
      s.lineTo(-hwIn, zFlat);
      s.lineTo(-hwIn, hdIn - rIn);
      s.quadraticCurveTo(-hwIn, hdIn, -hwIn + rIn, hdIn);
      s.lineTo(hwIn - rIn, hdIn);
      s.quadraticCurveTo(hwIn, hdIn, hwIn, hdIn - rIn);
      s.lineTo(hwIn, zFlat);
      s.closePath();
    } else {
      // -Z channel (from -zFlat .. -hdOut)
      s.moveTo(-hwOut, -zFlat);
      s.lineTo(-hwOut, -hdOut + rOut);
      s.quadraticCurveTo(-hwOut, -hdOut, -hwOut + rOut, -hdOut);
      s.lineTo(hwOut - rOut, -hdOut);
      s.quadraticCurveTo(hwOut, -hdOut, hwOut, -hdOut + rOut);
      s.lineTo(hwOut, -zFlat);
      s.lineTo(hwIn, -zFlat);
      s.lineTo(hwIn, -hdIn + rIn);
      s.quadraticCurveTo(hwIn, -hdIn, hwIn - rIn, -hdIn);
      s.lineTo(-hwIn + rIn, -hdIn);
      s.quadraticCurveTo(-hwIn, -hdIn, -hwIn, -hdIn + rIn);
      s.lineTo(-hwIn, -zFlat);
      s.closePath();
    }
    return s;
  }

  function buildRectBody(THREE, W_in, D_in, W_out, D_out, L, t_wall, rBore, yTopStub, yBotStub, rTopHole, rBotHole, mats) {
    var grp = new THREE.Group();
    grp.name = 'body_rect';
    var halfL = L * 0.5;
    var hwOut = W_out * 0.5, hdOut = D_out * 0.5;
    var hwIn = W_in * 0.5, hdIn = D_in * 0.5;
    // Keep rOut - t_wall === rIn so zFlat = hdOut - rOut === hdIn - rIn exact equality!
    var rOut = Math.max(t_wall + 0.0012, Math.min(0.009, W_out * 0.12, D_out * 0.12));
    var rIn = rOut - t_wall;
    var zFlat = Math.max(0.004, hdOut - rOut);
    var rHole = Math.min(rBore, Math.max(0.003, zFlat - 0.0012));

    // 1) Front (+Z) and Back (-Z) C-channel rounded corners extruded along Y
    [-1, 1].forEach(function (sz) {
      var chShape = makeCChannelShape(THREE, hwOut, hdOut, hwIn, hdIn, rOut, rIn, zFlat, sz);
      var chGeo = new THREE.ExtrudeGeometry(chShape, { depth: L, bevelEnabled: false, curveSegments: 10 });
      chGeo.rotateX(-Math.PI / 2);
      chGeo.translate(0, -halfL, 0);
      var chMesh = new THREE.Mesh(chGeo, mats.aisi_304_brushed);
      chMesh.name = sz > 0 ? 'shell_rect_back_u' : 'shell_rect_front_u';
      chMesh.castShadow = true;
      chMesh.receiveShadow = true;
      grp.add(chMesh);
    });

    // 2) ±X flat AISI 304 plates pierced with 2 circular Path holes (yTopStub & yBotStub, depth = t_wall)
    var sideShape = new THREE.Shape();
    sideShape.moveTo(-zFlat, -halfL);
    sideShape.lineTo(zFlat, -halfL);
    sideShape.lineTo(zFlat, halfL);
    sideShape.lineTo(-zFlat, halfL);
    sideShape.closePath();

    var hTop = new THREE.Path();
    hTop.absarc(0, yTopStub, rHole, 0, Math.PI * 2, true);
    sideShape.holes.push(hTop);

    var hBot = new THREE.Path();
    hBot.absarc(0, yBotStub, rHole, 0, Math.PI * 2, true);
    sideShape.holes.push(hBot);

    var sideBaseGeo = new THREE.ExtrudeGeometry(sideShape, { depth: t_wall, bevelEnabled: false, curveSegments: 24 });

    var rightGeo = sideBaseGeo.clone();
    rightGeo.rotateY(Math.PI / 2);
    rightGeo.translate(hwIn, 0, 0);
    var rightMesh = new THREE.Mesh(rightGeo, mats.aisi_304_brushed);
    rightMesh.name = 'shell_rect';
    rightMesh.castShadow = true;
    rightMesh.receiveShadow = true;
    grp.add(rightMesh);

    var leftGeo = sideBaseGeo;
    leftGeo.rotateY(-Math.PI / 2);
    leftGeo.translate(-hwIn, 0, 0);
    var leftMesh = new THREE.Mesh(leftGeo, mats.aisi_304_brushed);
    leftMesh.name = 'shell_rect_left';
    leftMesh.castShadow = true;
    leftMesh.receiveShadow = true;
    grp.add(leftMesh);

    // 3) Pierced Top & Bottom TIG-welded end plates (pole holes open for air vent & sludge drain!)
    var rTopH = Math.min(rTopHole || 0.008, hwIn * 0.72, hdIn * 0.72);
    var rBotH = Math.min(rBotHole || 0.008, hwIn * 0.72, hdIn * 0.72);

    function makeCapMesh(holeR, yPos, name) {
      var capShape = makeRoundedRectPath(THREE, W_out + 0.0012, D_out + 0.0012, rOut + 0.0005);
      if (holeR > 0.0015) capShape.holes.push(makeCircleHolePath(THREE, holeR));
      var capGeo = new THREE.ExtrudeGeometry(capShape, {
        depth: t_wall,
        bevelEnabled: true,
        bevelThickness: 0.0008,
        bevelSize: 0.0008,
        bevelSegments: 2,
        curveSegments: 10
      });
      capGeo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(capGeo, mats.aisi_304_weld);
      m.name = name;
      m.position.y = yPos;
      m.castShadow = true;
      return m;
    }

    grp.add(makeCapMesh(rTopH, halfL, 'rect_cap_top'));
    grp.add(makeCapMesh(rBotH, -halfL - t_wall, 'rect_cap_bot'));

    return grp;
  }

  // ---------------------------------------------------------------------------
  // INTERNAL PERFORATED SEPARATOR PLATES & DEFLECTORS (✂️ KESIM CUTAWAY)
  // ---------------------------------------------------------------------------
  function buildInternalSeparator(THREE, isRound, W_in, D_in, L, a, mats) {
    var grp = new THREE.Group();
    grp.name = 'internal_separator';

    var chamberH = Math.max(0.06, L - 0.024);
    var plateW = isRound ? (W_in * 0.88) : (W_in * 0.86);
    var plateD = isRound ? (D_in * 0.82) : (D_in * 0.82);

    // Two parallel perforated AISI 304 flow-calming separator plates along Y
    var xOff = Math.max(0.005, plateW * 0.16);
    [-xOff, xOff].forEach(function (xp, idx) {
      var pGeo = new THREE.BoxGeometry(0.0016, chamberH * 0.84, plateD * 0.84);
      var pm = new THREE.Mesh(pGeo, mats.internal_perf);
      pm.name = 'internal_baffle_' + idx;
      pm.position.set(xp, 0, 0);
      grp.add(pm);

      // Solid top/bottom/front/back frame edges around each perforated plate
      var barH = new THREE.BoxGeometry(0.0024, 0.004, plateD * 0.84);
      [-1, 1].forEach(function (sy) {
        var bm = new THREE.Mesh(barH, mats.aisi_304_inner);
        bm.position.set(xp, sy * chamberH * 0.42, 0);
        grp.add(bm);
      });
    });

    // Horizontal perforated cross-baffles (air coalescing upper disc + sludge trap lower cone)
    var topY = L * 0.5 - a * 0.35;
    var botY = -L * 0.5 + a * 0.35;
    if (isRound) {
      var ringGeo = new THREE.CylinderGeometry(W_in * 0.44, W_in * 0.44, 0.0018, 28);
      var topDisc = new THREE.Mesh(ringGeo, mats.internal_perf);
      topDisc.position.y = topY;
      grp.add(topDisc);

      var coneGeo = new THREE.CylinderGeometry(W_in * 0.22, W_in * 0.45, Math.min(0.024, a * 0.35), 28, 1, true);
      var botCone = new THREE.Mesh(coneGeo, mats.internal_perf);
      botCone.position.y = botY;
      grp.add(botCone);
    } else {
      var topPl = new THREE.Mesh(new THREE.BoxGeometry(W_in * 0.88, 0.0018, D_in * 0.88), mats.internal_perf);
      topPl.position.y = topY;
      grp.add(topPl);

      var botPl = new THREE.Mesh(new THREE.BoxGeometry(W_in * 0.88, 0.0018, D_in * 0.88), mats.internal_perf);
      botPl.position.y = botY;
      grp.add(botPl);
    }

    return grp;
  }

  // ---------------------------------------------------------------------------
  // WALL MOUNTING BRACKETS (AISI 304 STRAP + EPDM PAD + BLENDER WALL PLATE)
  // ---------------------------------------------------------------------------
  function buildBracket(THREE, bundle, isRound, W_out, D_out, yPos, zWall, mats) {
    var bGrp = new THREE.Group();
    bGrp.name = 'wall_bracket';
    bGrp.position.y = yPos;

    var strapW = 0.022;
    var strapT = 0.0025;
    var epdmT = 0.0020;

    if (isRound) {
      var R_out = W_out * 0.5;
      // EPDM rubber vibration pad wrapping back 220° of cylinder
      var epdmGeo = new THREE.CylinderGeometry(R_out + epdmT, R_out + epdmT, strapW - 0.002, 40, 1, true, Math.PI * 0.38, Math.PI * 1.24);
      var epdmMesh = new THREE.Mesh(epdmGeo, mats.epdm_rubber);
      bGrp.add(epdmMesh);

      // AISI 304 stainless clamp strap wrapping cylinder + rear standoff
      var strapGeo = new THREE.CylinderGeometry(R_out + epdmT + strapT, R_out + epdmT + strapT, strapW, 40, 1, true, Math.PI * 0.36, Math.PI * 1.28);
      var strapMesh = new THREE.Mesh(strapGeo, mats.aisi_304_brushed);
      strapMesh.castShadow = true;
      bGrp.add(strapMesh);

      // Clamping ears at ±X + Blender M8 hex clamp bolts
      [-1, 1].forEach(function (sx) {
        var ear = new THREE.Mesh(new THREE.BoxGeometry(0.016, strapW, 0.005), mats.aisi_304_brushed);
        ear.position.set(sx * (R_out + 0.010), 0, 0.006);
        bGrp.add(ear);

        if (bundle.bracket && bundle.bracket.clamp_bolt) {
          var bolt = new THREE.Mesh(decodeGeometry(THREE, bundle.bracket.clamp_bolt, bundle.posScale), mats.stainless_bolt);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(sx * (R_out + 0.012), 0, 0.006);
          bGrp.add(bolt);
        }
      });

      var standLen = Math.max(0.015, (-zWall) - (R_out + epdmT + strapT));
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, standLen), mats.aisi_304_brushed);
      arm.position.set(0, 0, zWall + standLen * 0.5);
      arm.castShadow = true;
      bGrp.add(arm);
    } else {
      var hw = W_out * 0.5, hd = D_out * 0.5;
      // EPDM cushion at rear + sides
      var padBack = new THREE.Mesh(new THREE.BoxGeometry(W_out + 0.004, strapW - 0.002, epdmT), mats.epdm_rubber);
      padBack.position.set(0, 0, -hd - epdmT * 0.5);
      bGrp.add(padBack);
      [-1, 1].forEach(function (sx) {
        var padSide = new THREE.Mesh(new THREE.BoxGeometry(epdmT, strapW - 0.002, hd * 1.35), mats.epdm_rubber);
        padSide.position.set(sx * (hw + epdmT * 0.5), 0, -hd * 0.32);
        bGrp.add(padSide);
      });

      // U-shaped AISI 304 wrap clamp around rear & sides
      var backBar = new THREE.Mesh(new THREE.BoxGeometry(W_out + (epdmT + strapT) * 2, strapW, strapT), mats.aisi_304_brushed);
      backBar.position.set(0, 0, -hd - epdmT - strapT * 0.5);
      backBar.castShadow = true;
      bGrp.add(backBar);

      [-1, 1].forEach(function (sx) {
        var sideBar = new THREE.Mesh(new THREE.BoxGeometry(strapT, strapW, hd * 1.45), mats.aisi_304_brushed);
        sideBar.position.set(sx * (hw + epdmT + strapT * 0.5), 0, -hd * 0.28);
        sideBar.castShadow = true;
        bGrp.add(sideBar);

        if (bundle.bracket && bundle.bracket.clamp_bolt) {
          var bolt = new THREE.Mesh(decodeGeometry(THREE, bundle.bracket.clamp_bolt, bundle.posScale), mats.stainless_bolt);
          bolt.rotation.y = Math.PI / 2;
          bolt.position.set(sx * (hw + epdmT + strapT + 0.001), 0, hd * 0.32);
          bGrp.add(bolt);
        }
      });

      var standLenR = Math.max(0.015, (-zWall) - (hd + epdmT + strapT));
      var armR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, standLenR), mats.aisi_304_brushed);
      armR.position.set(0, 0, zWall + standLenR * 0.5);
      armR.castShadow = true;
      bGrp.add(armR);
    }

    // Blender-sculpted wall flange plate & M10 anchor bolts at z = zWall (1:1, scale = 1,1,1)
    if (bundle.bracket) {
      ['wall_plate', 'wall_bolts'].forEach(function (pk) {
        var dat = bundle.bracket[pk];
        if (!dat) return;
        var m = new THREE.Mesh(decodeGeometry(THREE, dat, bundle.posScale), mats[dat.m] || mats.aisi_304_brushed);
        m.position.set(0, 0, zWall);
        m.castShadow = true;
        bGrp.add(m);
      });
    }

    return bGrp;
  }

  // ---------------------------------------------------------------------------
  // BLENDER 1:1 SUB-ASSEMBLY INSTANTIATOR (0% NON-UNIFORM SCALE!)
  // ---------------------------------------------------------------------------
  function instantiateBlenderGroup(THREE, name, partMap, posScale, mats, opts) {
    var o = opts || {};
    var grp = new THREE.Group();
    grp.name = name;
    var keys = Object.keys(partMap);
    for (var i = 0; i < keys.length; i++) {
      var pk = keys[i];
      if (o.skip && o.skip[pk]) continue;
      var pdat = partMap[pk];
      var geom = decodeGeometry(THREE, pdat, posScale);
      var matKey = (o.matOverride && o.matOverride[pk]) || pdat.m;
      var mat = mats[matKey] || mats.aisi_304_brushed;
      var mesh = new THREE.Mesh(geom, mat);
      mesh.name = name + '_' + pk;
      mesh.castShadow = (matKey !== 'glass_lens');
      mesh.receiveShadow = false;
      if (pk.indexOf('internal_') === 0) {
        mesh.userData.isInternal = true;
      }
      grp.add(mesh);
    }
    return grp;
  }

  // ---------------------------------------------------------------------------
  // ASOSIY BUILDER: buildSeparator(THREE, opts)
  // ---------------------------------------------------------------------------
  function buildSeparator(THREE, opts) {
    var o = opts || {};
    var v = o.v || o;
    var isRound = (o.shape || 'round') !== 'rect';
    var cutaway = !!(o.cutaway || o.isCutaway);

    var isValidCalc = (Number(v.D) > 0) && (Number(v.Bx) > 0) && (Number(v.L) > 0);
    var D_mm = isValidCalc ? Math.max(24, Number(v.D)) : 60.4;
    var dR = Math.round(D_mm);
    var L_mm = isValidCalc ? Number(v.L) : (6 * dR);
    var a_mm = isValidCalc && Number(v.a) > 0 ? Number(v.a) : Math.round(1.5 * dR);
    var c_mm = isValidCalc && Number(v.c) > 0 ? Number(v.c) : (3 * dR);
    var A_cm = isValidCalc ? Math.max(2, Number(v.A) || 5) : 5;
    var Bx_cm = isValidCalc ? Math.max(2, Number(v.Bx) || 6) : 6;
    var dp = isValidCalc ? (Number(v.dp) || 20) : 20;
    if (!PORT_DIMENSIONS_MM[dp]) {
      var avail = Object.keys(PORT_DIMENSIONS_MM).map(Number);
      dp = avail.reduce(function (best, cur) { return Math.abs(cur - dp) < Math.abs(best - dp) ? cur : best; }, 20);
    }
    var dpIn = isValidCalc ? (v.dpIn || '¾″') : '¾″';
    var Q_kw = isValidCalc && Number(v.Q) > 0 ? Number(v.Q) : 24;
    var G_m3h = isValidCalc && Number(v.G) > 0 ? Number(v.G) : 1.032;

    var bundle = getBlenderBundle();
    if (!bundle || !bundle.air_vent || !bundle.ports) {
      throw new Error('[HvacGidrostrelka3D] Blender mesh bazasi (gidrostrelka-blender-meshes.js) yuklanmagan!');
    }

    var tier = (dp >= 65) ? 3 : (dp >= 40 ? 2 : 1);
    var tierSuffix = tier === 3 ? '_t3' : (tier === 2 ? '_t2' : '');
    var ventMap = bundle['air_vent' + tierSuffix] || bundle.air_vent;
    var drainMap = bundle['drain_valve' + tierSuffix] || bundle.drain_valve;
    var thermoMap = bundle['thermometer' + tierSuffix] || bundle.thermometer;
    var plateMap = bundle['nameplate' + tierSuffix] || bundle.nameplate;

    var mats = createMaterials(THREE);
    var ps = bundle.posScale || 50000.0;

    // Metric conversions (mm -> m)
    var s = 0.001;
    var D_in = D_mm * s;
    var t_wall = clamp(0.002 + D_in * 0.014, 0.0025, 0.006);
    var R_in = D_in * 0.5;
    var R_out = R_in + t_wall;
    var L = L_mm * s;
    var a = a_mm * s;
    var c = c_mm * s;
    var h_cap = Math.max(0.012, R_out * 0.52);

    var W_in = A_cm * 0.01;
    var D_in_z = Bx_cm * 0.01;
    var W_out = W_in + 2 * t_wall;
    var D_out_z = D_in_z + 2 * t_wall;

    var portSpec = bundle.ports[String(dp)];
    var portMeta = PORT_DIMENSIONS_MM[dp];
    var rBore = (portMeta.bore * 0.5) * s;
    var yTopStub = L * 0.5 - a;
    var yBotStub = -L * 0.5 + a;

    // Tier-exact pole hole radii for top air-collector & bottom sludge standpipe
    var rTopHole = tier === 3 ? 0.0160 : (tier === 2 ? 0.0100 : 0.0085);
    var rBotHole = tier === 3 ? 0.0185 : (tier === 2 ? 0.0120 : 0.0085);

    var rootGrp = new THREE.Group();
    rootGrp.name = 'GIDROSTRELKA_' + (isRound ? 'ROUND' : 'RECT');

    var outerGrp = new THREE.Group();
    outerGrp.name = 'gs_outer_shell';
    rootGrp.add(outerGrp);

    var internalGrp = new THREE.Group();
    internalGrp.name = 'internal_gs_core';
    rootGrp.add(internalGrp);

    // 1) Main AISI 304 pierced hollow body shell + pierced caps + TIG weld seams
    var bodyGrp = isRound
      ? buildRoundBody(THREE, R_in, R_out, L, h_cap, a, rBore, yTopStub, yBotStub, rTopHole, rBotHole, mats)
      : buildRectBody(THREE, W_in, D_in_z, W_out, D_out_z, L, t_wall, rBore, yTopStub, yBotStub, rTopHole, rBotHole, mats);
    outerGrp.add(bodyGrp);

    // 2) Internal perforated AISI 304 separator plates (visible in ✂️ Kesim & through open port bores!)
    var sepInt = buildInternalSeparator(THREE, isRound, isRound ? D_in : W_in, isRound ? D_in : D_in_z, L, a, mats);
    internalGrp.add(sepInt);

    // 3) Top Air Vent & Bottom Drain Valve (3 factory tiers, 1:1 Blender, 0% scale distortion!)
    var bossRTop = tier === 3 ? 0.024 : (tier === 2 ? 0.016 : 0.0135);
    var bossRBot = tier === 3 ? 0.027 : (tier === 2 ? 0.0185 : 0.0135);
    var yTopSeat, yBotSeat;
    if (isRound) {
      var capDropT = Math.sqrt(Math.max(0.18, 1.0 - Math.pow(Math.min(0.90, bossRTop / R_out), 2)));
      var capDropB = Math.sqrt(Math.max(0.18, 1.0 - Math.pow(Math.min(0.90, bossRBot / R_out), 2)));
      yTopSeat = L * 0.5 + h_cap * capDropT - 0.0006;
      yBotSeat = -(L * 0.5 + h_cap * capDropB - 0.0006);
    } else {
      yTopSeat = L * 0.5 + t_wall;
      yBotSeat = -(L * 0.5 + t_wall);
    }

    var airVentGrp = instantiateBlenderGroup(THREE, 'air_vent', ventMap, ps, mats);
    airVentGrp.position.set(0, yTopSeat, 0);
    var ventFloat = airVentGrp.getObjectByName('air_vent_internal_vent_float');
    if (ventFloat) {
      airVentGrp.remove(ventFloat);
      ventFloat.position.set(0, yTopSeat, 0);
      internalGrp.add(ventFloat);
    }
    outerGrp.add(airVentGrp);

    // 4) Bottom Drain & Sludge Ball Valve (3 factory tiers, 1:1 Blender, 0% scale distortion)
    var drainGrp = instantiateBlenderGroup(THREE, 'drain_valve', drainMap, ps, mats);
    drainGrp.position.set(0, yBotSeat, 0);
    var drainBall = drainGrp.getObjectByName('drain_valve_internal_drain_ball');
    if (drainBall) {
      drainGrp.remove(drainBall);
      drainBall.position.set(0, yBotSeat, 0);
      internalGrp.add(drainBall);
    }
    outerGrp.add(drainGrp);

    // 5) Front Thermometer(s) + Brass Thermowell(s) (Tier 1: 1x Ø63; Tier 2: 2x Ø80; Tier 3: 2x Ø100)
    var bossRTh = tier === 3 ? 0.0185 : (tier === 2 ? 0.0155 : 0.0130);
    var zFrontSeat = isRound
      ? (Math.sqrt(Math.max(0, R_out * R_out - bossRTh * bossRTh)) - 0.0006)
      : (D_out_z * 0.5);
    var armRefs = { air_vent: airVentGrp, drain_valve: drainGrp };
    var thermoGrp = null;

    function mountThermo(name, yPos, useLowNeedle) {
      var skipObj = {};
      if (useLowNeedle && thermoMap.thermo_needle_low) skipObj.thermo_needle = true;
      else if (thermoMap.thermo_needle_low) skipObj.thermo_needle_low = true;
      var tg = instantiateBlenderGroup(THREE, name, thermoMap, ps, mats, { skip: skipObj });
      tg.position.set(0, yPos, zFrontSeat);
      var wm = tg.getObjectByName(name + '_internal_thermowell');
      if (wm) {
        tg.remove(wm);
        wm.position.set(0, yPos, zFrontSeat);
        internalGrp.add(wm);
      }
      outerGrp.add(tg);
      return tg;
    }

    var yThermoMain = Math.min(0.026, c * 0.14);
    if (tier === 1) {
      thermoGrp = mountThermo('thermometer', yThermoMain, false);
      armRefs.thermometer = thermoGrp;
    } else {
      var yHot = c * 0.36;
      var yCold = -c * 0.36;
      var thHot = mountThermo('thermometer_hot', yHot, false);
      var thCold = mountThermo('thermometer_cold', yCold, true);
      thermoGrp = thHot;
      armRefs.thermometer = thHot;
      armRefs.thermometer_hot = thHot;
      armRefs.thermometer_cold = thCold;
    }

    // 6) Factory Nameplate (HVAC PRO · AISI 304) — centered between upper & lower dials in Tier 2/3
    var bodyFrontW = isRound ? R_out * 2 : W_out;
    var npTex = makeCanvasTexture(THREE, 512, 232, function (ctx, w, h) {
      drawNameplate(ctx, w, h, {
        sizeLine: (isRound ? ('Ø' + dR) : (A_cm + '×' + Bx_cm + 'cm')) + ' · L=' + L_mm + 'mm',
        connLine: 'Q=' + Q_kw.toFixed(1) + 'kW · DN' + dp + ' (' + dpIn + ')'
      });
    }, null, false);
    var npMats = Object.assign({}, mats);
    if (npTex) {
      npMats.nameplate_mat = new THREE.MeshStandardMaterial({
        map: npTex,
        roughness: 0.34,
        metalness: 0.35,
        envMapIntensity: 0.55
      });
    } else {
      npMats.nameplate_mat = mats.aisi_304_weld;
    }
    var yNameplate = (tier === 1)
      ? (yThermoMain - Math.min(0.064, Math.max(0.056, c * 0.28)))
      : 0.0;
    var canFitPlate = (L >= 0.24) && (bodyFrontW >= 0.044);
    var plateGrp = null;
    if (canFitPlate) {
      plateGrp = instantiateBlenderGroup(THREE, 'nameplate', plateMap, ps, npMats);
      var zPlateSeat = isRound ? (R_out + (tier > 1 ? 0.0014 : 0.0006)) : (D_out_z * 0.5 + 0.0004);
      if (tier === 1 && ((isRound && bodyFrontW < 0.072) || (!isRound && W_out < 0.052))) {
        plateGrp.rotation.z = Math.PI / 2;
        yNameplate = yThermoMain - Math.min(0.074, Math.max(0.066, c * 0.34));
      }
      plateGrp.position.set(0, yNameplate, zPlateSeat);
      outerGrp.add(plateGrp);
    }

    // 7) 4 Connection Ports (1:1 Blender ISO 228 / PN16 Flange, 0% scale distortion!)
    var rPipe = (portMeta.pipeOD * 0.5) * s;
    var xPortBase = isRound
      ? (Math.sqrt(Math.max(0, R_out * R_out - rPipe * rPipe)) - 0.0008)
      : (W_out * 0.5);

    var portDefs = [
      { id: 'port_lt', dir: -1, y: yTopStub, hot: true },
      { id: 'port_lb', dir: -1, y: yBotStub, hot: false },
      { id: 'port_rt', dir: 1,  y: yTopStub, hot: true },
      { id: 'port_rb', dir: 1,  y: yBotStub, hot: false }
    ];
    var ports = {};
    if (plateGrp) armRefs.nameplate = plateGrp;

    portDefs.forEach(function (pd) {
      var pGrp = instantiateBlenderGroup(THREE, pd.id, portSpec, ps, mats, {
        matOverride: { ring: pd.hot ? 'indicator_hot' : 'indicator_cold' }
      });
      pGrp.position.set(pd.dir * xPortBase, pd.y, 0);
      if (pd.dir < 0) pGrp.rotation.y = Math.PI;
      outerGrp.add(pGrp);
      armRefs[pd.id] = pGrp;

      var xEnd = pd.dir * (xPortBase + portMeta.totalLen * s);
      ports[pd.id] = { pos: [xEnd, pd.y, 0], dir: [pd.dir, 0, 0], dn: dp, hot: pd.hot };
    });

    // 8) Dual Wall Mounting Brackets (AISI 304 + EPDM + Blender Wall Flange & M10 Bolts)
    var zWall = -(Math.max(R_out, D_out_z * 0.5) + 0.048);
    var yBrkTop = L * 0.5 - a * 0.36;
    var yBrkBot = -L * 0.5 + a * 0.36;
    var brkTop = buildBracket(THREE, bundle, isRound, isRound ? R_out * 2 : W_out, isRound ? R_out * 2 : D_out_z, yBrkTop, zWall, mats);
    brkTop.name = 'bracket_top';
    var brkBot = buildBracket(THREE, bundle, isRound, isRound ? R_out * 2 : W_out, isRound ? R_out * 2 : D_out_z, yBrkBot, zWall, mats);
    brkBot.name = 'bracket_bot';
    outerGrp.add(brkTop);
    outerGrp.add(brkBot);
    armRefs.bracket_top = brkTop;
    armRefs.bracket_bot = brkBot;

    // 9) Cutaway (✂️ Kesim) clipping plane support (slices front z > 0 on outer shell, keeps internals visible!)
    // Clone materials on internalGrp so clearing clippingPlanes never strips clipping from outerGrp shared materials!
    internalGrp.traverse(function (ch) {
      if (ch.isMesh && ch.material && !ch.userData._ownInternalMat) {
        ch.material = ch.material.clone();
        ch.userData._ownInternalMat = true;
      }
    });
    var cutPlane = o.cutawayPlane || new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0002);
    var applyCutaway = function (active) {
      outerGrp.traverse(function (ch) {
        if (ch.isMesh && ch.material) {
          ch.material.clipShadows = false;
          ch.material.clippingPlanes = active ? [cutPlane] : null;
          ch.material.needsUpdate = true;
        }
      });
      internalGrp.traverse(function (ch) {
        if (ch.isMesh && ch.material) {
          ch.material.clippingPlanes = null;
          ch.material.needsUpdate = true;
        }
      });
    };
    if (cutaway) applyCutaway(true);

    rootGrp.updateMatrixWorld(true);
    var bbox = new THREE.Box3().setFromObject(rootGrp);
    var sz = new THREE.Vector3();
    bbox.getSize(sz);
    var dimensionsMm = {
      x: Math.round(sz.x * 10000) / 10,
      y: Math.round(sz.y * 10000) / 10,
      z: Math.round(sz.z * 10000) / 10,
      bodyD: dR,
      bodyW: A_cm * 10,
      bodyBx: Bx_cm * 10,
      bodyL: L_mm,
      dn: dp,
      dpIn: dpIn
    };

    rootGrp.userData.ports = ports;
    rootGrp.userData.armatures = armRefs;
    rootGrp.userData.dimensionsMm = dimensionsMm;
    rootGrp.userData.setCutaway = applyCutaway;
    rootGrp.userData.spec = {
      shape: isRound ? 'round' : 'rect',
      Q: Q_kw,
      G: G_m3h,
      D: D_mm,
      dR: dR,
      A: A_cm,
      Bx: Bx_cm,
      L: L_mm,
      a: a_mm,
      c: c_mm,
      dp: dp,
      dpIn: dpIn,
      isFlange: portMeta.type === 'flange',
      tier: tier
    };

    return {
      object: rootGrp,
      group: rootGrp,
      outerGroup: outerGrp,
      internalGroup: internalGrp,
      ports: ports,
      armatures: armRefs,
      dimensionsMm: dimensionsMm,
      spec: rootGrp.userData.spec,
      setCutaway: applyCutaway
    };
  }

  function disposeObject(root) {
    if (!root || typeof root.traverse !== 'function') return;
    var shared = _sharedTextures;
    root.traverse(function (obj) {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
      if (obj.material) {
        var ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach(function (m) {
          if (!m) return;
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'alphaMap'].forEach(function (k) {
            if (m[k] && typeof m[k].dispose === 'function') {
              if (shared && (m[k] === shared.brushBump || m[k] === shared.brushRough || m[k] === shared.perfAlpha)) return;
              m[k].dispose();
            }
          });
          if (typeof m.dispose === 'function') m.dispose();
        });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  function create(THREE, opt) {
    var T = THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
    if (!T) throw new Error('[HvacGidrostrelka3D] THREE uzatilishi shart');
    var defaults = opt || {};
    return {
      PORT_DIMENSIONS_MM: PORT_DIMENSIONS_MM,
      buildSeparator: function (opts) { return buildSeparator(T, Object.assign({}, defaults, opts)); },
      disposeObject: disposeObject
    };
  }

  return {
    version: '1.0.0',
    PORT_DIMENSIONS_MM: PORT_DIMENSIONS_MM,
    create: create,
    buildSeparator: function (opts) {
      var T = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : (typeof globalThis !== 'undefined' ? globalThis.THREE : null));
      if (!T) throw new Error('[HvacGidrostrelka3D] THREE topilmadi');
      return buildSeparator(T, opts);
    },
    disposeObject: disposeObject
  };
}));
