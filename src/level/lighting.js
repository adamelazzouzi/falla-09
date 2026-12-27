// =========================================================================
// FALLA-09 — Iluminación atmosférica por fases (emergencia / energía / evac)
// =========================================================================
import * as THREE from 'three';

export function createLighting(scene, mats) {
  const root = new THREE.Group();
  root.name = 'lighting';
  scene.add(root);

  // Relleno mínimo hemisférico para que los muros no sean negro absoluto
  const hemi = new THREE.HemisphereLight('#283a4d', '#0c1016', 0.42);
  root.add(hemi);

  // Luminarias físicas en techos con luz puntual selectiva (rango acotado para GPU rápida)
  const fixtures = [];
  function addFixture(x, y, z, color, intensity, distance, role = 'emergency', flicker = false) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.08, 0.24),
      mats.metalDark,
    );
    housing.position.set(x, y - 0.04, z);
    root.add(housing);

    const bulbMat = new THREE.MeshBasicMaterial({ color });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.14), bulbMat);
    bulb.position.set(x, y - 0.09, z);
    root.add(bulb);

    const light = new THREE.PointLight(color, intensity, distance, 1.8);
    light.position.set(x, y - 0.35, z);
    root.add(light);

    fixtures.push({ light, bulbMat, baseColor: new THREE.Color(color), baseIntensity: intensity, role, flicker, seed: x * 3.1 + z * 1.7 });
  }

  // Enfermería (cálido/emergencia rojo parpadeando)
  addFixture(0, 3.58, 23.0, '#ff4d4d', 4.6, 13.5, 'emergency', true);
  addFixture(0, 3.58, 19.6, '#7dc4e4', 2.4, 9.5, 'main', false);
  // Pasillo Sur
  addFixture(0, 3.38, 13.0, '#ff5c38', 3.4, 11.0, 'emergency', true);
  // Atrio Central
  addFixture(0, 4.28, 0, '#9bd0ec', 6.8, 18.0, 'main', false);
  addFixture(-5.5, 4.28, 4.5, '#ff6b4a', 3.2, 11.5, 'emergency', true);
  addFixture(5.5, 4.28, -4.5, '#ff6b4a', 3.2, 11.5, 'emergency', false);
  // Vestíbulo Norte (inquietante rojo tenue)
  addFixture(0, 3.98, -12.0, '#ff2d3b', 4.8, 12.0, 'vestibule', true);
  // Acceso Eléctrico
  addFixture(13.0, 3.38, 0, '#ffaa44', 3.2, 10.5, 'main', true);
  // Ala Eléctrica
  addFixture(24.0, 4.78, -1.0, '#ff9f43', 6.2, 18.0, 'gen', false);
  addFixture(28.0, 4.78, 4.0, '#60a5fa', 2.8, 10.5, 'gen', false);
  // Acceso Biocontención
  addFixture(-13.0, 3.38, 0, '#4ade80', 2.8, 10.5, 'bio', false);
  // Biocontención (verde/teal nuclear)
  addFixture(-24.0, 4.78, -1.0, '#22c55e', 7.5, 16.0, 'bio', false);
  addFixture(-28.5, 4.78, 4.5, '#7dd3fc', 3.6, 11.5, 'main', false);
  // Servicio Este & Oeste
  addFixture(23.0, 3.38, -17.5, '#34d399', 2.6, 12.5, 'evac', false);
  addFixture(13.0, 3.38, -24.0, '#34d399', 2.8, 12.5, 'evac', false);
  addFixture(-23.0, 3.38, -18.0, '#34d399', 2.6, 12.5, 'evac', false);
  addFixture(-13.0, 3.38, -24.0, '#34d399', 2.8, 12.5, 'evac', false);
  // Esclusa de Evacuación
  addFixture(0, 4.08, -25.8, '#4ade80', 6.2, 15.0, 'airlock', false);

  const redEvac = new THREE.Color('#ff2233');
  const warmRestored = new THREE.Color('#e6f1fa');

  function update(time, state) {
    const power = !!state.powerRestored;
    const evac = !!state.evacActive;

    hemi.intensity = evac ? 0.32 : power ? 0.62 : 0.4;
    hemi.color.set(evac ? '#4d2228' : power ? '#3e5468' : '#283a4d');

    for (const f of fixtures) {
      let mult = 1.0;
      if (f.flicker) {
        const w = Math.sin(time * 9.5 + f.seed) * Math.sin(time * 23.0 + f.seed * 0.7);
        mult = w > 0.62 ? 0.25 : 1.0;
      }

      if (evac) {
        if (f.role === 'airlock' || f.role === 'evac') {
          const p = 0.8 + 0.5 * Math.sin(time * 5.0 + f.seed);
          f.light.color.set('#34d399');
          f.bulbMat.color.set('#4ade80');
          f.light.intensity = f.baseIntensity * (1.25 * p);
        } else {
          const strobe = 0.35 + 0.95 * (0.5 + 0.5 * Math.sin(time * 6.5 + f.seed * 0.4));
          f.light.color.copy(redEvac);
          f.bulbMat.color.copy(redEvac);
          f.light.intensity = f.baseIntensity * strobe;
        }
      } else if (f.role === 'main' || f.role === 'gen') {
        if (power) {
          f.light.color.copy(warmRestored);
          f.bulbMat.color.copy(warmRestored);
          f.light.intensity = f.baseIntensity * 1.25;
        } else {
          f.light.color.copy(f.baseColor);
          f.bulbMat.color.copy(f.baseColor);
          f.light.intensity = f.baseIntensity * (f.role === 'gen' ? 0.65 : 0.8) * mult;
        }
      } else if (f.role === 'evac') {
        f.light.intensity = power ? f.baseIntensity * 0.45 : f.baseIntensity * 0.15;
      } else {
        f.light.color.copy(f.baseColor);
        f.bulbMat.color.copy(f.baseColor);
        f.light.intensity = f.baseIntensity * mult;
      }
    }
  }

  return { root, update };
}
