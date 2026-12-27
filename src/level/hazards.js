// =========================================================================
// FALLA-09 — Peligros ambientales (vapor intermitente, arco eléctrico, fuga)
// =========================================================================
import * as THREE from 'three';
import { HAZARDS } from '../config.js';
import { cyl } from '../geometry.js';

export function createHazards(scene, mats, particles) {
  const root = new THREE.Group();
  root.name = 'hazards';
  scene.add(root);

  const items = [];
  let steamTick = 0;
  let sparkTick = 0;
  let sporeTick = 0;

  for (const h of HAZARDS) {
    if (h.type === 'steam') {
      // Válvula rota en el suelo/lateral
      const noz = new THREE.Group();
      noz.position.set(h.x, 0.25, h.z);
      cyl(noz, 0.16, 0.2, 0.5, mats.pipeRust, 0, 0, 0, 8);
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, transparent: true, opacity: 0.2 });
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.35, h.radius, 18), glowMat);
      glow.rotation.x = -Math.PI * 0.5;
      glow.position.y = -0.22;
      noz.add(glow);
      root.add(noz);
      items.push({ def: h, glowMat, active: false, telegraph: false });
    } else if (h.type === 'electric') {
      const w = h.x1 - h.x0;
      const d = h.z1 - h.z0;
      const cx = (h.x0 + h.x1) * 0.5;
      const cz = (h.z0 + h.z1) * 0.5;
      const puddle = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.water);
      puddle.rotation.x = -Math.PI * 0.5;
      puddle.position.set(cx, 0.02, cz);
      root.add(puddle);

      const arcMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      });
      const arcPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, d - 0.3), arcMat);
      arcPlane.rotation.x = -Math.PI * 0.5;
      arcPlane.position.set(cx, 0.035, cz);
      root.add(arcPlane);
      items.push({ def: h, arcMat, cx, cz, active: false, telegraph: false });
    } else if (h.type === 'radiation') {
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(h.radius, 24), mats.toxic);
      puddle.rotation.x = -Math.PI * 0.5;
      puddle.position.set(h.x, 0.025, h.z);
      root.add(puddle);
      items.push({ def: h, active: true, telegraph: false });
    }
  }

  function update(dt, time, state, playerPos, audio) {
    steamTick += dt;
    sparkTick += dt;
    sporeTick += dt;

    let totalDps = 0;
    let damageCause = null;
    let geigerLevel = 0;
    let nearSteamHiss = 0;

    for (const item of items) {
      const h = item.def;

      if (h.type === 'steam') {
        const phase = time % h.cycle;
        const active = phase >= h.activeStart && phase <= h.activeEnd;
        const telegraph = !active && phase >= h.activeStart - h.telegraphLead && phase < h.activeStart;
        item.active = active;
        item.telegraph = telegraph;
        item.glowMat.opacity = active ? 0.42 : telegraph ? 0.24 : 0.06;
        item.glowMat.color.setHex(active ? 0xff4d33 : telegraph ? 0xffc145 : 0x55606e);

        if (steamTick >= 0.08 && (active || telegraph)) {
          particles.emitSteam(
            h.x,
            0.3,
            h.z,
            (h.dir?.x || 0) * (active ? 0.9 : 0.2),
            active ? 2.8 : 0.9,
            (h.dir?.z || 0) * (active ? 0.9 : 0.2),
            active ? 2 : 1,
            active ? 1.15 : 0.55,
          );
        }

        const dist = Math.hypot(playerPos.x - h.x, playerPos.z - h.z);
        if (active && dist < 8.5) {
          nearSteamHiss = Math.max(nearSteamHiss, 1 - dist / 8.5);
        }
        if (active && dist < h.radius) {
          totalDps += h.dps;
          damageCause = 'Quemadura por fuga de vapor a alta presión';
        }
      } else if (h.type === 'electric') {
        const disabled = !!state.powerRestored;
        if (disabled) {
          item.active = false;
          item.telegraph = false;
          item.arcMat.opacity = 0.0;
          continue;
        }
        const phase = time % h.cycle;
        const active = phase >= h.activeStart && phase <= h.activeEnd;
        const telegraph = !active && phase >= h.activeStart - h.telegraphLead;
        item.active = active;
        item.telegraph = telegraph;
        item.arcMat.opacity = active ? 0.36 + Math.random() * 0.32 : telegraph ? 0.14 : 0.0;

        if (sparkTick >= 0.1 && (active || telegraph)) {
          const sx = h.x0 + Math.random() * (h.x1 - h.x0);
          const sz = h.z0 + Math.random() * (h.z1 - h.z0);
          particles.emitSparks(sx, 0.12, sz, active ? 5 : 2);
          if (active && audio) {
            const dist = Math.hypot(playerPos.x - item.cx, playerPos.z - item.cz);
            if (dist < 10.0) audio.playSpark((1 - dist / 10.0) * 0.7);
          }
        }

        if (
          active
          && playerPos.x >= h.x0 && playerPos.x <= h.x1
          && playerPos.z >= h.z0 && playerPos.z <= h.z1
        ) {
          totalDps += h.dps;
          damageCause = 'Descarga eléctrica mortal en el Ala Eléctrica';
        }
      } else if (h.type === 'radiation') {
        if (sporeTick >= 0.16) {
          particles.emitSpore(h.x, 0.1, h.z, h.radius * 0.9);
        }
        const dist = Math.hypot(playerPos.x - h.x, playerPos.z - h.z);
        if (dist < h.radius + 4.5) {
          geigerLevel = Math.max(geigerLevel, 1 - Math.max(0, dist - 1.2) / (h.radius + 3.3));
        }
        if (dist < h.radius) {
          totalDps += h.dps;
          damageCause = 'Exposición letal a la fuga biológica de la Cámara 04';
        }
      }
    }

    if (steamTick >= 0.08) steamTick = 0;
    if (sparkTick >= 0.1) sparkTick = 0;
    if (sporeTick >= 0.16) sporeTick = 0;

    if (audio) audio.setSteamLevel(nearSteamHiss);

    return { dps: totalDps, cause: damageCause, geigerLevel };
  }

  return { root, update };
}
