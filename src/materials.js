// =========================================================================
// FALLA-09 — Biblioteca PBR procedural (DataTexture tileable con FBM)
// =========================================================================
import * as THREE from 'three';

function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noiseTile(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbmTile(u, v, basePeriod = 4, octaves = 4, seed = 1) {
  let val = 0;
  let amp = 0.5;
  let period = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noiseTile(u, v, period, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return val / norm;
}

function makeTex(data, size, srgb, anisotropy) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildPBRSet(size, anisotropy, sampleFn, normalStrength = 2.6) {
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;
      const s = sampleFn(u, v);
      col[p] = Math.max(0, Math.min(255, Math.round(s.r)));
      col[p + 1] = Math.max(0, Math.min(255, Math.round(s.g)));
      col[p + 2] = Math.max(0, Math.min(255, Math.round(s.b)));
      col[p + 3] = 255;
      const rv = Math.max(0, Math.min(255, Math.round(s.rough * 255)));
      rough[p] = rv;
      rough[p + 1] = rv;
      rough[p + 2] = rv;
      rough[p + 3] = 255;
      heights[idx] = s.h;
    }
  }

  const norm = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * normalStrength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * normalStrength;
      const nz = 1.0;
      const inv = 1 / Math.hypot(dx, dy, nz);
      const p = (y * size + x) * 4;
      norm[p] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      norm[p + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      norm[p + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      norm[p + 3] = 255;
    }
  }

  return {
    map: makeTex(col, size, true, anisotropy),
    roughnessMap: makeTex(rough, size, false, anisotropy),
    normalMap: makeTex(norm, size, false, anisotropy),
  };
}

