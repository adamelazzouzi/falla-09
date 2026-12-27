// =========================================================================
// FALLA-09 — Secuencia de muerte y reaparición instantánea en checkpoint
// =========================================================================

export function createDeathSequence(camera, audio, player) {
  const overlay = document.getElementById('death-screen');
  const causeEl = document.getElementById('death-cause');
  const flashEl = document.getElementById('death-flash');
  const respawnBtn = document.getElementById('respawn-btn');
  const menuBtn = document.getElementById('death-menu-btn');

  let active = false;
  let elapsed = 0;
  let startY = 1.65;
  let startRoll = 0;
  let onRespawn = null;
  let onMenu = null;

  respawnBtn?.addEventListener('click', () => {
    if (!active) return;
    hide();
    onRespawn?.();
  });

  menuBtn?.addEventListener('click', () => {
    if (!active) return;
    hide();
    onMenu?.();
  });

  function trigger(cause, respawnCb, menuCb) {
    if (active) return;
    active = true;
    elapsed = 0;
    onRespawn = respawnCb;
    onMenu = menuCb;
    startY = camera.position.y;
    startRoll = camera.rotation.z;
    if (causeEl) causeEl.textContent = cause || 'Has caído dentro del complejo.';
    if (flashEl) flashEl.style.opacity = '0.88';
    audio?.playDeathImpact();
    audio?.setMuffle(0.8);
    player.addShake(0.45);
    setTimeout(() => {
      if (active && overlay) overlay.classList.add('on');
      if (flashEl) flashEl.style.opacity = '0';
    }, 520);
  }

  function hide() {
    active = false;
    if (overlay) overlay.classList.remove('on');
    if (flashEl) flashEl.style.opacity = '0';
    audio?.setMuffle(0);
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    const t = Math.min(1, elapsed / 0.65);
    camera.position.y = startY + (0.36 - startY) * (t * t);
    camera.rotation.z = startRoll + (0.48 - startRoll) * t;
    camera.rotation.x = Math.min(0.38, camera.rotation.x + dt * 0.45);
  }

  return {
    get active() { return active; },
    trigger,
    hide,
    update,
  };
}
