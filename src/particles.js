// =========================================================================
// FALLA-09 — Sistema ligero de partículas con InstancedMesh
// Chispas eléctricas, columnas de vapor, polvo en suspensión y esporas
// =========================================================================
import * as THREE from 'three';

function createPool(scene, geo, mat, count) {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);

  const items = Array.from({ length: count }, () => ({
    alive: false,
    life: 0,
    maxLife: 1,
    x: 0, y: -50, z: 0,
    vx: 0, vy: 0, vz: 0,
    size: 0.1,
    grow: 0,
    gravity: 0,
    rx: 0, ry: 0,
  }));

  let cursor = 0;
  return { mesh, items, dummy, count, cursor };
}

export function createParticles(scene) {
  const sparks = createPool(
    scene,
    new THREE.BoxGeometry(0.032, 0.032, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }),
    110,
  );

  const steam = createPool(
    scene,
    new THREE.SphereGeometry(0.24, 6, 5),
    new THREE.MeshBasicMaterial({
      color: 0xd0dce2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    100,
  );

  const spores = createPool(
    scene,
    new THREE.SphereGeometry(0.045, 5, 4),
    new THREE.MeshBasicMaterial({
      color: 0x56f28a,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    60,
  );

  const dust = createPool(
    scene,
    new THREE.BoxGeometry(0.025, 0.025, 0.025),
    new THREE.MeshBasicMaterial({
      color: 0x9ab0bc,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    90,
  );

  // Sembrar motas de polvo flotantes alrededor del laboratorio
  const dustBounds = [
    [-5.5, 5.5, 18.5, 27.5],
    [-8.5, 8.5, -7.5, 7.5],
    [17.5, 30.5, -8.5, 6.5],
    [-30.5, -17.5, -9.5, 7.5],
  ];
  for (let i = 0; i < dust.count; i++) {
    const b = dustBounds[i % dustBounds.length];
    const p = dust.items[i];
    p.alive = true;
    p.life = Math.random() * 10;
    p.maxLife = 10;
    p.x = b[0] + Math.random() * (b[1] - b[0]);
    p.y = 0.4 + Math.random() * 3.1;
    p.z = b[2] + Math.random() * (b[3] - b[2]);
    p.vx = (Math.random() - 0.5) * 0.08;
    p.vy = 0.02 + Math.random() * 0.04;
    p.vz = (Math.random() - 0.5) * 0.08;
    p.size = 0.7 + Math.random() * 0.9;
  }

  function spawn(pool, x, y, z, vx, vy, vz, maxLife, size, grow = 0, gravity = 0) {
    const p = pool.items[pool.cursor];
    pool.cursor = (pool.cursor + 1) % pool.count;
    p.alive = true;
    p.life = 0;
    p.maxLife = maxLife;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.size = size;
    p.grow = grow;
    p.gravity = gravity;
    p.rx = Math.random() * Math.PI;
    p.ry = Math.random() * Math.PI;
  }

  function emitSparks(x, y, z, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.6;
      spawn(
        sparks,
        x, y, z,
        Math.cos(a) * spd,
        1.2 + Math.random() * 2.8,
        Math.sin(a) * spd,
        0.25 + Math.random() * 0.35,
        0.8 + Math.random() * 0.6,
        -0.5,
        -9.5,
      );
    }
  }

  function emitSteam(x, y, z, vx = 0, vy = 1.8, vz = 0, count = 2, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      spawn(
        steam,
        x + (Math.random() - 0.5) * 0.25,
        y + (Math.random() - 0.5) * 0.15,
        z + (Math.random() - 0.5) * 0.25,
        vx + (Math.random() - 0.5) * 0.85,
        vy + Math.random() * 0.9,
        vz + (Math.random() - 0.5) * 0.85,
        0.75 + Math.random() * 0.65,
        0.55 * scale + Math.random() * 0.35,
        1.65 * scale,
        -0.15,
      );
    }
  }

  function emitSpore(x, y, z, radius = 2.8) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    spawn(
      spores,
      x + Math.cos(a) * r,
      y + Math.random() * 0.6,
      z + Math.sin(a) * r,
      (Math.random() - 0.5) * 0.28,
      0.32 + Math.random() * 0.4,
      (Math.random() - 0.5) * 0.28,
      2.2 + Math.random() * 1.4,
      0.7 + Math.random() * 0.7,
      -0.15,
      0,
    );
  }

  function updatePool(pool, dt, mode) {
    const d = pool.dummy;
    for (let i = 0; i < pool.count; i++) {
      const p = pool.items[i];
      if (!p.alive) continue;
      p.life += dt;
      if (mode === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y > 3.6) p.y = 0.35;
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(0, 0, 0);
        const s = p.size * (0.65 + 0.35 * Math.sin(p.life * 1.1 + i));
        d.scale.set(s, s, s);
      } else {
        if (p.life >= p.maxLife) {
          p.alive = false;
          d.scale.set(0, 0, 0);
          d.position.set(0, -50, 0);
          d.updateMatrix();
          pool.mesh.setMatrixAt(i, d.matrix);
          continue;
        }
        const t = p.life / p.maxLife;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (mode === 'sparks' && p.y < 0.03) {
          p.y = 0.03;
          p.vy = Math.abs(p.vy) * 0.4;
          p.vx *= 0.6;
          p.vz *= 0.6;
        }
        d.position.set(p.x, p.y, p.z);
        if (mode === 'sparks') {
          d.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
          const s = Math.max(0.05, p.size * (1 - t * 0.85));
          d.scale.set(s, s, s * (1 + Math.hypot(p.vx, p.vy, p.vz) * 0.25));
        } else {
          const s = Math.max(0.02, (p.size + p.grow * t) * (1 - Math.pow(t, 2.1)));
          d.rotation.set(p.rx + t * 0.5, p.ry + t * 0.4, 0);
          d.scale.set(s, s, s);
        }
      }
      d.updateMatrix();
      pool.mesh.setMatrixAt(i, d.matrix);
    }
    pool.mesh.instanceMatrix.needsUpdate = true;
  }

  function update(dt) {
    updatePool(sparks, dt, 'sparks');
    updatePool(steam, dt, 'steam');
    updatePool(spores, dt, 'spores');
    updatePool(dust, dt, 'dust');
  }

  return { emitSparks, emitSteam, emitSpore, update };
}
