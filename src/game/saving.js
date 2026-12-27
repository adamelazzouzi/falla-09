// =========================================================================
// FALLA-09 — Gestión de checkpoints consistentes y restauración total
// =========================================================================
import { CHECKPOINTS, DOORS, ENTITY } from '../config.js';
import { cloneState, applyState } from './state.js';
import { writeLocalSave } from '../save.js';

export function createCheckpointManager(ctx) {
  let snapshot = null;

  function capture(cpId, silent = false) {
    if (CHECKPOINTS[cpId]) {
      ctx.state.checkpointId = cpId;
    }
    snapshot = cloneState(ctx.state);
    snapshot.hp = 100;
    writeLocalSave(ctx.state, snapshot);
    if (!silent) {
      ctx.hud.flashSaved();
      ctx.hud.showToast(`Punto de control: ${CHECKPOINTS[ctx.state.checkpointId]?.label || cpId}`, 'info');
    }
  }

  function restoreWorldFromState() {
    const s = ctx.state;
    // Restaurar puertas instantáneamente sin desfasar colisiones
    for (const d of DOORS) {
      const unlocked = s.doorsUnlocked.includes(d.id) || !d.requires;
      const open = s.doorsOpen.includes(d.id);
      ctx.arch.resetDoorInstant(d.id, unlocked, open);
    }

    // Linterna
    ctx.flashlight.setOwned(s.inventory.includes('flashlight'));
    ctx.flashlight.setOn(s.inventory.includes('flashlight') && s.flashlightOn);

    // Entidad y ambiente
    ctx.audio.setEvacMode(s.evacActive);
    if (s.evacActive) {
      ctx.entity.resumeChaseAt(ENTITY.spawnPos.x, ENTITY.spawnPos.z + 1.0);
    } else if (s.inventory.includes('overrideKey')) {
      ctx.entity.setLurking();
    } else {
      ctx.entity.setDormant();
    }
  }

  function respawn() {
    const base = snapshot ? cloneState(snapshot) : cloneState(ctx.state);
    // Conservar contador de muertes y tiempo acumulado real
    const deaths = ctx.state.deaths;
    const elapsed = ctx.state.elapsed;
    applyState(ctx.state, base);
    ctx.state.deaths = deaths;
    ctx.state.elapsed = elapsed;
    ctx.state.hp = 100;

    const cp = CHECKPOINTS[ctx.state.checkpointId] || CHECKPOINTS.CP0;
    ctx.player.setTransform(cp.pos.x, cp.pos.z, cp.yaw, 0);
    ctx.player.resetStamina();
    restoreWorldFromState();
    ctx.audio.setMuffle(0);
    ctx.audio.setTinnitus(0);
    ctx.audio.setTension(ctx.state.evacActive ? 0.5 : 0);
    ctx.hud.showToast(`Reapareces en ${cp.label}`, 'info');
  }

  function getSnapshot() {
    return snapshot;
  }

  function setSnapshot(snap) {
    snapshot = snap ? cloneState(snap) : cloneState(ctx.state);
  }

  return {
    capture,
    restoreWorldFromState,
    respawn,
    getSnapshot,
    setSnapshot,
  };
}
