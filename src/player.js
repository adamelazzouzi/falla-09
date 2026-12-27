// =========================================================================
// FALLA-09 — Controlador FPS: Pointer Lock, colisión deslizante, estamina
// =========================================================================
import { PLAYER } from './config.js';

export function createPlayer(camera, layout, audio) {
  const pos = { x: 0, y: 0, z: 24.5 };
  const vel = { x: 0, z: 0 };
  let yaw = 0;
  let pitch = 0;
  let eyeY = PLAYER.eyeHeight;
  let bobPhase = 0;
  let stepAccum = 0;
  let stamina = PLAYER.maxStamina;
  let exhausted = false;
  let regenDelay = 0;
  let shakeAmp = 0;
  let roll = 0;
  let moving = false;
  let sprinting = false;
  let locked = false;

  const keys = new Set();

  function onKeyDown(e) {
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function clearKeys() {
    keys.clear();
  }

  function onMouseMove(e) {
    if (!locked) return;
    yaw -= e.movementX * PLAYER.mouseSens;
    pitch -= e.movementY * PLAYER.mouseSens;
    pitch = Math.max(-PLAYER.pitchLimit, Math.min(PLAYER.pitchLimit, pitch));
  }

  function setLocked(v) {
    locked = !!v;
    if (!locked) {
      vel.x = 0;
      vel.z = 0;
      moving = false;
      sprinting = false;
    }
  }

  function setTransform(x, z, newYaw = yaw, newPitch = 0, newEyeY = PLAYER.eyeHeight) {
    pos.x = x;
    pos.z = z;
    yaw = newYaw;
    pitch = newPitch;
    eyeY = newEyeY;
    vel.x = 0;
    vel.z = 0;
    bobPhase = 0;
    syncCamera();
  }

  function addShake(amount) {
    shakeAmp = Math.min(0.45, Math.max(shakeAmp, amount));
  }

  function resetStamina() {
    stamina = PLAYER.maxStamina;
    exhausted = false;
    regenDelay = 0;
  }

  function getForward() {
    return {
      x: -Math.sin(yaw),
      z: -Math.cos(yaw),
    };
  }

  function syncCamera(dt = 0) {
    if (shakeAmp > 0.001) {
      shakeAmp = Math.max(0, shakeAmp - dt * 1.15);
    } else {
      shakeAmp = 0;
    }
    const sx = shakeAmp * (Math.random() - 0.5) * 0.25;
    const sy = shakeAmp * (Math.random() - 0.5) * 0.22;
    const bobOffset = moving
      ? Math.sin(bobPhase) * (sprinting ? PLAYER.bobAmpSprint : PLAYER.bobAmpWalk)
      : Math.sin(performance.now() * 0.0014) * 0.01;
    camera.position.set(pos.x + sx, eyeY + bobOffset + sy, pos.z);
    camera.rotation.set(pitch, yaw, roll + sx * 0.25);
  }

  function update(dt) {
    // Dirección deseada según teclado
    let f = 0;
    let r = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) r += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) r -= 1;

    const len = Math.hypot(f, r);
    if (len > 0) {
      f /= len;
      r /= len;
    }

    const wantSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && len > 0.1 && f > -0.2;
    if (wantSprint && !exhausted && stamina > 1) {
      sprinting = true;
      stamina = Math.max(0, stamina - PLAYER.staminaDrain * dt);
      regenDelay = PLAYER.staminaRegenDelay;
      if (stamina <= 0.2) {
        exhausted = true;
        sprinting = false;
      }
    } else {
      sprinting = false;
      if (regenDelay > 0) {
        regenDelay -= dt;
      } else {
        stamina = Math.min(PLAYER.maxStamina, stamina + PLAYER.staminaRegen * dt);
        if (exhausted && stamina >= PLAYER.exhaustThreshold) {
          exhausted = false;
        }
      }
    }

    const targetSpeed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const tvx = (fwdX * f + rightX * r) * targetSpeed;
    const tvz = (fwdZ * f + rightZ * r) * targetSpeed;
    const rate = len > 0 ? PLAYER.accel : PLAYER.decel;
    const blend = Math.min(1, rate * dt);
    vel.x += (tvx - vel.x) * blend;
    vel.z += (tvz - vel.z) * blend;

    // Movimiento deslizante eje a eje para no atascarse en esquinas
    const nextX = layout.resolveCollisions(pos.x + vel.x * dt, pos.z, PLAYER.radius);
    pos.x = nextX.x;
    pos.z = nextX.z;
    const nextZ = layout.resolveCollisions(pos.x, pos.z + vel.z * dt, PLAYER.radius);
    pos.x = nextZ.x;
    pos.z = nextZ.z;

    const speed = Math.hypot(vel.x, vel.z);
    moving = speed > 0.35;

    // Inclinación lateral sutil al desplazarse de lado
    const targetRoll = -r * (sprinting ? 0.022 : 0.012);
    roll += (targetRoll - roll) * Math.min(1, dt * 8);

    // Recuperar altura de ojos si veníamos de cinemática
    eyeY += (PLAYER.eyeHeight - eyeY) * Math.min(1, dt * 6);

    // Cabeceo y pasos por superficie
    if (moving) {
      const freq = sprinting ? PLAYER.bobFreqSprint : PLAYER.bobFreqWalk;
      bobPhase += freq * dt;
      stepAccum += speed * dt;
      const stepStride = sprinting ? 1.85 : 1.55;
      if (stepAccum >= stepStride) {
        stepAccum = 0;
        if (audio) {
          audio.playFootstep(layout.surfaceAt(pos.x, pos.z), sprinting ? 0.85 : 0.55);
        }
      }
    } else {
      stepAccum = Math.min(stepAccum, 0.9);
    }

    syncCamera(dt);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', clearKeys);

  return {
    pos,
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get stamina() { return stamina; },
    get exhausted() { return exhausted; },
    get sprinting() { return sprinting; },
    get locked() { return locked; },
    setLocked,
    setTransform,
    addShake,
    resetStamina,
    getForward,
    syncCamera,
    update,
    clearKeys,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', clearKeys);
    },
  };
}
