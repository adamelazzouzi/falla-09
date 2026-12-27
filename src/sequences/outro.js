// =========================================================================
// FALLA-09 — Cinemática final de evacuación, estadísticas y créditos
// =========================================================================
import { smoother, lerp } from '../cinema.js';
import { formatTime } from '../ui/format.js';

export function createOutroSequence(camera, audio, cinemaFx) {
  const root = document.getElementById('outro');
  const stage = document.getElementById('outro-stage');
  const fade = document.getElementById('outro-fade');
  const skipBtn = document.getElementById('outro-skip');

  let active = false;
  let elapsed = 0;
  let phase = 'cine'; // 'cine' | 'summary'
  let stats = null;
  let onRestart = null;

  skipBtn?.addEventListener('click', () => {
    if (!active) return;
    showSummary();
  });

  function start(runStats, restartCb) {
    active = true;
    phase = 'cine';
    elapsed = 0;
    stats = runStats;
    onRestart = restartCb;
    audio?.playBulkheadSlam();
    audio?.setEvacMode(false);
    audio?.setTension(0);
    audio?.setMuffle(0.25);
    cinemaFx?.setLetterbox(true);
    if (root) root.classList.add('on');
    if (skipBtn) {
      skipBtn.classList.add('on');
      skipBtn.textContent = 'Saltar';
    }
    if (fade) fade.style.opacity = '0';
    if (stage) {
      stage.innerHTML = `<div class="ot-eyebrow">Esclusa sellada</div><div class="ot-line">Ascensor de emergencia en marcha…</div>`;
    }
  }

  function showSummary() {
    phase = 'summary';
    if (skipBtn) skipBtn.classList.remove('on');
    if (fade) fade.style.opacity = '0.82';
    audio?.setMuffle(0);
    if (!stage) return;
    const tStr = formatTime(stats?.elapsed || 0);
    const logs = stats?.logsCount || 0;
    const deaths = stats?.deaths || 0;
    stage.innerHTML = `
      <div class="ot-eyebrow">Evacuación completada</div>
      <h2 class="ot-title">FALLA-09</h2>
      <div class="ot-rule"></div>
      <p class="ot-line">Las compuertas de la esclusa resistieron el impacto de Sujeto-09. El ascensor alcanza la superficie con los primeros indicios del alba.</p>
      <div class="ot-stats">
        <div><span>Tiempo</span><b>${tStr}</b></div>
        <div><span>Registros</span><b>${logs} / 4</b></div>
        <div><span>Muertes</span><b>${deaths}</b></div>
      </div>
      <div style="margin-top:26px;font-family:var(--mono);font-size:11px;color:var(--muted);letter-spacing:0.08em;">
        FALLA-09 · Supervivencia narrativa 3D procedural
      </div>
      <div style="margin-top:22px;display:flex;justify-content:center;gap:12px;">
        <button id="outro-replay" class="menu-btn primary" style="width:auto;padding:11px 28px;" type="button">Jugar de nuevo</button>
      </div>
    `;
    document.getElementById('outro-replay')?.addEventListener('click', () => {
      hide();
      onRestart?.();
    });
  }

  function hide() {
    active = false;
    cinemaFx?.setLetterbox(false);
    if (root) root.classList.remove('on');
    if (skipBtn) skipBtn.classList.remove('on');
    if (fade) fade.style.opacity = '0';
  }

  function update(dt) {
    if (!active || phase !== 'cine') return;
    elapsed += dt;
    const t = Math.min(1, elapsed / 4.8);
    const e = smoother(t);
    // La cámara retrocede suavemente dentro de la esclusa mirando al portón blindado que se sella
    camera.position.set(lerp(0.2, 0.0, e), lerp(1.65, 2.35, e), lerp(-28.6, -24.0, e));
    camera.rotation.set(lerp(-0.02, 0.14, e), Math.PI, 0);
    if (fade) {
      fade.style.opacity = String(t > 0.55 ? smoother((t - 0.55) / 0.45) : 0);
    }
    if (elapsed >= 4.9) {
      showSummary();
    }
  }

  return {
    get active() { return active; },
    start,
    hide,
    update,
  };
}
