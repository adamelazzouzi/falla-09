// =========================================================================
// FALLA-09 — Secuencia cinematográfica de despertar en Enfermería
// =========================================================================
import { CHECKPOINTS, PLAYER } from '../config.js';
import { smoother, lerp } from '../cinema.js';

export function createWakeupSequence(camera, audio, player) {
  const overlay = document.getElementById('wake-overlay');
  const lids = document.getElementById('wake-lids');
  const fade = document.getElementById('wake-fade');

  let active = false;
  let elapsed = 0;
  let onDone = null;
  const DURATION = 5.4;

  function applyVisuals(blurPx, lidOpen, blackOpacity) {
    document.body.classList.toggle('wake-blur', blurPx > 0.3);
    document.documentElement.style.setProperty('--wake-blur', `${blurPx.toFixed(2)}px`);
    if (lids) {
      const closeAmt = Math.max(0, Math.min(1, 1 - lidOpen));
      lids.classList.toggle('on', closeAmt > 0.01 || active);
      lids.style.setProperty('--lid-close', closeAmt.toFixed(3));
    }
    if (fade) {
      fade.style.opacity = String(Math.max(0, Math.min(1, blackOpacity)));
    }
  }

  function start(doneCb) {
    active = true;
    elapsed = 0;
    onDone = doneCb || null;
    if (overlay) overlay.classList.add('on');
    if (lids) lids.classList.add('on');
    const cp = CHECKPOINTS.CP0;
    player.setTransform(cp.pos.x, cp.pos.z, cp.yaw, 0.25, PLAYER.floorEyeHeight);
    audio?.setMuffle(0.95);
    audio?.setTinnitus(1.0);
    applyVisuals(14, 0, 1);
  }

  function skip() {
    if (!active) return;
    finish();
  }

  function finish() {
    active = false;
    if (overlay) overlay.classList.remove('on');
    document.body.classList.remove('wake-blur');
    document.documentElement.style.setProperty('--wake-blur', '0px');
    applyVisuals(0, 1, 0);
    audio?.setMuffle(0);
    audio?.setTinnitus(0);
    const cp = CHECKPOINTS.CP0;
    player.setTransform(cp.pos.x, cp.pos.z, cp.yaw, 0, PLAYER.eyeHeight);
    camera.fov = 72;
    camera.updateProjectionMatrix();
    const cb = onDone;
    onDone = null;
    if (cb) cb();
  }

  function update(dt) {
    if (!active) return false;
    elapsed += dt;
    const t = Math.min(1, elapsed / DURATION);

    // Parpadeo progresivo estilo cine
    let lidOpen = 0;
    if (t < 0.18) lidOpen = 0;
    else if (t < 0.30) lidOpen = smoother((t - 0.18) / 0.12) * 0.45;
    else if (t < 0.40) lidOpen = lerp(0.45, 0.08, smoother((t - 0.30) / 0.1));
    else if (t < 0.56) lidOpen = lerp(0.08, 0.85, smoother((t - 0.40) / 0.16));
    else if (t < 0.64) lidOpen = lerp(0.85, 0.45, smoother((t - 0.56) / 0.08));
    else lidOpen = lerp(0.45, 1.0, smoother((t - 0.64) / 0.25));

    const blackOpacity = t < 0.2 ? 1 - smoother(t / 0.2) * 0.45 : Math.max(0, 0.55 * (1 - smoother((t - 0.2) / 0.38)));
    const blurPx = 14 * (1 - smoother(t * 1.05));

    applyVisuals(blurPx, lidOpen, blackOpacity);
    audio?.setMuffle(Math.max(0, 1 - smoother(t * 1.1)));
    audio?.setTinnitus(Math.max(0, 1 - smoother(Math.max(0, (t - 0.12) / 0.78))));

    // Cámara levantándose lentamente del suelo
    const rise = smoother(Math.max(0, (t - 0.32) / 0.64));
    const sway = Math.sin(elapsed * 2.1) * (1 - rise) * 0.22;
    const cp = CHECKPOINTS.CP0;
    const eyeY = lerp(PLAYER.floorEyeHeight, PLAYER.eyeHeight, rise);
    const pitch = lerp(0.28, 0.0, rise) + Math.sin(elapsed * 1.4) * (1 - rise) * 0.08;
    const roll = lerp(-0.18, 0.0, rise) + sway * 0.25;
    camera.position.set(cp.pos.x + sway * 0.18, eyeY, cp.pos.z);
    camera.rotation.set(pitch, cp.yaw + sway, roll);
    camera.fov = lerp(80, 72, rise);
    camera.updateProjectionMatrix();

    if (elapsed >= DURATION) {
      finish();
      return false;
    }
    return true;
  }

  return {
    get active() { return active; },
    start,
    skip,
    update,
  };
}
