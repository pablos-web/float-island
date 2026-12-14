import * as THREE from 'three';
import { hash, heightAt, flat, mesh, POND } from './island.js';

const dummy = new THREE.Object3D();
function instances(geometry, material, count, place) {
  const m = new THREE.InstancedMesh(geometry, material, count);
  for (let i = 0; i < count; i++) {
    dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    place(dummy, i);
    dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
  }
  m.castShadow = m.receiveShadow = true;
  return m;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#fff'); grad.addColorStop(1, 'transparent');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const sprite = glowTexture();

function points(count, size, color, place, fog = true) {
  const a = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) a.set(place(i), i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: sprite, size, color, fog, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  p.frustumCulled = false;
  return p;
}

export function createEnvironment() {
  const group = new THREE.Group();

  // Pine forest, avoiding the pond and buildings
  const spots = [];
  for (let i = 0; spots.length < 70 && i < 900; i++) {
    const a = hash(i) * Math.PI * 2, r = 2 + Math.sqrt(hash(i + 500)) * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const blocked = [[POND.x, POND.z, 2.8], [-3.5, -2.5, 2], [3, -3, 2.2], [0, 0, 1.8]]
      .some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br);
    if (!blocked) spots.push([x, z, .5 + hash(i + 7) * .7]);
  }
  const plant = (geo, color, lift) => instances(geo, flat(color), spots.length, (o, i) => {
    const [x, z, s] = spots[i];
    o.position.set(x, heightAt(x, z) + lift * s, z); o.scale.setScalar(s);
  });
  group.add(plant(new THREE.CylinderGeometry(.1, .15, .6, 5), 0x5a3d2e, .3),
    plant(new THREE.ConeGeometry(.62, 1.3, 6), 0x1f5c4a, 1.1),
    plant(new THREE.ConeGeometry(.45, 1, 6), 0x2f7a58, 1.7));

  // Two cloud rings that drift at different speeds
  const cloudMat = flat(0x8fa6c4, { transparent: true, opacity: .42, depthWrite: false, emissive: 0x1a2740 });
  const clouds = [0, 1].map(k => {
    const m = instances(new THREE.IcosahedronGeometry(1, 1), cloudMat, 90, (o, i) => {
      const bank = Math.floor(i / 9), n = i + k * 200;
      const a = bank / 10 * Math.PI * 2 + k + (hash(n) - .5) * .35;
      const r = 14 + k * 8 + hash(bank + k) * 4 + (hash(n + 1) - .5) * 3;
      o.position.set(Math.cos(a) * r, -6 + k * 1.5 + hash(bank * 3 + k) * 5 + hash(n + 2), Math.sin(a) * r);
      o.scale.set(1 + hash(n + 3) * 1.6, .6 + hash(n + 4) * .6, 1 + hash(n + 5) * 1.6);
    });
    m.castShadow = false;
    group.add(m); return m;
  });

  // Orbiting islets
  const islets = Array.from({ length: 5 }, (_, i) => {
    const g = new THREE.Group(), s = .6 + hash(i) * .8;
    g.add(mesh(new THREE.ConeGeometry(s, s * 2, 6).rotateX(Math.PI), flat(0x54465a), 0, -s, 0),
      mesh(new THREE.CylinderGeometry(s * 1.05, s, .3, 6), flat(0x3f7d55)),
      mesh(new THREE.ConeGeometry(s * .35, s, 5), flat(0x2f7a58), 0, s * .6, 0));
    group.add(g); return g;
  });

  const stars = points(700, .9, 0xbcd4ff, i => {
    const a = hash(i) * Math.PI * 2, y = hash(i + 1) * 2 - .6, r = 90;
    return [Math.cos(a) * r, y * 45, Math.sin(a) * r];
  }, false);
  const flies = points(120, .22, 0xffd27a, i => [(hash(i) - .5) * 15, .5 + hash(i + 2) * 4, (hash(i + 4) - .5) * 15]);
  const fall = points(260, .3, 0x8fe8ff, () => [0, 0, 0]);
  group.add(stars, flies, fall);
  const base = flies.geometry.attributes.position.array.slice();

  function update(t) {
    clouds[0].rotation.y = t * .018; clouds[1].rotation.y = -t * .01;
    islets.forEach((g, i) => {
      const a = i * 1.26 + t * .04, r = 13 + i % 3 * 2;
      g.position.set(Math.cos(a) * r, -2 + i % 4 * 1.6 + Math.sin(t * .6 + i * 2) * .5, Math.sin(a) * r);
      g.rotation.y = t * .1 + i;
    });
    const f = flies.geometry.attributes.position;
    for (let i = 0; i < f.count; i++)
      f.setXYZ(i, base[i * 3] + Math.sin(t * .5 + i) * .6, base[i * 3 + 1] + Math.sin(t + i * 2) * .3, base[i * 3 + 2] + Math.cos(t * .4 + i) * .6);
    f.needsUpdate = true;
    // Waterfall: spills from the pond side of the island
    const w = fall.geometry.attributes.position, dir = Math.atan2(POND.z, POND.x);
    for (let i = 0; i < w.count; i++) {
      const life = (t * .35 + hash(i)) % 1, r = 8.9 + life * 1.6, side = (hash(i + 9) - .5) * (.12 + life * .1);
      w.setXYZ(i, Math.cos(dir + side) * r, .2 - life * life * 11, Math.sin(dir + side) * r);
    }
    w.needsUpdate = true;
  }
  return { group, update };
}
