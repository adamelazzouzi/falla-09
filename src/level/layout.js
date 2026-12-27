// =========================================================================
// FALLA-09 — Fuente única de verdad para muros, huecos de puertas y colisión
// =========================================================================
import { ROOMS, DOORS } from '../config.js';

const T = 0.28; // Grosor estándar de muro en metros

// Lista de muros: { x0, x1, z0, z1, h, glass?, doorJamb?, roomH? }
function buildWallSegments() {
  const walls = [];
  const pushX = (x0, x1, z, h, extra = {}) => {
    if (x1 - x0 < 0.05) return;
    walls.push({ x0, x1, z0: z - T * 0.5, z1: z + T * 0.5, h, ...extra });
  };
  const pushZ = (x, z0, z1, h, extra = {}) => {
    if (z1 - z0 < 0.05) return;
    walls.push({ x0: x - T * 0.5, x1: x + T * 0.5, z0, z1, h, ...extra });
  };

  // --- ENFERMERÍA (x:-6..6, z:18..28, h:3.6) ---
  pushX(-6, 6, 28, 3.6);
  pushZ(-6, 18, 28, 3.6);
  pushZ(6, 18, 28, 3.6);
  pushX(-6, -2.4, 18, 3.6);
  pushX(2.4, 6, 18, 3.6);
  // Jambas D1
  pushX(-2.4, -1.2, 18, 3.6, { doorJamb: true });
  pushX(1.2, 2.4, 18, 3.6, { doorJamb: true });

  // --- PASILLO SUR (x:-2.4..2.4, z:8..18, h:3.4) ---
  pushZ(-2.4, 8, 18, 3.4);
  pushZ(2.4, 8, 18, 3.4);

  // --- ATRIO CENTRAL (x:-9..9, z:-8..8, h:4.3) ---
  pushX(-9, -2.4, 8, 4.3);
  pushX(2.4, 9, 8, 4.3);
  // Pared Este con hueco D2 (z:-1.2..1.2)
  pushZ(9, -8, -2.2, 4.3);
  pushZ(9, 2.2, 8, 4.3);
  pushZ(9, -2.2, -1.2, 4.3, { doorJamb: true });
  pushZ(9, 1.2, 2.2, 4.3, { doorJamb: true });
  // Pared Oeste con hueco D3 (z:-1.2..1.2)
  pushZ(-9, -8, -2.2, 4.3);
  pushZ(-9, 2.2, 8, 4.3);
  pushZ(-9, -2.2, -1.2, 4.3, { doorJamb: true });
  pushZ(-9, 1.2, 2.2, 4.3, { doorJamb: true });
  // Pared Norte: extremos sólidos + ventanal blindado hacia Vestíbulo + hueco D4 (x:-1.3..1.3)
  pushX(-9, -4.5, -8, 4.3);
  pushX(4.5, 9, -8, 4.3);
  pushX(-4.5, -1.3, -8, 4.3, { glass: true });
  pushX(1.3, 4.5, -8, 4.3, { glass: true });

  // --- VESTÍBULO NORTE (x:-4.5..4.5, z:-16..-8, h:4.0) ---
  pushX(-4.5, 4.5, -16, 4.0);
  pushZ(-4.5, -16, -8, 4.0);
  pushZ(4.5, -16, -8, 4.0);

  // --- ACCESO ELÉCTRICO (x:9..17, z:-2.2..2.2, h:3.4) ---
  pushX(9, 17, -2.2, 3.4);
  pushX(9, 17, 2.2, 3.4);

  // --- ALA ELÉCTRICA (x:17..31, z:-9..7, h:4.8) ---
  pushZ(31, -9, 7, 4.8);
  pushX(17, 31, 7, 4.8);
  pushZ(17, -9, -2.2, 4.8);
  pushZ(17, 2.2, 7, 4.8);
  pushX(17, 21, -9, 4.8);
  pushX(25, 31, -9, 4.8);
  // Jambas D5
  pushX(21, 21.8, -9, 4.8, { doorJamb: true });
  pushX(24.2, 25, -9, 4.8, { doorJamb: true });

  // --- SERVICIO ESTE (x:21..25 z:-26..-9 y x:5..21 z:-26..-22, h:3.4) ---
  pushZ(25, -26, -9, 3.4);
  pushZ(21, -22, -9, 3.4);
  pushX(5, 25, -26, 3.4);
  pushX(5, 21, -22, 3.4);

  // --- ACCESO BIOCONTENCIÓN (x:-17..-9, z:-2.2..2.2, h:3.4) ---
  pushX(-17, -9, -2.2, 3.4);
  pushX(-17, -9, 2.2, 3.4);

  // --- BIOCONTENCIÓN (x:-31..-17, z:-10..8, h:4.8) ---
  pushZ(-31, -10, 8, 4.8);
  pushX(-31, -17, 8, 4.8);
  pushZ(-17, -10, -2.2, 4.8);
  pushZ(-17, 2.2, 8, 4.8);
  pushX(-31, -25, -10, 4.8);
  pushX(-21, -17, -10, 4.8);
  // Jambas D6
  pushX(-25, -24.2, -10, 4.8, { doorJamb: true });
  pushX(-21.8, -21, -10, 4.8, { doorJamb: true });

  // --- SERVICIO OESTE (x:-25..-21 z:-26..-10 y x:-21..-5 z:-26..-22, h:3.4) ---
  pushZ(-25, -26, -10, 3.4);
  pushZ(-21, -22, -10, 3.4);
  pushX(-25, -5, -26, 3.4);
  pushX(-21, -5, -22, 3.4);

  // --- ESCLUSA DE EVACUACIÓN (x:-5..5, z:-31..-20, h:4.1) ---
  pushX(-5, 5, -31, 4.1);
  pushX(-5, 5, -20, 4.1);
  // Pared Este alrededor de D9 (z:-25.5..-22.5)
  pushZ(5, -31, -26, 4.1);
  pushZ(5, -22, -20, 4.1);
  pushZ(5, -26, -25.5, 4.1, { doorJamb: true });
  pushZ(5, -22.5, -22, 4.1, { doorJamb: true });
  // Pared Oeste alrededor de D8 (z:-25.5..-22.5)
  pushZ(-5, -31, -26, 4.1);
  pushZ(-5, -22, -20, 4.1);
  pushZ(-5, -26, -25.5, 4.1, { doorJamb: true });
  pushZ(-5, -22.5, -22, 4.1, { doorJamb: true });

  return walls;
}