export function createMaterials(maxAnisotropy = 4) {
  const aniso = Math.min(maxAnisotropy, 8);
  const sz = 256;
  const sm = 128;

  // Hormigón industrial sucio con manchas y juntas
  const concSet = buildPBRSet(sz, aniso, (u, v) => {
    const n = fbmTile(u, v, 4, 4, 11);
    const fine = fbmTile(u, v, 16, 3, 29);
    const gx = Math.abs(((u * 2) % 1) - 0.5);
    const gy = Math.abs(((v * 2) % 1) - 0.5);
    const seam = gx > 0.482 || gy > 0.482 ? 1 : 0;
    const stain = Math.max(0, fbmTile(u, v, 2, 3, 43) - 0.52) * 1.4;
    const base = (0.29 + n * 0.14 + fine * 0.05 - stain * 0.14) * (seam ? 0.58 : 1.0);
    return {
      r: base * 226,
      g: base * 232,
      b: base * 238,
      rough: seam ? 0.96 : 0.72 + (1 - n) * 0.2 + stain * 0.12,
      h: seam ? 0.15 : 0.45 + n * 0.35 + fine * 0.2,
    };
  }, 2.4);

  // Paredes de laboratorio con paneles y zócalo
  const wallSet = buildPBRSet(sz, aniso, (u, v) => {
    const n = fbmTile(u, v, 4, 4, 73);
    const px = ((u * 2) % 1);
    const py = ((v * 2) % 1);
    const seam = px < 0.025 || px > 0.975 || py < 0.025 || py > 0.975;
    const scorch = Math.max(0, fbmTile(u, v, 3, 3, 91) - 0.58) * 1.65;
    const grime = v < 0.18 ? (1 - v / 0.18) * 0.35 : 0;
    const vBase = (0.38 + n * 0.1 - scorch * 0.2 - grime) * (seam ? 0.55 : 1.0);
    return {
      r: vBase * 218,
      g: vBase * 228,
      b: vBase * 236,
      rough: seam ? 0.92 : 0.62 + scorch * 0.28 + n * 0.12,
      h: seam ? 0.12 : 0.6 + n * 0.25,
    };
  }, 2.8);

  // Baldosas de enfermería / biocontención
  const tileSet = buildPBRSet(sz, aniso, (u, v) => {
    const tx = (u * 4) % 1;
    const ty = (v * 4) % 1;
    const grout = tx < 0.045 || tx > 0.955 || ty < 0.045 || ty > 0.955;
    const cellSeed = Math.floor(u * 4) * 13 + Math.floor(v * 4) * 29;
    const tint = (hash2(cellSeed, 1, 7) - 0.5) * 0.06;
    const n = fbmTile(u, v, 8, 3, 131);
    const dirt = Math.max(0, fbmTile(u, v, 3, 3, 149) - 0.55) * 1.4;
    const base = grout ? 0.16 : 0.44 + tint + n * 0.08 - dirt * 0.22;
    return {
      r: base * 210,
      g: base * 226,
      b: base * 232,
      rough: grout ? 0.96 : 0.34 + dirt * 0.48 + n * 0.12,
      h: grout ? 0.1 : 0.68 + n * 0.14,
    };
  }, 3.1);

  // Rejilla metálica industrial de pasillos
  const grateSet = buildPBRSet(sm, aniso, (u, v) => {
    const cx = (u * 6) % 1;
    const cy = (v * 6) % 1;
    const rib = cx < 0.16 || cy < 0.16 || (Math.abs(cx - cy) < 0.08) || (Math.abs(cx + cy - 1) < 0.08);
    const n = fbmTile(u, v, 6, 2, 211);
    const rust = Math.max(0, fbmTile(u, v, 3, 3, 223) - 0.62) * 2.2;
    const base = rib ? 0.32 + n * 0.14 : 0.09 + n * 0.04;
    return {
      r: (base + rust * 0.14) * 235,
      g: (base + rust * 0.04) * 230,
      b: (base - rust * 0.06) * 235,
      rough: rib ? 0.44 + rust * 0.35 : 0.88,
      h: rib ? 0.82 : 0.1,
    };
  }, 4.2);

  // Metal cepillado / puertas blindadas
  const metalSet = buildPBRSet(sm, aniso, (u, v) => {
    const brush = fbmTile(u * 0.5, v * 4, 8, 2, 307);
    const grime = Math.max(0, fbmTile(u, v, 3, 3, 331) - 0.55);
    const base = 0.32 + brush * 0.12 - grime * 0.16;
    return {
      r: base * 224,
      g: base * 234,
      b: base * 246,
      rough: 0.38 + grime * 0.4,
      h: 0.5 + brush * 0.3,
    };
  }, 1.8);

  // Franjas de peligro negro/ámbar
  const hazSet = buildPBRSet(sm, aniso, (u, v) => {
    const s = ((u * 4 + v * 4) % 1) < 0.5;
    const wear = fbmTile(u, v, 8, 2, 401);
    const f = 0.72 + wear * 0.25;
    return s
      ? { r: 224 * f, g: 158 * f, b: 36 * f, rough: 0.56 + wear * 0.22, h: 0.6 }
      : { r: 30 * f, g: 34 * f, b: 38 * f, rough: 0.7 + wear * 0.2, h: 0.45 };
  }, 1.4);

  const mats = {
    floorConcrete: new THREE.MeshStandardMaterial({
      ...concSet,
      roughness: 0.88,
      metalness: 0.08,
    }),
    floorTile: new THREE.MeshStandardMaterial({
      ...tileSet,
      roughness: 0.65,
      metalness: 0.06,
    }),
    floorGrate: new THREE.MeshStandardMaterial({
      ...grateSet,
      roughness: 0.66,
      metalness: 0.68,
    }),
    wall: new THREE.MeshStandardMaterial({
      ...wallSet,
      roughness: 0.84,
      metalness: 0.14,
    }),
    wallAccent: new THREE.MeshStandardMaterial({
      ...wallSet,
      color: new THREE.Color('#6f8290'),
      roughness: 0.72,
      metalness: 0.24,
    }),
    ceiling: new THREE.MeshStandardMaterial({
      ...concSet,
      color: new THREE.Color('#5a6670'),
      roughness: 0.92,
      metalness: 0.18,
    }),
    metal: new THREE.MeshStandardMaterial({
      ...metalSet,
      color: new THREE.Color('#8e9ca8'),
      roughness: 0.48,
      metalness: 0.74,
    }),
    metalDark: new THREE.MeshStandardMaterial({
      ...metalSet,
      color: new THREE.Color('#353e47'),
      roughness: 0.58,
      metalness: 0.72,
    }),
    doorPanel: new THREE.MeshStandardMaterial({
      ...metalSet,
      color: new THREE.Color('#586570'),
      roughness: 0.44,
      metalness: 0.78,
    }),
    doorFrame: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#232a30'),
      roughness: 0.62,
      metalness: 0.76,
    }),
    hazard: new THREE.MeshStandardMaterial({
      ...hazSet,
      roughness: 0.62,
      metalness: 0.25,
    }),
    pipe: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6f6960'),
      roughness: 0.54,
      metalness: 0.7,
    }),
    pipeRust: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6d4935'),
      roughness: 0.72,
      metalness: 0.45,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1d2228'),
      roughness: 0.9,
      metalness: 0.05,
    }),
    mattress: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#87949b'),
      roughness: 0.92,
      metalness: 0.02,
    }),
    crate: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#525c63'),
      roughness: 0.78,
      metalness: 0.22,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#8ab6c8'),
      transparent: true,
      opacity: 0.28,
      roughness: 0.14,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    emissiveRed: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff3545'),
      emissive: new THREE.Color('#ff2438'),
      emissiveIntensity: 1.9,
      roughness: 0.3,
    }),
    emissiveAmber: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffbc42'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.6,
      roughness: 0.3,
    }),
    emissiveCyan: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5fe8ff'),
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 1.65,
      roughness: 0.25,
    }),
    emissiveGreen: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4ade80'),
      emissive: new THREE.Color('#22c55e'),
      emissiveIntensity: 1.55,
      roughness: 0.28,
    }),
    emissiveWhite: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f0f4f8'),
      emissive: new THREE.Color('#cfe4f5'),
      emissiveIntensity: 1.35,
      roughness: 0.3,
    }),
    // Sujeto-09
    entitySkin: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#26282e'),
      roughness: 0.42,
      metalness: 0.22,
    }),
    entityBone: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#70746e'),
      roughness: 0.68,
      metalness: 0.08,
    }),
    entityEye: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff3a30'),
      emissive: new THREE.Color('#ff1e1e'),
      emissiveIntensity: 3.4,
      roughness: 0.15,
    }),
    // Fluido tóxico
    toxic: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22c55e'),
      emissive: new THREE.Color('#16a34a'),
      emissiveIntensity: 1.1,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    }),
    water: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#224658'),
      roughness: 0.1,
      metalness: 0.32,
      transparent: true,
      opacity: 0.72,
    }),
  };

  return mats;
}
