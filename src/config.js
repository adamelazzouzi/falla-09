// =========================================================================
// FALLA-09 — Configuración central, geometría lógica, ítems, registros y AI
// =========================================================================

export const SAVE_KEY = 'falla09-save-v1';
export const SAVE_BACKUP_KEY = 'falla09-save-v1-danada';
export const SOUND_KEY = 'falla09-sound';
export const EVAC_CODE = '0472';

export const DEFAULT_QUALITY = 'medium';

export const QUALITY = {
  low: {
    label: 'Baja',
    pixelRatioCap: 1.0,
    resolutionScale: 0.72,
    shadowSize: 0,
    shadows: false,
    bloom: false,
    bloomRes: 0.25,
    anisotropy: 1,
    fogDensity: 0.048,
    maxLights: 6,
  },
  medium: {
    label: 'Media',
    pixelRatioCap: 1.5,
    resolutionScale: 0.9,
    shadowSize: 1024,
    shadows: true,
    bloom: true,
    bloomRes: 0.5,
    anisotropy: 4,
    fogDensity: 0.042,
    maxLights: 10,
  },
  high: {
    label: 'Alta',
    pixelRatioCap: 2.0,
    resolutionScale: 1.0,
    shadowSize: 2048,
    shadows: true,
    bloom: true,
    bloomRes: 0.5,
    anisotropy: 8,
    fogDensity: 0.038,
    maxLights: 14,
  },
};

export const PLAYER = {
  radius: 0.34,
  eyeHeight: 1.65,
  floorEyeHeight: 0.52,
  walkSpeed: 3.35,
  sprintSpeed: 6.15,
  accel: 16.0,
  decel: 14.0,
  maxHp: 100,
  maxStamina: 100,
  staminaDrain: 24.0,
  staminaRegen: 18.0,
  staminaRegenDelay: 0.75,
  exhaustThreshold: 22,
  bobFreqWalk: 8.6,
  bobFreqSprint: 13.0,
  bobAmpWalk: 0.042,
  bobAmpSprint: 0.075,
  mouseSens: 0.0021,
  interactDist: 2.85,
  pitchLimit: Math.PI * 0.46,
};

export const ENTITY = {
  radius: 0.46,
  chaseSpeed: 5.05,
  enragedSpeed: 5.45,
  killRange: 1.82,
  turnSpeed: 7.5,
  height: 2.42,
  spawnPos: { x: 0, z: -13.2 },
};

// Habitaciones rectangulares no solapadas (única planta y = 0)
export const ROOMS = [
  { id: 'infirmary', name: 'Enfermería', x0: -6, x1: 6, z0: 18, z1: 28, h: 3.6, floor: 'tile', surface: 'tile' },
  { id: 'corridor_south', name: 'Pasillo Sur', x0: -2.4, x1: 2.4, z0: 8, z1: 18, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'atrium', name: 'Atrio Central', x0: -9, x1: 9, z0: -8, z1: 8, h: 4.3, floor: 'concrete', surface: 'concrete' },
  { id: 'vestibule', name: 'Vestíbulo Norte', x0: -4.5, x1: 4.5, z0: -16, z1: -8, h: 4.0, floor: 'grate', surface: 'metal' },
  { id: 'corridor_east', name: 'Acceso Eléctrico', x0: 9, x1: 17, z0: -2.2, z1: 2.2, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'generator', name: 'Ala Eléctrica', x0: 17, x1: 31, z0: -9, z1: 7, h: 4.8, floor: 'concrete', surface: 'metal' },
  { id: 'corridor_west', name: 'Acceso Biocontención', x0: -17, x1: -9, z0: -2.2, z1: 2.2, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'biolab', name: 'Biocontención', x0: -31, x1: -17, z0: -10, z1: 8, h: 4.8, floor: 'tile', surface: 'tile' },
  { id: 'service_east_n', name: 'Servicio Este', x0: 21, x1: 25, z0: -26, z1: -9, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'service_east_w', name: 'Servicio Este', x0: 5, x1: 21, z0: -26, z1: -22, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'service_west_n', name: 'Servicio Oeste', x0: -25, x1: -21, z0: -26, z1: -10, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'service_west_e', name: 'Servicio Oeste', x0: -21, x1: -5, z0: -26, z1: -22, h: 3.4, floor: 'grate', surface: 'metal' },
  { id: 'airlock', name: 'Esclusa de Evacuación', x0: -5, x1: 5, z0: -31, z1: -20, h: 4.1, floor: 'concrete', surface: 'metal' },
];

