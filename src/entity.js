// =========================================================================
// FALLA-09 — Sujeto-09: entidad hostil 3D articulada con navegación BFS
// =========================================================================
import * as THREE from 'three';
import { ENTITY, WAYPOINTS } from './config.js';
import { box, cyl, cone } from './geometry.js';

const WP_MAP = new Map(WAYPOINTS.map((w) => [w.id, w]));

function nearestWaypoint(x, z) {
  let best = WAYPOINTS[0];
  let bestD2 = Infinity;
  for (let i = 0; i < WAYPOINTS.length; i++) {
    const w = WAYPOINTS[i];
    const d2 = (w.x - x) * (w.x - x) + (w.z - z) * (w.z - z);
    if (d2 < bestD2) {
      bestD2 = d2;
      best = w;
    }
  }
  return best.id;
}

function bfsPath(startId, goalId) {
  if (startId === goalId) return [goalId];
  const queue = [startId];
  const prev = new Map([[startId, null]]);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === goalId) break;
    const node = WP_MAP.get(cur);
    if (!node) continue;
    for (const nxt of node.links) {
      if (!prev.has(nxt)) {
        prev.set(nxt, cur);
        queue.push(nxt);
      }
    }
  }
  if (!prev.has(goalId)) return [goalId];
  const path = [];
  let c = goalId;
  while (c !== null) {
    path.push(c);
    c = prev.get(c);
  }
  path.reverse();
  return path;
}

