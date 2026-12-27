// =========================================================================
// FALLA-09 — Punto de entrada principal y bucle de juego desacoplado
// =========================================================================
import { CHECKPOINTS, DOORS, LOGS, STATIONS } from './src/config.js';
import { createSceneContext } from './src/scene.js';
import { createMaterials } from './src/materials.js';
import { createParticles } from './src/particles.js';
import { createLayout } from './src/level/layout.js';
import { buildArchitecture } from './src/level/architecture.js';
import { buildProps } from './src/level/props.js';
import { createLighting } from './src/level/lighting.js';
import { createHazards } from './src/level/hazards.js';
import { createAudio } from './src/audio.js';
import { createPlayer } from './src/player.js';
import { createFlashlight } from './src/flashlight.js';
import { createInteractor } from './src/interact.js';
import { createEntity } from './src/entity.js';
import { createCinemaFX } from './src/cinema.js';
import { createWakeupSequence } from './src/sequences/wakeup.js';
import { createDeathSequence } from './src/sequences/death.js';
import { createOutroSequence } from './src/sequences/outro.js';
import { createHud } from './src/ui/hud.js';
import { createDialogue } from './src/ui/dialogue.js';
import { createJournal } from './src/ui/journal.js';
import { createKeypad } from './src/ui/keypad.js';
import { createMenu } from './src/ui/menu.js';
import { createInitialState, applyState } from './src/game/state.js';
import { getObjectiveText } from './src/game/missions.js';
import { createCheckpointManager } from './src/game/saving.js';
import {
  readLocalSave,
  writeLocalSave,
  clearLocalSave,
  serializeSave,
  validateSave,
  downloadJson,
  pickJsonFile,
} from './src/save.js';

const canvas = document.getElementById('stage');
const sceneCtx = createSceneContext(canvas);
const { scene, camera } = sceneCtx;
const mats = createMaterials(sceneCtx.maxAnisotropy);
const particles = createParticles(scene);
const layout = createLayout();
const arch = buildArchitecture(scene, mats, layout);
const props = buildProps(scene, mats, layout);
const lighting = createLighting(scene, mats);
const hazards = createHazards(scene, mats, particles);
const audio = createAudio();
const player = createPlayer(camera, layout, audio);
const flashlight = createFlashlight(camera, scene);
const entity = createEntity(scene, mats, layout, audio);
const cinemaFx = createCinemaFX();
const wakeup = createWakeupSequence(camera, audio, player);
const death = createDeathSequence(camera, audio, player);
const outro = createOutroSequence(camera, audio, cinemaFx);
const hud = createHud();
const dialogue = createDialogue();

const state = createInitialState();
let mode = 'panel'; // 'walk' | 'cine' | 'panel' | 'dead' | 'outro'
let gameStarted = false;
let time = 0;
let damageFlash = 0;
let currentTarget = null;
let lastFrame = performance.now();
let latestEntityDist = Infinity;
let latestTension = 0;
let latestGeiger = 0;
let regenIdleTimer = 0;
let cp1Triggered = false;

function setMode(next) {
  mode = next;
  document.body.dataset.mode = next === 'walk' ? 'walk' : next === 'cine' || next === 'outro' ? 'cine' : 'panel';
  if (next !== 'walk') {
    player.setLocked(false);
    hud.setPrompt(null);
    hud.setResumeVisible(false);
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    }
  }
}

function requestLock() {
  if (mode !== 'walk') return;
  audio.unlock();
  if (document.pointerLockElement === canvas) return;
  const hasGesture = typeof navigator.userActivation === 'undefined' || navigator.userActivation.isActive;
  if (!hasGesture) {
    hud.setResumeVisible(gameStarted);
    return;
  }
  try {
    const res = canvas.requestPointerLock?.();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {
        if (gameStarted && mode === 'walk' && document.pointerLockElement !== canvas) {
          hud.setResumeVisible(true);
        }
      });
    }
  } catch {
    hud.setResumeVisible(gameStarted && mode === 'walk');
  }
}

const checkpoints = createCheckpointManager({ state, arch, flashlight, entity, audio, player, hud });