// Puertas corredizas / de seguridad
// axis 'x': la hoja se desliza sobre X (cierra un hueco en pared horizontal Z constante)
// axis 'z': la hoja se desliza sobre Z (cierra un hueco en pared vertical X constante)
export const DOORS = [
  { id: 'D1', x: 0, z: 18, axis: 'x', width: 2.4, height: 2.85, label: 'Compuerta Enfermería', requires: null, defaultOpen: false, double: true },
  { id: 'D2', x: 9, z: 0, axis: 'z', width: 2.4, height: 2.85, label: 'Ala Eléctrica', requires: null, defaultOpen: false, double: true },
  { id: 'D3', x: -9, z: 0, axis: 'z', width: 2.4, height: 2.85, label: 'Biocontención', requires: 'keycard', defaultOpen: false, double: true },
  { id: 'D4', x: 0, z: -8, axis: 'x', width: 2.6, height: 2.95, label: 'Vestíbulo Norte (Contención)', requires: 'evac_breach', defaultOpen: false, double: true },
  { id: 'D5', x: 23, z: -9, axis: 'x', width: 2.4, height: 2.85, label: 'Servicio Este', requires: 'evac', defaultOpen: false, double: true },
  { id: 'D6', x: -23, z: -10, axis: 'x', width: 2.4, height: 2.85, label: 'Servicio Oeste', requires: 'evac', defaultOpen: false, double: true },
  { id: 'D8', x: -5, z: -24, axis: 'z', width: 3.0, height: 3.0, label: 'Esclusa Oeste', requires: 'evac', defaultOpen: false, double: true },
  { id: 'D9', x: 5, z: -24, axis: 'z', width: 3.0, height: 3.0, label: 'Esclusa Este', requires: 'evac', defaultOpen: false, double: true },
];

export const ITEMS = {
  flashlight: {
    id: 'flashlight',
    name: 'Linterna táctica',
    short: 'Linterna [L]',
    desc: 'Linterna industrial de haz focal. Pulsa L para encenderla o apagarla.',
    icon: '🔦',
    pos: { x: 1.9, y: 0.92, z: 21.8 },
  },
  fuseA: {
    id: 'fuseA',
    name: 'Fusible Alfa',
    short: 'Fusible A',
    desc: 'Célula de acoplamiento de alta tensión para el generador auxiliar.',
    icon: '⚡',
    pos: { x: 28.4, y: 0.95, z: 5.0 },
  },
  fuseB: {
    id: 'fuseB',
    name: 'Fusible Beta',
    short: 'Fusible B',
    desc: 'Segundo módulo de arranque necesario para estabilizar el ala eléctrica.',
    icon: '⚡',
    pos: { x: 28.4, y: 0.95, z: -7.0 },
  },
  keycard: {
    id: 'keycard',
    name: 'Tarjeta Nivel 2',
    short: 'Tarjeta Nv.2',
    desc: 'Credencial magnética de seguridad. Abre la compuerta de Biocontención.',
    icon: '🪪',
    pos: { x: 20.5, y: 1.0, z: 5.55 },
  },
  overrideKey: {
    id: 'overrideKey',
    name: 'Llave de anulación',
    short: 'Llave maestra',
    desc: 'Llave física de anulación de protocolo para desbloquear la consola de evacuación.',
    icon: '🔑',
    pos: { x: -29.0, y: 0.95, z: -7.5 },
  },
};

