// =========================================================================
// FALLA-09 — Guardado persistente en localStorage + exportar/importar JSON
// =========================================================================
import { SAVE_KEY, SAVE_BACKUP_KEY } from './config.js';

export function serializeSave(state, checkpointSnap) {
  return JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    state: {
      checkpointId: state.checkpointId,
      hp: state.hp,
      inventory: [...state.inventory],
      logsRead: [...state.logsRead],
      doorsUnlocked: [...state.doorsUnlocked],
      doorsOpen: [...state.doorsOpen],
      fusesInserted: state.fusesInserted,
      powerRestored: !!state.powerRestored,
      codeKnown: !!state.codeKnown,
      evacActive: !!state.evacActive,
      flashlightOn: !!state.flashlightOn,
      elapsed: Math.round(state.elapsed || 0),
      deaths: state.deaths || 0,
      escaped: !!state.escaped,
      wakeDone: !!state.wakeDone,
    },
    checkpoint: checkpointSnap || null,
  });
}

export function validateSave(raw) {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || obj.version !== 1 || !obj.state) return null;
    const s = obj.state;
    if (!Array.isArray(s.inventory) || !Array.isArray(s.logsRead)) return null;
    return {
      version: 1,
      savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : Date.now(),
      state: {
        checkpointId: typeof s.checkpointId === 'string' ? s.checkpointId : 'CP0',
        hp: typeof s.hp === 'number' ? Math.max(1, Math.min(100, s.hp)) : 100,
        inventory: s.inventory.filter((x) => typeof x === 'string'),
        logsRead: s.logsRead.filter((x) => typeof x === 'string'),
        doorsUnlocked: Array.isArray(s.doorsUnlocked) ? s.doorsUnlocked.filter((x) => typeof x === 'string') : ['D1', 'D2'],
        doorsOpen: Array.isArray(s.doorsOpen) ? s.doorsOpen.filter((x) => typeof x === 'string') : [],
        fusesInserted: typeof s.fusesInserted === 'number' ? s.fusesInserted : 0,
        powerRestored: !!s.powerRestored,
        codeKnown: !!s.codeKnown,
        evacActive: !!s.evacActive,
        flashlightOn: !!s.flashlightOn,
        elapsed: typeof s.elapsed === 'number' ? Math.max(0, s.elapsed) : 0,
        deaths: typeof s.deaths === 'number' ? Math.max(0, s.deaths) : 0,
        escaped: !!s.escaped,
        wakeDone: !!s.wakeDone,
      },
      checkpoint: obj.checkpoint || null,
    };
  } catch {
    return null;
  }
}

export function readLocalSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = validateSave(raw);
    if (!parsed) {
      localStorage.setItem(SAVE_BACKUP_KEY, raw);
      localStorage.removeItem(SAVE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeLocalSave(state, checkpointSnap) {
  try {
    localStorage.setItem(SAVE_KEY, serializeSave(state, checkpointSnap));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch { /* ignore */ }
}

export function downloadJson(filename, jsonStr) {
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickJsonFile(onLoad) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', () => {
    const f = inp.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => onLoad(String(reader.result || ''));
    reader.readAsText(f);
  });
  inp.click();
}