export const WALL_SEGMENTS = buildWallSegments();

export function createLayout() {
  const staticBoxes = WALL_SEGMENTS.map((w) => ({
    x0: w.x0, x1: w.x1, z0: w.z0, z1: w.z1, tag: 'wall',
  }));
  const staticCircles = [];

  // Colisionadores dinámicos de puertas cerradas
  const doorBoxes = new Map();
  for (const d of DOORS) {
    const hw = d.width * 0.5;
    const b = d.axis === 'x'
      ? { x0: d.x - hw, x1: d.x + hw, z0: d.z - 0.14, z1: d.z + 0.14, active: !d.defaultOpen, id: d.id }
      : { x0: d.x - 0.14, x1: d.x + 0.14, z0: d.z - hw, z1: d.z + hw, active: !d.defaultOpen, id: d.id };
    doorBoxes.set(d.id, b);
  }

  function addBox(x0, x1, z0, z1, tag = 'prop') {
    staticBoxes.push({ x0, x1, z0, z1, tag });
  }

  function addCircle(x, z, r, tag = 'prop') {
    staticCircles.push({ x, z, r, tag });
  }

  function setDoorBlocked(id, blocked) {
    const b = doorBoxes.get(id);
    if (b) b.active = !!blocked;
  }

  function pushOutAABB(pos, r, b) {
    const cx = Math.max(b.x0, Math.min(pos.x, b.x1));
    const cz = Math.max(b.z0, Math.min(pos.z, b.z1));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      const push = r - d;
      pos.x += (dx / d) * push;
      pos.z += (dz / d) * push;
    } else {
      // Centro dentro del AABB: expulsar por el lado más cercano
      const dl = Math.abs(pos.x - b.x0);
      const dr = Math.abs(b.x1 - pos.x);
      const dt = Math.abs(pos.z - b.z0);
      const db = Math.abs(b.z1 - pos.z);
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) pos.x = b.x0 - r;
      else if (m === dr) pos.x = b.x1 + r;
      else if (m === dt) pos.z = b.z0 - r;
      else pos.z = b.z1 + r;
    }
  }

  function resolveCollisions(x, z, r, ignoreDoors = false) {
    const pos = { x, z };
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < staticBoxes.length; i++) {
        pushOutAABB(pos, r, staticBoxes[i]);
      }
      if (!ignoreDoors) {
        doorBoxes.forEach((b) => {
          if (b.active) pushOutAABB(pos, r, b);
        });
      }
      for (let i = 0; i < staticCircles.length; i++) {
        const c = staticCircles[i];
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minR = r + c.r;
        const d2 = dx * dx + dz * dz;
        if (d2 < minR * minR) {
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            const push = minR - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          } else {
            pos.z += minR;
          }
        }
      }
    }
    return pos;
  }

  function roomAt(x, z) {
    for (let i = 0; i < ROOMS.length; i++) {
      const rm = ROOMS[i];
      if (x >= rm.x0 && x <= rm.x1 && z >= rm.z0 && z <= rm.z1) {
        return rm;
      }
    }
    return ROOMS[2]; // Atrio por defecto
  }

  function surfaceAt(x, z) {
    return roomAt(x, z).surface;
  }

  return {
    addBox,
    addCircle,
    setDoorBlocked,
    resolveCollisions,
    roomAt,
    surfaceAt,
    doorBoxes,
  };
}