export const LOGS = [
  {
    id: 'log1',
    title: 'Registro 01 · Explosión',
    speaker: 'Dra. Elena Ríos',
    role: 'Jefa de guardia · 02:14',
    pos: { x: -2.4, y: 0.94, z: 21.4 },
    lines: [
      'La sobrepresión en el Ala Eléctrica reventó el conducto sur hace menos de diez minutos. Los protocolos de cierre nos han dejado aislados.',
      'Si alguien despierta en la enfermería: coge la linterna junto al carro médico y alcanza el Atrio Central. Hay una fuga de vapor en el pasillo.',
      'La puerta de Biocontención está bloqueada con nivel 2. Busca primero una tarjeta en el ala eléctrica.',
    ],
  },
  {
    id: 'log2',
    title: 'Registro 02 · Protocolo',
    speaker: 'Ing. Marcos Vega',
    role: 'Control de Atrio · 02:19',
    pos: { x: -4.2, y: 1.02, z: 5.2 },
    lines: [
      'La consola central del Atrio controla la esclusa de evacuación, pero exige tres condiciones: energía auxiliar, llave de anulación y código de cuatro dígitos.',
      'Los fusibles de repuesto siguen en los bastidores de los extremos del Ala Eléctrica. Cuidado con el agua electrificada del suelo.',
      'Cuando reactives el generador, la consola de taquilla de seguridad debería abrirse sola.',
    ],
  },
  {
    id: 'log3',
    title: 'Registro 03 · El ruido',
    speaker: 'Téc. Sara Morales',
    role: 'Mantenimiento · 02:23',
    pos: { x: 18.6, y: 0.96, z: -7.0 },
    lines: [
      'Lo oí golpear dentro de los conductos del norte justo después del apagón. No es un fallo estructural: algo se está moviendo hacia Biocontención.',
      'La cámara 04 se ha agrietado. Si tienes que entrar allí, no te acerques al charco verde: la radiación se dispara en segundos.',
      'En caso de evacuación, los túneles de servicio norte se abrirán automáticamente. No mires atrás.',
    ],
  },
  {
    id: 'log4',
    title: 'Registro 04 · Sujeto-09',
    speaker: 'Dr. Julián Pardo',
    role: 'Biocontención · 02:26',
    pos: { x: -20.2, y: 0.96, z: 6.1 },
    lines: [
      'No era una muestra inerte. La explosión desactivó los sedantes y la criatura salió hacia el Vestíbulo Norte antes de que bajáramos el blindaje.',
      'Dejé el código de evacuación guardado en el terminal de bioseguridad del rincón oeste. La llave física está junto al armario norte.',
      'Si activas el protocolo de evacuación, el ruido de las sirenas la atraerá al instante. Corre a la esclusa y baja la palanca.',
    ],
  },
];

export const HAZARDS = [
  // Vapor intermitente en Pasillo Sur
  {
    id: 'H1',
    type: 'steam',
    label: 'Fuga de vapor',
    x: 0,
    z: 13.0,
    radius: 1.55,
    cycle: 5.4,
    activeStart: 3.1,
    activeEnd: 5.4,
    telegraphLead: 0.9,
    dps: 24,
    dir: { x: 1, z: 0 },
  },
  // Suelo electrificado en Ala Eléctrica (se apaga al restaurar energía)
  {
    id: 'H2',
    type: 'electric',
    label: 'Suelo electrificado',
    x0: 19.0,
    x1: 24.6,
    z0: -2.8,
    z1: 1.2,
    cycle: 3.2,
    activeStart: 1.65,
    activeEnd: 3.2,
    telegraphLead: 0.55,
    dps: 32,
  },
  // Vapor intermitente lateral en Ala Eléctrica
  {
    id: 'H3',
    type: 'steam',
    label: 'Fuga de vapor',
    x: 24.0,
    z: -6.3,
    radius: 1.45,
    cycle: 4.8,
    activeStart: 2.7,
    activeEnd: 4.8,
    telegraphLead: 0.8,
    dps: 22,
    dir: { x: 0, z: 1 },
  },
  // Fuga tóxica/radiactiva permanente alrededor de Cámara 04 en Biocontención
  {
    id: 'H4',
    type: 'radiation',
    label: 'Fuga biológica',
    x: -24.0,
    z: -1.0,
    radius: 3.35,
    dps: 18,
  },
  // Vapor breve en Servicio Este durante persecución
  {
    id: 'H5',
    type: 'steam',
    label: 'Conducto roto',
    x: 15.0,
    z: -24.0,
    radius: 1.4,
    cycle: 5.0,
    activeStart: 3.4,
    activeEnd: 5.0,
    telegraphLead: 0.75,
    dps: 18,
    dir: { x: 0, z: 1 },
  },
];

