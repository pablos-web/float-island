import * as THREE from 'three';
import { createIsland } from './island.js';
import { createEnvironment } from './environment.js';
import { createObjects } from './objects.js';
import { createRig } from './camera.js';
import { createAudio } from './audio.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio, 2);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x17263f, .011);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 300);

const moon = new THREE.DirectionalLight(0xffd9ac, 2.6);
moon.position.set(14, 18, 8);
moon.castShadow = true;
moon.shadow.mapSize.set(1536, 1536);
Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 60 });
moon.shadow.bias = -.0005;
moon.shadow.normalBias = .03;
const rim = new THREE.DirectionalLight(0x5b8cff, 1.4);
rim.position.set(-12, 2, -14);
scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x2a1c30, .9), moon, rim);

const world = new THREE.Group();
const environment = createEnvironment(), objects = createObjects();
world.add(createIsland(), objects.group);
scene.add(world, environment.group);

const rig = createRig(camera, renderer.domElement);
const caption = document.getElementById('caption');
const intro = caption.textContent;
const buttons = [...document.querySelectorAll('[data-view]')];
function show(name) {
  rig.go(name);
  caption.textContent = objects.items[name]?.caption ?? intro;
  buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name));
}
buttons.forEach(b => b.onclick = () => show(b.dataset.view));
addEventListener('keydown', e => { if (e.key === 'Escape') show('overview'); });

const audio = createAudio();
const soundButton = document.getElementById('sound');
soundButton.onclick = () => {
  const on = audio.toggle();
  soundButton.setAttribute('aria-pressed', on);
  soundButton.textContent = on ? 'Suara nyala' : 'Suara mati';
};

// Picking: a click is a press that barely moved
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(ndc, camera);
  let hit = ray.intersectObjects(objects.group.children, true)[0]?.object;
  while (hit && !hit.userData.key) hit = hit.parent;
  return hit?.userData.key;
}
let down = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const key = pick(e);
  if (key) { objects.items[key].act(); audio.play(key); show(key); }
});
canvas.addEventListener('pointermove', e => { canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; });

function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
show('overview');

const clock = new THREE.Clock();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;
let t = 0, frames = 0, elapsed = 0;
renderer.setAnimationLoop(() => {
  const raw = clock.getDelta(), dt = Math.min(raw, .05);
  t += dt * calm;
  world.position.y = Math.sin(t * .5) * .25;
  environment.update(t);
  objects.update(t, dt * calm);
  rig.update(t * calm, dt);
  renderer.render(scene, camera);
  // Lower resolution once if the device struggles
  elapsed += raw; frames++;
  if (frames === 120) {
    if (elapsed / frames > .025 && ratio > 1) { ratio = 1; resize(); }
    frames = 0; elapsed = 0;
  }
});