export function createEntity(scene, mats, layout, audio) {
  const root = new THREE.Group();
  root.name = 'sujeto_09';
  root.visible = false;
  scene.add(root);

  // Cuerpo principal (ligeramente encorvado, alto ~2.42 m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.12, 0);
  root.add(pelvis);

  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  spine.rotation.x = 0.28; // postura predadora inclinada hacia delante
  pelvis.add(spine);

  // Torso y costillas expuestas
  box(spine, 0.56, 0.72, 0.36, mats.entitySkin, 0, 0.42, 0);
  for (let i = 0; i < 4; i++) {
    box(spine, 0.62 - i * 0.05, 0.055, 0.4, mats.entityBone, 0, 0.22 + i * 0.14, 0.02);
  }
  // Crestas dorsales y zarcillos
  for (let i = 0; i < 3; i++) {
    cone(spine, 0.05, 0.34, mats.entityBone, 0, 0.32 + i * 0.2, -0.26, 6, { rx: -0.95 });
  }
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.14);
  spine.add(head);
  box(head, 0.28, 0.38, 0.34, mats.entitySkin, 0, 0.1, 0);
  box(head, 0.22, 0.16, 0.26, mats.entityBone, 0, -0.08, 0.08);
  // Ojos rojos brillantes en hendidura
  box(head, 0.08, 0.032, 0.04, mats.entityEye, -0.075, 0.13, 0.175);
  box(head, 0.08, 0.032, 0.04, mats.entityEye, 0.075, 0.13, 0.175);

  // Luz roja sutil que anuncia su presencia en los pasillos
  const eyeLight = new THREE.PointLight('#ff2020', 2.2, 6.2, 1.8);
  eyeLight.position.set(0, 0.12, 0.32);
  head.add(eyeLight);

  // Brazos largos con garras
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.38, 0.68, 0.02);
    spine.add(shoulder);
    cyl(shoulder, 0.07, 0.055, 0.64, mats.entitySkin, 0, -0.3, 0, 7);
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.6, 0);
    forearm.rotation.x = -0.35;
    shoulder.add(forearm);
    cyl(forearm, 0.055, 0.04, 0.62, mats.entitySkin, 0, -0.3, 0, 7);
    // Garras
    for (let c = -1; c <= 1; c++) {
      cone(forearm, 0.018, 0.24, mats.entityBone, c * 0.035, -0.68, 0.05, 5, { rx: 0.45 });
    }
    return { shoulder, forearm };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Piernas inversas / zancuda
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.2, 0, 0);
    pelvis.add(hip);
    cyl(hip, 0.085, 0.065, 0.56, mats.entitySkin, 0, -0.28, 0, 7);
    const shin = new THREE.Group();
    shin.position.set(0, -0.54, 0);
    shin.rotation.x = 0.18;
    hip.add(shin);
    cyl(shin, 0.06, 0.045, 0.58, mats.entitySkin, 0, -0.29, 0, 7);
    box(shin, 0.12, 0.07, 0.28, mats.entityBone, 0, -0.58, 0.08);
    return { hip, shin };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  const pos = { x: ENTITY.spawnPos.x, z: ENTITY.spawnPos.z };
  let yaw = 0;
  let state = 'dormant'; // 'dormant' | 'lurk' | 'intro' | 'chase'
  let introTimer = 0;
  let path = [];
  let pathTimer = 0;
  let animPhase = 0;
  let stepAccum = 0;

  function place(x, z, newYaw = 0) {
    pos.x = x;
    pos.z = z;
    yaw = newYaw;
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
  }

  function setDormant() {
    state = 'dormant';
    root.visible = false;
    path = [];
    place(ENTITY.spawnPos.x, ENTITY.spawnPos.z, 0);
  }

  function setLurking() {
    state = 'lurk';
    root.visible = true;
    place(ENTITY.spawnPos.x, ENTITY.spawnPos.z, 0); // Mira hacia el sur (Atrio) a través del ventanal
  }

  function startChase() {
    state = 'intro';
    introTimer = 2.0;
    root.visible = true;
    place(ENTITY.spawnPos.x, ENTITY.spawnPos.z, 0);
    path = [];
    pathTimer = 0;
    audio?.playEntityRoar();
  }

  function resumeChaseAt(x, z) {
    state = 'chase';
    root.visible = true;
    place(x, z, 0);
    path = [];
    pathTimer = 0;
  }

  function update(dt, time, playerPos) {
    if (state === 'dormant') {
      return { dist: Infinity, caught: false, tension: 0 };
    }

    const dxP = playerPos.x - pos.x;
    const dzP = playerPos.z - pos.z;
    const dist = Math.hypot(dxP, dzP);

    if (state === 'lurk') {
      // Observa inquietantemente detrás del vidrio blindado
      yaw = Math.atan2(dxP, dzP);
      root.rotation.y = yaw;
      spine.rotation.x = 0.25 + Math.sin(time * 1.9) * 0.05;
      head.rotation.z = Math.sin(time * 1.2) * 0.14;
      armL.shoulder.rotation.x = 0.12 * Math.sin(time * 1.5);
      armR.shoulder.rotation.x = -0.12 * Math.sin(time * 1.5);
      return { dist, caught: false, tension: 0.18 };
    }

    if (state === 'intro') {
      introTimer -= dt;
      // Ruge y se abalanza hacia la puerta norte D4
      yaw = Math.atan2(dxP, dzP);
      root.rotation.y = yaw;
      pelvis.position.y = 1.12 + Math.sin(time * 18) * 0.03;
      spine.rotation.x = -0.12 + Math.sin(time * 14) * 0.06;
      armL.shoulder.rotation.x = -0.95;
      armR.shoulder.rotation.x = -0.95;
      if (introTimer <= 0) {
        state = 'chase';
      }
      return { dist, caught: false, tension: 0.85 };
    }

    // --- CHASE ---
    pathTimer -= dt;
    if (pathTimer <= 0) {
      pathTimer = 0.28;
      const startWp = nearestWaypoint(pos.x, pos.z);
      const goalWp = nearestWaypoint(playerPos.x, playerPos.z);
      path = bfsPath(startWp, goalWp);
    }

    let targetX = playerPos.x;
    let targetZ = playerPos.z;
    const sameRoom = layout.roomAt(pos.x, pos.z).id === layout.roomAt(playerPos.x, playerPos.z).id;

    if (!sameRoom && path.length > 0) {
      const wp = WP_MAP.get(path[0]);
      if (wp) {
        const dWp = Math.hypot(wp.x - pos.x, wp.z - pos.z);
        if (dWp < 1.15 && path.length > 1) {
          path.shift();
        }
        const curWp = WP_MAP.get(path[0]);
        if (curWp) {
          targetX = curWp.x;
          targetZ = curWp.z;
        }
      }
    }

    const tx = targetX - pos.x;
    const tz = targetZ - pos.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const nx = tx / tLen;
    const nz = tz / tLen;

    // Velocidad escala ligeramente si está muy lejos para mantener tensión
    const speed = dist > 22 ? ENTITY.enragedSpeed : ENTITY.chaseSpeed;
    const nextPos = layout.resolveCollisions(
      pos.x + nx * speed * dt,
      pos.z + nz * speed * dt,
      ENTITY.radius,
    );
    const moved = Math.hypot(nextPos.x - pos.x, nextPos.z - pos.z);
    pos.x = nextPos.x;
    pos.z = nextPos.z;
    root.position.set(pos.x, 0, pos.z);

    // Giro suave hacia la dirección de avance
    const desiredYaw = Math.atan2(nx, nz);
    let diff = desiredYaw - yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    yaw += diff * Math.min(1, dt * ENTITY.turnSpeed);
    root.rotation.y = yaw;

    // Animación de zancada agresiva
    animPhase += (moved > 0.01 ? 10.5 : 4.0) * dt;
    const swing = Math.sin(animPhase);
    pelvis.position.y = 1.1 + Math.abs(swing) * 0.09;
    spine.rotation.x = 0.34 + Math.cos(animPhase * 2) * 0.04;
    head.rotation.z = swing * 0.09;
    legL.hip.rotation.x = swing * 0.68;
    legR.hip.rotation.x = -swing * 0.68;
    armL.shoulder.rotation.x = -0.65 - swing * 0.55;
    armR.shoulder.rotation.x = -0.65 + swing * 0.55;
    armL.forearm.rotation.x = -0.45;
    armR.forearm.rotation.x = -0.45;

    stepAccum += moved;
    if (stepAccum >= 2.2) {
      stepAccum = 0;
      const prox = Math.max(0, 1 - dist / 26);
      audio?.playEntityStep(prox);
    }

    const tension = Math.max(0.15, Math.min(1, 1 - (dist - 2.0) / 26.0));
    const caught = dist < ENTITY.killRange;
    return { dist, caught, tension };
  }

  return {
    root,
    pos,
    get state() { return state; },
    setDormant,
    setLurking,
    startChase,
    resumeChaseAt,
    update,
  };
}
