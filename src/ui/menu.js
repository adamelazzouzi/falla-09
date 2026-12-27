// =========================================================================
// FALLA-09 — Pantalla de inicio y menú de pausa con pestañas (Juego/Ajustes/Controles)
// =========================================================================
import { QUALITY } from '../config.js';
import { formatTime } from './format.js';

export function createMenu(callbacks) {
  const overlay = document.createElement('div');
  overlay.id = 'menu-overlay';
  document.body.appendChild(overlay);

  let open = false;
  let isStart = true;
  let tab = 'juego'; // 'juego' | 'ajustes' | 'controles'
  let saveInfo = null;
  let quality = 'medium';
  let sfxVol = 0.85;
  let musicVol = 0.55;

  function render() {
    const startSub = isStart
      ? 'Una explosión selló el subnivel 09. Despiertas solo en la enfermería.'
      : `Partida en pausa · Tiempo ${formatTime(saveInfo?.elapsed || 0)} · Registros ${saveInfo?.logsCount || 0}/4`;

    const gameBody = isStart
      ? `
        ${saveInfo?.hasSave ? `
          <button class="menu-btn primary" data-act="continue" type="button">
            Continuar partida
            <small>${saveInfo.cpLabel || 'CP 0'} · ${saveInfo.logsCount || 0}/4 registros</small>
          </button>
          <button class="menu-btn" data-act="new" type="button">
            Nueva partida
            <small>Comienza desde el despertar en la enfermería</small>
          </button>
        ` : `
          <button class="menu-btn primary" data-act="new" type="button">
            Comenzar
            <small>Iniciar despertar en el subnivel 09</small>
          </button>
        `}
        <button class="menu-btn" data-act="import" type="button">Importar guardado (.json)</button>
      `
      : `
        <button class="menu-btn primary" data-act="resume" type="button">Reanudar partida</button>
        <button class="menu-btn" data-act="respawn" type="button">
          Volver al último checkpoint
          <small>${saveInfo?.cpLabel || 'CP 0'}</small>
        </button>
        <button class="menu-btn" data-act="export" type="button">Exportar guardado (.json)</button>
        <button class="menu-btn" data-act="import" type="button">Importar guardado (.json)</button>
        <button class="menu-btn warn" data-act="new" type="button">Reiniciar desde el principio</button>
      `;

    const qBtns = Object.entries(QUALITY).map(([k, v]) => (
      `<button class="menu-qbtn ${quality === k ? 'on' : ''}" data-q="${k}" type="button">${v.label}</button>`
    )).join('');

    const settingsBody = `
      <div class="menu-sec">
        <div class="menu-sec-title">Audio procedural</div>
        <label class="ma-slider">
          <span>Efectos</span>
          <input id="sl-sfx" type="range" min="0" max="100" value="${Math.round(sfxVol * 100)}" />
          <b id="val-sfx">${Math.round(sfxVol * 100)}%</b>
        </label>
        <label class="ma-slider">
          <span>Ambiente</span>
          <input id="sl-mus" type="range" min="0" max="100" value="${Math.round(musicVol * 100)}" />
          <b id="val-mus">${Math.round(musicVol * 100)}%</b>
        </label>
      </div>
      <div class="menu-sec">
        <div class="menu-sec-title">Calidad gráfica</div>
        <div class="menu-qgroup">${qBtns}</div>
      </div>
    `;

    const controlsBody = `
      <div class="menu-sec">
        <div class="menu-sec-title">Controles principales</div>
        <div class="ctrl-row"><span>Moverse</span><kbd>WASD</kbd></div>
        <div class="ctrl-row"><span>Correr</span><kbd>Shift</kbd></div>
        <div class="ctrl-row"><span>Interactuar / Puertas / Leer</span><kbd>E</kbd></div>
        <div class="ctrl-row"><span>Encender / apagar linterna</span><kbd>L</kbd></div>
        <div class="ctrl-row"><span>Diario y plano del complejo</span><kbd>J</kbd></div>
        <div class="ctrl-row"><span>Pausa / menú</span><kbd>M</kbd></div>
      </div>
    `;

    overlay.innerHTML = `
      <div class="menu-card" role="dialog" aria-modal="true" aria-label="Menú principal">
        <div class="menu-kicker">Sector Subterráneo · 02:14</div>
        <h1>FALLA-09</h1>
        <div class="menu-sub">${startSub}</div>
        <div class="menu-tabs" role="tablist">
          <button class="menu-tab ${tab === 'juego' ? 'on' : ''}" data-mtab="juego" type="button">Juego</button>
          <button class="menu-tab ${tab === 'ajustes' ? 'on' : ''}" data-mtab="ajustes" type="button">Ajustes</button>
          <button class="menu-tab ${tab === 'controles' ? 'on' : ''}" data-mtab="controles" type="button">Controles</button>
        </div>
        ${tab === 'juego' ? gameBody : tab === 'ajustes' ? settingsBody : controlsBody}
        <div class="menu-hint">Esc libera el cursor · Todo el audio y gráficos son 100% procedurales</div>
      </div>
    `;

    overlay.querySelectorAll('[data-mtab]').forEach((el) => {
      el.addEventListener('click', () => {
        tab = el.dataset.mtab;
        render();
      });
    });

    overlay.querySelectorAll('[data-act]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.act;
        if (act === 'new') callbacks.onNew?.();
        else if (act === 'continue') callbacks.onContinue?.();
        else if (act === 'resume') callbacks.onResume?.();
        else if (act === 'respawn') callbacks.onRespawn?.();
        else if (act === 'export') callbacks.onExport?.();
        else if (act === 'import') callbacks.onImport?.();
      });
    });

    overlay.querySelectorAll('[data-q]').forEach((el) => {
      el.addEventListener('click', () => {
        quality = el.dataset.q;
        callbacks.onQuality?.(quality);
        render();
      });
    });

    const slSfx = overlay.querySelector('#sl-sfx');
    const valSfx = overlay.querySelector('#val-sfx');
    slSfx?.addEventListener('input', () => {
      sfxVol = Number(slSfx.value) / 100;
      if (valSfx) valSfx.textContent = `${Math.round(sfxVol * 100)}%`;
      callbacks.onSfxVolume?.(sfxVol);
    });

    const slMus = overlay.querySelector('#sl-mus');
    const valMus = overlay.querySelector('#val-mus');
    slMus?.addEventListener('input', () => {
      musicVol = Number(slMus.value) / 100;
      if (valMus) valMus.textContent = `${Math.round(musicVol * 100)}%`;
      callbacks.onMusicVolume?.(musicVol);
    });
  }

  function show(opts = {}) {
    isStart = !!opts.start;
    saveInfo = opts.saveInfo || null;
    if (opts.quality) quality = opts.quality;
    if (typeof opts.sfxVol === 'number') sfxVol = opts.sfxVol;
    if (typeof opts.musicVol === 'number') musicVol = opts.musicVol;
    tab = 'juego';
    open = true;
    document.body.classList.toggle('menu-start', isStart);
    overlay.classList.add('open');
    render();
  }

  function hide() {
    open = false;
    document.body.classList.remove('menu-start');
    overlay.classList.remove('open');
  }

  return {
    get isOpen() { return open; },
    show,
    hide,
  };
}
