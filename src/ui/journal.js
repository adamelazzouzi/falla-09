// =========================================================================
// FALLA-09 — Diario de campo: objetos clave, registros y plano SVG del lab
// =========================================================================
import { ITEMS, LOGS, ROOMS, DOORS } from '../config.js';
import { escapeHtml } from './format.js';

export function createJournal(onClose) {
  const root = document.getElementById('journal');
  const closeBtn = document.getElementById('jr-close');
  const bodyEl = document.getElementById('jr-body');
  const tabs = Array.from(document.querySelectorAll('.jr-tab[data-tab]'));

  let open = false;
  let tab = 'objetos';
  let latestState = null;
  let latestPlayer = null;
  let latestDoors = null;

  function renderMap() {
    // Coordenadas reales: x [-34..34], z [-34..31]
    const sx = (x) => ((x + 34) * 8).toFixed(1);
    const sz = (z) => ((z + 34) * 8).toFixed(1);

    const roomsSvg = ROOMS.map((r) => {
      const x = sx(r.x0);
      const y = sz(r.z0);
      const w = ((r.x1 - r.x0) * 8).toFixed(1);
      const h = ((r.z1 - r.z0) * 8).toFixed(1);
      const isEvac = r.id.startsWith('service_') || r.id === 'airlock';
      const fill = latestState?.evacActive && isEvac
        ? 'rgba(34, 197, 94, 0.22)'
        : r.id === 'vestibule'
          ? 'rgba(224, 72, 62, 0.16)'
          : 'rgba(154, 184, 204, 0.08)';
      const stroke = latestState?.evacActive && isEvac ? '#22c55e' : 'rgba(154,184,204,0.34)';
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
    }).join('');

    const doorsSvg = DOORS.map((d) => {
      const obj = latestDoors?.get(d.id);
      const color = obj?.open ? '#22c55e' : obj?.unlocked ? '#38c8d8' : '#e0483e';
      const w = d.axis === 'x' ? 18 : 6;
      const h = d.axis === 'x' ? 6 : 18;
      return `<rect x="${(Number(sx(d.x)) - w / 2).toFixed(1)}" y="${(Number(sz(d.z)) - h / 2).toFixed(1)}" width="${w}" height="${h}" fill="${color}" rx="1"/>`;
    }).join('');

    const labels = [
      ['Enfermería', 0, 23.2],
      ['Atrio Central', 0, 0.4],
      ['Vestíbulo', 0, -12.0],
      ['Ala Eléctrica', 24.0, -1.0],
      ['Biocontención', -24.0, -1.0],
      ['Servicio E', 15.0, -24.0],
      ['Servicio O', -15.0, -24.0],
      ['ESCLUSA', 0, -25.8],
    ].map(([t, lx, lz]) => (
      `<text x="${sx(lx)}" y="${sz(lz)}" fill="#c8d8e4" font-size="11" font-family="monospace" text-anchor="middle">${t}</text>`
    )).join('');

    const px = latestPlayer ? sx(latestPlayer.x) : sx(0);
    const pz = latestPlayer ? sz(latestPlayer.z) : sz(24.5);

    return `
      <svg class="jr-map" viewBox="0 0 544 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plano del complejo subterráneo">
        ${roomsSvg}
        ${doorsSvg}
        ${labels}
        <circle cx="${px}" cy="${pz}" r="6" fill="#f59e0b" stroke="#061017" stroke-width="2"/>
      </svg>
      <div class="jr-map-legend">
        <span><b style="color:#f59e0b">●</b> Tu posición</span>
        <span><b style="color:#38c8d8">■</b> Puerta desbloqueada</span>
        <span><b style="color:#e0483e">■</b> Puerta bloqueada</span>
        <span><b style="color:#22c55e">■</b> Abierta / Ruta evacuación</span>
      </div>
    `;
  }

  function render() {
    if (!bodyEl || !latestState) return;
    tabs.forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));

    if (tab === 'objetos') {
      const cards = Object.values(ITEMS).map((item) => {
        const has = latestState.inventory.includes(item.id);
        return `
          <div class="jr-item ${has ? '' : 'locked'}">
            <div class="jr-item-head">
              <div class="jr-item-title">${item.icon} ${escapeHtml(item.name)}</div>
              <div class="jr-item-meta">${has ? 'OBTENIDO' : 'PENDIENTE'}</div>
            </div>
            <div class="jr-item-text">${has ? escapeHtml(item.desc) : 'Aún no localizado en el complejo.'}</div>
          </div>
        `;
      }).join('');
      const codeInfo = `
        <div class="jr-item ${latestState.codeKnown ? '' : 'locked'}">
          <div class="jr-item-head">
            <div class="jr-item-title">🔢 Código de evacuación</div>
            <div class="jr-item-meta">${latestState.codeKnown ? 'CONFIRMADO' : 'BLOQUEADO'}</div>
          </div>
          <div class="jr-item-text">${latestState.codeKnown ? 'Código activo: <b>0472</b>. Introdúcelo en la consola central del Atrio.' : 'Se obtiene en el Terminal de Bioseguridad de Biocontención.'}</div>
        </div>
      `;
      bodyEl.innerHTML = cards + codeInfo;
    } else if (tab === 'registros') {
      const read = LOGS.filter((l) => latestState.logsRead.includes(l.id));
      if (!read.length) {
        bodyEl.innerHTML = `<div class="jr-empty">Aún no has leído ningún registro de audio o texto (${latestState.logsRead.length}/4).</div>`;
      } else {
        bodyEl.innerHTML = read.map((l) => `
          <div class="jr-item">
            <div class="jr-item-head">
              <div class="jr-item-title">${escapeHtml(l.title)}</div>
              <div class="jr-item-meta">${escapeHtml(l.speaker)} · ${escapeHtml(l.role)}</div>
            </div>
            <div class="jr-item-text">${l.lines.map((ln) => `<p style="margin:6px 0 0;">${escapeHtml(ln)}</p>`).join('')}</div>
          </div>
        `).join('');
      }
    } else {
      bodyEl.innerHTML = renderMap();
    }
  }

  function show(state, playerPos, doorObjects, initialTab) {
    latestState = state;
    latestPlayer = playerPos;
    latestDoors = doorObjects;
    if (initialTab) tab = initialTab;
    open = true;
    root?.classList.add('on');
    render();
  }

  function hide() {
    if (!open) return;
    open = false;
    root?.classList.remove('on');
    onClose?.();
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      tab = btn.dataset.tab || 'objetos';
      render();
    });
  });

  closeBtn?.addEventListener('click', () => hide());

  return {
    get isOpen() { return open; },
    show,
    hide,
    refresh(state, playerPos, doorObjects) {
      latestState = state;
      latestPlayer = playerPos;
      latestDoors = doorObjects;
      if (open) render();
    },
  };
}