function saveInfoObj() {
  const saved = readLocalSave();
  return {
    hasSave: !!saved,
    cpLabel: CHECKPOINTS[state.checkpointId]?.label || CHECKPOINTS[saved?.state?.checkpointId]?.label || 'CP 0',
    logsCount: gameStarted ? state.logsRead.length : saved?.state?.logsRead?.length || 0,
    elapsed: gameStarted ? state.elapsed : saved?.state?.elapsed || 0,
  };
}

function openPauseMenu(isStart = false) {
  setMode('panel');
  menu.show({
    start: isStart,
    saveInfo: saveInfoObj(),
    quality: sceneCtx.quality,
    sfxVol: audio.sfxVolume,
    musicVol: audio.musicVolume,
  });
}

function resumeWalking() {
  if (death.active || outro.active || wakeup.active) return;
  menu.hide();
  journal.hide();
  keypad.hide();
  setMode('walk');
  requestLock();
}

function triggerDeath(cause) {
  if (mode === 'dead' || mode === 'outro') return;
  state.hp = 0;
  state.deaths += 1;
  setMode('dead');
  writeLocalSave(state, checkpoints.getSnapshot());
  death.trigger(
    cause,
    () => {
      checkpoints.respawn();
      damageFlash = 0;
      setMode('walk');
      requestLock();
    },
    () => {
      openPauseMenu(false);
    },
  );
}

function activateEvacuation() {
  if (state.evacActive) return;
  state.evacActive = true;
  state.codeKnown = true;
  ['D4', 'D5', 'D6', 'D8', 'D9'].forEach((id) => {
    if (!state.doorsUnlocked.includes(id)) state.doorsUnlocked.push(id);
    if (!state.doorsOpen.includes(id)) state.doorsOpen.push(id);
    arch.setDoorState(id, true, true);
  });
  audio.setEvacMode(true);
  player.addShake(0.42);
  entity.startChase();
  checkpoints.capture('CP4', false);
  hud.showToast('¡EVACUACIÓN ACTIVA! Sujeto-09 ha roto la contención. ¡CORRE!', 'warn');
  dialogue.show(
    'Protocolo de Evacuación',
    'Atrio Central · ALERTA MÁXIMA',
    [
      'Las compuertas de Servicio Este y Oeste se han abierto hacia la Esclusa Norte.',
      'Sujeto-09 acaba de irrumpir desde el Vestíbulo. Sigue las balizas verdes y baja la palanca de la esclusa.',
    ],
    () => resumeWalking(),
  );
  setMode('panel');
}

function startNewGame() {
  clearLocalSave();
  applyState(state, createInitialState());
  cp1Triggered = false;
  damageFlash = 0;
  gameStarted = true;
  menu.hide();
  death.hide();
  outro.hide();
  journal.hide();
  keypad.hide();
  checkpoints.restoreWorldFromState();
  checkpoints.capture('CP0', true);
  audio.unlock();
  setMode('cine');
  wakeup.start(() => {
    state.wakeDone = true;
    checkpoints.capture('CP0', true);
    setMode('walk');
    hud.setResumeVisible(true);
    hud.showToast('Explora Enfermería: recoge la linterna táctica [E]', 'info');
  });
}

function continueSavedGame(savedObj, allowLock = true) {
  const saved = savedObj || readLocalSave();
  if (!saved) {
    startNewGame();
    return;
  }
  applyState(state, saved.state);
  cp1Triggered = state.checkpointId !== 'CP0';
  damageFlash = 0;
  gameStarted = true;
  menu.hide();
  death.hide();
  outro.hide();
  checkpoints.setSnapshot(saved.checkpoint || saved.state);
  const cp = CHECKPOINTS[state.checkpointId] || CHECKPOINTS.CP0;
  player.setTransform(cp.pos.x, cp.pos.z, cp.yaw, 0);
  player.resetStamina();
  checkpoints.restoreWorldFromState();
  audio.unlock();
  setMode('walk');
  if (allowLock) {
    requestLock();
  } else {
    hud.setResumeVisible(true);
  }
  hud.showToast(`Partida cargada · ${cp.label}`, 'info');
}

const journal = createJournal(() => {
  if (!menu.isOpen && !keypad.isOpen && !dialogue.isOpen && gameStarted) {
    resumeWalking();
  }
});

const keypad = createKeypad(
  audio,
  () => activateEvacuation(),
  () => resumeWalking(),
);