// Grafo de navegación (BFS) para Sujeto-09 — garantiza cero atascos en muros
export const WAYPOINTS = [
  { id: 'vestibule', x: 0, z: -12.0, links: ['atrium_n'] },
  { id: 'atrium_n', x: 0, z: -5.5, links: ['vestibule', 'atrium_e', 'atrium_w', 'atrium_s'] },
  { id: 'atrium_s', x: 0, z: 5.5, links: ['atrium_n', 'atrium_e', 'atrium_w', 'corr_s'] },
  { id: 'atrium_e', x: 6.2, z: 0, links: ['atrium_n', 'atrium_s', 'corr_e'] },
  { id: 'atrium_w', x: -6.2, z: 0, links: ['atrium_n', 'atrium_s', 'corr_w'] },
  { id: 'corr_s', x: 0, z: 13.0, links: ['atrium_s', 'infirmary'] },
  { id: 'infirmary', x: 0, z: 22.0, links: ['corr_s'] },
  { id: 'corr_e', x: 13.0, z: 0, links: ['atrium_e', 'gen_w'] },
  { id: 'gen_w', x: 19.2, z: 0, links: ['corr_e', 'gen_n', 'gen_s'] },
  { id: 'gen_n', x: 23.0, z: -5.2, links: ['gen_w', 'gen_e', 'svc_e_door'] },
  { id: 'gen_s', x: 23.0, z: 4.5, links: ['gen_w', 'gen_e'] },
  { id: 'gen_e', x: 27.2, z: 0, links: ['gen_n', 'gen_s'] },
  { id: 'svc_e_door', x: 23.0, z: -12.5, links: ['gen_n', 'svc_e_corner'] },
  { id: 'svc_e_corner', x: 23.0, z: -24.0, links: ['svc_e_door', 'svc_e_mid'] },
  { id: 'svc_e_mid', x: 13.5, z: -24.0, links: ['svc_e_corner', 'airlock_e'] },
  { id: 'airlock_e', x: 4.2, z: -24.0, links: ['svc_e_mid', 'airlock_c'] },
  { id: 'corr_w', x: -13.0, z: 0, links: ['atrium_w', 'bio_e'] },
  { id: 'bio_e', x: -19.2, z: 0, links: ['corr_w', 'bio_n', 'bio_s'] },
  { id: 'bio_n', x: -23.0, z: -6.2, links: ['bio_e', 'bio_w_n', 'svc_w_door'] },
  { id: 'bio_s', x: -23.0, z: 4.8, links: ['bio_e', 'bio_w_s'] },
  { id: 'bio_w_n', x: -28.0, z: -5.0, links: ['bio_n', 'bio_w_s'] },
  { id: 'bio_w_s', x: -28.0, z: 3.5, links: ['bio_s', 'bio_w_n'] },
  { id: 'svc_w_door', x: -23.0, z: -13.0, links: ['bio_n', 'svc_w_corner'] },
  { id: 'svc_w_corner', x: -23.0, z: -24.0, links: ['svc_w_door', 'svc_w_mid'] },
  { id: 'svc_w_mid', x: -13.5, z: -24.0, links: ['svc_w_corner', 'airlock_w'] },
  { id: 'airlock_w', x: -4.2, z: -24.0, links: ['svc_w_mid', 'airlock_c'] },
  { id: 'airlock_c', x: 0, z: -24.0, links: ['airlock_e', 'airlock_w', 'airlock_exit'] },
  { id: 'airlock_exit', x: 0, z: -28.5, links: ['airlock_c'] },
];

export const CHECKPOINTS = {
  CP0: { id: 'CP0', label: 'CP0 · Enfermería', pos: { x: 0, z: 24.5 }, yaw: 0 },
  CP1: { id: 'CP1', label: 'CP1 · Atrio Central', pos: { x: 0, z: 5.2 }, yaw: 0 },
  CP2: { id: 'CP2', label: 'CP2 · Ala Eléctrica', pos: { x: 26.8, z: -0.9 }, yaw: Math.PI * 0.5 },
  CP3: { id: 'CP3', label: 'CP3 · Biocontención', pos: { x: -26.8, z: -6.2 }, yaw: -Math.PI * 0.45 },
  CP4: { id: 'CP4', label: 'CP4 · Evacuación', pos: { x: 0, z: 2.3 }, yaw: 0 },
};

// Posiciones clave de interactivos fijos
export const STATIONS = {
  console: { x: 0, z: 0 },
  generatorPanel: { x: 29.55, z: -1.0 },
  locker: { x: 20.5, z: 5.65 },
  bioTerminal: { x: -29.2, z: 5.4 },
  escapeLever: { x: 0, z: -29.5 },
};
