// =========================================================================
// FALLA-09 — Panel numérico de la consola central (código 0472)
// =========================================================================
import { EVAC_CODE } from '../config.js';

export function createKeypad(audio, onSuccess, onCancel) {
  const root = document.getElementById('keypad');
  const displayEl = document.getElementById('kp-display');
  const statusEl = document.getElementById('kp-status');
  const closeBtn = document.getElementById('kp-close');
  const buttons = Array.from(document.querySelectorAll('.kp-btn'));

  let open = false;
  let value = '';
  let locked = false;

  function render() {
    if (!displayEl) return;
    const padded = value.padEnd(4, '_').split('').join(' ');
    displayEl.textContent = padded;
  }

  function show() {
    open = true;
    value = '';
    locked = false;
    displayEl?.classList.remove('err', 'ok');
    if (statusEl) statusEl.textContent = 'Introduce el código de 4 dígitos de bioseguridad';
    render();
    root?.classList.add('on');
  }

  function hide() {
    if (!open) return;
    open = false;
    root?.classList.remove('on');
    onCancel?.();
  }

  function pushDigit(d) {
    if (!open || locked || value.length >= 4) return;
    value += d;
    displayEl?.classList.remove('err', 'ok');
    audio?.playKeyBeep(false, false);
    render();
  }

  function clearAll() {
    if (!open || locked) return;
    value = '';
    displayEl?.classList.remove('err', 'ok');
    audio?.playClick();
    render();
  }

  function backspace() {
    if (!open || locked || !value.length) return;
    value = value.slice(0, -1);
    audio?.playClick();
    render();
  }

  function submit() {
    if (!open || locked) return;
    if (value === EVAC_CODE) {
      locked = true;
      displayEl?.classList.add('ok');
      if (statusEl) statusEl.textContent = 'PROTOCOLO ACEPTADO · EVACUACIÓN ACTIVA';
      audio?.playKeyBeep(true, false);
      setTimeout(() => {
        open = false;
        root?.classList.remove('on');
        onSuccess?.();
      }, 650);
    } else {
      displayEl?.classList.add('err');
      if (statusEl) statusEl.textContent = 'Código incorrecto · Verifica el Terminal de Bioseguridad';
      audio?.playKeyBeep(false, true);
      value = '';
      setTimeout(() => {
        displayEl?.classList.remove('err');
        render();
      }, 520);
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.digit !== undefined) pushDigit(btn.dataset.digit);
      else if (btn.dataset.act === 'clear') clearAll();
      else if (btn.dataset.act === 'enter') submit();
    });
  });

  closeBtn?.addEventListener('click', () => hide());

  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key >= '0' && e.key <= '9') {
      pushDigit(e.key);
    } else if (e.key === 'Backspace') {
      backspace();
    } else if (e.key === 'Enter') {
      submit();
    } else if (e.key === 'Escape') {
      hide();
    }
  });

  return {
    get isOpen() { return open; },
    show,
    hide,
  };
}
