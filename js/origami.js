// 3D Model 279 Origami Paper Airplane renderer (Blood 0.0.28 Wasm + WebGL2 + Canvas2D fallback)
// Drives the Hero plane and the four section main gliders with acrobatic maneuvers and dotted trails.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };

  // =========================================================================
  // 1. BLOOD 0.0.28 WASM LOADER (with pure-JS origami mesh fallback)
  // =========================================================================
  function loadBloodOrigami() {
    const bytes = Uint8Array.from(atob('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'), c => c.charCodeAt(0));
    const exports = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    exports.__wasm_call_ctors?.();
    const maxVerts = exports.origami_max_verts() >>> 0;
    const stride = exports.origami_vert_stride() >>> 0;
    const addr = exports.blood_alloc(maxVerts * stride * 4, 16) >>> 0;
    if (!addr) throw new Error('blood_alloc failed');
    return {
      maxVerts,
      stride,
      build(fold, flex, ripple, pleat) {
        const count = exports.origami_build_plane(fold, flex, ripple, pleat, addr, maxVerts * stride) >>> 0;
        return {
          count,
          data: new Float32Array(exports.memory.buffer, addr, count * stride)
        };
      }
    };
  }

  function loadJsFallbackOrigami() {
    const stride = 12;
    const out = new Float32Array(256 * stride);
    const stationsZ = [-1.08, -0.44, 0.22, 0.90, 1.58];
    const tapers = [1.0, 0.74, 0.48, 0.22, 0.0];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    function emit(vc, a, b, c, mat, tone, flags) {
      const cr = cross(sub(b, a), sub(c, a));
      const len = Math.hypot(cr[0], cr[1], cr[2]);
      if (len < 1e-6) return vc;
      const n = [cr[0] / len, cr[1] / len, cr[2] / len];
      const pts = [[a, 1, 0, 0], [b, 0, 1, 0], [c, 0, 0, 1]];
      for (let i = 0; i < 3; i++) {
        const o = (vc + i) * stride, p = pts[i][0];
        out[o] = p[0]; out[o + 1] = p[1]; out[o + 2] = p[2];
        out[o + 3] = n[0]; out[o + 4] = n[1]; out[o + 5] = n[2];
        out[o + 6] = pts[i][1]; out[o + 7] = pts[i][2]; out[o + 8] = pts[i][3];
        out[o + 9] = mat; out[o + 10] = tone; out[o + 11] = flags;
      }
      return vc + 3;
    }
    function emitSide(vc, a, b, c, side, mat, tone, flags) {
      return side >= 0 ? emit(vc, a, b, c, mat, tone, flags) : emit(vc, a, c, b, mat, tone, flags);
    }
    return {
      maxVerts: 256,
      stride,
      build(_fold, flex, ripple, pleat) {
        let vc = 0;
        for (const side of [1, -1]) {
          const pts = [];
          for (let s = 0; s < 5; s++) {
            const z = stationsZ[s], t = tapers[s];
            const zk = s === 0 ? z + 0.16 : z, zr = s === 0 ? z + 0.04 : z;
            const zm = s === 0 ? z - 0.01 : z, zo = s === 0 ? z - 0.06 : z;
            const zt = s === 0 ? z - 0.15 : z - 0.02;
            const pk = [0, -0.31 * t, zk];
            const pr = [side * 0.315 * t * Math.cos(1.445), pk[1] + 0.315 * t * Math.sin(1.445), zr];
            const ps = s === 1 ? 1 : s === 2 ? -1 : s === 3 ? 0.6 : 0;
            const pl = ps * 0.019 * t * pleat;
            const ai = 0.125 + flex * 0.10 + ripple * 0.04;
            const pm = [pr[0] + side * 0.415 * t * Math.cos(ai), pr[1] + 0.415 * t * Math.sin(ai) + pl, zm];
            const ao = ai - 0.085 + flex * 0.15 + ripple * 0.065;
            const po = [pm[0] + side * 0.375 * t * Math.cos(ao), pm[1] + 0.375 * t * Math.sin(ao) - pl * 0.4, zo];
            const at = ao + 1.28 + ripple * 0.055;
            const pt = [po[0] + side * 0.215 * t * Math.cos(at), po[1] + 0.215 * t * Math.sin(at), zt];
            pts.push([pk, pr, pm, po, pt]);
          }
          const nose = pts[4][0];
          for (let strip = 0; strip < 4; strip++) {
            for (let s = 0; s < 3; s++) {
              const f0 = pts[s + 1][strip], f1 = pts[s + 1][strip + 1];
              const b0 = pts[s][strip], b1 = pts[s][strip + 1];
              vc = emitSide(vc, f0, f1, b0, side, 0, 0.015 * ((s + strip) % 3 - 1), 7);
              vc = emitSide(vc, f1, b1, b0, side, 0, -0.015 * ((s + strip) % 3 - 1), 7);
            }
            vc = emitSide(vc, nose, pts[3][strip + 1], pts[3][strip], side, 0, 0.01, 7);
          }
          const hFore = add(mix(pts[3][1], pts[3][2], 0.72), [0, 0.019, 0]);
          const hAft = add(mix(pts[1][1], pts[1][2], 0.76), [0, 0.019, 0]);
          const fTip = add(mix(pts[2][1], pts[1][1], 0.35), [side * 0.018, 0.028, 0]);
          const nLift = add(nose, [0, 0.009, -0.025]);
          vc = emitSide(vc, nLift, hFore, fTip, side, 1, 0, 20);
          vc = emitSide(vc, hFore, hAft, fTip, side, 1, 0, 28);
          const lNose = add(mix(nose, pts[3][1], 0.42), [0, 0.031, 0]);
          const lOut = add(mix(pts[3][1], pts[3][2], 0.38), [0, 0.031, -0.14]);
          const lBack = add(mix(pts[3][1], pts[2][1], 0.62), [side * 0.012, 0.035, 0]);
          vc = emitSide(vc, lNose, lOut, lBack, side, 2, 0, 56);
        }
        return { count: vc, data: out.subarray(0, vc * stride) };
      }
    };
  }

  let meshEngine;
  try { meshEngine = loadBloodOrigami(); } catch { meshEngine = loadJsFallbackOrigami(); }

  // =========================================================================
  // 2. SINGLE SHARED OFFSCREEN 3D RENDERER (WebGL2 Model 279 + 2D Fallback)
  // =========================================================================
  const SPRITE_PX = 288;

  const VS_300 = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 a_pos;
  layout(location = 1) in vec3 a_norm;
  layout(location = 2) in vec3 a_bary;
  layout(location = 3) in vec3 a_meta;

  uniform mat3 u_rot;
  uniform mat4 u_proj;

  out vec3 v_world;
  out vec3 v_norm;
  out vec3 v_bary;
  out vec3 v_meta;

  void main() {
    vec3 p = u_rot * a_pos;
    v_world = p;
    v_norm = normalize(u_rot * a_norm);
    v_bary = a_bary;
    v_meta = a_meta;
    gl_Position = u_proj * vec4(p.x, p.y, p.z - 5.15, 1.0);
  }`;

  const FS_300 = `#version 300 es
  precision highp float;
  in vec3 v_world;
  in vec3 v_norm;
  in vec3 v_bary;
  in vec3 v_meta;

  uniform vec3 u_light_dir;
  uniform vec3 u_front_col;
  uniform vec3 u_back_col;
  uniform vec3 u_dart_col;
  uniform vec3 u_accent_col;
  uniform vec3 u_crease_f;
  uniform vec3 u_crease_b;
  uniform vec3 u_hem_f;
  uniform vec3 u_hem_b;
  out vec4 fragColor;

  vec3 filmic(vec3 c) {
    vec3 hi = vec3(0.88) + 0.14 * (c - 0.88) / (0.14 + max(c - 0.88, vec3(0.0)));
    return mix(c, hi, step(vec3(0.88), c));
  }

  void main() {
    float mat = floor(v_meta.x + 0.5);
    float tone = v_meta.y;
    vec3 N = gl_FrontFacing ? normalize(v_norm) : -normalize(v_norm);
    vec3 V = normalize(vec3(0.0, 0.0, 5.15) - v_world);
    vec3 L = normalize(u_light_dir);

    vec3 baseCol;
    vec3 creaseCol;
    vec3 hemCol;
    if (mat > 1.5) {
      baseCol = u_accent_col;
      creaseCol = u_accent_col * 0.78;
      hemCol = u_accent_col * 0.68;
    } else if (mat > 0.5) {
      baseCol = gl_FrontFacing ? u_dart_col : u_front_col;
      creaseCol = gl_FrontFacing ? u_crease_b : u_crease_f;
      hemCol = gl_FrontFacing ? u_hem_b : u_hem_f;
    } else {
      baseCol = gl_FrontFacing ? u_front_col : u_back_col;
      creaseCol = gl_FrontFacing ? u_crease_f : u_crease_b;
      hemCol = gl_FrontFacing ? u_hem_f : u_hem_b;
    }

    baseCol *= (1.0 + tone * 1.15);

    float ndl = dot(L, N);
    vec3 amb = vec3(0.60, 0.56, 0.59) + vec3(0.12, 0.15, 0.17) * N.y;
    vec3 key = vec3(0.56, 0.53, 0.45) * max(0.0, ndl);
    vec3 bounce = u_back_col * (0.11 * max(0.0, -ndl));
    vec3 outCol = baseCol * (amb + key) + bounce + baseCol * (0.08 * max(0.0, -ndl));

    float fres = pow(1.0 - max(0.0, dot(N, V)), 3.6);
    vec3 rimDir = normalize(vec3(-0.55, 0.68, 0.48));
    outCol += vec3(0.18, 0.13, 0.06) * (max(0.0, dot(N, rimDir)) * fres);

    // Analytical screen-space antialiased origami mountain/valley creases & turned edge hems
    int flags = int(floor(v_meta.z + 0.5));
    vec3 fw = max(fwidth(v_bary), vec3(0.0005));
    vec3 edgeDist = v_bary / fw;

    float c0 = ((flags & 1) != 0) ? (1.0 - smoothstep(0.55, 1.75, edgeDist.x)) : 0.0;
    float c1 = ((flags & 2) != 0) ? (1.0 - smoothstep(0.55, 1.75, edgeDist.y)) : 0.0;
    float c2 = ((flags & 4) != 0) ? (1.0 - smoothstep(0.55, 1.75, edgeDist.z)) : 0.0;
    float creaseMask = max(c0, max(c1, c2));

    float h0 = ((flags & 8) != 0) ? (1.0 - smoothstep(0.95, 2.50, edgeDist.x)) : 0.0;
    float h1 = ((flags & 16) != 0) ? (1.0 - smoothstep(0.95, 2.50, edgeDist.y)) : 0.0;
    float h2 = ((flags & 32) != 0) ? (1.0 - smoothstep(0.95, 2.50, edgeDist.z)) : 0.0;
    float hemMask = max(h0, max(h1, h2));

    outCol = mix(outCol, creaseCol * (0.86 + 0.20 * max(0.0, ndl)), creaseMask * 0.52);
    outCol = mix(outCol, hemCol * (0.90 + 0.14 * max(0.0, ndl)), hemMask * 0.72);

    outCol = filmic(outCol);
    fragColor = vec4(outCol, 1.0);
  }`;

  // Palettes: 0 = Main Hero Model 279 (Marfim & Rubi); 1..6 = Maria Silva logo palette for small 3D planes!
  const HERO_PALETTE = {
    front: [1.000, 0.961, 0.855],
    back: [0.937, 0.204, 0.149],
    dart: [0.937, 0.204, 0.149],
    accent: [1.000, 0.698, 0.176],
    creaseF: [0.810, 0.590, 0.430],
    creaseB: [1.000, 0.630, 0.430],
    hemF: [0.760, 0.550, 0.400],
    hemB: [1.000, 0.945, 0.805]
  };
  const SMALL_PALETTES = [
    // 0: Logo Green (#08a262) + Washi Ivory collar + Logo Yellow lock (#ffcf34)
    {
      front: [0.031, 0.635, 0.384], back: [0.018, 0.420, 0.265], dart: [1.000, 0.965, 0.860], accent: [1.000, 0.812, 0.204],
      creaseF: [0.580, 0.900, 0.760], creaseB: [0.780, 0.620, 0.460], hemF: [0.840, 0.970, 0.900], hemB: [0.025, 0.460, 0.290]
    },
    // 1: Logo Yellow (#ffcf34) + Logo Red collar (#ea3646) + Logo Green lock (#08a262)
    {
      front: [1.000, 0.812, 0.204], back: [0.920, 0.565, 0.080], dart: [0.918, 0.212, 0.275], accent: [0.031, 0.635, 0.384],
      creaseF: [0.830, 0.560, 0.100], creaseB: [1.000, 0.720, 0.620], hemF: [0.820, 0.540, 0.080], hemB: [1.000, 0.950, 0.820]
    },
    // 2: Logo Sky Blue (#08afe3) + Washi Ivory collar + Logo Yellow lock (#ffcf34)
    {
      front: [0.031, 0.686, 0.890], back: [0.035, 0.440, 0.670], dart: [1.000, 0.965, 0.860], accent: [1.000, 0.812, 0.204],
      creaseF: [0.680, 0.910, 0.980], creaseB: [0.760, 0.620, 0.480], hemF: [0.860, 0.965, 1.000], hemB: [0.035, 0.460, 0.680]
    },
    // 3: Logo Red (#ea3646) + Washi Ivory collar + Logo Yellow lock (#ffcf34)
    {
      front: [0.918, 0.212, 0.275], back: [0.660, 0.115, 0.175], dart: [1.000, 0.965, 0.860], accent: [1.000, 0.812, 0.204],
      creaseF: [1.000, 0.640, 0.620], creaseB: [0.780, 0.610, 0.480], hemF: [1.000, 0.940, 0.840], hemB: [0.720, 0.140, 0.210]
    },
    // 4: Brand Teal (#00897b) + Logo Yellow collar (#ffcf34) + Logo Red lock (#ea3646)
    {
      front: [0.040, 0.560, 0.515], back: [0.025, 0.365, 0.340], dart: [1.000, 0.812, 0.204], accent: [0.918, 0.212, 0.275],
      creaseF: [0.600, 0.890, 0.850], creaseB: [0.840, 0.580, 0.120], hemF: [0.850, 0.970, 0.950], hemB: [0.025, 0.390, 0.360]
    },
    // 5: Washi Ivory (#fff5d8) + Logo Red collar (#ea3646) + Logo Sky Blue lock (#08afe3)
    {
      front: [1.000, 0.961, 0.855], back: [0.918, 0.212, 0.275], dart: [0.918, 0.212, 0.275], accent: [0.031, 0.686, 0.890],
      creaseF: [0.810, 0.590, 0.430], creaseB: [1.000, 0.640, 0.600], hemF: [0.760, 0.550, 0.400], hemB: [1.000, 0.945, 0.805]
    }
  ];

  function createWebGL2Renderer() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SPRITE_PX;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true
    });
    if (!gl) return null;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VS_300);
    const fs = compile(gl.FRAGMENT_SHADER, FS_300);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, meshEngine.maxVerts * meshEngine.stride * 4, gl.DYNAMIC_DRAW);
    const strideBytes = meshEngine.stride * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, strideBytes, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, strideBytes, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, strideBytes, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, strideBytes, 36);
    gl.bindVertexArray(null);

    const uRot = gl.getUniformLocation(prog, 'u_rot');
    const uProj = gl.getUniformLocation(prog, 'u_proj');
    const uLight = gl.getUniformLocation(prog, 'u_light_dir');
    const uPal = {
      front: gl.getUniformLocation(prog, 'u_front_col'),
      back: gl.getUniformLocation(prog, 'u_back_col'),
      dart: gl.getUniformLocation(prog, 'u_dart_col'),
      accent: gl.getUniformLocation(prog, 'u_accent_col'),
      creaseF: gl.getUniformLocation(prog, 'u_crease_f'),
      creaseB: gl.getUniformLocation(prog, 'u_crease_b'),
      hemF: gl.getUniformLocation(prog, 'u_hem_f'),
      hemB: gl.getUniformLocation(prog, 'u_hem_b')
    };

    const fovy = 0.68, f = 1 / Math.tan(fovy * 0.5), near = 0.2, far = 20.0, nf = 1 / (near - far);
    const proj = new Float32Array([
      f, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
    const light = [-0.46, 0.72, 0.52];
    const ll = Math.hypot(light[0], light[1], light[2]);
    light[0] /= ll; light[1] /= ll; light[2] /= ll;

    let lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    return {
      canvas,
      isLost: () => lost || gl.isContextLost(),
      draw(rot3, flex, ripple, pal = HERO_PALETTE) {
        const mesh = meshEngine.build(1.0, flex, ripple, 1.0);
        gl.viewport(0, 0, SPRITE_PX, SPRITE_PX);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.useProgram(prog);
        gl.uniformMatrix3fv(uRot, false, rot3);
        gl.uniformMatrix4fv(uProj, false, proj);
        gl.uniform3fv(uLight, light);
        gl.uniform3fv(uPal.front, pal.front);
        gl.uniform3fv(uPal.back, pal.back);
        gl.uniform3fv(uPal.dart, pal.dart);
        gl.uniform3fv(uPal.accent, pal.accent);
        gl.uniform3fv(uPal.creaseF, pal.creaseF);
        gl.uniform3fv(uPal.creaseB, pal.creaseB);
        gl.uniform3fv(uPal.hemF, pal.hemF);
        gl.uniform3fv(uPal.hemB, pal.hemB);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        gl.bindVertexArray(null);
        return canvas;
      }
    };
  }

  // Pure Canvas2D 3D fallback when WebGL2 is unavailable
  function createCanvas2DFallback() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SPRITE_PX;
    const ctx = canvas.getContext('2d');
    const light = [-0.46, 0.72, 0.52];
    const ll = Math.hypot(light[0], light[1], light[2]);
    light[0] /= ll; light[1] /= ll; light[2] /= ll;
    const tris = [];
    return {
      canvas,
      isLost: () => false,
      draw(rot3, flex, ripple, pal = HERO_PALETTE) {
        const mesh = meshEngine.build(1.0, flex, ripple, 1.0);
        const d = mesh.data, st = meshEngine.stride;
        ctx.clearRect(0, 0, SPRITE_PX, SPRITE_PX);
        tris.length = 0;
        const r0 = rot3[0], r1 = rot3[1], r2 = rot3[2];
        const r3 = rot3[3], r4 = rot3[4], r5 = rot3[5];
        const r6 = rot3[6], r7 = rot3[7], r8 = rot3[8];
        const focal = SPRITE_PX * 1.48, camZ = 5.15, half = SPRITE_PX * 0.5;

        for (let i = 0; i < mesh.count; i += 3) {
          const pts = [];
          let zSum = 0;
          for (let k = 0; k < 3; k++) {
            const o = (i + k) * st;
            const px = d[o], py = d[o + 1], pz = d[o + 2];
            const wx = r0 * px + r3 * py + r6 * pz;
            const wy = r1 * px + r4 * py + r7 * pz;
            const wz = r2 * px + r5 * py + r8 * pz;
            const persp = focal / Math.max(0.5, camZ - wz);
            pts.push([half + wx * persp, half - wy * persp]);
            zSum += wz;
          }
          const o0 = i * st;
          const nx = r0 * d[o0 + 3] + r3 * d[o0 + 4] + r6 * d[o0 + 5];
          const ny = r1 * d[o0 + 3] + r4 * d[o0 + 4] + r7 * d[o0 + 5];
          const nz = r2 * d[o0 + 3] + r5 * d[o0 + 4] + r8 * d[o0 + 5];
          const area = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
          const front = area < 0;
          const mat = Math.round(d[o0 + 9]);
          const tone = d[o0 + 10];
          const sign = front ? 1 : -1;
          const ndl = Math.max(0, (nx * light[0] + ny * light[1] + nz * light[2]) * sign);
          const lit = 0.64 + 0.44 * ndl;
          let c;
          if (mat === 2) c = pal.accent;
          else if (mat === 1) c = front ? pal.dart : pal.front;
          else c = front ? pal.front : pal.back;
          const sCol = front ? pal.creaseF : pal.creaseB;
          const zBias = mat === 2 ? 0.09 : mat === 1 ? 0.045 : 0;
          tris.push({
            pts,
            z: zSum / 3 + (front ? zBias : -zBias),
            fill: `rgb(${Math.min(255, Math.round(c[0] * 255 * lit * (1 + tone)))},${Math.min(255, Math.round(c[1] * 255 * lit * (1 + tone)))},${Math.min(255, Math.round(c[2] * 255 * lit * (1 + tone)))})`,
            stroke: `rgba(${Math.round(sCol[0] * 255)},${Math.round(sCol[1] * 255)},${Math.round(sCol[2] * 255)},0.55)`
          });
        }
        tris.sort((a, b) => a.z - b.z);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.05;
        for (const t of tris) {
          ctx.beginPath();
          ctx.moveTo(t.pts[0][0], t.pts[0][1]);
          ctx.lineTo(t.pts[1][0], t.pts[1][1]);
          ctx.lineTo(t.pts[2][0], t.pts[2][1]);
          ctx.closePath();
          ctx.fillStyle = t.fill;
          ctx.fill();
          ctx.strokeStyle = t.stroke;
          ctx.stroke();
        }
        return canvas;
      }
    };
  }

  let renderer3d = createWebGL2Renderer() || createCanvas2DFallback();
  function getRenderer() {
    if (renderer3d.isLost()) renderer3d = createCanvas2DFallback();
    return renderer3d;
  }

  // =========================================================================
  // 3. ACROBATIC MANEUVER CHOREOGRAPHY (C1 Closed Cubic Hermite Splines)
  // =========================================================================
  // Waypoint: { x, y, z, vx, vy, vz, dur, roll (spins), loop (0..1), rock (wing-rock amp) }
  // Adding a circular vertical loop-the-loop helper that stays round at any aspect ratio.
  function addLoop(list, cx, cy, rPx, W, H, dir, durTotal) {
    const rx = rPx / Math.max(120, W);
    const ry = rPx / Math.max(64, H);
    const v = 1.55; // speed multiplier matching circle tangent (2*pi/4 ~= 1.57)
    const seg = durTotal / 4;
    const vx = (dir * rx * v) / seg;
    const vy = (ry * v) / seg;
    // Bottom entry -> side climb -> inverted peak -> side dive -> bottom exit
    list.push({ x: cx - dir * rx * 0.14, y: cy + ry, z: 0.04, vx, vy: 0, vz: 0.05, dur: seg, roll: 0, loop: 1, rock: 0 });
    list.push({ x: cx + dir * rx, y: cy, z: 0.14, vx: 0, vy: -vy, vz: 0.04, dur: seg, roll: 0, loop: 1, rock: 0 });
    list.push({ x: cx, y: cy - ry, z: 0.06, vx: -vx, vy: 0, vz: -0.06, dur: seg, roll: 0, loop: 1, rock: 0 });
    list.push({ x: cx - dir * rx, y: cy, z: -0.06, vx: 0, vy: vy, vz: -0.04, dur: seg, roll: 0, loop: 1, rock: 0 });
    list.push({ x: cx + dir * rx * 0.18, y: cy + ry, z: 0.02, vx, vy: 0, vz: 0.03, dur: seg * 1.15, roll: 0, loop: 0, rock: 0 });
  }

  function buildHeroRoutine(W, H) {
    const rLoop = Math.min(W, H) * 0.155;
    const w = [];
    // 1. Swoop into upper-right sky -> Full 360° Vertical Loop-the-Loop
    addLoop(w, 0.72, 0.34, rLoop, W, H, 1, 4.4);
    // 2. Sweeping high arc right-to-left with 360° Aileron Barrel Roll
    w[w.length - 1].dur = 1.9;
    w.push({ x: 0.87, y: 0.25, z: 0.12, vx: -0.08, vy: -0.10, vz: 0.04, dur: 2.9, roll: 1, loop: 0, rock: 0 });
    // 3. Diagonal dive across top-left -> Inclined Figure-8 (left lobe -> center -> right lobe)
    w.push({ x: 0.30, y: 0.22, z: -0.08, vx: -0.22, vy: 0.14, vz: -0.05, dur: 2.2, roll: 0, loop: 0, rock: 0 });
    w.push({ x: 0.16, y: 0.56, z: 0.16, vx: 0.18, vy: 0.12, vz: 0.08, dur: 2.5, roll: 0, loop: 0, rock: 0.32 });
    w.push({ x: 0.56, y: 0.50, z: 0.22, vx: 0.24, vy: -0.14, vz: -0.04, dur: 2.1, roll: -1, loop: 0, rock: 0 });
    w.push({ x: 0.86, y: 0.56, z: -0.05, vx: -0.10, vy: 0.18, vz: -0.06, dur: 2.2, roll: 0, loop: 0, rock: 0 });
    // 4. Sweeping lower S-climb with joyful wing-rock back into loop entry
    w.push({ x: 0.42, y: 0.76, z: 0.14, vx: -0.18, vy: -0.08, vz: 0.05, dur: 2.3, roll: 0, loop: 0, rock: 0.35 });
    w.push({ x: 0.36, y: 0.44, z: 0.08, vx: 0.22, vy: 0.02, vz: 0.0, dur: 2.0, roll: 0, loop: 0, rock: 0 });
    return finalizeRoutine(w);
  }

  function buildGliderRoutine(index, W, H) {
    const rLoop = Math.min(H * 0.22, W * 0.115);
    const w = [];
    if (index === 0) {
      // About: Sweeping Barrel Roll -> Center Loop-the-Loop -> Banked return with wing-rock
      w.push({ x: 0.12, y: 0.58, z: 0.05, vx: 0.18, vy: -0.04, vz: 0.04, dur: 2.6, roll: 1, loop: 0, rock: 0 });
      addLoop(w, 0.52, 0.52, rLoop, W, H, 1, 3.6);
      w[w.length - 1].dur = 2.4;
      w.push({ x: 0.88, y: 0.46, z: -0.08, vx: -0.10, vy: -0.12, vz: -0.04, dur: 2.7, roll: 0, loop: 0, rock: 0.35 });
      w.push({ x: 0.46, y: 0.40, z: 0.12, vx: -0.22, vy: 0.08, vz: 0.03, dur: 2.7, roll: -1, loop: 0, rock: 0 });
    } else if (index === 1) {
      // Activities: Wide Figure-8 -> Right Loop-the-Loop -> Fast Barrel Roll pass
      w.push({ x: 0.14, y: 0.42, z: 0.08, vx: 0.22, vy: 0.08, vz: 0.04, dur: 2.6, roll: 0, loop: 0, rock: 0.3 });
      w.push({ x: 0.48, y: 0.64, z: -0.06, vx: 0.22, vy: -0.04, vz: -0.04, dur: 2.0, roll: 0, loop: 0, rock: 0 });
      addLoop(w, 0.74, 0.52, rLoop, W, H, 1, 3.5);
      w[w.length - 1].dur = 2.2;
      w.push({ x: 0.88, y: 0.42, z: 0.10, vx: -0.22, vy: 0.05, vz: 0.02, dur: 2.8, roll: 1, loop: 0, rock: 0 });
      w.push({ x: 0.42, y: 0.64, z: 0.04, vx: -0.20, vy: -0.08, vz: 0.02, dur: 2.4, roll: 0, loop: 0, rock: 0 });
    } else if (index === 2) {
      // Fees: Double Loop-the-Loop (Left + Right) linked by a barrel roll swoop!
      addLoop(w, 0.30, 0.52, rLoop, W, H, 1, 3.5);
      w[w.length - 1].dur = 2.8;
      w[w.length - 1].roll = 1;
      addLoop(w, 0.72, 0.52, rLoop, W, H, 1, 3.5);
      w[w.length - 1].dur = 2.3;
      w.push({ x: 0.86, y: 0.40, z: -0.08, vx: -0.24, vy: 0.04, vz: -0.02, dur: 3.1, roll: 0, loop: 0, rock: 0.38 });
      w.push({ x: 0.14, y: 0.64, z: 0.08, vx: 0.16, vy: 0.04, vz: 0.02, dur: 1.9, roll: 0, loop: 0, rock: 0 });
    } else {
      // Contact: Corkscrew S-curve -> Center Inverted-direction Loop -> Barrel Roll glide
      w.push({ x: 0.86, y: 0.58, z: 0.08, vx: -0.20, vy: -0.05, vz: 0.04, dur: 2.5, roll: -1, loop: 0, rock: 0 });
      addLoop(w, 0.50, 0.52, rLoop, W, H, -1, 3.6);
      w[w.length - 1].dur = 2.3;
      w.push({ x: 0.13, y: 0.46, z: -0.08, vx: 0.14, vy: -0.08, vz: -0.02, dur: 2.5, roll: 0, loop: 0, rock: 0.34 });
      w.push({ x: 0.50, y: 0.40, z: 0.14, vx: 0.24, vy: 0.08, vz: 0.04, dur: 2.7, roll: 1, loop: 0, rock: 0 });
    }
    return finalizeRoutine(w);
  }

  function finalizeRoutine(waypoints) {
    let total = 0;
    const segs = waypoints.map((wp, i) => {
      const start = total;
      total += wp.dur;
      return { p0: wp, p1: waypoints[(i + 1) % waypoints.length], start, dur: wp.dur };
    });
    return { segs, total };
  }

  function samplePoint(routine, time, W, H) {
    const t = ((time % routine.total) + routine.total) % routine.total;
    let seg = routine.segs[0];
    for (let i = 0; i < routine.segs.length; i++) {
      if (t >= routine.segs[i].start && t < routine.segs[i].start + routine.segs[i].dur) {
        seg = routine.segs[i];
        break;
      }
    }
    const { p0, p1, dur } = seg;
    const s = (t - seg.start) / dur;
    const s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    const dh00 = 6 * s2 - 6 * s;
    const dh10 = 3 * s2 - 4 * s + 1;
    const dh01 = -6 * s2 + 6 * s;
    const dh11 = 3 * s2 - 2 * s;

    const nx = h00 * p0.x + h10 * p0.vx * dur + h01 * p1.x + h11 * p1.vx * dur;
    const ny = h00 * p0.y + h10 * p0.vy * dur + h01 * p1.y + h11 * p1.vy * dur;
    const nz = h00 * p0.z + h10 * p0.vz * dur + h01 * p1.z + h11 * p1.vz * dur;

    const vnx = (dh00 * p0.x + dh10 * p0.vx * dur + dh01 * p1.x + dh11 * p1.vx * dur) / dur;
    const vny = (dh00 * p0.y + dh10 * p0.vy * dur + dh01 * p1.y + dh11 * p1.vy * dur) / dur;
    const vnz = (dh00 * p0.z + dh10 * p0.vz * dur + dh01 * p1.z + dh11 * p1.vz * dur) / dur;

    // Smooth acrobatic roll + wing-rock + loop blend
    const rollAngle = p0.roll ? p0.roll * TAU * smooth((s - 0.08) / 0.84) : 0;
    const rockAngle = p0.rock ? p0.rock * Math.sin(s * TAU * 2) * Math.sin(s * Math.PI) : 0;
    const loopWeight = p0.loop && p1.loop ? 1 : p0.loop ? 1 - smooth(s) : p1.loop ? smooth(s) : 0;

    return {
      x: nx * W,
      y: ny * H,
      z: nz,
      vx: vnx * W,
      vy: vny * H,
      vz: vnz * Math.min(W, H),
      roll: rollAngle + rockAngle,
      loopWeight,
      barrelIntensity: Math.abs(p0.roll) * Math.sin(s * Math.PI)
    };
  }

  // Gimbal-lock-free 3D orthonormal flight frame [R, U, F] (column-major mat3 for GLSL)
  function buildFlightMatrix(routine, time, W, H, rotOut) {
    const dt = 0.025;
    const cur = samplePoint(routine, time, W, H);
    const prev = samplePoint(routine, time - dt, W, H);
    const next = samplePoint(routine, time + dt, W, H);

    // Convert screen (y down) to 3D world (y up, +z toward viewer)
    let fx = cur.vx, fy = -cur.vy, fz = cur.vz * 0.45;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen; fy /= fLen; fz /= fLen;

    // Acceleration vector in 3D for natural banked turns & true loop centripetal "up"
    const ax = (next.vx - prev.vx) / (2 * dt);
    const ay = -(next.vy - prev.vy) / (2 * dt);
    const aLen = Math.hypot(ax, ay) || 1;

    // Centripetal inward normal during vertical loops (keeps wings upright at bottom, inverted at top!)
    const loopUx = ax / aLen;
    const loopUy = ay / aLen;
    const loopUz = 0.62; // generous 3/4 view tilt so facets, ruby collar & gold lock always shine

    // Standard flight up vector tilted cleanly toward viewer to showcase the Model 279 faceted wings & collar
    const bankTurn = clamp((fx * ay - fy * ax) / (fLen * 2.4 + 80), -0.85, 0.85);
    const stdUx = -fy * 0.18;
    const stdUy = 0.56;
    const stdUz = 0.83;

    const lw = cur.loopWeight;
    let ux = stdUx * (1 - lw) + loopUx * lw;
    let uy = stdUy * (1 - lw) + loopUy * lw;
    let uz = stdUz * (1 - lw) + loopUz * lw;

    // R0 = normalize(U_ref x F) -> right-handed basis [R0, U0, F]
    let rx = uy * fz - uz * fy;
    let ry = uz * fx - ux * fz;
    let rz = ux * fy - uy * fx;
    const rLen = Math.hypot(rx, ry, rz);
    if (rLen < 1e-4) {
      rx = 0; ry = 0; rz = 1;
    } else {
      rx /= rLen; ry /= rLen; rz /= rLen;
    }
    const u0x = fy * rz - fz * ry;
    const u0y = fz * rx - fx * rz;
    const u0z = fx * ry - fy * rx;

    // Apply acrobatic barrel roll + subtle turn banking around flight axis F
    const totalRoll = cur.roll + bankTurn * 0.55 * (1 - lw);
    const cr = Math.cos(totalRoll), sr = Math.sin(totalRoll);
    const Rx = rx * cr + u0x * sr;
    const Ry = ry * cr + u0y * sr;
    const Rz = rz * cr + u0z * sr;
    const Ux = u0x * cr - rx * sr;
    const Uy = u0y * cr - ry * sr;
    const Uz = u0z * cr - rz * sr;

    // Column-major 3x3 for GLSL: col0=R, col1=U, col2=F
    rotOut[0] = Rx; rotOut[1] = Ry; rotOut[2] = Rz;
    rotOut[3] = Ux; rotOut[4] = Uy; rotOut[5] = Uz;
    rotOut[6] = fx; rotOut[7] = fy; rotOut[8] = fz;

    const flex = clamp(0.12 + Math.abs(bankTurn) * 0.32 + lw * 0.25 + cur.barrelIntensity * 0.36 + 0.06 * Math.sin(time * 4.5), -0.2, 0.9);
    const ripple = cur.barrelIntensity * Math.sin(time * 16) * 0.6;
    return { cur, fx, fy, fz, flex, ripple };
  }

  // =========================================================================
  // 4. STORYBOOK DOTTED TRAIL ("linhas pontilhadas como o outro")
  // =========================================================================
  // Exact pixel arc-length spacing (4.5px dash + 8px gap, white halo + #254359 ink)
  // so dashes stay crisp, evenly spaced and never merge even during tight loops!
  function drawDottedTrail(ctx, routine, time, W, H, duration, scale, arcPhase) {
    const samples = 96;
    const pts = [];
    const cum = [0];
    let totalLen = 0;
    for (let i = 0; i <= samples; i++) {
      const p = samplePoint(routine, time - 0.06 - (i / samples) * duration, W, H);
      pts.push(p);
      if (i > 0) {
        totalLen += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
        cum.push(totalLen);
      }
    }
    if (totalLen < 12) return;

    function pointAtDist(d) {
      let lo = 0, hi = samples;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= d) lo = mid;
        else hi = mid;
      }
      const span = cum[hi] - cum[lo] || 1;
      const frac = clamp((d - cum[lo]) / span);
      return {
        x: pts[lo].x + (pts[hi].x - pts[lo].x) * frac,
        y: pts[lo].y + (pts[hi].y - pts[lo].y) * frac
      };
    }

    const dashLen = 4.6 * scale;
    const gapLen = 8.4 * scale;
    const pitch = dashLen + gapLen;
    const startOffset = ((arcPhase % pitch) + pitch) % pitch;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let pass = 0; pass < 2; pass++) {
      const isHalo = pass === 0;
      ctx.lineWidth = (isHalo ? 4.9 : 2.35) * scale;
      for (let d = startOffset; d + dashLen < totalLen; d += pitch) {
        const fade = 1 - d / totalLen;
        const alpha = fade * fade * (isHalo ? 0.90 : 0.94);
        if (alpha <= 0.03) continue;
        const a = pointAtDist(d);
        const m = pointAtDist(d + dashLen * 0.5);
        const b = pointAtDist(d + dashLen);
        ctx.strokeStyle = isHalo
          ? `rgba(255,255,255,${alpha.toFixed(3)})`
          : `rgba(37,67,89,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(m.x, m.y, b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 5. MOUNT HERO + 4 SECTION MAIN ORIGAMI PLANES
  // =========================================================================
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rotMat = new Float32Array(9);
  const stages = [];

  function createStage(host, isHero, index) {
    const canvas = document.createElement('canvas');
    canvas.className = isHero ? 'origami-stage origami-hero' : 'origami-stage origami-glider';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    return {
      host,
      canvas,
      ctx: canvas.getContext('2d'),
      isHero,
      index,
      w: 0,
      h: 0,
      dpr: 1,
      top: 0,
      bottom: 0,
      left: 0,
      routine: null,
      phase: isHero ? 0.8 : [0.4, 3.6, 7.1, 2.2][index],
      arcPx: 0,
      lastTime: null,
      lastX: 0,
      lastY: 0
    };
  }

  const scene = document.querySelector('.scene');
  if (scene) stages.push(createStage(scene, true, 0));
  document.querySelectorAll('.about,.activities,.fees,.contact').forEach((sec, idx) => {
    stages.push(createStage(sec, false, idx));
  });

  if (!stages.length) return;

  function resizeStages() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const s of stages) {
      const r = s.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      s.top = r.top + scrollY;
      s.bottom = r.bottom + scrollY;
      s.left = r.left;
      if (w !== s.w || h !== s.h || dpr !== s.dpr || !s.routine) {
        s.w = w;
        s.h = h;
        s.dpr = dpr;
        s.canvas.width = Math.round(w * dpr);
        s.canvas.height = Math.round(h * dpr);
        s.routine = s.isHero ? buildHeroRoutine(w, h) : buildGliderRoutine(s.index, w, h);
      }
    }
  }

  // Helper exposed to sky.js so all small fleet planes use the exact 62-tri 3D Model 279 geometry
  // in the Maria Silva logo palette (with zero duplicate Wasm embedding).
  const spriteRot = new Float32Array(9);
  function renderSmallSprite(paletteIndex, bankRad, sizePx = 112) {
    // Orient nose pointing straight right (+X) with flattering 3/4 view toward viewer (+Z) + bank roll
    const fx = 1, fy = 0, fz = 0.14;
    const fLen = Math.hypot(fx, fy, fz);
    const Fx = fx / fLen, Fy = fy / fLen, Fz = fz / fLen;
    const ux = 0, uy = 0.56, uz = 0.83;
    let rx = uy * Fz - uz * Fy, ry = uz * Fx - ux * Fz, rz = ux * Fy - uy * Fx;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    rx /= rLen; ry /= rLen; rz /= rLen;
    const u0x = Fy * rz - Fz * ry, u0y = Fz * rx - Fx * rz, u0z = Fx * ry - Fy * rx;
    const cr = Math.cos(bankRad), sr = Math.sin(bankRad);
    spriteRot[0] = rx * cr + u0x * sr; spriteRot[1] = ry * cr + u0y * sr; spriteRot[2] = rz * cr + u0z * sr;
    spriteRot[3] = u0x * cr - rx * sr; spriteRot[4] = u0y * cr - ry * sr; spriteRot[5] = u0z * cr - rz * sr;
    spriteRot[6] = Fx; spriteRot[7] = Fy; spriteRot[8] = Fz;

    const pal = SMALL_PALETTES[paletteIndex % SMALL_PALETTES.length];
    const src = getRenderer().draw(spriteRot, 0.14 + Math.abs(bankRad) * 0.22, 0.0, pal);
    const out = document.createElement('canvas');
    out.width = out.height = sizePx;
    const octx = out.getContext('2d');
    octx.drawImage(src, 0, 0, sizePx, sizePx);
    return out;
  }

  const heroState = {
    x: 0,
    y: 0,
    radius: 0,
    active: true,
    smallPalettes: SMALL_PALETTES,
    getMesh() {
      const m = meshEngine.build(1.0, 0.16, 0.0, 1.0);
      return { count: m.count, stride: meshEngine.stride, data: new Float32Array(m.data) };
    },
    renderSmallSprite
  };
  window.origamiFlight = heroState;

  function renderStage(s, elapsed) {
    if (!s.routine || !s.w || !s.h) return;
    if (!s.isHero && (s.bottom < scrollY - 80 || s.top > scrollY + innerHeight + 80)) return;
    const t = elapsed + s.phase;
    const ctx = s.ctx;
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.clearRect(0, 0, s.w, s.h);

    const mobile = innerWidth <= 760;
    const pose = buildFlightMatrix(s.routine, t, s.w, s.h, rotMat);
    if (s.lastTime !== null && t >= s.lastTime && t - s.lastTime < 0.25) {
      s.arcPx += Math.hypot(pose.cur.x - s.lastX, pose.cur.y - s.lastY);
    }
    s.lastTime = t;
    s.lastX = pose.cur.x;
    s.lastY = pose.cur.y;

    const trailScale = s.isHero ? (mobile ? 0.84 : 1.0) : (mobile ? 0.78 : 0.92);
    drawDottedTrail(
      ctx,
      s.routine,
      t,
      s.w,
      s.h,
      s.isHero ? 3.1 : 2.6,
      trailScale,
      s.arcPx
    );

    const sprite = getRenderer().draw(rotMat, pose.flex, pose.ripple);

    const depthScale = 1 + pose.cur.z * 0.40;
    const baseSize = s.isHero
      ? Math.max(96, Math.min(182, s.w * 0.255))
      : Math.max(66, Math.min(112, s.h * 0.74));
    const drawSize = baseSize * depthScale;

    if (s.isHero) {
      heroState.x = s.left + pose.cur.x;
      heroState.y = s.top + pose.cur.y;
      heroState.radius = drawSize * 0.44;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(25, 51, 75, 0.20)';
    ctx.shadowBlur = s.isHero ? 9 : 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = s.isHero ? 6 : 4;
    ctx.drawImage(sprite, pose.cur.x - drawSize * 0.5, pose.cur.y - drawSize * 0.5, drawSize, drawSize);
    ctx.restore();
  }

  let paused = reduced.matches;
  let raf = 0;
  let lastTs = 0;
  let elapsed = 0;
  let dirty = true;

  function renderAll(time) {
    if (dirty) { resizeStages(); dirty = false; }
    for (const s of stages) renderStage(s, time);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const delta = lastTs ? now - lastTs : 16;
    if (delta < 1000 / 65) return;
    lastTs = now;
    elapsed += Math.min(0.05, delta / 1000);
    renderAll(elapsed);
  }

  function isStill() {
    return paused || document.body.classList.contains('motion-paused') ||
      document.hidden || !!document.querySelector('dialog[open]');
  }

  function sync() {
    if (isStill()) {
      cancelAnimationFrame(raf);
      raf = 0;
      renderAll(elapsed);
    } else if (!raf) {
      dirty = true;
      lastTs = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  const invalidate = () => { dirty = true; if (isStill()) renderAll(elapsed); };
  addEventListener('resize', invalidate);
  addEventListener('motionchange', () => {
    paused = document.body.classList.contains('motion-paused') || reduced.matches;
    sync();
  });
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('toggle', invalidate, true);
  document.fonts?.ready?.then(invalidate);

  const obs = new MutationObserver(sync);
  for (const d of document.querySelectorAll('dialog')) {
    obs.observe(d, { attributes: true, attributeFilter: ['open'] });
  }
  const ro = new ResizeObserver(invalidate);
  ro.observe(document.body);

  document.body.classList.add('origami-ready');
  resizeStages();
  renderAll(elapsed);
  sync();
})();
