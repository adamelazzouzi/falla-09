// =========================================================================
// FALLA-09 — Arquitectura 3D del complejo, puertas corredizas y señalización
// =========================================================================
import * as THREE from 'three';
import { ROOMS, DOORS } from '../config.js';
import { WALL_SEGMENTS } from './layout.js';
import { box, cyl, planeFlat, makeLabelTexture } from '../geometry.js';

export function buildArchitecture(scene, mats, layout) {
  const root = new THREE.Group();
  root.name = 'architecture';
  scene.add(root);

  // --- Suelos y techos de cada habitación ---
  for (const rm of ROOMS) {
    const w = rm.x1 - rm.x0;
    const d = rm.z1 - rm.z0;
    const cx = (rm.x0 + rm.x1) * 0.5;
    const cz = (rm.z0 + rm.z1) * 0.5;
    const fMat = rm.floor === 'tile'
      ? mats.floorTile
      : rm.floor === 'grate'
        ? mats.floorGrate
        : mats.floorConcrete;
    planeFlat(root, w, d, fMat, cx, 0, cz, 2.2, false, { receive: true });
    planeFlat(root, w, d, mats.ceiling, cx, rm.h, cz, 2.8, true, { receive: false });

    // Vigas transversales en techos de salas principales / pasillos
    const alongX = w >= d;
    const count = Math.max(1, Math.floor((alongX ? w : d) / 4.2));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      if (alongX) {
        const bx = rm.x0 + w * t;
        box(root, 0.24, 0.28, d - 0.1, mats.metalDark, bx, rm.h - 0.14, cz);
      } else {
        const bz = rm.z0 + d * t;
        box(root, w - 0.1, 0.28, 0.24, mats.metalDark, cx, rm.h - 0.14, bz);
      }
    }
  }

  // --- Muros desde WALL_SEGMENTS ---
  for (const w of WALL_SEGMENTS) {
    const sx = w.x1 - w.x0;
    const sz = w.z1 - w.z0;
    const cx = (w.x0 + w.x1) * 0.5;
    const cz = (w.z0 + w.z1) * 0.5;
    const horizontal = sx >= sz;

    if (w.glass) {
      // Muro bajo sólido + ventanal blindado + dintel superior
      box(root, sx, 1.0, sz, mats.metalDark, cx, 0.5, cz, { uvScale: 2.0 });
      box(root, sx, 0.55, sz, mats.metalDark, cx, w.h - 0.275, cz, { uvScale: 2.0 });
      box(root, sx - 0.04, w.h - 1.55, 0.08, mats.glass, cx, 1.0 + (w.h - 1.55) * 0.5, cz, { receive: false });
      // Montantes metálicos del ventanal
      box(root, 0.08, w.h - 1.55, 0.16, mats.doorFrame, cx, 1.0 + (w.h - 1.55) * 0.5, cz);
      box(root, sx, 0.08, 0.18, mats.hazard, cx, 1.02, cz);
      continue;
    }

    const mat = w.doorJamb ? mats.wallAccent : mats.wall;
    box(root, sx, w.h, sz, mat, cx, w.h * 0.5, cz, { uvScale: 2.6, receive: true });

    // Zócalo industrial y franja amarilla sutil
    const trimD = horizontal ? sz + 0.05 : sx + 0.05;
    if (horizontal) {
      box(root, sx, 0.26, trimD, mats.metalDark, cx, 0.13, cz);
      if (!w.doorJamb && sx > 2.2) {
        box(root, sx - 0.1, 0.07, sz + 0.04, mats.hazard, cx, 1.15, cz);
      }
    } else {
      box(root, trimD, 0.26, sz, mats.metalDark, cx, 0.13, cz);
      if (!w.doorJamb && sz > 2.2) {
        box(root, sx + 0.04, 0.07, sz - 0.1, mats.hazard, cx, 1.15, cz);
      }
    }
  }

  // --- Tuberías y conductos de techo para dar escala e industria ---
  const pipeRuns = [
    // Pasillo Sur
    { x: -1.9, y: 3.02, z: 13.0, len: 9.8, axis: 'z', r: 0.11, mat: mats.pipeRust },
    { x: 1.9, y: 3.05, z: 13.0, len: 9.8, axis: 'z', r: 0.09, mat: mats.pipe },
    // Acceso Eléctrico
    { x: 13.0, y: 3.0, z: -1.75, len: 7.8, axis: 'x', r: 0.1, mat: mats.pipe },
    { x: 13.0, y: 2.95, z: 1.75, len: 7.8, axis: 'x', r: 0.09, mat: mats.pipeRust },
    // Acceso Biocontención
    { x: -13.0, y: 3.0, z: -1.75, len: 7.8, axis: 'x', r: 0.1, mat: mats.pipe },
    // Servicio Este
    { x: 24.4, y: 3.0, z: -17.5, len: 16.4, axis: 'z', r: 0.12, mat: mats.pipeRust },
    { x: 13.0, y: 3.0, z: -25.4, len: 15.6, axis: 'x', r: 0.11, mat: mats.pipe },
    // Servicio Oeste
    { x: -24.4, y: 3.0, z: -18.0, len: 15.6, axis: 'z', r: 0.12, mat: mats.pipeRust },
    { x: -13.0, y: 3.0, z: -25.4, len: 15.6, axis: 'x', r: 0.11, mat: mats.pipe },
  ];
  for (const p of pipeRuns) {
    cyl(root, p.r, p.r, p.len, p.mat, p.x, p.y, p.z, 8, {
      rx: p.axis === 'z' ? Math.PI * 0.5 : 0,
      rz: p.axis === 'x' ? Math.PI * 0.5 : 0,
    });
  }

  // Vigas/columnas de refuerzo en Atrio Central
  const atriumCols = [
    [-6.6, -5.6], [6.6, -5.6], [-6.6, 5.6], [6.6, 5.6],
  ];
  for (const [cx, cz] of atriumCols) {
    box(root, 0.65, 4.3, 0.65, mats.metalDark, cx, 2.15, cz);
    box(root, 0.72, 0.25, 0.72, mats.hazard, cx, 0.9, cz);
    layout.addBox(cx - 0.34, cx + 0.34, cz - 0.34, cz + 0.34, 'pillar');
  }

  // --- Puertas corredizas blindadas (D1..D9) ---
  const doorObjects = new Map();
  for (const d of DOORS) {
    const group = new THREE.Group();
    group.position.set(d.x, 0, d.z);
    if (d.axis === 'z') group.rotation.y = Math.PI * 0.5;
    root.add(group);

    const hw = d.width * 0.5;
    // Marco y dintel
    box(group, 0.22, d.height + 0.2, 0.42, mats.doorFrame, -hw - 0.1, (d.height + 0.2) * 0.5, 0);
    box(group, 0.22, d.height + 0.2, 0.42, mats.doorFrame, hw + 0.1, (d.height + 0.2) * 0.5, 0);
    box(group, d.width + 0.45, 0.32, 0.46, mats.doorFrame, 0, d.height + 0.16, 0);

    // Muro de relleno encima del dintel hasta el techo
    box(group, d.width + 0.4, 1.8, 0.28, mats.wallAccent, 0, d.height + 1.05, 0);

    // Doble hoja corrediza
    const lw = d.width * 0.5;
    const leafL = new THREE.Group();
    const leafR = new THREE.Group();
    leafL.position.set(-lw * 0.5, d.height * 0.5, 0);
    leafR.position.set(lw * 0.5, d.height * 0.5, 0);
    box(leafL, lw - 0.02, d.height - 0.04, 0.14, mats.doorPanel, 0, 0, 0, { uvScale: 1.5 });
    box(leafL, lw - 0.1, 0.16, 0.16, mats.hazard, 0, -0.4, 0);
    box(leafL, 0.08, 0.55, 0.17, mats.metalDark, lw * 0.3, 0.05, 0);
    box(leafR, lw - 0.02, d.height - 0.04, 0.14, mats.doorPanel, 0, 0, 0, { uvScale: 1.5 });
    box(leafR, lw - 0.1, 0.16, 0.16, mats.hazard, 0, -0.4, 0);
    box(leafR, 0.08, 0.55, 0.17, mats.metalDark, -lw * 0.3, 0.05, 0);

    // Ventanilla reforzada en D4 (Vestíbulo Norte) para ver a Sujeto-09
    if (d.id === 'D4') {
      box(leafL, 0.48, 0.85, 0.18, mats.glass, 0.15, 0.42, 0);
      box(leafR, 0.48, 0.85, 0.18, mats.glass, -0.15, 0.42, 0);
    }

    group.add(leafL, leafR);

    // Tiras LED de estado (rojo = bloqueada, ámbar/cian = desbloqueada, verde = abierta/evac)
    const ledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(d.requires ? '#ff3545' : '#22d3ee'),
      emissive: new THREE.Color(d.requires ? '#ff2438' : '#22d3ee'),
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    box(group, d.width * 0.72, 0.08, 0.08, ledMat, 0, d.height + 0.16, 0.26);
    box(group, d.width * 0.72, 0.08, 0.08, ledMat, 0, d.height + 0.16, -0.26);
    // Panel lateral de acceso en ambas caras
    box(group, 0.16, 0.28, 0.08, mats.metalDark, hw + 0.12, 1.32, 0.23);
    box(group, 0.1, 0.08, 0.09, ledMat, hw + 0.12, 1.38, 0.24);
    box(group, 0.16, 0.28, 0.08, mats.metalDark, -hw - 0.12, 1.32, -0.23);
    box(group, 0.1, 0.08, 0.09, ledMat, -hw - 0.12, 1.38, -0.24);

    doorObjects.set(d.id, {
      def: d,
      group,
      leafL,
      leafR,
      ledMat,
      halfWidth: lw,
      open: !!d.defaultOpen,
      unlocked: !d.requires,
      openAmount: d.defaultOpen ? 1 : 0,
    });
  }

  // --- Señalización industrial sobre puertas y salas ---
  function addSign(text, sub, x, y, z, ry, opts = {}) {
    const tex = makeLabelTexture(text, sub, opts);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const w = opts.worldW || 1.95;
    const h = opts.worldH || 0.68;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    root.add(mesh);
    return mesh;
  }

  addSign('ATRIO CENTRAL', 'SECTOR 01 · CONTROL', 0, 3.3, 17.78, 0, { accent: '#f59e0b' });
  addSign('ENFERMERÍA', 'ZONA MÉDICA', 0, 3.25, 18.24, Math.PI, { accent: '#38bdf8' });
  addSign('ALA ELÉCTRICA', 'GENERADOR AUXILIAR', 8.72, 3.38, 0, -Math.PI * 0.5, { accent: '#f59e0b' });
  addSign('BIOCONTENCIÓN', 'ACCESO NIVEL 2', -8.72, 3.38, 0, Math.PI * 0.5, { accent: '#22c55e' });
  addSign('VESTÍBULO NORTE', 'CONTENCIÓN · SUJETO-09', 0, 3.45, -7.74, 0, { accent: '#ef4444' });
  addSign('SERVICIO ESTE', 'SALIDA DE EVACUACIÓN', 23.0, 3.45, -8.76, 0, { accent: '#22c55e' });
  addSign('SERVICIO OESTE', 'SALIDA DE EVACUACIÓN', -23.0, 3.45, -9.76, 0, { accent: '#22c55e' });
  addSign('ESCLUSA NORTE', 'ASCENSOR DE SUPERFICIE', 0, 3.3, -30.76, 0, { accent: '#22c55e', worldW: 2.8, worldH: 0.9 });

  // --- Balizas verdes de suelo para guiar durante la persecución final ---
  const evacStripMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22c55e'),
    emissive: new THREE.Color('#16a34a'),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const evacMarkers = [
    // Ruta Este
    [4.0, 0, 0], [8.0, 0, 0], [13.0, 0, 0], [19.0, 0, 0], [23.0, -3.5, Math.PI * 0.5],
    [23.0, -7.2, Math.PI * 0.5], [23.0, -13.0, Math.PI * 0.5], [23.0, -19.0, Math.PI * 0.5],
    [22.5, -24.0, Math.PI], [17.0, -24.0, Math.PI], [11.0, -24.0, Math.PI], [6.5, -24.0, Math.PI],
    // Ruta Oeste
    [-4.0, 0, Math.PI], [-8.0, 0, Math.PI], [-13.0, 0, Math.PI], [-19.0, 0, Math.PI],
    [-23.0, -4.0, Math.PI * 0.5], [-23.0, -8.2, Math.PI * 0.5], [-23.0, -14.0, Math.PI * 0.5],
    [-23.0, -20.0, Math.PI * 0.5], [-22.5, -24.0, 0], [-17.0, -24.0, 0], [-11.0, -24.0, 0], [-6.5, -24.0, 0],
    // Esclusa
    [0, -26.5, Math.PI * 0.5], [0, -28.2, Math.PI * 0.5],
  ];
  for (const [mx, mz, ry] of evacMarkers) {
    const g = new THREE.Group();
    g.position.set(mx, 0.015, mz);
    g.rotation.y = ry;
    box(g, 0.72, 0.02, 0.14, evacStripMat, 0, 0, 0);
    box(g, 0.34, 0.02, 0.12, evacStripMat, 0.24, 0, 0.12, { ry: -0.7 });
    box(g, 0.34, 0.02, 0.12, evacStripMat, 0.24, 0, -0.12, { ry: 0.7 });
    root.add(g);
  }

  function updateDoors(dt, evacActive) {
    doorObjects.forEach((obj) => {
      const target = obj.open ? 1 : 0;
      const spd = obj.def.id === 'D4' && evacActive ? 4.2 : 2.3;
      obj.openAmount += (target - obj.openAmount) * Math.min(1, dt * spd);
      const slide = obj.openAmount * (obj.halfWidth * 0.94);
      obj.leafL.position.x = -obj.halfWidth * 0.5 - slide;
      obj.leafR.position.x = obj.halfWidth * 0.5 + slide;

      if (obj.open) {
        obj.ledMat.color.set('#22c55e');
        obj.ledMat.emissive.set('#16a34a');
      } else if (obj.unlocked) {
        obj.ledMat.color.set('#22d3ee');
        obj.ledMat.emissive.set('#06b6d4');
      } else {
        obj.ledMat.color.set('#ff3545');
        obj.ledMat.emissive.set('#dc2626');
      }

      // Colisión solo se libera cuando ya se abrió suficientemente
      layout.setDoorBlocked(obj.def.id, obj.openAmount < 0.65);
    });
  }

  function setDoorState(id, unlocked, open) {
    const obj = doorObjects.get(id);
    if (!obj) return;
    obj.unlocked = !!unlocked;
    obj.open = !!open;
    if (open) {
      layout.setDoorBlocked(id, false);
    }
  }

  function resetDoorInstant(id, unlocked, open) {
    const obj = doorObjects.get(id);
    if (!obj) return;
    obj.unlocked = !!unlocked;
    obj.open = !!open;
    obj.openAmount = open ? 1 : 0;
    const slide = obj.openAmount * (obj.halfWidth * 0.94);
    obj.leafL.position.x = -obj.halfWidth * 0.5 - slide;
    obj.leafR.position.x = obj.halfWidth * 0.5 + slide;
    layout.setDoorBlocked(id, !open);
  }

  function setEvacMarkers(active, time) {
    if (!active) {
      evacStripMat.emissiveIntensity = 0.0;
      evacStripMat.color.set('#1a2a22');
      return;
    }
    const pulse = 1.2 + 0.9 * (0.5 + 0.5 * Math.sin(time * 5.2));
    evacStripMat.color.set('#4ade80');
    evacStripMat.emissiveIntensity = pulse;
  }

  return {
    root,
    doorObjects,
    updateDoors,
    setDoorState,
    resetDoorInstant,
    setEvacMarkers,
  };
}