const menu = createMenu({
  onNew: () => startNewGame(),
  onContinue: () => continueSavedGame(),
  onResume: () => resumeWalking(),
  onRespawn: () => {
    menu.hide();
    checkpoints.respawn();
    setMode('walk');
    requestLock();
  },
  onExport: () => {
    downloadJson('falla09-guardado.json', serializeSave(state, checkpoints.getSnapshot()));
    hud.showToast('Guardado exportado en JSON', 'info');
  },
  onImport: () => {
    pickJsonFile((raw) => {
      const parsed = validateSave(raw);
      if (!parsed) {
        hud.showToast('Archivo de guardado inválido', 'warn');
        return;
      }
      writeLocalSave(parsed.state, parsed.checkpoint);
      continueSavedGame(parsed, false);
    });
  },
  onQuality: (q) => sceneCtx.setQuality(q),
  onSfxVolume: (v) => audio.setSfxVolume(v),
  onMusicVolume: (v) => audio.setMusicVolume(v),
});

const interactor = createInteractor({
  arch,
  onPickup(item) {
    if (!state.inventory.includes(item.id)) state.inventory.push(item.id);
    audio.playPickup();
    if (item.id === 'flashlight') {
      flashlight.setOwned(true);
      flashlight.setOn(true);
      state.flashlightOn = true;
      hud.showToast('Linterna recogida · Pulsa L para alternar', 'ok');
    } else if (item.id === 'keycard') {
      hud.showToast('Tarjeta Nivel 2 obtenida · Abre Biocontención (Oeste)', 'ok');
    } else if (item.id === 'overrideKey') {
      hud.showToast('Llave de anulación obtenida', 'ok');
      audio.playDuctThud();
      player.addShake(0.28);
      entity.setLurking();
      checkpoints.capture('CP3', false);
      setMode('panel');
      dialogue.show(
        'Dr. Martín (nota mental)',
        'Biocontención',
        ['¿Qué ha sido ese golpe en el conducto norte…? Parece que algo se ha despertado en el Vestíbulo.'],
        () => resumeWalking(),
      );
      return;
    } else {
      hud.showToast(`Obtenido: ${item.name}`, 'ok');
    }
    writeLocalSave(state, checkpoints.getSnapshot());
  },

  onReadLog(log) {
    if (!state.logsRead.includes(log.id)) {
      state.logsRead.push(log.id);
      audio.playPickup();
      writeLocalSave(state, checkpoints.getSnapshot());
    } else {
      audio.playClick();
    }
    setMode('panel');
    dialogue.show(log.title, `${log.speaker} · ${log.role}`, log.lines, () => resumeWalking());
  },

  onDoor(d) {
    const obj = arch.doorObjects.get(d.id);
    if (!obj) return;
    if (!obj.unlocked) {
      if (d.requires === 'keycard' && state.inventory.includes('keycard')) {
        if (!state.doorsUnlocked.includes(d.id)) state.doorsUnlocked.push(d.id);
        if (!state.doorsOpen.includes(d.id)) state.doorsOpen.push(d.id);
        arch.setDoorState(d.id, true, true);
        audio.playKeyBeep(true, false);
        audio.playDoorSlide();
        hud.showToast(`${d.label} desbloqueada`, 'ok');
        writeLocalSave(state, checkpoints.getSnapshot());
      } else {
        audio.playLocked();
        hud.showToast(
          d.requires === 'keycard' ? 'Necesitas la Tarjeta Nivel 2' : 'Compuerta sellada hasta activar la evacuación',
          'warn',
        );
      }
      return;
    }
    if (!state.doorsOpen.includes(d.id)) state.doorsOpen.push(d.id);
    arch.setDoorState(d.id, true, true);
    audio.playDoorSlide();
    writeLocalSave(state, checkpoints.getSnapshot());
  },

  onGenerator() {
    if (state.powerRestored) {
      hud.showToast('El generador ya está estabilizado', 'info');
      return;
    }
    let inserted = 0;
    ['fuseA', 'fuseB'].forEach((fid) => {
      if (state.inventory.includes(fid)) {
        // Contamos fusibles ya insertados usando state.fusesInserted
        const targetCount = (state.inventory.includes('fuseA') ? 1 : 0) + (state.inventory.includes('fuseB') ? 1 : 0);
        if (state.fusesInserted < targetCount) {
          state.fusesInserted = targetCount;
          inserted += 1;
        }
      }
    });
    if (state.fusesInserted >= 2) {
      state.powerRestored = true;
      audio.playPowerUp();
      player.addShake(0.24);
      checkpoints.capture('CP2', false);
      hud.showToast('¡Energía restaurada! Taquilla de seguridad desbloqueada', 'ok');
    } else if (inserted > 0) {
      audio.playKeyBeep(true, false);
      hud.showToast(`Fusible insertado (${state.fusesInserted}/2). Falta otro.`, 'info');
      writeLocalSave(state, checkpoints.getSnapshot());
    } else {
      audio.playLocked();
      hud.showToast('Necesitas encontrar los 2 fusibles en el Ala Eléctrica', 'warn');
    }
  },

  onBioTerminal() {
    state.codeKnown = true;
    audio.playKeyBeep(true, false);
    writeLocalSave(state, checkpoints.getSnapshot());
    setMode('panel');
    dialogue.show(
      'Terminal de Bioseguridad',
      'Sector Biocontención',
      [
        'Estado de contención: COMPROMETIDO. Cámara 04 fracturada tras la explosión.',
        'Código de anulación de la consola central del Atrio: 0472.',
        'Advertencia: al iniciar la evacuación, las sirenas atraerán a Sujeto-09.',
      ],
      () => resumeWalking(),
    );
  },

  onConsole() {
    if (state.evacActive) {
      hud.showToast('¡Evacuación activa! Corre hacia la esclusa norte', 'warn');
      return;
    }
    if (!state.powerRestored) {
      audio.playLocked();
      hud.showToast('Consola sin energía. Restaura el generador del Ala Eléctrica', 'warn');
      return;
    }
    if (!state.inventory.includes('overrideKey')) {
      audio.playLocked();
      hud.showToast('Falta la llave de anulación de Biocontención', 'warn');
      return;
    }
    setMode('panel');
    keypad.show();
  },

  onEscapeLever() {
    if (!state.evacActive) {
      audio.playLocked();
      hud.showToast('La esclusa está sellada. Activa primero el protocolo de evacuación', 'warn');
      return;
    }
    state.escaped = true;
    clearLocalSave();
    setMode('outro');
    outro.start(
      { elapsed: state.elapsed, logsCount: state.logsRead.length, deaths: state.deaths },
      () => startNewGame(),
    );
  },
});

