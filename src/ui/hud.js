// =========================================================================
// FALLA-09 — HUD principal, prompt de interacción, viñetas y notificaciones
// =========================================================================

export function createHud() {
  const roomNameEl = document.getElementById('room-name');
  const cpLabelEl = document.getElementById('cp-label');
  const objTextEl = document.getElementById('objective-text');
  const hpFillEl = document.getElementById('hp-fill');
  const hpNumEl = document.getElementById('hp-num');
  const stamFillEl = document.getElementById('stam-fill');
  const lampStateEl = document.getElementById('lamp-state');
  const promptEl = document.getElementById('prompt');
  const promptKeyEl = document.getElementById('prompt-key');
  const promptTextEl = document.getElementById('prompt-text');
  const resumeEl = document.getElementById('resume');
  const saveTagEl = document.getElementById('save-tag');
  const toastEl = document.getElementById('toast');
  const chaseBannerEl = document.getElementById('chase-banner');
  const chaseDistEl = document.getElementById('chase-dist');
  const dmgVigEl = document.getElementById('damage-vignette');
  const geigerVigEl = document.getElementById('geiger-vignette');
  const chaseVigEl = document.getElementById('chase-vignette');

  let toastTimer = null;
  let saveTimer = null;

  function showToast(msg, tone = 'info') {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.dataset.tone = tone;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2800);
  }

  function flashSaved() {
    if (!saveTagEl) return;
    saveTagEl.classList.add('on');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveTagEl.classList.remove('on'), 1800);
  }

  function setPrompt(target) {
    if (!promptEl) return;
    if (!target) {
      promptEl.classList.remove('on');
      return;
    }
    if (promptKeyEl) promptKeyEl.textContent = target.key || 'E';
    if (promptTextEl) promptTextEl.textContent = target.label;
    promptEl.classList.add('on');
  }

  function setResumeVisible(visible) {
    if (!resumeEl) return;
    resumeEl.classList.toggle('on', !!visible);
  }

  function update(data) {
    if (roomNameEl) roomNameEl.textContent = data.roomName || '';
    if (cpLabelEl) cpLabelEl.textContent = data.cpLabel || 'CP 0';
    if (objTextEl) objTextEl.textContent = data.objective || '';

    const hp = Math.max(0, Math.min(100, Math.round(data.hp)));
    if (hpFillEl) {
      hpFillEl.style.width = `${hp}%`;
      hpFillEl.dataset.low = hp <= 30 ? '1' : '0';
    }
    if (hpNumEl) hpNumEl.textContent = String(hp);

    const st = Math.max(0, Math.min(100, Math.round(data.stamina)));
    if (stamFillEl) {
      stamFillEl.style.width = `${st}%`;
      stamFillEl.dataset.ex = data.exhausted ? '1' : '0';
    }

    if (lampStateEl) {
      if (!data.hasFlashlight) {
        lampStateEl.textContent = 'Sin linterna';
        lampStateEl.classList.remove('on');
      } else {
        lampStateEl.textContent = data.flashlightOn ? 'Linterna ON' : 'Linterna OFF';
        lampStateEl.classList.toggle('on', !!data.flashlightOn);
      }
    }

    if (chaseBannerEl) {
      chaseBannerEl.classList.toggle('on', !!data.evacActive);
      if (data.evacActive && chaseDistEl) {
        chaseDistEl.textContent = Number.isFinite(data.entityDist)
          ? `Sujeto-09 a ${Math.round(data.entityDist)} m`
          : 'Sujeto-09 detectado';
      }
    }

    if (dmgVigEl) {
      dmgVigEl.style.opacity = String(Math.max(0, Math.min(1, data.damageFlash || 0)));
    }
    if (geigerVigEl) {
      geigerVigEl.style.opacity = String(Math.max(0, Math.min(0.85, data.geigerLevel || 0)));
    }
    if (chaseVigEl) {
      const c = data.evacActive ? Math.max(0.15, (data.tension || 0) * 0.85) : 0;
      chaseVigEl.style.opacity = String(c);
    }
  }

  return { showToast, flashSaved, setPrompt, setResumeVisible, update };
}
