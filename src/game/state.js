// =========================================================================
// FALLA-09 — Estado central de partida y creación de snapshots de checkpoint
// =========================================================================

export function createInitialState() {
  return {
    checkpointId: 'CP0',
    hp: 100,
    inventory: [],
    logsRead: [],
    doorsUnlocked: ['D1', 'D2'],
    doorsOpen: [],
    fusesInserted: 0,
    powerRestored: false,
    codeKnown: false,
    evacActive: false,
    flashlightOn: false,
    elapsed: 0,
    deaths: 0,
    escaped: false,
    wakeDone: false,
  };
}

export function cloneState(state) {
  return {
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
    elapsed: state.elapsed,
    deaths: state.deaths,
    escaped: !!state.escaped,
    wakeDone: !!state.wakeDone,
  };
}

export function applyState(target, src) {
  target.checkpointId = src.checkpointId || 'CP0';
  target.hp = typeof src.hp === 'number' ? src.hp : 100;
  target.inventory = Array.isArray(src.inventory) ? [...src.inventory] : [];
  target.logsRead = Array.isArray(src.logsRead) ? [...src.logsRead] : [];
  target.doorsUnlocked = Array.isArray(src.doorsUnlocked) ? [...src.doorsUnlocked] : ['D1', 'D2'];
  target.doorsOpen = Array.isArray(src.doorsOpen) ? [...src.doorsOpen] : [];
  target.fusesInserted = src.fusesInserted || 0;
  target.powerRestored = !!src.powerRestored;
  target.codeKnown = !!src.codeKnown;
  target.evacActive = !!src.evacActive;
  target.flashlightOn = !!src.flashlightOn;
  target.elapsed = src.elapsed || 0;
  target.deaths = src.deaths || 0;
  target.escaped = !!src.escaped;
  target.wakeDone = !!src.wakeDone;
}