// Eventos Pointer Lock y teclado global
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  player.setLocked(locked && mode === 'walk');
  hud.setResumeVisible(gameStarted && mode === 'walk' && !locked);
});

document.addEventListener('pointerlockerror', () => {
  player.setLocked(false);
  if (gameStarted && mode === 'walk') {
    hud.setResumeVisible(true);
  }
});

canvas.addEventListener('click', () => {
  if (mode === 'walk' && !player.locked) {
    requestLock();
  }
});

document.getElementById('journal-btn')?.addEventListener('click', () => {
  if (!gameStarted || mode === 'cine' || mode === 'dead' || mode === 'outro') return;
  if (journal.isOpen) journal.hide();
  else {
    setMode('panel');
    journal.show(state, player.pos, arch.doorObjects);
  }
});

document.getElementById('menu-btn')?.addEventListener('click', () => {
  if (!gameStarted || mode === 'cine' || mode === 'dead' || mode === 'outro') return;
  if (menu.isOpen) resumeWalking();
  else openPauseMenu(false);
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;

  if (mode === 'dead') {
    if (e.code === 'Space' || e.code === 'Enter') {
      death.hide();
      checkpoints.respawn();
      damageFlash = 0;
      setMode('walk');
      requestLock();
    }
    return;
  }

  if (mode === 'cine' && wakeup.active) {
    if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') {
      wakeup.skip();
    }
    return;
  }

  if (dialogue.isOpen) {
    if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault();
      dialogue.advance();
    }
    return;
  }

  if (keypad.isOpen) return;

  if (e.code === 'KeyM') {
    if (!gameStarted) return;
    if (menu.isOpen) resumeWalking();
    else {
      journal.hide();
      openPauseMenu(false);
    }
    return;
  }

  if (e.code === 'KeyJ') {
    if (!gameStarted || mode === 'outro' || menu.isOpen) return;
    if (journal.isOpen) journal.hide();
    else {
      setMode('panel');
      journal.show(state, player.pos, arch.doorObjects);
    }
    return;
  }

  if (mode !== 'walk') return;

  if (e.code === 'KeyL') {
    if (!flashlight.owned) {
      hud.showToast('Aún no tienes linterna', 'info');
      return;
    }
    const on = flashlight.toggle();
    state.flashlightOn = on;
    audio.playClick();
  } else if (e.code === 'KeyE') {
    if (currentTarget) {
      currentTarget.act();
    }
  }
});

