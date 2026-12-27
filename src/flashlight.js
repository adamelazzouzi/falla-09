// =========================================================================
// FALLA-09 — Linterna táctica acoplada a la cámara (tecla L)
// =========================================================================
import * as THREE from 'three';

export function createFlashlight(camera, scene) {
  const holder = new THREE.Group();
  holder.position.set(0.24, -0.21, -0.36);

  // Cuerpo metálico sencillo
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.028, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x20272e, metalness: 0.78, roughness: 0.35 }),
  );
  body.rotation.x = Math.PI * 0.5;
  holder.add(body);

  const lensMat = new THREE.MeshBasicMaterial({ color: 0x0a0d12 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 10), lensMat);
  lens.position.z = -0.121;
  lens.rotation.y = Math.PI;
  holder.add(lens);

  camera.add(holder);

  const spot = new THREE.SpotLight('#e2f2ff', 0, 24, Math.PI * 0.24, 0.55, 1.5);
  spot.position.set(0.18, -0.14, -0.25);
  const target = new THREE.Object3D();
  target.position.set(0, -0.05, -6);
  camera.add(spot);
  camera.add(target);
  spot.target = target;

  // Luz cercana de rebote suave para que los muros pegados no queden oscuros
  const fill = new THREE.PointLight('#cfe6f8', 0, 4.8, 1.8);
  fill.position.set(0, 0, -0.2);
  camera.add(fill);

  // Suprimir warning unused si no se usa scene
  void scene;

  let owned = false;
  let on = false;

  function apply() {
    holder.visible = owned;
    const active = owned && on;
    spot.intensity = active ? 22.0 : 0.0;
    fill.intensity = active ? 1.15 : 0.0;
    lensMat.color.setHex(active ? 0xe8f6ff : 0x101418);
  }

  function setOwned(v) {
    owned = !!v;
    if (!owned) on = false;
    apply();
  }

  function setOn(v) {
    if (!owned) return false;
    on = !!v;
    apply();
    return on;
  }

  function toggle() {
    if (!owned) return false;
    on = !on;
    apply();
    return on;
  }

  function update(time, moving, sprinting) {
    if (!owned) return;
    const amp = sprinting ? 0.012 : moving ? 0.006 : 0.002;
    const freq = sprinting ? 10 : 3.2;
    holder.position.x = 0.24 + Math.sin(time * freq * 0.5) * amp;
    holder.position.y = -0.21 + Math.abs(Math.sin(time * freq * 0.5)) * amp;
  }

  apply();

  return {
    get owned() { return owned; },
    get on() { return on; },
    setOwned,
    setOn,
    toggle,
    update,
  };
}
