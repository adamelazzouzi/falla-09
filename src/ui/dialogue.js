// =========================================================================
// FALLA-09 — Visor de registros de audio/texto y monólogos
// =========================================================================

export function createDialogue() {
  const box = document.getElementById('dialogue');
  const speakerEl = document.getElementById('dlg-speaker');
  const roleEl = document.getElementById('dlg-role');
  const dotsEl = document.getElementById('dlg-dots');
  const textEl = document.getElementById('dlg-text');
  const btnEl = document.getElementById('dlg-btn');

  let open = false;
  let lines = [];
  let idx = 0;
  let onDone = null;

  function render() {
    if (textEl) textEl.textContent = lines[idx] || '';
    if (dotsEl) {
      dotsEl.innerHTML = lines
        .map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'on' : ''}"></i>`)
        .join('');
    }
    if (btnEl) btnEl.textContent = idx >= lines.length - 1 ? 'Cerrar' : 'Siguiente';
  }

  function show(speaker, role, lineList, doneCb) {
    lines = Array.isArray(lineList) && lineList.length ? lineList : [String(lineList || '')];
    idx = 0;
    onDone = doneCb || null;
    open = true;
    if (speakerEl) speakerEl.textContent = speaker || 'Registro';
    if (roleEl) roleEl.textContent = role || 'Sistema';
    document.body.classList.add('in-dialogue');
    box?.classList.add('open');
    render();
  }

  function advance() {
    if (!open) return;
    if (idx < lines.length - 1) {
      idx += 1;
      render();
      return;
    }
    close();
  }

  function close() {
    if (!open) return;
    open = false;
    document.body.classList.remove('in-dialogue');
    box?.classList.remove('open');
    const cb = onDone;
    onDone = null;
    if (cb) cb();
  }

  btnEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    advance();
  });
  box?.addEventListener('click', () => advance());

  return {
    get isOpen() { return open; },
    show,
    advance,
    close,
  };
}