// Mostrar menú de inicio al cargar
openPauseMenu(true);
// Posicionar cámara en ángulo dramático inicial sobre la enfermería
player.setTransform(CHECKPOINTS.CP0.pos.x + 1.2, CHECKPOINTS.CP0.pos.z + 1.4, 0.25, 0.08, 1.55);
sceneCtx.bakeShadows();

// Bucle principal
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  time += dt;

  if (mode === 'cine') {
    wakeup.update(dt);
  } else if (mode === 'dead') {
    death.update(dt);
  } else if (mode === 'outro') {
    outro.update(dt);
  } else if (mode === 'walk') {
    state.elapsed += dt;
    player.update(dt);
    flashlight.update(time, player.sprinting || player.locked, player.sprinting);

    // Checkpoint automático al entrar por primera vez al Atrio Central
    const rm = layout.roomAt(player.pos.x, player.pos.z);
    if (!cp1Triggered && rm.id === 'atrium') {
      cp1Triggered = true;
      checkpoints.capture('CP1', false);
    }

    // Peligros ambientales
    const haz = hazards.update(dt, time, state, player.pos, audio);
    latestGeiger = haz.geigerLevel;
    audio.setGeiger(latestGeiger);

    if (haz.dps > 0) {
      state.hp = Math.max(0, state.hp - haz.dps * dt);
      damageFlash = Math.min(0.9, damageFlash + dt * 2.8);
      regenIdleTimer = 3.2;
      player.addShake(0.14);
      if (state.hp <= 0) {
        triggerDeath(haz.cause);
      }
    } else {
      damageFlash = Math.max(0, damageFlash - dt * 1.4);
      if (regenIdleTimer > 0) regenIdleTimer -= dt;
      else if (state.hp < 100 && !state.evacActive) {
        state.hp = Math.min(100, state.hp + 4.5 * dt);
      }
    }

    // Entidad hostil Sujeto-09
    const entRes = entity.update(dt, time, player.pos);
    latestEntityDist = entRes.dist;
    latestTension = entRes.tension;
    audio.setTension(state.evacActive ? entRes.tension : entRes.tension * 0.4);
    if (entRes.caught && state.evacActive) {
      triggerDeath('Sujeto-09 te alcanzó antes de llegar a la esclusa.');
    }

    // Interacción
    currentTarget = interactor.findTarget(player, state);
    hud.setPrompt(currentTarget);
  } else {
    // Menú / diario / panel: mantener ambiente y partículas respirando suavemente
    hazards.update(dt, time, state, player.pos, null);
    audio.setSteamLevel(0);
    audio.setGeiger(0);
  }

  arch.updateDoors(dt, state.evacActive);
  arch.setEvacMarkers(state.evacActive, time);
  props.update(dt, time, state);
  lighting.update(time, state);
  particles.update(dt);
  audio.update(dt);

  const curRoom = layout.roomAt(player.pos.x, player.pos.z);
  hud.update({
    roomName: curRoom.name,
    cpLabel: CHECKPOINTS[state.checkpointId]?.label?.split(' · ')[0] || 'CP 0',
    objective: getObjectiveText(state),
    hp: state.hp,
    stamina: player.stamina,
    exhausted: player.exhausted,
    hasFlashlight: flashlight.owned,
    flashlightOn: flashlight.on,
    evacActive: state.evacActive,
    entityDist: latestEntityDist,
    tension: latestTension,
    damageFlash,
    geigerLevel: latestGeiger,
  });

  if (journal.isOpen) {
    journal.refresh(state, player.pos, arch.doorObjects);
  }

  sceneCtx.render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// Referencia segura para evitar warnings si se inspecciona
void DOORS;
void LOGS;
void STATIONS;