// =========================================================================
// FALLA-09 — Detección de objetivos interactivos por proximidad y dirección
// =========================================================================
import { ITEMS, LOGS, DOORS, STATIONS, PLAYER } from './config.js';

export function createInteractor(ctx) {
  function findTarget(player, state) {
    const px = player.pos.x;
    const pz = player.pos.z;
    const fwd = player.getForward();

    let best = null;
    let bestScore = Infinity;

    const consider = (tx, tz, maxDist, info) => {
      const dx = tx - px;
      const dz = tz - pz;
      const dist = Math.hypot(dx, dz);
      if (dist > maxDist) return;
      const dot = dist > 0.05 ? (dx * fwd.x + dz * fwd.z) / dist : 1;
      if (dot < 0.35 && dist > 1.25) return;
      const score = dist - dot * 0.7;
      if (score < bestScore) {
        bestScore = score;
        best = info;
      }
    };

    // 1. Objetos recogibles
    Object.values(ITEMS).forEach((item) => {
      if (state.inventory.includes(item.id)) return;
      if (item.id === 'keycard' && !state.powerRestored) return;
      consider(item.pos.x, item.pos.z, PLAYER.interactDist, {
        key: 'E',
        label: `Recoger ${item.name}`,
        act: () => ctx.onPickup(item),
      });
    });

    // 2. Registros de audio/texto
    for (const log of LOGS) {
      const read = state.logsRead.includes(log.id);
      consider(log.pos.x, log.pos.z, PLAYER.interactDist, {
        key: 'E',
        label: read ? `Releer ${log.title}` : `Leer ${log.title}`,
        act: () => ctx.onReadLog(log),
      });
    }

    // 3. Puertas interactuables
    for (const d of DOORS) {
      const doorObj = ctx.arch.doorObjects.get(d.id);
      if (!doorObj || doorObj.open) continue;
      if (d.requires === 'evac_breach') continue;
      let label = `Abrir ${d.label}`;
      if (!doorObj.unlocked) {
        if (d.requires === 'keycard') {
          label = state.inventory.includes('keycard')
            ? `Desbloquear ${d.label} (Tarjeta Nv.2)`
            : `${d.label} · Requiere Tarjeta Nv.2`;
        } else if (d.requires === 'evac') {
          label = `${d.label} · Bloqueada hasta evacuación`;
        }
      }
      consider(d.x, d.z, 2.7, {
        key: 'E',
        label,
        act: () => ctx.onDoor(d),
      });
    }

    // 4. Panel del generador
    consider(STATIONS.generatorPanel.x, STATIONS.generatorPanel.z, 3.0, {
      key: 'E',
      label: state.powerRestored
        ? 'Generador estabilizado (EN LÍNEA)'
        : `Insertar fusibles (${state.fusesInserted || 0}/2)`,
      act: () => ctx.onGenerator(),
    });

    // 5. Terminal de bioseguridad
    consider(STATIONS.bioTerminal.x, STATIONS.bioTerminal.z, 2.9, {
      key: 'E',
      label: state.codeKnown
        ? 'Terminal bioseguridad · Código 0472'
        : 'Acceder al terminal de bioseguridad',
      act: () => ctx.onBioTerminal(),
    });

    // 6. Consola central del Atrio
    consider(STATIONS.console.x, STATIONS.console.z, 3.0, {
      key: 'E',
      label: state.evacActive
        ? 'Evacuación en curso · ¡Huye a la esclusa!'
        : 'Activar consola de evacuación',
      act: () => ctx.onConsole(),
    });

    // 7. Palanca de escape en Esclusa
    consider(STATIONS.escapeLever.x, STATIONS.escapeLever.z, 3.0, {
      key: 'E',
      label: state.evacActive
        ? 'Accionar palanca · ¡ESCAPAR!'
        : 'Esclusa bloqueada · Activa la evacuación',
      act: () => ctx.onEscapeLever(),
    });

    return best;
  }

  return { findTarget };
}
