// =========================================================================
// FALLA-09 — Motor Three.js, IBL procedural, post-proceso seguro (NaN-safe)
// =========================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { QUALITY, DEFAULT_QUALITY } from './config.js';

function detectSoftwareGl(renderer) {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const info = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /(swiftshader|llvmpipe|softpipe|software|basic render)/i.test(String(info || ''));
  } catch {
    return false;
  }
}

export function createSceneContext(canvas) {
  const probe = canvas.getContext('webgl2', { antialias: true, stencil: false, powerPreference: 'high-performance' });
  const tempRenderer = new THREE.WebGLRenderer({
    canvas,
    context: probe || undefined,
    antialias: true,
    stencil: false,
    powerPreference: 'high-performance',
  });
  const isSoftwareGl = detectSoftwareGl(tempRenderer);
  const renderer = tempRenderer;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070a0f');
  scene.fog = new THREE.FogExp2('#070a0f', QUALITY[DEFAULT_QUALITY].fogDensity);

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 120);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  // IBL procedural para que los metales reflejen el entorno incluso en penumbra
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.24;
  pmrem.dispose();

  // EffectComposer con bloom selectivo y blindaje contra NaN / alpha = 0 en software GL
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, window.innerWidth >> 1), Math.max(1, window.innerHeight >> 1)),
    0.42,
    0.55,
    0.84,
  );
  // Blindar el shader high-pass contra NaN/Inf y forzar alpha = 1
  if (bloomPass.materialHighPassFilter?.fragmentShader) {
    bloomPass.materialHighPassFilter.fragmentShader = bloomPass.materialHighPassFilter.fragmentShader
      .replace(
        'gl_FragColor = mix( outputColor, texel, alpha );',
        'vec3 safeRgb = clamp(mix(outputColor, texel, alpha).rgb, vec3(0.0), vec3(48.0)); gl_FragColor = vec4(safeRgb, 1.0);',
      );
    bloomPass.materialHighPassFilter.needsUpdate = true;
  }
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  if (outputPass.material?.fragmentShader) {
    outputPass.material.fragmentShader = outputPass.material.fragmentShader.replace(
      'gl_FragColor = vec4( color, texel.a );',
      'gl_FragColor = vec4( clamp(color, vec3(0.0), vec3(1.0)), 1.0 );',
    );
    outputPass.material.needsUpdate = true;
  }
  composer.addPass(outputPass);

  let currentQuality = isSoftwareGl ? 'low' : DEFAULT_QUALITY;
  let lastFence = null;
  let fenceBlocked = false;

  function applySize() {
    const preset = QUALITY[currentQuality] || QUALITY.medium;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);
    const effScale = isSoftwareGl ? Math.min(preset.resolutionScale, 0.72) : preset.resolutionScale;
    renderer.setPixelRatio(pr * effScale);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer.setSize(Math.max(1, Math.floor(w * effScale)), Math.max(1, Math.floor(h * effScale)));
    bloomPass.resolution.set(
      Math.max(1, Math.floor(w * effScale * preset.bloomRes)),
      Math.max(1, Math.floor(h * effScale * preset.bloomRes)),
    );
  }

  function setQuality(q) {
    currentQuality = QUALITY[q] ? q : DEFAULT_QUALITY;
    const preset = QUALITY[currentQuality];
    renderer.shadowMap.enabled = !!preset.shadows && !isSoftwareGl;
    bloomPass.enabled = !!preset.bloom;
    scene.fog.density = preset.fogDensity;
    applySize();
  }

  function bakeShadows() {
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function afterDraw() {
    if (!isSoftwareGl) return false;
    const gl = renderer.getContext();
    if (typeof gl.fenceSync !== 'function') return false;
    if (lastFence) {
      const status = gl.getSyncParameter(lastFence, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        fenceBlocked = true;
        return true;
      }
      gl.deleteSync(lastFence);
      lastFence = null;
    }
    fenceBlocked = false;
    return false;
  }

  function render() {
    if (isSoftwareGl && afterDraw()) return;
    const preset = QUALITY[currentQuality] || QUALITY.medium;
    if (preset.bloom && bloomPass.enabled) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    if (isSoftwareGl) {
      const gl = renderer.getContext();
      if (typeof gl.fenceSync === 'function') {
        lastFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
    }
  }

  setQuality(currentQuality);
  window.addEventListener('resize', applySize);

  return {
    renderer,
    scene,
    camera,
    composer,
    bloomPass,
    isSoftwareGl,
    get maxAnisotropy() {
      return Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
    },
    get quality() {
      return currentQuality;
    },
    get fenceBlocked() {
      return fenceBlocked;
    },
    setQuality,
    bakeShadows,
    render,
    setExposure(val) {
      renderer.toneMappingExposure = val;
    },
    dispose() {
      window.removeEventListener('resize', applySize);
      envTex.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
