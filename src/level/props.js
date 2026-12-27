// =========================================================================
// FALLA-09 — Mobiliario compuesto, estaciones interactivas y pickups
// =========================================================================
import * as THREE from 'three';
import { ITEMS, LOGS, STATIONS } from '../config.js';
import { box, cyl, makeLabelTexture } from '../geometry.js';

export function buildProps(scene, mats, layout) {
  const root = new THREE.Group();
  root.name = 'props';
  scene.add(root);

  // --- ENFERMERÍA ---
  // Camilla volcada junto al jugador al despertar
  const gurney = new THREE.Group();
  gurney.position.set(-1.6, 0, 24.4);
  gurney.rotation.set(0.06, 0.42, 1.38);
  box(gurney, 0.85, 0.14, 1.95, mats.mattress, 0, 0.72, 0);
  box(gurney, 0.92, 0.08, 2.02, mats.metal, 0, 0.62, 0);
  for (const [lx, lz] of [[-0.36, -0.82], [0.36, -0.82], [-0.36, 0.82], [0.36, 0.82]]) {
    cyl(gurney, 0.035, 0.035, 0.6, mats.metalDark, lx, 0.3, lz, 8);
  }
  root.add(gurney);
  layout.addBox(-2.2, -1.1, 23.3, 25.5, 'gurney');

  // Mesa de enfermería donde está la linterna
  box(root, 1.4, 0.82, 0.75, mats.metalDark, 1.9, 0.41, 21.8);
  box(root, 1.44, 0.06, 0.79, mats.metal, 1.9, 0.85, 21.8);
  layout.addBox(1.18, 2.62, 21.4, 22.2, 'med_table');

  // Escritorio / monitor para el Registro 01
  box(root, 1.5, 0.84, 0.72, mats.metalDark, -2.5, 0.42, 21.4);
  box(root, 0.68, 0.45, 0.08, mats.doorFrame, -2.75, 1.15, 21.2, { ry: 0.25 });
  box(root, 0.6, 0.37, 0.09, mats.emissiveRed, -2.75, 1.15, 21.2, { ry: 0.25 });
  layout.addBox(-3.28, -1.72, 21.0, 21.8, 'med_desk');

  // Armario médico en pared este enfermería
  box(root, 0.65, 2.2, 2.6, mats.wallAccent, 5.62, 1.1, 23.8);
  layout.addBox(5.26, 6.0, 22.45, 25.15, 'med_cab');

  // Escombros sutiles cerca del muro sur
  box(root, 0.8, 0.42, 0.58, mats.crate, 4.4, 0.21, 26.6, { ry: 0.35 });
  box(root, 0.55, 0.14, 1.9, mats.metalDark, -3.9, 0.07, 26.2, { ry: -0.52 });

  // --- ATRIO CENTRAL ---
  // Consola central de evacuación (3 balizas de estado: Energía, Llave, Código)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(STATIONS.console.x, 0, STATIONS.console.z);
  root.add(consoleGroup);
  box(consoleGroup, 2.0, 1.05, 1.1, mats.metalDark, 0, 0.525, 0);
  box(consoleGroup, 2.08, 0.1, 1.18, mats.hazard, 0, 0.08, 0);
  box(consoleGroup, 1.85, 0.58, 0.22, mats.doorFrame, 0, 1.32, -0.15, { rx: -0.35 });
  const conTex = makeLabelTexture('EVACUACIÓN', 'CONSOLA CENTRAL · 0472?', { accent: '#f59e0b', subSize: 20 });
  const conScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 0.46),
    new THREE.MeshBasicMaterial({ map: conTex }),
  );
  conScreen.position.set(0, 1.34, -0.02);
  conScreen.rotation.x = -0.35;
  consoleGroup.add(conScreen);
  layout.addBox(-1.05, 1.05, -0.6, 0.6, 'console');

  // 3 indicadores luminosos en la parte frontal (sur) de la consola
  const makeBeacon = (bx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff3545'),
      emissive: new THREE.Color('#dc2626'),
      emissiveIntensity: 1.8,
    });
    cyl(consoleGroup, 0.09, 0.11, 0.12, mat, bx, 1.66, -0.18, 10);
    return mat;
  };
  const beaconPower = makeBeacon(-0.56);
  const beaconKey = makeBeacon(0.0);
  const beaconCode = makeBeacon(0.56);

  // Mesa de registro 02 en Atrio
  box(root, 1.4, 0.9, 0.85, mats.metalDark, -4.2, 0.45, 5.2);
  layout.addBox(-4.95, -3.45, 4.75, 5.65, 'atrium_desk');

  // Cajas industriales decorativas en esquinas
  box(root, 1.2, 0.95, 1.1, mats.crate, 7.6, 0.475, 6.6, { ry: 0.12 });
  box(root, 0.9, 0.75, 0.9, mats.crate, 7.6, 1.325, 6.5, { ry: -0.2 });
  layout.addBox(6.95, 8.3, 6.0, 7.25, 'crate_a1');

  box(root, 1.3, 0.88, 1.0, mats.crate, -7.5, 0.44, -6.5);
  layout.addBox(-8.2, -6.8, -7.05, -5.95, 'crate_a2');

  // --- ALA ELÉCTRICA ---
  // Panel del generador (pared este)
  const genGroup = new THREE.Group();
  genGroup.position.set(STATIONS.generatorPanel.x, 0, STATIONS.generatorPanel.z);
  root.add(genGroup);
  box(genGroup, 1.2, 2.5, 3.6, mats.metalDark, 0.7, 1.25, 0);
  box(genGroup, 0.12, 1.6, 2.8, mats.metal, 0.08, 1.45, 0);
  const genLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff3545'),
    emissive: new THREE.Color('#dc2626'),
    emissiveIntensity: 1.9,
  });
  box(genGroup, 0.16, 0.18, 2.4, genLedMat, 0.02, 2.25, 0);
  // 2 zócalos de fusible
  const fuseSlotA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: '#475569', emissive: '#f59e0b', emissiveIntensity: 0.2 }),
  );
  fuseSlotA.position.set(-0.04, 1.35, 0.6);
  const fuseSlotB = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: '#475569', emissive: '#f59e0b', emissiveIntensity: 0.2 }),
  );
  fuseSlotB.position.set(-0.04, 1.35, -0.6);
  genGroup.add(fuseSlotA, fuseSlotB);
  layout.addBox(29.55, 31.0, -2.85, 0.85, 'gen_panel');

  // Bancos de fusibles norte/sur en Ala Eléctrica
  box(root, 1.1, 0.86, 1.4, mats.metalDark, 28.4, 0.43, 5.0);
  layout.addBox(27.8, 29.0, 4.25, 5.75, 'rack_a');
  box(root, 1.1, 0.86, 1.4, mats.metalDark, 28.4, 0.43, -7.0);
  layout.addBox(27.8, 29.0, -7.75, -6.25, 'rack_b');
  // Mesa Log 03
  box(root, 1.35, 0.86, 0.82, mats.metalDark, 18.6, 0.43, -7.0);
  layout.addBox(17.9, 19.3, -7.45, -6.55, 'gen_desk');

  // Taquilla de seguridad (contiene Tarjeta Nivel 2, se desbloquea con energía)
  const locker = new THREE.Group();
  locker.position.set(STATIONS.locker.x, 0, STATIONS.locker.z);
  root.add(locker);
  box(locker, 1.25, 2.15, 0.72, mats.metalDark, 0, 1.075, 0);
  const lockerDoor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.02, 0.08), mats.doorPanel);
  lockerDoor.position.set(0, 1.08, -0.38);
  locker.add(lockerDoor);
  const lockerLedMat = new THREE.MeshStandardMaterial({
    color: '#ff3545',
    emissive: '#dc2626',
    emissiveIntensity: 1.9,
  });
  box(locker, 0.9, 0.08, 0.09, lockerLedMat, 0, 2.05, -0.39);
  layout.addBox(19.85, 21.15, 5.25, 6.08, 'locker');

  // --- BIOCONTENCIÓN ---
  // Cámara 04 rota en el centro (-24, -1)
  const chamber = new THREE.Group();
  chamber.position.set(-24.0, 0, -1.0);
  root.add(chamber);
  cyl(chamber, 1.65, 1.75, 0.42, mats.metalDark, 0, 0.21, 0, 16);
  cyl(chamber, 1.68, 1.68, 0.36, mats.metalDark, 0, 3.65, 0, 16);
  // 4 pilares de contención
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5 + Math.PI * 0.25;
    cyl(chamber, 0.12, 0.12, 3.4, mats.metal, Math.cos(a) * 1.48, 1.9, Math.sin(a) * 1.48, 8);
  }
  // Cilindro de cristal roto + núcleo residual esmeralda
  const brokenGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.36, 3.1, 18, 1, true, 0.4, Math.PI * 1.45),
    mats.glass,
  );
  brokenGlass.position.y = 1.95;
  chamber.add(brokenGlass);
  cyl(chamber, 0.55, 0.72, 2.3, mats.toxic, 0, 1.45, 0, 14);
  layout.addCircle(-24.0, -1.0, 1.78, 'chamber04');

  // Terminal de bioseguridad (revela código 0472)
  const bioTerm = new THREE.Group();
  bioTerm.position.set(STATIONS.bioTerminal.x, 0, STATIONS.bioTerminal.z);
  root.add(bioTerm);
  box(bioTerm, 0.9, 1.15, 1.25, mats.metalDark, 0, 0.575, 0);
  const bioTex = makeLabelTexture('BIOSEGURIDAD', 'CÓDIGO ACTIVO', { accent: '#22c55e', subSize: 22 });
  const bioScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.56),
    new THREE.MeshBasicMaterial({ map: bioTex }),
  );
  bioScreen.position.set(0.46, 1.22, 0);
  bioScreen.rotation.y = Math.PI * 0.5;
  bioTerm.add(bioScreen);
  layout.addBox(-29.7, -28.7, 4.7, 6.1, 'bio_term');

  // Mesa de llave de anulación + mesa Log 04
  box(root, 1.2, 0.85, 1.0, mats.metalDark, -29.0, 0.425, -7.5);
  layout.addBox(-29.65, -28.35, -8.05, -6.95, 'override_desk');
  box(root, 1.3, 0.85, 0.9, mats.metalDark, -20.2, 0.425, 6.1);
  layout.addBox(-20.9, -19.5, 5.6, 6.6, 'bio_log_desk');

  // --- ESCLUSA DE EVACUACIÓN ---
  // Gran portón/ascensor de escape en z = -30.7
  box(root, 4.4, 3.6, 0.35, mats.doorPanel, 0, 1.8, -30.75);
  box(root, 4.8, 0.35, 0.5, mats.hazard, 0, 3.65, -30.65);

  // Palanca de evacuación en (0, -29.5)
  const leverBase = new THREE.Group();
  leverBase.position.set(STATIONS.escapeLever.x, 0, STATIONS.escapeLever.z);
  root.add(leverBase);
  box(leverBase, 0.85, 1.25, 0.65, mats.metalDark, 0, 0.625, 0);
  box(leverBase, 0.68, 0.12, 0.12, mats.emissiveGreen, 0, 1.32, 0.25);
  const leverArm = new THREE.Group();
  leverArm.position.set(0, 1.15, 0.22);
  box(leverArm, 0.08, 0.58, 0.08, mats.metal, 0, 0.28, 0);
  box(leverArm, 0.32, 0.1, 0.1, mats.emissiveRed, 0, 0.56, 0);
  leverArm.rotation.x = -0.35;
  leverBase.add(leverArm);
  layout.addBox(-0.46, 0.46, -29.88, -29.12, 'escape_lever');

  // --- Pickups animados ---
  const pickupMeshes = new Map();
  const makePickup = (id, pos, geo, mat) => {
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y, pos.z);
    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 18),
      new THREE.MeshBasicMaterial({
        color: mat.emissive || 0x22d3ee,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.y = -0.05;
    g.add(halo);
    root.add(g);
    pickupMeshes.set(id, { group: g, baseY: pos.y });
  };

  makePickup('flashlight', ITEMS.flashlight.pos, new THREE.CylinderGeometry(0.05, 0.065, 0.32, 10), mats.emissiveCyan);
  makePickup('fuseA', ITEMS.fuseA.pos, new THREE.CylinderGeometry(0.085, 0.085, 0.34, 12), mats.emissiveAmber);
  makePickup('fuseB', ITEMS.fuseB.pos, new THREE.CylinderGeometry(0.085, 0.085, 0.34, 12), mats.emissiveAmber);
  makePickup('keycard', ITEMS.keycard.pos, new THREE.BoxGeometry(0.24, 0.025, 0.16), mats.emissiveCyan);
  makePickup('overrideKey', ITEMS.overrideKey.pos, new THREE.TorusGeometry(0.11, 0.032, 8, 16), mats.emissiveGreen);

  // --- Registros de audio/texto (datáfonos brillantes) ---
  const logMeshes = new Map();
  for (const log of LOGS) {
    const g = new THREE.Group();
    g.position.set(log.pos.x, log.pos.y, log.pos.z);
    box(g, 0.32, 0.05, 0.24, mats.metalDark, 0, 0, 0);
    box(g, 0.26, 0.055, 0.18, mats.emissiveCyan, 0, 0.015, 0);
    root.add(g);
    logMeshes.set(log.id, { group: g, baseY: log.pos.y });
  }

  let lockerOpen = 0;

  function update(dt, time, state) {
    // Rotación suave de pickups disponibles
    pickupMeshes.forEach(({ group, baseY }, id) => {
      const owned = state.inventory.includes(id);
      const lockedOut = id === 'keycard' && !state.powerRestored;
      group.visible = !owned;
      if (!owned) {
        group.position.y = baseY + 0.06 * Math.sin(time * 2.8 + baseY * 3);
        group.rotation.y = time * 1.4;
        if (lockedOut) group.scale.setScalar(0.8);
        else group.scale.setScalar(1.0);
      }
    });

    logMeshes.forEach(({ group, baseY }, id) => {
      const read = state.logsRead.includes(id);
      group.position.y = baseY + (read ? 0.0 : 0.04 * Math.sin(time * 2.2));
    });

    // Taquilla se abre al restaurar energía
    const lockTarget = state.powerRestored ? 1 : 0;
    lockerOpen += (lockTarget - lockerOpen) * Math.min(1, dt * 3.2);
    lockerDoor.position.x = -lockerOpen * 0.92;
    lockerLedMat.color.set(state.powerRestored ? '#22c55e' : '#ff3545');
    lockerLedMat.emissive.set(state.powerRestored ? '#16a34a' : '#dc2626');

    // Estado del generador
    const fused = state.fusesInserted || 0;
    fuseSlotA.material.emissive.set(fused >= 1 ? '#22c55e' : '#f59e0b');
    fuseSlotA.material.emissiveIntensity = fused >= 1 ? 1.8 : 0.25;
    fuseSlotB.material.emissive.set(fused >= 2 ? '#22c55e' : '#f59e0b');
    fuseSlotB.material.emissiveIntensity = fused >= 2 ? 1.8 : 0.25;
    genLedMat.color.set(state.powerRestored ? '#22c55e' : '#ff3545');
    genLedMat.emissive.set(state.powerRestored ? '#16a34a' : '#dc2626');

    // Balizas de consola central
    const setB = (mat, ok) => {
      mat.color.set(ok ? '#22c55e' : '#ff3545');
      mat.emissive.set(ok ? '#16a34a' : '#dc2626');
    };
    setB(beaconPower, state.powerRestored);
    setB(beaconKey, state.inventory.includes('overrideKey') || state.evacActive);
    setB(beaconCode, state.codeKnown || state.evacActive);

    // Palanca de evacuación animada al escapar
    leverArm.rotation.x = state.escaped ? 0.65 : -0.35;
  }

  return { root, update, pickupMeshes, logMeshes };
}
