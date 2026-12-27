// =========================================================================
// FALLA-09 — Utilidades de cinemática (curvas suaves, sacudida, fades)
// =========================================================================

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoother(t) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createCinemaFX() {
  const cineEl = document.getElementById('cine');
  const fadeEl = document.getElementById('fade');

  function setLetterbox(active) {
    if (cineEl) cineEl.classList.toggle('on', !!active);
  }

  function setFade(opacity) {
    if (fadeEl) fadeEl.style.opacity = String(clamp01(opacity));
  }

  return { setLetterbox, setFade };
}
