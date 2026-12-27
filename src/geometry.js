// =========================================================================
// FALLA-09 — Helpers de geometría procedural Three.js
// =========================================================================
import * as THREE from 'three';

/**
 * Añade una malla al padre con sombras y nombre opcionales.
 */
export function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rz) mesh.rotation.z = opts.rz;
  if (opts.sx !== undefined || opts.sy !== undefined || opts.sz !== undefined) {
    mesh.scale.set(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1);
  }
  mesh.castShadow = !!opts.cast;
  mesh.receiveShadow = opts.receive !== undefined ? !!opts.receive : true;
  if (opts.name) mesh.name = opts.name;
  parent.add(mesh);
  return mesh;
}

/**
 * Caja rápida centrada en (x, y, z).
 */
export function box(parent, w, h, d, mat, x = 0, y = 0, z = 0, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (opts.uvScale) {
    scaleBoxUV(geo, w, h, d, opts.uvScale);
  }
  return addMesh(parent, geo, mat, x, y, z, opts);
}

/**
 * Cilindro rápido.
 */
export function cyl(parent, rTop, rBot, h, mat, x = 0, y = 0, z = 0, segs = 12, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  return addMesh(parent, geo, mat, x, y, z, opts);
}

/**
 * Cono rápido.
 */
export function cone(parent, r, h, mat, x = 0, y = 0, z = 0, segs = 10, opts = {}) {
  const geo = new THREE.ConeGeometry(r, h, segs);
  return addMesh(parent, geo, mat, x, y, z, opts);
}

/**
 * Escala las UVs de una BoxGeometry en proporción real en metros para evitar estiramiento.
 */
export function scaleBoxUV(geo, w, h, d, metersPerTile = 2.0) {
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  if (!uv || !norm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (ny > 0.5) {
      uv.setXY(i, (u * w) / metersPerTile, (v * d) / metersPerTile);
    } else if (nx > 0.5) {
      uv.setXY(i, (u * d) / metersPerTile, (v * h) / metersPerTile);
    } else {
      uv.setXY(i, (u * w) / metersPerTile, (v * h) / metersPerTile);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Plano horizontal (suelo o techo) con UVs proporcionales al tamaño.
 */
export function planeFlat(parent, w, d, mat, x, y, z, metersPerTile = 2.2, faceDown = false, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, d);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * w) / metersPerTile, (uv.getY(i) * d) / metersPerTile);
  }
  uv.needsUpdate = true;
  return addMesh(parent, geo, mat, x, y, z, {
    ...opts,
    rx: faceDown ? Math.PI * 0.5 : -Math.PI * 0.5,
  });
}

/**
 * Pinta una textura de canvas sencilla (señales, pantallas, indicadores).
 */
export function makeLabelTexture(text, sub = '', opts = {}) {
  const w = opts.w || 512;
  const h = opts.h || 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = opts.bg || '#0a0f14';
  ctx.fillRect(0, 0, w, h);

  if (opts.stripe !== false) {
    ctx.fillStyle = opts.accent || '#f59e0b';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 10, w, 10);
  }

  ctx.strokeStyle = opts.border || 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 22, w - 16, h - 40);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.color || '#eef4f8';
  ctx.font = `700 ${opts.fontSize || 48}px "SF Mono", "JetBrains Mono", Consolas, monospace`;
  ctx.fillText(text, w * 0.5, sub ? h * 0.44 : h * 0.52);

  if (sub) {
    ctx.fillStyle = opts.subColor || opts.accent || '#f59e0b';
    ctx.font = `600 ${opts.subSize || 24}px "SF Mono", "JetBrains Mono", Consolas, monospace`;
    ctx.fillText(sub, w * 0.5, h * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
